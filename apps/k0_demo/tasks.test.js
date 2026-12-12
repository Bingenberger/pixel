/* Generator- und Prüffunktions-Tests der Demo-App k0_demo: node apps/k0_demo/tasks.test.js
   Je Modus × Stufe × Lernweg 10 000 Aufgaben: Spielfeld, Lösbarkeit (unabhängige Nachrechnung des Weges),
   genau eine passende Auswahl, Ablenker verfehlen das Ziel, Fehlercodes, Texte ohne offene Platzhalter, Verteilung. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

/* Unabhängige Nachrechnung: Raster 5 × 5, Spalten und Reihen ab 1 von links unten (CODING_LERNAPPS.md 5.5). */
const STEP = { o: [0, 1], u: [0, -1], l: [-1, 0], r: [1, 0] };
function walk(start, prog) {
  let [x, y] = start;
  for (const c of prog) { x += STEP[c][0]; y += STEP[c][1]; }
  return [x, y];
}
const inside = ([x, y]) => x >= 1 && x <= 5 && y >= 1 && y <= 5;
const progOf = v => (v ? v.split(',') : []);
const CHOICES = { F: [2, 2, 2], S: [4, 3, 3], Fuchs: [4, 4, 4] };       // Auswahl je Lernweg und Stufe 1, 2, 3

for (const modeMeta of manifest.modes.filter(m => !m.free)) {            // freie Modi haben keinen Generator
  const mode = LA.app.modes[modeMeta.id];
  for (const level of manifest.levels) {
    for (const lp of modeMeta.profiles) {
      test(`Generator ${modeMeta.id} · Stufe ${level.id} (${level.title}) · Lernweg ${lp}: ${N} Aufgaben`, () => {
        const rng = LA.rng.mulberry32(1000 * level.id + lp.length);
        const targets = {}, firsts = {};
        for (let i = 0; i < N; i++) {
          const t = mode.generate(level.id, lp, rng);
          const { start, ziel } = t.data;
          assert.ok(inside(start) && inside(ziel), 'Start und Ziel liegen auf dem Spielfeld');
          const dist = Math.abs(ziel[0] - start[0]) + Math.abs(ziel[1] - start[1]);
          assert.strictEqual(dist, level.id, 'Abstand zum Stern = Zahl der Befehle der Stufe');
          assert.strictEqual(progOf(t.solution).length, level.id, 'Lösung hat so viele Befehle wie die Stufe');
          assert.deepStrictEqual(walk(start, progOf(t.solution)), ziel, 'Lösung führt zum Stern');
          assert.ok(mode.check(t, t.solution).ok, 'check nimmt die Lösung an');
          // Auswahl: richtige Anzahl, keine doppelten, genau eine passt, Ablenker verfehlen den Stern
          const vals = t.choices.map(c => c.value);
          assert.strictEqual(vals.length, CHOICES[lp][level.id - 1], 'Anzahl der Auswahlkarten');
          assert.strictEqual(new Set(vals).size, vals.length, 'keine doppelten Karten');
          assert.ok(vals.includes(t.solution), 'die Lösung steht zur Wahl');
          const hits = vals.filter(v => String(walk(start, progOf(v))) === String(ziel));
          assert.strictEqual(hits.length, 1, 'genau eine Karte führt zum Stern');
          for (const c of t.choices) {
            assert.ok(progOf(c.value).every(x => x in STEP), 'nur bekannte Befehle');
            if (c.value === t.solution) continue;
            const res = mode.check(t, c.value);
            assert.ok(!res.ok, 'Ablenker wird nicht angenommen');
            if (c.code) assert.strictEqual(res.errorCode, c.code, 'Fehlercode des Ablenkers');
            if (res.errorCode) assert.ok(res.errorCode in manifest.errorCodes, 'Fehlercode steht im Manifest');
          }
          // didaktische Vorgaben: in Stufe 1 sind die Befehle einzelne Pfeile, ab Stufe 2 Programme gleicher Länge ± 1
          if (level.id === 1) assert.ok(vals.every(v => progOf(v).length === 1), 'Stufe 1: nur einzelne Befehle');
          else assert.ok(vals.every(v => Math.abs(progOf(v).length - level.id) <= 1), 'Programme höchstens einen Befehl länger oder kürzer');
          // Texte: vorhanden, keine offenen Platzhalter
          const texts = [t.prompt, t.say, mode.praise(t), mode.label(t), mode.brief(t.solution, t)].concat(t.hints.map(h => h.text));
          for (const x of texts) assert.ok(x && !/[{}]|undefined|NaN/.test(x), 'Text fehlerhaft: ' + x);
          assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
          assert.ok(t.hints.every(h => h.action && h.action.show));
          assert.strictEqual(t.meta.competence, 'befehl');
          targets[t.solution] = (targets[t.solution] || 0) + 1;
          firsts[t.solution[0]] = (firsts[t.solution[0]] || 0) + 1;
        }
        // Verteilung: keine Lösung über 40 %, jede Richtung kommt als erster Befehl vor
        const max = Math.max(...Object.values(targets)) / N;
        assert.ok(max < 0.4, 'eine Lösung kommt zu oft vor: ' + max);
        assert.deepStrictEqual(Object.keys(firsts).sort(), ['l', 'o', 'r', 'u'], 'alle vier Richtungen als erster Befehl');
        assert.ok(Math.min(...Object.values(firsts)) / N > 0.1, 'Richtungen etwa gleich verteilt');
      });
    }
  }
}

