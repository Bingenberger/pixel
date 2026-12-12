/* Tests für das Programmformat (core/components/programm.js) und den Interpreter (core/components/interp.js), Auftrag 2.
   node tests/interp.test.js
   Abnahme: jeder Block der Stufen 1 bis 5, Reihum-Verfahren mit zwei Skripten, Endlosschutz, unbekannte Blöcke,
   Wiederholbarkeit bei gleichem Startwert, 1000 zufällige Programme ohne Ausnahme. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
globalThis.LA_DATA = { manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'components/programm.js', 'components/interp.js'].forEach(f => require(path.join(ROOT, 'core', f)));
const LA = globalThis.LA;
const Welt = require('./lib/testwelt.js');

let n = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const BENUTZT = { b: new Set(), bed: new Set(), wenn: new Set() };          // Abdeckung: jeder Block, jede Bedingung, jedes Ereignis

/* ---------- Hilfen ---------- */
const prog = (...skripte) => ({ v: 1, skripte });
const skript = (tue, wenn) => ({ wenn: wenn || { typ: 'start' }, tue });
const B = (b, felder, tue, sonst) => Object.assign({ b }, felder, tue ? { tue } : {}, sonst ? { sonst } : {});

/** Programm in der Test-Welt bis zum Ende laufen lassen. Liefert Welt, Interpreter, Ablauf (je Takt die aktiven Pfade) und Ende. */
function lauf(p, weltOpts, opts, ereignis) {
  const welt = Welt.create(weltOpts);
  const ablauf = [], ende = [], fehler = [];
  const ip = LA.Interp.create(p, welt, Object.assign({ automatisch: false, seed: 1,
    onSchritt: s => { ablauf.push(s.aktiv.map(a => (a.wartet ? '~' : '') + a.pfad.join('.'))); s.aktiv.forEach(a => { if (!a.wartet) BENUTZT.b.add(a.b); }); },
    onEnde: e => ende.push(e), onFehler: f => fehler.push(f) }, opts));
  ip.start(ereignis || { typ: 'start' });
  ip.bisZumEnde();
  return { welt, ip, ablauf, ende, fehler, fig: welt.figuren[Object.keys(welt.figuren)[0]] };
}
const pos = f => [f.x, f.y, f.r];

/* ---------- Programmformat ---------- */
const BEISPIEL = {                                         // Beispiel aus CODING_LERNAPPS.md 5.4
  v: 1,
  skripte: [{ wenn: { typ: 'start' }, tue: [
    { b: 'gehe', n: 2 },
    { b: 'wiederhole', n: 4, tue: [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'rechts' }] },
    { b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [{ b: 'gehe', n: 1 }], sonst: [{ b: 'drehe', r: 'links' }] }] }]
};

test('Format: Beispiel aus der Spezifikation ist gültig', () => {
  const r = LA.Programm.laden(JSON.stringify(BEISPIEL));
  assert.deepStrictEqual(r.probleme, []);
  assert.deepStrictEqual(r.unbekannt, []);
  assert.deepStrictEqual(r.programm, BEISPIEL);
  assert.strictEqual(LA.Programm.zaehle(BEISPIEL), 7);
  assert.deepStrictEqual(LA.Programm.pruefe(BEISPIEL), []);
  assert.deepStrictEqual(LA.Programm.knoten(BEISPIEL, [0, 'tue', 1, 'tue', 1]), { b: 'drehe', r: 'rechts' });
  assert.deepStrictEqual(LA.Programm.knoten(BEISPIEL, [0, 'tue', 2, 'sonst', 0]), { b: 'drehe', r: 'links' });
  assert.strictEqual(LA.Programm.knoten(BEISPIEL, [0, 'tue', 9]), null);
});

