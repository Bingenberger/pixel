/* Tests für die Bühne des Studios (core/components/buehne.js), Auftrag 11.
   node tests/buehne.test.js
   Abnahme: Projektformat prüfen (kaputt, zu groß, Grenzen, Unbekanntes verwerfen), zwei Figuren laufen gleichzeitig,
   Rand ist kein Fehler, Szenenwechsel, Vorschaubild aus dem Ausgangszustand. */
'use strict';
const assert = require('assert');
const path = require('path');
const ROOT = path.join(__dirname, '..');
globalThis.LA_DATA = { manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'profiles.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/buehne.js']
  .forEach(f => require(path.join(ROOT, 'core', f)));
const LA = globalThis.LA, Bu = LA.Buehne;

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const prog = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });

function geschichte() {
  const p = Bu.neu('Im Park', 1);
  const a = Bu.figur(p, 'katze'), b = Bu.figur(p, 'hund');
  a.start = { x: 2, y: 3, r: 'rechts' };
  b.start = { x: 12, y: 3, r: 'links' };
  a.programm = prog({ b: 'sage', text: 'Hallo!' }, { b: 'gehe', n: 3 }, { b: 'warte', n: 1 }, { b: 'sage', text: 'Spielst du mit?' });
  b.programm = prog({ b: 'gehe', n: 3 }, { b: 'warte', n: 1 }, { b: 'sage', text: 'Ja, gern!' }, { b: 'ton', ton: 'c' });
  return p;
}

test('neu und figur: Grenzen 8 Figuren, freie Startfelder, eigene ids', () => {
  const p = Bu.neu('Test', 2);
  assert.strictEqual(p.v, 1); assert.strictEqual(p.stufe, 2); assert.strictEqual(p.szenen.length, 1);
  for (let i = 0; i < 8; i++) assert.ok(Bu.figur(p, 'pixel'));
  assert.strictEqual(Bu.figur(p, 'pixel'), null, 'neunte Figur passt nicht');
  assert.strictEqual(new Set(p.figuren.map(f => f.id)).size, 8);
  assert.strictEqual(new Set(p.figuren.map(f => f.start.x + ',' + f.start.y)).size, 8, 'keine zwei Figuren auf einem Feld');
  assert.strictEqual(Bu.figur(Bu.neu(), 'drache'), null, 'unbekanntes Bild');
  assert.strictEqual(Bu.figurName(p, p.figuren[1]), 'Pixel 2');
});

test('pruefe: kaputte Dateien freundlich abweisen', () => {
  for (const roh of ['{kaputt', '"nur Text"', '[]', '{"v":2,"figuren":[]}', '{"v":1}', 'null']) {
    const r = Bu.pruefe(roh);
    assert.strictEqual(r.projekt, null, roh); assert.strictEqual(r.grund, 'kaputt', roh); assert.ok(r.probleme[0].length > 10);
  }
});

test('pruefe: zu große Datei und zu viele Blöcke', () => {
  const gross = JSON.stringify(Object.assign(Bu.neu(), { titel: 'x'.repeat(210 * 1024) }));
  assert.strictEqual(Bu.pruefe(gross).grund, 'gross');
  const p = Bu.neu();
  for (let i = 0; i < 3; i++) Bu.figur(p, 'ball').programm = prog(...Array.from({ length: 70 }, () => ({ b: 'gehe', n: 1 })));
  assert.strictEqual(Bu.pruefe(JSON.stringify(p)).grund, 'grenze');
  p.figuren.pop();
  assert.ok(Bu.pruefe(JSON.stringify(p)).projekt, '140 Blöcke gehen');
});

test('pruefe: Unbekanntes wird verworfen, Werte zurechtgerückt', () => {
  const roh = { v: 1, titel: '  Mein Zoo  ', stufe: 9, geheim: '<script>', zaehler: ['a', 'b', 'c', 'd'],
    szenen: [{ name: 'A', hintergrund: 'lava', x: 1 }, {}, {}, {}, {}],
    figuren: [
      { id: 'f1', bild: 'katze', start: { x: 40, y: 2, r: 'nordost' }, programm: prog({ b: 'gehe', n: 1 }), extra: 1 },
      { id: 'f1', bild: 'hund', start: { x: 3, y: 3, r: 'oben' }, programm: prog({ b: 'zaubere' }) },
      { id: 'f9', bild: 'drache', start: { x: 1, y: 1 } }
    ] };
  const r = Bu.pruefe(JSON.stringify(roh)), p = r.projekt;
  assert.ok(p);
  assert.strictEqual(p.titel, 'Mein Zoo'); assert.strictEqual(p.stufe, 1);
  assert.strictEqual(p.geheim, undefined);
  assert.strictEqual(p.szenen.length, 4); assert.strictEqual(p.szenen[0].hintergrund, 'leer');
  assert.deepStrictEqual(p.zaehler, ['a', 'b', 'c']);
  assert.strictEqual(p.figuren.length, 2, 'Drache verworfen');
  assert.deepStrictEqual(p.figuren[0].start, { x: 1, y: 2, r: 'rechts' });
  assert.strictEqual(p.figuren[0].extra, undefined);
  assert.notStrictEqual(p.figuren[1].id, 'f1', 'doppelte id wird ersetzt');
  assert.ok(r.probleme.some(t => /unbekannt/i.test(t)));
  assert.deepStrictEqual(Bu.pruefe(p).projekt, p, 'geprüftes Projekt bleibt gleich');
});

