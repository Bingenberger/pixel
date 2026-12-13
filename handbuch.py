#!/usr/bin/env python3
"""Lehrerhandbuch von Pixel: PDF, DOCX und die Texte für die Übersichtsseite.

    python3 build.py --handbuch     # PDF und DOCX nach dist/handbuch/, danach die Übersichtsseite

Quellen (einzige Stelle für die Texte):
    handbuch/grundlagen.md          allgemeine Kapitel, je Kapitel eine Überschrift "## …"
    apps/<app>/handbuch.md          "## Kern", "## Unterricht", dann je Übungsform "## Übung: <modus-id>"
    dist/handbuch/bilder/*.jpg      Bildschirmfotos je Übungsform (node tests/handbuch_bilder.js)
    dist/handbuch/bilder/grundlagen_*.jpg  Bilder mit Markierungen für die Grundlagen
                                    (node tests/handbuch_grundlagen_bilder.js); im Text als
                                    eigener Absatz "![Bildunterschrift](grundlagen_<name>.jpg)"

Werkzeuge: Chrome oder Chromium für das PDF (Umgebungsvariable CHROME_PATH oder im Suchpfad),
pdftotext für die Seitenzahlen im Inhaltsverzeichnis (ohne: Inhaltsverzeichnis ohne Seitenzahlen),
LibreOffice (soffice) für die DOCX-Datei. Sonst nur Python-Standardbibliothek.
"""
import base64
import html
import json
import os
import re
import shutil
import subprocess
import tempfile
from datetime import date
from pathlib import Path

import build as B

SRC = B.ROOT / "handbuch"
OUT = B.DIST / "handbuch"
BILDER = OUT / "bilder"
PDF_NAME, DOCX_NAME = "pixel_lehrerhandbuch.pdf", "pixel_lehrerhandbuch.docx"
SEITEN = OUT / "seiten.json"            # Seitenzahlen im PDF (für Verweise auf der Übersichtsseite)
LP = {"F": "Kleine Schritte", "S": "Standard", "Fuchs": "Forscher"}
WEB = "bingenberger.github.io/pixel"


# ---------------------------------------------------------------- Texte lesen

def inline(s: str) -> str:
    s = html.escape(s, quote=False)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)


FIG = re.compile(r"^!\[(.+)\]\(([\w.-]+\.jpg)\)$")


def table(block: str) -> str:
    """Tabelle aus Zeilen "| a | b |"; die zweite Zeile "|---|---|" trennt den Kopf ab. Leere Zellen bleiben leer (Bögen zum Ausfüllen)."""
    rows = [[c.strip() for c in line.strip().strip("|").split("|")] for line in block.strip().splitlines()]
    if len(rows) < 2 or not all(re.fullmatch(r":?-+:?", c) for c in rows[1]):
        raise SystemExit("Tabelle ohne Trennzeile |---|: " + block.strip().splitlines()[0])
    head = "".join(f"<th>{inline(c)}</th>" for c in rows[0])
    body = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in rows[2:])
    return f'<table class="std-tbl hb-tbl"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'


def md(text: str) -> str:
    """Kleiner Markdown-Leser: Absätze, Listen mit "- ", **fett**, `code`, Zwischenüberschriften "### ", Tabellen "| … |".
    Ein Absatz aus nur "![Bildunterschrift](datei.jpg)" wird zur Abbildung (Datei in dist/handbuch/bilder/)."""
    out = []
    for block in re.split(r"\n\s*\n", text.strip()):
        fig = FIG.match(block.strip())
        if fig:
            out.append(f'<figure class="shot"><img src="hbimg:{fig.group(2)}" alt=""><figcaption>{inline(fig.group(1))}</figcaption></figure>')
            continue
        if block.strip().startswith("|"):
            out.append(table(block))
            continue
        if block.strip().startswith("### "):
            first, _, rest = block.strip().partition("\n")
            out.append(f"<h4>{inline(first[4:].strip())}</h4>")
            if not rest.strip():
                continue
            block = rest
        para, items = [], []
        for line in block.splitlines():
            if line.startswith("- "):
                if para:
                    out.append("<p>" + inline(" ".join(para)) + "</p>"); para = []
                items.append("<li>" + inline(line[2:].strip()) + "</li>")
            else:
                if items:
                    out.append("<ul>" + "".join(items) + "</ul>"); items = []
                para.append(line.strip())
        if para:
            out.append("<p>" + inline(" ".join(para)) + "</p>")
        if items:
            out.append("<ul>" + "".join(items) + "</ul>")
    return "\n".join(out)


