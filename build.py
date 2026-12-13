#!/usr/bin/env python3
"""Baut Pixel, die Coding-Lernumgebung: je App eine eigenständige HTML-Datei (dist/<datei>.html), optional ein SCORM-1.2-Paket.

    python3 build.py z0_demo            # eine App
    python3 build.py z0_demo --scorm    # zusätzlich dist/scorm/<datei>_scorm.zip
    python3 build.py --all [--scorm]    # alle Apps in apps/, dazu die Übersichtsseite dist/index.html
    python3 build.py --index            # nur die Übersichtsseite und die Sammel-ZIPs neu schreiben
    python3 build.py --handbuch         # Lehrerhandbuch (PDF, DOCX) nach dist/handbuch/, dann die Übersichtsseite (siehe handbuch.py)
    python3 build.py --heftbilder       # Heftaufgaben nachrechnen (heft/aufgaben.json), Heftbilder nach heft/bilder/ (braucht dist/ und Playwright)
    python3 build.py --hefte            # dazu .ablatt-Dateien (heft/heft1/, heft/heft2/), Heftverweise, mit abgen gesetzt nach dist/hefte/
    python3 build.py --material         # Unplugged-Material (PDF) nach dist/material/

Umgebung: ABGEN_PATH nennt den abgen-Ordner (Vorgabe ~/abgen; --hefte braucht dort apps/web/dist-html/abgen.html).
Umgebung (nur für Tests): PIXEL_APPS und PIXEL_DIST ersetzen die Ordner apps/ und dist/ (Test-Regal, siehe tests/regal_fixture.js).

Nur Python-Standardbibliothek. Die fertige HTML-Datei läuft ohne Build-Umgebung (Doppelklick, offline).
Der Quelltext wird nicht minifiziert (Lesbarkeit für spätere Anpassungen ist wichtiger).
"""
import base64
import urllib.parse
import json
import os
import re
import sys
import zipfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CORE, ASSETS = ROOT / "core", ROOT / "assets"
APPS = Path(os.environ.get("PIXEL_APPS") or ROOT / "apps").resolve()
DIST = Path(os.environ.get("PIXEL_DIST") or ROOT / "dist").resolve()
VERSION = "1.0"
WEB = "https://bingenberger.github.io/pixel/"     # veröffentlichte Fassung: Ziel der Direktlinks und QR-Codes (core/link.js)
ABGEN = Path(os.environ.get("ABGEN_PATH") or Path.home() / "abgen")   # Satzprogramm für die Hefte (--hefte)
HEFTE = ["heft1", "heft2"]

# Reihenfolge ist wichtig: base zuerst, shell zuletzt.
CORE_MODULES = ["base", "rng", "speech", "storage", "profiles", "log", "engine", "feedback",
                "numpad", "inputs", "embed", "preset", "scorm", "learningview", "store", "hefte", "teacher", "lvui", "qr", "link", "shell"]

SIZE_TARGET, SIZE_LIMIT = 400 * 1024, 800 * 1024

# Bezugsrahmen und Fehlvorstellungen (CODING_LERNAPPS.md 4.1 und 4.3, K5). Jede Kompetenz nennt mindestens einen Standard.
MANIFEST_FORMAT = 2       # 2: competences[].standards (Auftrag 1)
STANDARDS = json.loads((CORE / "standards.json").read_text(encoding="utf-8"))
ERRORCODES = json.loads((CORE / "errorcodes.json").read_text(encoding="utf-8"))
STANDARD_IDS = {s["id"]: s for s in STANDARDS["standards"]}
ERRORCODE_IDS = {c["id"]: c for c in ERRORCODES["codes"]}

IMSMANIFEST = """<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="{ident}" version="1.0"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.imsglobal.org/xsd/imsmd_rootv1p2p1 imsmd_rootv1p2p1.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="ORG-{ident}">
    <organization identifier="ORG-{ident}">
      <title>{title}</title>
      <item identifier="ITEM-{ident}" identifierref="RES-{ident}" isvisible="true">
        <title>{title}</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES-{ident}" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
    </resource>
  </resources>
</manifest>
"""


