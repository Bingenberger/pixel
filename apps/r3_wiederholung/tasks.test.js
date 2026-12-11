/* Generator- und Prüffunktions-Tests von r3_wiederholung: node apps/r3_wiederholung/tasks.test.js
   Je Übungsform × Stufe × Lernweg 10 000 Aufgaben: gültige Welt mit Malspur, Lösung mit Wiederholung (unabhängig mit
   LA.Grid.simulate nachgerechnet: Bild, kein Anstoßen, kein Strich doppelt), Befehle, Längen und Anzahlen der Stufe,
   Muster ohne Befehle, die sich zusammenfassen ließen; Ablenker mit eigenem Bild und Fehlercode; langes Programm = ausgeschriebene
   Wiederholung; Ziel beim Kürzen; Höchstzahl beim Bauen lässt das Bild ohne Wiederholung (bzw. ohne die innere) nicht zu.
   Dazu: jeder Fehlercode durch einen Test ausgelöst, Hilfe 1 findet die Abweichungsstelle (auch in der Wiederholung),
   schnelle Ausführung = Rasterwelt. */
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
const N = Number(process.env.R3_N) || 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const prog = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const blocks = p => p.skripte[0].tue;
const W = (n, ...tue) => ({ b: 'wiederhole', n, tue });
/* Kurzschrift: o u l r (Pfeile), o2 (Pfeil mit Zahl), v2 (gehe), L R (drehe) */
const P = s => s.split(' ').map(w => {
  const m = /^([oulrv])(\d)?$/.exec(w);
  if (w === 'L' || w === 'R') return { b: 'drehe', r: w === 'L' ? 'links' : 'rechts' };
  if (m[1] === 'v') return { b: 'gehe', n: m[2] ? +m[2] : 1 };
  const b = { b: 'gehenach', r: { o: 'oben', u: 'unten', l: 'links', r: 'rechts' }[m[1]] };
  if (m[2]) b.n = +m[2];
  return b;
});
const J = p => JSON.stringify(p);
const istW = b => b.b === 'wiederhole';
/* unabhängig: Tabelle der Stufen (wie im Handbuch) */
const STUFE = {
  1: { koerper: { F: [2], S: [2], Fuchs: [2, 3] }, anzahl: { F: [2, 3], S: [2, 4], Fuchs: [3, 5] }, extra: { F: [0, 0], S: [0, 0], Fuchs: [0, 1] }, feld: 6, flach: 10 },
  2: { koerper: { F: [2], S: [2, 3], Fuchs: [2, 3] }, anzahl: { F: [2, 3], S: [2, 4], Fuchs: [3, 5] }, extra: { F: [0, 0], S: [0, 1], Fuchs: [0, 1] }, feld: 7, flach: 10 },
  3: { koerper: { F: [2], S: [2, 4], Fuchs: [2, 4] }, anzahl: { F: [2, 4], S: [2, 4], Fuchs: [3, 4] }, extra: { F: [0, 0], S: [0, 1], Fuchs: [0, 1] }, feld: 7, flach: 10 },
  4: { koerper: { F: [2], S: [2, 4], Fuchs: [4] }, anzahl: { F: [2, 4], S: [2, 5], Fuchs: [2, 4] }, extra: { F: [0, 1], S: [0, 2], Fuchs: [1, 2] }, feld: 7, flach: 12 }
};
const CODES = ['SCHLEIFE_ANZAHL±1', 'SCHLEIFE_NUR_LETZTER', 'SCHLEIFE_KOERPER'];
const ausschreiben = bl => bl.flatMap(b => (istW(b) ? Array.from({ length: b.n }, () => ausschreiben(b.tue)).flat() : [b]));
const zaehle = bl => LA.Programm.zaehle(prog(...bl));
const zusammen = (a, b) => a.b === b.b && (a.b !== 'gehenach' || a.r === b.r);
/** Bild über die Rasterwelt: Striche (ohne Richtung), Anstoßen, doppelt gemalte Striche. */
function bildG(w, p) {
  const s = G.simulate(Object.assign({}, w, { vorlage: [], malen: true }), p);
  const ks = s.zustand.spur.map(q => (q[0] < q[2] || (q[0] === q[2] && q[1] < q[3]) ? q : [q[2], q[3], q[0], q[1]]).join(','));
  return { set: new Set(ks), anzahl: ks.length, stopp: !!(s.ende && s.ende.grund !== 'fertig'), sim: s };
}
const gleich = (a, b) => a.size === b.size && [...a].every(k => b.has(k));
const befehleOk = (level, bl) => ausschreiben(bl).every(b =>
  level === 1 ? b.b === 'gehenach' && b.n === undefined
    : level === 2 ? b.b === 'gehenach' && b.n >= 1 && b.n <= 3
      : (b.b === 'gehe' && b.n >= 1 && b.n <= 3) || b.b === 'drehe');