test('Format: Katalog umfasst die Blöcke der Stufen 1 bis 6 aus 5.5', () => {
  const st = id => LA.Programm.BLOECKE[id].stufe;
  assert.deepStrictEqual(Object.keys(LA.Programm.BLOECKE).sort(),
    ['aendere', 'bis', 'drehe', 'falls', 'frage', 'gehe', 'gehenach', 'gehezu', 'immer', 'sage', 'sende', 'setze', 'setzetext', 'szene', 'ton', 'verstecke', 'warte', 'wiederhole', 'zeige']);
  assert.deepStrictEqual(['gehe', 'gehenach', 'drehe', 'gehezu', 'sage', 'ton', 'warte', 'zeige', 'verstecke'].map(st), [1, 1, 1, 1, 1, 1, 1, 1, 1]);
  assert.deepStrictEqual(['wiederhole', 'immer', 'sende', 'szene', 'falls', 'bis', 'setze', 'aendere', 'frage', 'setzetext'].map(st), [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  assert.deepStrictEqual(Object.keys(LA.Programm.EREIGNISSE).sort(), ['angetippt', 'knopf', 'nachricht', 'start', 'szene', 'taste']);
  assert.deepStrictEqual(Object.keys(LA.Programm.BEDINGUNGEN).sort(), ['antwort', 'beruehrt', 'frei', 'muenze', 'zaehler']);
  assert.strictEqual(LA.Programm.BEDINGUNGEN.antwort.stufe, 6);
  for (const [id, d] of Object.entries(LA.Programm.BLOECKE)) assert.ok(d.kat && d.felder, id);
});

test('Format: Stufe begrenzt die erlaubten Blöcke', () => {
  const p = prog(skript([B('gehe', { n: 1 }), B('wiederhole', { n: 2 }, [B('drehe', { r: 'links' })])]));
  assert.deepStrictEqual(LA.Programm.pruefe(p, { stufe: 2 }), []);
  assert.ok(LA.Programm.pruefe(p, { stufe: 1 }).some(x => /wiederhole/.test(x) && /Stufe 2/.test(x)));
  const z = prog(skript([B('gehe', { n: { zufall: [1, 3] } })]));
  assert.ok(LA.Programm.pruefe(z, { stufe: 4 }).some(x => /Zufall/.test(x)), 'Wert-Chips erst ab Stufe 5');
  const e = prog(skript([B('gehe', { n: 1 })], { typ: 'knopf', name: 'A' }));
  assert.ok(LA.Programm.pruefe(e, { stufe: 2 }).some(x => /knopf/.test(x)));
});

test('Format: Werte sind Zahl, Zähler oder Zufall, nicht tiefer verschachtelt', () => {
  const ok = v => LA.Programm.pruefe(prog(skript([B('gehe', { n: v })]))).length === 0;
  assert.ok(ok(3) && ok({ z: 'Punkte' }) && ok({ zufall: [1, 4] }));
  for (const bad of [{ z: { z: 'a' } }, { zufall: [1, { z: 'a' }] }, { zufall: [1] }, { zufall: [1, 'x'] }, 'drei', null, 2.5, -1, 100, { z: 'a', zufall: [1, 2] }, [1]])
    assert.ok(!ok(bad), 'ungültig: ' + JSON.stringify(bad));
});

test('Format: Grenzen (Felder, Texte, Zähler, 200 Blöcke) und Bedingungen ohne und/oder', () => {
  const probleme = p => LA.Programm.pruefe(p);
  assert.ok(probleme(prog(skript([B('drehe', { r: 'oben' })]))).some(x => /drehe/.test(x)));
  assert.ok(probleme(prog(skript([B('gehenach', { r: 'vorn' })]))).length);
  assert.ok(probleme(prog(skript([B('sage', { text: 'x'.repeat(41) })]))).some(x => /40 Zeichen/.test(x)));
  assert.deepStrictEqual(probleme(prog(skript([B('sage', { text: 'x'.repeat(40) })]))), []);
  assert.ok(probleme(prog(skript([B('gehezu', { x: 17, y: 1 })]))).length, 'Bühne hat 16 Spalten');
  assert.ok(probleme(prog(skript([B('gehezu', { x: 0, y: 1 })]))).length, 'keine Koordinate unter 1');
  const vier = ['a', 'b', 'c', 'd'].map(z => B('setze', { z, n: 0 }));
  assert.ok(probleme(prog(skript(vier))).some(x => /3 Zähler/.test(x)));
  assert.deepStrictEqual(probleme(prog(skript(vier.slice(0, 3)))), []);
  assert.ok(probleme(prog(skript(Array.from({ length: 201 }, () => B('gehe', { n: 1 }))))).some(x => /200 Blöcke/.test(x)));
  assert.deepStrictEqual(probleme(prog(skript(Array.from({ length: 200 }, () => B('gehe', { n: 1 }))))), []);
  assert.ok(probleme(prog(skript([B('falls', { bed: { t: 'und', a: { t: 'muenze' }, b: { t: 'muenze' } } }, [])]))).some(x => /Bedingung/.test(x)));
  assert.ok(probleme(prog(skript([B('falls', {}, [])]))).some(x => /Bedingung/.test(x)));
  assert.ok(probleme(prog(skript([B('falls', { bed: { t: 'zaehler', z: 'a', op: '≠', n: 1 } }, [])]))).length);
  assert.ok(probleme(prog(skript([B('wiederhole', { n: 2 })]))).some(x => /tue/.test(x)), 'Klammerblock braucht tue');
  assert.ok(probleme(prog(skript([B('sende', { name: '' })]))).length, 'Nachricht braucht einen Namen');
});

test('Format: unbekannte Blöcke öffnen trotzdem und werden gemeldet', () => {
  const p = prog(skript([B('gehe', { n: 1 }), B('fliege', { hoch: 3 }), B('wiederhole', { n: 2 }, [B('zaubere', {}), B('drehe', { r: 'links' })])]),
    skript([B('gehe', { n: 1 })], { typ: 'wackeln' }));
  const r = LA.Programm.laden(p);
  assert.deepStrictEqual(r.unbekannt, [[0, 'tue', 1], [0, 'tue', 2, 'tue', 0], [1, 'wenn']]);
  assert.deepStrictEqual(r.programm.skripte[0].tue[1], { b: 'fliege', hoch: 3 }, 'unbekannter Block bleibt erhalten (beim Speichern geht nichts verloren)');
  assert.ok(LA.Programm.unbekannt({ b: 'fliege' }) && LA.Programm.unbekannt({ b: 'drehe', r: 'oben' }) && !LA.Programm.unbekannt({ b: 'drehe', r: 'links' }));
});

test('Format: kaputte Daten und Versionen', () => {
  for (const bad of ['{kein json', 'null', '42', '[]', null, undefined]) {
    const r = LA.Programm.laden(bad);
    assert.deepStrictEqual(r.programm, { v: 1, skripte: [] }, String(bad));
    assert.ok(r.probleme.length, String(bad));
  }
  const ohne = LA.Programm.laden({ skripte: [skript([B('gehe', { n: 1 })])] });
  assert.strictEqual(ohne.programm.v, 1, 'ohne Versionsnummer: Version 1');
  const neu = LA.Programm.laden({ v: 99, skripte: [] });
  assert.ok(neu.probleme.some(x => /neuere/.test(x)));
  const krumm = LA.Programm.laden({ v: 1, skripte: [{ tue: 'gehe' }, 'x', { wenn: { typ: 'start' }, tue: [null, 5, B('gehe', { n: 1 })] }] });
  assert.strictEqual(krumm.programm.skripte.length, 3);
  assert.deepStrictEqual(krumm.programm.skripte[0].tue, []);
  assert.ok(krumm.unbekannt.length >= 3);
  assert.strictEqual(LA.Programm.VERSION, 1);
  assert.deepStrictEqual(LA.Programm.leer(), { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [] }] });
  const orig = JSON.parse(JSON.stringify(BEISPIEL));
  LA.Programm.laden(BEISPIEL);
  assert.deepStrictEqual(BEISPIEL, orig, 'laden verändert die Vorlage nicht');
});

/* ---------- Bewegung (Stufe 1) ---------- */
test('gehe n: Schritte in Blickrichtung, je Feld ein Takt', () => {
  const r = lauf(prog(skript([B('gehe', { n: 3 }), B('gehe', { n: 1 })])));
  assert.deepStrictEqual(pos(r.fig), [1, 5, 'oben']);
  assert.deepStrictEqual(r.ablauf, [['0.tue.0'], ['~0.tue.0'], ['~0.tue.0'], ['0.tue.1']], 'Block bleibt aktiv, solange Pixel geht');
  assert.deepStrictEqual(r.ende.map(e => e.grund), ['fertig']);
  assert.strictEqual(r.ip.zustand().status, 'fertig');
});

test('gehe 0 und Werte außerhalb: 0 Schritte, höchstens 99', () => {
  const r = lauf(prog(skript([B('gehe', { n: 0 }), B('gehe', { n: 'viel' }), B('gehe', { n: { zufall: ['a', 2] } })])));
  assert.deepStrictEqual(pos(r.fig), [1, 1, 'oben']);
  assert.deepStrictEqual(r.welt.log.map(l => l[2].n), [0, 0, 0], 'ungültige Werte zählen als 0');
  const w = lauf(prog(skript([B('setze', { z: 'z', n: 500 }), B('gehe', { n: { z: 'z' } })])), { b: 3, h: 3 });
  assert.strictEqual(w.welt.log.find(l => l[1] === 'gehe')[2].n, 99);
});

