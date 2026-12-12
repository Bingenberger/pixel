/* Tests der Kern-Erweiterungen K1, K2, K4 ohne Browser (Auftrag 10).   node tests/store.test.js
   K1 Projektspeicher (core/store.js): get/set/size, Kopien, Grenze, Warnung, nur lesen, LearningView-Stand kürzt das Protokoll, nie Projekte,
   Datei-Export und -Import mit Projekten. K2 Fertig-Meldung: LearningView-Ergebnis, SCORM completed und Punkte, Meldung ans Elternfenster.
   K4: cmi.suspend_data bleibt unter 4000 Zeichen und enthält keine Projekte. Den Ablauf in der App prüft tests/e2e_k0_demo.js. */
'use strict';
const assert = require('assert');
const path = require('path');
const core = f => require(path.join(__dirname, '..', 'core', f));
globalThis.LA_DATA = { manifest: { id: 'k0', modes: [{ id: 'weg', free: true }], competences: [] }, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: { scorm: true } };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'embed.js', 'preset.js', 'scorm.js', 'hefte.js', 'learningview.js', 'store.js'].forEach(core);
const LA = globalThis.LA;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

const memBackend = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, m }; };
LA.storage.init('k0', memBackend());
LA.profiles.load();

test('K1: get/set/size/keys, Werte sind Kopien, set speichert', () => {
  const pd = LA.profiles.freshData();
  let saved = 0;
  const st = LA.store.make(pd, { save: () => saved++ });
  assert.deepStrictEqual(pd.app, {});
  assert.strictEqual(st.get('weg'), undefined);
  assert.strictEqual(st.size(), 2);                                     // „{}“
  const w = { name: 'Mein Weg', prog: ['o', 'r'] };
  const r = st.set('weg', w);
  assert.strictEqual(r.ok, true); assert.strictEqual(saved, 1);
  w.prog.push('u');
  assert.deepStrictEqual(st.get('weg').prog, ['o', 'r'], 'set kopiert');
  st.get('weg').prog.push('l');
  assert.deepStrictEqual(pd.app.weg.prog, ['o', 'r'], 'get kopiert');
  assert.deepStrictEqual(st.keys(), ['weg']);
  assert.strictEqual(st.size(), LA.store.bytes(JSON.stringify(pd.app)));
  assert.strictEqual(st.set('weg', undefined).ok, true);
  assert.deepStrictEqual(st.keys(), []);
});

test('K1: Schlüssel und Werte geprüft (nur JSON, keine leeren Schlüssel)', () => {
  const st = LA.store.make(LA.profiles.freshData(), {});
  assert.strictEqual(st.set('', 1).ok, false);
  assert.strictEqual(st.set('f', () => 1).ok, false);
  assert.strictEqual(st.set('n', NaN).ok, false);
  const zyklus = {}; zyklus.a = zyklus;
  assert.strictEqual(st.set('z', zyklus).ok, false);
  assert.strictEqual(st.set('ok', { a: [1, 'x', null, true] }).ok, true);
});

test('K1: Warnung ab 800 KB, voll ab der Grenze (Stand bleibt unverändert)', () => {
  const pd = LA.profiles.freshData(), st = LA.store.make(pd, {});
  const big = 'x'.repeat(LA.store.WARN_BYTES);
  const r1 = st.set('a', 'klein');
  assert.ok(r1.ok && !r1.warn);
  const r2 = st.set('b', big);
  assert.ok(r2.ok && r2.warn, 'Warnung ab 800 KB');
  const r3 = st.set('c', 'y'.repeat(LA.store.MAX_BYTES - LA.store.WARN_BYTES));
  assert.strictEqual(r3.ok, false); assert.strictEqual(r3.grund, 'voll');
  assert.deepStrictEqual(st.keys(), ['a', 'b']);
  assert.ok(LA.store.MAX_BYTES < LA.lv.MAX_BYTES, 'Platz für den übrigen Stand');
});

test('K1: nur lesen (Ansehen-Modus)', () => {
  const pd = LA.profiles.freshData();
  pd.app.weg = { prog: ['o'] };
  const st = LA.store.make(pd, { readonly: true });
  assert.deepStrictEqual(st.get('weg'), { prog: ['o'] });
  assert.strictEqual(st.set('weg', 1).ok, false);
  assert.strictEqual(st.set('weg', 1).grund, 'nurLesen');
  assert.deepStrictEqual(pd.app.weg, { prog: ['o'] });
});

test('K1: LearningView-Stand kürzt zuerst das Protokoll, nie die Projekte', () => {
  const pd = LA.profiles.freshData();
  pd.app.projekt = { daten: 'p'.repeat(700000) };
  for (let i = 0; i < 4000; i++) pd.log.push({ t: i, app: 'k0', mode: 'befehl', level: 1, task: 'k' + i, q: 'Frage ' + 'q'.repeat(60), answer: ['a'], ok: true, tries: 1, hint: 0, ms: 1000, err: [], c: 'befehl' });
  const s = LA.lv.pack({ lp: 'S', pdata: pd }, 'k0');
  assert.ok(LA.lv.bytes(s) <= LA.lv.TARGET_BYTES);
  const back = LA.lv.unpack(s, 'k0');
  assert.strictEqual(back.pdata.app.projekt.daten.length, 700000);
  assert.ok(back.pdata.log.length < 4000);
  assert.strictEqual(pd.log.length, 4000, 'Stand im Arbeitsspeicher bleibt vollständig');
  const alt = LA.lv.unpack(JSON.stringify({ version: 1, app: 'k0', lp: 'S', pdata: { cur: {}, log: [] } }), 'k0');
  assert.deepStrictEqual(alt.pdata.app, {}, 'älterer Stand ohne app');
});

