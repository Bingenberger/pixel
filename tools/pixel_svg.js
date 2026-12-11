#!/usr/bin/env node
/* Schreibt die Figur Pixel als SVG-Dateien für Heft und Handbuch: assets/svg/pixel/pixel_<zustand>_<richtung>.svg
   (4 Zustände × 4 Richtungen). Quelle ist core/components/pixel.js; tests/grid.test.js prüft, dass die Dateien aktuell sind.
   Aufruf: node tools/pixel_svg.js */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
require(path.join(ROOT, 'core', 'components', 'pixel.js'));
const P = globalThis.LA.Pixel;
const out = path.join(ROOT, 'assets', 'svg', 'pixel');
fs.mkdirSync(out, { recursive: true });
let n = 0;
for (const z of P.ZUSTAENDE) for (const r of P.RICHTUNGEN) {
  fs.writeFileSync(path.join(out, `pixel_${z}_${r}.svg`), P.svg(z, { richtung: r }) + '\n');
  n++;
}
console.log(`${n} Dateien in ${path.relative(ROOT, out)}/`);