const tiefe = bl => Math.max(0, ...bl.map(b => (istW(b) ? 1 + tiefe(b.tue) : 0)));

if (!process.env.R3_NUR_EINZEL) for (const modeMeta of manifest.modes) {
  const mode = A.modes[modeMeta.id];
  for (const level of manifest.levels) {
    for (const lp of modeMeta.profiles) {
      test(`Generator ${modeMeta.id} · Stufe ${level.id} · Lernweg ${lp}: ${N} Aufgaben`, () => {
        const rng = LA.rng.mulberry32(1000 * level.id + lp.length * 7 + modeMeta.id.length);
        const keys = {}, codes = {}, richt = {}, lage = {};
        const st = STUFE[level.id], art = modeMeta.id;
        for (let i = 0; i < N; i++) {
          const t = mode.generate(level.id, lp, rng);
          const d = t.data, w = d.welt, bl = blocks(d.loesung);
          assert.deepStrictEqual(G.pruefe(w), [], 'gültige Welt');
          assert.ok(w.malen, 'Malspur an');
          assert.strictEqual(w.waende.length + w.ziele.length + w.dinge.length, 0, 'nur malen: keine Wände, Sterne, Dinge');
          const feld = st.feld === 6 && art !== 'doppelt' ? 6 : 7;
          assert.ok(w.b === feld && w.h === feld, 'Feldgröße');
          assert.deepStrictEqual(LA.Programm.pruefe(d.loesung, { stufe: 2 }), [], 'gültiges Lösungsprogramm');
          assert.ok(befehleOk(level.id, bl), 'Befehle der Stufe: ' + J(bl));
          if (level.id === 3) assert.strictEqual(w.figur.r, 'oben');
          richt[w.figur.r] = (richt[w.figur.r] || 0) + 1;
          // Lösung: über die Rasterwelt nachgerechnet
          const b = bildG(w, d.loesung);
          assert.ok(!b.stopp, 'Lösung stößt nicht an');
          assert.strictEqual(b.anzahl, b.set.size, 'kein Strich doppelt gemalt');
          assert.deepStrictEqual([...b.set].sort(), d.striche, 'Bild der Aufgabe = Bild der Lösung');
          const fl = ausschreiben(bl);
          assert.ok(fl.every((x, j) => !j || !zusammen(fl[j - 1], x)), 'keine Nachbarn, die sich zusammenfassen ließen: ' + J(fl));
          if (level.id >= 3) assert.ok(fl.some(x => x.b === 'drehe'), 'mit Drehung');
          assert.ok(istW(bl[bl.length - 1]) || bl[bl.length - 1].b !== 'drehe', 'ein Befehl danach ist keine Drehung (sie malte nichts)');
          // Aufbau der Lösung
          if (art === 'doppelt') {
            assert.strictEqual(bl.length, 1, 'eine äußere Wiederholung');
            assert.strictEqual(tiefe(bl), 2, 'Wiederholung in der Wiederholung');
            const innen = bl[0].tue.filter(istW);
            assert.strictEqual(innen.length, 1);
            assert.ok(innen[0].n >= 2 && innen[0].n <= 3 && innen[0].tue.length === 2);
            assert.ok(bl[0].n >= 2 && bl[0].n <= (level.id === 1 ? 3 : 4));
          } else {
            assert.strictEqual(tiefe(bl), 1, 'eine Wiederholung');
            const li = bl.findIndex(istW), L = bl[li];
            assert.strictEqual(bl.filter(istW).length, 1);
            assert.ok(st.koerper[lp].includes(L.tue.length), 'Länge des wiederholten Teils ' + L.tue.length);
            assert.ok(L.n >= st.anzahl[lp][0] && L.n <= st.anzahl[lp][1], 'Anzahl ' + L.n);
            if (art === 'muster') assert.ok(L.n >= 3 && bl.length <= 2, 'Finde das Muster: mindestens drei Runden, höchstens ein Befehl davor oder danach');
            assert.ok(bl.length - 1 >= st.extra[lp][0] && bl.length - 1 <= st.extra[lp][1], 'Befehle davor und danach ' + (bl.length - 1));
            lage[li === 0 ? (bl.length > 1 ? 'danach' : 'nur') : 'davor'] = 1;
          }
          assert.ok(mode.check(t, t.solution).ok, 'check nimmt die Lösung an');
          // Übungsform
          if (art === 'malt' || art === 'muster') {
            assert.strictEqual(d.optionen.length, 4);
            assert.deepStrictEqual(d.optionen.map(o => o.id), ['A', 'B', 'C', 'D']);
            assert.deepStrictEqual(t.choices.map(c => c.value), ['A', 'B', 'C', 'D']);
            const richtig = d.optionen.filter(o => o.code === null);
            assert.strictEqual(richtig.length, 1);
            assert.strictEqual(t.solution, richtig[0].id);
            assert.strictEqual(J(richtig[0].programm), J(d.loesung));
            const bilder = [];
            for (const o of d.optionen) {
              const ob = bildG(w, o.programm), obl = blocks(o.programm);
              assert.ok(!ob.stopp, 'Ablenker stößt nicht an');
              assert.ok(ob.set.size > 0);
              assert.ok(bilder.every(x => !gleich(x, ob.set)), 'jedes Bild ist anders');
              bilder.push(ob.set);
              assert.strictEqual(tiefe(obl), 1);
              assert.ok(obl.filter(istW).every(x => x.n >= 2), 'keine Wiederholung „1-mal“');
              assert.ok(befehleOk(level.id, obl));
              const r = mode.check(t, o.id);
              assert.strictEqual(r.ok, o.code === null);
              if (o.code !== null) { assert.ok(CODES.includes(o.code)); assert.strictEqual(r.errorCode, o.code); codes[o.code] = (codes[o.code] || 0) + 1; }
              if (o.code === 'SCHLEIFE_ANZAHL±1') {                         // unabhängig: nur die Anzahl ist anders, um eins
                const li = obl.findIndex(istW), Lo = obl[li], Ls = bl[bl.findIndex(istW)];
                assert.strictEqual(J(Lo.tue), J(Ls.tue)); assert.strictEqual(Math.abs(Lo.n - Ls.n), 1);
              }
              if (o.code === 'SCHLEIFE_NUR_LETZTER') {                      // nur der letzte Befehl steht in der Wiederholung, die anderen davor
                const Lo = obl.find(istW), Ls = bl.find(istW);
                assert.strictEqual(Lo.tue.length, 1); assert.strictEqual(J(Lo.tue[0]), J(Ls.tue[Ls.tue.length - 1]));
              }
              if (o.code !== null) assert.notStrictEqual(J(ausschreiben(obl)), J(fl), 'Ablenker ist nicht nur anders geschrieben');
            }
            assert.ok(!mode.check(t, 'E').ok && !mode.check(t, '').ok);
          }
          if (art === 'muster' || art === 'kuerzer') {
            const lang = blocks(d.programm);
            assert.strictEqual(J(lang), J(fl), 'langes Programm = ausgeschriebene Wiederholung');
            assert.ok(lang.length <= st.flach + (art === 'muster' ? 2 : 0), 'langes Programm passt: ' + lang.length);
            assert.ok(lang.every(x => !istW(x)));
            assert.ok(gleich(bildG(w, d.programm).set, b.set), 'langes Programm malt dasselbe Bild');
          }
          if (art === 'kuerzer') {
            assert.strictEqual(d.ziel, zaehle(bl), 'Ziel: so viele Blöcke wie die Lösung');
            assert.ok(d.ziel < zaehle(blocks(d.programm)), 'mit Wiederholung kürzer');
            const r = mode.check(t, J(d.programm));
            assert.ok(!r.ok && r.laenger, 'unverändert: Bild stimmt, aber zu lang');
            assert.strictEqual(r.errorCode, undefined);
          }
          if (art === 'baue' || art === 'doppelt') {
            assert.deepStrictEqual(w.vorlage.map(q => q.join(',')).sort(), d.striche, 'Vorlage = Bild der Lösung');
            assert.ok(t.max >= zaehle(bl), 'Lösung passt');
            assert.ok(t.max <= zaehle(bl) + (art === 'baue' && lp === 'F' ? 2 : 1), 'Höchstzahl knapp');
            assert.ok(fl.length > t.max, 'ohne Wiederholung passt das Bild nicht');
            if (art === 'doppelt') {
              const einfach = bl[0].tue.flatMap(x => (istW(x) ? ausschreiben([x]) : [x]));
              assert.ok(1 + einfach.length > t.max, 'mit nur einer Wiederholung (innere ausgeschrieben) passt das Bild nicht');
            }
            assert.ok(!mode.check(t, J(prog())).ok);
          }
          const tx = [t.prompt, t.say, mode.praise(t), mode.label(t), mode.brief(t.solution, t)].concat(t.hints.map(x => x.text), (t.choices || []).map(c => c.label));
          for (const x of tx) assert.ok(x && !/[{}]|undefined|NaN/.test(x), 'Text fehlerhaft: ' + x);
          assert.deepStrictEqual(t.hints.map(x => x.stage), [1, 2]);
          assert.ok(t.hints.every(x => x.action && x.action.show));
          assert.strictEqual(t.meta.competence, art === 'malt' || art === 'muster' ? 'lesen' : 'bauen');
          keys[t.key] = (keys[t.key] || 0) + 1;
        }
        const max = Math.max(...Object.values(keys)) / N;
        assert.ok(max < (level.id === 1 ? 0.08 : 0.05), 'eine Aufgabe kommt zu oft vor: ' + max);   // Stufe 1: Pfeile ohne Zahl auf 6 × 6, wenige Muster
        if (level.id === 4) assert.deepStrictEqual(Object.keys(richt).sort(), ['links', 'oben', 'rechts', 'unten']);
        if (art === 'malt' || art === 'muster') for (const c of CODES) assert.ok((codes[c] || 0) > N * 0.25, 'Fehlercode kommt vor: ' + c + ' ' + J(codes));
        if (art !== 'doppelt' && st.extra[lp][1] > 0 && !(art === 'muster' && st.extra[lp][0] > 1)) assert.ok(lage.davor && lage.danach, 'Befehle davor und danach kommen vor');
      });
    }
  }
}