def img_src(text: str, fn) -> str:
    """Bildplatzhalter "hbimg:<datei>" je Ausgabe ersetzen (Übersichtsseite, PDF, DOCX)."""
    return re.sub(r'src="hbimg:([\w.-]+)"', lambda mo: 'src="' + fn(mo.group(1)) + '"', text)


def figure_names(text: str) -> list[str]:
    return re.findall(r'src="hbimg:([\w.-]+)"', text)


def sections(path: Path) -> list[tuple[str, str]]:
    text = re.sub(r"<!--.*?-->", "", B.read(path), flags=re.S)
    parts = re.split(r"^## (.+)$", text, flags=re.M)
    return [(parts[i].strip(), parts[i + 1]) for i in range(1, len(parts), 2)]


def regal_manifests() -> list[dict]:
    """Manifeste aller Apps im Regal (ohne Demo-Apps), sortiert nach Kürzel."""
    ms = [json.loads(B.read(p / "manifest.json")) for p in sorted(B.APPS.iterdir()) if (p / "manifest.json").exists()]
    return sorted((m for m in ms if m.get("index") is not False), key=lambda m: m["id"])


def standards_html(manifests: list[dict]) -> str:
    """Kapitel „Standards“: alle Kürzel aus core/standards.json, je Bezugsrahmen, mit den Apps und Kompetenzen dazu."""
    e = html.escape
    use: dict[str, list[str]] = {}
    for m in manifests:
        for c in m["competences"]:
            for k in c["standards"]:
                use.setdefault(k, []).append(f'<b>{e(m["id"].upper())}</b> {e(c["title"])}')
    out = ['<p>Jede Kompetenz, die eine App auswertet, ist mindestens einem dieser Standards zugeordnet. '
           'In der Übersicht für Lehrkräfte findet die Suche Apps auch über das Kürzel, z. B. <code>MKR-6.3</code>.</p>',
           '<table class="std-tbl"><thead><tr><th>Kürzel</th><th>Standard</th><th>Apps und Kompetenzen</th></tr></thead><tbody>']
    for r in B.STANDARDS["rahmen"]:
        out.append(f'<tr class="std-rahmen"><th colspan="3">{e(r["titel"])}</th></tr>')
        for st in (x for x in B.STANDARDS["standards"] if x["rahmen"] == r["id"]):
            desc = f'<b>{e(st["titel"])}</b> <small>({e(st["art"])}{", " + e(st["stelle"]) if st.get("stelle") else ""})</small>'
            if st.get("text"):
                desc += f'<br>{e(st["text"])}'
            apps = "<br>".join(use.get(st["id"], [])) or "–"
            out.append(f'<tr id="std-{e(st["id"])}"><td class="std-code">{e(st["id"])}</td><td>{desc}</td><td>{apps}</td></tr>')
    out.append("</tbody></table>")
    return "\n".join(out)


def fehlercodes_html(manifests: list[dict]) -> str:
    """Kapitel „Fehlercodes“: Katalog core/errorcodes.json mit den Apps, die den Code vergeben."""
    e = html.escape
    out = ['<p>Aufgaben und Ablenker sind auf bekannte Fehlvorstellungen gebaut. Erkennt eine App eine davon, '
           'steht der Code im Protokoll und in der Auswertung für Lehrkräfte.</p>',
           '<table class="std-tbl"><thead><tr><th>Code</th><th>Fehlvorstellung</th><th>Apps</th></tr></thead><tbody>']
    for c in B.ERRORCODES["codes"]:
        apps = ", ".join(e(m["id"].upper()) for m in manifests if c["id"] in m["errorCodes"]) or "–"
        out.append(f'<tr id="fc-{e(c["id"])}"><td class="std-code">{e(c["id"])}</td><td>{e(c["text"])}</td><td>{apps}</td></tr>')
    out.append("</tbody></table>")
    return "\n".join(out)


def grundlagen() -> list[dict]:
    """Kapitel aus handbuch/grundlagen.md, dazu die erzeugten Tabellen „Standards“ und „Fehlercodes“."""
    ms = regal_manifests()
    return ([{"title": t, "html": md(body)} for t, body in sections(SRC / "grundlagen.md")]
            + [{"title": "Standards", "html": standards_html(ms)}, {"title": "Fehlercodes", "html": fehlercodes_html(ms)}])


def app_standards(m: dict) -> list[str]:
    """Standards einer App (alle Kompetenzen, ohne Doppelte, in der Reihenfolge von core/standards.json)."""
    have = {k for c in m.get("competences", []) for k in c.get("standards", [])}
    return [f'{s["id"]} {s["titel"]}' for s in B.STANDARDS["standards"] if s["id"] in have]


