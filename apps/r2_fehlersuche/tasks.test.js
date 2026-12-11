/* Generator- und Prüffunktions-Tests von r2_fehlersuche: node apps/r2_fehlersuche/tasks.test.js
   Je Übungsform × Stufe × Lernweg 10 000 Aufgaben: gültige Welt, Lösung kommt an (unabhängig mit LA.Grid.simulate),
   Länge und Befehle der Stufe, Wände nicht auf dem Weg, das fehlerhafte Programm verfehlt das Ziel (Auftrag 7),
   eingebaute Fehlerart passt, alle Antworten der Übungsform unabhängig nachgerechnet (Ausgang, antippbare Befehle,
   keine Reparatur mit einem einzigen Eingriff bei „Zwei Fehler“), Texte, Verteilung.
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
const N = Number(process.env.R2_N) || 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const prog = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const blocks = p => p.skripte[0].tue;
const P = s => s.split(' ').map(w => {
  const m = /^([oulrv])(\d)?$/.exec(w);
  if (w === 'L' || w === 'R') return { b: 'drehe', r: w === 'L' ? 'links' : 'rechts' };
  if (m[1] === 'v') return { b: 'gehe', n: m[2] ? +m[2] : 1 };
  const b = { b: 'gehenach', r: { o: 'oben', u: 'unten', l: 'links', r: 'rechts' }[m[1]] };
  if (m[2]) b.n = +m[2];
  return b;
});
const J = p => JSON.stringify(p);
const LAENGE = { 1: { F: [2, 3], S: [3, 4], Fuchs: [4, 5] }, 2: { F: [2, 4], S: [3, 5], Fuchs: [4, 6] }, 3: { F: [3, 4], S: [3, 6], Fuchs: [4, 6] }, 4: { F: [4, 6], S: [5, 8], Fuchs: [6, 8] } };
const ARTEN = { 1: ['fehlt', 'zuviel', 'falsch', 'reihenfolge'], 2: ['fehlt', 'zuviel', 'falsch', 'reihenfolge', 'zahl'] };
ARTEN[3] = ARTEN[4] = ARTEN[2];
const CODE = { fehlt: 'BEFEHL_FEHLT', zuviel: 'BEFEHL_ZUVIEL', falsch: 'BEFEHL_FALSCH', reihenfolge: 'REIHENFOLGE', zahl: 'ZAEHLEN±1' };
const wandAufWeg = (welt, weg) => {
  const ws = new Set((welt.waende || []).flatMap(w => [w.join(','), [w[2], w[3], w[0], w[1]].join(',')]));
  for (let i = 1; i < weg.length; i++) if (ws.has([...weg[i - 1], ...weg[i]].join(','))) return true;
  return false;
};
const kommtAn = s => s.amZiel && (!s.ende || s.ende.grund === 'fertig');

/* unabhängig nachgerechnet: alle Befehle der Stufe und alle Eingriffe mit einem einzigen Befehl */
const vorrat = level => level === 1 ? P('o u l r') : level === 2 ? ['o', 'u', 'l', 'r'].flatMap(r => [1, 2, 3, 4, 5].map(k => P(r + k)[0]))
  : P('L R').concat([1, 2, 3, 4, 5].map(k => P('v' + k)[0]));
const an = (w, bl) => { const f = A.fahre(w, bl); return !!f && !f.stopp && w.ziele.some(z => z[0] === f.x && z[1] === f.y); };
function eingriffe(bl, level) {
  const out = [], V = vorrat(level);
  for (let i = 0; i < bl.length; i++) {
    out.push({ i, bl: bl.slice(0, i).concat(bl.slice(i + 1)) });
    for (const v of V) out.push({ i, bl: bl.slice(0, i).concat([v], bl.slice(i + 1)) });
    for (let j = 0; j < bl.length; j++) if (j !== i) { const c = bl.slice(); [c[i], c[j]] = [c[j], c[i]]; out.push({ i, bl: c }); }
  }
  for (let i = 0; i <= bl.length; i++) for (const v of V) out.push({ i: -1, bl: bl.slice(0, i).concat([v], bl.slice(i)) });
  return out;
}

