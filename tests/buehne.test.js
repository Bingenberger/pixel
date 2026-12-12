/* Tests für die Bühne des Studios (core/components/buehne.js), Auftrag 11.
   node tests/buehne.test.js
   Abnahme: Projektformat prüfen (kaputt, zu groß, Grenzen, Unbekanntes verwerfen), zwei Figuren laufen gleichzeitig,
   Rand ist kein Fehler, Szenenwechsel, Vorschaubild aus dem Ausgangszustand. */
'use strict';
const assert = require('assert');
const path = require('path');
const ROOT = path.join(__dirname, '..');
globalThis.LA_DATA = { manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'profiles.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/buehne.js']
  .forEach(f => require(path.join(ROOT, 'core', f)));
const LA = globalThis.LA, Bu = LA.Buehne;

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const prog = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });

function geschichte() {
  const p = Bu.neu('Im Park', 1);
  const a = Bu.figur(p, 'katze'), b = Bu.figur(p, 'hund');
  a.start = { x: 2, y: 3, r: 'rechts' };
  b.start = { x: 12, y: 3, r: 'links' };
  a.programm = prog({ b: 'sage', text: 'Hallo!' }, { b: 'gehe', n: 3 }, { b: 'warte', n: 1 }, { b: 'sage', text: 'Spielst du mit?' });
  b.programm = prog({ b: 'gehe', n: 3 }, { b: 'warte', n: 1 }, { b: 'sage', text: 'Ja, gern!' }, { b: 'ton', ton: 'c' });
  return p;
}

test('neu und figur: Grenzen 8 Figuren, freie Startfelder, eigene ids', () => {
  const p = Bu.neu('Test', 2);
  assert.strictEqual(p.v, 1); assert.strictEqual(p.stufe, 2); assert.strictEqual(p.szenen.length, 1);
  for (let i = 0; i < 8; i++) assert.ok(Bu.figur(p, 'pixel'));
  assert.strictEqual(Bu.figur(p, 'pixel'), null, 'neunte Figur passt nicht');
  assert.strictEqual(new Set(p.figuren.map(f => f.id)).size, 8);
  assert.strictEqual(new Set(p.figuren.map(f => f.start.x + ',' + f.start.y)).size, 8, 'keine zwei Figuren auf einem Feld');
  assert.strictEqual(Bu.figur(Bu.neu(), 'drache'), null, 'unbekanntes Bild');
  assert.strictEqual(Bu.figurName(p, p.figuren[1]), 'Pixel 2');
});

test('pruefe: kaputte Dateien freundlich abweisen', () => {
  for (const roh of ['{kaputt', '"nur Text"', '[]', '{"v":2,"figuren":[]}', '{"v":1}', 'null']) {
    const r = Bu.pruefe(roh);
    assert.strictEqual(r.projekt, null, roh); assert.strictEqual(r.grund, 'kaputt', roh); assert.ok(r.probleme[0].length > 10);
  }
});

test('pruefe: zu große Datei und zu viele Blöcke', () => {
  const gross = JSON.stringify(Object.assign(Bu.neu(), { titel: 'x'.repeat(210 * 1024) }));
  assert.strictEqual(Bu.pruefe(gross).grund, 'gross');
  const p = Bu.neu();
  for (let i = 0; i < 3; i++) Bu.figur(p, 'ball').programm = prog(...Array.from({ length: 70 }, () => ({ b: 'gehe', n: 1 })));
  assert.strictEqual(Bu.pruefe(JSON.stringify(p)).grund, 'grenze');
  p.figuren.pop();
  assert.ok(Bu.pruefe(JSON.stringify(p)).projekt, '140 Blöcke gehen');
});

