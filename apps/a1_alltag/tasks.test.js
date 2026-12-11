/* Generator- und Prüffunktions-Tests von a1_alltag: node apps/a1_alltag/tasks.test.js
   Je Übungsform × Stufe × Lernweg 10 000 Aufgaben: Lösung wird angenommen (unabhängig nachgerechnet), Länge der Stufe,
   Karten nicht schon richtig, genau eine passende Karte, Legebild aus der Anleitung, Bausteine reichen für die Lösung.
   Dazu: jeder Fehlercode durch einen Test ausgelöst, Hilfe 1 findet die Abweichungsstelle, Texte. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const J = x => JSON.stringify(x);
const KARTEN = { F: 2, S: 3, Fuchs: 4 };
const DIM = { 1: { w: 3, h: 1 }, 2: { w: 3, h: 3 }, 3: { w: 3, h: 3 }, 4: { w: 3, h: 3 } };

/** Unabhängige Prüfung einer Reihenfolge: alle Bedingungen „a vor b“ des Ablaufs (direkt aus ABLAEUFE). */
function folgeOk(folge) {
  const ab = folge[0].split('.')[0], A0 = A.ABLAEUFE[ab], ids = A0.s.map(x => x[0]);
  const vor = A0.vor || ids.slice(1).map((id, i) => [ids[i], id]);
  const pos = id => folge.indexOf(ab + '.' + id);
  const erreicht = (a, b, weg = new Set()) => vor.some(([x, y]) => x === a && !weg.has(y) && (y === b || erreicht(y, b, weg.add(y))));   // a vor … vor b
  return ids.every(a => ids.every(b => !(pos(a) >= 0 && pos(b) >= 0 && erreicht(a, b)) || pos(a) < pos(b)));
}
/** Unabhängiges Ausführen einer Anleitung: Felder per Hand gerechnet. */
function lege(dim, schritte) {
  const brett = {}; let letzte = null;
  for (const s of schritte) {
    let f;
    if (s.p[0] === 'a') f = +s.p.slice(1);
    else {
      const [art, r, bez] = s.p.split(':');
      const von = art === 'r' ? letzte : +Object.keys(brett).find(k => brett[k] === bez);
      const d = { rechts: [1, 0], links: [-1, 0], oben: [0, -1], unten: [0, 1] }[r];
      const x = von % dim.w + d[0], y = Math.floor(von / dim.w) + d[1];
      assert.ok(x >= 0 && y >= 0 && x < dim.w && y < dim.h, 'im Brett');
      f = y * dim.w + x;
    }
    assert.ok(brett[f] == null, 'Feld frei');
    brett[f] = s.t; letzte = f;
  }
  return brett;
}