test('gehe nach oben/unten/links/rechts (Draufsicht), ohne n ein Feld', () => {
  const r = lauf(prog(skript([B('gehenach', { r: 'rechts', n: 2 }), B('gehenach', { r: 'oben' }), B('gehenach', { r: 'links' }), B('gehenach', { r: 'unten' })])));
  assert.deepStrictEqual(pos(r.fig), [2, 1, 'oben'], 'Blickrichtung bleibt beim Gehen in Draufsicht gleich');
  assert.deepStrictEqual(r.welt.log.map(l => [l[1], l[2].r, l[2].n]), [['gehenach', 'rechts', 2], ['gehenach', 'oben', 1], ['gehenach', 'links', 1], ['gehenach', 'unten', 1]]);
});

test('drehe links/rechts: Vierteldrehung, ein Takt, kein Schritt', () => {
  const r = lauf(prog(skript([B('drehe', { r: 'rechts' }), B('gehe', { n: 1 }), B('drehe', { r: 'links' }), B('drehe', { r: 'links' }), B('gehe', { n: 1 })])), { figuren: { p: { x: 2, y: 2, r: 'oben' } } });
  assert.deepStrictEqual(pos(r.fig), [2, 2, 'links']);
  assert.strictEqual(r.ablauf.length, 5);
});

test('gehe zu Feld: Koordinaten ab 1, Zähler als Wert', () => {
  const r = lauf(prog(skript([B('gehezu', { x: 4, y: 3 })])));
  assert.deepStrictEqual(pos(r.fig), [4, 3, 'oben']);
  const z = lauf(prog(skript([B('setze', { z: 'x', n: -5 }), B('gehezu', { x: { z: 'x' }, y: 2 })])));
  assert.deepStrictEqual(z.welt.log.find(l => l[1] === 'gehezu')[2], { x: 1, y: 2 }, 'keine Koordinate unter 1');
});

test('Wand: die Welt hält das Programm an (kein Absturz)', () => {
  const r = lauf(prog(skript([B('gehe', { n: 1 }), B('gehe', { n: 5 }), B('sage', { text: 'nie' })])), { waende: [[1, 2, 1, 3]] });
  assert.deepStrictEqual(pos(r.fig), [1, 2, 'oben']);
  assert.strictEqual(r.ende.length, 1);
  assert.deepStrictEqual([r.ende[0].grund, r.ende[0].info, r.ende[0].pfad], ['welt', 'wand', [0, 'tue', 1]]);
  assert.ok(!r.welt.log.some(l => l[1] === 'sage'));
  assert.strictEqual(r.ip.zustand().status, 'gestoppt');
  assert.deepStrictEqual(r.fehler, []);
});

/* ---------- Aussehen und Klang (Stufe 1) ---------- */
test('sage, spiele Ton, zeige dich, verstecke dich', () => {
  const r = lauf(prog(skript([B('sage', { text: 'Hallo' }), B('ton', { ton: 'e' }), B('verstecke'), B('zeige'), B('verstecke')])));
  assert.strictEqual(r.fig.sagt, 'Hallo');
  assert.deepStrictEqual(r.fig.toene, ['e']);
  assert.strictEqual(r.fig.sichtbar, false);
  assert.deepStrictEqual(r.ablauf.map(a => a[0]), ['0.tue.0', '0.tue.1', '~0.tue.1', '0.tue.2', '0.tue.3', '0.tue.4'], 'Ton dauert, so lange die Welt sagt (2 Takte)');
  assert.deepStrictEqual(LA.Programm.TOENE, ['c', 'd', 'e', 'f', 'g', 'a', 'h', 'c2']);
});

test('warte n Sekunden: Takte nach takteProSekunde, andere Skripte laufen weiter', () => {
  const p = prog(skript([B('warte', { n: 2 }), B('sage', { text: 'fertig' })]), skript([B('gehe', { n: 1 }), B('gehe', { n: 1 })]));
  const r = lauf(p, null, { takteProSekunde: 2 });
  assert.deepStrictEqual(r.ablauf, [['0.tue.0', '1.tue.0'], ['~0.tue.0', '1.tue.1'], ['~0.tue.0'], ['~0.tue.0'], ['0.tue.1']], '2 Sekunden = 4 Takte');
  const z = lauf(prog(skript([B('warte', { n: 0 })])));
  assert.strictEqual(z.ablauf.length, 1, 'warte 0: ein Takt');
});

/* ---------- Wiederholung (Stufe 2) ---------- */
test('wiederhole n-mal: Kopf leuchtet zu Beginn jedes Durchlaufs, Ende ohne eigenen Takt', () => {
  const r = lauf(prog(skript([B('wiederhole', { n: 3 }, [B('gehe', { n: 1 })]), B('drehe', { r: 'rechts' })])));
  assert.deepStrictEqual(pos(r.fig), [1, 4, 'rechts']);
  assert.deepStrictEqual(r.ablauf.map(a => a[0]), ['0.tue.0', '0.tue.0.tue.0', '0.tue.0', '0.tue.0.tue.0', '0.tue.0', '0.tue.0.tue.0', '0.tue.1']);
  const nul = lauf(prog(skript([B('wiederhole', { n: 0 }, [B('gehe', { n: 1 })]), B('drehe', { r: 'rechts' })])));
  assert.deepStrictEqual(nul.ablauf.map(a => a[0]), ['0.tue.0', '0.tue.1'], 'n = 0: Kopf einmal, Inhalt nie');
  const leer = lauf(prog(skript([B('wiederhole', { n: 4 }, [])])));
  assert.strictEqual(leer.ablauf.length, 4, 'leere Wiederholung braucht trotzdem Takte');
});

test('wiederhole: Anzahl wird beim Eintritt einmal bestimmt (Zähler ändern zählt nicht)', () => {
  const r = lauf(prog(skript([B('setze', { z: 'n', n: 2 }), B('wiederhole', { n: { z: 'n' } }, [B('aendere', { z: 'n', n: 1 }), B('gehe', { n: 1 })])])));
  assert.deepStrictEqual(pos(r.fig), [1, 3, 'oben']);
  assert.strictEqual(r.ip.zustand().zaehler.n, 4);
});

test('wiederhole verschachtelt', () => {
  const r = lauf(prog(skript([B('wiederhole', { n: 4 }, [B('wiederhole', { n: 2 }, [B('gehe', { n: 1 })]), B('drehe', { r: 'rechts' })])])), { figuren: { p: { x: 1, y: 1, r: 'oben' } } });
  assert.deepStrictEqual(pos(r.fig), [1, 1, 'oben'], 'Quadrat: zurück am Start');
  assert.strictEqual(r.welt.log.filter(l => l[1] === 'gehe').length, 8);
});

