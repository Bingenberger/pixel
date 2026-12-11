/* Generator- und Prüffunktions-Tests von r1_wege: node apps/r1_wege/tasks.test.js
   Je Übungsform × Stufe × Lernweg 10 000 Aufgaben: gültige Welt, Lösbarkeit (unabhängig nachgerechnet mit LA.Grid.simulate),
   Länge und Befehle der Stufe, Wände nicht auf dem Weg, genau eine passende Karte, Fehlercodes der Ablenker, Texte, Verteilung.
   Dazu: jeder Fehlercode durch einen Test ausgelöst, Hilfe 1 findet die Abweichungsstelle, schnelle Ausführung = Rasterwelt. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/grid.js', 'components/blocks.js']
  .forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app, G = LA.Grid;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const prog = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const P = s => s.split(' ').map(w => ({ o: { b: 'gehenach', r: 'oben' }, u: { b: 'gehenach', r: 'unten' }, l: { b: 'gehenach', r: 'links' }, r: { b: 'gehenach', r: 'rechts' },
  v: { b: 'gehe', n: 1 }, L: { b: 'drehe', r: 'links' }, R: { b: 'drehe', r: 'rechts' } }[w]));
const J = p => JSON.stringify(p);
const LAENGE = { 1: { F: [1, 3], S: [2, 4], Fuchs: [3, 4] }, 2: { F: [4, 6], S: [5, 8], Fuchs: [6, 8] }, 3: { F: [2, 4], S: [3, 6], Fuchs: [4, 6] }, 4: { F: [4, 7], S: [5, 10], Fuchs: [7, 10] } };
const KARTEN = { F: 2, S: 3, Fuchs: 4 };
const wegGleich = (a, b) => J(a) === J(b);
const wandAufWeg = (welt, weg) => {
  const ws = new Set((welt.waende || []).flatMap(w => [w.join(','), [w[2], w[3], w[0], w[1]].join(',')]));
  for (let i = 1; i < weg.length; i++) if (ws.has([...weg[i - 1], ...weg[i]].join(','))) return true;
  return false;
};

for (const modeMeta of manifest.modes) {
  const mode = A.modes[modeMeta.id];
  for (const level of manifest.levels) {
    for (const lp of modeMeta.profiles) {
      test(`Generator ${modeMeta.id} · Stufe ${level.id} · Lernweg ${lp}: ${N} Aufgaben`, () => {
        const rng = LA.rng.mulberry32(1000 * level.id + lp.length * 7 + modeMeta.id.length);
        const loes = {}, richt = {}, codes = {};
        for (let i = 0; i < N; i++) {
          const t = mode.generate(level.id, lp, rng);
          const d = t.data, w = d.welt, bl = d.loesung.skripte[0].tue;
          assert.deepStrictEqual(G.pruefe(w), [], 'gültige Welt');
          assert.deepStrictEqual(LA.Programm.pruefe(d.loesung, { stufe: 1 }), [], 'gültiges Lösungsprogramm');
          const sim = G.simulate(w, d.loesung);                                   // unabhängig: die Rasterwelt selbst
          assert.ok(!sim.ende || sim.ende.grund === 'fertig', 'Lösung läuft ohne Wand bis zum Ende');
          assert.ok(wegGleich(sim.weg, d.weg), 'Weg der Lösung');
          assert.ok(mode.check(t, t.solution).ok, 'check nimmt die Lösung an');
          // Stufe: Befehlsart, Länge, Start
          if (level.id <= 2) assert.ok(bl.every(b => b.b === 'gehenach' && b.n === undefined), 'Stufe 1/2: nur Pfeile');
          else assert.ok(bl.every(b => (b.b === 'gehe' && b.n === 1) || b.b === 'drehe'), 'Stufe 3/4: vor und drehen');
          if (modeMeta.id !== 'kurz') { const [a, z] = LAENGE[level.id][lp]; assert.ok(bl.length >= a && bl.length <= z, 'Länge ' + bl.length); }
          else { assert.ok(bl.length >= 2 && bl.length <= LAENGE[level.id].Fuchs[1]); assert.strictEqual(d.opt, bl.length); }
          if (level.id === 3) assert.strictEqual(w.figur.r, 'oben', 'Stufe 3: Pixel schaut nach oben');
          if (level.id === 3 && bl.length >= 3) assert.ok(bl.some(b => b.b === 'drehe'), 'Stufe 3: mit Drehung');
          if (level.id === 4 && bl.length >= 6) assert.ok(bl.filter(b => b.b === 'drehe').length >= 2, 'Stufe 4: mindestens zwei Drehungen');
          richt[w.figur.r] = (richt[w.figur.r] || 0) + 1;
          if (level.id === 2 && modeMeta.id !== 'kurz') assert.ok(w.waende.length >= 2 && w.waende.length <= 4, 'Stufe 2: Wände');
          if (level.id !== 2 && modeMeta.id !== 'kurz') assert.strictEqual(w.waende.length, 0);
          assert.ok(!wandAufWeg(w, d.weg), 'keine Wand auf dem Lösungsweg');
          // Übungsform
          if (modeMeta.id === 'ankommen') {
            assert.deepStrictEqual([sim.zustand.figur.x, sim.zustand.figur.y], d.ende);
            assert.strictEqual(t.solution, d.ende.join(','));
            assert.ok(!mode.check(t, d.weg[0].join(',')).ok, 'Startfeld ist nicht die Antwort');
          } else if (modeMeta.id === 'sammeln') {
            assert.ok(sim.alleDinge && w.dinge.length >= 1 && w.dinge.length <= 3, 'Lösung sammelt alles ein');
            assert.ok(w.dinge.every(x => !(x.x === w.figur.x && x.y === w.figur.y)), 'kein Ding auf dem Startfeld');
            assert.ok(!mode.check(t, J(prog(...bl.slice(0, -1)))).ok, 'ohne den letzten Befehl fehlt etwas');
          } else {
            assert.ok(sim.amZiel, 'Lösung endet am Stern');
            assert.strictEqual(w.ziele.length, 1);
          }
          if (modeMeta.id === 'kurz') {
            const ab = A.abstaende(w, level.id <= 2);
            assert.strictEqual(ab.get(w.figur.x, w.figur.y, w.figur.r), bl.length, 'Lösung ist ein kürzestes Programm');
            if (bl.length > 1) assert.ok(!mode.check(t, J(prog(...bl, ...(level.id <= 2 ? P('o u') : P('L R'))))).ok, 'längeres Programm wird nicht angenommen');
          }
          if (modeMeta.id === 'welches') {
            assert.strictEqual(t.choices.length, KARTEN[lp], 'Zahl der Karten');
            assert.strictEqual(new Set(t.choices.map(c => c.value)).size, t.choices.length, 'keine doppelten Karten');
            const treffer = t.choices.filter(c => { const s = G.simulate(w, JSON.parse(c.value)); return (!s.ende || s.ende.grund === 'fertig') && wegGleich(s.weg, d.weg); });
            assert.strictEqual(treffer.length, 1, 'genau eine Karte geht den Weg');
            assert.strictEqual(treffer[0].value, t.solution);
            for (const c of t.choices) {
              if (c.value === t.solution) continue;
              const r = mode.check(t, c.value);
              assert.ok(!r.ok, 'Ablenker wird nicht angenommen');
              assert.strictEqual(r.errorCode, c.code, 'Fehlercode der Karte');
              if (c.code) { assert.ok(c.code in manifest.errorCodes); codes[c.code] = (codes[c.code] || 0) + 1; }
              assert.ok(c.label && !/[{}]|undefined/.test(c.label));
            }
          }
          // Texte und Hilfen
          const tx = [t.prompt, t.say, mode.praise(t), mode.label(t), mode.brief(t.solution, t)].concat(t.hints.map(x => x.text));
          for (const x of tx) assert.ok(x && !/[{}]|undefined|NaN/.test(x), 'Text fehlerhaft: ' + x);
          assert.deepStrictEqual(t.hints.map(x => x.stage), [1, 2]);
          assert.ok(t.hints.every(x => x.action && x.action.show));
          assert.strictEqual(t.meta.competence, modeMeta.id === 'ankommen' || modeMeta.id === 'welches' ? 'lesen' : 'bauen');
          loes[t.key] = (loes[t.key] || 0) + 1;
        }
        const max = Math.max(...Object.values(loes)) / N;
        assert.ok(max < 0.05, 'eine Aufgabe kommt zu oft vor: ' + max);
        if (level.id === 4) assert.deepStrictEqual(Object.keys(richt).sort(), ['links', 'oben', 'rechts', 'unten'], 'Stufe 4: Start in jeder Blickrichtung');
        if (modeMeta.id === 'welches' && lp !== 'F') assert.ok(Object.keys(codes).length >= (level.id <= 2 ? 2 : 3), 'Ablenker decken mehrere Fehlvorstellungen ab: ' + Object.keys(codes));
      });
    }
  }
}

/* ---------- Fehlercodes: jeder durch einen Test ausgelöst ---------- */
const welt = extra => Object.assign({ b: 5, h: 5, figur: { x: 3, y: 3, r: 'oben' }, waende: [], ziele: [], dinge: [] }, extra);
const aufgabe = (art, abs, w, loesung) => {
  const f = A.fahre(w, loesung);
  return { level: abs ? 1 : 3, data: { art, abs, welt: w, loesung: prog(...loesung), weg: f.weg, ende: [f.x, f.y], r0: w.figur.r, opt: loesung.length } };
};
const code = (t, antwort) => A.modes[t.data.art].check(t, typeof antwort === 'string' ? antwort : J(prog(...antwort))).errorCode;