test('Prüfung über das Ergebnis: jedes Programm, das zum Stern führt, ist richtig (D7)', () => {
  const t = LA.app.modes.befehl.generate(2, 'S', LA.rng.mulberry32(5));
  const t2 = Object.assign({}, t, { data: { start: [2, 2], ziel: [3, 3] }, solution: 'o,r' });
  assert.ok(LA.app.modes.befehl.check(t2, 'o,r').ok);
  assert.ok(LA.app.modes.befehl.check(t2, 'r,o').ok, 'andere Reihenfolge führt auch zum Ziel');
  assert.ok(!LA.app.modes.befehl.check(t2, 'o').ok);
});

test('Fehlercodes: links und rechts vertauscht, ein Schritt zu viel oder zu wenig', () => {
  const m = LA.app.modes.befehl;
  const t = { level: 2, data: { start: [2, 2], ziel: [4, 2] }, solution: 'r,r', choices: [] };
  assert.strictEqual(m.check(t, 'l,l').errorCode, 'LINKS_RECHTS');
  assert.strictEqual(m.check(t, 'r').errorCode, 'ZAEHLEN±1');
  assert.strictEqual(m.check(t, 'r,r,r').errorCode, 'ZAEHLEN±1');
  assert.strictEqual(m.check(t, 'o,o').errorCode, undefined, 'ohne passende Fehlvorstellung kein Code');
  const t1 = { level: 1, data: { start: [3, 3], ziel: [2, 3] }, solution: 'l', choices: [] };
  assert.strictEqual(m.check(t1, 'r').errorCode, 'LINKS_RECHTS');
  assert.strictEqual(m.check(t1, 'u').errorCode, undefined);
  assert.strictEqual(m.check(t1, '').errorCode, undefined, 'leere Antwort');
  assert.ok(!m.check(t1, 'x,y').ok, 'unbekannte Befehle werden abgelehnt');
});

test('gelöstes Beispiel und Wiederholung in veränderter Form', () => {
  const m = LA.app.modes.befehl, rng = LA.rng.mulberry32(9);
  const e = m.example(2, 'F', rng);
  assert.ok(e.choices.length >= 2 && m.check(e, e.solution).ok);
  const t = m.generate(3, 'S', rng); t.level = 3;
  let differs = 0;
  for (let i = 0; i < 50; i++) { const v = m.variant(t, rng, 'S'); assert.strictEqual(progOf(v.solution).length, 3); if (v.key !== t.key) differs++; }
  assert.ok(differs >= 45, 'Wiederholung ist fast immer eine andere Aufgabe');
});

test('Texte: Wortspeicher – keine Wörter aus der Verbotsliste (CODING_LERNAPPS.md 4.4)', () => {
  const all = JSON.stringify(require('./texts.json')) + JSON.stringify(manifest.modes) + JSON.stringify(manifest.levels) + manifest.title + manifest.subtitle;
  for (const w of ['Code', 'Bug', 'Sprite', 'Loop', 'Script']) assert.ok(!new RegExp('\\b' + w + '\\b', 'i').test(all), 'verbotenes Wort: ' + w);
  assert.ok(!/\b(er|sie)\b/.test(require('./texts.json')['h2'] + require('./texts.json')['ok.1']), 'Pixel ist geschlechtsneutral');
});

test('Freier Modus „Mein Weg“: Weg bleibt im Spielfeld, höchstens 12 Befehle, kaputte Stände werden bereinigt', () => {
  const { wegOk, wegLesen } = LA.app;
  assert.ok(wegOk([]) && wegOk(['o', 'o', 'o', 'o', 'r', 'r', 'r', 'r']));
  assert.ok(!wegOk(['l']) && !wegOk(['u']) && !wegOk(['o', 'o', 'o', 'o', 'o']));
  assert.ok(wegOk(Array(6).fill(['o', 'u']).flat()) && !wegOk(Array(13).fill('r').map((c, i) => (i % 2 ? 'l' : 'r'))));
  assert.deepStrictEqual(wegLesen({ weg: { prog: ['o', 'x', 'r'] } }), ['o', 'r']);
  assert.deepStrictEqual(wegLesen({}), []);
  assert.deepStrictEqual(wegLesen({ weg: 'kaputt' }), []);
  assert.ok(typeof LA.app.modes.weg.free === 'function' && typeof LA.app.modes.weg.review === 'function');
  assert.ok(manifest.modes.find(m => m.id === 'weg').free, 'im Manifest als freier Modus');
});

console.log(n + ' Tests bestanden (k0_demo).');