test('wiederhole immer: Endlosschutz nach maxSchritte mit freundlichem Hinweis', () => {
  const r = lauf(prog(skript([B('immer', {}, [B('drehe', { r: 'rechts' })])])));
  assert.strictEqual(r.ablauf.length, 2000, 'Voreinstellung 2000 Takte');
  assert.strictEqual(r.ende.length, 1);
  assert.strictEqual(r.ende[0].grund, 'grenze');
  assert.ok(/Pixel/.test(r.ende[0].hinweis) && !/ip\./.test(r.ende[0].hinweis), 'Hinweis aus texts.json: ' + r.ende[0].hinweis);
  const k = lauf(prog(skript([B('immer', {}, [])])), null, { maxSchritte: 50 });
  assert.strictEqual(k.ablauf.length, 50, 'leere Endlosschleife gibt jeden Durchlauf den Takt ab');
  assert.ok(k.ablauf.every(a => a[0] === '0.tue.0'));
  const ohne = LA.Interp.create(prog(skript([B('immer', {}, [])])), Welt.create(), { automatisch: false, maxSchritte: Infinity });
  ohne.start({ typ: 'start' });
  for (let i = 0; i < 5000; i++) ohne.schritt();
  assert.strictEqual(ohne.zustand().status, 'laeuft', 'Studio: ohne Grenze läuft es weiter');
});

/* ---------- Ereignisse und Bühne (Stufe 3) ---------- */
test('Ereignisse: nur passende Skripte starten (Start, Knopf, Taste, angetippt)', () => {
  const p = prog(
    skript([B('sage', { text: 'start' })]),
    skript([B('sage', { text: 'knopf A' })], { typ: 'knopf', name: 'A' }),
    skript([B('sage', { text: 'knopf B' })], { typ: 'knopf', name: 'B' }),
    skript([B('gehenach', { r: 'rechts' })], { typ: 'taste', richtung: 'rechts' }),
    skript([B('sage', { text: 'au' })], { typ: 'angetippt' }));
  const said = (ev) => lauf(p, null, null, ev).welt.log.map(l => l[2].text || l[1]);
  assert.deepStrictEqual(said({ typ: 'start' }), ['start']);
  assert.deepStrictEqual(said({ typ: 'knopf', name: 'B' }), ['knopf B']);
  assert.deepStrictEqual(said({ typ: 'taste', richtung: 'rechts' }), ['gehenach']);
  assert.deepStrictEqual(said({ typ: 'taste', richtung: 'links' }), []);
  assert.deepStrictEqual(said({ typ: 'angetippt' }), ['au']);
  ['start', 'knopf', 'taste', 'angetippt'].forEach(t => BENUTZT.wenn.add(t));
});

test('sende Nachricht: Empfänger starten im nächsten Takt, laufende starten neu', () => {
  const p = prog(
    skript([B('sende', { name: 'los' }), B('sage', { text: 'gesendet' })]),
    skript([B('gehe', { n: 1 }), B('gehe', { n: 1 })], { typ: 'nachricht', name: 'los' }),
    skript([B('sage', { text: 'falsch' })], { typ: 'nachricht', name: 'anders' }));
  const r = lauf(p);
  assert.deepStrictEqual(r.ablauf, [['0.tue.0'], ['0.tue.1', '1.tue.0'], ['1.tue.1']]);
  assert.deepStrictEqual(pos(r.fig), [1, 3, 'oben']);
  const neu = lauf(prog(
    skript([B('sende', { name: 'x' }), B('warte', { n: 1 }), B('sende', { name: 'x' })]),
    skript(Array.from({ length: 6 }, () => B('drehe', { r: 'rechts' })), { typ: 'nachricht', name: 'x' })), null, { takteProSekunde: 2 });
  assert.strictEqual(neu.welt.log.filter(l => l[1] === 'drehe').length, 3 + 6, 'zweites Senden startet den Empfänger von vorn');
  BENUTZT.wenn.add('nachricht');
});

test('wechsle zu Szene: Welt wechselt, „Wenn Szene beginnt“ startet', () => {
  const p = prog(skript([B('szene', { name: 'Wald' })]),
    skript([B('sage', { text: 'im Wald' })], { typ: 'szene', name: 'Wald' }),
    skript([B('sage', { text: 'am Meer' })], { typ: 'szene', name: 'Meer' }));
  const r = lauf(p);
  assert.strictEqual(r.welt.szene, 'Wald');
  assert.deepStrictEqual(r.welt.log.map(l => l[2].text || l[1]), ['szene', 'im Wald']);
  BENUTZT.wenn.add('szene');
});

test('Reihum-Verfahren: zwei Skripte im Wechsel, ein Block je Takt und Skript, deterministisch', () => {
  const p = prog(skript([B('gehe', { n: 1 }), B('drehe', { r: 'rechts' }), B('gehe', { n: 1 })]),
    skript([B('sage', { text: 'a' }), B('sage', { text: 'b' }), B('sage', { text: 'c' }), B('sage', { text: 'd' })]));
  const r = lauf(p);
  assert.deepStrictEqual(r.welt.log.map(l => l[1] === 'sage' ? l[2].text : l[1]), ['gehe', 'a', 'drehe', 'b', 'gehe', 'c', 'd']);
  assert.deepStrictEqual(r.ablauf, [['0.tue.0', '1.tue.0'], ['0.tue.1', '1.tue.1'], ['0.tue.2', '1.tue.2'], ['1.tue.3']]);
  assert.deepStrictEqual(lauf(p).welt.log, r.welt.log, 'zweiter Lauf gleich');
});

test('mehrere Figuren: jedes Skript handelt für seine Figur', () => {
  const welt = Welt.create({ figuren: { a: { x: 1, y: 1, r: 'oben' }, b: { x: 5, y: 1, r: 'oben' } } });
  const ip = LA.Interp.create([{ figur: 'a', programm: prog(skript([B('gehe', { n: 2 })])) }, { figur: 'b', programm: prog(skript([B('drehe', { r: 'links' })]), skript([B('sage', { text: 'hi' })], { typ: 'angetippt' })) }],
    welt, { automatisch: false });
  ip.start({ typ: 'start' });
  ip.bisZumEnde();
  assert.deepStrictEqual([pos(welt.figuren.a), pos(welt.figuren.b)], [[1, 3, 'oben'], [5, 1, 'links']]);
  ip.start({ typ: 'angetippt', figur: 'a' });
  ip.bisZumEnde();
  assert.strictEqual(welt.figuren.b.sagt, '', 'angetippt gilt nur für die angetippte Figur');
  ip.start({ typ: 'angetippt', figur: 'b' });
  ip.bisZumEnde();
  assert.strictEqual(welt.figuren.b.sagt, 'hi');
  assert.deepStrictEqual(ip.zustand().aktiv, []);
});