def ranges(nums: list[int]) -> str:
    """[1, 2, 3, 5] → "1–3, 5" """
    out, i = [], 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
            j += 1
        out.append(str(nums[i]) if i == j else f"{nums[i]}–{nums[j]}" if j > i + 1 else f"{nums[i]}, {nums[j]}")
        i = j + 1
    return ", ".join(out)


def mode_meta(mo: dict) -> list[str]:
    meta = []
    if mo.get("phase"):
        meta.append(f"Phase {mo['phase']}")
    if mo.get("ab") and mo["ab"] != "-":
        meta.append("AB " + mo["ab"].replace("-", "–"))
    lv = mo.get("levels") or []
    if lv:
        meta.append(("Stufe " if len(lv) == 1 else "Stufen ") + ranges(lv))
    prof = mo.get("profiles") or ["F", "S", "Fuchs"]
    meta.append("alle Profile" if set(prof) == set(LP) else "nur Forscher" if prof == ["Fuchs"] else " und ".join(LP[p] for p in prof))
    if mo.get("partner"):
        meta.append("zu zweit")
    if mo.get("timed"):
        meta.append("mit Zeit")
    if mo.get("free") and not mo.get("partner"):
        meta.append("Werkzeug")
    return meta


def klassen(k: list[int]) -> str:
    return f"Klasse {k[0]}" if len(k) == 1 else f"Klasse {k[0]} bis {k[-1]}"


def app_data(adir: Path, m: dict | None = None) -> dict | None:
    """Alles, was Handbuch und Übersichtsseite über eine App brauchen. None, wenn es (noch) keinen Text gibt."""
    src = adir / "handbuch.md"
    if not src.exists():
        return None
    m = m or json.loads(B.read(adir / "manifest.json"))
    secs = dict(sections(src))
    for need in ("Kern", "Unterricht"):
        if need not in secs:
            raise SystemExit(f"{B.rel(src)}: Abschnitt „## {need}“ fehlt")
    stem = Path(m["file"]).stem
    modes, missing = [], []
    for mo in m["modes"]:
        body = secs.get("Übung: " + mo["id"])
        if body is None:
            missing.append(mo["id"])
            continue
        img = BILDER / f"{stem}_{mo['id']}.jpg"
        modes.append({"id": mo["id"], "title": mo["title"], "meta": mode_meta(mo), "html": md(body),
                      "img": f"handbuch/bilder/{img.name}" if img.exists() else None, "_path": img})
    extra = [k[7:] for k in secs if k.startswith("Übung: ") and k[7:] not in {mo["id"] for mo in m["modes"]}]
    if missing or extra:
        raise SystemExit(f"{B.rel(src)}: Übungsformen ohne Text: {missing or '–'}; Text ohne Übungsform: {extra or '–'}")
    info = m.get("settingsInfo") or {}
    return {
        "code": m["id"].upper(), "title": m["title"], "subtitle": m.get("subtitle", ""), "klassen": klassen(m["klassen"]),
        "leitidee": m["leitidee"], "file": m["file"], "stem": stem,
        "kern": md(secs["Kern"]), "unterricht": md(secs["Unterricht"]),
        "stufen": [f"{l['id']} {l['title']}" for l in m.get("levels", [])],
        "kompetenzen": [c["title"] for c in m.get("competences", [])],
        "standards": app_standards(m),
        "einstellungen": [re.sub(r"\s*:\s*$", "", info[k]["label"]) for k in m.get("settings", {}) if k in info],
        "modes": modes,
    }


def all_apps() -> list[dict]:
    """Apps in der Reihenfolge der Bereiche (wie auf der Übersichtsseite)."""
    order = {title: i for i, (_, title) in enumerate(B.AREAS)}
    aid = {title: a for a, title in B.AREAS}
    apps = []
    for adir in sorted(p for p in B.APPS.iterdir() if (p / "manifest.json").exists()):
        m = json.loads(B.read(adir / "manifest.json"))
        if m.get("index") is False:
            continue
        d = app_data(adir, m)
        if d is None:
            raise SystemExit(f"{adir.name}: handbuch.md fehlt")
        d["area"] = aid[m["leitidee"]]
        d["_order"] = order[m["leitidee"]]
        apps.append(d)
    return sorted(apps, key=lambda a: (a["_order"], a["code"]))


