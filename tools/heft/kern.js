/* kern.js – Kern der Lernapps in Node laden (für Heft-Build und Tests): Rasterwelt, Bühne, Interpreter, QR-Codes, Link-Generator
   und die Abläufe aus a1_alltag (LA.app.ABLAEUFE). Gibt { LA, a1, texte } zurück. */
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');

function laden() {
  if (globalThis.__heftKern) return globalThis.__heftKern;
  const a1 = require(path.join(ROOT, 'apps', 'a1_alltag', 'manifest.json'));
  const kern = require(path.join(ROOT, 'core', 'texts.json'));
  const a1t = require(path.join(ROOT, 'apps', 'a1_alltag', 'texts.json'));
  globalThis.LA_DATA = { manifest: a1, texts: Object.assign({}, kern, a1t), assets: { mascots: {}, icons: {} }, build: {} };
  ['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'preset.js', 'qr.js', 'link.js',
    'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/grid.js', 'components/buehne.js', 'components/blocks.js']
    .forEach(f => require(path.join(ROOT, 'core', f)));
  require(path.join(ROOT, 'apps', 'a1_alltag', 'app.js'));
  const LA = globalThis.LA;
  globalThis.__heftKern = { LA, a1: LA.app, texteA1: a1t, ROOT };
  return globalThis.__heftKern;
}
module.exports = { laden, ROOT };