def rel(path: Path) -> str:
    """Pfad für Meldungen: relativ zum Repository, sonst vollständig (Test-Regal in einem temporären Ordner)."""
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def svg_inline(path: Path) -> str:
    """SVG-Datei für das Einbetten vorbereiten (ohne XML-Kopf, einzeilig)."""
    s = re.sub(r"<\?xml.*?\?>", "", read(path)).strip()
    return re.sub(r">\s+<", "><", s)


def js_json(obj) -> str:
    """JSON, das gefahrlos in einem <script>-Block stehen kann."""
    return json.dumps(obj, ensure_ascii=False, indent=1).replace("</", "<\\/")


def check_manifest(app: str, m: dict) -> None:
    if m.get("format") != MANIFEST_FORMAT:
        raise SystemExit(f"{app}/manifest.json: \"format\": {MANIFEST_FORMAT} fehlt (gefunden: {m.get('format', 'nichts')}). "
                         f"Ab Format 2 nennt jede Kompetenz ihre Standards (\"standards\": [Kürzel aus core/standards.json]), siehe README.")
    need = ["id", "file", "title", "klassen", "leitidee", "components", "modes", "levels", "settings", "errorCodes", "competences"]
    missing = [k for k in need if k not in m]
    if missing:
        raise SystemExit(f"{app}/manifest.json: Felder fehlen: {', '.join(missing)}")
    mode_ids = {mo["id"] for mo in m["modes"]}
    for c in m["competences"]:
        for mo in c.get("modes", []):
            if mo not in mode_ids:
                raise SystemExit(f"{app}/manifest.json: Kompetenz {c['id']} nennt unbekannten Modus {mo}")
        std = c.get("standards")
        if not isinstance(std, list) or not std:
            raise SystemExit(f"{app}/manifest.json: Kompetenz {c['id']} ist ohne Standard (\"standards\": [Kürzel aus core/standards.json])")
        unknown = [k for k in std if k not in STANDARD_IDS]
        if unknown:
            raise SystemExit(f"{app}/manifest.json: Kompetenz {c['id']} nennt unbekannte Standards: {', '.join(map(str, unknown))} (core/standards.json)")
    unknown = [k for k in m["errorCodes"] if k not in ERRORCODE_IDS]
    if unknown:
        raise SystemExit(f"{app}/manifest.json: unbekannte Fehlercodes: {', '.join(unknown)} (core/errorcodes.json)")