def for_index(adir: Path, m: dict) -> dict | None:
    """Handbuchtexte einer App für die Übersichtsseite (ohne lokale Pfade)."""
    d = app_data(adir, m)
    if d is None:
        return None
    pages = json.loads(B.read(SEITEN)) if SEITEN.exists() else {}
    start = {mo["id"]: m["file"] + "?modus=" + mo["id"] + ("&profil=Fuchs" if mo.get("profiles") == ["Fuchs"] else "") for mo in m["modes"]}
    return {"kern": d["kern"], "unterricht": d["unterricht"], "stufen": d["stufen"], "standards": d["standards"], "page": pages.get(d["code"]),
            "modes": [dict({k: v for k, v in mo.items() if not k.startswith("_")}, start=start[mo["id"]]) for mo in d["modes"]]}


def index_extra() -> dict:
    """Grundlagen und Downloads des Handbuchs für die Übersichtsseite."""
    files = []
    for name, label in ((PDF_NAME, "PDF"), (DOCX_NAME, "DOCX, bearbeitbar")):
        f = OUT / name
        if f.exists():
            files.append({"file": f"handbuch/{name}", "label": label, "size": f.stat().st_size})
    web = [dict(c, html=img_src(c["html"], lambda n: "handbuch/bilder/" + n)) for c in grundlagen()]
    return {"grundlagen": web, "files": files}


# ---------------------------------------------------------------- Druckfassung (PDF)

