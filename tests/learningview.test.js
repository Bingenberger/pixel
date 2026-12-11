/* Tests der LearningView-Anbindung (core/learningview.js): node tests/learningview.test.js
   Prüft Erkennung, Nachrichtenprüfung, Speicherstand (Packen, Größenlimit), Speicherwarteschlange, Ergebnis und Einstellungen. */
'use strict';
const assert = require('assert');
const path = require('path');
const core = f => require(path.join(__dirname, '..', 'core', f));
const M = {
  id: 'b6', file: 'b6_schriftlich_subtrahieren.html', title: 'Schriftlich subtrahieren',
  modes: [{ id: 'abziehen', title: 'Abziehen', levels: [1, 2, 3] }, { id: 'ergaenzen', title: 'Ergänzen', levels: [1, 2, 3, 4] },
    { id: 'knobel', title: 'Knobeln', profiles: ['Fuchs'], unlock: 'fuchsFrei' }, { id: 'leicht', title: 'Leicht', profiles: ['F', 'S'], levels: [1] }],
  levels: [{ id: 1, title: 'a' }, { id: 2, title: 'b' }, { id: 3, title: 'c' }, { id: 4, title: 'd' }],
  settings: { verfahren: '', fuchsFrei: false, grenze: 100 }, requiredSettings: ['verfahren'],
  settingsInfo: { verfahren: { label: 'Verfahren', options: [['abziehen', 'Abziehen'], ['ergaenzen', 'Ergänzen']] } },
  competences: [{ id: 'k1', title: 'K1', modes: ['abziehen'] }]
};
globalThis.LA_DATA = { manifest: M, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'embed.js', 'preset.js', 'scorm.js', 'learningview.js'].forEach(core);
const LA = globalThis.LA, lv = LA.lv;
const TESTS = [];
const test = (name, fn) => TESTS.push([name, fn]);

/* Nachgebautes Fenster: parent sammelt Nachrichten, Antworten kommen über deliver() */
function fakeWin(learningView, inFrame) {
  const sent = [], listeners = [];
  const parent = { postMessage: (msg, origin) => sent.push({ msg, origin }) };
  const win = { learningView, addEventListener: (t, fn) => { if (t === 'message') listeners.push(fn); }, setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: id => clearTimeout(id) };
  win.parent = inFrame === false ? win : parent;
  return { win, sent, parent, deliver: (data, opts) => listeners.forEach(fn => fn(Object.assign({ data, source: parent, origin: lv.ORIGIN }, opts || {}))) };
}

test('Erkennung: nur mit window.learningView in einem eingebetteten Fenster', () => {
  assert.strictEqual(lv.detect(fakeWin(undefined).win), false);
  assert.strictEqual(lv.detect(fakeWin({ mode: 'student' }, false).win), false);
  assert.strictEqual(lv.detect(fakeWin({ mode: 'class', appTemplate: '{"version":1}' }).win), true);
  assert.strictEqual(lv.mode, 'class');
  assert.strictEqual(lv.template, '{"version":1}');
  lv.detect(fakeWin({ mode: 'unbekannt' }).win);
  assert.strictEqual(lv.mode, 'student', 'unbekannter Modus → student');
  lv.detect(fakeWin({}).win);
  assert.strictEqual(lv.mode, 'student');
});

test('Senden nur an die feste Origin, Antworten nur von parent und learningview.org', () => {
  const f = fakeWin({ mode: 'student' });
  lv.detect(f.win);
  lv.send({ type: 'getAnswerData' });
  assert.deepStrictEqual(f.sent[0], { msg: { type: 'getAnswerData' }, origin: 'https://learningview.org' });
  const got = [];
  lv.on('x', d => got.push(d));
  f.deliver({ type: 'x', n: 1 }, { origin: 'https://boese.example' });
  f.deliver({ type: 'x', n: 2 }, { source: {} });
  f.deliver({ type: 'x', n: 3 });
  assert.deepStrictEqual(got.map(d => d.n), [3]);
  lv.off('x');
});

test('Vorlage: Vorgabe aus appTemplate, kaputtes JSON → keine Vorgabe', () => {
  lv.detect(fakeWin({ mode: 'student', appTemplate: JSON.stringify({ version: 1, preset: { v: 1, app: 'b6', modi: ['ergaenzen'] } }) }).win);
  assert.deepStrictEqual(lv.templatePreset(), { v: 1, app: 'b6', modi: ['ergaenzen'] });
  lv.detect(fakeWin({ mode: 'student', appTemplate: '{kaputt' }).win);
  assert.strictEqual(lv.templatePreset(), null);
  lv.detect(fakeWin({ mode: 'student', appTemplate: '' }).win);
  assert.strictEqual(lv.templatePreset(), null);
});