def build_html(app: str, scorm: bool) -> tuple[dict, str]:
    adir = APPS / app
    manifest = json.loads(read(adir / "manifest.json"))
    check_manifest(app, manifest)
    texts = json.loads(read(CORE / "texts.json"))
    app_texts = json.loads(read(adir / "texts.json"))
    clash = sorted(k for k in app_texts if k in texts)
    if clash:
        print(f"WARNUNG {app}: App-Texte überschreiben gemeinsame Texte: {', '.join(clash)}")
    texts.update(app_texts)

    mascots = {p.stem: svg_inline(p) for p in sorted((ASSETS / "svg").glob("*.svg"))}
    icons = {p.stem: svg_inline(p) for p in sorted((ASSETS / "svg" / "icons").glob("*.svg"))}
    all_hefte = json.loads(read(CORE / "hefte.json"))
    used = {r.split()[0] for c in manifest["competences"] for refs in c.get("hefte", {}).values() for r in refs}
    unknown = sorted(u for u in used if re.match(r"^(F?K|P)\d\.", u) and u not in all_hefte)     # K…: Mathe-Kern, P…: Pixel-Hefte
    if unknown:
        raise SystemExit(f"{app}/manifest.json: unbekannte Heft-Themen: {', '.join(unknown)} (core/hefte.json)")
    related = []
    for rid in manifest.get("related", []):                 # Q7: „Mehr dazu“ – Titel der Nachbar-Apps (Dateien im selben Ordner)
        rm = next((json.loads(read(f)) for f in sorted(APPS.glob("*/manifest.json")) if json.loads(read(f))["id"] == rid), None)
        if rm is None:
            raise SystemExit(f"{app}/manifest.json: related nennt unbekannte App {rid}")
        related.append({"id": rm["id"], "file": rm["file"], "title": rm["title"], "subtitle": rm.get("subtitle", "")})
    symbole = {}                                            # Q3: nur freigegebene Bilder, die die App nennt (manifest „symbole“)
    if manifest.get("symbole"):
        sm = json.loads(read(ASSETS / "symbole" / "manifest.json"))
        total = 0
        for sid in manifest["symbole"]:
            e = sm.get(sid)
            if not e:
                raise SystemExit(f"{app}/manifest.json: Symbol {sid} fehlt in assets/symbole/manifest.json")
            if e.get("approved") is not True:
                print(f"HINWEIS {app}: Symbol {sid} ist noch nicht freigegeben – die App nutzt ihre eigene Zeichnung")
                continue
            f = ASSETS / "symbole" / e["file"]
            raw = f.read_bytes()
            if len(raw) > 15 * 1024:
                raise SystemExit(f"{app}: Symbol {sid} ist größer als 15 KB")
            total += len(raw)
            if f.suffix == ".svg":                           # SVG als Text (ein Drittel kleiner als Base64); <, >, ", #, % usw. maskiert
                src = "data:image/svg+xml;charset=utf-8," + urllib.parse.quote(" ".join(raw.decode("utf-8").split()), safe=" /=:;,.-_!*~+@[]{}")   # auch ( ) maskiert: url(#verlauf) soll nicht wie eine Adresse aussehen
            else:
                src = f"data:image/png;base64,{base64.b64encode(raw).decode()}"
            symbole[sid] = {"word": e["word"], "src": src, "changes": e.get("changes", []),
                            "attribution": e.get("attribution", "symbole.urff.app"), "mirror": e.get("mirror")}
        if total > 200 * 1024:                              # die App bleibt so unter der Grenze von 800 KB (CODING_LERNAPPS.md)
            raise SystemExit(f"{app}: Bilder zusammen {total // 1024} KB, erlaubt sind 200 KB")
    data = {
        "manifest": manifest,
        "related": related,
        "symbole": symbole,
        "hefte": {k: {kk: vv for kk, vv in v.items() if kk != "seiten"} for k, v in all_hefte.items() if k in used},   # Seitendetails nur im Heft-Build
        "texts": texts,
        "assets": {"mascots": mascots, "icons": icons},
        "build": {"version": VERSION, "date": date.today().isoformat(), "scorm": scorm, "web": WEB},
    }

    def module(path: Path) -> str:
        return f"/* ===== {rel(path)} ===== */\n{read(path).rstrip()}\n"

    core_js = "\n".join(module(CORE / f"{name}.js") for name in CORE_MODULES)
    for comp in manifest.get("components", []):          # nur die im Manifest gelisteten Komponenten
        cpath = CORE / "components" / f"{comp}.js"
        if not cpath.exists():
            raise SystemExit(f"{app}: Komponente {comp} fehlt ({rel(cpath)})")
        core_js += "\n" + module(cpath)

    css = "/* ===== core/core.css ===== */\n" + read(CORE / "core.css")     # Kennzeilen: Spieler-Datei des Studios (core/components/spieler.js)
    for comp in manifest.get("components", []):          # Gestaltung der Komponenten (falls vorhanden)
        ccss = CORE / "components" / f"{comp}.css"
        if ccss.exists():
            css += f"\n/* ===== core/components/{comp}.css ===== */\n" + read(ccss)
    if (adir / "app.css").exists():
        css += f"\n/* ===== apps/{app}/app.css ===== */\n" + read(adir / "app.css")

    parts = {
        "__VERSION__": VERSION,
        "__TITLE__": manifest["title"],
        "__FONT400__": b64(ASSETS / "fonts" / "andika-400.woff2"),
        "__FONT700__": b64(ASSETS / "fonts" / "andika-700.woff2"),
        "__CSS__": css.rstrip(),
        "__DATA__": js_json(data),
        "__CORE_JS__": core_js.rstrip(),
        # optionale Datendatei der App (z. B. Sachsituationen) steht vor der App-Logik
        "__APP_JS__": ((module(adir / "data.js").rstrip() + "\n") if (adir / "data.js").exists() else "") + module(adir / "app.js").rstrip(),
    }
    html = read(CORE / "template.html")
    # In einem Durchgang ersetzen, damit Platzhalter-Namen im eingesetzten Code nicht erneut ersetzt werden.
    html = re.sub("|".join(map(re.escape, parts)), lambda mo: parts[mo.group(0)], html)
    if re.search(r"</script", core_js + parts["__APP_JS__"], re.I):
        raise SystemExit(f"{app}: '</script' im JavaScript gefunden – bitte umschreiben.")
    return manifest, html