CSS = """
@font-face{ font-family:"Lernapps Schrift"; font-weight:400; src:url(data:font/woff2;base64,__FONT400__) format("woff2"); }
@font-face{ font-family:"Lernapps Schrift"; font-weight:700; src:url(data:font/woff2;base64,__FONT700__) format("woff2"); }
@page{ size:A4; margin:15mm 16mm 17mm;
  @bottom-left{ content:"Pixel · Lehrerhandbuch"; font:8pt "Lernapps Schrift", sans-serif; color:#5c656b; }
  @bottom-right{ content:counter(page); font:700 9pt "Lernapps Schrift", sans-serif; color:#2a3033; } }
@page cover{ margin:0; @bottom-left{ content:none; } @bottom-right{ content:none; } }
:root{ --ink:#2a3033; --mute:#5c656b; --line:#d5dade; --karo:#c9dcec;
  --algorithmen:#2f62a3; --sprachen:#7a5ea8; --daten:#2e7d4a; --systeme:#b4570c; --gesellschaft:#ae2f2b; }
*{ box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
html{ font-size:10pt; }
body{ margin:0; font-family:"Lernapps Schrift","Trebuchet MS",sans-serif; line-height:1.42; color:var(--ink); hyphens:auto; }
h1,h2,h3,p,ul,ol{ margin:0; padding:0; }
p + p, p + ul, ul + p{ margin-top:.45em; }
ul{ padding-left:1.1em; } li{ margin:.12em 0; }
code{ font-family:inherit; font-weight:700; background:#eef1f4; padding:0 .25em; border-radius:.2em; }
strong{ font-weight:700; }

/* Titelseite: Kästchenpapier wie auf der Übersichtsseite */
.cover{ page:cover; height:297mm; padding:32mm 22mm 24mm; display:flex; flex-direction:column; background:#fff;
  background-image:linear-gradient(var(--karo) .3mm, transparent .3mm), linear-gradient(90deg, var(--karo) .3mm, transparent .3mm);
  background-size:5mm 5mm; }
.cover .owl{ width:52mm; } .cover .owl svg{ display:block; width:100%; height:auto; }
.cover h1{ font-size:44pt; line-height:1.05; margin-top:12mm; letter-spacing:-.01em; }
.cover .sub{ font-size:17pt; margin-top:4mm; font-weight:700; }
.cover .lead{ font-size:12.5pt; max-width:140mm; margin-top:8mm; background:#fff; box-shadow:0 0 0 1.5mm #fff; }
.cover .dots{ display:flex; gap:3mm; margin-top:10mm; }
.cover .dots span{ width:8mm; height:8mm; border-radius:50%; }
.cover .foot{ margin-top:auto; font-size:10pt; background:#fff; box-shadow:0 0 0 1.5mm #fff; border-top:.6mm solid var(--ink); padding-top:3mm; }

/* Inhaltsverzeichnis */
.toc{ break-before:page; }
.toc h1, .chap-h{ font-size:22pt; line-height:1.15; margin-bottom:5mm; }
.toc-cols{ columns:2; column-gap:10mm; }
.toc h2{ font-size:11pt; margin:4mm 0 1.2mm; break-after:avoid; display:flex; align-items:center; gap:2mm; }
.toc h2:first-child{ margin-top:0; }
.toc h2 i{ width:3mm; height:3mm; border-radius:50%; background:var(--c); }
.toc a{ display:flex; align-items:baseline; gap:1.5mm; text-decoration:none; color:inherit; padding:.5mm 0; break-inside:avoid; }
.toc a b{ min-width:7mm; color:var(--c); }
.toc a .lead-dots{ flex:1; border-bottom:.25mm dotted #9aa3a9; transform:translateY(-.9mm); }
.toc a .pg{ min-width:7mm; text-align:right; font-variant-numeric:tabular-nums; }

/* Grundlagen */
.basics{ break-before:page; }
.basics section{ break-inside:auto; }
.basics h2{ font-size:14pt; margin:7mm 0 2mm; break-after:avoid; }
.basics section:first-of-type h2{ margin-top:0; }
.basics p, .basics ul{ max-width:150mm; }
.std-tbl{ width:100%; border-collapse:collapse; font-size:8.5pt; line-height:1.3; margin-top:2mm; }
.std-tbl th, .std-tbl td{ text-align:left; vertical-align:top; padding:1.2mm 1.6mm; border-bottom:.3mm solid #d5dbe0; }
.std-tbl thead th{ font-size:8pt; border-bottom:.5mm solid #2a3033; }
.std-tbl tr{ break-inside:avoid; }
.std-tbl .std-rahmen th{ background:#f3f5f7; font-size:9pt; padding-top:2mm; }
.std-tbl .std-code{ font-weight:700; white-space:nowrap; }
.basics h4{ font-size:11pt; margin:4mm 0 1.2mm; break-after:avoid; }
.basics table + p, .basics table + ul{ margin-top:2mm; }
.hb-tbl td:empty{ height:7mm; }
.shot{ margin:3mm 0 4.5mm; max-width:150mm; break-inside:avoid; }
.shot img{ display:block; width:100%; border:.3mm solid #b9c1c7; border-radius:1.2mm; }
.shot figcaption{ font-size:8.8pt; color:var(--mute); margin-top:1.3mm; line-height:1.35; }

/* App */
.app{ break-before:page; }
.app-head{ border-bottom:.8mm solid var(--c); padding-bottom:2.5mm; }
.area-label{ font-size:9pt; font-weight:700; color:var(--c); }
.app-head h1{ font-size:21pt; line-height:1.15; display:flex; align-items:center; gap:3mm; margin-top:1mm; }
.app-head h1 .code{ font-size:14pt; color:#fff; background:var(--c); border-radius:1.2mm; padding:.3mm 2mm; }
.app-head .subtitle{ font-size:11pt; color:var(--mute); margin-top:1mm; }
.app-head .facts{ font-size:9pt; color:var(--mute); margin-top:1.5mm; }
.intro{ display:grid; grid-template-columns:1fr 62mm; gap:7mm; margin-top:4mm; }
.intro h2, .modes-h{ font-size:11.5pt; margin:0 0 1.2mm; color:var(--ink); }
.intro .txt section + section{ margin-top:3.5mm; }
.side{ background:#f3f5f7; border-radius:1.5mm; padding:3mm 3.5mm; font-size:8.5pt; line-height:1.35; align-self:start; }
.side h3{ font-size:9pt; margin:2.5mm 0 .8mm; } .side h3:first-child{ margin-top:0; }
.side ul{ padding-left:.9em; } .side li{ margin:.3mm 0; }
.modes-h{ margin-top:6mm; padding-top:2mm; border-top:.3mm solid var(--line); }
.mode{ display:grid; grid-template-columns:68mm 1fr; gap:5mm; padding:3.2mm 0; break-inside:avoid; border-bottom:.25mm solid var(--line); }
.mode:last-child{ border-bottom:0; }
.mode img{ display:block; width:68mm; height:51mm; object-fit:cover; object-position:top left; border:.3mm solid #b9c1c7; border-radius:1.2mm; }
.mode .noimg{ width:68mm; height:51mm; border:.3mm dashed #b9c1c7; border-radius:1.2mm; }
.mode h3{ font-size:11.5pt; line-height:1.2; }
.mode .meta{ display:flex; flex-wrap:wrap; gap:1mm; margin:1.2mm 0 1.8mm; font-size:8pt; }
.mode .meta span{ border:.25mm solid var(--line); border-radius:.8mm; padding:0 1.2mm; color:var(--mute); }
.mode .meta span.id{ color:var(--ink); font-weight:700; border-color:var(--c); }
.mode .txt{ font-size:9.6pt; }
"""


def _area(app: dict) -> str:
    return dict(B.AREAS)[app["area"]]