/* ---------- Entscheidung und Bedingungen (Stufe 4) ---------- */
test('falls … sonst mit „ist das Feld vorn/links/rechts frei?“', () => {
  const p = wo => prog(skript([B('falls', { bed: { t: 'frei', wo } }, [B('sage', { text: 'frei' })], [B('sage', { text: 'zu' })])]));
  const w = { figuren: { p: { x: 2, y: 2, r: 'oben' } }, waende: [[2, 2, 3, 2]] };
  assert.strictEqual(lauf(p('vorn'), w).fig.sagt, 'frei');
  assert.strictEqual(lauf(p('rechts'), w).fig.sagt, 'zu', 'Wand rechts aus Sicht der Figur');
  assert.strictEqual(lauf(p('links'), w).fig.sagt, 'frei');
  const r = lauf(p('rechts'), w);
  assert.deepStrictEqual(r.ablauf.map(a => a[0]), ['0.tue.0', '0.tue.0.sonst.0'], 'Kopf, dann der gewählte Zweig');
  const ohne = lauf(prog(skript([B('falls', { bed: { t: 'frei', wo: 'rechts' } }, [B('sage', { text: 'nie' })]), B('gehe', { n: 1 })])), w);
  assert.deepStrictEqual(ohne.welt.log.map(l => l[1]), ['gehe'], 'falls ohne sonst: nichts');
  const rand = lauf(prog(skript([B('falls', { bed: { t: 'frei', wo: 'vorn' } }, [B('sage', { text: 'ja' })], [B('sage', { text: 'Rand' })])])), { b: 3, h: 1 });
  assert.strictEqual(rand.fig.sagt, 'Rand', 'Spielfeldrand ist nicht frei');
});

test('falls prüft nur im Moment der Ausführung (BEDINGUNG_EINMAL)', () => {
  const r = lauf(prog(skript([B('falls', { bed: { t: 'frei', wo: 'vorn' } }, [B('gehe', { n: 1 }), B('gehe', { n: 1 }), B('gehe', { n: 1 })])])), { b: 2, h: 2 });
  assert.strictEqual(r.ende[0].grund, 'welt', 'nach der Prüfung läuft Pixel trotzdem gegen den Rand');
});

test('wiederhole bis: prüft vor jedem Durchlauf', () => {
  const r = lauf(prog(skript([B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })]), B('sage', { text: 'Rand' })])), { b: 4, h: 4, figuren: { p: { x: 2, y: 2, r: 'oben' } } });
  assert.deepStrictEqual(pos(r.fig), [2, 4, 'oben']);
  assert.strictEqual(r.fig.sagt, 'Rand');
  assert.deepStrictEqual(r.ablauf.map(a => a[0]), ['0.tue.0', '0.tue.0.tue.0', '0.tue.0', '0.tue.0.tue.0', '0.tue.0', '0.tue.1']);
  const gleich = lauf(prog(skript([B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })])])));
  assert.deepStrictEqual(gleich.ablauf, [['0.tue.0']], 'Bedingung gleich erfüllt: Inhalt nie');
});

test('Bedingung „berühre ich Figur/Rand?“', () => {
  const p = was => prog(skript([B('falls', { bed: { t: 'beruehrt', was } }, [B('sage', { text: 'ja' })], [B('sage', { text: 'nein' })])]));
  const w = { figuren: { a: { x: 2, y: 2, r: 'oben' }, b: { x: 2, y: 2, r: 'oben' }, c: { x: 3, y: 3, r: 'oben' } } };
  assert.strictEqual(lauf(p('b'), w).fig.sagt, 'ja');
  assert.strictEqual(lauf(p('c'), w).fig.sagt, 'nein');
  assert.strictEqual(lauf(p('rand'), w).fig.sagt, 'nein');
  assert.strictEqual(lauf(p('rand')).fig.sagt, 'ja');
});

test('Bedingung „Münze zeigt Kopf?“: Zufall nur aus LA.rng, wiederholbar', () => {
  const p = prog(skript([B('wiederhole', { n: 40 }, [B('falls', { bed: { t: 'muenze' } }, [B('sage', { text: 'K' })], [B('sage', { text: 'Z' })])])]));
  const folge = seed => lauf(p, null, { seed }).welt.log.map(l => l[2].text).join('');
  assert.strictEqual(folge(7), folge(7), 'gleicher Startwert, gleiche Folge');
  assert.notStrictEqual(folge(7), folge(8));
  assert.ok(/K/.test(folge(7)) && /Z/.test(folge(7)));
  BENUTZT.bed.add('muenze');
});

test('unbekannte oder kaputte Bedingung gilt als „nein“', () => {
  const r = lauf(prog(skript([B('falls', { bed: { t: 'und' } }, [B('sage', { text: 'ja' })], [B('sage', { text: 'nein' })]), B('falls', {}, [B('gehe', { n: 1 })])])));
  assert.strictEqual(r.fig.sagt, 'nein');
  assert.deepStrictEqual(r.fehler, []);
});

/* ---------- Zähler (Stufe 5) ---------- */
test('setze und ändere Zähler; Bedingung Zähler = < >; Welt erfährt jede Änderung', () => {
  const r = lauf(prog(skript([
    B('setze', { z: 'Punkte', n: 3 }), B('aendere', { z: 'Punkte', n: 2 }), B('aendere', { z: 'Punkte', n: -1 }),
    B('falls', { bed: { t: 'zaehler', z: 'Punkte', op: '=', n: 4 } }, [B('sage', { text: 'gleich' })]),
    B('falls', { bed: { t: 'zaehler', z: 'Punkte', op: '<', n: 4 } }, [B('sage', { text: 'kleiner' })]),
    B('falls', { bed: { t: 'zaehler', z: 'Punkte', op: '>', n: 3 } }, [B('gehe', { n: 1 })]),
    B('falls', { bed: { t: 'zaehler', z: 'Neu', op: '=', n: 0 } }, [B('drehe', { r: 'links' })])])));
  assert.strictEqual(r.fig.sagt, 'gleich');
  assert.deepStrictEqual(pos(r.fig), [1, 2, 'links'], 'unbekannter Zähler hat den Wert 0');
  assert.deepStrictEqual(r.ip.zustand().zaehler, { Punkte: 4 });
  assert.deepStrictEqual(r.welt.log.filter(l => l[1] === 'zaehler').map(l => l[2]), [{ name: 'Punkte', wert: 3 }, { name: 'Punkte', wert: 5 }, { name: 'Punkte', wert: 4 }]);
  BENUTZT.bed.add('zaehler');
});

test('Werte: Zähler und Zufall in Zahlenfeldern; Zähler bleiben ganzzahlig und begrenzt', () => {
  const r = lauf(prog(skript([B('setze', { z: 'a', n: 2 }), B('setze', { z: 'b', n: { z: 'a' } }), B('aendere', { z: 'b', n: { z: 'b' } }),
    B('setze', { z: 'c', n: { zufall: [5, 3] } }), B('setze', { z: 'd', n: 99999 }), B('aendere', { z: 'd', n: 99999 })])));
  const z = r.ip.zustand().zaehler;
  assert.deepStrictEqual([z.a, z.b, z.d], [2, 4, 9999]);
  assert.ok(z.c >= 3 && z.c <= 5 && Number.isInteger(z.c), 'Zufall von 5 bis 3 wie von 3 bis 5');
  const f = seed => lauf(prog(skript([B('wiederhole', { n: 10 }, [B('gehezu', { x: { zufall: [1, 6] }, y: { zufall: [1, 6] } })])])), null, { seed }).welt.log.map(l => l[2].x + ',' + l[2].y).join(' ');
  assert.strictEqual(f(3), f(3));
  assert.notStrictEqual(f(3), f(4));
});