test('pruefe: Unbekanntes wird verworfen, Werte zurechtgerückt', () => {
  const roh = { v: 1, titel: '  Mein Zoo  ', stufe: 9, geheim: '<script>', zaehler: ['a', 'b', 'c', 'd'],
    szenen: [{ name: 'A', hintergrund: 'lava', x: 1 }, {}, {}, {}, {}],
    figuren: [
      { id: 'f1', bild: 'katze', start: { x: 40, y: 2, r: 'nordost' }, programm: prog({ b: 'gehe', n: 1 }), extra: 1 },
      { id: 'f1', bild: 'hund', start: { x: 3, y: 3, r: 'oben' }, programm: prog({ b: 'zaubere' }) },
      { id: 'f9', bild: 'drache', start: { x: 1, y: 1 } }
    ] };
  const r = Bu.pruefe(JSON.stringify(roh)), p = r.projekt;
  assert.ok(p);
  assert.strictEqual(p.titel, 'Mein Zoo'); assert.strictEqual(p.stufe, 1);
  assert.strictEqual(p.geheim, undefined);
  assert.strictEqual(p.szenen.length, 4); assert.strictEqual(p.szenen[0].hintergrund, 'leer');
  assert.deepStrictEqual(p.zaehler, ['a', 'b', 'c']);
  assert.strictEqual(p.figuren.length, 2, 'Drache verworfen');
  assert.deepStrictEqual(p.figuren[0].start, { x: 1, y: 2, r: 'rechts' });
  assert.strictEqual(p.figuren[0].extra, undefined);
  assert.notStrictEqual(p.figuren[1].id, 'f1', 'doppelte id wird ersetzt');
  assert.ok(r.probleme.some(t => /unbekannt/i.test(t)));
  assert.deepStrictEqual(Bu.pruefe(p).projekt, p, 'geprüftes Projekt bleibt gleich');
});

test('Geschichte mit zwei Figuren: beide laufen gleichzeitig', () => {
  const p = geschichte();
  const s = Bu.simulate(p);
  assert.strictEqual(s.ende.grund, 'fertig');
  const { f1, f2 } = s.zustand.figuren;
  assert.deepStrictEqual([f1.x, f1.y], [5, 3]); assert.deepStrictEqual([f2.x, f2.y], [9, 3]);
  assert.strictEqual(f1.sagt, 'Spielst du mit?'); assert.strictEqual(f2.sagt, 'Ja, gern!');
  const schritte = s.verlauf.filter(e => e.t === 'schritt').map(e => e.figur).join('');
  assert.ok(/f1f2|f2f1/.test(schritte), 'Schritte wechseln sich ab: ' + schritte);
  assert.ok(s.takte < 20, 'nebeneinander, nicht nacheinander: ' + s.takte);
  assert.deepStrictEqual(p.figuren[0].start, { x: 2, y: 3, r: 'rechts' }, 'Startlage bleibt im Projekt');
});

test('Rand: Figur bleibt stehen, Lauf geht weiter; gehe nach, drehe, gehe zu, verstecke', () => {
  const p = Bu.neu(); const f = Bu.figur(p, 'pixel');
  f.start = { x: 15, y: 1, r: 'rechts' };
  f.programm = prog({ b: 'gehe', n: 5 }, { b: 'sage', text: 'Rand!' }, { b: 'gehenach', r: 'oben', n: 2 }, { b: 'drehe', r: 'links' },
    { b: 'gehezu', x: 8, y: 6 }, { b: 'verstecke' });
  const s = Bu.simulate(p), z = s.zustand.figuren[f.id];
  assert.strictEqual(s.ende.grund, 'fertig');
  assert.ok(s.verlauf.some(e => e.t === 'rand'));
  assert.deepStrictEqual([z.x, z.y, z.r, z.sichtbar, z.sagt], [8, 6, 'links', false, 'Rand!']);
});

test('Szenen, Berühren und Bühnenmaße', () => {
  const p = Bu.neu(); p.szenen.push({ name: 'Nacht', hintergrund: 'nacht' });
  const a = Bu.figur(p, 'ball'), b = Bu.figur(p, 'stern');
  a.start = { x: 1, y: 1, r: 'rechts' }; b.start = { x: 3, y: 1, r: 'oben' };
  a.programm = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 2 },
    { b: 'falls', bed: { t: 'beruehrt', was: 'f2' }, tue: [{ b: 'szene', name: 'Nacht' }] }] }] };
  const s = Bu.simulate(p);
  assert.strictEqual(s.zustand.szene, 1);
  assert.ok(s.verlauf.some(e => e.t === 'szene' && e.nr === 1));
  assert.strictEqual(Bu.B, 16); assert.strictEqual(Bu.H, 12);
});