def print_html(apps: list[dict], chapters: list[dict], pages: dict) -> str:
    e = html.escape
    today = date.today().strftime("%d.%m.%Y")
    def pg(key):                                   # im ersten Durchlauf Platzhalter "0" (gleiche Zeilen, gleiche Seitenzahl)
        return str(pages.get(key, 0)) if pages is not None else ""
    toc = ['<section class="toc"><h1 class="chap-h">Inhalt</h1><div class="toc-cols">',
           '<h2 style="--c:var(--ink)"><i></i>Grundlagen</h2>']
    for i, c in enumerate(chapters):
        toc.append(f'<a href="#g{i}" style="--c:var(--ink)"><span>{e(c["title"])}</span><span class="lead-dots"></span><span class="pg">{pg("g" + str(i))}</span></a>')
    for aid, title in B.AREAS:
        group = [a for a in apps if a["area"] == aid]
        if not group:
            continue
        toc.append(f'<h2 style="--c:var(--{aid})"><i></i>{e(title)}</h2>')
        for a in group:
            toc.append(f'<a href="#{a["code"]}" style="--c:var(--{aid})"><b>{a["code"]}</b><span>{e(a["title"])}</span><span class="lead-dots"></span><span class="pg">{pg(a["code"])}</span></a>')
    toc.append("</div></section>")

    basics = ['<section class="basics"><h1 class="chap-h">Grundlagen</h1>']
    for i, c in enumerate(chapters):
        basics.append(f'<section id="g{i}"><h2>{e(c["title"])}</h2>{img_src(c["html"], lambda n: (BILDER / n).as_uri())}</section>')
    basics.append("</section>")

    body = []
    for a in apps:
        side = []
        for head, items in (("Stufen", a["stufen"]), ("Kompetenzen in der Auswertung", a["kompetenzen"]), ("Standards", a["standards"]), ("Einstellungen der Lehrkraft", a["einstellungen"])):
            if items:
                side.append(f"<h3>{head}</h3><ul>" + "".join(f"<li>{e(x)}</li>" for x in items) + "</ul>")
        modes = []
        for mo in a["modes"]:
            img = f'<img src="{mo["_path"].as_uri()}" alt="">' if mo["img"] else '<div class="noimg"></div>'
            meta = f'<span class="id">{e(mo["id"])}</span>' + "".join(f"<span>{e(x)}</span>" for x in mo["meta"])
            modes.append(f'<div class="mode">{img}<div><h3>{e(mo["title"])}</h3><div class="meta">{meta}</div><div class="txt">{mo["html"]}</div></div></div>')
        body.append(f'''<article class="app" id="{a["code"]}" style="--c:var(--{a["area"]})">
<header class="app-head"><div class="area-label">{e(_area(a))}</div>
<h1><span class="code">{a["code"]}</span><span>{e(a["title"])}</span></h1>
<p class="subtitle">{e(a["subtitle"])}</p>
<p class="facts">{a["klassen"]} · {len(a["modes"])} Spielvarianten · Datei {e(a["file"])}</p></header>
<div class="intro"><div class="txt"><section><h2>Didaktischer Kern</h2>{a["kern"]}</section><section><h2>Im Unterricht</h2>{a["unterricht"]}</section></div>
<aside class="side">{"".join(side)}</aside></div>
<h2 class="modes-h">Spielvarianten</h2>
{"".join(modes)}
</article>''')

    owl = B.svg_inline(B.ASSETS / "svg" / "eule-grau.svg").replace(' role="img" aria-label="Eule"', "")
    n_modes = sum(len(a["modes"]) for a in apps)
    cover = f'''<section class="cover"><div class="owl">{owl}</div>
<h1>Lehrerhandbuch</h1><p class="sub">Pixel – Programmieren für die Klassen 2 bis 4</p>
<p class="lead">{len(apps)} Apps und {n_modes} Spielvarianten, jede mit Bildschirmfoto und didaktischer Funktion. Dazu Grundlagen: didaktische Prinzipien, Reihenplanung je Modul mit Heft und Studio, Fehlvorstellungen, Einsatz in LearningView und Moodle und ein Beobachtungsbogen.</p>
<div class="dots">{"".join(f'<span style="background:var(--{aid})"></span>' for aid, _ in B.AREAS)}</div>
<p class="foot">Stand {today} · Version {B.VERSION} · gemeinfrei (CC0 1.0) · Apps und Übersicht: {WEB}</p></section>'''
    css = CSS.replace("__FONT400__", B.b64(B.ASSETS / "fonts" / "andika-400.woff2")).replace("__FONT700__", B.b64(B.ASSETS / "fonts" / "andika-700.woff2"))
    return f'<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Lehrerhandbuch Pixel</title><style>{css}</style></head><body>{cover}{"".join(toc)}{"".join(basics)}{"".join(body)}</body></html>'