/* ---------- Fehlercodes: jeder durch einen Test ausgelöst ---------- */
const welt = extra => Object.assign({ b: 7, h: 7, figur: { x: 1, y: 1, r: 'oben' }, waende: [], ziele: [], dinge: [], malen: true }, extra);
const aufgabe = (art, level, w, loesung, extra) => A.vorbereiten(Object.assign({ level, lp: 'S', data: Object.assign({ art, abs: level <= 2, zahl: level >= 2, welt: w, loesung: prog(...loesung) }, extra) }));
const check = (t, x) => A.modes[t.data.art].check(t, typeof x === 'string' ? x : J(prog(...x)));
const code = (t, x) => check(t, x).errorCode;

test('Baue: Fehlercodes aus dem Vergleich mit abgewandelten Programmen', () => {
  const t = aufgabe('baue', 1, welt(), [W(3, ...P('r o'))]);
  assert.ok(check(t, [W(3, ...P('r o'))]).ok);
  assert.ok(check(t, P('r o r o r o')).ok, 'ohne Wiederholung, gleiches Bild: richtig (D7)');
  assert.ok(check(t, [W(1, ...P('r o')), W(2, ...P('r o'))]).ok, 'anders aufgeteilt: richtig (D7)');
  assert.strictEqual(code(t, [W(2, ...P('r o'))]), 'SCHLEIFE_ANZAHL±1');
  assert.strictEqual(code(t, [W(4, ...P('r o'))]), 'SCHLEIFE_ANZAHL±1');
  assert.strictEqual(code(t, [P('r')[0], W(3, ...P('o'))]), 'SCHLEIFE_NUR_LETZTER', 'nur der letzte Befehl in der Wiederholung');
  assert.strictEqual(code(t, [W(3, ...P('r')), P('o')[0]]), 'SCHLEIFE_KOERPER', 'ein Befehl gehört in die Wiederholung');
  const t2 = aufgabe('baue', 2, welt({ figur: { x: 1, y: 2, r: 'oben' } }), [P('o2')[0], W(3, ...P('r1 u1'))]);
  assert.strictEqual(code(t2, [W(3, ...P('o2 r1 u1'))]), 'SCHLEIFE_KOERPER', 'ein Befehl gehört vor die Wiederholung');
  assert.strictEqual(code(t2, [P('o2 r1')[0], P('o2 r1')[1], W(3, ...P('u1'))]), 'SCHLEIFE_NUR_LETZTER');
  assert.strictEqual(code(t2, P('u1 u1')), undefined, 'weit daneben: kein Code');
  const r = aufgabe('baue', 3, welt({ figur: { x: 2, y: 2, r: 'oben' } }), [W(4, ...P('v2 R'))]);
  assert.strictEqual(code(r, [W(3, ...P('v2 R'))]), 'SCHLEIFE_ANZAHL±1', 'Quadrat mit drei Seiten');
  assert.strictEqual(code(r, [W(4, ...P('v2 L'))]), undefined, 'falsche Drehrichtung: kein Wiederholungsfehler');
  assert.strictEqual(code(r, [W(5, ...P('v2 R'))]), undefined, 'fünfmal: dasselbe Bild, also richtig');
  assert.ok(check(r, [W(5, ...P('v2 R'))]).ok, 'ein Strich doppelt gemalt ändert das Bild nicht (D7)');
  const d = aufgabe('doppelt', 1, welt({ b: 8, h: 8 }), [W(2, W(2, ...P('r o')), ...P('r u'))]);
  assert.strictEqual(code(d, [W(2, W(3, ...P('r o')), ...P('r u'))]), 'SCHLEIFE_ANZAHL±1', 'innere Anzahl');
  assert.strictEqual(code(d, [W(2, W(2, ...P('r o')), ...P('r')), ...P('u')]), 'SCHLEIFE_KOERPER', 'äußere Wiederholung: ein Befehl steht dahinter statt darin');
  assert.strictEqual(code(d, [W(2, W(2, ...P('r o')), ...P('r'))]), undefined, 'ein Befehl fehlt ganz: kein Wiederholungsfehler');
  assert.ok(!check(t, '').ok && !check(t, '{kaputt').ok && !check(t, J(prog())).ok, 'Unsinn wird abgelehnt');
});
test('Mach es kürzer: Bild gleich, aber zu lang; anderer Weg mit gleicher Länge ist richtig (D7)', () => {
  const t = aufgabe('kuerzer', 2, welt(), [W(3, ...P('r2 o1'))], { programm: prog(...P('r2 o1 r2 o1 r2 o1')) });
  assert.strictEqual(t.data.ziel, 3);
  assert.ok(t.prompt.includes('3 Blöcken'));
  const r = check(t, P('r2 o1 r2 o1 r2 o1'));
  assert.ok(!r.ok && r.laenger);
  assert.ok(!check(t, [P('r2 o1')[0], P('r2 o1')[1], W(2, ...P('r2 o1'))]).ok, 'fünf Blöcke: noch zu lang');
  assert.ok(check(t, [W(3, ...P('r2 o1'))]).ok);
  assert.strictEqual(code(t, [W(2, ...P('r2 o1'))]), 'SCHLEIFE_ANZAHL±1');
});
test('Was malt Pixel? / Finde das Muster: Ablenker tragen ihren Fehlercode', () => {
  const S = { pre: [], body: P('r o'), n: 3, post: [] };
  const ab = A.abwandlungen(S);
  const nach = c => ab.filter(a => a.code === c).map(a => J(a.bl));
  assert.deepStrictEqual(nach('SCHLEIFE_ANZAHL±1'), [J([W(2, ...P('r o'))]), J([W(4, ...P('r o'))])]);
  assert.deepStrictEqual(nach('SCHLEIFE_NUR_LETZTER'), [J([P('r')[0], W(3, ...P('o'))])]);
  assert.deepStrictEqual(nach('SCHLEIFE_KOERPER'), [J([W(3, ...P('r')), P('o')[0]])], 'erster Befehl davor = nur der letzte: einmal gezählt');
  const S2 = { pre: P('o2'), body: P('r1 u1'), n: 2, post: P('r3') };
  const k = A.abwandlungen(S2).filter(a => a.code === 'SCHLEIFE_KOERPER').map(a => J(a.bl));
  assert.ok(k.includes(J([W(2, ...P('o2 r1 u1')), P('r3')[0]])), 'Befehl davor hinein');
  assert.ok(k.includes(J([P('o2')[0], W(2, ...P('r1 u1 r3'))])), 'Befehl danach hinein');
  const m = aufgabe('malt', 1, welt(), [W(3, ...P('r o'))], { struktur: S, optionen: [
    { id: 'A', programm: prog(W(2, ...P('r o'))), code: 'SCHLEIFE_ANZAHL±1' }, { id: 'B', programm: prog(W(3, ...P('r o'))), code: null },
    { id: 'C', programm: prog(P('r')[0], W(3, ...P('o'))), code: 'SCHLEIFE_NUR_LETZTER' }, { id: 'D', programm: prog(W(3, ...P('r')), P('o')[0]), code: 'SCHLEIFE_KOERPER' }] });
  assert.strictEqual(m.solution, 'B');
  assert.ok(check(m, 'B').ok);
  assert.strictEqual(code(m, 'A'), 'SCHLEIFE_ANZAHL±1');
  assert.strictEqual(code(m, 'C'), 'SCHLEIFE_NUR_LETZTER');
  assert.strictEqual(code(m, 'D'), 'SCHLEIFE_KOERPER');
  assert.strictEqual(A.modes.malt.brief('C', m), 'Bild C');
});

