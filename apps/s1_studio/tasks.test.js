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
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/buehne.js', 'components/spieler.js']
  .forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app, Bu = LA.Buehne;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const B = (b, f, tue) => Object.assign({ b }, f, tue ? { tue } : {});
const setze = (p, bild, tue) => { p.figuren.find(f => f.bild === bild).programm = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] }; };
const neueFigur = (p, bild, x, y, tue) => { const f = Bu.figur(p, bild); f.start = { x, y, r: 'rechts' }; f.programm = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] }; return f; };
const T = (wenn, tue) => ({ wenn, tue });
const W = { start: { typ: 'start' }, tipp: { typ: 'angetippt' }, knopf: name => ({ typ: 'knopf', name }), taste: richtung => ({ typ: 'taste', richtung }), szene: name => ({ typ: 'szene', name }) };
const wer = (p, x) => p.figuren.find(f => f.bild === x || f.name === x);
const teile = (p, x, ...sk) => { wer(p, x).programm = { v: 1, skripte: sk }; };
const dazu = (p, x, ...sk) => { wer(p, x).programm.skripte.push(...sk); };
const falls = (bed, tue, sonst) => Object.assign({ b: 'falls', bed, tue }, sonst ? { sonst } : {});

/* Musterlösungen der Verändern- und Erfinden-Karten (unabhängig von den Prüfungen formuliert) */
const LOESUNG = {
  s1c: p => setze(p, 'pixel', [B('gehe', { n: 3 }), B('gehe', { n: 3 }), B('sage', { text: 'Juhu!' }), B('ton', { ton: 'c' })]),
  s1d: p => setze(p, 'pixel', ['c', 'd', 'e', 'f', 'g'].flatMap(t => [B('ton', { ton: t }), B('warte', { n: 1 })])),
  s1e: p => { setze(p, 'katze', [B('sage', { text: 'Hallo!' })]); neueFigur(p, 'hund', 10, 4, [B('warte', { n: 1 }), B('sage', { text: 'Guten Tag!' })]); p.karte.erledigt.push(2); },
  s1f: p => { neueFigur(p, 'maus', 3, 3, [B('verstecke'), B('gehezu', { x: 12, y: 8 }), B('zeige'), B('sage', { text: 'Hier!' })]); p.karte.erledigt.push(2); },
  s2c: p => setze(p, 'pixel', [B('wiederhole', { n: 3 }, [B('ton', { ton: 'c' }), B('warte', { n: 1 }), B('ton', { ton: 'g' }), B('warte', { n: 1 })])]),
  s2d: p => setze(p, 'pixel', [B('wiederhole', { n: 5 }, [B('gehe', { n: 1 }), B('drehe', { r: 'links' }), B('gehe', { n: 1 }), B('drehe', { r: 'rechts' })]), B('sage', { text: 'Geschafft!' })]),
  s2e: p => { neueFigur(p, 'katze', 4, 4, [B('wiederhole', { n: 4 }, [B('drehe', { r: 'rechts' }), B('ton', { ton: 'e' })])]); neueFigur(p, 'hund', 10, 4, [B('immer', {}, [B('drehe', { r: 'links' })])]); },
  s2f: p => { setze(p, 'hase', [B('immer', {}, [B('gehe', { n: 4 }), B('drehe', { r: 'links' })])]); p.karte.erledigt.push(2); },
  // Stufe 3
  s3c: p => {
    dazu(p, 'katze'); wer(p, 'katze').programm.skripte[0].tue.push(B('sage', { text: 'Miau!' }));
    dazu(p, 'hund', T({ typ: 'nachricht', name: 'singen' }, [B('ton', { ton: 'a' })]));
    const f = Bu.figur(p, 'frosch'); f.start = { x: 13, y: 6, r: 'links' }; f.programm = { v: 1, skripte: [T(W.tipp, [B('ton', { ton: 'c2' })])] };
  },
  s3d: p => teile(p, 'pixel', ...['oben', 'rechts', 'unten', 'links'].map(r => T(W.taste(r), [B('gehenach', { r }), B('ton', { ton: 'e' })]))),
  s3e: p => {
    p.szenen.push({ name: 'Nacht', hintergrund: 'nacht' });
    teile(p, 'eule', T(W.start, [B('sage', { text: 'Es wird Nacht …' }), B('warte', { n: 1 }), B('szene', { name: 'Nacht' })]), T(W.szene('Nacht'), [B('sage', { text: 'Uhu!' })]));
    p.karte.erledigt.push(2);
  },
  s3f: p => { const k = Bu.knopf(p, 'Musik'); k.programm = { v: 1, skripte: [T(W.tipp, [B('ton', { ton: 'c' }), B('ton', { ton: 'e' })])] }; p.karte.erledigt.push(2); },
  // Stufe 4
  s4c: p => {
    const ball = wer(p, 'ball'), immer = ball.programm.skripte[0].tue[0];
    immer.tue[0].n = 2;
    immer.tue[2].tue.push(B('ton', { ton: 'c' }), B('szene', { name: 'Gewonnen' }));
  },
  s4d: p => setze(p, 'pixel', [B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })]), B('sage', { text: 'Geschafft!' }),
    B('drehe', { r: 'rechts' }), B('drehe', { r: 'rechts' }), B('gehe', { n: 1 }), B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })])]),
  s4e: p => {
    teile(p, 'pixel', ...['oben', 'unten'].map(r => T(W.taste(r), [B('gehenach', { r })])));
    neueFigur(p, 'maus', 10, 3, [B('immer', {}, [B('gehe', { n: 1 }), falls({ t: 'beruehrt', was: 'f1' }, [B('sage', { text: 'Hab dich!' })])])]);
    p.karte.erledigt.push(2);
  },
  s4f: p => { neueFigur(p, 'fuchs', 5, 5, [falls({ t: 'muenze' }, [B('sage', { text: 'Ich finde einen Schatz!' })], [B('sage', { text: 'Oh, nur Steine.' })])]); p.karte.erledigt.push(2); },
  // Stufe 5
  s5c: p => {
    const k = Bu.knopf(p, '−1'); k.programm = { v: 1, skripte: [T(W.tipp, [B('aendere', { z: 'Anzahl', n: -1 })])] };
    dazu(p, 'pixel', T(W.knopf('+1'), [falls({ t: 'zaehler', z: 'Anzahl', op: '=', n: 10 }, [B('sage', { text: 'Zehn!' })])]));
  },
  s5d: p => {
    const sk = wer(p, 'ball').programm.skripte[0];
    sk.tue[0].n = 2;
    sk.tue.push(falls({ t: 'zaehler', z: 'Punkte', op: '>', n: 9 }, [B('sage', { text: 'Gewonnen!' })]));
  },
  s5e: p => { const k = Bu.knopf(p, 'Tor!'); k.programm = { v: 1, skripte: [T(W.tipp, [B('aendere', { z: 'Tore', n: 1 })])] }; p.karte.erledigt.push(2); },
  s5f: p => {
    neueFigur(p, 'frosch', 3, 3, [B('setze', { z: 'Sprünge', n: { zufall: [1, 5] } }), falls({ t: 'zaehler', z: 'Sprünge', op: '>', n: 3 }, [B('sage', { text: 'Weit!' })])]);
    p.karte.erledigt.push(2);
  },
  // Stufe 6
  s6c: p => {
    const tue = wer(p, 'pixel').programm.skripte[0].tue;
    tue.splice(4, 0, B('frage', { text: 'Wie viel ist 5 + 5?' }),
      falls({ t: 'antwort', text: '10' }, [B('aendere', { z: 'Punkte', n: 1 })], [B('sage', { text: 'Leider falsch.' })]),
      falls({ t: 'zaehler', z: 'Punkte', op: '=', n: 2 }, [B('sage', { text: 'Super!' })]));
  },
  s6d: p => {
    dazu(p, 'pixel', T(W.knopf('Würfeln'), [B('warte', { n: 1 }), falls({ t: 'zaehler', z: 'Würfel', op: '=', n: 6 }, [B('sage', { text: 'Juhu, eine 6!' })], [B('sage', { text: '' })])]));
    const zwei = Bu.textfeld(p, 'Augen 2', '?'); zwei.start = { x: 8, y: 9, r: 'rechts' };
    wer(p, 'Würfeln').programm.skripte[0].tue.push(B('setze', { z: 'Zweiter', n: { zufall: [1, 6] } }), B('setzetext', { feld: 'Augen 2', text: { z: 'Zweiter' } }));
  },
  s6e: p => {
    setze(p, 'eule', [B('setze', { z: 'Punkte', n: 0 }), ...[['Wie viele Beine hat eine Spinne?', '8'], ['Wie heißt unsere Schule?', 'GGS Niederkassel'], ['Was ist 2 + 2?', '4']]
      .flatMap(([f, a]) => [B('frage', { text: f }), falls({ t: 'antwort', text: a }, [B('aendere', { z: 'Punkte', n: 1 })])])]);
    p.karte.erledigt.push(2);
  },
  s6f: p => {
    Bu.textfeld(p, 'Gruß', '');
    const k = Bu.knopf(p, 'Morgen'); k.start = { x: 2, y: 8, r: 'rechts' };
    k.programm = { v: 1, skripte: [T(W.tipp, [B('setzetext', { feld: 'Gruß', text: 'Guten Morgen!' })])] };
    p.karte.erledigt.push(2);
  }
};

