#!/usr/bin/env python3
"""Tests zu Auftrag 19: Lehrerhandbuch, Vorschaubilder, Regal.   python3 tests/handbuch_test.py

- Der kleine Markdown-Leser kann Zwischenüberschriften und Tabellen (auch leere Zeilen zum Ausfüllen); eine Tabelle
  ohne Trennzeile bricht ab.
- Die Grundlagen haben alle Kapitel aus CODING_LERNAPPS.md 5.13, die 14 Prinzipien, alle Module mit Heftseiten aus
  core/hefte.json und den Beobachtungsbogen mit den fünf Bausteinen des Studios.
- Jede App nennt im Handbuch ihre Heftseiten (wie core/hefte.json); jede Übungsform hat ein Bildschirmfoto,
  jede App im Regal ein Vorschaubild.
- PDF und DOCX liegen in dist/handbuch/, jede App hat eine Seitenzahl.
- Das Regal nennt die Heftseiten und bietet Hefte, Lösungshefte und Material zum Herunterladen an."""
import io
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build as B  # noqa: E402
import handbuch as H  # noqa: E402

HEFTE = json.loads((ROOT / "core" / "hefte.json").read_text(encoding="utf-8"))


def regal() -> list[dict]:
    return [m for m in (json.loads((p / "manifest.json").read_text(encoding="utf-8")) for p in sorted(B.APPS.iterdir()) if (p / "manifest.json").exists()) if m.get("index") is not False]


def seiten(app: str) -> list[int]:
    """Seiten der Heft-Themen (Module), in denen eine App vorkommt (core/hefte.json)."""
    return sorted(int(n) for t in HEFTE.values() if any(a.split("/")[0] == app for s in t["seiten"].values() for a in s["apps"]) for n in t["seiten"])


class Markdown(unittest.TestCase):
    def test_zwischenueberschrift(self):
        self.assertEqual(H.md("### Teil\nText dazu"), "<h4>Teil</h4>\n<p>Text dazu</p>")

    def test_tabelle(self):
        html = H.md("| a | **b** |\n|---|---|\n| 1 | `x` |\n| | |")
        self.assertIn("<th>a</th><th><strong>b</strong></th>", html)
        self.assertIn("<td>1</td><td><code>x</code></td>", html)
        self.assertIn("<tr><td></td><td></td></tr>", html)

    def test_tabelle_ohne_trennzeile(self):
        with self.assertRaises(SystemExit):
            H.md("| a | b |\n| 1 | 2 |")


class Grundlagen(unittest.TestCase):
    chapters = {c["title"]: c["html"] for c in H.grundlagen()}

    def test_kapitel_aus_der_spezifikation(self):
        for t in ("Warum Programmieren in der Grundschule", "Standards", "Didaktische Prinzipien", "Fehlvorstellungen erkennen",
                  "Reihenplanung je Modul", "Einsatz in LearningView und Moodle", "Beobachtungsbogen zum Bausteine-Nachweis", "Fehlercodes"):
            self.assertIn(t, self.chapters)

    def test_vierzehn_prinzipien(self):
        for i in range(1, 15):
            self.assertIn(f"<td>D{i}</td>", self.chapters["Didaktische Prinzipien"])

    def test_module_mit_heftseiten(self):
        plan = self.chapters["Reihenplanung je Modul"]
        uebersicht = self.chapters["Module im Überblick"]
        for t in HEFTE.values():
            ps = sorted(int(n) for n in t["seiten"])
            self.assertIn(f"<h4>Modul {t['modul']}: {t['titel']}", plan)
            self.assertIn(f"{t['nr']}, S. {ps[0]}–{ps[-1]}", uebersicht)

    def test_beobachtungsbogen(self):
        bogen = self.chapters["Beobachtungsbogen zum Bausteine-Nachweis"]
        for b in ("Reihenfolge", "Wiederholung", "Ereignisse", "Entscheidung", "Zähler", "gelaufen"):
            self.assertIn(f"<td>{b}</td>", bogen)
        self.assertGreaterEqual(bogen.count("<tr><td></td>"), 8, "Zeilen zum Ausfüllen")

    def test_fehlvorstellungen_aus_dem_katalog(self):
        text = re.sub(r"<[^>]+>", "", self.chapters["Fehlvorstellungen erkennen"]).lower()
        for w in ("perspektive", "drehrichtung", "startfeld", "reihenfolge", "letzte befehl", "gleichzeitig", "sonst", "setze auf", "alten wert"):
            self.assertIn(w, text)


class Apps(unittest.TestCase):
    def test_heftbezug_mit_seiten(self):
        for m in regal():
            stem = Path(m["file"]).stem
            text = (B.APPS / stem / "handbuch.md").read_text(encoding="utf-8")
            line = re.search(r"^Heftbezug:.*$", text, re.M)
            self.assertIsNotNone(line, stem)
            ps = seiten(stem)
            self.assertTrue(ps, stem + ": keine Heftseite in core/hefte.json")
            self.assertIn(f"S. {ps[0]}–{ps[-1]}", line.group(0), stem)
            self.assertNotIn("Seitenzahlen folgen", line.group(0), stem)

    def test_bilder(self):
        for m in regal():
            stem = Path(m["file"]).stem
            self.assertTrue((B.DIST / "vorschau" / f"{stem}.jpg").exists(), stem + ": Vorschaubild (node tests/vorschau.js)")
            for mo in m["modes"]:
                self.assertTrue((H.BILDER / f"{stem}_{mo['id']}.jpg").exists(), f"{stem} {mo['id']}: Bild (node tests/handbuch_bilder.js)")

    def test_pdf_docx_und_seiten(self):
        self.assertTrue((H.OUT / H.PDF_NAME).exists())
        self.assertTrue((H.OUT / H.DOCX_NAME).exists())
        pages = json.loads(H.SEITEN.read_text(encoding="utf-8"))
        for m in regal():
            self.assertIn(m["id"].upper(), pages)


class Regal(unittest.TestCase):
    def test_heftbezug_mit_seiten(self):
        m = json.loads((B.APPS / "r1_wege" / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(B.heft_labels(m, HEFTE), ["Heft 1 S. 10–16 „Befehl und Reihenfolge“"])

    def test_downloads(self):
        html = (B.DIST / "index.html").read_text(encoding="utf-8")
        for f in ("pakete/pixel_html.zip", "pakete/pixel_scorm.zip", "hefte/heft1.pdf", "hefte/loesungsheft1.pdf", "hefte/heft2.pdf",
                  "hefte/loesungsheft2.pdf", "pakete/pixel_material.zip", "handbuch/pixel_lehrerhandbuch.pdf"):
            self.assertTrue('"' + f + '"' in html, f + " fehlt im Regal")
            self.assertTrue((B.DIST / f).exists(), f)


if __name__ == "__main__":
    res = unittest.TextTestRunner(stream=io.StringIO(), verbosity=0).run(unittest.defaultTestLoader.loadTestsFromModule(sys.modules[__name__]))
    for _, tb in res.failures + res.errors:
        print(tb)
    print(f"{res.testsRun - len(res.failures) - len(res.errors)} von {res.testsRun} Tests bestanden (Handbuch).")
    sys.exit(0 if res.wasSuccessful() else 1)