def write_texts(app: str) -> Path:
    """Alle Kindertexte als Liste ausgeben, damit eine Lehrkraft sie gegenlesen kann (T13.6)."""
    out = DIST / "texte" / f"{app}_kindertexte.txt"
    out.parent.mkdir(parents=True, exist_ok=True)
    lines = [f"Kindertexte der App {app} – bitte gegenlesen (Rechtschreibung, kurze Sätze, Du-Form, Fachwörter wie in den Heften).",
             "Platzhalter in {Klammern} werden von der App ersetzt.", ""]
    for title, path in (("App-Texte (apps/%s/texts.json)" % app, APPS / app / "texts.json"), ("Gemeinsame Texte aller Apps (core/texts.json)", CORE / "texts.json")):
        lines += [title, "-" * len(title)]
        for key, val in json.loads(read(path)).items():
            spoken = None
            if isinstance(val, dict):                      # Q2: { text, spoken } – Vorlese-Fassung für Nichtleser
                val, spoken = val.get("text"), val.get("spoken")
            for v in (val if isinstance(val, list) else [val]):
                lines.append(f"[{key}]  {v}")
            for v in (spoken if isinstance(spoken, list) else [spoken] if spoken else []):
                lines.append(f"[{key} · vorgelesen]  {v}")
        lines.append("")
    manifest = json.loads(read(APPS / app / "manifest.json"))
    lines += ["Titel im Manifest", "-----------------", f"[title]  {manifest['title']}", f"[subtitle]  {manifest.get('subtitle', '')}"]
    lines += [f"[modus {m['id']}]  {m['title']}" for m in manifest["modes"]]
    lines += [f"[stufe {l['id']}]  {l['title']}" for l in manifest["levels"]]
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return out


def build(app: str, scorm: bool) -> bool:
    manifest, html = build_html(app, scorm=False)
    DIST.mkdir(exist_ok=True)
    out = DIST / manifest["file"]
    out.write_text(html, encoding="utf-8")
    size = out.stat().st_size
    note = "" if size <= SIZE_TARGET else ("  (über dem Ziel von 400 KB)" if size <= SIZE_LIMIT else "  FEHLER: über 800 KB")
    print(f"{rel(out)}  {size / 1024:.0f} KB{note}")
    print(f"{rel(write_texts(app))}")
    if scorm:
        _, shtml = build_html(app, scorm=True)
        zdir = DIST / "scorm"
        zdir.mkdir(exist_ok=True)
        zpath = zdir / (Path(manifest["file"]).stem + "_scorm.zip")
        ident = "GGS-PIXEL-" + re.sub(r"[^A-Za-z0-9]", "", manifest["id"]).upper()
        title = manifest["title"].replace("&", "&amp;").replace("<", "&lt;")
        with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
            for name, content in (("imsmanifest.xml", IMSMANIFEST.format(ident=ident, title=title)), ("index.html", shtml)):
                info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))     # feste Zeit: reproduzierbarer Build
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                z.writestr(info, content)
        print(f"{rel(zpath)}  {zpath.stat().st_size / 1024:.0f} KB")
    return size <= SIZE_LIMIT


