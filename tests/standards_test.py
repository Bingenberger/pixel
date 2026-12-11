#!/usr/bin/env python3
"""Tests zu Auftrag 1 (K5): Standards und Fehlercodes.   python3 tests/standards_test.py

- core/standards.json und core/errorcodes.json enthalten genau die Kürzel aus CODING_LERNAPPS.md 4.1 und 4.3.
- build.py bricht ab bei Kompetenz ohne Standard, bei unbekanntem Standard-Kürzel und bei unbekanntem Fehlercode
  (Funktion und echter Build-Aufruf mit PIXEL_APPS).
- Alle Apps im Repository bestehen die Prüfung.
- Das Handbuch hat die Tabellen „Standards“ und „Fehlercodes“, jede App nennt ihre Standards."""
import copy
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build as B  # noqa: E402
import handbuch as H  # noqa: E402

SPEC = (ROOT / "CODING_LERNAPPS.md").read_text(encoding="utf-8")
K0 = json.loads((ROOT / "apps" / "k0_demo" / "manifest.json").read_text(encoding="utf-8"))


def spec_section(head: str) -> str:
    i = SPEC.index(head)
    j = SPEC.index("\n### ", i + 1)
    return SPEC[i:j]


def manifest(**change) -> dict:
    m = copy.deepcopy(K0)
    m.update(change)
    return m


class Katalog(unittest.TestCase):
    def test_standards_wie_in_der_spezifikation(self):
        want = set(re.findall(r"`((?:GI|LP|MKR|KMK)-[A-Z0-9.\-]+)`", spec_section("### 4.1")))
        have = [s["id"] for s in B.STANDARDS["standards"]]
        self.assertEqual(len(have), len(set(have)), "Kürzel doppelt")
        self.assertEqual(set(have), want)

    def test_standards_aufbau(self):
        rahmen = {r["id"] for r in B.STANDARDS["rahmen"]}
        ids = {s["id"] for s in B.STANDARDS["standards"]}
        self.assertEqual(B.STANDARDS["version"], 1)
        for s in B.STANDARDS["standards"]:
            self.assertIn(s["rahmen"], rahmen, s["id"])
            self.assertTrue(s["titel"].strip(), s["id"])
            if "oben" in s:
                self.assertIn(s["oben"], ids, s["id"])
        for r in B.STANDARDS["rahmen"]:
            self.assertTrue(r["titel"] and r["quelle"].startswith("http") or r["id"] == "QUER", r["id"])

    def test_modultabelle_nutzt_nur_bekannte_kuerzel(self):
        codes = set(re.findall(r"\b((?:GI|LP|MKR|KMK)-[A-Z0-9.\-]*[A-Z0-9])", spec_section("### 4.5")))
        self.assertTrue(codes)
        self.assertLessEqual(codes, set(B.STANDARD_IDS))

    def test_fehlercodes_wie_in_der_spezifikation(self):
        want = set(re.findall(r"`([A-Z_]+(?:±1)?)`", spec_section("### 4.3")))
        have = [c["id"] for c in B.ERRORCODES["codes"]]
        self.assertEqual(len(have), len(set(have)), "Fehlercode doppelt")
        self.assertEqual(set(have), want)
        self.assertEqual(B.ERRORCODES["version"], 1)
        for c in B.ERRORCODES["codes"]:
            self.assertTrue(c["text"].strip(), c["id"])