test('Auftragskarten: je Stufe mindestens sechs, alle drei Arten, eindeutige ids, Texte vollständig', () => {
  assert.deepStrictEqual(A.STUFEN, [1, 2, 3, 4, 5, 6]);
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
  // Stufen 3 bis 6: der Lauf mit den Eingaben, die die Karte nennt
  const L = (id, ereignisse, antworten) => { const p = A.karteProjekt(id); return [p, Bu.simulate(p, { maxSchritte: 2000, ereignisse: typeof ereignisse === 'function' ? ereignisse(p) : ereignisse, antworten })]; };
  let [p3, r] = L('s3a', p => [W.start, ...Bu.antippen(p, 'f1')]);
  assert.ok(!r.abschnitte[0].verlauf.length && r.abschnitte[1].verlauf.some(e => e.t === 'sage' && e.text === 'Miau!'), 's3a: erst beim Antippen');
  [p3, r] = L('s3b', [W.start]);
  const los = r.verlauf.findIndex(e => e.t === 'schritt' && e.figur === 'f2'), sagt = r.verlauf.findIndex(e => e.t === 'sage' && e.figur === 'f1');
  assert.ok(los > sagt && sagt >= 0, 's3b: der Hund läuft nach der Nachricht');
  const muenze = new Set(Array.from({ length: 12 }, (_, i) => Bu.simulate(A.karteProjekt('s4a'), { seed: i + 1 }).zustand.figuren.f1.sagt));
  assert.deepStrictEqual([...muenze].sort(), ['Kopf!', 'Zahl!'], 's4a: mal Kopf, mal Zahl (Startwert je Lauf)');
  [p3, r] = L('s4b', [W.start]);
  assert.ok(r.verlauf.some(e => e.t === 'drehe') && !r.verlauf.some(e => e.t === 'rand'), 's4b: kehrt am Rand um, stößt nie an');
  [p3, r] = L('s5a', [W.start]);
  assert.strictEqual(r.zustand.zaehler.Schritte, 5, 's5a');
  [p3, r] = L('s5b', p => [W.start, ...[1, 2, 3, 4].flatMap(() => Bu.antippen(p, 'f1'))]);
  assert.deepStrictEqual(r.abschnitte.map(a => a.verlauf.some(e => e.t === 'sage')), [false, false, false, true, false], 's5b: beim dritten Antippen');
  [p3, r] = L('s6a', [W.start], ['Mia']);
  assert.strictEqual(r.zustand.figuren.f1.sagt, 'Schöner Name!', 's6a');
  [p3, r] = L('s6b', p => [W.start, ...Bu.antippen(p, 'f1')]);
  assert.strictEqual(r.zustand.figuren.f2.text, 'Hallo!', 's6b');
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

test('Beispielprojekte Quiz, Klick-Spiel, Fang-Spiel, Würfel-App und Zähl-App liegen als Karten vor und laufen', () => {
  const bsp = A.KARTEN.filter(k => k.beispiel);
  assert.deepStrictEqual(bsp.map(k => k.beispiel).sort(), ['fang', 'klick', 'quiz', 'wuerfel', 'zaehl']);
  for (const k of bsp) {
    const p = A.karteProjekt(k.id);
    const tipps = p.figuren.flatMap(f => Bu.antippen(p, f.id));
    const r = Bu.simulate(p, { maxSchritte: 300, ereignisse: [W.start, ...tipps, W.taste('oben'), W.taste('rechts')], antworten: ['7'] });
    assert.ok(r.verlauf.length >= 3, k.id + ': es passiert etwas (' + r.verlauf.length + ')');
    assert.ok(r.abschnitte.every(a => a.ende.grund !== 'fehler'), k.id);
  }
  const quiz = Bu.simulate(A.karteProjekt('s6c'), { antworten: ['7'] });
  assert.deepStrictEqual([quiz.zustand.zaehler.Punkte, quiz.zustand.figuren.f2.text], [1, '1'], 'Quiz: Punkt und Anzeige');
  const zp = A.karteProjekt('s5c'), plus = Bu.antippen(zp, 'f1');
  assert.strictEqual(Bu.simulate(zp, { ereignisse: [W.start, ...plus, ...plus, ...plus] }).zustand.zaehler.Anzahl, 3, 'Zähl-App zählt');
  const wp = A.karteProjekt('s6d'), wuerfe = Bu.simulate(wp, { ereignisse: [W.start, ...Array.from({ length: 30 }, () => Bu.antippen(wp, 'f1')).flat()] });
  assert.deepStrictEqual([...new Set(wuerfe.verlauf.filter(e => e.t === 'text').map(e => e.text))].sort(), ['1', '2', '3', '4', '5', '6'], 'Würfel-App: alle Augen');
});

test('Hilfen: Zähler und Nachrichten im Projekt, wartet auf Eingaben', () => {
  assert.deepStrictEqual(A.zaehlerIn(A.karteProjekt('s6d')), ['Würfel']);
  assert.deepStrictEqual(A.karteProjekt('s6c').zaehler, ['Punkte']);
  assert.deepStrictEqual(A.nachrichtenIn(A.karteProjekt('s3c')), ['singen']);
  assert.deepStrictEqual(['s1a', 's3a', 's3d', 's6a', 's6b'].map(id => A.wartetAufEingabe(A.karteProjekt(id))), [false, true, true, false, true]);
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
  for (const k of A.KARTEN.filter(x => x.stufe <= 4)) idx.karten[k.id] = 1;
  assert.deepStrictEqual(A.freiStufen(idx), [1, 2, 3, 4, 5], 'Stufe für Stufe');
  for (const k of A.KARTEN) idx.karten[k.id] = 1;
  assert.deepStrictEqual(A.freiStufen(idx), [1, 2, 3, 4, 5, 6]);
});

test('Inhaltsverzeichnis: robust gegen fremde Daten, höchstens 12 Projekte', () => {
  assert.deepStrictEqual(A.leseIndex(undefined), { liste: [], karten: {}, n: 1, gelaufen: {} });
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

/* ---------- Auftrag 16: Bausteine-Nachweis, Vorgaben ---------- */
test('Inhaltsverzeichnis: „gelaufen“ nur für Projekte der Liste', () => {
  const r = A.leseIndex({ liste: ['1', '2'], karten: {}, n: 3, gelaufen: { 1: 1, 2: 0, 9: 1, x: 'ja' } });
  assert.deepStrictEqual(r.gelaufen, { 1: 1 });
  assert.deepStrictEqual(A.leseIndex({ liste: ['1'], gelaufen: 'kaputt' }).gelaufen, {});
  assert.deepStrictEqual(A.leseIndex({ liste: ['1', '2'], vorgabe: { k: 'karte:s3c', id: '2' } }).vorgabe, { k: 'karte:s3c', id: '2' }, 'Projekt aus der Vorgabe');
  assert.ok(!('vorgabe' in A.leseIndex({ liste: ['1'], vorgabe: { k: 'karte:s3c', id: '7' } })), 'gelöschtes Projekt');
  assert.ok(!('vorgabe' in A.leseIndex({ liste: ['1'], vorgabe: 'x' })));
});

test('Bausteine-Nachweis: Reihenfolge, Wiederholung, Ereignisse, Entscheidung, Zähler', () => {
  assert.deepStrictEqual(A.BAUSTEINE, ['reihenfolge', 'wiederholung', 'ereignisse', 'entscheidung', 'zaehler']);
  const p = Bu.neu('Test', 6);
  Bu.figur(p, 'pixel');
  const leer = A.bausteine(p);
  assert.deepStrictEqual(leer, { reihenfolge: false, wiederholung: false, ereignisse: false, entscheidung: false, zaehler: false }, 'leeres Projekt');
  setze(p, 'pixel', [B('gehe', { n: 1 })]);
  assert.strictEqual(A.bausteine(p).reihenfolge, false, 'ein Block ist noch keine Reihenfolge');
  setze(p, 'pixel', [B('gehe', { n: 1 }), B('sage', { text: 'Hallo' })]);
  assert.deepStrictEqual(A.bausteine(p), Object.assign({}, leer, { reihenfolge: true }));
  setze(p, 'pixel', [B('wiederhole', { n: 2 }, [B('gehe', { n: 1 }), B('drehe', { r: 'links' })])]);
  assert.deepStrictEqual(A.bausteine(p), Object.assign({}, leer, { reihenfolge: true, wiederholung: true }), 'Reihenfolge auch in der Klammer');
  setze(p, 'pixel', [B('immer', {}, [B('gehe', { n: 1 })])]);
  assert.strictEqual(A.bausteine(p).wiederholung, true, 'wiederhole immer');
  // Ereignisse: ein Programmteil, der nicht mit Start beginnt, und Blöcke hat
  teile(p, 'pixel', T(W.start, []), T(W.tipp, []));
  assert.strictEqual(A.bausteine(p).ereignisse, false, 'leerer Programmteil zählt nicht');
  teile(p, 'pixel', T(W.tipp, [B('sage', { text: 'Au' })]));
  assert.strictEqual(A.bausteine(p).ereignisse, true);
  teile(p, 'pixel', T(W.start, [falls({ t: 'muenze' }, [B('gehe', { n: 1 })])]));
  assert.strictEqual(A.bausteine(p).entscheidung, true, 'falls');
  teile(p, 'pixel', T(W.start, [B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })])]));
  const bis = A.bausteine(p);
  assert.ok(bis.entscheidung && bis.wiederholung, '„wiederhole bis“ zählt zu beiden');
  teile(p, 'pixel', T(W.start, [B('aendere', { z: 'Punkte', n: 1 })]));
  assert.strictEqual(A.bausteine(p).zaehler, true, 'ändere Zähler');
  teile(p, 'pixel', T(W.start, [falls({ t: 'zaehler', z: 'Punkte', op: '>', n: 2 }, [B('sage', { text: 'Gut' })])]));
  assert.strictEqual(A.bausteine(p).zaehler, true, 'Zähler in einer Bedingung');
  // Beispielprojekte
  const quiz = A.karteProjekt('s6c');
  assert.deepStrictEqual(A.BAUSTEINE.filter(k => A.bausteine(quiz)[k]), ['reihenfolge', 'entscheidung', 'zaehler']);
  const fang = A.bausteine(A.karteProjekt('s4c'));
  assert.ok(fang.wiederholung && fang.ereignisse && fang.entscheidung);
});