# Lehrkraftansicht: Inhaltsbereiche der GI-Empfehlungen (Manifest-Feld „leitidee“, CODING_LERNAPPS.md 5.1)
AREAS = [("algorithmen", "Algorithmen"), ("sprachen", "Sprachen und Automaten"), ("daten", "Information und Daten"),
         ("systeme", "Informatiksysteme"), ("gesellschaft", "Informatik, Mensch und Gesellschaft")]


def zip_files(zpath: Path, files: list[Path]) -> None:
    """Sammel-ZIP mit fester Zeit (reproduzierbar). Bereits gepackte Dateien werden nur abgelegt."""
    zpath.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zpath, "w") as z:
        for f in files:
            info = zipfile.ZipInfo(f.name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_STORED if f.suffix == ".zip" else zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, f.read_bytes())


# Regal: Bereiche der Kinderansicht. Zuordnung nach dem Kürzel der App, im Manifest überschreibbar ("regal": "wege").
KID_AREAS = [("alltag", "Alltag"), ("wege", "Wege"), ("fehler", "Fehler suchen"), ("wiederholen", "Wiederholen"), ("ereignisse", "Ereignisse"),
             ("entscheiden", "Entscheiden"), ("zaehlen", "Zählen"), ("studio", "Studio")]
KID_AREA_BY_ID = {"a1": "alltag", "r1": "wege", "r2": "fehler", "r3": "wiederholen", "r4": "ereignisse", "r5": "entscheiden", "r6": "zaehlen", "s1": "studio"}
LP_ALL = ["F", "S", "Fuchs"]


def heft_labels(m: dict, all_hefte: dict) -> list[str]:
    """Alle Heftverweise eines Manifests als Heftnummer mit Titel (wie core/hefte.js), F- und Fuchs-Hefte eingeschlossen.
    Pixel-Hefte (mit eigener Nummer `nr`) nennen dazu die Seiten des Themas, die zu dieser App gehören („Heft 1 S. 10–16 …“)."""
    out = []
    for c in m.get("competences", []):
        for kind, refs in c.get("hefte", {}).items():
            for r in refs:
                t = all_hefte.get(r.split()[0])
                if not t:
                    continue
                nr = t["nr"] if t.get("nr") else f"Fuchs K{t['klasse']}-{t['heft']}" if t.get("reihe") == "Fuchs" else f"K{t['klasse']}-{t['heft']}" + ("F" if kind == "F" else "")
                if t.get("nr"):
                    pages = sorted(int(p) for p in t.get("seiten", {}))
                    if pages:
                        nr += f" S. {pages[0]}–{pages[-1]}" if len(pages) > 1 else f" S. {pages[0]}"
                lab = f"{nr} „{t['titel']}“"
                if lab not in out:
                    out.append(lab)
    return out


def app_standard_ids(m: dict) -> list[str]:
    """Standard-Kürzel einer App (alle Kompetenzen, ohne Doppelte, Reihenfolge wie core/standards.json)."""
    have = {k for c in m["competences"] for k in c["standards"]}
    return [k for k in STANDARD_IDS if k in have]


def link_data(m: dict) -> list[dict]:
    """Übungsformen mit Stufen und Lernwegen für den Link-Generator (nur gültige Parameter, wie engine.levels)."""
    levels = m.get("levels", [])
    if any(l.get("order") is not None for l in levels):
        levels = [x[2] for x in sorted(((l["order"] if l.get("order") is not None else i), i, l) for i, l in enumerate(levels))]
    out = []
    for mo in m["modes"]:
        ls = [l for l in levels if l["id"] in mo["levels"]] if "levels" in mo else levels
        out.append({"id": mo["id"], "title": mo["title"], "profiles": mo.get("profiles", LP_ALL), "free": bool(mo.get("free")),
                    "partner": bool(mo.get("partner")), "levels": [{"id": l["id"], "title": l["title"]} for l in ls]})
    return out