/* ---------- Hilfe 1: Abweichungsstelle ---------- */
test('Hilfe 1 findet die Stelle, an der Pixel vom Bild abweicht (auch in der Wiederholung)', () => {
  const t = aufgabe('baue', 1, welt({ figur: { x: 1, y: 3, r: 'oben' } }), [W(3, ...P('r o'))]);
  assert.deepStrictEqual(A.abweichung(t, prog()), { pfad: null, takt: 0, grund: 'leer' });
  const f = A.abweichung(t, prog(W(3, ...P('r u'))));
  assert.strictEqual(f.grund, 'falsch');
  assert.deepStrictEqual(f.pfad, [0, 'tue', 0, 'tue', 1], 'der zweite Befehl in der Wiederholung malt falsch');
  const ev = A.verfolge(t.data.welt, prog(W(3, ...P('r u'))));
  const beiTakt = ev.filter(x => x.takt === f.takt && x.e.t === 'schritt');
  assert.strictEqual(beiTakt.length, 1, 'in diesem Takt malt Pixel den falschen Strich');
  assert.deepStrictEqual([beiTakt[0].e.von, beiTakt[0].e.nach], [[2, 3], [2, 2]]);
  assert.deepStrictEqual(beiTakt[0].pfad, f.pfad);
  const r = A.abweichung(t, prog(W(4, ...P('r o')), ...P('r r r')));
  assert.strictEqual(r.grund, 'falsch', 'die vierte Runde malt zu viel');
  assert.deepStrictEqual(r.pfad, [0, 'tue', 0, 'tue', 0]);
  const k = A.abweichung(t, prog(W(2, ...P('r o'))));
  assert.strictEqual(k.grund, 'fehlt');
  assert.deepStrictEqual(k.pfad, [0, 'tue', 0, 'tue', 1], 'zuletzt gemalt');
  assert.deepStrictEqual(A.abweichung(t, prog(W(3, ...P('r o')))), { pfad: null, takt: 0, grund: null });
  const wand = A.abweichung(aufgabe('baue', 1, welt({ figur: { x: 7, y: 1, r: 'oben' } }), [W(3, ...P('l o'))]), prog(W(3, ...P('r o'))));
  assert.strictEqual(wand.grund, 'wand');
  assert.deepStrictEqual(wand.pfad, [0, 'tue', 0, 'tue', 0]);
  const kz = aufgabe('kuerzer', 1, welt(), [W(3, ...P('r o'))], { programm: prog(...P('r o r o r o')) });
  assert.strictEqual(A.abweichung(kz, prog(...P('r o r o r o'))).grund, 'laenger');
});