test('PERSPEKTIVE: Pixel schaut nach unten, das Kind nimmt links und rechts aus eigener Sicht', () => {
  const t = aufgabe('legen', false, welt({ figur: { x: 3, y: 3, r: 'unten' }, ziele: [[4, 3]] }), P('L v'));
  assert.ok(A.modes.legen.check(t, J(prog(...P('L v')))).ok);
  assert.strictEqual(code(t, P('R v')), 'PERSPEKTIVE');
  const a = aufgabe('ankommen', false, welt({ figur: { x: 3, y: 3, r: 'unten' } }), P('L v v'));
  assert.strictEqual(code(a, '1,3'), 'PERSPEKTIVE', 'Wo kommt Pixel an?: gespiegelt gedacht');
});
test('LINKS_RECHTS: Drehrichtung und Pfeile vertauscht', () => {
  const t = aufgabe('legen', false, welt({ ziele: [[4, 3]] }), P('R v'));
  assert.strictEqual(code(t, P('L v')), 'LINKS_RECHTS');
  const t2 = aufgabe('legen', true, welt({ ziele: [[5, 4]] }), P('r r o'));
  assert.strictEqual(code(t2, P('l l o')), 'LINKS_RECHTS');
  const a = aufgabe('ankommen', true, welt(), P('l o'));
  assert.strictEqual(code(a, '4,4'), 'LINKS_RECHTS');
});
test('DREHEN_ALS_GEHEN: Drehen wird als Schritt gedeutet', () => {
  const t = aufgabe('legen', false, welt({ ziele: [[4, 3]] }), P('R v'));
  assert.strictEqual(code(t, P('R')), 'DREHEN_ALS_GEHEN');
  const a = aufgabe('ankommen', false, welt(), P('R v'));
  assert.strictEqual(code(a, '5,3'), 'DREHEN_ALS_GEHEN', 'Wo kommt Pixel an?: zwei Felder statt einem');
});
test('ZAEHLEN±1: ein Schritt zu viel oder zu wenig', () => {
  const t = aufgabe('legen', true, welt({ figur: { x: 1, y: 1, r: 'oben' }, ziele: [[1, 4]] }), P('o o o'));
  assert.strictEqual(code(t, P('o o')), 'ZAEHLEN±1');
  assert.strictEqual(code(t, P('o o o o')), 'ZAEHLEN±1');
  const t2 = aufgabe('legen', false, welt({ figur: { x: 1, y: 1, r: 'oben' }, ziele: [[1, 3]] }), P('v v'));
  assert.strictEqual(code(t2, [{ b: 'gehe', n: 3 }]), 'ZAEHLEN±1', 'auch mit Zahl im Block');
  const a = aufgabe('ankommen', true, welt({ figur: { x: 1, y: 1, r: 'oben' } }), P('o o o'));
  assert.strictEqual(code(a, '1,3'), 'ZAEHLEN±1');
  assert.strictEqual(code(a, '1,5'), 'ZAEHLEN±1');
});
test('REIHENFOLGE: richtige Befehle, falsche Reihenfolge', () => {
  const t = aufgabe('legen', true, welt({ figur: { x: 1, y: 1, r: 'oben' }, waende: [[1, 1, 2, 1]], ziele: [[2, 2]] }), P('o r'));
  assert.strictEqual(code(t, P('r o')), 'REIHENFOLGE');
  const t2 = aufgabe('legen', false, welt({ figur: { x: 1, y: 1, r: 'oben' }, ziele: [[2, 3]] }), P('v v R v'));
  assert.strictEqual(code(t2, P('v R v v')), 'REIHENFOLGE');
});
test('ohne passende Fehlvorstellung kein Code; Unsinn wird abgelehnt', () => {
  const t = aufgabe('legen', true, welt({ figur: { x: 1, y: 1, r: 'oben' }, ziele: [[3, 3]] }), P('o o r r'));
  assert.strictEqual(code(t, P('u')), undefined);
  assert.ok(!A.modes.legen.check(t, '').ok && !A.modes.legen.check(t, '{kaputt').ok && !A.modes.legen.check(t, J(prog())).ok);
  assert.ok(A.modes.legen.check(t, J(prog(...P('r r o o')))).ok, 'andere Reihenfolge, gleiches Ziel: richtig (D7)');
  assert.ok(A.modes.legen.check(t, J(prog({ b: 'gehenach', r: 'oben', n: 2 }, { b: 'gehenach', r: 'rechts', n: 2 }))).ok, 'mit Zahlen im Block: richtig');
  assert.ok(A.modes.legen.check(t, J(prog({ b: 'wiederhole', n: 2, tue: P('o r') }))).ok, 'auch andere Blöcke werden über die Rasterwelt geprüft');
  const a = aufgabe('ankommen', true, welt(), P('o'));
  assert.ok(!A.modes.ankommen.check(a, 'x').ok && !A.modes.ankommen.check(a, '').ok);
});