/* ---------- Stufe 6: App-Bausteine ---------- */
test('Format: frage, Antwort-Bedingung und setze Text gültig; Text des Textfelds ist ein Text oder ein Zähler', () => {
  const ok = prog(skript([B('frage', { text: 'Wie heißt du?' }), B('falls', { bed: { t: 'antwort', text: 'Pixel' } }, [B('sage', { text: 'Hallo!' })]),
    B('setzetext', { feld: 'Anzeige', text: 'Hallo' }), B('setze', { z: 'Punkte', n: 3 }), B('setzetext', { feld: 'Anzeige', text: { z: 'Punkte' } })]));
  assert.deepStrictEqual(LA.Programm.pruefe(ok), []);
  assert.deepStrictEqual(LA.Programm.pruefe(ok, { stufe: 6 }), []);
  assert.ok(LA.Programm.pruefe(ok, { stufe: 5 }).some(x => /frage/.test(x) && /Stufe 6/.test(x)));
  assert.ok(LA.Programm.pruefe(ok, { stufe: 5 }).some(x => /antwort/.test(x) && /Stufe 6/.test(x)));
  const probleme = p => LA.Programm.pruefe(p);
  assert.ok(probleme(prog(skript([B('setzetext', { feld: 'Anzeige', text: { zufall: [1, 6] } })]))).some(x => /Text/.test(x)), 'Zufall nur über einen Zähler');
  assert.ok(probleme(prog(skript([B('setzetext', { feld: '', text: 'x' })]))).some(x => /Namen/.test(x)));
  assert.ok(probleme(prog(skript([B('frage', { text: 'x'.repeat(41) })]))).some(x => /40 Zeichen/.test(x)));
  assert.ok(probleme(prog(skript([B('setze', { z: 'a', n: 1 }), B('setzetext', { feld: 'A', text: { z: 'b' } }), B('setzetext', { feld: 'A', text: { z: 'c' } }), B('setzetext', { feld: 'A', text: { z: 'd' } })]))).some(x => /4 Zähler/.test(x)), 'Zähler im Text zählen mit');
  assert.ok(probleme(prog(skript([B('falls', { bed: { t: 'antwort', text: 5 } }, [])]))).some(x => /Text/.test(x)));
});

test('frage: das Skript wartet auf die Antwort, andere laufen weiter; ohne Antwort zählt kein Takt', () => {
  const welt = Welt.create();
  const ablauf = [], ende = [];
  const ip = LA.Interp.create(prog(skript([B('frage', { text: 'Wie viel ist 3 + 4?' }),
    B('falls', { bed: { t: 'antwort', text: '7' } }, [B('sage', { text: 'richtig' })], [B('sage', { text: 'falsch' })])]),
  skript([B('gehe', { n: 1 }), B('gehe', { n: 1 })])), welt, { automatisch: false, maxSchritte: 20,
    onSchritt: s => ablauf.push(s.aktiv.map(a => (a.wartet ? '~' : '') + a.pfad.join('.'))), onEnde: e => ende.push(e) });
  ip.start({ typ: 'start' });
  ip.bisZumEnde();
  assert.deepStrictEqual(welt.log.filter(l => l[1] === 'frage').map(l => l[2].text), ['Wie viel ist 3 + 4?'], 'die Welt stellt die Frage');
  assert.deepStrictEqual(ablauf, [['0.tue.0', '1.tue.0'], ['~0.tue.0', '1.tue.1']], 'das zweite Skript läuft weiter');
  assert.deepStrictEqual([ip.zustand().status, ip.zustand().fragt, ende.length], ['laeuft', true, 0], 'wartet, ohne zu enden');
  for (let i = 0; i < 50; i++) ip.schritt();
  assert.strictEqual(ende.length, 0, 'Warten auf die Antwort zählt nicht gegen maxSchritte');
  assert.strictEqual(ablauf.length, 2, 'beim Warten ohne andere Skripte kein Takt');
  ip.antwort('  7 ');
  ip.bisZumEnde();
  assert.strictEqual(welt.figuren.pixel.sagt, 'richtig');
  assert.deepStrictEqual([ip.zustand().antwort, ip.zustand().fragt, ende.map(e => e.grund)], ['  7 ', false, ['fertig']]);
  BENUTZT.b.add('frage'); BENUTZT.bed.add('antwort');
});

test('Antwort vergleichen: ohne Groß/klein und Leerzeichen am Rand; Welt kann gleich antworten (Simulation)', () => {
  const p = prog(skript([B('frage', { text: 'Name?' }), B('falls', { bed: { t: 'antwort', text: 'Pixel Käfer' } }, [B('sage', { text: 'ja' })], [B('sage', { text: 'nein' })])]));
  const mit = a => lauf(p, { antworten: [a] }).fig.sagt;
  assert.strictEqual(mit('pixel   käfer'), 'ja');
  assert.strictEqual(mit(' PIXEL KÄFER '), 'ja');
  assert.strictEqual(mit('Pixel'), 'nein');
  assert.strictEqual(lauf(prog(skript([B('falls', { bed: { t: 'antwort', text: '' } }, [B('sage', { text: 'leer' })])]))).fig.sagt, 'leer', 'vor der ersten Frage ist die Antwort leer');
});

test('setze Text von Textfeld: Text oder Wert eines Zählers', () => {
  const r = lauf(prog(skript([B('setzetext', { feld: 'Anzeige', text: 'Los!' }), B('setze', { z: 'Würfel', n: { zufall: [1, 6] } }),
    B('setzetext', { feld: 'Anzeige', text: { z: 'Würfel' } }), B('setzetext', { feld: 'Anzeige', text: { z: 'Neu' } })])));
  const texte = r.welt.log.filter(l => l[1] === 'setzetext').map(l => l[2]);
  assert.deepStrictEqual(texte[0], { feld: 'Anzeige', text: 'Los!' });
  assert.ok(/^[1-6]$/.test(texte[1].text) && texte[1].text === String(r.ip.zustand().zaehler['Würfel']), 'Zähler als Text');
  assert.strictEqual(texte[2].text, '0', 'unbekannter Zähler: 0');
  BENUTZT.b.add('setzetext');
});

