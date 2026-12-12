/* Generator- und Prüffunktions-Tests von r5_bedingungen: node apps/r5_bedingungen/tasks.test.js
   Je Übungsform × Stufe × Lernweg 10 000 Aufgaben (R5_N), verteilt auf mehrere Worker. Alles Wesentliche unabhängig nachgerechnet:
   Wege, Ankommen und Anstoßen über den Interpreter (LA.Grid.simulate), die Sortiermaschine mit eigenem Durchlauf durch den Baum.
   Geprüft: gültige Welten, Blöcke und Bedingungen der Stufe, Lösung angenommen (auch ein anderer Lösungsweg, D7), Ablenker mit eigenem
   Weg und Fehlercode, genau eine passende Bedingung, drei Welten mit gleichem Start und verschiedenen Zielen (kein Programm ohne
   Bedingung schafft alle), Höchstzahl der Blöcke, Palette reicht. Dazu: Ausführung = Interpreter, jeder Fehlercode durch einen Test,
   Hilfe 1 findet die Welt und den Block, an dem Pixel anstößt, Kindertexte. */
'use strict';
const assert = require('assert');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/grid.js', 'components/blocks.js']
  .forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app, G = LA.Grid;
const N = Number(process.env.R5_N) || 10000;
const J = x => JSON.stringify(x);
const prog = tue => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const blocks = p => p.skripte[0].tue;
const CODES = ['BEDINGUNG_UMGEKEHRT', 'BEDINGUNG_EINMAL', 'SCHLEIFE_KOERPER'];
const OPT = { F: 3, S: 3, Fuchs: 4 }, SPIEL = { F: 3, S: 2, Fuchs: 1 };
/* unabhängig: Bedingungen je Stufe (wie im Handbuch) */
const FRAGT = { 1: ['frei:vorn'], 2: ['frei:vorn', 'frei:links', 'frei:rechts'], 3: ['frei:vorn', 'frei:links', 'frei:rechts'], 4: ['frei:vorn', 'frei:links', 'frei:rechts', 'beruehrt:rand'] };
const BIS = { 1: ['beruehrt:rand'], 2: ['beruehrt:rand'], 3: ['frei:links', 'frei:rechts'], 4: ['beruehrt:rand', 'frei:links', 'frei:rechts'] };
const bedKey = b => b.t + ':' + (b.wo || b.was || '');
const alle = (bl, f, out) => { out = out || []; for (const b of bl) { f(b) && out.push(b); for (const k of ['tue', 'sonst']) if (Array.isArray(b[k])) alle(b[k], f, out); } return out; };
/** Lauf über den Interpreter: Weg (Felder), Ende, Anstoßen, durchlaufene Pfade */
function sim(w, bl) {
  const s = G.simulate(w, prog(bl), { maxSchritte: 2000 });
  const weg = [[w.figur.x, w.figur.y]];
  for (const e of s.verlauf) if (e.t === 'schritt') weg.push(e.nach.slice());
  return { weg, ende: s.zustand.figur, stoss: s.verlauf.some(e => e.t === 'stoss'), fertig: !!s.ende && s.ende.grund !== 'maxSchritte' && s.ende.grund !== 'zuLang', s };
}
const amZiel = (w, bl) => { const r = sim(w, bl); return !r.stoss && r.fertig && r.ende.x === w.ziele[0][0] && r.ende.y === w.ziele[0][1]; };
/** Pfade, die der Interpreter ausführt (für „beide Teile kommen vor“) */
function pfade(w, bl) {
  const seen = new Set();
  const ip = LA.Interp.create(prog(bl), G.welt(w), { automatisch: false, maxSchritte: 2000, onSchritt: s => { for (const a of s.aktiv) seen.add(a.pfad.join('.')); } });
  ip.start({ typ: 'start' });
  ip.bisZumEnde();
  return seen;
}
/** Gerades Programm aus dem, was Pixel in einer Welt tut (Schritte und Drehungen) */
function gerade(s) {
  const out = [];
  const R = ['oben', 'rechts', 'unten', 'links'];
  for (const e of s.verlauf) {
    if (e.t === 'schritt') out.push({ b: 'gehe', n: 1 });
    if (e.t === 'drehe') out.push({ b: 'drehe', r: (R.indexOf(e.nach) - R.indexOf(e.von) + 4) % 4 === 1 ? 'rechts' : 'links' });
  }
  return out;
}
const tausch = bl => bl.map(b => (b.b === 'falls' ? Object.assign({}, b, { tue: tausch(b.sonst || []), sonst: tausch(b.tue) }) : Array.isArray(b.tue) ? Object.assign({}, b, { tue: tausch(b.tue) }) : b));
const befehleOk = (bl, lp) => alle(bl, b => b.b === 'gehe' || b.b === 'drehe').every(b => (b.b === 'gehe' ? b.n >= 1 && b.n <= (lp === 'F' ? 1 : 2) : b.r === 'links' || b.r === 'rechts'))
  && alle(bl, () => true).every(b => ['gehe', 'drehe', 'falls', 'wiederhole', 'bis'].includes(b.b));