for (const modeMeta of manifest.modes) {
  const mode = A.modes[modeMeta.id];
  for (const level of manifest.levels) {
    for (const lp of modeMeta.profiles) {
      test(`Generator ${modeMeta.id} · Stufe ${level.id} · Lernweg ${lp}: ${N} Aufgaben`, () => {
        const rng = LA.rng.mulberry32(1000 * level.id + lp.length * 7 + modeMeta.id.length);
        const abl = {}, keys = new Set(), stat = {};
        for (let i = 0; i < N; i++) {
          const t = mode.generate(level.id, lp, rng), d = t.data;
          assert.strictEqual(d.art, modeMeta.id);
          assert.ok(mode.check(t, t.solution).ok, 'Lösung wird angenommen');
          assert.ok(t.prompt && t.say && t.hints.length === 2 && t.hints.every(x => x.text), 'Texte und Hilfen');
          assert.ok(!/\{\w+\}|undefined|\[object/.test(t.prompt + t.say + t.hints.map(x => x.text).join(' ') + mode.label(t)), 'Texte vollständig');
          keys.add(t.key);
          if (d.art === 'ordnen' || d.art === 'fehlt') {
            abl[d.ab] = (abl[d.ab] || 0) + 1;
            assert.ok(folgeOk(d.loesung), 'Lösung erfüllt alle Bedingungen');
            assert.ok(d.loesung.every(id => texts['ab.' + id]), 'Text zu jedem Schritt');
            if (d.art === 'ordnen') assert.ok(A.erweiterungen(d.loesung) <= (level.id <= 2 ? 1 : 2), 'höchstens zwei richtige Reihenfolgen');
          }
          if (d.art === 'ordnen') {
            const len = { 1: { F: 3, S: 3, Fuchs: 4 }, 2: { F: 3, S: 4, Fuchs: 4 }, 3: { F: 4, S: 4, Fuchs: 5 }, 4: { F: 4, S: 5, Fuchs: 5 } }[level.id][lp];
            assert.strictEqual(d.karten.length, len, 'Länge der Stufe');
            assert.ok(!folgeOk(d.karten), 'Karten liegen nicht schon richtig');
            assert.deepStrictEqual([...d.karten].sort(), [...d.loesung].sort());
            assert.strictEqual(mode.check(t, J(d.karten)).errorCode, 'REIHENFOLGE');
          }
          if (d.art === 'fehlt') {
            assert.strictEqual(d.luecke, level.id <= 2, 'Stufe 1/2 mit Lücke');
            assert.strictEqual(d.wahl.length, KARTEN[lp], 'Zahl der Karten');
            assert.strictEqual(d.wahl.filter(k => k === d.fehlend).length, 1, 'fehlender Schritt genau einmal');
            assert.ok(!d.gezeigt.includes(d.fehlend));
            assert.strictEqual(new Set(d.wahl.map(k => A.schritt(k).sym)).size, d.wahl.length, 'jedes Bild nur einmal');
            const fremd = d.wahl.filter(k => k !== d.fehlend);
            for (const k of fremd) {
              assert.ok(k.split('.')[0] !== d.ab || d.gezeigt.includes(k), 'Ablenker: anderer Ablauf oder schon da');
              assert.ok(!d.loesung.some(x => A.schritt(x).sym === A.schritt(k).sym) || d.gezeigt.includes(k), 'Ablenker ohne Bild aus dem Ablauf');
              assert.strictEqual(mode.check(t, J({ k, s: d.m })).errorCode, 'BEFEHL_FEHLT');
            }
            if (lp === 'Fuchs') assert.ok(fremd.some(k => d.gezeigt.includes(k)), 'Fuchs: ein Schritt, der schon da ist');
            // jede Stelle, an der der Ablauf stimmt, ist richtig (D7); andere Stellen: REIHENFOLGE
            let falsch = 0;
            for (let s = 0; s <= d.gezeigt.length; s++) {
              const folge = d.gezeigt.slice(0, s).concat([d.fehlend], d.gezeigt.slice(s)), r = mode.check(t, J({ k: d.fehlend, s }));
              assert.strictEqual(r.ok, folgeOk(folge));
              if (!r.ok) { assert.strictEqual(r.errorCode, 'REIHENFOLGE'); stat.reihenfolge = 1; falsch++; }
            }
            if (!d.luecke) assert.ok(falsch > 0, 'ohne Lücke: mindestens eine falsche Stelle');
          }
          if (d.art === 'befolgen' || d.art === 'anleitung') {
            assert.deepStrictEqual(d.dim, DIM[level.id]);
            const len = { befolgen: { 1: { F: [2, 2], S: [3, 3], Fuchs: [3, 3] }, 2: { F: [2, 2], S: [3, 3], Fuchs: [4, 4] }, 3: { F: [3, 3], S: [3, 4], Fuchs: [4, 4] }, 4: { F: [3, 3], S: [4, 4], Fuchs: [5, 5] } },
              anleitung: { 1: { F: [2, 2], S: [2, 3], Fuchs: [3, 3] }, 2: { F: [2, 2], S: [3, 3], Fuchs: [3, 3] }, 3: { F: [3, 3], S: [3, 3], Fuchs: [4, 4] }, 4: { F: [4, 4], S: [4, 4], Fuchs: [5, 5] } } }[d.art][level.id][lp];
            assert.ok(d.schritte.length >= len[0] && d.schritte.length <= len[1], 'Zahl der Teile');
            assert.strictEqual(new Set(d.schritte.map(s => s.t)).size, d.schritte.length, 'jede Form nur einmal (D14)');
            assert.strictEqual(J(lege(d.dim, d.schritte)), J(Object.fromEntries(Object.entries(d.brett))), 'Legebild = Anleitung');
            const arten = d.schritte.map(s => s.p.split(':')[0][0]);
            if (level.id <= 2) assert.ok(arten.every(a => a === 'a'), 'Stufe 1/2: nur feste Ortsangaben');
            else assert.ok(arten.some(a => a !== 'a'), 'Stufe 3/4: auch „daneben, darüber, darunter“');
            if (d.art === 'anleitung' || level.id < 4) assert.ok(arten.every(a => a !== 'n'), 'Bezug auf ein genanntes Teil nur beim Befolgen in Stufe 4');
            for (const a of arten) stat[a] = (stat[a] || 0) + 1;
            for (const s of d.schritte) assert.ok(!/\{|undefined/.test(A.satz(d.dim, s)));
          }
          if (d.art === 'befolgen') {
            const extra = d.teile.filter(f => !d.schritte.some(s => s.t === f));
            assert.strictEqual(extra.length, Math.min(6 - d.schritte.length, level.id >= 2 && lp !== 'F' ? (level.id === 4 && lp === 'Fuchs' ? 2 : 1) : 0), 'Zusatzteile');
            assert.strictEqual(d.teile.length, new Set(d.teile).size);
          }
          if (d.art === 'anleitung') {
            assert.deepStrictEqual([...d.teile].sort(), d.schritte.map(s => s.t).sort());
            assert.ok(d.schritte.every(s => d.orte.includes(s.p)), 'Lösung aus den Bausteinen legbar');
            const abs = d.schritte.map((s, j) => ({ t: s.t, p: 'a' + Object.keys(d.brett).find(k => d.brett[k] === s.t) }));
            assert.ok(mode.check(t, J(abs)).ok, 'auch nur mit festen Ortsangaben richtig (D7)');
            assert.ok(d.orte.some(p => p.startsWith('x:')), 'ungenaue Bausteine dabei');
            stat['zug' + d.zug] = 1;
          }
        }
        assert.ok(keys.size > ({ ordnen: 100, fehlt: 15 }[modeMeta.id] || 80), 'viele verschiedene Aufgaben: ' + keys.size);
        if (modeMeta.id === 'ordnen' || modeMeta.id === 'fehlt') {
          const moegl = Object.keys(A.ABLAEUFE).filter(ab => A.ABLAEUFE[ab].s.length >= (modeMeta.id === 'ordnen' ? 3 : 4)).length;
          assert.ok(Object.keys(abl).length >= Math.min(moegl, 3), 'mehrere Abläufe: ' + Object.keys(abl));
        }
        if (modeMeta.id === 'fehlt' && level.id >= 3) assert.ok(stat.reihenfolge, 'ohne Lücke: falsche Stelle möglich');
        if (modeMeta.id === 'anleitung') assert.ok(stat.zug0 && stat.zug1, 'Rollen wechseln');
        if (modeMeta.id === 'befolgen' && level.id === 4) assert.ok(stat.n > 0 && stat.r > 0, 'Stufe 4: Bezug auf letztes und genanntes Teil');
      });
    }
  }
}

/* ---------- Fehlercodes ---------- */
const aufgabe = (art, level, lp, pred, seed) => {
  const rng = LA.rng.mulberry32(seed || 7);
  for (let i = 0; i < 20000; i++) { const t = A.modes[art].generate(level, lp, rng); if (!pred || pred(t)) return t; }
  throw new Error('keine passende Aufgabe');
};
const code = (t, a) => A.modes[t.data.art].check(t, typeof a === 'string' ? a : J(a)).errorCode;

test('ordnen: REIHENFOLGE; vertauschbare Schritte sind beide richtig (D7)', () => {
  const t = aufgabe('ordnen', 4, 'S', t => A.erweiterungen(t.data.loesung) === 2);
  const L = t.data.loesung;
  let andere = null;
  for (let i = 0; i + 1 < L.length; i++) { const x = L.slice(); [x[i], x[i + 1]] = [x[i + 1], x[i]]; if (folgeOk(x)) andere = x; }
  assert.ok(andere && J(andere) !== J(L));
  assert.ok(A.modes.ordnen.check(t, J(andere)).ok, 'andere richtige Reihenfolge');
  assert.strictEqual(code(t, L.slice().reverse()), 'REIHENFOLGE');
  assert.strictEqual(A.modes.ordnen.check(t, J(L.slice(1))).ok, false, 'unvollständig');
  assert.strictEqual(code(t, L.slice(1)), undefined);
  assert.strictEqual(A.modes.ordnen.check(t, 'Quatsch').ok, false);
});

test('ordnen Hilfe 1: erste Stelle, ab der es nicht mehr stimmt', () => {
  // Kakao: becher, milch, ruehren, trinken (Kette)
  assert.strictEqual(A.ersterFehler(['kakao.becher', 'kakao.milch', 'kakao.trinken', 'kakao.ruehren']), 2);
  assert.strictEqual(A.ersterFehler(['kakao.milch', 'kakao.becher', 'kakao.ruehren', 'kakao.trinken']), 0);
  assert.strictEqual(A.ersterFehler(['kakao.becher', 'kakao.milch', 'kakao.ruehren', 'kakao.trinken']), -1);
  // Anziehen: Socken und Hose vertauschbar
  assert.strictEqual(A.ersterFehler(['anziehen.socken', 'anziehen.unterhose', 'anziehen.hose', 'anziehen.schuhe']), -1);
  assert.strictEqual(A.ersterFehler(['anziehen.socken', 'anziehen.schuhe', 'anziehen.unterhose', 'anziehen.hose']), 1);
  assert.strictEqual(A.erweiterungen(['anziehen.socken', 'anziehen.unterhose', 'anziehen.hose', 'anziehen.schuhe']), 3);
});

test('fehlt: BEFEHL_FEHLT (falsche Karte), REIHENFOLGE (richtige Karte an falscher Stelle)', () => {
  const t = aufgabe('fehlt', 3, 'Fuchs', t => t.data.m > 0 && !A.modes.fehlt.check(t, J({ k: t.data.fehlend, s: 0 })).ok);
  const d = t.data;
  assert.strictEqual(code(t, { k: d.wahl.find(k => k !== d.fehlend), s: d.m }), 'BEFEHL_FEHLT');
  assert.strictEqual(code(t, { k: d.gezeigt[0], s: d.m }), 'BEFEHL_FEHLT', 'Schritt, der schon da ist');
  assert.strictEqual(code(t, { k: d.fehlend, s: 0 }), 'REIHENFOLGE');
  assert.ok(A.modes.fehlt.check(t, J({ k: d.fehlend, s: d.m })).ok);
  assert.strictEqual(A.modes.fehlt.check(t, J({ k: d.fehlend, s: 99 })).ok, false);
  const l = aufgabe('fehlt', 1, 'S');
  assert.ok(A.modes.fehlt.check(l, J({ k: l.data.fehlend, s: l.data.m })).ok, 'mit Lücke');
});

const B = (dim, ...s) => s.map(x => { const [t, p] = x.split('@'); return { t, p }; });
const D33 = { w: 3, h: 3 };
test('ausfuehren: feste, relative und genannte Ortsangaben; Fehler', () => {
  const e = A.ausfuehren(D33, B(D33, 'kreis@a0', 'stern@r:rechts', 'herz@r:unten', 'raute@n:unten:kreis'));
  assert.deepStrictEqual(e.brett, { 0: 'kreis', 1: 'stern', 4: 'herz', 3: 'raute' });
  assert.strictEqual(e.fehler, null);
  assert.strictEqual(A.ausfuehren(D33, B(D33, 'kreis@a0', 'stern@x:daneben')).fehler.grund, 'unklar');
  assert.strictEqual(A.ausfuehren(D33, B(D33, 'stern@r:rechts')).fehler.grund, 'bezug');
  assert.strictEqual(A.ausfuehren(D33, B(D33, 'kreis@a2', 'stern@r:rechts')).fehler.grund, 'rand');
  assert.strictEqual(A.ausfuehren(D33, B(D33, 'kreis@a2', 'stern@a2')).fehler.grund, 'besetzt');
  assert.strictEqual(A.ausfuehren(D33, B(D33, 'kreis@a2', 'stern@n:unten:herz')).fehler.grund, 'bezug');
  assert.strictEqual(A.satz(D33, { t: 'stern', p: 'n:unten:kreis' }), 'Lege den grünen Stern unter den roten Kreis.');
  assert.strictEqual(A.satz({ w: 3, h: 1 }, { t: 'herz', p: 'a2' }), 'Lege das lila Herz ganz rechts.');
  assert.strictEqual(A.satz(D33, { t: 'quadrat', p: 'r:oben' }), 'Lege das blaue Quadrat darüber.');
});

const befolgen = (schritte, extra) => {
  const t = aufgabe('befolgen', 3, 'S');
  const d = t.data;
  d.schritte = schritte; d.brett = A.ausfuehren(D33, schritte).brett; d.teile = schritte.map(s => s.t).concat(extra || []);
  t.solution = J(d.brett);
  return t;
};
test('befolgen: BEFEHL_FEHLT, REIHENFOLGE, COMPUTER_VERSTEHT', () => {
  const t = befolgen(B(D33, 'kreis@a0', 'stern@r:rechts', 'herz@r:unten'), ['raute']);
  assert.ok(A.modes.befolgen.check(t, J({ 0: 'kreis', 1: 'stern', 4: 'herz' })).ok);
  assert.strictEqual(code(t, { 0: 'kreis', 1: 'stern' }), 'BEFEHL_FEHLT', 'letzter Schritt fehlt');
  assert.strictEqual(code(t, { 0: 'kreis', 3: 'herz' }), 'BEFEHL_FEHLT', 'Stern übersprungen: Herz unter den Kreis');
  // Reihenfolge: Herz zuerst „darunter“ (unter den Kreis), dann Stern „rechts daneben“ (neben das Herz)
  assert.strictEqual(code(t, { 0: 'kreis', 3: 'herz', 4: 'stern' }), 'REIHENFOLGE');
  assert.strictEqual(code(t, { 0: 'kreis', 1: 'stern', 4: 'herz', 8: 'raute' }), 'COMPUTER_VERSTEHT', 'Teil, das nicht in der Anleitung steht');
  assert.strictEqual(code(t, { 8: 'kreis', 1: 'stern', 4: 'herz' }), undefined, 'sonst falsch ohne Code');
  assert.deepStrictEqual(A.abweichungBrett(t, { 0: 'kreis', 1: 'stern', 4: 'herz', 8: 'raute' }), { extra: 8 });
  assert.deepStrictEqual(A.abweichungBrett(t, { 0: 'kreis', 3: 'herz', 4: 'stern' }), { index: 1 }, 'Hilfe 1: Stern liegt nicht rechts neben dem Kreis');
  assert.deepStrictEqual(A.abweichungBrett(t, {}), { index: 0 });
});

test('anleitung: jede Anleitung, die das Bild legt, ist richtig (D7); Fehlercodes', () => {
  const t = aufgabe('anleitung', 3, 'S', t => t.data.schritte.length === 3);
  const d = t.data;
  d.schritte = B(D33, 'kreis@a4', 'stern@r:rechts', 'herz@r:oben'); d.brett = A.ausfuehren(D33, d.schritte).brett; d.teile = ['kreis', 'stern', 'herz'];
  const m = A.modes.anleitung;
  assert.ok(m.check(t, J(d.schritte)).ok);
  assert.ok(m.check(t, J(B(D33, 'stern@a5', 'herz@r:oben', 'kreis@a4'))).ok, 'andere Reihenfolge, gleiches Bild');
  assert.ok(m.check(t, J(B(D33, 'kreis@a4', 'stern@a5', 'herz@a2'))).ok, 'nur feste Ortsangaben');
  assert.strictEqual(code(t, B(D33, 'kreis@a4', 'stern@x:daneben', 'herz@r:oben')), 'COMPUTER_VERSTEHT', '„daneben“ ist ungenau');
  assert.strictEqual(code(t, B(D33, 'stern@r:rechts', 'herz@a2', 'kreis@a4')), 'COMPUTER_VERSTEHT', '„rechts daneben“ ohne Teil davor');
  assert.strictEqual(code(t, B(D33, 'kreis@a4', 'stern@r:rechts')), 'BEFEHL_FEHLT');
  assert.strictEqual(code(t, B(D33, 'kreis@a4', 'herz@r:oben', 'stern@r:rechts')), 'REIHENFOLGE', 'darüber auf das falsche Teil bezogen');
  assert.strictEqual(code(t, B(D33, 'kreis@a0', 'stern@a5', 'herz@a2')), undefined);
  assert.strictEqual(m.check(t, '[]').ok, false);
  assert.strictEqual(m.check(t, J([{ t: 'einhorn', p: 'a0' }])).ok, false);
  // Hilfe 1
  assert.deepStrictEqual(A.abweichungAnleitung(t, []), { index: -1, grund: 'leer' });
  assert.deepStrictEqual(A.abweichungAnleitung(t, B(D33, 'kreis@a4', 'stern@x:daneben')), { index: 1, grund: 'unklar' });
  assert.deepStrictEqual(A.abweichungAnleitung(t, B(D33, 'kreis@a4', 'herz@r:oben', 'stern@r:rechts')), { index: 1, grund: 'falsch' });
  assert.deepStrictEqual(A.abweichungAnleitung(t, B(D33, 'kreis@a4', 'stern@r:rechts')), { index: 1, grund: 'fehlt' });
  assert.deepStrictEqual(A.abweichungAnleitung(t, B(D33, 'kreis@a0')), { index: 0, grund: 'falsch' });
});

test('jeder Fehlercode des Manifests wird ausgelöst', () => {
  assert.deepStrictEqual(Object.keys(manifest.errorCodes).sort(), ['BEFEHL_FEHLT', 'COMPUTER_VERSTEHT', 'REIHENFOLGE']);
});

test('Wiederholung (variant) und Beispiel', () => {
  const rng = LA.rng.mulberry32(3);
  for (const id of Object.keys(A.modes)) {
    const m = A.modes[id], e = m.example(2, 'F', rng);
    assert.ok(m.check(e, e.solution).ok);
    const t = m.generate(3, 'Fuchs', rng);
    let anders = 0;
    for (let i = 0; i < 40; i++) if (m.variant(t, rng, 'Fuchs').key !== t.key) anders++;
    assert.ok(anders >= 36, id + ': Wiederholung ist fast immer eine andere Aufgabe (' + anders + ')');
    assert.ok(m.brief(t.solution, t).length > 3, id + ': Kurztext für die Lehrkraft');
  }
});

test('Bilder: jedes Bild eines Ablaufs steht im Manifest und in der Symbol-Bibliothek', () => {
  const lib = require(path.join(root, 'assets', 'symbole', 'manifest.json'));
  const libIds = new Set((lib.symbole || lib.items || lib).map ? (lib.symbole || lib.items || lib).map(x => x.id) : Object.keys(lib.symbole || lib));
  const syms = new Set(Object.values(A.ABLAEUFE).flatMap(a => a.s.map(x => x[1])));
  for (const s of syms) { assert.ok(manifest.symbole.includes(s), 'im App-Manifest: ' + s); assert.ok(libIds.has(s), 'in der Bibliothek: ' + s); }
  for (const s of manifest.symbole) assert.ok(syms.has(s), 'genutzt: ' + s);
  for (const ab in A.ABLAEUFE) { assert.ok(texts['ab.' + ab]); for (const [id] of A.ABLAEUFE[ab].s) assert.ok(texts['ab.' + ab + '.' + id], ab + '.' + id); }
});

test('Texte: keine verbotenen Wörter, Pixel ohne „er“/„sie“', () => {
  const all = JSON.stringify(texts) + JSON.stringify(manifest.modes) + JSON.stringify(manifest.levels) + manifest.title + manifest.subtitle;
  for (const w of ['Code', 'Bug', 'Sprite', 'Loop', 'Script', 'Skript']) assert.ok(!new RegExp('\\b' + w + '\\b', 'i').test(all), 'verbotenes Wort: ' + w);
  assert.ok(!/\b(er|sie|ihn|ihm|seine?[mnrs]?)\b/.test(Object.values(texts).join(' ')), 'Pixel ist geschlechtsneutral');
});

console.log(n + ' Tests bestanden (a1_alltag).');
