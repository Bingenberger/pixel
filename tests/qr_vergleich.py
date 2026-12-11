#!/usr/bin/env python3
"""Prüft core/qr.js gegen die Python-Bibliothek qrcode: Für gleiche Version, Fehlerkorrektur und Maske
muss jedes Modul übereinstimmen. Aufruf: python3 tests/qr_vergleich.py   (braucht node und pip-Paket qrcode)"""
import json
import subprocess
import sys
from pathlib import Path

import qrcode
from qrcode.util import QRData, MODE_8BIT_BYTE

ROOT = Path(__file__).resolve().parent.parent
TEXTS = [
    "A",
    "https://bingenberger.github.io/mathe_lernapps/g3_kombinieren.html?modus=ordne&stufe=2&profil=F",
    "https://bingenberger.github.io/mathe_lernapps/a3_rechenrahmen100.html?modus=rechnen&stufe=4&profil=Fuchs&lock=1",
    "Zahlenmauern, Lücken überall – Stufe 3 · Größen ÄÖÜ ß " * 3,
    "x" * 400,
]
LEVELS = {"L": qrcode.constants.ERROR_CORRECT_L, "M": qrcode.constants.ERROR_CORRECT_M,
          "Q": qrcode.constants.ERROR_CORRECT_Q, "H": qrcode.constants.ERROR_CORRECT_H}

js = """
const g = globalThis; g.LA = {};
require(%r);
const out = [];
for (const t of %s) for (const e of ['L', 'M', 'Q', 'H']) for (let m = -1; m < 8; m++) {
  const q = LA.qr.encode(t, e, m < 0 ? null : m);
  const rows = [];
  for (let y = 0; y < q.size; y++) { let r = ''; for (let x = 0; x < q.size; x++) r += q.dark(x, y) ? '1' : '0'; rows.push(r); }
  out.push({ t, e, m, version: q.version, mask: q.mask, rows });
}
console.log(JSON.stringify(out));
""" % (str(ROOT / "core" / "qr.js"), json.dumps(TEXTS))
res = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)

fails = checks = 0
for r in res:
    q = qrcode.QRCode(version=r["version"], error_correction=LEVELS[r["e"]], box_size=1, border=0, mask_pattern=r["mask"])
    q.add_data(QRData(r["t"].encode("utf-8"), mode=MODE_8BIT_BYTE))
    q.make(fit=False)
    ref = ["".join("1" if c else "0" for c in row) for row in q.get_matrix()]
    checks += 1
    if ref != r["rows"]:
        fails += 1
        print(f"  ✘ {r['t'][:30]!r} {r['e']} Maske {r['mask']} Version {r['version']}")
    # kleinste passende Version wie die Referenz?
    if r["m"] < 0:
        q2 = qrcode.QRCode(error_correction=LEVELS[r["e"]], border=0)
        q2.add_data(QRData(r["t"].encode("utf-8"), mode=MODE_8BIT_BYTE))
        q2.make(fit=True)
        checks += 1
        if q2.version != r["version"]:
            fails += 1
            print(f"  ✘ Version {r['version']} statt {q2.version} für {r['t'][:30]!r} {r['e']}")
versions = sorted({r["version"] for r in res})
print(f"{checks} Vergleiche, {fails} Abweichungen (Versionen {versions[0]}–{versions[-1]})")
sys.exit(1 if fails else 0)