test('Nachweis je Projekt: Titel, Stufe, Bausteine, gelaufen; kaputte Projekte fallen weg', () => {
  const p1 = A.karteProjekt('s5c'), p2 = Bu.neu('Leer', 2);
  const daten = { studio: { liste: ['2', '1', '3'], karten: { s1a: 1 }, n: 4, gelaufen: { 1: 1 } }, 'p:1': p1, 'p:2': p2, 'p:3': { kaputt: true } };
  const n = A.nachweis(daten);
  assert.deepStrictEqual(n.projekte.map(x => [x.id, x.titel, x.stufe, x.gelaufen]), [['2', 'Leer', 2, false], ['1', p1.titel, 5, true]]);
  assert.deepStrictEqual(n.projekte[1].bausteine, A.BAUSTEINE.filter(k => A.bausteine(p1)[k]));
  assert.strictEqual(n.karten, 1);
  assert.deepStrictEqual(A.nachweis(undefined), { projekte: [], karten: 0 });
});

test('SCORM: Nachweis kompakt (unter 1500 Zeichen auch bei 12 langen Titeln)', () => {
  const daten = { studio: { liste: [], karten: { s1a: 1, s1b: 1 }, n: 13, gelaufen: {} } };
  for (let i = 1; i <= 12; i++) {
    const p = A.karteProjekt('s6c'); p.titel = 'Ein sehr langer Projekttitel mit vielen Wörtern ' + i;
    daten['p:' + i] = p; daten.studio.liste.push(String(i)); if (i % 2) daten.studio.gelaufen[i] = 1;
  }
  const a = A.scormInfo({ app: daten });
  assert.ok(JSON.stringify(a).length < 1500, JSON.stringify(a).length);
  assert.strictEqual(a.karten, 2);
  assert.strictEqual(a.projekte.length, 12);
  assert.deepStrictEqual(a.projekte[0], { t: 'Ein sehr langer Projekttitel', s: 6, b: 'Re En Zä', g: 1 });
  assert.strictEqual(a.projekte[1].g, 0);
  assert.deepStrictEqual(A.scormInfo({}), { karten: 0, projekte: [] });
});

