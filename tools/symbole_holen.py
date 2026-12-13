#!/usr/bin/env python3
"""Q3: Bilder von symbole.urff.app (CC BY 4.0) einmalig in der Entwicklungsumgebung holen.

    python3 tools/symbole_holen.py            # fehlende Begriffe holen, manifest.json und kontaktbogen.html schreiben
    python3 tools/symbole_holen.py --neu      # alle Begriffe neu holen
    python3 tools/symbole_holen.py --verdichten   # dazu vorhandene PNG mit pngquant verkleinern (Farbpalette)

Ablage: assets/symbole/<id>.svg (bevorzugt) oder <id>.png (transparent, auf 128 px verkleinert),
dazu assets/symbole/manifest.json mit id, revision, Suchwort, Bildadresse, Lizenz, Lizenz-URL, Namensangabe und Änderungen.
Die Apps rufen die Seite nie auf; build.py bettet nur die Bilder ein, die eine App nutzt (manifest.json der App: "symbole").
Bilder über 15 KB werden als PNG verkleinert; geht auch das nicht, wird das Bild nicht übernommen (Meldung).
Ein leer gezeichnetes SVG wird durch das PNG der Seite ersetzt. PNG bekommen mit pngquant eine Farbpalette (falls installiert)."""
import json
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "symbole"
API = "https://symbole.urff.app/api/v1/lookup?q="
MAX = 15 * 1024

# Begriffe für Pixel. Die Liste füllt sich mit den Apps, die Bilder brauchen (zuerst a1_alltag, Auftrag 6).
# Nur Bilder mit genau einem Gegenstand; Auswahl wird über den Kontaktbogen freigegeben.
TERMS: dict[str, list[str]] = {
    # a1_alltag (Auftrag 6): je Schritt eines Alltagsablaufs ein Gegenstand
    "Körperpflege": ["Zahnpasta", "Zahnbürste", "Becher", "Handtuch", "Wasserhahn", "Seife", "Schlafanzug", "Bett", "Buch"],
    "Küche": ["Milch", "Kakao", "Löffel", "Brot", "Butter", "Käse", "Teller", "Apfel", "Messer", "Schüssel", "Mehl", "Ei", "Backofen", "Kuchen", "Tomate", "Pizza"],
    "Garten": ["Schaufel", "Samen", "Gießkanne", "Blume", "Erde"],
    "Post": ["Stift", "Briefumschlag", "Briefmarke", "Briefkasten", "Brief"],
    "Kleidung": ["Socken", "Schuhe", "Hose", "Jacke", "Mütze", "Unterhose", "Pullover"],
    "Unterwegs": ["Ampel", "Helm", "Fahrrad", "Zebrastreifen"],
    "Geschenk": ["Geschenk", "Geschenkpapier", "Schere", "Klebeband", "Schleife"],
    # Heft 2 (Auftrag 18): Geräte für „Wo stecken Programme?“
    "Geräte": ["Klingel", "Toaster", "Tür", "Straßenlaterne", "Waschmaschine", "Fußball", "Aufzug", "Kasse"],
}