def build_index() -> Path:
    """Übersichtsseite dist/index.html: alle gebauten Apps mit Filter, Start und Downloads (HTML, SCORM).
    Vorschaubilder kommen aus dist/vorschau/ (node tests/vorschau.js); ohne Bild zeigt die Karte das Kürzel.
    Die Handbuchtexte (apps/<app>/handbuch.md, handbuch/grundlagen.md) stehen bei jeder Karte zum Aufklappen."""
    import handbuch
    area_id = {title: aid for aid, title in AREAS}
    all_hefte = json.loads(read(CORE / "hefte.json"))
    apps, htmls, zips = [], [], []
    for adir in sorted(p for p in APPS.iterdir() if (p / "manifest.json").exists()):
        m = json.loads(read(adir / "manifest.json"))
        check_manifest(adir.name, m)
        out = DIST / m["file"]
        if m.get("index") is False:                           # Demo-Apps stehen nicht in der Übersicht
            continue
        kid = m.get("regal") or KID_AREA_BY_ID.get(m["id"])
        if kid not in dict(KID_AREAS):
            raise SystemExit(f"{adir.name}: unbekannter Regal-Bereich {kid!r}")
        if not out.exists():                                  # noch nicht gebaut: im Regal ausgegraut, keine Karte zum Herunterladen
            apps.append({"code": m["id"].upper(), "title": m["title"], "subtitle": m.get("subtitle", ""), "klassen": m["klassen"],
                         "area": area_id.get(m["leitidee"], "algorithmen"), "kid": kid, "file": m["file"], "present": False,
                         "hefte": heft_labels(m, all_hefte), "standards": app_standard_ids(m), "lp": [], "modes": [], "link": []})
            continue
        if m["leitidee"] not in area_id:
            raise SystemExit(f"{adir.name}: unbekannte Leitidee {m['leitidee']!r} (Übersichtsseite)")
        stem = Path(m["file"]).stem
        scorm, shot = DIST / "scorm" / f"{stem}_scorm.zip", DIST / "vorschau" / f"{stem}.jpg"
        modes = []
        for mo in m["modes"]:
            note = [n for n, on in (("Partnerspiel", mo.get("partner")), ("frei", mo.get("free") and not mo.get("partner")),
                                    ("nur Fuchs", mo.get("profiles") == ["Fuchs"])) if on]
            modes.append({"title": mo["title"], "note": ", ".join(note)})
        apps.append({
            "code": m["id"].upper(), "title": m["title"], "subtitle": m.get("subtitle", ""), "klassen": m["klassen"],
            "area": area_id[m["leitidee"]], "kid": kid, "file": m["file"], "present": True, "size": out.stat().st_size,
            "hefte": heft_labels(m, all_hefte), "standards": app_standard_ids(m), "lp": [p for p in LP_ALL if any(p in mo.get("profiles", LP_ALL) for mo in m["modes"])],
            "link": link_data(m),
            **({"settings": {k: v for k, v in m.get("settings", {}).items() if k in m.get("settingsInfo", {})}, "settingsInfo": m["settingsInfo"],
                "requiredSettings": m.get("requiredSettings", [])} if m.get("settingsInfo") else {}),      # Einstellungen der App für den Link-Generator
            "scorm": f"scorm/{scorm.name}" if scorm.exists() else None, "scormSize": scorm.stat().st_size if scorm.exists() else 0,
            "shot": f"vorschau/{shot.name}" if shot.exists() else None,
            "partner": any(mo.get("partner") for mo in m["modes"]), "modes": modes,
            "hb": handbuch.for_index(adir, m),
        })
        htmls.append(out)
        if scorm.exists():
            zips.append(scorm)
    bulk = []
    for name, label, files in (("pixel_html.zip", "Alle Apps als HTML-Dateien", htmls), ("pixel_scorm.zip", "Alle SCORM-Pakete", zips)):
        if files:
            zip_files(DIST / "pakete" / name, files)
            bulk.append({"file": f"pakete/{name}", "label": label, "size": (DIST / "pakete" / name).stat().st_size})
    for h in HEFTE:                                    # gesetzte Hefte (build.py --hefte), wenn vorhanden
        n = h[len("heft"):]
        for name, label in ((f"{h}.pdf", f"Heft {n}"), (f"loesungs{h}.pdf", f"Lösungsheft {n}")):
            if (DIST / "hefte" / name).exists():
                bulk.append({"file": f"hefte/{name}", "label": label, "size": (DIST / "hefte" / name).stat().st_size})
    material = sorted((DIST / "material").glob("*.pdf")) if (DIST / "material").exists() else []
    if material:                                       # Unplugged-Material (build.py --material) als ein ZIP
        zip_files(DIST / "pakete" / "pixel_material.zip", material)
        bulk.append({"file": "pakete/pixel_material.zip", "label": "Unplugged-Material (PDF)", "size": (DIST / "pakete" / "pixel_material.zip").stat().st_size})
    data = {"areas": [{"id": aid, "title": title} for aid, title in AREAS if any(a["area"] == aid for a in apps if a["present"])], "apps": apps, "bulk": bulk,
            "kidAreas": [{"id": aid, "title": title} for aid, title in KID_AREAS], "web": WEB, "handbuch": handbuch.index_extra(),
            "standards": {"rahmen": [{"id": r["id"], "titel": r["titel"]} for r in STANDARDS["rahmen"]],
                          "list": [{k: st[k] for k in ("id", "rahmen", "art", "titel", "text", "stelle") if k in st} for st in STANDARDS["standards"]]}}
    parts = {
        "__VERSION__": VERSION,
        "__DATE__": date.today().strftime("%d.%m.%Y"),
        "__FONT400__": b64(ASSETS / "fonts" / "andika-400.woff2"),
        "__FONT700__": b64(ASSETS / "fonts" / "andika-700.woff2"),
        "__OWL__": svg_inline(ASSETS / "svg" / "eule-grau.svg").replace(' role="img" aria-label="Eule"', ""),
        "__DATA__": js_json(data),
        "__QR__": read(CORE / "qr.js"),
        "__GEAR__": svg_inline(ASSETS / "svg" / "icons" / "gear.svg"),
        "__SPEAKER__": svg_inline(ASSETS / "svg" / "icons" / "speaker.svg"),
        "__QRICON__": svg_inline(ASSETS / "svg" / "icons" / "qr.svg"),
    }
    html = re.sub("|".join(map(re.escape, parts)), lambda mo: parts[mo.group(0)], read(CORE / "index_template.html"))
    out = DIST / "index.html"
    out.write_text(html, encoding="utf-8")
    missing = sum(1 for a in apps if a["present"] and not a["shot"])
    absent = [a["code"] for a in apps if not a["present"]]
    print(f"{rel(out)}  {out.stat().st_size / 1024:.0f} KB  ({len(apps) - len(absent)} Apps" + (f", ausgegraut: {', '.join(absent)}" if absent else "") + (f", {missing} ohne Vorschaubild – node tests/vorschau.js" if missing else "") + ")")
    return out