/* ---------- Hilfe 1: Abweichungsstelle ---------- */
test('Hilfe 1 findet die Stelle, an der Pixel vom Ziel abweicht', () => {
  const t = aufgabe('legen', true, welt({ figur: { x: 1, y: 1, r: 'oben' }, waende: [[2, 2, 3, 2]], ziele: [[3, 3]] }), P('o o r r'));
  assert.deepStrictEqual(A.abweichung(t, prog()), { index: -1, grund: 'leer' });
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o r r'))), { index: 2, grund: 'wand' }, 'Wand');
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o u o o r r'))), { index: 5, grund: null }, 'Umweg, der ankommt: richtig');
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o o r u'))), { index: 3, grund: 'umweg' }, 'ab Befehl 4 nicht mehr näher');
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o o r'))), { index: 2, grund: 'kurz' }, 'zu kurz');
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o o r r'))), { index: 3, grund: null }, 'richtig');
  const r = aufgabe('legen', false, welt({ figur: { x: 2, y: 2, r: 'oben' }, ziele: [[3, 3]] }), P('v R v'));
  assert.deepStrictEqual(A.abweichung(r, prog(...P('v L v'))), { index: 1, grund: 'umweg' }, 'falsche Drehung');
  assert.deepStrictEqual(A.abweichung(r, prog(...P('R v L v'))), { index: 3, grund: null }, 'Umweg, der doch ankommt, ist kein Fehler (D7)');
  assert.deepStrictEqual(A.abweichung(r, prog(...P('R v L v v'))), { index: 4, grund: 'umweg' }, 'über das Ziel hinaus: der letzte Befehl');
  assert.deepStrictEqual(A.abweichung(t, prog(...P('r o o o r'))), { index: 3, grund: 'umweg' }, 'Umweg am Anfang zählt nicht, erst der Befehl, ab dem es nicht mehr näher geht');
  const s = aufgabe('sammeln', true, welt({ figur: { x: 1, y: 1, r: 'oben' }, dinge: [{ x: 1, y: 2, art: 'blatt' }, { x: 2, y: 2, art: 'beere' }] }), P('o r'));
  assert.deepStrictEqual(A.abweichung(s, prog(...P('o'))), { index: 0, grund: 'fehlt' });
  const k = aufgabe('kurz', true, welt({ figur: { x: 1, y: 1, r: 'oben' }, ziele: [[1, 3]] }), P('o o'));
  assert.ok(A.modes.kurz.check(k, J(prog(...P('o o')))).ok);
  const lang = A.modes.kurz.check(k, J(prog(...P('r o o l'))));
  assert.ok(!lang.ok && lang.laenger, 'am Ziel, aber länger');
  assert.strictEqual(A.abweichung(k, prog(...P('r o o l'))).grund, 'umweg');
});

