#!/usr/bin/env python3
"""Prüft die gebauten Dateien in dist/ (T13.5): Dateigröße, keine Netzwerkzugriffe im Quelltext und keine Reste der Mathe-Lernapps
(Wort „Mathe“, Komponenten der Mathe-Apps, altes Speicher-Präfix; CODING_LERNAPPS.md Auftrag 0).
Erlaubt sind nur Namespace-URIs (z. B. http://www.w3.org/2000/svg) und die veröffentlichte Adresse der Apps
(build.WEB: Ziel der Direktlinks und QR-Codes, wird nie geladen) sowie die Ziel-Origin von LearningView (postMessage, wird nie geladen)."""
import re
import sys
import os
import zipfile
from pathlib import Path

DIST = Path(os.environ.get("PIXEL_DIST") or Path(__file__).resolve().parent.parent / "dist")
TARGET, LIMIT = 400 * 1024, 800 * 1024
ALLOWED = re.compile(r"https?://(www\.w3\.org/|www\.imsproject\.org/xsd/|www\.adlnet\.org/xsd/|www\.imsglobal\.org/xsd/|bingenberger\.github\.io/pixel/|symbole\.urff\.app|learningview\.org(?![/\w.])|creativecommons\.org/licenses/by/4\.0/)")
FORBIDDEN = [r"https?://", r"\bfetch\s*\(", r"XMLHttpRequest", r"\bWebSocket\b", r"\bEventSource\b", r"sendBeacon", r"\bimport\s*\(", r"<link\b", r"<script[^>]+\bsrc=", r"@import", r"url\(\s*(?!['\"]?data:)"]
# Komponenten und Kennungen, die es nur in den Mathe-Lernapps gibt (core/components/ dort, Stand d87fb1d)
MATHE = ["tokenfield", "abacus", "numberline", "dotfield", "shakebox", "numberhouse", "hundredchart", "placevalue", "openline", "groups",
         "multable", "pointfield", "plustable", "scheme", "money", "clock", "cubes", "net", "geoboard", "mirrorgrid", "towers", "calendar",
         "ruler", "balance", "tiles", "gridplan", "chart", "chance", "combi", "measure", "geodreieck", "vessel", "calculator", "recorder"]
# „Lehrplan Mathematik NRW“ ist ein Querbezug der Standards (CODING_LERNAPPS.md 4.1, core/standards.json) und bleibt erlaubt.
LEFTOVER = [(re.compile(r"(?<!Lehrplan )mathe", re.I), "Wort „Mathe“"), (re.compile(r"ggs-lernapps"), "altes Speicher-Präfix ggs-lernapps"),
            (re.compile(r"/\* ===== core/(?:components/)?(" + "|".join(MATHE) + r")\.(?:js|css) ===== \*/"), "Mathe-Komponente")]
fails = 0


def check(name: str, text: str) -> None:
    global fails
    for pat, what in LEFTOVER:
        for m in pat.finditer(text):
            line = text.count("\n", 0, m.start()) + 1
            print(f"  ✘ {name}:{line}: {what}: …{text[max(0, m.start() - 30):m.end() + 30]!r}")
            fails += 1
    for pat in FORBIDDEN:
        if name == "baukasten.html" and pat == r"\bfetch\s*\(":      # Kursbaukasten: holt die App-Dateien von derselben Adresse (relativ)
            bad = [m for m in re.finditer(r"\bfetch\s*\(([^,)]*)", text) if m.group(1).strip() != "app.file"]
            for m in bad:
                print(f"  ✘ {name}: fetch nur mit app.file erlaubt: {m.group(0)!r}")
            fails += len(bad)
            continue
        for m in re.finditer(pat, text):
            if pat.startswith("https?") and ALLOWED.match(text, m.start()):
                continue
            line = text.count("\n", 0, m.start()) + 1
            print(f"  ✘ {name}:{line}: verbotenes Muster {pat!r}: …{text[max(0, m.start() - 30):m.end() + 40]!r}")
            fails += 1


files = sorted(DIST.glob("*.html"))
if not files:
    sys.exit("Keine HTML-Dateien in dist/ – erst build.py ausführen.")
for f in files:
    size = f.stat().st_size
    state = "ok" if size <= TARGET else ("über dem Ziel 400 KB" if size <= LIMIT else "ÜBER DER OBERGRENZE 800 KB")
    print(f"{f.name}: {size / 1024:.0f} KB ({state})")
    if size > LIMIT:
        fails += 1
    check(f.name, f.read_text(encoding="utf-8"))
for z in sorted((DIST / "scorm").glob("*.zip")):
    with zipfile.ZipFile(z) as zf:
        names = sorted(zf.namelist())
        if names != ["imsmanifest.xml", "index.html"]:
            print(f"  ✘ {z.name}: unerwarteter Inhalt {names}")
            fails += 1
        check(z.name + "/index.html", zf.read("index.html").decode("utf-8"))
        check(z.name + "/imsmanifest.xml", zf.read("imsmanifest.xml").decode("utf-8"))
    print(f"scorm/{z.name}: {z.stat().st_size / 1024:.0f} KB")
for f in sorted(DIST.rglob("*.txt")) + sorted(DIST.rglob("*.json")):     # Gegenlese-Listen und Daten: nur auf Mathe-Reste prüfen
    for pat, what in LEFTOVER:
        for m in pat.finditer(f.read_text(encoding="utf-8")):
            print(f"  ✘ {f.relative_to(DIST)}: {what}")
            fails += 1
print("Größen- und Netzprüfung " + ("FEHLGESCHLAGEN" if fails else "bestanden."))
sys.exit(1 if fails else 0)
