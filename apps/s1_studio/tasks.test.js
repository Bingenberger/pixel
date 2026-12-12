/* Logik-Tests des Studios: node apps/s1_studio/tasks.test.js
   Auftragskarten (je Stufe mindestens sechs, alle drei Arten, Projekte gültig und in ihrer Stufe), Vorhersagen stimmen mit dem Lauf
   überein, Aufträge sind am Anfang offen und mit einer Musterlösung geschafft, Freischaltung, Inhaltsverzeichnis, Texte. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json'));
globalThis.LA_DATA = { manifest, texts, assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/buehne.js']
  .forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app, Bu = LA.Buehne;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const B = (b, f, tue) => Object.assign({ b }, f, tue ? { tue } : {});
const setze = (p, bild, tue) => { p.figuren.find(f => f.bild === bild).programm = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] }; };
const neueFigur = (p, bild, x, y, tue) => { const f = Bu.figur(p, bild); f.start = { x, y, r: 'rechts' }; f.programm = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] }; };

/* Musterlösungen der Verändern- und Erfinden-Karten (unabhängig von den Prüfungen formuliert) */
const LOESUNG = {
  s1c: p => setze(p, 'pixel', [B('gehe', { n: 3 }), B('gehe', { n: 3 }), B('sage', { text: 'Juhu!' }), B('ton', { ton: 'c' })]),
  s1d: p => setze(p, 'pixel', ['c', 'd', 'e', 'f', 'g'].flatMap(t => [B('ton', { ton: t }), B('warte', { n: 1 })])),
  s1e: p => { setze(p, 'katze', [B('sage', { text: 'Hallo!' })]); neueFigur(p, 'hund', 10, 4, [B('warte', { n: 1 }), B('sage', { text: 'Guten Tag!' })]); p.karte.erledigt.push(2); },
  s1f: p => { neueFigur(p, 'maus', 3, 3, [B('verstecke'), B('gehezu', { x: 12, y: 8 }), B('zeige'), B('sage', { text: 'Hier!' })]); p.karte.erledigt.push(2); },
  s2c: p => setze(p, 'pixel', [B('wiederhole', { n: 3 }, [B('ton', { ton: 'c' }), B('warte', { n: 1 }), B('ton', { ton: 'g' }), B('warte', { n: 1 })])]),
  s2d: p => setze(p, 'pixel', [B('wiederhole', { n: 5 }, [B('gehe', { n: 1 }), B('drehe', { r: 'links' }), B('gehe', { n: 1 }), B('drehe', { r: 'rechts' })]), B('sage', { text: 'Geschafft!' })]),
  s2e: p => { neueFigur(p, 'katze', 4, 4, [B('wiederhole', { n: 4 }, [B('drehe', { r: 'rechts' }), B('ton', { ton: 'e' })])]); neueFigur(p, 'hund', 10, 4, [B('immer', {}, [B('drehe', { r: 'links' })])]); },
  s2f: p => { setze(p, 'hase', [B('immer', {}, [B('gehe', { n: 4 }), B('drehe', { r: 'links' })])]); p.karte.erledigt.push(2); }
};

test('Auftragskarten: je Stufe mindestens sechs, alle drei Arten, eindeutige ids, Texte vollständig', () => {
  assert.deepStrictEqual(A.STUFEN, [1, 2]);
  for (const s of A.STUFEN) {
    const k = A.KARTEN.filter(x => x.stufe === s);
    assert.ok(k.length >= 6, 'Stufe ' + s);
    assert.deepStrictEqual([...new Set(k.map(x => x.art))].sort(), ['ausprobieren', 'erfinden', 'veraendern']);
  }
  assert.strictEqual(new Set(A.KARTEN.map(k => k.id)).size, A.KARTEN.length);
  for (const k of A.KARTEN) {
    const keys = ['titel', 'text'].concat(k.frage ? ['frage', ...Array.from({ length: k.frage.n }, (_, i) => 'a' + i)] : [], (k.auftraege || []).map((_, i) => String(i)));
    for (const key of keys) assert.ok(typeof texts['karte.' + k.id + '.' + key] === 'string', 'Text fehlt: karte.' + k.id + '.' + key);
    assert.ok(k.frage || (k.auftraege && k.auftraege.length >= 2 && k.auftraege.length <= 3), k.id);
    if (k.art === 'erfinden') assert.ok(k.heft, k.id + ': Verweis auf den Planungsbogen');
  }
});