if (!process.env.R2_NUR_EINZEL) for (const modeMeta of manifest.modes) {
  const mode = A.modes[modeMeta.id];
  for (const level of manifest.levels) {
    for (const lp of modeMeta.profiles) {
      test(`Generator ${modeMeta.id} · Stufe ${level.id} · Lernweg ${lp}: ${N} Aufgaben`, () => {
        const rng = LA.rng.mulberry32(1000 * level.id + lp.length * 7 + modeMeta.id.length);
        const loes = {}, arten = {}, ausgang = {}, richt = {};
        for (let i = 0; i < N; i++) {
          const t = mode.generate(level.id, lp, rng);
          const d = t.data, w = d.welt, bl = blocks(d.loesung), fb = blocks(d.programm);
          assert.deepStrictEqual(G.pruefe(w), [], 'gültige Welt');
          assert.deepStrictEqual(LA.Programm.pruefe(d.loesung, { stufe: 1 }), [], 'gültiges Lösungsprogramm');
          assert.deepStrictEqual(LA.Programm.pruefe(d.programm, { stufe: 1 }), [], 'gültiges gezeigtes Programm');
          const sim = G.simulate(w, d.loesung);
          assert.ok(kommtAn(sim), 'Lösung kommt ohne Anstoßen am Stern an');
          assert.strictEqual(J(sim.weg), J(d.weg), 'Weg der Lösung');
          assert.strictEqual(w.ziele.length, 1);
          assert.ok(!(w.figur.x === w.ziele[0][0] && w.figur.y === w.ziele[0][1]), 'Start ist nicht der Stern');
          // Stufe
          const [a, z] = LAENGE[level.id][lp];
          assert.ok(bl.length >= a && bl.length <= z, 'Länge ' + bl.length);
          for (const p of [bl, fb]) {
            if (level.id === 1) assert.ok(p.every(b => b.b === 'gehenach' && b.n === undefined), 'Stufe 1: Pfeile ohne Zahl');
            else if (level.id === 2) assert.ok(p.every(b => b.b === 'gehenach' && b.n >= 1 && b.n <= 5), 'Stufe 2: Pfeile mit Zahl');
            else assert.ok(p.every(b => (b.b === 'gehe' && b.n >= 1 && b.n <= 5) || b.b === 'drehe'), 'Stufe 3/4: gehen und drehen');
          }
          if (level.id === 3) assert.strictEqual(w.figur.r, 'oben');
          if (level.id >= 3 && bl.length >= 3) assert.ok(bl.some(b => b.b === 'drehe'), 'mit Drehung');
          richt[w.figur.r] = (richt[w.figur.r] || 0) + 1;
          if (level.id === 1) assert.ok(w.waende.length >= 1 && w.waende.length <= 2, 'Stufe 1: Wände');
          else if (level.id === 2) assert.ok(w.waende.length >= 2 && w.waende.length <= 4, 'Stufe 2: Wände');
          else if (level.id === 4) assert.ok(w.waende.length >= 1 && w.waende.length <= 3, 'Stufe 4: Wände');
          else assert.strictEqual(w.waende.length, 0);
          assert.ok(!wandAufWeg(w, d.weg), 'keine Wand auf dem Lösungsweg');
          // eingebaute Fehler: das fehlerhafte Programm verfehlt das Ziel
          const fs = G.simulate(w, d.programm);
          for (const f of d.fehler) { assert.ok(ARTEN[level.id].includes(f.art), 'Fehlerart der Stufe: ' + f.art); assert.strictEqual(f.code, CODE[f.art]); arten[f.art] = (arten[f.art] || 0) + 1; }
          if (d.fehler.length) assert.ok(!kommtAn(fs), 'fehlerhaftes Programm verfehlt das Ziel');
          else assert.strictEqual(J(d.programm), J(d.loesung));
          const ein = d.fehler.length === 1 ? d.fehler[0] : null;
          if (ein) {                                                            // die eingebaute Abwandlung genau nachprüfen
            const k = ein.index;
            if (ein.art === 'fehlt') assert.ok(fb.length === bl.length - 1 && J(fb) === J(bl.slice(0, k).concat(bl.slice(k + 1))));
            if (ein.art === 'zuviel') assert.ok(fb.length === bl.length + 1 && J(fb.slice(0, k).concat(fb.slice(k + 1))) === J(bl));
            if (ein.art === 'falsch') { assert.ok(fb.length === bl.length && fb.every((b, j) => (j === k) !== (J(b) === J(bl[j])))); assert.ok(fb[k].b !== bl[k].b || fb[k].r !== bl[k].r, 'falsch: andere Art oder Richtung'); }
            if (ein.art === 'zahl') { assert.ok(fb.every((b, j) => j === k || J(b) === J(bl[j]))); assert.strictEqual(fb[k].b, bl[k].b); assert.strictEqual(fb[k].r, bl[k].r); assert.strictEqual(Math.abs(fb[k].n - bl[k].n), 1); }
            if (ein.art === 'reihenfolge') { const j = ein.mit, c = fb.slice(); [c[k], c[j]] = [c[j], c[k]]; assert.strictEqual(J(c), J(bl)); assert.notStrictEqual(J(fb[k]), J(fb[j])); }
          }
          assert.ok(mode.check(t, t.solution).ok, 'check nimmt die Lösung an');
          // Übungsform
          if (modeMeta.id === 'laeuft') {
            assert.ok(d.fehler.length <= 1);
            const amZ = q => q[0] === w.ziele[0][0] && q[1] === w.ziele[0][1];
            const wahr = kommtAn(fs) ? ['ja'] : [].concat(fs.ende && fs.ende.grund === 'welt' ? ['wand'] : [],
              fs.weg.slice(0, -1).some(amZ) && !amZ(fs.weg[fs.weg.length - 1]) ? ['vorbei'] : [], fs.weg.some(amZ) ? [] : ['woanders']);
            assert.ok(wahr.length >= 1, 'mindestens eine Antwort stimmt');
            for (const x of ['ja', 'wand', 'vorbei', 'woanders']) {
              const r = mode.check(t, x);
              assert.strictEqual(r.ok, wahr.includes(x), x + ' bei ' + J(wahr));
              if (!r.ok && x === 'ja') assert.strictEqual(r.errorCode, ein.code, 'Fehlercode: Fehler übersehen');
            }
            ausgang[wahr[0]] = (ausgang[wahr[0]] || 0) + 1;
            assert.strictEqual(t.choices.length, 4);
          } else if (modeMeta.id === 'zeigen') {
            assert.ok(ein && ein.art !== 'fehlt', 'ein Fehler, den man antippen kann');
            const geht = new Set(eingriffe(fb, level.id).filter(e => e.i >= 0 && an(w, e.bl)).map(e => e.i));
            assert.ok(geht.has(ein.index), 'der eingebaute Fehler ist antippbar');
            assert.ok(geht.size < fb.length, 'nicht jeder Befehl ist richtig');
            for (let j = 0; j < fb.length; j++) {
              const r = mode.check(t, String(j));
              assert.strictEqual(r.ok, geht.has(j), 'Befehl ' + j);
              if (!r.ok) assert.strictEqual(r.errorCode, ein.code);
            }
            assert.ok(!mode.check(t, String(fb.length)).ok && !mode.check(t, 'x').ok);
          } else {
            assert.ok(!mode.check(t, J(d.programm)).ok, 'unverändert ist nicht repariert');
            const c = mode.check(t, J(d.programm)).errorCode;
            if (modeMeta.id === 'reparieren') {
              assert.strictEqual(d.fehler.length, 1);
              assert.ok(c in manifest.errorCodes, 'Fehlercode des unveränderten Programms');
            } else {
              assert.strictEqual(d.fehler.length, 2);
              assert.ok(!eingriffe(fb, level.id).some(e => an(w, e.bl)), 'ein einziger Eingriff reicht nicht');
              assert.strictEqual(c, undefined, 'zwei Fehler: kein einzelner Fehlercode');
            }
            assert.ok(t.max >= fb.length + 2 && t.max >= bl.length + 2, 'Platz zum Reparieren');
          }
          const tx = [t.prompt, t.say, mode.praise(t), mode.label(t), mode.brief(t.solution, t)].concat(t.hints.map(x => x.text), (t.choices || []).map(c => c.label));
          for (const x of tx) assert.ok(x && !/[{}]|undefined|NaN/.test(x), 'Text fehlerhaft: ' + x);
          assert.deepStrictEqual(t.hints.map(x => x.stage), [1, 2]);
          assert.ok(t.hints.every(x => x.action && x.action.show));
          assert.strictEqual(t.meta.competence, modeMeta.id === 'laeuft' || modeMeta.id === 'zeigen' ? 'testen' : 'reparieren');
          loes[t.key] = (loes[t.key] || 0) + 1;
        }
        const max = Math.max(...Object.values(loes)) / N;
        assert.ok(max < 0.05, 'eine Aufgabe kommt zu oft vor: ' + max);
        if (level.id === 4) assert.deepStrictEqual(Object.keys(richt).sort(), ['links', 'oben', 'rechts', 'unten']);
        const soll = ARTEN[level.id].filter(x => modeMeta.id !== 'zeigen' || x !== 'fehlt');
        for (const x of soll) assert.ok((arten[x] || 0) > N * (modeMeta.id === 'laeuft' ? 0.05 : 0.08), 'Fehlerart kommt vor: ' + x + ' ' + J(arten));
        if (modeMeta.id === 'laeuft') {
          assert.ok(ausgang.ja > N * 0.25 && ausgang.ja < N * 0.45, 'etwa ein Drittel richtige Programme: ' + J(ausgang));
          assert.ok((ausgang.wand || 0) > N * 0.05 && (ausgang.woanders || 0) > N * 0.05, 'verschiedene Ausgänge: ' + J(ausgang));
        }
      });
    }
  }
}