test('Wiederholbar und ohne Ausnahme bei 300 zufälligen Projekten', () => {
  const rng = LA.rng.mulberry32(7), bl = ['gehe', 'drehe', 'gehenach', 'sage', 'warte', 'zeige', 'verstecke', 'gehezu', 'ton'];
  for (let i = 0; i < 300; i++) {
    const p = Bu.neu();
    for (let k = 0; k < rng.int(1, 4); k++) {
      const f = Bu.figur(p, Object.keys(Bu.BILDER)[rng.int(0, Object.keys(Bu.BILDER).length - 1)]);
      f.programm = prog(...Array.from({ length: rng.int(0, 8) }, () => {
        const b = bl[rng.int(0, bl.length - 1)];
        return { b, n: rng.int(0, 20), r: ['oben', 'links', 'rechts', 'unten'][rng.int(0, 3)], text: 'Hi', x: rng.int(1, 16), y: rng.int(1, 12), ton: 'c' };
      }));
    }
    const a = Bu.simulate(p), b = Bu.simulate(Bu.pruefe(JSON.stringify(p)).projekt);
    assert.deepStrictEqual(a.zustand, b.zustand);
    for (const z of Object.values(a.zustand.figuren)) assert.ok(z.x >= 1 && z.x <= 16 && z.y >= 1 && z.y <= 12);
  }
});

test('Kleinere Bühne (Auftrag 12): Rand, Berühren und gehe zu nach der Größe aus den Optionen', () => {
  const p = Bu.neu('Klein', 1), a = Bu.figur(p, 'pixel');
  a.start = { x: 6, y: 5, r: 'rechts' };
  a.programm = prog({ b: 'gehe', n: 5 }, { b: 'gehenach', r: 'oben', n: 4 });
  const s = Bu.simulate(p, { b: 8, h: 6 });
  assert.deepStrictEqual([s.zustand.figuren[a.id].x, s.zustand.figuren[a.id].y], [8, 6]);
  assert.strictEqual(s.verlauf.filter(e => e.t === 'rand').length, 2, 'stößt rechts und oben an');
  a.programm = prog({ b: 'gehezu', x: 14, y: 11 });
  const z = Bu.simulate(p, { b: 8, h: 6 }).zustand.figuren[a.id];
  assert.deepStrictEqual([z.x, z.y], [8, 6], 'gehe zu bleibt auf der kleinen Bühne');
  assert.deepStrictEqual([Bu.simulate(p).zustand.figuren[a.id].x, Bu.simulate(p).zustand.figuren[a.id].y], [14, 11], 'ohne Angabe 16 × 12');
  a.programm = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 2 }, { b: 'falls', bed: { t: 'beruehrt', was: 'rand' }, tue: [{ b: 'sage', text: 'Rand' }] }] }] };
  assert.strictEqual(Bu.simulate(p, { b: 8, h: 6 }).zustand.figuren[a.id].sagt, 'Rand');
  assert.strictEqual(Bu.simulate(p).zustand.figuren[a.id].sagt, '');
});