def build_baukasten() -> Path:
    """Kursbaukasten dist/baukasten.html (nur für Lehrkräfte): Übungen einer App mit fester Vorgabe als HTML, SCORM-Paket oder Link.
    Die Seite holt die fertige App-Datei per fetch von derselben Adresse und setzt die Vorgabe ein (core/baukasten/lib.js)."""
    all_hefte = json.loads(read(CORE / "hefte.json"))
    apps = []
    for adir in sorted(p for p in APPS.iterdir() if (p / "manifest.json").exists()):
        m = json.loads(read(adir / "manifest.json"))
        if m.get("index") is False or not (DIST / m["file"]).exists():
            continue
        modes = link_data(m)
        for mo, src in zip(modes, m["modes"]):
            if src.get("unlock"):
                mo["unlock"] = src["unlock"]
        apps.append({"id": m["id"], "code": m["id"].upper(), "file": m["file"], "title": m["title"], "subtitle": m.get("subtitle", ""),
                     "klassen": m["klassen"], "hefte": heft_labels(m, all_hefte), "modes": modes, "settings": m.get("settings", {}),
                     "settingsInfo": m.get("settingsInfo", {}), "requiredSettings": m.get("requiredSettings", [])})
    bdir = CORE / "baukasten"
    parts = {
        "__VERSION__": VERSION,
        "__FONT400__": b64(ASSETS / "fonts" / "andika-400.woff2"),
        "__FONT700__": b64(ASSETS / "fonts" / "andika-700.woff2"),
        "__OWL__": svg_inline(ASSETS / "svg" / "eule-grau.svg").replace(' role="img" aria-label="Eule"', ""),
        "__CSS__": read(bdir / "baukasten.css").rstrip(),
        "__DATA__": js_json({"apps": apps, "web": WEB}),
        "__LIB__": read(bdir / "lib.js").rstrip(),
        "__UI__": read(bdir / "ui.js").rstrip(),
    }
    if re.search(r"</script", parts["__LIB__"] + parts["__UI__"], re.I):
        raise SystemExit("core/baukasten: '</script' im JavaScript gefunden – als '<\\/script' schreiben.")
    html = re.sub("|".join(map(re.escape, parts)), lambda mo: parts[mo.group(0)], read(bdir / "template.html"))
    out = DIST / "baukasten.html"
    out.write_text(html, encoding="utf-8")
    print(f"{rel(out)}  {out.stat().st_size / 1024:.0f} KB  (Kursbaukasten, {len(apps)} Apps)")
    return out