/* ---------- Fehlercodes: jeder durch einen Test ausgelöst ---------- */
const welt = extra => Object.assign({ b: 5, h: 5, figur: { x: 1, y: 1, r: 'oben' }, waende: [], ziele: [[3, 3]], dinge: [] }, extra);
const aufgabe = (art, level, w, loesung, programm, fehler) => {
  const f = A.fahre(w, loesung);
  const t = { level, data: { art, abs: level <= 2, zahl: level >= 2, welt: w, loesung: prog(...loesung), programm: prog(...programm), weg: f.weg, fehler: fehler || [] } };
  return A.vorbereiten(t);
};
const check = (t, x) => A.modes[t.data.art].check(t, typeof x === 'string' ? x : J(prog(...x)));
const code = (t, x) => check(t, x).errorCode;

test('Reparieren: Fehlercode aus dem Vergleich mit abgewandelten Programmen', () => {
  const t = aufgabe('reparieren', 2, welt(), P('o2 r2'), P('o2 r2'));
  assert.ok(check(t, P('o2 r2')).ok);
  assert.ok(check(t, P('r2 o2')).ok, 'andere Reihenfolge, gleiches Ziel: richtig (D7)');
  assert.ok(check(t, P('o1 o1 r1 r1')).ok, 'mit anderen Zahlen: richtig (D7)');
  assert.strictEqual(code(t, P('o2')), 'BEFEHL_FEHLT');
  assert.strictEqual(code(t, P('o2 l1 r2')), 'BEFEHL_ZUVIEL');
  assert.strictEqual(code(t, P('o2 l2')), 'BEFEHL_FALSCH');
  assert.strictEqual(code(t, P('o3 r2')), 'ZAEHLEN±1');
  const w = welt({ waende: [[1, 1, 2, 1]], ziele: [[3, 3]] });
  const t2 = aufgabe('reparieren', 2, w, P('o2 r2'), P('o2 r2'));
  assert.strictEqual(code(t2, P('r2 o2')), 'REIHENFOLGE', 'getauscht: Pixel stößt an die Wand');
  const r = aufgabe('reparieren', 3, welt({ ziele: [[3, 2]] }), P('v1 R v2'), P('v1 R v2'));
  assert.strictEqual(code(r, P('v1 L v2')), 'BEFEHL_FALSCH', 'falsche Drehung');
  assert.strictEqual(code(r, P('v1 v2')), 'BEFEHL_FEHLT', 'Drehung fehlt');
  assert.strictEqual(code(r, P('v2 R v2')), 'ZAEHLEN±1');
  assert.ok(!check(t, '').ok && !check(t, '{kaputt').ok && !check(t, J(prog())).ok, 'Unsinn wird abgelehnt');
  assert.strictEqual(code(t, P('u1 l1 u1')), undefined, 'weit daneben: kein Code');
  assert.ok(check(t, J(prog({ b: 'wiederhole', n: 2, tue: P('o1 r1') }))).ok, 'andere Blöcke über die Rasterwelt');
});
test('Reparieren: Anstoßen ist nicht angekommen, auch auf dem Stern', () => {
  const t = aufgabe('reparieren', 1, welt({ ziele: [[1, 5]] }), P('o o o o'), P('o o o o'));
  assert.ok(check(t, P('o o o o')).ok);
  assert.ok(!check(t, P('o o o o o')).ok, 'Pixel steht auf dem Stern, stößt aber an den Rand');
  assert.strictEqual(code(t, P('o o o o o')), 'BEFEHL_ZUVIEL');
});
test('Läuft das Programm? Ausgänge und Fehlercode beim Übersehen', () => {
  const w = welt({ waende: [[2, 3, 3, 3]] });
  const ok = aufgabe('laeuft', 1, welt(), P('o o r r'), P('o o r r'));
  assert.ok(check(ok, 'ja').ok && !check(ok, 'wand').ok && !check(ok, 'woanders').ok);
  assert.strictEqual(code(ok, 'woanders'), undefined, 'richtiges Programm für falsch gehalten: kein Code');
  const wand = aufgabe('laeuft', 1, w, P('o r r o'), P('o o r r'), [{ art: 'reihenfolge', index: 1, mit: 3, code: 'REIHENFOLGE' }]);
  assert.ok(!check(wand, 'ja').ok && check(wand, 'wand').ok && check(wand, 'woanders').ok, 'stößt an und war nie am Stern: beides stimmt');
  assert.strictEqual(code(wand, 'ja'), 'REIHENFOLGE');
  const vorbei = aufgabe('laeuft', 1, welt(), P('o o r r'), P('o o r r r'), [{ art: 'zuviel', index: 4, code: 'BEFEHL_ZUVIEL' }]);
  assert.ok(check(vorbei, 'vorbei').ok && !check(vorbei, 'woanders').ok && !check(vorbei, 'wand').ok);
  assert.strictEqual(code(vorbei, 'ja'), 'BEFEHL_ZUVIEL');
  const kurz = aufgabe('laeuft', 2, welt(), P('o2 r2'), P('o2 r1'), [{ art: 'zahl', index: 1, code: 'ZAEHLEN±1' }]);
  assert.strictEqual(code(kurz, 'ja'), 'ZAEHLEN±1');
  const fehlt = aufgabe('laeuft', 1, welt(), P('o o r r'), P('o r r'), [{ art: 'fehlt', index: 1, code: 'BEFEHL_FEHLT' }]);
  assert.strictEqual(code(fehlt, 'ja'), 'BEFEHL_FEHLT');
  const falsch = aufgabe('laeuft', 1, welt(), P('o o r r'), P('o o l r'), [{ art: 'falsch', index: 2, code: 'BEFEHL_FALSCH' }]);
  assert.strictEqual(code(falsch, 'ja'), 'BEFEHL_FALSCH');
  assert.ok(!check(falsch, 'x').ok && !check(falsch, '').ok);
});
test('Zeige den Befehl: jeder antippbare Befehl zählt (D7), sonst Fehlercode', () => {
  const t = aufgabe('zeigen', 1, welt(), P('o o r r'), P('o o l r'), [{ art: 'falsch', index: 2, code: 'BEFEHL_FALSCH' }]);
  assert.ok(check(t, '2').ok);
  assert.ok(!check(t, '3').ok, 'nach dem Anstoßen hilft kein Eingriff mehr');
  assert.ok(!check(t, '0').ok);
  assert.strictEqual(code(t, '0'), 'BEFEHL_FALSCH');
  const s = aufgabe('zeigen', 1, welt({ waende: [[1, 2, 2, 2]] }), P('o o r r'), P('o r o r'), [{ art: 'reihenfolge', index: 1, mit: 2, code: 'REIHENFOLGE' }]);
  assert.ok(check(s, '1').ok && check(s, '2').ok, 'vertauscht: beide Befehle zählen');
  assert.ok(check(s, '0').ok && check(s, '3').ok, 'auch Tauschen von erstem und letztem Befehl bringt Pixel zum Stern (D7)');
  assert.deepStrictEqual(s.data.stellen, [0, 1, 2, 3], 'jeder Befehl zählt: so eine Aufgabe verwirft der Generator');
});