test('Ereignisse nacheinander (Auftrag 12): Start, Antippen einer Figur, Knopf; je Ereignis ein Abschnitt', () => {
  const p = Bu.neu('Ereignisse', 3), a = Bu.figur(p, 'pixel'), k = Bu.figur(p, 'katze');
  a.start = { x: 1, y: 1, r: 'rechts' }; k.start = { x: 1, y: 3, r: 'rechts' };
  a.programm = { v: 1, skripte: [
    { wenn: { typ: 'start' }, tue: [{ b: 'sage', text: 'Los' }] },
    { wenn: { typ: 'angetippt' }, tue: [{ b: 'gehe', n: 2 }] },
    { wenn: { typ: 'knopf', name: 'A' }, tue: [{ b: 'gehenach', r: 'oben', n: 1 }] }] };
  k.programm = { v: 1, skripte: [
    { wenn: { typ: 'knopf', name: 'A' }, tue: [{ b: 'gehe', n: 3 }] },
    { wenn: { typ: 'knopf', name: 'B' }, tue: [{ b: 'sage', text: 'Miau' }] }] };
  const s = Bu.simulate(p, { b: 8, h: 6, ereignisse: [{ typ: 'start' }, { typ: 'angetippt', figur: a.id }, { typ: 'angetippt', figur: k.id }, { typ: 'knopf', name: 'A' }, { typ: 'knopf', name: 'C' }] });
  assert.strictEqual(s.abschnitte.length, 5);
  assert.deepStrictEqual(s.abschnitte.map(x => x.ereignis.typ), ['start', 'angetippt', 'angetippt', 'knopf', 'knopf']);
  assert.deepStrictEqual(s.abschnitte[0].verlauf, [{ t: 'sage', figur: a.id, text: 'Los' }]);
  assert.deepStrictEqual(s.abschnitte[1].verlauf.map(e => e.t + e.figur), ['schritt' + a.id, 'schritt' + a.id], 'Antippen startet nur die angetippte Figur');
  assert.deepStrictEqual(s.abschnitte[2].verlauf, [], 'die Katze hat kein „Wenn ich angetippt werde“');
  assert.deepStrictEqual(s.abschnitte[4].verlauf, [], 'Knopf C: nichts passiert');
  assert.strictEqual(s.abschnitte[3].takte, 3, 'zwei Skripte auf Knopf A laufen gleichzeitig: 3 Takte, nicht 4');
  assert.deepStrictEqual(s.abschnitte[3].zustand.figuren[a.id], { x: 3, y: 2, r: 'oben', sichtbar: true, sagt: 'Los' });
  assert.deepStrictEqual([s.abschnitte[3].zustand.figuren[k.id].x, s.abschnitte[3].zustand.figuren[k.id].y], [4, 3]);
  assert.deepStrictEqual(s.zustand, s.abschnitte[4].zustand);
  assert.strictEqual(s.verlauf.length, s.abschnitte.reduce((n, x) => n + x.verlauf.length, 0));
  // ohne „ereignisse“ wie bisher: nur Start
  assert.deepStrictEqual(Bu.simulate(p).verlauf, [{ t: 'sage', figur: a.id, text: 'Los' }]);
  // „wiederhole immer“ endet an der Grenze, das nächste Ereignis läuft trotzdem
  k.programm.skripte[1].tue = [{ b: 'immer', tue: [{ b: 'drehe', r: 'links' }] }];
  const g2 = Bu.simulate(p, { b: 8, h: 6, maxSchritte: 50, ereignisse: [{ typ: 'knopf', name: 'B' }, { typ: 'angetippt', figur: a.id }] });
  assert.strictEqual(g2.abschnitte[0].ende.grund, 'grenze');
  assert.strictEqual(g2.abschnitte[1].verlauf.filter(e => e.t === 'schritt').length, 2);
});

test('Vorschaubild: SVG aus dem Ausgangszustand, Titel maskiert', () => {
  const p = geschichte(); p.titel = '<b>Park</b>';
  const v = Bu.vorschau(p);
  assert.ok(v.startsWith('<svg') && v.includes('viewBox="0 0 1600 1200"'));
  assert.ok(!v.includes('<b>') && v.includes('&lt;b&gt;'));
  assert.strictEqual(v, Bu.vorschau(p), 'gleich bei gleichem Projekt');
  assert.ok(!/<script|on\w+=/i.test(v));
  assert.ok(Bu.vorschau(p, { b: 8, h: 6 }).includes('viewBox="0 0 800 600"'), 'kleinere Bühne');
});