/* Sortiermaschine: eigener Durchlauf */
const ja = (x, f) => (f.art === 'gross' ? x.gross : x[f.art] === f.wert);
const kiste = (baum, x) => { let k = baum; while (!k.kiste) k = ja(x, k.frage) ? k.ja : k.nein; return k.kiste; };

function generatorTest(art, level, lp) {
  const mode = A.modes[art], rng = LA.rng.mulberry32(1000 * level + lp.length * 7 + art.length * 31);
  const keys = new Set(), codes = {};
  for (let i = 0; i < N; i++) {
    const t = mode.generate(level, lp, rng), d = t.data;
    assert.ok(t.prompt && !/\{|\b(p|h1|h2|k|f|ding)\.[a-z]/.test(t.prompt), 'Auftrag ohne offene Platzhalter');
    assert.ok(Array.isArray(t.hints) && t.hints.length === 2, 'Hilfe 1 und 2');
    assert.ok(mode.check(t, t.solution).ok, 'Lösung angenommen');
    keys.add(t.key);
    if (art === 'sortier') {
      const kz = { 1: 2, 2: 3, 3: 4, 4: 4 }[level], dz = { 1: 3, 2: 4, 3: 4, 4: 5 }[level] - (lp === 'F' ? 1 : 0);
      assert.strictEqual(d.kisten.length, kz, 'Kisten der Stufe');
      assert.strictEqual(d.dinge.length, dz, 'Dinge der Stufe');
      assert.strictEqual(new Set(d.dinge.map(x => J([x.form, x.farbe, x.gross]))).size, dz, 'Dinge verschieden');
      for (const x of d.dinge) assert.strictEqual(d.loesung[x.id], kiste(d.baum, x), 'Kiste nachgerechnet');
      assert.ok(new Set(Object.values(d.loesung)).size >= Math.min(kz, level === 1 ? 2 : 3), 'genug verschiedene Kisten');
      // Fragen auf einem Weg fragen nie zweimal dasselbe
      const weg = (k, arts) => { if (k.kiste) return; assert.ok(!arts.includes(k.frage.art), 'keine Frage doppelt auf einem Weg'); weg(k.ja, arts.concat(k.frage.art)); weg(k.nein, arts.concat(k.frage.art)); };
      weg(d.baum, []);
      const falsch = Object.fromEntries(d.dinge.map(x => [x.id, d.kisten.find(k => k !== d.loesung[x.id])]));
      const r = mode.check(t, J(falsch));
      assert.ok(!r.ok && r.falsch.length === dz, 'alle falsch erkannt');
      // eine Antwort umgedreht → Kiste mit Code
      const x = d.dinge[0], f0 = d.baum.frage, um = (ja(x, f0) ? d.baum.nein : d.baum.ja);
      if (um.kiste) { const r2 = mode.check(t, J(Object.assign({}, d.loesung, { [x.id]: um.kiste }))); assert.ok(!r2.ok && r2.errorCode === 'BEDINGUNG_UMGEKEHRT', 'erste Frage umgedreht'); }
      continue;
    }
    if (art === 'weg' || art === 'fehlt') {
      const w = d.welt, bl = blocks(d.loesung);
      assert.deepStrictEqual(G.pruefe(w), [], 'gültige Welt');
      assert.ok(befehleOk(bl, lp), 'Befehle aus Sicht von Pixel');
      stufeOk(bl, level);
      const s = sim(w, bl);
      assert.ok(!s.stoss && s.fertig && s.weg.length >= 2, 'Lösung läuft ohne Anstoßen');
      if (level >= 3) {                                                     // in der Schleife: beide Teile kommen vor
        const p = pfade(w, bl), f = alle(bl, b => b.b === 'falls').length;
        assert.ok(f >= 1 && [...p].some(x => /\.tue\.\d+\.tue\./.test(x) || /\.tue\.0\.tue\.\d+$/.test(x)) && [...p].some(x => x.includes('sonst')), 'falls- und sonst-Teil werden beide ausgeführt');
      }
      if (art === 'weg') {
        assert.strictEqual(d.optionen.length, level <= 2 ? 3 : OPT[lp], 'Zahl der Wege');
        const sol = d.optionen.filter(o => o.code === null);
        assert.strictEqual(sol.length, 1, 'genau ein richtiger Weg');
        assert.strictEqual(J(sol[0].weg), J(s.weg), 'richtiger Weg = Interpreter');
        assert.strictEqual(new Set(d.optionen.map(o => J(o.weg))).size, d.optionen.length, 'alle Wege verschieden');
        assert.ok(d.optionen.some(o => o.code === 'BEDINGUNG_UMGEKEHRT'), 'Ablenker „umgekehrt“ dabei');
        for (const o of d.optionen) { assert.ok(o.code === null || o.code === 'falsch' || CODES.includes(o.code)); codes[o.code] = 1; }
        const um = d.optionen.find(o => o.code === 'BEDINGUNG_UMGEKEHRT'), su = sim(w, tausch(bl)).weg;
        assert.strictEqual(J(su.slice(0, um.weg.length)), J(um.weg), 'Ablenker „umgekehrt“ = vertauschtes Programm (bis zum Abbruch)');
        for (const o of d.optionen) { const r = mode.check(t, o.id); assert.strictEqual(r.ok, o.code === null); if (!r.ok) assert.strictEqual(r.errorCode, o.code === 'falsch' ? undefined : o.code); }
      } else {
        assert.strictEqual(d.optionen.length, Math.min(OPT[lp], level === 4 ? 4 : 3), 'Zahl der Bedingungen');
        assert.deepStrictEqual(w.ziele, [[s.ende.x, s.ende.y]], 'Stern am Ende des Wegs');
        const k = LA.Programm.knoten(d.loesung, d.pfad);
        assert.ok(k && k.b === 'falls', 'verdeckte Bedingung gehört zu einem falls');
        assert.strictEqual(new Set(d.optionen.map(o => J(o.bed))).size, d.optionen.length, 'Bedingungen verschieden');
        const passen = d.optionen.filter(o => { const p = JSON.parse(J(d.loesung)); LA.Programm.knoten(p, d.pfad).bed = o.bed; return amZiel(w, blocks(p)); });
        assert.strictEqual(passen.length, 1, 'genau eine Bedingung führt zum Stern');
        assert.strictEqual(passen[0].id, t.solution);
        for (const o of d.optionen) { assert.ok(o.code === null || o.code === 'falsch' || CODES.includes(o.code)); codes[o.code] = 1; if (o.code === 'BEDINGUNG_UMGEKEHRT') assert.ok(level >= 2, 'umgekehrt nur mit sonst'); }
      }
      continue;
    }
    // Bauen: drei Welten
    const bl = blocks(d.loesung), W = d.welten;
    assert.strictEqual(W.length, 3, 'drei Welten');
    for (const w of W) assert.deepStrictEqual(G.pruefe(w), [], 'gültige Welt');
    assert.strictEqual(new Set(W.map(w => J(w.figur))).size, 1, 'gleicher Start');
    assert.strictEqual(new Set(W.map(w => J([w.b, w.h, w.waende]))).size, 3, 'drei verschiedene Welten');
    assert.ok(new Set(W.map(w => J(w.ziele[0]))).size >= 2, 'verschiedene Ziele');
    for (const w of W) assert.ok(amZiel(w, bl), 'Lösung schafft jede Welt (Interpreter)');
    assert.ok(befehleOk(bl, lp), 'Befehle aus Sicht von Pixel');
    // kein gerades Programm schafft alle Welten: das, was Pixel in einer Welt tut, scheitert in einer anderen
    for (const w of W) { const g = gerade(sim(w, bl).s); assert.ok(W.some(v => !amZiel(v, g)), 'ohne Bedingung geht es nicht'); }
    assert.strictEqual(t.max, LA.Programm.zaehle(d.loesung) + SPIEL[lp], 'Höchstzahl');
    const pal = A.palette(art, level), namen = new Set(pal.map(x => (typeof x === 'string' ? (x === 'falls_sonst' ? 'falls' : x) : x.b)));
    for (const b of alle(bl, () => true)) assert.ok(namen.has(b.b), 'Palette hat ' + b.b);
    const beds = new Set(A.bedingungen(art, level).map(bedKey));
    for (const b of alle(bl, x => !!x.bed)) assert.ok(beds.has(bedKey(b.bed)), 'Bedingung wählbar: ' + bedKey(b.bed));
    if (art === 'bis') {
      const bs = alle(bl, b => b.b === 'bis');
      assert.strictEqual(bs.length, level === 4 ? 2 : 1, 'wiederhole bis der Stufe');
      for (const b of bs) assert.ok(BIS[level].includes(bedKey(b.bed)), 'Bedingung der Stufe (bis)');
      assert.ok(!alle(bl, b => b.b === 'falls').length, 'ohne falls');
    } else stufeOk(bl, level);
    // anderer Lösungsweg (D7): „gehe 2“ als zwei Karten
    const anders = JSON.parse(J(bl).replace(/\{"b":"gehe","n":2\}/g, '{"b":"gehe","n":1},{"b":"gehe","n":1}'));
    assert.ok(mode.check(t, J(prog(anders))).ok, 'anderer Lösungsweg zählt');
    // Fehlercodes: vertauscht; falls nicht in der Schleife
    const fl = alle(bl, b => b.b === 'falls');
    if (fl.length) {
      const tv = tausch(bl), r = mode.check(t, J(prog(tv)));
      if (!r.ok) { assert.strictEqual(r.errorCode, 'BEDINGUNG_UMGEKEHRT', 'vertauscht → umgekehrt'); codes.um = 1; }
    }
    if (level === 3 && art === 'welten') {
      const ohne = bl.flatMap(b => (b.b === 'wiederhole' ? b.tue : [b])), r = mode.check(t, J(prog(ohne)));
      if (!r.ok) { assert.strictEqual(r.errorCode, 'BEDINGUNG_EINMAL', 'falls ohne Schleife → einmal'); codes.einmal = 1; }
    }
    const i = bl.findIndex(b => b.b === 'wiederhole' || b.b === 'bis');
    if (i >= 0 && bl[i + 1] && bl[i + 1].b !== 'bis') {
      const rein = bl.slice(0, i).concat([Object.assign({}, bl[i], { tue: bl[i].tue.concat([bl[i + 1]]) })], bl.slice(i + 2)), r = mode.check(t, J(prog(rein)));
      if (!r.ok && r.errorCode) { assert.ok(CODES.includes(r.errorCode)); if (r.errorCode === 'SCHLEIFE_KOERPER') codes.koerper = 1; }
    }
    assert.ok(!mode.check(t, J(prog([]))).ok && !mode.check(t, '{kaputt').ok, 'leer und kaputt');
  }
  assert.ok(keys.size >= Math.min(N, 30) * 0.5, 'genug verschiedene Aufgaben: ' + keys.size);
  return codes;
}
/** Blöcke der Stufe (Lesen und „drei Welten“) */
function stufeOk(bl, level) {
  const fl = alle(bl, b => b.b === 'falls');
  assert.strictEqual(fl.length, 1, 'genau ein falls');
  for (const f of fl) assert.ok(FRAGT[level].includes(bedKey(f.bed)), 'Bedingung der Stufe: ' + bedKey(f.bed));
  if (level === 1) assert.ok(!fl[0].sonst, 'Stufe 1 ohne sonst'); else assert.ok(Array.isArray(fl[0].sonst) && fl[0].sonst.length, 'mit sonst');
  const w = alle(bl, b => b.b === 'wiederhole'), b = alle(bl, x => x.b === 'bis');
  if (level === 3) assert.ok(w.length === 1 && w[0].tue.some(x => x.b === 'falls') && !b.length, 'falls in wiederhole');
  else if (level === 4) assert.ok(b.length === 1 && b[0].tue.some(x => x.b === 'falls') && !w.length, 'falls in wiederhole bis');
  else assert.ok(!w.length && !b.length, 'ohne Schleife');
}

/* ---------------------------------------------------------------- Einzeltests */
function einzeltests(test) {
  const W = (b, h, waende, figur, ziele) => ({ b, h, waende: waende || [], figur, ziele: ziele || [] });
  test('Ausführung der App = Interpreter (1000 Zufallsprogramme und -welten)', () => {
    const rng = LA.rng.mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const lv = rng.int(1, 4), st = A.STUFE[lv];
      const bl = rng.chance(0.3) ? A.bisProgramm(st, 'S', rng) : A.fallsProgramm(st, 'S', rng);
      const w = W(6, 5, [], { x: rng.int(1, 6), y: rng.int(1, 5), r: rng.pick(['oben', 'rechts', 'unten', 'links']) });
      for (let k = 0; k < 8; k++) { const x = rng.int(1, 5), y = rng.int(1, 5); w.waende.push(rng.chance(0.5) ? [x, y, x + 1, y] : [x, y, x, Math.min(5, y + 1)].map((v, j) => (j === 3 && v === y ? y + 1 : v))); }
      w.waende = w.waende.filter(q => q[3] <= 5 && q[2] <= 6 && (q[0] !== q[2] || q[1] !== q[3]));
      const a = A.fuehre(w, bl);
      if (a.lang) continue;
      const s = sim(w, bl);
      assert.strictEqual(J(a.weg), J(s.weg), 'Weg');
      assert.strictEqual(a.stoss, s.stoss, 'Anstoßen');
      assert.deepStrictEqual([a.ende.x, a.ende.y, a.ende.r], [s.ende.x, s.ende.y, s.ende.r], 'Ende');
    }
  });
  test('Fehlvorstellungen in der Ausführung: vertauscht, dauerhaft geprüft, ohne Bedingung', () => {
    // 4 × 1 Gang nach oben, Wand über (1,3)
    const w = W(1, 5, [[1, 3, 1, 4]], { x: 1, y: 1, r: 'oben' });
    const f = { b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [{ b: 'gehe', n: 1 }] };
    assert.deepStrictEqual(A.fuehre(w, [f]).weg, [[1, 1], [1, 2]], 'falls prüft einmal: ein Schritt');
    assert.deepStrictEqual(A.fuehre(w, [f], 'einmal').weg, [[1, 1], [1, 2], [1, 3]], '„dauerhaft“: geht, solange frei');
    assert.deepStrictEqual(A.fuehre(w, [f], 'tausch').weg, [[1, 1]], 'vertauscht: geht nicht');
    const sch = [{ b: 'wiederhole', n: 3, tue: [Object.assign({}, f, { sonst: [{ b: 'drehe', r: 'rechts' }] })] }];
    const w2 = W(1, 5, [[1, 2, 1, 3]], { x: 1, y: 1, r: 'oben' });
    assert.deepStrictEqual(A.fuehre(w2, sch).ende, { x: 1, y: 2, r: 'unten' }, 'in der Schleife: jede Runde neu geprüft');
    assert.deepStrictEqual(A.fuehre(w2, sch, 'einmal').weg.length, 2, '„einmal“: erste Entscheidung gilt für alle Runden (dann Anstoßen)');
    assert.ok(A.fuehre(w2, sch, 'einmal').stoss);
  });
  test('Fehlercodes beim Bauen: umgekehrt, einmal, Schleifenkörper; sonst keiner', () => {
    // Welt 1: Wand vorn nach 1 Schritt; Welt 2: frei; Ziel: an der Wand rechts abbiegen
    const lsg = [{ b: 'wiederhole', n: 3, tue: [{ b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [{ b: 'gehe', n: 1 }], sonst: [{ b: 'drehe', r: 'rechts' }] }] }];
    const welten = [W(4, 4, [[1, 2, 1, 3]], { x: 1, y: 1, r: 'oben' }), W(4, 4, [], { x: 1, y: 1, r: 'oben' }), W(4, 4, [[1, 1, 1, 2]], { x: 1, y: 1, r: 'oben' })];
    for (const w of welten) { const r = A.fuehre(w, lsg); w.ziele = [[r.ende.x, r.ende.y]]; }
    const d = { welten };
    assert.ok(A.pruefeBau(d, lsg).ok);
    const um = [{ b: 'wiederhole', n: 3, tue: [{ b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [{ b: 'drehe', r: 'rechts' }], sonst: [{ b: 'gehe', n: 1 }] }] }];
    assert.strictEqual(A.pruefeBau(d, um).errorCode, 'BEDINGUNG_UMGEKEHRT');
    assert.strictEqual(A.pruefeBau(d, lsg[0].tue).errorCode, 'BEDINGUNG_EINMAL');
    const k = [{ b: 'wiederhole', n: 2, tue: [lsg[0].tue[0]] }, lsg[0].tue[0]];
    const r = A.pruefeBau(d, [{ b: 'wiederhole', n: 2, tue: [] }, lsg[0].tue[0]]);
    assert.ok(!r.ok);
    assert.ok(A.pruefeBau(d, k).ok, 'Schleife 2-mal und einmal danach = 3-mal');
    const kk = [{ b: 'wiederhole', n: 3, tue: [] }, lsg[0].tue[0]];
    assert.strictEqual(A.pruefeBau(d, kk).errorCode, 'SCHLEIFE_KOERPER', 'falls gehört in die Schleife');
    assert.strictEqual(A.pruefeBau(d, [{ b: 'drehe', r: 'links' }]).errorCode, null, 'sonst kein Code');
    assert.deepStrictEqual(A.pruefeBau(d, [{ b: 'gehe', n: 1 }]).welten.length >= 1, true, 'Welten, die nicht klappen');
  });
  test('Hilfe 1 beim Bauen: erste Welt, die nicht klappt, und der Block, an dem Pixel anstößt', () => {
    const w = W(3, 3, [[1, 2, 1, 3]], { x: 1, y: 1, r: 'oben' }, [[1, 2]]);
    const d = { welten: [W(3, 3, [], { x: 1, y: 1, r: 'oben' }, [[1, 3]]), w] };
    const bl = [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'rechts' }, { b: 'drehe', r: 'links' }, { b: 'gehe', n: 1 }];
    const ab = A.abweichung(d, bl);
    assert.strictEqual(ab.welt, 1);
    assert.strictEqual(ab.grund, 'wand');
    assert.deepStrictEqual(ab.pfad, [0, 'tue', 3]);
    assert.deepStrictEqual(A.abweichung(d, [{ b: 'drehe', r: 'rechts' }]), { welt: 0, grund: 'ziel', pfad: null });
  });
  test('Sortiermaschine: Kisten, umgedrehte Antwort, Zurück der falschen', () => {
    const baum = { frage: { art: 'farbe', wert: 'rot' }, ja: { kiste: 'A' }, nein: { frage: { art: 'gross' }, ja: { kiste: 'B' }, nein: { kiste: 'C' } } };
    const dinge = [{ id: 'd1', form: 'kreis', farbe: 'rot', gross: true }, { id: 'd2', form: 'quadrat', farbe: 'blau', gross: true }, { id: 'd3', form: 'dreieck', farbe: 'gelb', gross: false }];
    const d = { baum, dinge, loesung: { d1: 'A', d2: 'B', d3: 'C' }, kisten: ['A', 'B', 'C'] };
    assert.deepStrictEqual(dinge.map(x => A.kisteVon(baum, x)), ['A', 'B', 'C']);
    assert.ok(A.pruefeSortier(d, d.loesung).ok);
    assert.deepStrictEqual(A.pruefeSortier(d, { d1: 'A', d2: 'C', d3: 'C' }), { ok: false, falsch: ['d2'], errorCode: 'BEDINGUNG_UMGEKEHRT' });
    assert.deepStrictEqual(A.pruefeSortier(d, { d1: 'C', d2: 'B', d3: 'C' }), { ok: false, falsch: ['d1'] }, 'zwei Antworten falsch: kein Code');
    assert.strictEqual(A.dingName(dinge[0]), 'großer roter Kreis');
    assert.strictEqual(A.dingName(dinge[2]), 'kleines gelbes Dreieck');
    assert.strictEqual(A.frageText(baum.frage), 'Ist es rot?');
  });
  test('Kindertexte: vollständig, ohne verbotene Wörter, Pixel ohne „er“/„sie“; Bedingungen in Worten', () => {
    for (const [k, v] of Object.entries(texts)) {
      assert.ok(typeof v === 'string' && v.trim(), k);
      assert.ok(!/\b(Code|Bug|Sprite|Loop|Script|Skript)\b/i.test(v), 'verbotenes Wort in ' + k);
      assert.ok(!/Pixel[^.?!]*\b(er|sie|ihm|ihr|sein|seine)\b/.test(v), '„er“/„sie“ für Pixel in ' + k);
    }
    for (const f of A.FRAGEN) assert.ok(texts['f.' + (f.art + (f.wert ? '.' + f.wert : ''))], 'Frage ' + J(f));
    assert.strictEqual(A.bedWort({ t: 'frei', wo: 'links' }), 'das Feld links frei ist');
    assert.strictEqual(A.bedWort({ t: 'beruehrt', was: 'rand' }), 'ich den Rand berühre');
    for (const m of manifest.modes) for (const k of ['p.', 'ok.']) assert.ok(texts[k + m.id], k + m.id);
  });
}