test('Geschichte mit zwei Figuren: beide laufen gleichzeitig', () => {
  const p = geschichte();
  const s = Bu.simulate(p);
  assert.strictEqual(s.ende.grund, 'fertig');
  const { f1, f2 } = s.zustand.figuren;
  assert.deepStrictEqual([f1.x, f1.y], [5, 3]); assert.deepStrictEqual([f2.x, f2.y], [9, 3]);
  assert.strictEqual(f1.sagt, 'Spielst du mit?'); assert.strictEqual(f2.sagt, 'Ja, gern!');
  const schritte = s.verlauf.filter(e => e.t === 'schritt').map(e => e.figur).join('');
  assert.ok(/f1f2|f2f1/.test(schritte), 'Schritte wechseln sich ab: ' + schritte);
  assert.ok(s.takte < 20, 'nebeneinander, nicht nacheinander: ' + s.takte);
  assert.deepStrictEqual(p.figuren[0].start, { x: 2, y: 3, r: 'rechts' }, 'Startlage bleibt im Projekt');
});

test('Rand: Figur bleibt stehen, Lauf geht weiter; gehe nach, drehe, gehe zu, verstecke', () => {
  const p = Bu.neu(); const f = Bu.figur(p, 'pixel');
  f.start = { x: 15, y: 1, r: 'rechts' };
  f.programm = prog({ b: 'gehe', n: 5 }, { b: 'sage', text: 'Rand!' }, { b: 'gehenach', r: 'oben', n: 2 }, { b: 'drehe', r: 'links' },
    { b: 'gehezu', x: 8, y: 6 }, { b: 'verstecke' });
  const s = Bu.simulate(p), z = s.zustand.figuren[f.id];
  assert.strictEqual(s.ende.grund, 'fertig');
  assert.ok(s.verlauf.some(e => e.t === 'rand'));
  assert.deepStrictEqual([z.x, z.y, z.r, z.sichtbar, z.sagt], [8, 6, 'links', false, 'Rand!']);
});

test('Szenen, Berühren und Bühnenmaße', () => {
  const p = Bu.neu(); p.szenen.push({ name: 'Nacht', hintergrund: 'nacht' });
  const a = Bu.figur(p, 'ball'), b = Bu.figur(p, 'stern');
  a.start = { x: 1, y: 1, r: 'rechts' }; b.start = { x: 3, y: 1, r: 'oben' };
  a.programm = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 2 },
    { b: 'falls', bed: { t: 'beruehrt', was: 'f2' }, tue: [{ b: 'szene', name: 'Nacht' }] }] }] };
  const s = Bu.simulate(p);
  assert.strictEqual(s.zustand.szene, 1);
  assert.ok(s.verlauf.some(e => e.t === 'szene' && e.nr === 1));
  assert.strictEqual(Bu.B, 16); assert.strictEqual(Bu.H, 12);
});

test('Wiederholbar und ohne Ausnahme bei 300 zufälligen Projekten', () => {
  const rng = LA.rng.mulberry32(7), bl = ['gehe', 'drehe', 'gehenach', 'sage', 'warte', 'zeige', 'verstecke', 'gehezu', 'ton'];
  for (let i = 0; i < 300; i++) {
    const p = Bu.neu();
    for (let k = 0; k < rng.int(1, 4); k++) {
      const f = Bu.figur(p, Object.keys(Bu.BILDER)[rng.int(0, Object.keys(Bu.BILDER).length - 1)]);
      f.programm = prog(...Array.from({ length: rng.int(0, 8) }, () => {
        const b = bl[rng.int(0, bl.length - 1)];
        return { b, n: rng.int(0, 20), r: ['oben', 'links', 'rechts', 'unten'][rng.int(0, 3)], text: 'Hi', x: rng.int(1, 16), y: rng.int(1, 12), ton: 'c' };
      }));
    }
    const a = Bu.simulate(p), b = Bu.simulate(Bu.pruefe(JSON.stringify(p)).projekt);
    assert.deepStrictEqual(a.zustand, b.zustand);
    for (const z of Object.values(a.zustand.figuren)) assert.ok(z.x >= 1 && z.x <= 16 && z.y >= 1 && z.y <= 12);
  }
});

test('Vorschaubild: SVG aus dem Ausgangszustand, Titel maskiert', () => {
  const p = geschichte(); p.titel = '<b>Park</b>';
  const v = Bu.vorschau(p);
  assert.ok(v.startsWith('<svg') && v.includes('viewBox="0 0 1600 1200"'));
  assert.ok(!v.includes('<b>') && v.includes('&lt;b&gt;'));
  assert.strictEqual(v, Bu.vorschau(p), 'gleich bei gleichem Projekt');
  assert.ok(!/<script|on\w+=/i.test(v));
});

(async () => {
  let n = 0;
  for (const [name, fn] of tests) {
    try { await fn(); n++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n' + (e.stack || e)); process.exitCode = 1; }
  }
  console.log(process.exitCode ? `${tests.length - n} von ${tests.length} Tests fehlgeschlagen (Bühne).` : `${n} Tests bestanden (Bühne).`);
})();