/* ---------- Auftrag 15: Knöpfe, Textfelder, Frage und Antwort, Zähler ---------- */
test('Knopf und Textfeld: anlegen, Namen, Breite, Grenze 8 Figuren, Prüfung beim Laden', () => {
  const p = Bu.neu('App', 6);
  const k = Bu.knopf(p, 'Los'), tf = Bu.textfeld(p, 'Anzeige', 'Hallo');
  assert.deepStrictEqual([k.art, k.name, k.bild, tf.art, tf.name, tf.text], ['knopf', 'Los', undefined, 'textfeld', 'Anzeige', 'Hallo']);
  assert.strictEqual(Bu.knopf(p, 'Los').name, 'Los 2', 'Namen bleiben eindeutig');
  assert.deepStrictEqual([Bu.breite(k), Bu.breite(tf), Bu.breite(p.figuren.find(f => f.art === 'bild') || { art: 'bild' })], [3, 5, 1]);
  assert.strictEqual(Bu.figurName(p, k), 'Knopf „Los“');
  assert.strictEqual(Bu.figurName(p, tf), 'Textfeld „Anzeige“');
  assert.ok(k.start.x + Bu.breite(k) - 1 <= Bu.B && tf.start.x + Bu.breite(tf) - 1 <= Bu.B, 'ganz auf der Bühne');
  while (p.figuren.length < 8) Bu.figur(p, 'ball');
  assert.strictEqual(Bu.knopf(p, 'X'), null, 'Knöpfe zählen als Figuren');
  const roh = JSON.parse(JSON.stringify(p));
  roh.figuren[0].start.x = 16;                                           // ragt hinaus: wird zurechtgerückt
  roh.figuren[1].text = 'x'.repeat(60); roh.figuren[1].bild = 'katze';
  roh.figuren.push({ id: 'k9', art: 'knopf', name: '  ', start: { x: 1, y: 1 } });
  const r = Bu.pruefe(JSON.stringify(roh)).projekt;
  assert.strictEqual(r.figuren.length, 8);
  assert.strictEqual(r.figuren[0].start.x, 14, 'Knopf (3 breit) endet am Rand');
  assert.strictEqual(r.figuren[1].text.length, 40);
  assert.strictEqual(r.figuren[1].bild, undefined, 'Textfeld ohne Bild');
  assert.deepStrictEqual(Bu.pruefe(r).projekt, r, 'geprüftes Projekt bleibt gleich');
  const ohneName = Bu.pruefe({ v: 1, figuren: [{ art: 'knopf', start: { x: 1, y: 1 } }, { art: 'zauber', start: { x: 1, y: 1 } }] }).projekt;
  assert.deepStrictEqual(ohneName.figuren.map(f => [f.art, f.name]), [['knopf', 'Knopf']], 'Name ergänzt, unbekannte Art verworfen');
});

test('setze Text von Textfeld, Zähler und Frage mit vorbereiteten Antworten (Simulation)', () => {
  const p = Bu.neu('Quiz', 6);
  const pixel = Bu.figur(p, 'pixel'), tf = Bu.textfeld(p, 'Punkte', '0');
  pixel.programm = prog({ b: 'setze', z: 'Punkte', n: 0 },
    { b: 'frage', text: 'Wie viel ist 2 + 3?' },
    { b: 'falls', bed: { t: 'antwort', text: '5' }, tue: [{ b: 'aendere', z: 'Punkte', n: 1 }, { b: 'sage', text: 'Richtig!' }], sonst: [{ b: 'sage', text: 'Schade.' }] },
    { b: 'setzetext', feld: 'Punkte', text: { z: 'Punkte' } }, { b: 'setzetext', feld: 'Gibtsnicht', text: 'x' });
  const s = Bu.simulate(p, { antworten: ['5'] });
  assert.strictEqual(s.zustand.figuren[tf.id].text, '1');
  assert.strictEqual(s.zustand.figuren[pixel.id].sagt, 'Richtig!');
  assert.deepStrictEqual(s.zustand.zaehler, { Punkte: 1 });
  assert.deepStrictEqual(s.verlauf.filter(e => ['frage', 'text', 'zaehler'].includes(e.t)),
    [{ t: 'zaehler', name: 'Punkte', wert: 0 }, { t: 'frage', figur: pixel.id, text: 'Wie viel ist 2 + 3?' }, { t: 'zaehler', name: 'Punkte', wert: 1 }, { t: 'text', figur: tf.id, text: '1' }]);
  assert.strictEqual(Bu.simulate(p, { antworten: ['4'] }).zustand.figuren[pixel.id].sagt, 'Schade.');
  assert.strictEqual(Bu.simulate(p).zustand.figuren[pixel.id].sagt, 'Schade.', 'ohne Antworten: leere Antwort, kein Hängen');
});

