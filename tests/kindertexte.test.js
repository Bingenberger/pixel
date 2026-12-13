/* Durchsicht aller Kindertexte gegen den Wortspeicher (CODING_LERNAPPS.md 4.4, Auftrag 19).
   Gelesen werden alle texts.json: Kern, Apps, Hefte, Unplugged-Material.
   - verbotene Wörter (Code, Bug, Sprite, Loop, Script, Skript) kommen in keiner Datei vor; „QR-Code“ ist der Name des Bildes
   - „Variable“ steht nur im Handbuch, die Kinder sagen „Zähler“
   - „Schleife“ erst ab Klasse 3: nicht in Heft 1 und nicht in den Apps für Klasse 2 (Ausnahme: die Geschenkschleife in a1_alltag)
   - in einem Satz mit „Pixel“ kein „er“ oder „sie“ für Pixel (auch nicht ihn, ihm, sein …)
   - die Wortspeicher-Begriffe stehen in den Texten (Befehl, Programm, Reihenfolge, Wiederholung, Ereignis, Bedingung, Zähler, Figur, Bühne, Block)
   node tests/kindertexte.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');

let n = 0, fehler = 0;
function test(name, fn) { try { fn(); n++; } catch (e) { fehler++; console.log('✘ ' + name + '\n  ' + e.message); } }

const dateien = ['core/texts.json', 'heft/material/texts.json']
  .concat(fs.readdirSync(path.join(ROOT, 'apps')).sort().map(a => 'apps/' + a + '/texts.json'))
  .concat(fs.readdirSync(path.join(ROOT, 'heft')).sort().map(h => 'heft/' + h + '/texts.json'))
  .filter((f, i, a) => a.indexOf(f) === i && fs.existsSync(path.join(ROOT, f)));

function* blaetter(o, k) {
  if (typeof o === 'string') yield [k, o];
  else if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* blaetter(o[i], k + '[' + i + ']');
  else if (o && typeof o === 'object') for (const [a, b] of Object.entries(o)) yield* blaetter(b, k ? k + '.' + a : a);
}
const texte = dateien.flatMap(f => [...blaetter(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), '')].map(([k, t]) => ({ f, k, t })));
const klasse = f => { const m = f.match(/^apps\/([^/]+)\//); if (!m) return null; return JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', m[1], 'manifest.json'), 'utf8')).klassen; };

test('alle Textdateien gelesen', () => {
  assert.ok(dateien.length >= 13, dateien.join(', '));
  assert.ok(texte.length > 1000, 'Texte: ' + texte.length);
});

test('keine verbotenen Wörter (Code, Bug, Sprite, Loop, Script, Skript)', () => {
  const schlecht = texte.filter(x => /\b(Code|Bug|Sprite|Loop|Script|Skript)(s|e|en)?\b/i.test(x.t.replace(/QR-Codes?/g, '')));
  assert.deepStrictEqual(schlecht.map(x => x.f + ' ' + x.k + ': ' + x.t), []);
});

test('„Variable“ nur im Handbuch, nicht in Kindertexten', () => {
  assert.deepStrictEqual(texte.filter(x => /\bVariablen?\b/.test(x.t)).map(x => x.f + ' ' + x.k), []);
});

test('„Schleife“ erst ab Klasse 3', () => {
  const schlecht = texte.filter(x => /\bSchleifen?\b/.test(x.t) && !/\.geschenk\./.test(x.k) &&
    (x.f.startsWith('heft/heft1/') || (klasse(x.f) || [3])[0] < 3));
  assert.deepStrictEqual(schlecht.map(x => x.f + ' ' + x.k + ': ' + x.t), []);
});

test('Pixel ist nie „er“ oder „sie“', () => {
  const schlecht = [];
  for (const x of texte) for (const satz of x.t.split(/(?<=[.!?:])\s+|\n/)) {
    if (!/\bPixel\b/.test(satz)) continue;
    const ohne = satz.replace(/\b(Kreise|Male|Schreibe|Lege|Klebt|Ordne|Tippe|Zähle) sie\b/g, '');
    if (/\b(er|sie|ihr|ihn|ihm|sein|seine|seinen|seinem|seiner)\b/i.test(ohne)) schlecht.push(x.f + ' ' + x.k + ': ' + satz);
  }
  assert.deepStrictEqual(schlecht, []);
});

test('Wortspeicher-Begriffe kommen in den Kindertexten vor', () => {
  const alle = texte.map(x => x.t).join('\n');
  for (const w of ['Befehl', 'Programm', 'Reihenfolge', 'Schritt', 'Start', 'Ziel', 'testen', 'Fehler', 'Wiederholung', 'Schleife', 'Ereignis', 'Bedingung', 'Zähler', 'Figur', 'Bühne', 'Block'])
    assert.ok(new RegExp('\\b' + w, 'i').test(alle), w);
});

console.log(fehler ? `${fehler} von ${n + fehler} Tests fehlgeschlagen (Kindertexte).` : `${n} Tests bestanden (Kindertexte, ${dateien.length} Dateien, ${texte.length} Texte).`);
process.exit(fehler ? 1 : 0);