test('schnelle Ausführung = Rasterwelt (2000 Zufallsprogramme mit Wänden)', () => {
  const rng = LA.rng.mulberry32(42);
  const vorrat = [...P('o u l r v L R'), { b: 'gehe', n: 2 }, { b: 'gehenach', r: 'rechts', n: 3 }, { b: 'gehe', n: 0 }];
  for (let i = 0; i < 2000; i++) {
    const w = welt({ b: 6, h: 6, figur: { x: rng.int(1, 6), y: rng.int(1, 6), r: rng.pick(['oben', 'rechts', 'unten', 'links']) }, waende: [[2, 2, 3, 2], [4, 4, 4, 5], [1, 3, 1, 4]] });
    const bl = Array.from({ length: rng.int(0, 10) }, () => rng.pick(vorrat));
    const f = A.fahre(w, bl), s = G.simulate(w, prog(...bl));
    assert.deepStrictEqual([f.x, f.y, f.r], [s.zustand.figur.x, s.zustand.figur.y, s.zustand.figur.r], J(bl));
    assert.ok(wegGleich(f.weg, s.weg));
    assert.strictEqual(f.stopp, !!(s.ende && s.ende.grund === 'welt'));
  }
});

test('gelöstes Beispiel und Wiederholung in veränderter Form', () => {
  const rng = LA.rng.mulberry32(9);
  for (const id of Object.keys(A.modes)) {
    const m = A.modes[id], e = m.example(2, 'F', rng);
    assert.ok(m.check(e, e.solution).ok);
    const t = m.generate(3, 'Fuchs', rng);
    let anders = 0;
    for (let i = 0; i < 40; i++) if (m.variant(t, rng, 'Fuchs').key !== t.key) anders++;
    assert.ok(anders >= 38, id + ': Wiederholung ist fast immer eine andere Aufgabe');
  }
});

test('Texte: Wortspeicher, keine verbotenen Wörter, Pixel ohne „er“/„sie“', () => {
  const all = JSON.stringify(texts) + JSON.stringify(manifest.modes) + JSON.stringify(manifest.levels) + manifest.title + manifest.subtitle;
  for (const w of ['Code', 'Bug', 'Sprite', 'Loop', 'Script', 'Skript']) assert.ok(!new RegExp('\\b' + w + '\\b', 'i').test(all), 'verbotenes Wort: ' + w);
  assert.ok(!/\b(er|sie|ihn|ihm|seine?[mnrs]?)\b/.test(Object.values(texts).join(' ')), 'Pixel ist geschlechtsneutral');
  assert.ok(Object.values(manifest.errorCodes).length === 5);
});

console.log(n + ' Tests bestanden (r1_wege).');