/* ---------- Hilfe 1: Abweichungsstelle ---------- */
test('Hilfe 1 findet die Stelle, an der Pixel vom Ziel abweicht', () => {
  const t = aufgabe('reparieren', 1, welt({ waende: [[2, 2, 3, 2]] }), P('o o r r'), P('o r r'));
  assert.deepStrictEqual(A.abweichung(t, prog()), { index: -1, grund: 'leer' });
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o r r'))), { index: 2, grund: 'wand' });
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o o r u'))), { index: 3, grund: 'umweg' });
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o o r'))), { index: 2, grund: 'kurz' });
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o o r r'))), { index: 3, grund: null });
  assert.deepStrictEqual(A.abweichung(t, prog(...P('o u o o r r'))), { index: 5, grund: null }, 'Umweg, der ankommt, ist kein Fehler (D7)');
  const r = aufgabe('reparieren', 3, welt({ figur: { x: 2, y: 2, r: 'oben' }, ziele: [[3, 3]] }), P('v R v'), P('v L v'));
  assert.deepStrictEqual(A.abweichung(r, prog(...P('v L v'))), { index: 1, grund: 'umweg' });
});

test('schnelle Ausführung = Rasterwelt (2000 Zufallsprogramme mit Wänden)', () => {
  const rng = LA.rng.mulberry32(42);
  const V = P('o u l r v L R o3 v2 r5');
  for (let i = 0; i < 2000; i++) {
    const w = welt({ b: 6, h: 6, figur: { x: rng.int(1, 6), y: rng.int(1, 6), r: rng.pick(['oben', 'rechts', 'unten', 'links']) }, waende: [[2, 2, 3, 2], [4, 4, 4, 5], [1, 3, 1, 4]] });
    const bl = Array.from({ length: rng.int(0, 10) }, () => rng.pick(V));
    const f = A.fahre(w, bl), s = G.simulate(w, prog(...bl));
    assert.deepStrictEqual([f.x, f.y, f.r], [s.zustand.figur.x, s.zustand.figur.y, s.zustand.figur.r], J(bl));
    assert.strictEqual(J(f.weg), J(s.weg));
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
  for (const w of ['Code', 'Bug', 'Sprite', 'Loop', 'Script', 'Skript', 'debuggen']) assert.ok(!new RegExp('\\b' + w + '\\b', 'i').test(all), 'verbotenes Wort: ' + w);
  assert.ok(!/\b(er|sie|ihn|ihm|seine?[mnrs]?)\b/.test(Object.values(texts).join(' ')), 'Pixel ist geschlechtsneutral');
  assert.deepStrictEqual(Object.keys(manifest.errorCodes).sort(), ['BEFEHL_FALSCH', 'BEFEHL_FEHLT', 'BEFEHL_ZUVIEL', 'REIHENFOLGE', 'ZAEHLEN±1']);
  const katalog = require(path.join(root, 'core', 'errorcodes.json')).codes.map(c => c.id);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(katalog.includes(c), 'Code im gemeinsamen Katalog: ' + c);
});

console.log(n + ' Tests bestanden (r2_fehlersuche).');
