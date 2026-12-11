/* Tests der Rasterwelt ohne Browser (core/components/grid.js, pixel.js), Auftrag 3.   node tests/grid.test.js
   Welt als reine Daten, simulate (Endzustand und Verlauf), Wände, Rand, Ziele, Sammeldinge, Malspur, Abfragen,
   Übereinstimmung von simulate mit dem Schritt-Lauf, Figur-Dateien in assets/svg/pixel/ aktuell. Den animierten Lauf prüft tests/e2e_grid.js. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
globalThis.LA_DATA = { manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/grid.js'].forEach(f => require(path.join(ROOT, 'core', f)));
const LA = globalThis.LA;
const G = LA.Grid;

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const prog = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const B = (b, felder, tue, sonst) => Object.assign({ b }, felder, tue ? { tue } : {}, sonst ? { sonst } : {});
const welt = extra => Object.assign({ b: 5, h: 5, figur: { x: 1, y: 1, r: 'oben' } }, extra);
const pos = z => [z.figur.x, z.figur.y, z.figur.r];

test('Welt als reine Daten: Grundform, Kopie, JSON', () => {
  const d = welt({ ziele: [[3, 3]], dinge: [{ x: 2, y: 2 }] });
  const n = G.normalisiere(d);
  assert.deepStrictEqual(n, { b: 5, h: 5, waende: [], figur: { x: 1, y: 1, r: 'oben' }, ziele: [[3, 3]], dinge: [{ x: 2, y: 2, art: 'blatt' }], spur: [], vorlage: [], malen: false, sichtbar: true, sagt: '', gesammelt: [] });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(n)), n);
  n.figur.x = 4;
  assert.strictEqual(d.figur.x, 1, 'normalisiere kopiert');
  assert.deepStrictEqual(G.pruefe(d), []);
});

test('pruefe: Größe, Figur, Ziele, Dinge, Wände nur zwischen Nachbarfeldern', () => {
  const bad = [
    [welt({ b: 0 }), /Größe/], [welt({ b: 17 }), /Größe/], [welt({ h: 13 }), /Größe/],
    [welt({ figur: { x: 6, y: 1, r: 'oben' } }), /Figur/], [welt({ figur: { x: 1, y: 1, r: 'vorn' } }), /Blickrichtung/],
    [welt({ ziele: [[0, 1]] }), /Ziel/], [welt({ dinge: [{ x: 9, y: 1 }] }), /Ding/], [welt({ dinge: [{ x: 1, y: 2, art: 'auto' }] }), /Ding/],
    [welt({ waende: [[1, 1, 3, 1]] }), /Wand/], [welt({ waende: [[1, 1, 2, 2]] }), /Wand/], [welt({ waende: [[5, 5, 6, 5]] }), /Wand/]
  ];
  for (const [w, re] of bad) assert.ok(G.pruefe(w).some(x => re.test(x)), JSON.stringify(w) + ' → ' + G.pruefe(w));
  assert.deepStrictEqual(G.pruefe(welt({ b: 16, h: 12, waende: [[1, 1, 1, 2], [2, 2, 3, 2]], dinge: [{ x: 4, y: 4, art: 'beere' }, { x: 4, y: 5, art: 'muenze' }] })), []);
  assert.deepStrictEqual(G.DINGE, ['blatt', 'beere', 'muenze']);
});

test('simulate: gehe in Blickrichtung, drehe, Verlauf je Feld', () => {
  const r = G.simulate(welt(), prog(B('gehe', { n: 2 }), B('drehe', { r: 'rechts' }), B('gehe', { n: 1 })));
  assert.deepStrictEqual(pos(r.zustand), [2, 3, 'rechts']);
  assert.deepStrictEqual(r.verlauf, [
    { t: 'schritt', von: [1, 1], nach: [1, 2], r: 'oben' }, { t: 'schritt', von: [1, 2], nach: [1, 3], r: 'oben' },
    { t: 'drehe', von: 'oben', nach: 'rechts' }, { t: 'schritt', von: [1, 3], nach: [2, 3], r: 'rechts' }]);
  assert.deepStrictEqual([r.ende.grund, r.takte], ['fertig', 4]);
  assert.deepStrictEqual(r.weg, [[1, 1], [1, 2], [1, 3], [2, 3]]);
});

test('simulate: Wand und Rand halten an (stutzt), Endzustand davor', () => {
  const w = G.simulate(welt({ waende: [[1, 2, 1, 3]] }), prog(B('gehe', { n: 4 }), B('drehe', { r: 'links' })));
  assert.deepStrictEqual(pos(w.zustand), [1, 2, 'oben']);
  assert.deepStrictEqual(w.verlauf.slice(-1), [{ t: 'stoss', bei: [1, 2], r: 'oben' }]);
  assert.deepStrictEqual([w.ende.grund, w.ende.info, w.ende.pfad], ['welt', 'wand', [0, 'tue', 0]]);
  const rand = G.simulate(welt(), prog(B('drehe', { r: 'links' }), B('gehe', { n: 1 })));
  assert.deepStrictEqual([pos(rand.zustand), rand.ende.info], [[1, 1, 'links'], 'wand']);
  assert.ok(rand.verlauf.some(e => e.t === 'stoss'));
});

test('gehe nach oben/unten/links/rechts: Pixel dreht sich in Laufrichtung', () => {
  const r = G.simulate(welt(), prog(B('gehenach', { r: 'rechts', n: 2 }), B('gehenach', { r: 'oben' })));
  assert.deepStrictEqual(pos(r.zustand), [3, 2, 'oben']);
  assert.deepStrictEqual(r.verlauf.map(e => e.t), ['drehe', 'schritt', 'schritt', 'drehe', 'schritt']);
  const gleich = G.simulate(welt(), prog(B('gehenach', { r: 'oben' })));
  assert.deepStrictEqual(gleich.verlauf.map(e => e.t), ['schritt'], 'schon richtig gedreht: keine Drehung');
});

test('Ziele: amZiel, alleZiele, Ereignis beim Betreten', () => {
  const w = welt({ ziele: [[1, 3], [3, 3]] });
  const r = G.simulate(w, prog(B('gehe', { n: 2 }), B('drehe', { r: 'rechts' }), B('gehe', { n: 2 })));
  assert.deepStrictEqual([r.amZiel, r.alleZiele], [true, true]);
  assert.deepStrictEqual(r.verlauf.filter(e => e.t === 'ziel').map(e => e.bei), [[1, 3], [3, 3]]);
  const halb = G.simulate(w, prog(B('gehe', { n: 2 })));
  assert.deepStrictEqual([halb.amZiel, halb.alleZiele], [true, false]);
  const vorbei = G.simulate(w, prog(B('gehe', { n: 3 })));
  assert.deepStrictEqual([vorbei.amZiel, vorbei.alleZiele], [false, false], 'über das Ziel hinaus');
});

test('Sammeldinge: beim Betreten eingesammelt, auch nach gehe zu', () => {
  const w = welt({ dinge: [{ x: 1, y: 2 }, { x: 4, y: 4, art: 'beere' }] });
  const r = G.simulate(w, prog(B('gehe', { n: 1 }), B('gehezu', { x: 4, y: 4 })));
  assert.deepStrictEqual(r.zustand.dinge, []);
  assert.deepStrictEqual(r.zustand.gesammelt, [{ x: 1, y: 2, art: 'blatt' }, { x: 4, y: 4, art: 'beere' }]);
  assert.strictEqual(r.alleDinge, true);
  assert.deepStrictEqual(r.verlauf.filter(e => e.t === 'sammle').map(e => e.bei), [[1, 2], [4, 4]]);
  assert.deepStrictEqual(r.verlauf.find(e => e.t === 'springe'), { t: 'springe', von: [1, 2], nach: [4, 4] });
  const rest = G.simulate(w, prog(B('gehe', { n: 1 })));
  assert.deepStrictEqual([rest.alleDinge, rest.zustand.dinge.length], [false, 1]);
  const zweimal = G.simulate(welt({ dinge: [{ x: 1, y: 2 }] }), prog(B('gehe', { n: 1 }), B('drehe', { r: 'rechts' }), B('drehe', { r: 'rechts' }), B('gehe', { n: 1 }), B('drehe', { r: 'rechts' }), B('drehe', { r: 'rechts' }), B('gehe', { n: 1 })));
  assert.strictEqual(zweimal.verlauf.filter(e => e.t === 'sammle').length, 1, 'jedes Ding nur einmal');
});

test('gehe zu Feld: nur innerhalb des Spielfelds', () => {
  const r = G.simulate(welt(), prog(B('gehezu', { x: 9, y: 9 })));
  assert.deepStrictEqual(pos(r.zustand), [5, 5, 'oben']);
});

test('Malspur: nur mit malen, je Schritt eine Strecke', () => {
  const p = prog(B('wiederhole', { n: 4 }, [B('gehe', { n: 2 }), B('drehe', { r: 'rechts' })]));
  const ohne = G.simulate(welt(), p);
  assert.deepStrictEqual(ohne.zustand.spur, []);
  const mit = G.simulate(welt({ malen: true }), p);
  assert.deepStrictEqual(mit.zustand.spur, [[1, 1, 1, 2], [1, 2, 1, 3], [1, 3, 2, 3], [2, 3, 3, 3], [3, 3, 3, 2], [3, 2, 3, 1], [3, 1, 2, 1], [2, 1, 1, 1]]);
  assert.deepStrictEqual(pos(mit.zustand), [1, 1, 'oben']);
  const sprung = G.simulate(welt({ malen: true }), prog(B('gehezu', { x: 3, y: 3 })));
  assert.deepStrictEqual(sprung.zustand.spur, [], 'Springen malt nicht');
});

test('Vorlage: vorgezeichnetes Bild (Striche zwischen Nachbarfeldern), ohne Wirkung auf den Lauf', () => {
  const v = [[1, 1, 1, 2], [1, 2, 2, 2]];
  const d = welt({ vorlage: v, malen: true });
  assert.deepStrictEqual(G.normalisiere(d).vorlage, v);
  assert.deepStrictEqual(G.pruefe(d), []);
  assert.deepStrictEqual(G.pruefe(welt({ vorlage: [[1, 1, 3, 1]] })), ['Strich 1 der Vorlage liegt nicht zwischen zwei Nachbarfeldern.']);
  assert.deepStrictEqual(G.pruefe(welt({ vorlage: [[5, 5, 6, 5]] })), ['Strich 1 der Vorlage liegt nicht zwischen zwei Nachbarfeldern.']);
  const r = G.simulate(d, prog(B('gehe', { n: 1 })));
  assert.deepStrictEqual(r.zustand.vorlage, v, 'bleibt im Zustand');
  assert.deepStrictEqual(r.zustand.spur, [[1, 1, 1, 2]]);
});

test('Abfragen: Feld vorn/links/rechts frei (aus Sicht der Figur), Rand berühren', () => {
  const w = welt({ figur: { x: 2, y: 2, r: 'rechts' }, waende: [[2, 2, 3, 2]] });
  const frage = wo => G.simulate(w, prog(B('falls', { bed: { t: 'frei', wo } }, [B('sage', { text: 'frei' })], [B('sage', { text: 'zu' })]))).zustand.sagt;
  assert.deepStrictEqual([frage('vorn'), frage('links'), frage('rechts')], ['zu', 'frei', 'frei'], 'Blick nach rechts: vorn ist die Wand');
  const unten = G.simulate(welt({ figur: { x: 2, y: 1, r: 'rechts' } }), prog(B('falls', { bed: { t: 'frei', wo: 'rechts' } }, [B('sage', { text: 'frei' })], [B('sage', { text: 'zu' })])));
  assert.strictEqual(unten.zustand.sagt, 'zu', 'rechts von Pixel (Blick nach rechts) ist unten: Rand');
  const bis = G.simulate(welt({ figur: { x: 3, y: 3, r: 'links' } }), prog(B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })])));
  assert.deepStrictEqual(pos(bis.zustand), [1, 3, 'links']);
});

test('sage, zeige, verstecke, Ton, Szene: im Zustand und im Verlauf', () => {
  const r = G.simulate(welt(), prog(B('sage', { text: 'Hallo' }), B('verstecke'), B('ton', { ton: 'g' }), B('szene', { name: 'x' })));
  assert.deepStrictEqual([r.zustand.sagt, r.zustand.sichtbar], ['Hallo', false]);
  assert.deepStrictEqual(r.verlauf, [{ t: 'sage', text: 'Hallo' }, { t: 'sichtbar', wert: false }, { t: 'ton', ton: 'g' }]);
});

test('simulate verändert die Vorlage nicht, gleicher Startwert gleiches Ergebnis', () => {
  const w = welt({ dinge: [{ x: 1, y: 2 }], malen: true }), p = prog(B('wiederhole', { n: 6 }, [B('gehezu', { x: { zufall: [1, 5] }, y: { zufall: [1, 5] } }), B('gehe', { n: 1 })]));
  const vorher = JSON.stringify([w, p]);
  const a = G.simulate(w, p, { seed: 5 }), b = G.simulate(w, p, { seed: 5 }), c = G.simulate(w, p, { seed: 6 });
  assert.strictEqual(JSON.stringify([w, p]), vorher);
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a.verlauf, c.verlauf);
});

test('simulate stimmt mit dem Schritt-Lauf überein (Welt + Interpreter, Takt für Takt)', () => {
  const rng = LA.rng.mulberry32(11);
  for (let i = 0; i < 200; i++) {
    const tue = Array.from({ length: rng.int(1, 8) }, () => rng.pick([B('gehe', { n: rng.int(0, 3) }), B('drehe', { r: rng.pick(['links', 'rechts']) }),
      B('gehenach', { r: rng.pick(['oben', 'unten', 'links', 'rechts']), n: rng.int(1, 2) }), B('wiederhole', { n: rng.int(1, 3) }, [B('gehe', { n: 1 }), B('drehe', { r: 'rechts' })])]));
    const w = welt({ b: 6, h: 6, figur: { x: rng.int(1, 6), y: rng.int(1, 6), r: rng.pick(G.RICHTUNGEN) }, waende: [[3, 3, 3, 4], [3, 3, 4, 3]], dinge: [{ x: 2, y: 2 }, { x: 5, y: 5 }], ziele: [[4, 4]], malen: true });
    const sim = G.simulate(w, prog(...tue));
    const wl = G.welt(w), takte = [];
    const ip = LA.Interp.create(prog(...tue), wl, { automatisch: false, onSchritt: s => takte.push(s.takt) });
    ip.start({ typ: 'start' });
    while (ip.zustand().status === 'laeuft') { ip.schritt(); assert.ok(takte.length < 5000); }
    assert.deepStrictEqual(wl.zustand(), sim.zustand, 'Endzustand ' + i);
    assert.deepStrictEqual(wl.verlauf, sim.verlauf, 'Verlauf ' + i);
    assert.strictEqual(takte.length, sim.takte);
  }
});

test('Figur Pixel: vier Zustände, vier Richtungen, Dateien in assets/svg/pixel/ aktuell', () => {
  const P = LA.Pixel;
  assert.deepStrictEqual(P.ZUSTAENDE, ['ruhig', 'laeuft', 'freut', 'stutzt']);
  assert.deepStrictEqual(P.RICHTUNGEN, G.RICHTUNGEN);
  const bilder = new Set();
  for (const z of P.ZUSTAENDE) {
    bilder.add(P.inner(z));
    for (const r of P.RICHTUNGEN) {
      const f = path.join(ROOT, 'assets', 'svg', 'pixel', `pixel_${z}_${r}.svg`);
      assert.ok(fs.existsSync(f), 'fehlt: ' + f + ' (node tools/pixel_svg.js)');
      assert.strictEqual(fs.readFileSync(f, 'utf8'), P.svg(z, { richtung: r }) + '\n', 'veraltet: ' + f + ' (node tools/pixel_svg.js)');
    }
  }
  assert.strictEqual(bilder.size, 4, 'jeder Zustand sieht anders aus');
  assert.ok(P.inner('laeuft', true).includes('px-a') && P.inner('laeuft', true).includes('px-b'), 'animiert: zwei Beinstellungen');
  assert.ok(!/<script|on\w+=/i.test(P.svg('ruhig', { label: '<script>' })), 'Beschriftung wird maskiert');
});

(async () => {
  let n = 0;
  for (const [name, fn] of tests) {
    try { await fn(); n++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n' + (e.stack || e)); process.exitCode = 1; }
  }
  console.log(process.exitCode ? `${tests.length - n} von ${tests.length} Tests fehlgeschlagen (Rasterwelt).` : `${n} Tests bestanden (Rasterwelt).`);
})();