/* ---------- Unbekannte Blöcke, Fehler der Welt ---------- */
test('unbekannte Blöcke werden übersprungen (ohne Takt), unbekannte Ereignisse starten nie', () => {
  const p = prog(skript([B('fliege', { n: 2 }), B('gehe', { n: 1 }), B('drehe', { r: 'oben' }), B('wiederhole', { n: 2 }, [B('zaubere'), B('drehe', { r: 'rechts' })])]),
    skript([B('gehe', { n: 1 })], { typ: 'wackeln' }), { tue: [B('gehe', { n: 1 })] });
  const r = lauf(p);
  assert.deepStrictEqual(r.welt.log.map(l => l[1]), ['gehe', 'drehe', 'drehe']);
  assert.deepStrictEqual(r.ablauf.map(a => a[0]), ['0.tue.1', '0.tue.3', '0.tue.3.tue.1', '0.tue.3', '0.tue.3.tue.1']);
  assert.deepStrictEqual(r.fehler, []);
  const nur = lauf(prog(skript([B('fliege'), B('fliege')])));
  assert.deepStrictEqual([nur.ablauf.length, nur.ende.map(e => e.grund)], [0, ['fertig']], 'nur Unbekanntes: sofort fertig');
});

test('Fehler in der Welt: onFehler, Ende, keine Ausnahme nach außen', () => {
  const welt = Welt.create();
  welt.tue = () => { throw new Error('kaputt'); };
  const fehler = [], ende = [];
  const ip = LA.Interp.create(prog(skript([B('gehe', { n: 1 }), B('gehe', { n: 1 })])), welt, { automatisch: false, onFehler: f => fehler.push(f), onEnde: e => ende.push(e) });
  ip.start({ typ: 'start' });
  assert.doesNotThrow(() => ip.bisZumEnde());
  assert.strictEqual(fehler.length, 1);
  assert.deepStrictEqual(fehler[0].pfad, [0, 'tue', 0]);
  assert.deepStrictEqual(ende.map(e => e.grund), ['fehler']);
  assert.strictEqual(ip.zustand().status, 'fehler');
});

/* ---------- Steuerung: Schritt, Pause, Stopp, Zustand, Zeitgeber ---------- */
test('schritt, pause, weiter, stopp, zustand', () => {
  const welt = Welt.create(), ende = [];
  const ip = LA.Interp.create(prog(skript([B('gehe', { n: 1 }), B('gehe', { n: 1 }), B('gehe', { n: 1 })])), welt, { automatisch: false, onEnde: e => ende.push(e) });
  assert.strictEqual(ip.zustand().status, 'bereit');
  ip.start({ typ: 'start' });
  assert.deepStrictEqual(ip.zustand().aktiv.map(a => a.pfad), [[0, 'tue', 0]], 'nach dem Start: nächster Block bekannt');
  ip.pause();
  assert.strictEqual(ip.zustand().status, 'pausiert');
  ip.schritt();
  assert.deepStrictEqual([welt.figuren.pixel.y, ip.zustand().status, ip.zustand().takt], [2, 'pausiert', 1], 'Schritt-Lauf');
  ip.weiter();
  assert.strictEqual(ip.zustand().status, 'laeuft');
  ip.stopp();
  assert.deepStrictEqual([ip.zustand().status, ende.map(e => e.grund), welt.figuren.pixel.y], ['gestoppt', ['stopp'], 2]);
  ip.schritt();
  assert.strictEqual(welt.figuren.pixel.y, 2, 'nach dem Stopp passiert nichts mehr');
  ip.start({ typ: 'start' });
  ip.bisZumEnde();
  assert.strictEqual(welt.figuren.pixel.y, 5, 'neuer Start beginnt von vorn');
});

test('Start beendet laufende Skripte; leeres Programm ist sofort fertig', () => {
  const welt = Welt.create();
  const ip = LA.Interp.create(prog(skript([B('immer', {}, [B('drehe', { r: 'rechts' })])]), skript([B('gehe', { n: 1 })], { typ: 'knopf', name: 'A' })), welt, { automatisch: false });
  ip.start({ typ: 'start' }); ip.schritt(); ip.schritt();
  ip.start({ typ: 'knopf', name: 'A' });
  assert.strictEqual(ip.zustand().aktiv.length, 2, 'Knopf startet zusätzlich');
  ip.start({ typ: 'start' });
  assert.strictEqual(ip.zustand().aktiv.length, 1, 'Start beginnt neu');
  const ende = [];
  const leer = LA.Interp.create(LA.Programm.leer(), Welt.create(), { automatisch: false, onEnde: e => ende.push(e) });
  leer.start({ typ: 'start' });
  assert.deepStrictEqual([leer.zustand().status, ende.map(e => e.grund)], ['fertig', ['fertig']]);
});

test('Zeitgeber: läuft von selbst im eingestellten Takt, pausiert und stoppt', async () => {
  const welt = Welt.create();
  const ende = await new Promise(res => {
    const ip = LA.Interp.create(prog(skript([B('gehe', { n: 1 }), B('gehe', { n: 1 }), B('gehe', { n: 1 })])), welt, { taktMs: 5, onEnde: res });
    ip.start({ typ: 'start' });
  });
  assert.deepStrictEqual([ende.grund, welt.figuren.pixel.y], ['fertig', 4]);
  const w2 = Welt.create();
  const ip2 = LA.Interp.create(prog(skript([B('immer', {}, [B('drehe', { r: 'rechts' })])])), w2, { taktMs: () => 1, maxSchritte: Infinity });
  ip2.start({ typ: 'start' });
  await new Promise(r => setTimeout(r, 40));
  ip2.pause();
  const t = ip2.zustand().takt;
  assert.ok(t > 3, 'Takte gelaufen: ' + t);
  await new Promise(r => setTimeout(r, 30));
  assert.strictEqual(ip2.zustand().takt, t, 'pausiert: keine Takte');
  ip2.weiter();
  await new Promise(r => setTimeout(r, 30));
  ip2.stopp();
  const t2 = ip2.zustand().takt;
  assert.ok(t2 > t);
  await new Promise(r => setTimeout(r, 30));
  assert.strictEqual(ip2.zustand().takt, t2, 'gestoppt: keine Takte');
});