/* ---------------------------------------------------------------- Ablauf: Einzeltests hier, Generatoren in Workern */
if (isMainThread) {
  let n = 0;
  const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
  einzeltests(test);
  const jobs = [];
  for (const m of manifest.modes) for (const l of manifest.levels) for (const lp of m.profiles) jobs.push({ art: m.id, level: l.id, lp });
  const ergebnis = new Array(jobs.length), codes = {};
  let naechst = 0, fertig = 0, fehler = null, gedruckt = 0;
  const druck = () => { while (gedruckt < jobs.length && ergebnis[gedruckt]) { const j = jobs[gedruckt]; console.log(`  ✔ Generator ${j.art} · Stufe ${j.level} · Lernweg ${j.lp}: ${N} Aufgaben`); n++; gedruckt++; } };
  const start = () => {
    if (naechst >= jobs.length) return;
    const i = naechst++, wk = new Worker(__filename, { workerData: jobs[i] });
    wk.on('message', m => {
      if (m.fehler) { fehler = fehler || `Generator ${jobs[i].art} · Stufe ${jobs[i].level} · Lernweg ${jobs[i].lp}: ${m.fehler}`; }
      else { ergebnis[i] = true; for (const c of Object.keys(m.codes)) (codes[jobs[i].art] = codes[jobs[i].art] || {})[c] = 1; }
    });
    wk.on('error', e => { fehler = fehler || String(e && e.stack || e); });
    wk.on('exit', () => {
      fertig++; druck();
      if (fehler) { console.error('  ✘ ' + fehler); process.exit(1); }
      if (fertig === jobs.length) {
        // jeder Fehlercode kommt über die Generatoren vor
        assert.ok(codes.weg && codes.weg.BEDINGUNG_UMGEKEHRT && codes.weg.BEDINGUNG_EINMAL && codes.weg.SCHLEIFE_KOERPER, 'Wege: alle drei Codes');
        assert.ok(codes.fehlt && codes.fehlt.BEDINGUNG_UMGEKEHRT, 'fehlt: umgekehrt');
        assert.ok(codes.welten && codes.welten.um && codes.welten.einmal && codes.welten.koerper, 'drei Welten: alle drei Codes');
        console.log('  ✔ jeder Fehlercode kommt in den Aufgaben vor');
        console.log(`${n + 1} Tests bestanden (r5_bedingungen).`);
      } else start();
    });
  };
  const P = Math.max(1, Math.min(jobs.length, (require('os').availableParallelism ? require('os').availableParallelism() : 4) - 2, 14));
  for (let k = 0; k < P; k++) start();
} else {
  try { parentPort.postMessage({ codes: generatorTest(workerData.art, workerData.level, workerData.lp) }); }
  catch (e) { parentPort.postMessage({ fehler: (e && e.message) || String(e) }); }
}