def get(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": "pixel-build (einmalige Bildbeschaffung)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
    return data if binary else json.loads(data.decode("utf-8"))


def shrink_png(src: bytes, dest: Path) -> bool:
    """PNG auf 128 px (längere Seite) verkleinern, mit ImageMagick oder Pillow, je nachdem was da ist."""
    tmp = dest.with_suffix(".orig.png")
    tmp.write_bytes(src)
    try:
        try:
            subprocess.run(["convert", str(tmp), "-resize", "128x128>", "-strip", "-define", "png:compression-level=9", str(dest)], check=True, capture_output=True)
        except (FileNotFoundError, subprocess.CalledProcessError):
            from PIL import Image
            im = Image.open(tmp); im.thumbnail((128, 128)); im.save(dest, optimize=True)
    finally:
        tmp.unlink(missing_ok=True)
    return dest.stat().st_size <= MAX


def leer(path: Path) -> bool:
    """Fast nichts zu sehen (unter 2 % deckende Pixel)? Dann ist beim Zeichnen etwas schiefgegangen."""
    from PIL import Image
    im = Image.open(path).convert("RGBA")
    a = im.getchannel("A").getdata()
    return sum(1 for x in a if x > 16) < 0.02 * len(a)


def verdichten(path: Path) -> bool:
    """PNG mit pngquant auf eine Farbpalette bringen (sieht gleich aus, etwa ein Fünftel der Größe). True, wenn es kleiner wurde."""
    tmp = path.with_suffix(".q.png")
    try:
        subprocess.run(["pngquant", "--quality=70-95", "--speed", "1", "--force", "--output", str(tmp), str(path)], check=True, capture_output=True)
    except (FileNotFoundError, subprocess.CalledProcessError):
        tmp.unlink(missing_ok=True)
        return False
    if tmp.stat().st_size < path.stat().st_size:
        tmp.replace(path)
        return True
    tmp.unlink(missing_ok=True)
    return False


def render_svg(svg: bytes, dest: Path) -> bool:
    """Großes SVG (meist nachgezeichnete Vorlage mit vielen Pfaden) transparent als PNG mit 128 px zeichnen;
    reicht das nicht für 15 KB, mit 64 Farben (ohne Rasterung). Ergebnis: True, wenn die Datei passt; dest.reduced zeigt die Farbreduktion."""
    tmp = dest.with_suffix(".tmp.svg")
    tmp.write_bytes(svg)
    render_svg.reduced = False
    try:
        for extra in ([], ["+dither", "-colors", "64"]):
            subprocess.run(["convert", "-background", "none", "-density", "96", str(tmp), "-resize", "128x128>", "-strip", *extra,
                            "-define", "png:compression-level=9", str(dest)], check=True, capture_output=True)
            if leer(dest):
                return False                      # ImageMagick zeichnet manche SVG leer: dann das PNG der Seite nehmen
            if dest.stat().st_size <= MAX:
                render_svg.reduced = bool(extra)
                return True
    except (FileNotFoundError, subprocess.CalledProcessError):
        return False
    finally:
        tmp.unlink(missing_ok=True)
    return False


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    man_path = OUT / "manifest.json"
    man = json.loads(man_path.read_text(encoding="utf-8")) if man_path.exists() and "--neu" not in sys.argv else {}
    words = []
    for theme, ws in TERMS.items():
        for w in ws:
            if w not in [x for x, _ in words]:
                words.append((w, theme))
    todo = [(w, th) for w, th in words if not any(v["word"] == w or w in v.get("woerter", []) for v in man.values())]
    for i in range(0, len(todo), 10):
        chunk = todo[i:i + 10]
        res = get(API + urllib.parse.quote(",".join(w for w, _ in chunk)))
        for (w, theme), r in zip(chunk, res["results"]):
            items = r.get("items") or []
            if not items:
                print("  – kein Bild für", w); continue
            it = items[0]
            sid = it["id"]
            entry = {"id": sid, "revision": it.get("revision"), "word": w, "theme": theme, "label": it.get("label"),
                     "license": it.get("license"), "licenseUrl": it.get("licenseUrl"), "attribution": it.get("attribution"),
                     "source": "https://symbole.urff.app", "changes": []}
            data = None
            if it.get("svgUrl"):
                data = get(it["svgUrl"], True)
                if len(data) <= MAX:
                    (OUT / f"{sid}.svg").write_bytes(data)
                    entry.update(file=f"{sid}.svg", imageUrl=it["svgUrl"])
                elif render_svg(data, OUT / f"{sid}.png"):          # großes SVG: transparent als PNG (128 px) zeichnen
                    entry.update(file=f"{sid}.png", imageUrl=it["svgUrl"], changes=["aus SVG als PNG gezeichnet", "verkleinert (128 px)"] + (["Farben reduziert"] if render_svg.reduced else []))
                else:
                    (OUT / f"{sid}.png").unlink(missing_ok=True)
                    data = None
            if "file" not in entry and it.get("transparentPngUrl"):
                png = get(it["transparentPngUrl"], True)
                if shrink_png(png, OUT / f"{sid}.png"):
                    entry.update(file=f"{sid}.png", imageUrl=it["transparentPngUrl"], changes=["verkleinert (128 px)"])
                else:
                    (OUT / f"{sid}.png").unlink(missing_ok=True)
                    print("  – zu groß, nicht übernommen:", w); continue
            if "file" not in entry:
                print("  – kein passendes Format:", w); continue
            if entry["file"].endswith(".png") and verdichten(OUT / entry["file"]):
                entry["changes"] = entry["changes"] + ["Farbpalette (pngquant)"]
            entry["approved"] = None              # Freigabe nach dem Kontaktbogen: true/false
            lab = (it.get("label") or "").lower()
            if lab != w.lower() and not lab.endswith(w.lower()):     # „Bastelschere“ für Schere passt, „Kreisverkehr“ für Kreisel nicht
                entry["approved"] = False            # anderes Wort gefunden (z. B. Kreisel → Kreisverkehr): nicht verwenden
                print(f"  ! {w}: gefunden wurde „{it.get('label')}“ – abgelehnt")
            if sid in man and man[sid]["word"] != w:          # dasselbe Bild für zwei Wörter (Brief, Briefumschlag): Eintrag und Freigabe behalten
                man[sid].setdefault("woerter", [])
                if w not in man[sid]["woerter"]:
                    man[sid]["woerter"].append(w)
                print(f"  = {w}: dasselbe Bild wie „{man[sid]['word']}“"); continue
            man[sid] = entry
            print(f"  ✔ {w:14} → {entry['file']} ({(OUT / entry['file']).stat().st_size // 1024} KB)")
        time.sleep(1)                             # die Seite schonen
    if "--verdichten" in sys.argv:                # vorhandene PNG nachträglich verkleinern
        for e in man.values():
            if e["file"].endswith(".png") and "Farbpalette (pngquant)" not in e["changes"] and verdichten(OUT / e["file"]):
                e["changes"] = e["changes"] + ["Farbpalette (pngquant)"]
                print("  ✔ verdichtet:", e["file"], (OUT / e["file"]).stat().st_size // 1024, "KB")
    man_path.write_text(json.dumps(dict(sorted(man.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    contact_sheet(man)
    print(len(man), "Bilder in assets/symbole/manifest.json")


def contact_sheet(man):
    """Kontaktbogen zur Freigabe: alle Bilder mit Suchwort, Thema, Datei und Größe."""
    import base64
    cells = []
    for sid, e in sorted(man.items(), key=lambda kv: (kv[1]["theme"], kv[1]["word"])):
        f = OUT / e["file"]
        mime = "image/svg+xml" if f.suffix == ".svg" else "image/png"
        src = "data:%s;base64,%s" % (mime, base64.b64encode(f.read_bytes()).decode())
        state = {True: "freigegeben", False: "abgelehnt", None: "offen"}[e.get("approved")]
        note = ('<br><i>' + e['hinweis'] + '</i>') if e.get('hinweis') else ''
        cells.append(f'<figure class="{state}"><img src="{src}" alt=""><figcaption><b>{e["word"]}</b><br>{e["theme"]} · {sid}<br>{f.suffix[1:].upper()} {f.stat().st_size // 1024} KB · {state}{note}</figcaption></figure>')
    html = ("<!doctype html><meta charset=utf-8><title>Kontaktbogen symbole.urff.app</title><style>body{font-family:sans-serif;margin:1rem}"
            "main{display:grid;grid-template-columns:repeat(auto-fill,minmax(9rem,1fr));gap:.8rem}figure{margin:0;padding:.5rem;border:1px solid #ccc;border-radius:.5rem;text-align:center}"
            "img{width:96px;height:96px;object-fit:contain}.abgelehnt{opacity:.55;background:#fbeaea}.freigegeben{background:#eaf7ea}figcaption{font-size:.8rem}</style>"
            "<h1>Kontaktbogen: Bilder von symbole.urff.app (CC BY 4.0)</h1><p>Prüfen: genau ein Gegenstand je Bild, für Spiegelaufgaben gespiegelt anders aussehend. "
            "Freigabe in assets/symbole/manifest.json (Feld approved: true/false).</p><main>" + "".join(cells) + "</main>")
    (OUT / "kontaktbogen.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    main()