test('preset.load: Datei-Vorgabe vor LearningView-Vorlage, Vorlage vor nichts', () => {
  const tpl = { v: 1, app: 'b6', modi: ['abziehen'] };
  assert.deepStrictEqual(LA.preset.load(M, '', tpl).modi, ['abziehen']);
  assert.strictEqual(LA.preset.load(M, '', null), null);
  globalThis.LA_PRESET = { v: 1, app: 'b6', modi: ['ergaenzen'] };
  assert.deepStrictEqual(LA.preset.load(M, '', tpl).modi, ['ergaenzen']);
  delete globalThis.LA_PRESET;
  LA.preset.active = null;
});

test('Speicherstand: packen und wieder auspacken', () => {
  const pd = Object.assign(LA.profiles.freshData(), { cur: { abziehen: 2 }, stars: 5, rounds: 3, log: [{ app: 'b6', mode: 'abziehen', level: 2, task: 't', answer: [1], ok: true, tries: 1 }] });
  const s = lv.pack({ lp: 'F', pdata: pd }, 'b6');
  const back = lv.unpack(s, 'b6');
  assert.strictEqual(back.lp, 'F');
  assert.deepStrictEqual(back.pdata.cur, { abziehen: 2 });
  assert.strictEqual(back.pdata.stars, 5);
  assert.strictEqual(back.pdata.log.length, 1);
  assert.strictEqual(lv.unpack(s, 'a1'), null, 'Stand einer anderen App wird nicht übernommen');
  assert.strictEqual(lv.unpack('', 'b6'), null);
  assert.strictEqual(lv.unpack('{kaputt', 'b6'), null);
  assert.strictEqual(lv.unpack('{"version":99,"app":"b6"}', 'b6'), null, 'unbekannte Version');
});

test('Speicherstand: über 1 MiB wird das Protokoll gekürzt, Zähler bleiben', () => {
  const pd = LA.profiles.freshData();
  pd.rounds = 7;
  for (let i = 0; i < 2000; i++) pd.log.push({ app: 'b6', mode: 'abziehen', level: 1, task: 'x'.repeat(700) + i, answer: ['y'.repeat(20)], ok: true, tries: 1, ms: 4000 });
  const s = lv.pack({ lp: 'S', pdata: pd }, 'b6');
  assert.ok(lv.bytes(s) <= lv.MAX_BYTES, 'höchstens 1 MiB: ' + lv.bytes(s));
  const back = lv.unpack(s, 'b6');
  assert.ok(back.pdata.log.length < 2000 && back.pdata.log.length > 0, 'Protokoll gekürzt: ' + back.pdata.log.length);
  assert.strictEqual(back.pdata.rounds, 7);
  assert.strictEqual(pd.log.length, 2000, 'der Stand im Arbeitsspeicher bleibt unverändert');
});

test('Speichern: nacheinander, erst nach "SAVED" der nächste Stand, Zwischenstände fallen weg', async () => {
  const f = fakeWin({ mode: 'student' });
  lv.detect(f.win);
  lv.GAP_MS = 0;
  const saves = () => f.sent.filter(x => x.msg.type === 'saveAnswerData').map(x => x.msg.data);
  lv.saveNow('A');
  lv.saveNow('B');
  lv.saveNow('C');
  assert.deepStrictEqual(saves(), ['A'], 'nur ein Speicherauftrag gleichzeitig');
  assert.strictEqual(lv.status, 'saving');
  f.deliver('SAVED');
  await new Promise(r => setTimeout(r, 10));
  assert.deepStrictEqual(saves(), ['A', 'C'], 'danach nur der neueste Stand');
  f.deliver('SAVED');
  await new Promise(r => setTimeout(r, 10));
  assert.strictEqual(lv.status, 'saved');
  lv.saveNow('D');
  f.deliver({ type: 'saveAnswerDataError', error: 'SAVE_FAILED' });
  assert.strictEqual(lv.status, 'error');
  assert.strictEqual(lv.lastError, 'SAVE_FAILED');
});

test('Laden: Antwort sendAnswerData, sonst nach Zeitlimit Fehler', async () => {
  const f = fakeWin({ mode: 'student' });
  lv.detect(f.win);
  let res = null;
  lv.load((data, err) => { res = { data, err }; }, 50);
  assert.ok(f.sent.some(x => x.msg.type === 'getAnswerData'));
  f.deliver({ type: 'sendAnswerData', data: '{"a":1}' });
  assert.deepStrictEqual(res, { data: '{"a":1}', err: null });
  res = null;
  lv.load((data, err) => { res = { data, err }; }, 30);
  await new Promise(r => setTimeout(r, 60));
  assert.deepStrictEqual(res, { data: null, err: 'timeout' });
});