test('Kartenprojekte sind gültig, bleiben in ihrer Stufe und ändern die Vorlage nicht', () => {
  for (const k of A.KARTEN) {
    const p = A.karteProjekt(k.id);
    assert.deepStrictEqual(Bu.pruefe(JSON.parse(JSON.stringify(p))).projekt, p, k.id);
    for (const f of p.figuren) assert.deepStrictEqual(LA.Programm.pruefe(f.programm, { stufe: k.stufe }), [], k.id);
    p.figuren.forEach(f => { f.start.x = 1; });
    assert.notStrictEqual(A.karteProjekt(k.id).figuren.map(f => f.start.x).join(), p.figuren.map(f => f.start.x).join() || 'x', k.id);
  }
  assert.strictEqual(A.karteProjekt('gibtsnicht'), null);
});

test('Ausprobieren: die richtige Vorhersage stimmt mit dem Lauf überein', () => {
  const sim = id => Bu.simulate(A.karteProjekt(id), { maxSchritte: 2000 });
  let s = sim('s1a');
  assert.ok(s.zustand.figuren.f1.x > 3 && s.zustand.figuren.f1.y === 6, 's1a: nach rechts');
  s = sim('s1b');
  assert.strictEqual(s.verlauf.find(e => e.t === 'sage').figur, 'f1', 's1b: die Katze spricht zuerst');
  s = sim('s2a');
  assert.deepStrictEqual([s.zustand.figuren.f1.x, s.zustand.figuren.f1.y], [6, 4], 's2a: wieder am Start');
  s = sim('s2b');
  assert.strictEqual(s.ende.grund, 'grenze', 's2b: hört nicht von selbst auf');
  assert.ok(!s.verlauf.some(e => e.t === 'rand'), 's2b: stößt nie an den Rand');
  const ri = A.KARTEN.filter(x => x.frage).map(k => k.frage.richtig);
  assert.ok(new Set(ri).size > 1, 'die richtige Antwort steht nicht immer an derselben Stelle');
  assert.strictEqual(texts['karte.s1a.a' + A.karte('s1a').frage.richtig], 'nach rechts');
  assert.strictEqual(texts['karte.s1b.a' + A.karte('s1b').frage.richtig], 'die Katze');
  assert.strictEqual(texts['karte.s2a.a' + A.karte('s2a').frage.richtig], 'wieder am Start');
  assert.ok(texts['karte.s2b.a' + A.karte('s2b').frage.richtig].includes('Stopp'));
});

test('Verändern und Erfinden: am Anfang offen, mit Musterlösung geschafft (D7: geprüft wird das Ergebnis)', () => {
  for (const k of A.KARTEN.filter(x => x.auftraege)) {
    const p = A.karteProjekt(k.id);
    const vorher = A.pruefeKarte(p);
    assert.strictEqual(vorher.length, k.auftraege.length);
    assert.ok(vorher.some(x => x !== true), k.id + ': nicht schon am Anfang geschafft');
    assert.ok(LOESUNG[k.id], 'Musterlösung fehlt: ' + k.id);
    LOESUNG[k.id](p);
    assert.ok(Bu.pruefe(p).projekt, k.id);
    const nachher = A.pruefeKarte(p);
    assert.ok(nachher.every(x => x === true), k.id + ': ' + JSON.stringify(nachher));
    k.auftraege.forEach((fn, i) => { if (!fn) assert.strictEqual(A.pruefeKarte(Object.assign(A.karteProjekt(k.id)))[i], null, k.id + ': selbst abhaken'); });
  }
});