def chrome() -> str:
    for c in (os.environ.get("CHROME_PATH"), shutil.which("chromium"), shutil.which("chromium-browser"), shutil.which("google-chrome")):
        if c and Path(c).exists():
            return c
    raise SystemExit("Kein Chrome/Chromium gefunden (CHROME_PATH setzen, z. B. mit . tests/env.local.sh)")


def to_pdf(src: Path, out: Path) -> None:
    with tempfile.TemporaryDirectory() as prof:
        r = subprocess.run([chrome(), "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={prof}",
                            "--allow-file-access-from-files", "--no-pdf-header-footer", "--generate-pdf-document-outline",
                            "--virtual-time-budget=20000", f"--print-to-pdf={out}", src.as_uri()],
                           capture_output=True, text=True, timeout=600)
    if not out.exists():
        raise SystemExit("PDF wurde nicht erzeugt:\n" + r.stderr[-2000:])


def find_pages(pdf: Path, apps: list[dict], chapters: list[dict]) -> dict | None:
    """Seite jeder Überschrift aus dem Text des PDFs (pdftotext). Die Ziele stehen in Buchreihenfolge,
    deshalb wird ab der Seite des vorigen Ziels gesucht; die Zeilen im Inhaltsverzeichnis enden mit der Seitenzahl 0."""
    if not shutil.which("pdftotext"):
        print("  Hinweis: pdftotext fehlt – Inhaltsverzeichnis ohne Seitenzahlen")
        return None
    text = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    pages = text.split("\f")
    targets = [("g" + str(i), re.escape(c["title"])) for i, c in enumerate(chapters)]
    targets += [(a["code"], re.escape(a["code"]) + r"\s+" + re.escape(a["title"])) for a in apps]
    found, start = {}, 0
    for key, pat in targets:
        rx = re.compile(r"^\s*" + pat + r"\s*$", re.M)
        for i in range(start, len(pages)):
            if rx.search(pages[i]):
                found[key] = i + 1
                start = i
                break
        else:
            print(f"  Hinweis: Seite für „{key}“ nicht gefunden")
    return found


# ---------------------------------------------------------------- Bearbeitbare Fassung (DOCX über LibreOffice)

def docx_html(apps: list[dict], chapters: list[dict]) -> str:
    e = html.escape
    def data_uri(p: Path) -> str:
        return "data:image/jpeg;base64," + base64.b64encode(p.read_bytes()).decode("ascii")
    out = ['<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Lehrerhandbuch Pixel</title>',
           '<style>body,h1,h2,h3{font-family:Arial,sans-serif} body{font-size:10pt} h1{font-size:18pt;color:#2a3033} h2{font-size:13pt} h3{font-size:11pt;margin:0}'
           ' p{margin:0 0 4pt 0} .cap{font-size:9pt;color:#5c656b;margin-bottom:8pt} td{vertical-align:top;font-size:10pt} .meta{font-size:8.5pt;color:#5c656b}</style></head><body>',
           '<h1>Lehrerhandbuch Pixel</h1>',
           f'<p>Pixel für die Klassen 2 bis 4: {len(apps)} Apps und {sum(len(a["modes"]) for a in apps)} Spielvarianten mit Bildschirmfoto und didaktischer Funktion.</p>',
           f'<p>Stand {date.today().strftime("%d.%m.%Y")} · Version {B.VERSION} · gemeinfrei (CC0 1.0) · Apps und Übersicht: {WEB}</p>',
           '<h2>Inhalt</h2><p><b>Grundlagen:</b> ' + e(" · ".join(c["title"] for c in chapters)) + "</p>"]
    for aid, title in B.AREAS:
        group = [a for a in apps if a["area"] == aid]
        if group:
            out.append(f"<p><b>{e(title)}:</b> " + e(" · ".join(f'{a["code"]} {a["title"]}' for a in group)) + "</p>")
    out.append('<h1 style="page-break-before:always">Grundlagen</h1>')
    for c in chapters:
        body = re.sub(r'<figure class="shot">(<img [^>]*>)<figcaption>(.*?)</figcaption></figure>',
                      lambda mo: '<p>' + mo.group(1).replace('<img ', '<img width="480" ') + '</p><p class="cap">' + mo.group(2) + '</p>', c["html"])
        out.append(f'<h2>{e(c["title"])}</h2>{img_src(body, lambda n: data_uri(BILDER / n))}')
    for a in apps:
        out.append(f'<h1 style="page-break-before:always">{a["code"]} {e(a["title"])}</h1>')
        out.append(f'<p><i>{e(a["subtitle"])}</i></p><p class="meta">{e(_area(a))} · {a["klassen"]} · {len(a["modes"])} Spielvarianten · Datei {e(a["file"])}</p>')
        out.append(f'<h2>Didaktischer Kern</h2>{a["kern"]}<h2>Im Unterricht</h2>{a["unterricht"]}')
        for head, items in (("Stufen", a["stufen"]), ("Kompetenzen in der Auswertung", a["kompetenzen"]), ("Standards", a["standards"]), ("Einstellungen der Lehrkraft", a["einstellungen"])):
            if items:
                out.append(f"<h3>{head}</h3><ul>" + "".join(f"<li>{e(x)}</li>" for x in items) + "</ul>")
        out.append("<h2>Spielvarianten</h2>")
        for mo in a["modes"]:
            img = f'<img src="{data_uri(mo["_path"])}" width="240" height="180" alt="">' if mo["img"] else ""
            meta = e(" · ".join([mo["id"]] + mo["meta"]))
            out.append(f'<table width="100%" cellpadding="4" cellspacing="0"><tr><td width="250">{img}</td>'
                       f'<td><h3>{e(mo["title"])}</h3><p class="meta">{meta}</p>{mo["html"]}</td></tr></table>')
    out.append("</body></html>")
    return "".join(out)