test('K1: Datei-Export und -Import enthalten die Projekte', () => {
  const p = LA.profiles.add({ name: 'Mia', animal: 'katze', lp: 'S' });
  const pd = LA.profiles.loadData(p.id);
  LA.store.make(pd, { save: () => LA.profiles.saveData(p.id, pd) }).set('weg', { prog: ['o', 'o', 'r'] });
  const exp = JSON.parse(JSON.stringify(LA.profiles.exportAll(true)));
  assert.deepStrictEqual(exp.data[p.id].app.weg, { prog: ['o', 'o', 'r'] });
  LA.profiles.resetData(p.id);
  assert.deepStrictEqual(LA.profiles.loadData(p.id).app, {});
  LA.profiles.importAll(exp);
  assert.deepStrictEqual(LA.profiles.loadData(p.id).app.weg, { prog: ['o', 'o', 'r'] });
});

/* SCORM-Attrappe */
function fakeApi() {
  const v = { 'cmi.core.lesson_status': 'not attempted', 'cmi.interactions._count': '0', 'cmi.core.student_name': 'Muster, Mia', 'cmi.core.student_id': '42' };
  return { v, commits: 0, LMSInitialize: () => 'true', LMSGetValue: k => v[k] || '', LMSSetValue: (k, x) => { v[k] = String(x); return 'true'; }, LMSCommit() { this.commits++; return 'true'; }, LMSFinish: () => 'true' };
}

test('K2: Fertig-Meldung – SCORM completed mit Punkten, LearningView-Ergebnis, Elternfenster', () => {
  const api = fakeApi();
  globalThis.API = api;
  globalThis.addEventListener = () => {};
  assert.ok(LA.scorm.init());
  const pd = LA.profiles.freshData();
  pd.app.weg = { prog: ['o'] };
  const sent = [];
  LA.lv.active = true; LA.lv.mode = 'student'; LA.lv.win = { parent: { postMessage: (m, o) => sent.push([m, o]) } };
  const r = LA.store.done({ pdata: pd, modeId: 'weg', lp: 'S', manifest: LA.data.manifest, anteil: 0.75, now: 5000 });
  assert.deepStrictEqual(pd.fertig.weg, { anteil: 0.75, t: 5 });
  assert.strictEqual(api.v['cmi.core.lesson_status'], 'completed');
  assert.strictEqual(api.v['cmi.core.score.raw'], '75');
  assert.strictEqual(api.v['cmi.core.score.max'], '100');
  assert.deepStrictEqual(sent, [[{ result: { score: { scaled: 0.75 } } }, LA.lv.ORIGIN]]);
  assert.deepStrictEqual(LA.embed.lastMessage, { type: 'ggs-lernapp-done', version: 1, app: 'k0', mode: 'weg', anteil: 0.75 });
  assert.strictEqual(r.anteil, 0.75);
  // Anteil wird begrenzt, fehlt er, gilt 1
  LA.store.done({ pdata: pd, modeId: 'weg', lp: 'S', manifest: LA.data.manifest, anteil: 7, now: 6000 });
  assert.strictEqual(pd.fertig.weg.anteil, 1);
  LA.store.done({ pdata: pd, modeId: 'weg', lp: 'S', manifest: LA.data.manifest, now: 6000 });
  assert.strictEqual(pd.fertig.weg.anteil, 1);
  LA.lv.active = false; LA.lv.mode = '';
});

test('K4: cmi.suspend_data unter 4000 Zeichen, ohne Projekte', () => {
  const pd = LA.profiles.freshData();
  pd.app.projekt = { daten: 'p'.repeat(50000) };
  pd.fertig = { weg: { anteil: 1, t: 1 } };
  const s = LA.scorm.pack(pd, 'S', LA.data.manifest);
  assert.ok(s.length <= 4000);
  assert.ok(!s.includes('ppp'), 'Projekte nicht im LMS-Stand');
  assert.strictEqual(LA.scorm.MAX_SUSPEND, 4000);
});

test('Echt-Test: Probe in cmi.suspend_data mit genau n Zeichen', () => {
  const api = fakeApi(); globalThis.API = api; LA.scorm.active = false;
  assert.ok(LA.scorm.init());
  for (const n of [3000, 20000]) {
    const r = LA.scorm.probe(n);
    assert.ok(r.ok); assert.strictEqual(r.back, n); assert.strictEqual(api.v['cmi.suspend_data'].length, n);
    assert.strictEqual(LA.scorm.storedLength(), n);
  }
  const pd = LA.profiles.freshData(); pd.rounds = 0;
  assert.strictEqual(LA.scorm.restore(pd), false, 'Probe wird nicht als Lernstand übernommen');
  api.LMSSetValue = () => 'false'; api.LMSGetLastError = () => '405'; api.LMSGetErrorString = () => 'Incorrect Data Type';
  const r = LA.scorm.probe(20000);
  assert.strictEqual(r.ok, false); assert.strictEqual(r.error, '405 Incorrect Data Type');
});

console.log(`${n} Tests bestanden (Projektspeicher, Fertig-Meldung).`);
