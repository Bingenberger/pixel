/* Test-Regal für die Browser-Tests von Regal, Übersicht, Kursbaukasten und LearningView.
   Die Tests sollen nicht davon abhängen, welche Apps es gerade gibt. Deshalb baut dieses Modul Abwandlungen von apps/k0_demo
   in einen temporären Ordner (build.py mit PIXEL_APPS und PIXEL_DIST) – mit verschiedenen Klassen, Bereichen, einer
   Forscher-Übung, App-Einstellungen, einer Pflicht-Einstellung und verschiedenen Standards (x1/x3 wie k0_demo, x2, x4 eigene; x4 mit Text- und Datei-Einstellung). Das echte dist/ bleibt unberührt.
   Nutzung: const fx = require('./regal_fixture.js').build();  → { root, apps, dist, manifests, cleanup() } */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'apps', 'k0_demo');

const BASE = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
/** Abwandlungen: [Ordner, Änderungen am Manifest, Zusatz für app.js] */
const VARIANTS = [
  ['x1_wege', { id: 'x1', file: 'x1_wege.html', title: 'Wege zum Stern', subtitle: 'Test-App mit Einstellung', klassen: [2, 3, 4], regal: 'wege' }],
  ['x2_forscher', { id: 'x2', file: 'x2_forscher.html', title: 'Forscherwege', subtitle: 'Test-App mit Forscher-Übung', klassen: [3, 4], regal: 'ereignisse',
    leitidee: 'Sprachen und Automaten', settings: {}, settingsInfo: {},
    modes: [BASE.modes[0], { id: 'forscher', title: 'Kürzeste Wege', phase: 4, ab: 'II', timed: false, partner: false, profiles: ['Fuchs'] }],
    competences: [Object.assign({}, BASE.competences[0], { modes: ['befehl', 'forscher'], standards: ['GI-I3-K4', 'LP-SU-EVA', 'MKR-6.1'] })] },
    'LA.app.modes.forscher = LA.app.modes.befehl;'],
  ['x3_pflicht', { id: 'x3', file: 'x3_pflicht.html', title: 'Richtung wählen', subtitle: 'Test-App mit Pflicht-Einstellung', klassen: [1, 2], regal: 'alltag',
    settings: { richtungen: false, start: '' },
    settingsInfo: Object.assign({}, BASE.settingsInfo, { start: { label: 'Startrichtung', options: [['o', 'oben'], ['u', 'unten']] } }),
    requiredSettings: ['start'] }],
  ['x4_studio', { id: 'x4', file: 'x4_studio.html', title: 'Kleines Studio', subtitle: 'Test-App für Klasse 4', klassen: [4], regal: 'studio',
    settings: Object.assign({}, BASE.settings, { auftrag: '', startprojekt: '' }),                     // Text- und Datei-Einstellung (Auftrag 16)
    settingsInfo: Object.assign({}, BASE.settingsInfo, { auftrag: { label: 'Auftrag', text: true, max: 40 }, startprojekt: { label: 'Startprojekt', datei: '.codingprojekt', max: 20000 } }),
    competences: [Object.assign({}, BASE.competences[0], { standards: ['GI-P1', 'MKR-6.3', 'MKR-6.4'] })] }]
];

function build() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-regal-'));
  const apps = path.join(root, 'apps'), dist = path.join(root, 'dist');
  fs.mkdirSync(apps);
  const manifests = [];
  for (const [dir, change, extraJs] of VARIANTS) {
    const d = path.join(apps, dir);
    fs.mkdirSync(d);
    for (const f of ['texts.json', 'app.css', 'handbuch.md']) fs.copyFileSync(path.join(SRC, f), path.join(d, f));
    fs.writeFileSync(path.join(d, 'app.js'), fs.readFileSync(path.join(SRC, 'app.js'), 'utf8') + (extraJs ? '\n' + extraJs + '\n' : ''));
    const m = Object.assign({}, BASE, change, { index: true });
    fs.writeFileSync(path.join(d, 'manifest.json'), JSON.stringify(m, null, 1));
    const hb = path.join(d, 'handbuch.md'), ids = m.modes.map(mo => mo.id);           // Abschnitte zu Übungsformen, die die Test-App nicht hat, entfallen
    fs.writeFileSync(hb, fs.readFileSync(hb, 'utf8').split(/\n(?=## )/).filter(t => !/^## Übung: (\S+)/.test(t) || ids.includes(/^## Übung: (\S+)/.exec(t)[1])).join('\n'));
    if (m.modes.some(mo => mo.id === 'forscher')) fs.appendFileSync(path.join(d, 'handbuch.md'), '\n## Übung: forscher\n\nWie die erste Übung, nur für Forscher.\n');
    manifests.push(m);
  }
  rebuild({ apps, dist }, ['--all', '--scorm']);
  return { root, apps, dist, manifests, rebuild: args => rebuild({ apps, dist }, args), cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

function rebuild({ apps, dist }, args) {
  execFileSync('python3', [path.join(ROOT, 'build.py'), ...args], { cwd: ROOT, stdio: 'pipe', env: Object.assign({}, process.env, { PIXEL_APPS: apps, PIXEL_DIST: dist }) });
}

module.exports = { build, VARIANTS };