def to_docx(src: Path, out: Path) -> None:
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice:
        print("  Hinweis: LibreOffice fehlt – keine DOCX-Datei")
        return
    with tempfile.TemporaryDirectory() as prof, tempfile.TemporaryDirectory() as outdir:
        subprocess.run([soffice, f"-env:UserInstallation={Path(prof).as_uri()}", "--headless", "--infilter=HTML (StarWriter)",
                        "--convert-to", 'docx:MS Word 2007 XML', "--outdir", outdir, str(src)],
                       capture_output=True, text=True, timeout=900)
        made = Path(outdir) / (src.stem + ".docx")
        if not made.exists():
            raise SystemExit("DOCX wurde nicht erzeugt")
        shutil.move(made, out)


# ---------------------------------------------------------------- Gesamtlauf

def build_handbook() -> None:
    apps, chapters = all_apps(), grundlagen()
    nofig = [n for c in chapters for n in figure_names(c["html"]) if not (BILDER / n).exists()]
    if nofig:
        raise SystemExit("Bilder der Grundlagen fehlen (node tests/handbuch_grundlagen_bilder.js): " + ", ".join(nofig))
    missing = [f'{a["code"]} {mo["id"]}' for a in apps for mo in a["modes"] if not mo["img"]]
    if missing:
        print(f"  Hinweis: {len(missing)} Übungsformen ohne Bild (node tests/handbuch_bilder.js): {', '.join(missing[:8])}{' …' if len(missing) > 8 else ''}")
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        src, pdf = tmp / "lehrerhandbuch.html", tmp / "lehrerhandbuch.pdf"
        src.write_text(print_html(apps, chapters, {}), encoding="utf-8")       # 1. Durchlauf: Seitenzahlen bestimmen
        to_pdf(src, pdf)
        pages = find_pages(pdf, apps, chapters)
        if pages is not None:
            src.write_text(print_html(apps, chapters, pages), encoding="utf-8")
            pdf.unlink()
            to_pdf(src, pdf)
            if find_pages(pdf, apps, chapters) != pages:
                raise SystemExit("Seitenzahlen haben sich im zweiten Durchlauf verschoben")
        else:
            src.write_text(print_html(apps, chapters, None), encoding="utf-8")
            pdf.unlink()
            to_pdf(src, pdf)
        shutil.move(pdf, OUT / PDF_NAME)
        SEITEN.write_text(json.dumps(pages or {}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{B.rel(OUT / PDF_NAME)}  {(OUT / PDF_NAME).stat().st_size / 1024 / 1024:.1f} MB  ({pdf_pages(OUT / PDF_NAME)} Seiten)")
        dsrc = tmp / "lehrerhandbuch_docx.html"
        dsrc.write_text(docx_html(apps, chapters), encoding="utf-8")
        to_docx(dsrc, OUT / DOCX_NAME)
        if (OUT / DOCX_NAME).exists():
            print(f"{B.rel(OUT / DOCX_NAME)}  {(OUT / DOCX_NAME).stat().st_size / 1024 / 1024:.1f} MB")


def pdf_pages(pdf: Path) -> str:
    if not shutil.which("pdfinfo"):
        return "?"
    info = subprocess.run(["pdfinfo", str(pdf)], capture_output=True, text=True).stdout
    mo = re.search(r"^Pages:\s+(\d+)", info, re.M)
    return mo.group(1) if mo else "?"


if __name__ == "__main__":
    build_handbook()