test('schnelle Ausführung = Rasterwelt (3000 Zufallsprogramme mit Wiederholungen)', () => {
  const rng = LA.rng.mulberry32(42);
  const V = P('o u l r v L R o3 v2 r2');
  const zufall = tiefe => Array.from({ length: rng.int(0, 4) }, () => (tiefe < 2 && rng.chance(0.3) ? W(rng.int(0, 4), ...zufall(tiefe + 1)) : rng.pick(V)));
  for (let i = 0; i < 3000; i++) {
    const w = welt({ b: 6, h: 6, figur: { x: rng.int(1, 6), y: rng.int(1, 6), r: rng.pick(['oben', 'rechts', 'unten', 'links']) } });
    const bl = zufall(0);
    const m = A.male(w, bl), s = G.simulate(w, prog(...bl));
    assert.deepStrictEqual([m.x, m.y, m.r], [s.zustand.figur.x, s.zustand.figur.y, s.zustand.figur.r], J(bl));
    assert.strictEqual(J(m.striche.map(x => x.k)), J(s.zustand.spur.map(q => A.strich([q[0], q[1]], [q[2], q[3]]))));
    assert.strictEqual(!!m.stopp, !!(s.ende && s.ende.grund === 'welt'));
    assert.strictEqual(A.anzahl(bl), zaehle(bl), 'Blöcke zählen wie LA.Programm.zaehle');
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
    assert.ok(anders >= 36, id + ': Wiederholung ist fast immer eine andere Aufgabe (' + anders + ')');
  }
});

test('Texte: Wortspeicher, keine verbotenen Wörter, Pixel ohne „er“/„sie“', () => {
  const all = JSON.stringify(texts) + JSON.stringify(manifest.modes) + JSON.stringify(manifest.levels) + manifest.title + manifest.subtitle;
  for (const w of ['Code', 'Bug', 'Sprite', 'Loop', 'Script', 'Skript', 'Schleife', 'debuggen']) assert.ok(!new RegExp('\\b' + w + '\\b', 'i').test(all), 'verbotenes Wort: ' + w);
  assert.ok(!/\b(er|sie|ihn|ihm|seine?[mnrs]?)\b/.test(Object.values(texts).join(' ')), 'Pixel ist geschlechtsneutral');
  assert.deepStrictEqual(Object.keys(manifest.errorCodes).sort(), CODES.slice().sort());
  const katalog = require(path.join(root, 'core', 'errorcodes.json')).codes.map(c => c.id);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(katalog.includes(c), 'Code im gemeinsamen Katalog: ' + c);
});

console.log(n + ' Tests bestanden (r3_wiederholung).');
