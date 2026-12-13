/* Tests der Vorgabe aus dem Kursbaukasten (core/preset.js): node tests/preset.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const core = f => require(path.join(__dirname, '..', 'core', f));
const M = {
  id: 'b6', file: 'b6_schriftlich_subtrahieren.html', title: 'Schriftlich subtrahieren',
  modes: [{ id: 'abziehen', title: 'Abziehen', levels: [1, 2, 3] }, { id: 'ergaenzen', title: 'Ergänzen', levels: [1, 2, 3, 4] },
    { id: 'knobel', title: 'Knobeln', profiles: ['Fuchs'], unlock: 'fuchsFrei' }],
  levels: [{ id: 1, title: 'a' }, { id: 2, title: 'b' }, { id: 3, title: 'c' }, { id: 4, title: 'd' }],
  settings: { verfahren: '', fuchsFrei: false, grenze: 100 }, requiredSettings: ['verfahren'], competences: []
};
globalThis.LA_DATA = { manifest: M, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'embed.js', 'preset.js', 'scorm.js'].forEach(core);
const LA = globalThis.LA;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const b64 = o => Buffer.from(JSON.stringify(o), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

test('parse: fremde App → null, ohne Vorgabe → null', () => {
  assert.strictEqual(LA.preset.parse({ v: 1, app: 'a1' }, M), null);
  assert.strictEqual(LA.preset.parse(null, M), null);
  assert.strictEqual(LA.preset.parse('kaputt!!', M), null);
});

test('parse: Unbekanntes wird verworfen', () => {
  const p = LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen', 'weg'], stufe: 9, runde: 99, profil: 'X', abschluss: 0, titel: 'T' }, M);
  assert.deepStrictEqual(p.modi, ['ergaenzen']);
  assert.ok(!('stufe' in p) && !('runde' in p) && !('profil' in p) && !('abschluss' in p));
  assert.strictEqual(p.titel, 'T');
  const q = LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen'], stufe: 4, runde: 12, profil: 'F', abschluss: 3, stufeFest: true, nichtleser: true }, M);
  assert.deepStrictEqual([q.stufe, q.runde, q.profil, q.abschluss, q.stufeFest, q.nichtleser], [4, 12, 'F', 3, true, true]);
});

test('parse: Stufe muss in einer gewählten Übung vorkommen', () => {
  assert.ok(!('stufe' in LA.preset.parse({ v: 1, app: 'b6', modi: ['abziehen'], stufe: 4 }, M)));
});

test('parse: App-Einstellungen nur bekannte Schlüssel mit passendem Typ', () => {
  const p = LA.preset.parse({ v: 1, app: 'b6', app_settings: { verfahren: 'ergaenzen', fuchsFrei: 'ja', grenze: '50', fremd: 1 } }, M);
  assert.deepStrictEqual(p.app_settings, { verfahren: 'ergaenzen', grenze: 50 });
});

test('parse: leere oder unbekannte Auswahl → alle Übungen', () => {
  assert.ok(!('modi' in LA.preset.parse({ v: 1, app: 'b6', modi: [] }, M)));
  assert.ok(!('modi' in LA.preset.parse({ v: 1, app: 'b6', modi: ['weg'] }, M)));
});

test('parse: base64url-Text mit Umlauten', () => {
  const p = LA.preset.parse(b64({ v: 1, app: 'b6', titel: 'Ergänzen – Größe ß' }), M);
  assert.strictEqual(p.titel, 'Ergänzen – Größe ß');
});

test('load: LA_PRESET vor ?vorgabe=', () => {
  globalThis.LA_PRESET = { v: 1, app: 'b6', titel: 'Datei' };
  assert.strictEqual(LA.preset.load(M, '?vorgabe=' + b64({ v: 1, app: 'b6', titel: 'Link' })).titel, 'Datei');
  delete globalThis.LA_PRESET;
  assert.strictEqual(LA.preset.load(M, '?vorgabe=' + b64({ v: 1, app: 'b6', titel: 'Link' })).titel, 'Link');
  assert.strictEqual(LA.preset.load(M, '?modus=x'), null);
  assert.strictEqual(LA.preset.active, null);
});

test('applyParams: eine Übung → modus + lock, zwei → kein modus', () => {
  const one = LA.preset.applyParams(LA.embed.parse(''), LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen'], stufe: 3, profil: 'S', runde: 10, nichtleser: true, stufeFest: true }, M));
  assert.deepStrictEqual([one.modus, one.lock, one.stufe, one.profil, one.runde, one.nichtleser, one.stufeFest], ['ergaenzen', true, 3, 'S', 10, true, true]);
  const two = LA.preset.applyParams(LA.embed.parse(''), LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen', 'abziehen'] }, M));
  assert.strictEqual(two.modus, null); assert.strictEqual(two.lock, false);
});

test('applySettings: Übungen aus, App-Einstellungen, Rundenlänge', () => {
  const s = LA.profiles.defaults();
  LA.preset.applySettings(s, LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen'], runde: 7, app_settings: { verfahren: 'ergaenzen' } }, M), M);
  assert.deepStrictEqual(s.modesOff.sort(), ['abziehen', 'knobel']);
  assert.strictEqual(s.app.verfahren, 'ergaenzen');
  assert.deepStrictEqual([s.roundF, s.roundS, s.roundFuchs], [7, 7, 7]);
});

test('key: stabil und unterscheidend', () => {
  const a = LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen'] }, M), b = LA.preset.parse({ v: 1, app: 'b6', modi: ['abziehen'] }, M);
  assert.strictEqual(LA.preset.key(a), LA.preset.key(LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen'] }, M)));
  assert.notStrictEqual(LA.preset.key(a), LA.preset.key(b));
  assert.ok(/^[0-9a-f]{8}$/.test(LA.preset.key(a)));
});

test('fixed: Lehrkraftbereich sperrt nur Festgelegtes', () => {
  LA.preset.active = LA.preset.parse({ v: 1, app: 'b6', modi: ['ergaenzen'], app_settings: { verfahren: 'ergaenzen' } }, M);
  assert.ok(LA.preset.fixed('app', 'verfahren')); assert.ok(!LA.preset.fixed('app', 'grenze'));
  assert.ok(LA.preset.fixed('modes')); assert.ok(!LA.preset.fixed('round'));
  LA.preset.active = null;
  assert.ok(!LA.preset.fixed('modes'));
});

test('Speicher: Vorgabe-Bereich lässt die normale App unberührt', () => {
  const mem = {}, backend = { setItem: (k, v) => { mem[k] = String(v); }, getItem: k => (k in mem ? mem[k] : null), removeItem: k => { delete mem[k]; } };
  LA.storage.init('b6', backend); LA.profiles.load(); LA.profiles.settings.app.verfahren = 'abziehen'; LA.profiles.save();
  const before = mem['ggs-coding:v1:b6:profiles'];
  const p = LA.preset.parse({ v: 1, app: 'b6', app_settings: { verfahren: 'ergaenzen' } }, M);
  LA.storage.init('b6~' + LA.preset.key(p), backend); LA.profiles.load(); LA.preset.applySettings(LA.profiles.settings, p, M); LA.profiles.save();
  assert.strictEqual(mem['ggs-coding:v1:b6:profiles'], before);
  assert.ok(JSON.parse(before).settings.app.verfahren === 'abziehen');
});

test('SCORM: abgeschlossen erst nach der eingestellten Rundenzahl', () => {
  const vals = {};
  LA.scorm.active = true; LA.scorm.api = { LMSSetValue: (k, v) => { vals[k] = v; return 'true'; }, LMSGetValue: () => '', LMSCommit: () => 'true' };
  LA.preset.active = LA.preset.parse({ v: 1, app: 'b6', abschluss: 2 }, M);
  const pdata = LA.profiles.loadData('x'); pdata.rounds = 1;
  LA.scorm.roundDone({ pct: 0.8 }, pdata, 'S', M);
  assert.strictEqual(vals['cmi.core.lesson_status'], 'incomplete'); assert.strictEqual(vals['cmi.core.score.raw'], '80');
  pdata.rounds = 2; LA.scorm.roundDone({ pct: 0.9 }, pdata, 'S', M);
  assert.strictEqual(vals['cmi.core.lesson_status'], 'completed');
  LA.preset.active = null; pdata.rounds = 1; LA.scorm.roundDone({ pct: 0.5 }, pdata, 'S', M);
  assert.strictEqual(vals['cmi.core.lesson_status'], 'completed');
  LA.scorm.active = false;
});

test('parse: Text-Einstellungen gekürzt (settingsInfo.max, sonst 200 Zeichen), Zahlen als Text gehen auch', () => {
  const M2 = { id: 's1', modes: [{ id: 'studio', levels: [1] }], levels: [{ id: 1 }], settings: { auftrag: '', startprojekt: '', name: '' },
    settingsInfo: { auftrag: { label: 'A', text: true, max: 10 }, startprojekt: { label: 'S', datei: '.codingprojekt', max: 20000 } } };
  const p = LA.preset.parse({ v: 1, app: 's1', app_settings: { auftrag: 'x'.repeat(50), startprojekt: 'y'.repeat(25000), name: 'z'.repeat(300) } }, M2);
  assert.deepStrictEqual([p.app_settings.auftrag.length, p.app_settings.name.length], [10, 200]);
  assert.ok(!('startprojekt' in p.app_settings), 'zu lang für ein Startprojekt: verworfen statt abgeschnitten (sonst kaputtes JSON)');
  assert.strictEqual(LA.preset.parse({ v: 1, app: 's1', app_settings: { startprojekt: '{"v":1}' } }, M2).app_settings.startprojekt, '{"v":1}');
});

console.log(n + ' Tests bestanden (Vorgabe).');