test('Ergebnis: Anteil 0…1 als result.score.scaled, auch 0', () => {
  const f = fakeWin({ mode: 'student' });
  lv.detect(f.win);
  lv.score(0.875);
  lv.score(0);
  const sc = f.sent.filter(x => x.msg.result).map(x => x.msg.result.score.scaled);
  assert.deepStrictEqual(sc, [0.875, 0]);
  lv.detect(fakeWin({ mode: 'preview' }).win);
  const g = fakeWin({ mode: 'preview' }); lv.detect(g.win); lv.score(1);
  assert.strictEqual(g.sent.length, 0, 'in der Vorschau kein Ergebnis');
});

test('Einstellungen: gemeinsame Stufen und Lernwege wie im Kursbaukasten', () => {
  assert.deepStrictEqual(lv.commonLevels(M, ['abziehen', 'ergaenzen']).map(l => l.id), [1, 2, 3]);
  assert.deepStrictEqual(lv.commonLevels(M, []), []);
  assert.deepStrictEqual(lv.commonProfiles(M, ['abziehen']), ['F', 'S', 'Fuchs']);
  assert.deepStrictEqual(lv.commonProfiles(M, ['abziehen', 'leicht']), ['F', 'S']);
  assert.deepStrictEqual(lv.commonProfiles(M, ['knobel', 'leicht']), []);
  assert.deepStrictEqual(lv.commonProfiles(M, ['knobel', 'leicht'], { fuchsFrei: true }), ['F', 'S']);
  const p = lv.problems(M, { v: 1, app: 'b6', modi: [] });
  assert.ok(p.some(x => /Übung/.test(x)) && p.some(x => /Verfahren/.test(x)));
  assert.deepStrictEqual(lv.problems(M, { v: 1, app: 'b6', modi: ['abziehen'], app_settings: { verfahren: 'abziehen' } }), []);
});

test('Einstellungen: ohne Übungsauswahl sind in LearningView alle Übungen offen', () => {
  assert.ok(!lv.problems(M, { v: 1, app: 'b6', app_settings: { verfahren: 'abziehen' } }, true).some(x => /Übung/.test(x)));
  assert.ok(lv.problems(M, { v: 1, app: 'b6' }, true).some(x => /Verfahren/.test(x)));
});

test('Einstellungen speichern: nacheinander, Antwort APP_TEMPLATE_SAVED oder Fehler', async () => {
  const f = fakeWin({ mode: 'settings' });
  lv.detect(f.win);
  const st = [];
  lv.onTemplateStatus = (s, e) => st.push(s + (e ? ':' + e : ''));
  lv.saveTemplate('T1'); lv.saveTemplate('T2'); lv.saveTemplate('T3');
  const sent = () => f.sent.filter(x => x.msg.type === 'saveAppTemplate').map(x => x.msg.data);
  assert.deepStrictEqual(sent(), ['T1']);
  f.deliver('APP_TEMPLATE_SAVED');
  await new Promise(r => setTimeout(r, 5));
  assert.deepStrictEqual(sent(), ['T1', 'T3']);
  f.deliver({ type: 'saveAppTemplateError', error: 'APP_TEMPLATE_TOO_LARGE' });
  assert.deepStrictEqual(st.slice(-1), ['error:APP_TEMPLATE_TOO_LARGE']);
  lv.onTemplateStatus = null;
});

test('Einstellungen: Vorlage enthält nur die geprüfte Vorgabe, keine Personendaten', () => {
  const s = lv.templateFor(M, { v: 1, app: 'b6', modi: ['abziehen'], stufe: 2, profil: 'F', name: 'Ada', x: 1 });
  const o = JSON.parse(s);
  assert.strictEqual(o.version, 1);
  assert.deepStrictEqual(Object.keys(o).sort(), ['preset', 'version']);
  assert.deepStrictEqual(o.preset, { v: 1, app: 'b6', modi: ['abziehen'], stufe: 2, profil: 'F' });
});

(async () => {
  let n = 0;
  for (const [name, fn] of TESTS) {
    try { await fn(); n++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n    ' + (e && e.message)); process.exitCode = 1; }
  }
  console.log(n + ' von ' + TESTS.length + ' LearningView-Tests bestanden.');
})();