test('Vorgabe lesen: Werte prüfen, Unbekanntes und Kaputtes fällt weg', () => {
  assert.deepStrictEqual(A.vorgabe({}), { kennung: '', stufe: 0, freigabe: 1, karte: '', start: null, auftrag: '', maxFiguren: 8 });
  assert.deepStrictEqual(A.vorgabe(undefined), A.vorgabe({}));
  const v = A.vorgabe({ blockStufe: 4, freigabe: 3, karte: 's3c', auftrag: '  Baue ein Spiel  ', maxFiguren: 3 });
  assert.deepStrictEqual(v, { kennung: 'karte:s3c', stufe: 4, freigabe: 3, karte: 's3c', start: null, auftrag: 'Baue ein Spiel', maxFiguren: 3 });
  const w = A.vorgabe({ blockStufe: 9, freigabe: 0, karte: 'gibtsnicht', auftrag: 'x'.repeat(500), maxFiguren: 20 });
  assert.deepStrictEqual([w.stufe, w.freigabe, w.karte, w.auftrag.length, w.maxFiguren], [0, 1, '', 200, 8]);
  assert.strictEqual(A.vorgabe({ maxFiguren: 0 }).maxFiguren, 1);
  // eigenes Startprojekt: als Text (JSON), geprüft wie ein Import; die Karte hat Vorrang
  const sp = A.karteProjekt('s2a'); sp.titel = 'Unser Tanz'; delete sp.karte;
  const s = A.vorgabe({ startprojekt: JSON.stringify(sp) });
  assert.strictEqual(s.start.titel, 'Unser Tanz');
  assert.ok(/^start:[0-9a-f]{8}$/.test(s.kennung), 'Kennung aus dem Inhalt');
  assert.notStrictEqual(A.vorgabe({ startprojekt: JSON.stringify(Object.assign({}, sp, { titel: 'Anders' })) }).kennung, s.kennung, 'anderes Startprojekt, andere Kennung');
  assert.strictEqual(s.start.figuren.length, sp.figuren.length);
  assert.strictEqual(A.vorgabe({ startprojekt: '{kaputt' }).start, null);
  assert.strictEqual(A.vorgabe({ startprojekt: JSON.stringify(sp), karte: 's1a' }).start, null, 'Karte vor Startprojekt');
  assert.strictEqual(A.vorgabe({ startprojekt: 'x'.repeat(A.START_MAX + 1) }).start, null, 'zu groß');
  assert.ok(A.vorgabe({ startprojekt: JSON.stringify(Object.assign(sp, { karte: { id: 's1a', erledigt: [] } })) }).start.karte === undefined, 'keine Karte im Startprojekt');
});