def node(*args: str) -> None:
    """Ruft ein Heft-Werkzeug (tools/heft/) auf; bricht bei Fehlern ab."""
    import subprocess
    r = subprocess.run(["node", *args], cwd=ROOT)
    if r.returncode:
        raise SystemExit(f"Abbruch: node {' '.join(args)}")


def build_hefte(flags: set) -> None:
    """Hefte (Auftrag 9): Aufgaben nachrechnen, Bilder aus dist/ rendern, .ablatt schreiben und mit abgen setzen."""
    node("tools/heft/pruefen.js")
    node("tools/heft/heft.js", "bilder", ",".join(HEFTE), WEB)     # Bilder aller Hefte in einem Lauf (heft/bilder/ ist gemeinsam)
    for h in HEFTE:
        if "--hefte" in flags:
            node("tools/heft/heft.js", "ablatt", h, str(ABGEN))
            node("tools/heft/heft.js", "verweise", h)
            node("tools/heft/heft.js", "setzen", h, str(ABGEN), str(DIST / "hefte"))


def main(argv: list[str]) -> int:
    flags = {a for a in argv if a.startswith("--")}
    names = [a for a in argv if not a.startswith("--")]
    unknown = flags - {"--scorm", "--all", "--index", "--handbuch", "--heftbilder", "--hefte", "--material"}
    if unknown:
        raise SystemExit(f"Unbekannte Option: {', '.join(sorted(unknown))}\n{__doc__}")
    if "--all" in flags:
        names = sorted(p.name for p in APPS.iterdir() if (p / "manifest.json").exists())
    if not names and not flags & {"--index", "--handbuch", "--heftbilder", "--hefte", "--material"}:
        raise SystemExit(__doc__)
    ok = True
    for app in names:
        if not (APPS / app / "manifest.json").exists():
            raise SystemExit(f"App nicht gefunden: apps/{app}/manifest.json")
        ok = build(app, "--scorm" in flags) and ok
    if flags & {"--heftbilder", "--hefte"}:
        build_hefte(flags)
    if "--material" in flags:
        node("tools/heft/material.js", str(DIST / "material"))
    if "--handbuch" in flags:
        import handbuch
        handbuch.build_handbook()
    if flags & {"--all", "--index", "--handbuch"}:
        build_index()
        build_baukasten()
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
