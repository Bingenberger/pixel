/* Tests der Kursbaukasten-Bibliothek (core/baukasten/lib.js): node tests/baukasten.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const BK = require('../core/baukasten/lib.js');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

const APP = {
  id: 'b6', code: 'B6', file: 'b6_schriftlich_subtrahieren.html', title: 'Schriftlich subtrahieren',
  modes: [
    { id: 'abziehen', title: 'Abziehen', profiles: ['F', 'S', 'Fuchs'], levels: [{ id: 1, title: 'a' }, { id: 2, title: 'b' }, { id: 3, title: 'c' }] },
    { id: 'ergaenzen', title: 'Ergänzen', profiles: ['F', 'S', 'Fuchs'], levels: [{ id: 1, title: 'a' }, { id: 2, title: 'b' }, { id: 3, title: 'c' }, { id: 4, title: 'd' }] },
    { id: 'knobel', title: 'Knobeln & Co', profiles: ['Fuchs'], unlock: 'fuchsFrei', levels: [{ id: 3, title: 'c' }] },
    { id: 'probe', title: 'Probe', profiles: ['S'], levels: [{ id: 2, title: 'b' }] }
  ],
  settings: { verfahren: '', fuchsFrei: false }, settingsInfo: { verfahren: { label: 'Verfahren', options: [['abziehen', 'Abziehen'], ['ergaenzen', 'Ergänzen']] } },
  requiredSettings: ['verfahren']
};

test('commonLevels: Schnittmenge in Reihenfolge', () => {
  assert.deepStrictEqual(BK.commonLevels(APP, ['abziehen', 'ergaenzen']).map(l => l.id), [1, 2, 3]);
  assert.deepStrictEqual(BK.commonLevels(APP, ['ergaenzen']).map(l => l.id), [1, 2, 3, 4]);
  assert.deepStrictEqual(BK.commonLevels(APP, []), []);
});

test('commonProfiles: Fuchs-Übung, Freischaltung, keine Schnittmenge', () => {
  assert.deepStrictEqual(BK.commonProfiles(APP, ['knobel'], {}), ['Fuchs']);
  assert.deepStrictEqual(BK.commonProfiles(APP, ['knobel'], { fuchsFrei: true }), ['F', 'S', 'Fuchs']);
  assert.deepStrictEqual(BK.commonProfiles(APP, ['knobel', 'probe'], {}), []);
});

test('problems: leere Auswahl, Pflicht-Einstellung, kein Lernweg', () => {
  assert.ok(BK.problems(APP, { modi: [] }).some(s => /Übung/.test(s)));
  assert.ok(BK.problems(APP, { modi: ['ergaenzen'] }).some(s => /Verfahren/.test(s)));
  assert.deepStrictEqual(BK.problems(APP, { modi: ['ergaenzen'], app_settings: { verfahren: 'ergaenzen' } }), []);
  assert.ok(BK.problems(APP, { modi: ['knobel', 'probe'], app_settings: { verfahren: 'x' } }).some(s => /Lernweg/.test(s)));
});

test('title und fileStem', () => {
  assert.strictEqual(BK.title(APP, { modi: ['ergaenzen'], stufe: 3 }), 'B6 Schriftlich subtrahieren – Ergänzen (ab Stufe 3)');
  assert.strictEqual(BK.title(APP, { modi: ['ergaenzen'], stufe: 3, stufeFest: true }), 'B6 Schriftlich subtrahieren – Ergänzen (Stufe 3)');
  assert.strictEqual(BK.title(APP, { modi: ['abziehen', 'ergaenzen'] }), 'B6 Schriftlich subtrahieren – Abziehen, Ergänzen');
  assert.strictEqual(BK.title(APP, { modi: ['abziehen', 'ergaenzen', 'knobel', 'probe'] }), 'B6 Schriftlich subtrahieren – 4 Übungen');
  assert.strictEqual(BK.fileStem(APP, { modi: ['ergaenzen'], stufe: 3 }), 'b6_schriftlich_subtrahieren_ergaenzen_s3');
  assert.ok(BK.fileStem(APP, { modi: APP.modes.map(m => m.id) }).length <= 80);
  assert.ok(/^[a-z0-9_]+$/.test(BK.fileStem({ ...APP, file: 'größe_ä.html' }, { modi: ['ergaenzen'] })));
  assert.strictEqual(BK.fileStem({ ...APP, file: 'größe_ä.html' }, {}), 'groesse_ae');
});

const MINI = '<!DOCTYPE html>\n<html><head><title>X</title></head><body>\n<script>\nvar LA_DATA = {"build":{"scorm":false}};\n</script>\n<script>\nvar CORE = 1;\n</script>\n</body></html>';

test('inject: Vorgabe und SCORM-Schalter landen vor dem Kern', () => {
  const out = BK.inject(MINI, { v: 1, app: 'b6', titel: 'Böse </script><script>alert(1)' }, true);
  const scripts = [...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.strictEqual(scripts.length, 3);
  const ctx = {}; vm.createContext(ctx);
  scripts.forEach(s => vm.runInContext(s, ctx));
  assert.strictEqual(ctx.LA_PRESET.app, 'b6');
  assert.strictEqual(ctx.LA_PRESET.titel, 'Böse </script><script>alert(1)');
  assert.strictEqual(ctx.LA_DATA.build.scorm, true);
  assert.ok(out.indexOf('LA_PRESET') < out.indexOf('var CORE'));
  const plain = BK.inject(MINI, { v: 1, app: 'b6' }, false);
  assert.ok(!/build\.scorm = true/.test(plain));
  assert.throws(() => BK.inject('<html></html>', { v: 1, app: 'b6' }, false));
});

test('crc32 Prüfwert', () => {
  assert.strictEqual(BK.crc32(new TextEncoder().encode('123456789')) >>> 0, 0xCBF43926);
});

test('zip: lesbar mit Python, Inhalte stimmen', () => {
  const enc = new TextEncoder();
  const data = BK.zip([{ name: 'imsmanifest.xml', data: enc.encode('<a>ä</a>') }, { name: 'index.html', data: enc.encode('Hallo Größe') }]);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bk-')), 't.zip');
  fs.writeFileSync(f, data);
  const out = execFileSync('python3', ['-I', '-c',
    'import sys,zipfile,json;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps({n:z.read(n).decode()for n in z.namelist()}))', f]).toString();
  assert.deepStrictEqual(JSON.parse(out), { 'imsmanifest.xml': '<a>ä</a>', 'index.html': 'Hallo Größe' });
});

test('imsmanifest: escaped und gleich aufgebaut wie build.py', () => {
  const x = BK.imsmanifest('GGS-LERNAPP-B6-0a1b2c3d', 'A & B <C>');
  assert.ok(x.includes('<title>A &amp; B &lt;C&gt;</title>'));
  assert.ok(x.includes('identifier="GGS-LERNAPP-B6-0a1b2c3d"'));
  assert.ok(x.includes('adlcp:scormtype="sco" href="index.html"'));
  assert.ok(x.includes('<schemaversion>1.2</schemaversion>'));
  const py = execFileSync('python3', ['-I', '-c', 'import sys;sys.path.insert(0,sys.argv[1]);import build;print(build.IMSMANIFEST.format(ident="I",title="T"),end="")', path.join(__dirname, '..')]).toString();
  assert.strictEqual(BK.imsmanifest('I', 'T'), py);
});

test('link: ?vorgabe= als base64url, Umlaute heil', () => {
  const l = BK.link('https://x.example/apps/', APP, { v: 1, app: 'b6', titel: 'Ergänzen' });
  assert.ok(l.startsWith('https://x.example/apps/b6_schriftlich_subtrahieren.html?vorgabe='));
  const v = l.split('vorgabe=')[1];
  assert.ok(/^[A-Za-z0-9_-]+$/.test(v));
  assert.strictEqual(JSON.parse(Buffer.from(v.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).titel, 'Ergänzen');
});

test('Kern liest den Link der Bibliothek', () => {
  globalThis.LA_DATA = { manifest: {}, texts: {}, assets: { mascots: {}, icons: {} }, build: {} };
  ['base.js', 'embed.js', 'preset.js'].forEach(f => require(path.join(__dirname, '..', 'core', f)));
  const M = { id: 'b6', modes: APP.modes.map(m => ({ id: m.id, levels: m.levels.map(l => l.id) })), levels: [1, 2, 3, 4].map(id => ({ id })), settings: APP.settings };
  const l = BK.link('', APP, { v: 1, app: 'b6', modi: ['ergaenzen'], stufe: 4, titel: 'Größe' });
  const p = globalThis.LA.preset.load(M, l.slice(l.indexOf('?')));
  assert.deepStrictEqual([p.modi, p.stufe, p.titel], [['ergaenzen'], 4, 'Größe']);
});

console.log(n + ' Tests bestanden (Kursbaukasten-Bibliothek).');