test('Vorgabe: Stufe festhalten und Stufen vorab freigeben', () => {
  const idx = A.leseIndex(null);
  assert.deepStrictEqual(A.freiStufen(idx, A.vorgabe({ blockStufe: 4 })), [4], 'festgehaltene Stufe');
  assert.deepStrictEqual(A.freiStufen(idx, A.vorgabe({ freigabe: 3 })), [1, 2, 3], 'vorab bis Stufe 3');
  for (const k of A.KARTEN.filter(x => x.stufe <= 3)) idx.karten[k.id] = 1;
  assert.deepStrictEqual(A.freiStufen(idx, A.vorgabe({ freigabe: 2 })), [1, 2, 3, 4], 'automatisch geht weiter');
  assert.deepStrictEqual(A.freiStufen(idx, A.vorgabe({ freigabe: 6 })), [1, 2, 3, 4, 5, 6]);
  assert.deepStrictEqual(A.freiStufen(idx, A.vorgabe({ blockStufe: 2 })), [2], 'Festhalten gilt auch nach geschafften Karten');
});

test('Manifest: Einstellungen der Vorgabe passen zu Karten und Stufen', () => {
  const s = manifest.settings, i = manifest.settingsInfo;
  assert.deepStrictEqual(Object.keys(s).sort(), ['auftrag', 'blockStufe', 'freigabe', 'karte', 'maxFiguren', 'startprojekt']);
  for (const k of Object.keys(s)) assert.ok(i[k] && i[k].label, k);
  assert.deepStrictEqual(i.karte.options.map(o => o[0]), [''].concat(A.KARTEN.map(k => k.id)));
  for (const [id, label] of i.karte.options.slice(1)) {
    const k = A.karte(id);
    assert.strictEqual(label, 'Stufe ' + k.stufe + ' · ' + LA.t('art.' + k.art) + ': ' + LA.t('karte.' + id + '.titel'), id);
  }
  assert.deepStrictEqual(i.blockStufe.options.map(o => o[0]), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepStrictEqual(i.freigabe.options.map(o => o[0]), [1, 2, 3, 4, 5, 6]);
  assert.deepStrictEqual([s.maxFiguren, i.maxFiguren.min, i.maxFiguren.max], [8, 1, 8]);
  assert.deepStrictEqual([s.auftrag, i.auftrag.text, i.auftrag.max], ['', true, 200]);
  assert.deepStrictEqual([s.startprojekt, i.startprojekt.datei, i.startprojekt.max], ['', '.codingprojekt', A.START_MAX]);
});

/* ---------- Auftrag 17: Als App speichern ---------- */
const fs = require('fs');
/** Bausteine wie in der gebauten Datei: Kennzeile vor jedem Modul (build.py) */
function quellenAusDateien() {
  const kennung = f => '/* ===== ' + f + ' ===== */\n' + fs.readFileSync(path.join(root, f), 'utf8');
  const js = ['base', 'rng', 'speech', 'storage', 'profiles'].map(x => 'core/' + x + '.js').concat(['programm', 'interp', 'pixel', 'blocks', 'buehne', 'spieler'].map(x => 'core/components/' + x + '.js'));
  const css = ['core/core.css', 'core/components/blocks.css', 'core/components/buehne.css', 'core/components/spieler.css'];
  const q = { schrift: '@font-face{font-family:"Lernapps Schrift";src:url(data:font/woff2;base64,AAAA)}', css: {}, js: {} };
  LA.Spieler.zerlege(css.map(kennung).join('\n') + '\n/* ===== apps/s1_studio/app.css ===== */\n.st{}', q.css);
  LA.Spieler.zerlege(js.map(kennung).join('\n') + '\n/* ===== apps/s1_studio/app.js ===== */\nLA.app = {};', q.js);
  return q;
}

test('Als App speichern: eigenständige Datei nur mit Spieler und Projekt', () => {
  const q = quellenAusDateien();
  assert.deepStrictEqual(Object.keys(q.css).slice(0, 2), ['core/core.css', 'core/components/blocks.css']);
  const p = A.karteProjekt('s4c'); p.titel = 'Mein <Fang> & Spiel';
  const html = LA.Spieler.datei(q, p);
  assert.ok(html.startsWith('<!DOCTYPE html>') && html.includes('<title>Mein &lt;Fang&gt; &amp; Spiel</title>'), 'Titel maskiert');
  assert.ok(!/blocks\.js|blocks\.css|LA\.Blocks|bl-palette|apps\/s1_studio/.test(html), 'kein Blockeditor, nichts aus dem Studio');
  assert.ok(!/<\/script>\s*<script>[\s\S]*<\/script[^>]*>[\s\S]*Mein <Fang>/.test(html), 'Projekt sicher eingebettet');
  const daten = html.match(/var LA_PROJEKT = (.*);\n/)[1];
  assert.ok(!daten.includes('<'), 'spitze Klammern im Projekt maskiert');
  const proj = JSON.parse(daten);
  assert.strictEqual(proj.titel, p.titel);
  assert.ok(!('karte' in proj), 'ohne Auftragskarte');
  assert.deepStrictEqual(proj.figuren, p.figuren);
  const data = JSON.parse(html.match(/var LA_DATA = (.*);\n/)[1]);
  assert.ok(Object.keys(data.texts).every(k => /^(bu|ip|sp|bl\.w)\.|^k\.(start|stopp|anfang)$/.test(k)), 'nur Texte des Spielers');
  assert.ok(data.texts['sp.antwort'] && data.texts['bu.bild.pixel'] !== undefined || data.texts['bu.titel']);
  assert.deepStrictEqual(Object.keys(data.assets.tiere).sort(), [...new Set(p.figuren.map(f => f.bild).filter(b => ['katze', 'hund', 'hase', 'baer', 'maus', 'frosch', 'pinguin', 'loewe'].includes(b)))].sort(), 'nur die Tiere des Projekts');
  for (const f of LA.Spieler.JS) assert.ok(html.includes('/* ===== ' + f + ' ===== */'), f);
  assert.ok(Buffer.byteLength(html) < 300 * 1024, 'klein: ' + Math.round(Buffer.byteLength(html) / 1024) + ' KB');
  assert.throws(() => LA.Spieler.datei({ schrift: '', css: q.css, js: {} }, p), /Baustein fehlt/);
  assert.strictEqual(LA.Spieler.dateiName('Mein Quiz?'), 'Mein Quiz.html');
});

test('App-Datei läuft: Spieler startet in einer nachgebauten Seite ohne Studio', () => {
  // Skripte der Datei in einer frischen Umgebung ausführen; geprüft wird nur, dass der Spieler aufgebaut wird (Lauf: Browser-Test)
  const html = LA.Spieler.datei(quellenAusDateien(), A.karteProjekt('s6c'));
  const vm = require('vm');
  const skripte = [...html.matchAll(/<script>\n([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.strictEqual(skripte.length, 3);
  const gebaut = [];
  const el = () => ({ append(...k) { gebaut.push(...k); }, querySelector: () => el(), addEventListener() {}, setAttribute() {}, classList: { add() {}, toggle() {}, remove() {} }, style: {}, dataset: {} });
  const sandbox = { console, document: { getElementById: () => el(), addEventListener() {} }, Math, JSON, Date, setTimeout, clearTimeout };
  sandbox.globalThis = sandbox; sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(skripte[0] + skripte[1], sandbox);
  assert.ok(sandbox.LA.Spieler && sandbox.LA.Buehne && sandbox.LA.Interp && !sandbox.LA.Blocks && !sandbox.LA.shell, 'nur Spieler-Bausteine');
  assert.strictEqual(sandbox.LA.Buehne.pruefe(sandbox.LA_PROJEKT).projekt.titel, 'Quiz');
});

console.log(`${n} Tests bestanden (s1_studio).`);