test('Berühren: Rand, eine bestimmte Figur, irgendeine Figur; Knöpfe und Textfelder zählen nicht', () => {
  const p = Bu.neu();
  const a = Bu.figur(p, 'ball'), b = Bu.figur(p, 'stern'), k = Bu.knopf(p, 'Los');
  a.start = { x: 5, y: 5, r: 'rechts' }; b.start = { x: 6, y: 5, r: 'oben' }; k.start = { x: 5, y: 6, r: 'rechts' };
  const frag = (bed, schritte) => {
    a.programm = prog({ b: 'gehe', n: schritte }, { b: 'falls', bed, tue: [{ b: 'sage', text: 'ja' }], sonst: [{ b: 'sage', text: 'nein' }] });
    return Bu.simulate(p).zustand.figuren[a.id].sagt;
  };
  assert.strictEqual(frag({ t: 'beruehrt', was: b.id }, 1), 'ja');
  assert.strictEqual(frag({ t: 'beruehrt', was: 'figur' }, 1), 'ja');
  assert.strictEqual(frag({ t: 'beruehrt', was: 'figur' }, 0), 'nein');
  assert.strictEqual(frag({ t: 'beruehrt', was: b.id }, 2), 'nein');
  a.start = { x: 5, y: 6, r: 'rechts' };                                  // auf dem Knopf
  assert.strictEqual(frag({ t: 'beruehrt', was: 'figur' }, 0), 'nein', 'Knopf ist keine Figur zum Berühren');
});

test('Knopf drücken: „Wenn Knopf … gedrückt“ bei allen Figuren und „Wenn ich angetippt werde“ beim Knopf', () => {
  const p = Bu.neu('Klick', 3);
  const a = Bu.figur(p, 'katze'), k = Bu.knopf(p, 'Los');
  a.programm = { v: 1, skripte: [{ wenn: { typ: 'knopf', name: 'Los' }, tue: [{ b: 'gehe', n: 1 }] }] };
  k.programm = { v: 1, skripte: [{ wenn: { typ: 'angetippt' }, tue: [{ b: 'ton', ton: 'g' }] }] };
  const s = Bu.simulate(p, { ereignisse: Bu.antippen(p, k.id) });
  assert.deepStrictEqual(Bu.antippen(p, k.id), [{ typ: 'angetippt', figur: k.id }, { typ: 'knopf', name: 'Los' }]);
  assert.deepStrictEqual(Bu.antippen(p, a.id), [{ typ: 'angetippt', figur: a.id }]);
  assert.strictEqual(s.zustand.figuren[a.id].x, a.start.x + 1);
  assert.ok(s.verlauf.some(e => e.t === 'ton' && e.figur === k.id));
});

test('Vorschaubild zeigt Knöpfe und Textfelder mit ihrer Aufschrift (maskiert)', () => {
  const p = Bu.neu('A');
  Bu.knopf(p, '<Los>'); Bu.textfeld(p, 'Anzeige', 'a & b');
  const v = Bu.vorschau(p);
  assert.ok(v.includes('&lt;Los&gt;') && v.includes('a &amp; b'));
  assert.ok(!/<script|on\w+=/i.test(v));
});

(async () => {
  let n = 0;
  for (const [name, fn] of tests) {
    try { await fn(); n++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n' + (e.stack || e)); process.exitCode = 1; }
  }
  console.log(process.exitCode ? `${tests.length - n} von ${tests.length} Tests fehlgeschlagen (Bühne).` : `${n} Tests bestanden (Bühne).`);
})();