/* ---------- Abdeckung, Wiederholbarkeit, Zufallsprogramme ---------- */
function zufallsProgramm(rng, tiefe = 0) {
  const W = () => rng.pick([rng.int(0, 5), rng.int(0, 5), { z: rng.pick(['a', 'b', 'c']) }, { zufall: [rng.int(0, 4), rng.int(0, 4)] }, 'x', null, -3, 1e9, { z: { z: 'a' } }]);
  const name = () => rng.pick(['a', 'b', 'Wald', '']);
  const bed = () => rng.pick([{ t: 'frei', wo: rng.pick(['vorn', 'links', 'rechts', 'oben']) }, { t: 'beruehrt', was: rng.pick(['rand', 'pixel', 'b', 'nix']) }, { t: 'muenze' },
    { t: 'zaehler', z: rng.pick(['a', 'b']), op: rng.pick(['=', '<', '>', '!']), n: W() }, { t: 'und' }, null]);
  const liste = () => Array.from({ length: rng.int(0, tiefe > 2 ? 2 : 5) }, () => block());
  const block = () => {
    const art = rng.int(0, 21);
    switch (art) {
      case 0: return B('gehe', { n: W() });
      case 1: return B('gehenach', rng.chance(0.5) ? { r: rng.pick(['oben', 'unten', 'links', 'rechts']), n: W() } : { r: 'oben' });
      case 2: return B('drehe', { r: rng.pick(['links', 'rechts', 'rechts', 'quer']) });
      case 3: return B('gehezu', { x: W(), y: W() });
      case 4: return B('sage', { text: rng.pick(['Hallo', '', 12, null, 'x'.repeat(60)]) });
      case 5: return B('ton', { ton: rng.pick(['c', 'g', 'c2', 'z']) });
      case 6: return B('warte', { n: W() });
      case 7: return B('zeige');
      case 8: return B('verstecke');
      case 9: return tiefe < 4 ? B('wiederhole', { n: W() }, liste()) : B('drehe', { r: 'links' });
      case 10: return tiefe < 4 && rng.chance(0.3) ? B('immer', {}, liste()) : B('gehe', { n: 1 });
      case 11: return B('sende', { name: name() });
      case 12: return B('szene', { name: name() });
      case 13: return tiefe < 4 ? B('falls', { bed: bed() }, liste(), rng.chance(0.5) ? liste() : undefined) : B('zeige');
      case 14: return tiefe < 4 ? B('bis', { bed: bed() }, liste()) : B('zeige');
      case 15: return B('setze', { z: rng.pick(['a', 'b', 'c']), n: W() });
      case 16: return B('aendere', { z: rng.pick(['a', 'b']), n: W() });
      case 17: return { b: 'unbekannt' + rng.int(1, 3), tue: liste() };
      case 18: return rng.pick([null, 7, 'gehe', { tue: 'x' }]);
      case 19: return B('wiederhole', { n: W(), tue: rng.chance(0.5) ? 'kaputt' : undefined });
      default: return B('gehe', { n: rng.int(1, 3) });
    }
  };
  if (tiefe) return liste();
  tiefe = 1;
  const wenn = () => rng.pick([{ typ: 'start' }, { typ: 'start' }, { typ: 'nachricht', name: name() }, { typ: 'knopf', name: 'a' }, { typ: 'szene', name: 'Wald' }, { typ: 'taste', richtung: 'oben' }, { typ: 'angetippt' }, { typ: 'quatsch' }, null]);
  return { v: rng.pick([1, 1, 1, undefined, 2]), skripte: Array.from({ length: rng.int(1, 4) }, () => ({ wenn: wenn(), tue: liste() })) };
}

function spiele(p, seed) {
  const welt = Welt.create({ b: 6, h: 6, waende: [[2, 2, 2, 3], [3, 3, 4, 3]], figuren: { pixel: { x: 3, y: 3, r: 'oben' }, b: { x: 4, y: 4, r: 'links' } } });
  welt.tue = (orig => (name, args, ctx) => orig.call(welt, name, args, ctx || {}))(welt.tue);
  const spur = [];
  const ip = LA.Interp.create(p, welt, { automatisch: false, seed, maxSchritte: 300,
    onSchritt: s => spur.push(s.takt + ':' + s.aktiv.map(a => a.pfad.join('.')).join('|')), onEnde: e => spur.push('ende:' + e.grund), onFehler: f => { throw new Error('onFehler: ' + f.fehler); } });
  ip.start({ typ: 'start' });
  for (let i = 0; i < 40; i++) ip.schritt();
  ip.start({ typ: 'knopf', name: 'a' });
  ip.start({ typ: 'angetippt' });
  ip.bisZumEnde();
  return { spur: spur.join(' '), log: JSON.stringify(welt.log), zaehler: ip.zustand().zaehler };
}

test('1000 zufällige Programme (auch kaputte) laufen ohne Ausnahme und sind wiederholbar', () => {
  const rng = LA.rng.mulberry32(2026);
  let takte = 0, gestoppt = 0;
  for (let i = 0; i < 1000; i++) {
    const p = zufallsProgramm(rng);
    const roh = JSON.stringify(p);
    let a;
    try { a = spiele(p, i); } catch (e) { throw new Error('Programm ' + i + ': ' + e.message + '\n' + roh); }
    assert.strictEqual(JSON.stringify(p), roh, 'Interpreter verändert das Programm nicht');
    const b = spiele(JSON.parse(roh), i);
    assert.deepStrictEqual(b, a, 'Programm ' + i + ' ist wiederholbar');
    for (const z of Object.values(a.zaehler)) assert.ok(Number.isInteger(z) && Math.abs(z) <= 9999);
    takte += (a.spur.match(/\d+:/g) || []).length;
    if (/ende:welt/.test(a.spur)) gestoppt++;
    LA.Programm.pruefe(p);                                           // Prüfung wirft nie
    LA.Programm.laden(roh);
  }
  assert.ok(takte > 20000, 'die Programme tun etwas (' + takte + ' Takte)');
  assert.ok(gestoppt > 10, 'einige laufen gegen eine Wand (' + gestoppt + ')');
});

test('Abdeckung: jeder Block der Stufen 1–6, jede Bedingung und jedes Ereignis ist getestet', () => {
  for (const id of Object.keys(LA.Programm.BLOECKE)) assert.ok(BENUTZT.b.has(id), 'Block ohne Test: ' + id);
  for (const id of ['frei', 'beruehrt']) BENUTZT.bed.add(id);                     // in den Tests oben über die Test-Welt geprüft
  for (const id of Object.keys(LA.Programm.BEDINGUNGEN)) assert.ok(BENUTZT.bed.has(id), 'Bedingung ohne Test: ' + id);
  for (const id of Object.keys(LA.Programm.EREIGNISSE)) assert.ok(BENUTZT.wenn.has(id), 'Ereignis ohne Test: ' + id);
});

test('kein eval, keine Funktion aus Text, kein Math.random', () => {
  for (const f of ['programm.js', 'interp.js']) {
    const src = fs.readFileSync(path.join(ROOT, 'core', 'components', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.ok(!/\beval\s*\(|\bFunction\s*\(|new\s+Function|Math\.random/.test(src), f);
  }
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); n++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n' + (e.stack || e)); process.exitCode = 1; }
  }
  console.log(process.exitCode ? `${tests.length - n} von ${tests.length} Tests fehlgeschlagen (Interpreter).` : `${n} Tests bestanden (Interpreter).`);
})();