test('Andere Lösungswege zählen auch; geschaffte Aufträge bleiben abgehakt', () => {
  const p = A.karteProjekt('s1c');
  setze(p, 'pixel', [B('gehenach', { r: 'rechts', n: 6 }), B('sage', { text: 'JUHU, geschafft' })]);
  const r = A.pruefeKarte(p);
  assert.deepStrictEqual(r, [true, true, false]);
  p.karte.erledigt = [0, 1];
  setze(p, 'pixel', []);
  assert.deepStrictEqual(A.pruefeKarte(p), [true, true, false]);
  const q = A.karteProjekt('s2d');
  setze(q, 'pixel', [B('wiederhole', { n: 5 }, [B('gehenach', { r: 'rechts' }), B('gehenach', { r: 'oben' })])]);
  assert.strictEqual(A.pruefeKarte(q)[0], true, 'Treppe mit gehe nach');
});

test('Freischaltung: Stufe 2 erst, wenn alle Karten der Stufe 1 geschafft sind', () => {
  const idx = A.leseIndex(null);
  assert.deepStrictEqual(A.freiStufen(idx), [1]);
  const s1 = A.KARTEN.filter(k => k.stufe === 1);
  s1.slice(0, -1).forEach(k => { idx.karten[k.id] = 1; });
  assert.deepStrictEqual(A.freiStufen(idx), [1]);
  idx.karten[s1[s1.length - 1].id] = 1;
  assert.deepStrictEqual(A.freiStufen(idx), [1, 2]);
  assert.strictEqual(A.anteil(idx), s1.length / A.KARTEN.length);
});

test('Inhaltsverzeichnis: robust gegen fremde Daten, höchstens 12 Projekte', () => {
  assert.deepStrictEqual(A.leseIndex(undefined), { liste: [], karten: {}, n: 1 });
  const r = A.leseIndex({ liste: ['1', 2, '3', ...Array.from({ length: 20 }, (_, i) => 'x' + i)], karten: { s1a: 1, fremd: 1, s1b: 0 }, n: 'x' });
  assert.strictEqual(r.liste.length, A.MAX_PROJEKTE);
  assert.ok(r.liste.every(x => typeof x === 'string'));
  assert.deepStrictEqual(r.karten, { s1a: 1 });
  assert.strictEqual(r.n, 13);
});

test('Dateiname: Titel ohne verbotene Zeichen, Endung .codingprojekt', () => {
  assert.strictEqual(A.dateiName('Mein Zoo'), 'Mein Zoo.codingprojekt');
  assert.strictEqual(A.dateiName('a/b:c*?'), 'abc.codingprojekt');
  assert.strictEqual(A.dateiName('///'), 'Mein Projekt.codingprojekt');
});

test('Kindertexte: keine verbotenen Wörter, Platzhalter nur bekannte Namen', () => {
  const app = require('./texts.json');
  for (const [k, v] of Object.entries(app)) {
    const s = JSON.stringify(v);
    assert.ok(!/\b(code|bug|sprite|loop|script)\b/i.test(s), k);
    assert.ok(!/Pixel (er|sie)\b|\b(er|sie) (geht|sagt|spielt)\b/.test(s), k + ': Pixel ist geschlechtsneutral');
    for (const m of s.matchAll(/\{(\w+)/g)) assert.ok(['n', 'max', 'titel', 'name', 'x', 'y', 's', 'a', 'k', 'alle', 'f', 'b'].includes(m[1]), k + ': ' + m[1]);
  }
  assert.ok(manifest.modes.length === 1 && manifest.modes[0].free && manifest.modes[0].projekte);
});

console.log(`${n} Tests bestanden (s1_studio).`);