class Pruefung(unittest.TestCase):
    def fails(self, m: dict, *words: str):
        with self.assertRaises(SystemExit) as e:
            B.check_manifest("test", m)
        for w in words:
            self.assertIn(w, str(e.exception))

    def test_gueltiges_manifest(self):
        B.check_manifest("k0_demo", manifest())

    def test_kompetenz_ohne_standard(self):
        c = dict(K0["competences"][0])
        del c["standards"]
        self.fails(manifest(competences=[c]), "befehl", "ohne Standard")
        c["standards"] = []
        self.fails(manifest(competences=[c]), "befehl", "ohne Standard")

    def test_unbekanntes_kuerzel(self):
        c = dict(K0["competences"][0], standards=["GI-I2-K2", "GI-I9"])
        self.fails(manifest(competences=[c]), "GI-I9", "core/standards.json")

    def test_rahmen_kuerzel_ist_kein_standard(self):
        c = dict(K0["competences"][0], standards=["MKR"])
        self.fails(manifest(competences=[c]), "MKR")

    def test_unbekannter_fehlercode(self):
        self.fails(manifest(errorCodes={"LINKS_RECHTS": "x", "RATEN": "y"}), "RATEN", "core/errorcodes.json")

    def test_manifest_format(self):
        m = manifest()
        del m["format"]
        self.fails(m, "format")
        self.fails(manifest(format=1), "format")

    def test_alle_apps_bestehen(self):
        for adir in sorted((ROOT / "apps").iterdir()):
            if (adir / "manifest.json").exists():
                B.check_manifest(adir.name, json.loads((adir / "manifest.json").read_text(encoding="utf-8")))


class BuildBrichtAb(unittest.TestCase):
    """Echter Aufruf von build.py gegen eine Kopie von k0_demo mit fehlerhaftem Manifest."""

    def run_build(self, m: dict, *args: str):
        with tempfile.TemporaryDirectory() as tmp:
            apps, dist = Path(tmp) / "apps", Path(tmp) / "dist"
            shutil.copytree(ROOT / "apps" / "k0_demo", apps / "k0_demo")
            (apps / "k0_demo" / "manifest.json").write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
            r = subprocess.run([sys.executable, str(ROOT / "build.py"), *args], cwd=ROOT, capture_output=True, text=True,
                               env=dict(os.environ, PIXEL_APPS=str(apps), PIXEL_DIST=str(dist)))
            return r, (dist / "k0_demo.html").exists()

    def test_ohne_standard(self):
        c = {k: v for k, v in K0["competences"][0].items() if k != "standards"}
        r, built = self.run_build(manifest(competences=[c]), "k0_demo")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("ohne Standard", r.stderr)
        self.assertFalse(built, "keine Datei bei fehlerhaftem Manifest")

    def test_unbekanntes_kuerzel_auch_bei_all(self):
        c = dict(K0["competences"][0], standards=["MKR-7.1"])
        r, built = self.run_build(manifest(competences=[c], index=True), "--all")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("MKR-7.1", r.stderr)
        self.assertFalse(built)

    def test_gueltig_baut(self):
        r, built = self.run_build(manifest(), "k0_demo")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertTrue(built)


class Handbuch(unittest.TestCase):
    def test_tabellen_in_den_grundlagen(self):
        chapters = {c["title"]: c["html"] for c in H.grundlagen()}
        self.assertIn("Standards", chapters)
        self.assertIn("Fehlercodes", chapters)
        for s in B.STANDARDS["standards"]:
            self.assertIn(f">{s['id']}<", chapters["Standards"])
        for c in B.ERRORCODES["codes"]:
            self.assertIn(f">{c['id']}<", chapters["Fehlercodes"])

    def test_tabelle_nennt_apps(self):
        m = manifest(index=True)
        html = H.standards_html([m])
        row = re.search(r'<tr id="std-GI-I2-K2">.*?</tr>', html, re.S).group(0)
        self.assertIn("K0", row)
        row = re.search(r'<tr id="std-MKR-6.4">.*?</tr>', html, re.S).group(0)
        self.assertNotIn("K0", row)

    def test_app_nennt_standards(self):
        with redirect_stdout(io.StringIO()):
            d = H.app_data(ROOT / "apps" / "k0_demo")
        self.assertTrue(d["standards"])
        self.assertTrue(all(re.match(r"^(GI|LP|MKR|KMK)-\S+ ", s) for s in d["standards"]))


if __name__ == "__main__":
    res = unittest.TextTestRunner(stream=io.StringIO(), verbosity=0).run(unittest.defaultTestLoader.loadTestsFromModule(sys.modules[__name__]))
    for name, tb in res.failures + res.errors:
        print("✘", name, "\n", tb)
    if not res.wasSuccessful():
        print(f"{len(res.failures) + len(res.errors)} von {res.testsRun} Tests fehlgeschlagen (Standards).")
        sys.exit(1)
    print(f"{res.testsRun} Tests bestanden (Standards).")
