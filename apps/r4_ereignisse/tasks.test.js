/* Generator- und Prüffunktions-Tests von r4_ereignisse: node apps/r4_ereignisse/tasks.test.js   (R4_N=200: schneller)
   Je Übungsform × Stufe × Lernweg N Aufgaben (Voreinstellung 10 000): Figuren, Programme und Eingaben der Stufe, alles bleibt auf der
   Bühne, Antworten eindeutig, richtige Antwort unabhängig nachgerechnet (Bühne und Interpreter, „Wer ist wann wo?“ Takt für Takt mit
   in Einzelschritte zerlegten Programmen), Ablenker mit Fehlercode. Dazu: Prüfung beim Bauen über die Wirkung jedes Ereignisses
   (andere Lösungswege zählen, vertauschte Ereignisse → EREIGNIS_FALSCH, fehlende Befehle → COMPUTER_VERSTEHT), Texte vollständig. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
const kern = require(path.join(root, 'core', 'texts.json'));
globalThis.LA_DATA = { manifest, texts: Object.assign({}, kern, texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/blocks.js', 'components/buehne.js']
  .forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app, Bu = LA.Buehne;
const N = Number(process.env.R4_N) || 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const J = x => JSON.stringify(x);
const M = { b: 8, h: 6 };
/* unabhängig: Tabelle der Stufen (wie im Handbuch) */
const STUFE = {
  1: { figuren: 1, knoepfe: false, laenge: [1, 1] },
  2: { figuren: 1, knoepfe: true, laenge: [1, 2] },
  3: { figuren: 2, knoepfe: true, laenge: [1, 2] },
  4: { figuren: 2, knoepfe: true, laenge: [1, 2] }
};
const ERLAUBT = new Set(['gehenach', 'sage', 'ton']);
const projektVon = (d, progs) => ({ v: 1, titel: 't', stufe: 3, szenen: [{ name: '1', hintergrund: 'wiese' }], figuren: [], zaehler: [],
  ...{ figuren: d.figuren.map(f => ({ id: f.id, art: 'bild', bild: f.bild, start: f.start, programm: (progs && progs[f.id]) || f.programm })) } });
const evVon = k => (k === 'start' ? { typ: 'start' } : k.startsWith('tipp:') ? { typ: 'angetippt', figur: k.slice(5) } : { typ: 'knopf', name: k.slice(6) });
/** Eingaben unabhängig: Start, jede Figur antippen, mit Knöpfen A und B */
const eingabenU = d => ['start'].concat(d.figuren.map(f => 'tipp:' + f.id), d.knoepfe ? ['knopf:A', 'knopf:B'] : []);
/** Wirkung über die Bühne: je Figur Endlage, Sprechblase, Töne */
function wirk(d, k, progs) {
  const s = Bu.simulate(projektVon(d, progs), { b: 8, h: 6, ereignisse: [evVon(k)] }).abschnitte[0];
  const out = {};
  for (const f of d.figuren) {
    const z = s.zustand.figuren[f.id];
    out[f.id] = { x: z.x, y: z.y, sagt: z.sagt, toene: s.verlauf.filter(e => e.t === 'ton' && e.figur === f.id).length, rand: s.verlauf.some(e => e.t === 'rand' && e.figur === f.id) };
  }
  return out;
}
const tut = (d, w, fid) => { const f = d.figuren.find(x => x.id === fid), z = w[fid]; return z.x !== f.start.x || z.y !== f.start.y || !!z.sagt || z.toene > 0; };
/** Figur hört auf die Eingabe? (unabhängig von A.hoert) */
const hoertU = (wenn, fid, k) => (k === 'start' ? wenn.typ === 'start' : k.startsWith('tipp:') ? wenn.typ === 'angetippt' && k === 'tipp:' + fid : wenn.typ === 'knopf' && wenn.name === k.slice(6));
const alleTexte = Object.assign({}, kern, texts);
const keinSchluessel = s => assert.ok(typeof s === 'string' && s.length && !/\{|\b(w|i|e|e2|p|k|fig|sag|eva)\.[a-z]/.test(s), 'Text ohne offene Platzhalter: ' + s);
/** Lage jeder Figur nach jedem Takt: Programme in Einzelschritte zerlegt (gehe nach r n → n-mal gehe nach r 1), Interpreter + Welt der Bühne */
function taktLagen(d) {
  const zerlegt = p => ({ v: 1, skripte: p.skripte.map(s => ({ wenn: s.wenn, tue: s.tue.flatMap(b => (b.b === 'gehenach' ? Array.from({ length: b.n }, () => ({ b: 'gehenach', r: b.r, n: 1 })) : [b])) })) });
  const p = projektVon(d, Object.fromEntries(d.figuren.map(f => [f.id, zerlegt(f.programm)])));
  const w = Bu.welt(p, { b: 8, h: 6 }), lagen = [w.zustand()], fertigBei = {};
  const ip = LA.Interp.create(p.figuren.map(f => ({ figur: f.id, programm: f.programm })), w, { automatisch: false, maxSchritte: 500, onFehler: null, onEnde: () => {},
    onSchritt: s => { lagen.push(w.zustand()); for (const f of p.figuren) if (s.aktiv.some(a => a.figur === f.id)) fertigBei[f.id] = s.takt; } });   // letzter Takt mit einem Block der Figur
  ip.start({ typ: 'start' });
  ip.bisZumEnde();
  return { lagen, fertigBei };
}

for (const modeMeta of manifest.modes) {
  const mode = A.modes[modeMeta.id], art = modeMeta.id;
  for (const level of manifest.levels) {
    for (const lp of modeMeta.profiles) {
      test(`Generator ${art} · Stufe ${level.id} · Lernweg ${lp}: ${N} Aufgaben`, () => {
        const rng = LA.rng.mulberry32(1000 * level.id + lp.length * 7 + art.length);
        const keys = new Set(), codes = {}, fragen = {}, antwortPlatz = {};
        const st = STUFE[level.id];
        for (let i = 0; i < N; i++) {
          const t = mode.generate(level.id, lp, rng), d = t.data;
          keys.add(t.key);
          assert.strictEqual(d.art, art);
          assert.ok(t.prompt && t.say, 'Auftrag');
          keinSchluessel(t.say);
          assert.ok(mode.check(t, t.solution).ok, 'check nimmt die Lösung an');
          if (art === 'eva') {
            const quellen = [...new Set(d.karten.map(k => k.quelle))];
            assert.strictEqual(d.karten.length, 3 * quellen.length);
            assert.strictEqual(quellen.length, Math.max(1, (level.id === 1 ? 1 : 2) - (lp === 'F' ? 1 : 0)));
            if (level.id === 4) assert.ok(quellen.every(q => q.startsWith('pixel')), 'Stufe 4: Pixel mit Knopf und mit Antippen');
            for (const q of quellen) assert.deepStrictEqual(d.karten.filter(k => k.quelle === q).map(k => k.art).sort(), ['a', 'e', 'v']);
            if (level.id <= 2) assert.ok(quellen.every(q => !q.startsWith('pixel')), 'Stufe 1 und 2: Alltagsgeräte');
            else assert.ok(quellen.some(q => q.startsWith('pixel')), 'ab Stufe 3: Pixel auf der Bühne');
            for (const k of d.karten) { assert.ok(alleTexte['eva.' + k.id], k.id); assert.ok(alleTexte['eva.q.' + k.quelle], k.quelle); }
            const falsch = Object.fromEntries(d.karten.map(k => [k.id, k.art === 'e' ? 'a' : k.art]));
            const r = mode.check(t, J(falsch));
            assert.ok(!r.ok && r.falsch.length === d.karten.filter(k => k.art === 'e').length);
            assert.ok(!mode.check(t, '{kaputt').ok && !mode.check(t, J({})).ok);
            continue;
          }
          // Figuren, Programme, Bühne
          assert.strictEqual(d.figuren.length, art === 'baue' ? 1 : art === 'gleichzeitig' ? 2 : st.figuren, 'Figuren');
          assert.strictEqual(d.figuren[0].bild, 'pixel');
          for (const f of d.figuren) {
            assert.ok(f.start.x >= 1 && f.start.x <= 8 && f.start.y >= 1 && f.start.y <= 6);
            const p = art === 'baue' ? d.loesung : f.programm;
            assert.deepStrictEqual(LA.Programm.pruefe(p, { stufe: 3 }), [], 'gültiges Programm der Stufe 3');
            for (const s of p.skripte) {
              assert.ok(s.tue.length >= 1 && s.tue.length <= (art === 'gleichzeitig' ? { 1: 1, 2: 2, 3: 3, 4: 3 }[level.id] : st.laenge[1]), 'Länge ' + s.tue.length);
              if (art === 'gleichzeitig') assert.ok(s.tue.some(b => b.b === 'gehenach'), 'mit Weg');
              assert.ok(s.tue.every(b => ERLAUBT.has(b.b)), 'Befehle');
              assert.ok(s.tue.every((b, j) => !j || s.tue[j - 1].b !== b.b), 'keine zwei gleichen Befehle nebeneinander');
              const gegen = { oben: 'unten', unten: 'oben', links: 'rechts', rechts: 'links' }, wege = s.tue.filter(b => b.b === 'gehenach');
              assert.ok(wege.every(b => !wege.some(c => c.r === gegen[b.r])), 'kein Rückweg');
              if (!st.knoepfe) assert.ok(s.wenn.typ !== 'knopf', 'Stufe 1: keine Knöpfe');
              if (art === 'gleichzeitig') assert.strictEqual(s.wenn.typ, 'start');
            }
          }
          assert.strictEqual(new Set(d.figuren.map(f => f.start.x + ',' + f.start.y)).size, d.figuren.length, 'jede Figur auf eigenem Feld');
          const ks = eingabenU(d);
          for (const k of ks) for (const z of Object.values(wirk(d, k, art === 'baue' ? { f1: d.loesung } : null))) assert.ok(!z.rand, 'bleibt auf der Bühne');
          if (art === 'wasPassiert') {
            assert.strictEqual(d.optionen.length, Math.min(A.OPTIONEN[lp], level.id === 1 ? 3 : 4));
            const richtig = d.optionen.filter(o => o.code === null);
            assert.strictEqual(richtig.length, 1);
            assert.strictEqual(new Set(d.optionen.map(o => o.text)).size, d.optionen.length, 'verschiedene Antworten');
            d.optionen.forEach(o => keinSchluessel(o.text));
            // richtige Antwort nachgerechnet: genau die Figuren, die etwas tun, kommen vor; Sprechblase steht im Text
            const w = wirk(d, d.frage), tun = d.figuren.filter(f => tut(d, w, f.id));
            const text = richtig[0].text;
            if (!tun.length) assert.strictEqual(text, texts['w.nichts']);
            for (const f of d.figuren) {
              const nm = f.bild === 'pixel' ? 'Pixel' : texts['fig.' + f.bild];
              const kommtVor = text.toLowerCase().includes(nm.toLowerCase() + ' ');
              assert.strictEqual(kommtVor, tun.includes(f), 'Figur im Text genau dann, wenn sie etwas tut: ' + text);
              if (w[f.id].sagt) assert.ok(text.includes('„' + w[f.id].sagt + '“'), 'Sprechblase im Text');
            }
            const geh = d.figuren.flatMap(f => f.programm.skripte.filter(s => hoertU(s.wenn, f.id, d.frage)).flatMap(s => s.tue)).filter(b => b.b === 'gehenach');
            for (const b of geh) assert.ok(text.includes(texts['bl.w.' + b.r] || kern['bl.w.' + b.r]));
            for (const o of d.optionen) if (o.code) codes[o.code] = (codes[o.code] || 0) + 1;
            fragen[d.frage.replace(/:.*/, '')] = 1;
            antwortPlatz[t.solution] = 1;
          }
          if (art === 'welches') {
            assert.deepStrictEqual(d.optionen.map(o => o.id), ks, 'alle Eingaben zur Wahl');
            assert.deepStrictEqual(d.optionen.filter(o => o.code === null).map(o => o.id), [d.ziel]);
            const wz = wirk(d, d.ziel);
            assert.ok(d.figuren.some(f => tut(d, wz, f.id)), 'das Ziel tut etwas');
            for (const k of ks) if (k !== d.ziel) assert.notStrictEqual(J(wirk(d, k)), J(wz), 'eindeutig: ' + k);
            for (const o of d.optionen) if (o.id !== d.ziel) assert.strictEqual(mode.check(t, o.id).errorCode, 'EREIGNIS_FALSCH');
            fragen[d.ziel.replace(/:.*/, '')] = 1;
          }
          if (art === 'gleichzeitig') {
            assert.strictEqual(d.optionen.length, Math.min(A.OPTIONEN[lp], level.id === 1 ? 3 : 4));
            const { lagen, fertigBei } = taktLagen(d);
            assert.strictEqual(fertigBei[d.fertig], d.takt, 'Takt, an dem die andere Figur fertig ist');
            const z = lagen[Math.min(d.takt, lagen.length - 1)].figuren[d.gefragt];
            const r = d.optionen.find(o => o.code === null);
            assert.deepStrictEqual([r.x, r.y], [z.x, z.y], 'richtige Lage Takt für Takt nachgerechnet');
            const f = d.figuren.find(x => x.id === d.gefragt);
            assert.ok(r.x !== f.start.x || r.y !== f.start.y, 'die gefragte Figur hat sich bewegt');
            const g = d.optionen.find(o => o.code === 'GLEICHZEITIG');
            assert.ok(g && g.x === f.start.x && g.y === f.start.y, 'Ablenker GLEICHZEITIG: die Figur hätte gewartet');
            assert.strictEqual(new Set(d.optionen.map(o => o.x + ',' + o.y)).size, d.optionen.length);
            assert.ok(d.optionen.every(o => o.x >= 1 && o.x <= 8 && o.y >= 1 && o.y <= 6));
            if (level.id <= 2) assert.strictEqual(d.gefragt, 'f2');
            if (level.id === 1) assert.ok(d.figuren.every(x => x.programm.skripte[0].tue.length === 1));
            fragen[d.gefragt] = 1;
            antwortPlatz[t.solution] = 1;
          }
          if (art === 'baue') {
            const ks2 = d.auftraege.map(a => a.k);
            const zahl = { 1: 1, 2: 2, 3: 2, 4: 3 }[level.id];
            assert.strictEqual(ks2.length, zahl, 'Aufträge');
            assert.ok(ks2.every(k => k !== 'start'), 'Start tut nichts');
            assert.strictEqual(d.wahl, level.id >= 3, 'ab Stufe 3 Ereignisse selbst wählen');
            assert.strictEqual(d.anfang.skripte.length, zahl);
            assert.ok(d.anfang.skripte.every(s => !s.tue.length));
            if (d.wahl) assert.ok(d.anfang.skripte.every(s => s.wenn.typ === 'start'));
            else assert.deepStrictEqual(d.anfang.skripte.map(s => s.wenn), d.loesung.skripte.map(s => s.wenn));
            assert.ok(t.max >= LA.Programm.zaehle(d.loesung) + 1 && t.max <= LA.Programm.zaehle(d.loesung) + 3);
            d.auftraege.forEach(a => keinSchluessel(a.text));
            // leeres Anfangsprogramm: es fehlt etwas
            assert.strictEqual(mode.check(t, J(d.anfang)).errorCode, 'COMPUTER_VERSTEHT');
            // alles unter Start: läuft von selbst
            const alles = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: d.loesung.skripte.flatMap(s => s.tue) }] };
            assert.strictEqual(mode.check(t, J(alles)).errorCode, 'EREIGNIS_FALSCH');
            // Ereignisse vertauscht
            if (zahl >= 2) {
              const tausch = { v: 1, skripte: d.loesung.skripte.map((s, j, a) => ({ wenn: a[(j + 1) % a.length].wenn, tue: s.tue })) };
              assert.strictEqual(mode.check(t, J(tausch)).errorCode, 'EREIGNIS_FALSCH');
              // ein Teil fehlt
              const ohne = { v: 1, skripte: d.loesung.skripte.map((s, j) => ({ wenn: s.wenn, tue: j ? s.tue : [] })) };
              assert.strictEqual(mode.check(t, J(ohne)).errorCode, 'COMPUTER_VERSTEHT');
            }
            // anderer Lösungsweg (D7): Reihenfolge der Programmteile, gehe nach in Einzelschritten
            const anders = { v: 1, skripte: d.loesung.skripte.slice().reverse().map(s => ({ wenn: s.wenn, tue: s.tue.flatMap(b => (b.b === 'gehenach' ? Array.from({ length: b.n }, () => ({ b: 'gehenach', r: b.r, n: 1 })) : [b])) })) };
            assert.ok(mode.check(t, J(anders)).ok, 'anderer Lösungsweg zählt');
            // Palette hat alle Blöcke der Lösung
            for (const b of d.loesung.skripte.flatMap(s => s.tue)) if (b.b === 'sage') assert.ok(d.saetze.includes(b.text));
            fragen[ks2.slice().sort().join('+')] = 1;
          }
        }
        // eva Stufe 4 (S, Fuchs): immer Pixel mit Knopf und mit Antippen, nur die Reihenfolge der Karten wechselt
        assert.ok(keys.size >= (art === 'eva' ? (level.id === 4 && lp !== 'F' ? 1 : 2) : Math.min(N, 30) * 0.5), 'genug verschiedene Aufgaben: ' + keys.size);
        if (art === 'wasPassiert' && N >= 200) {
          assert.ok(codes.EREIGNIS_FALSCH > 0, 'Ablenker EREIGNIS_FALSCH');
          assert.ok(fragen.start && fragen.tipp && (!st.knoepfe || fragen.knopf), 'alle Arten von Eingaben gefragt: ' + J(fragen));
          assert.strictEqual(Object.keys(antwortPlatz).length, Math.min(A.OPTIONEN[lp], level.id === 1 ? 3 : 4), 'richtige Antwort an jeder Stelle');
        }
        if (art === 'welches' && N >= 200) assert.ok(fragen.tipp && fragen.start !== undefined || fragen.tipp, 'Antippen kommt vor');
        if (art === 'gleichzeitig' && N >= 200) {
          if (level.id >= 3) assert.ok(fragen.f1 && fragen.f2, 'beide Figuren werden gefragt');
          assert.strictEqual(Object.keys(antwortPlatz).length, Math.min(A.OPTIONEN[lp], level.id === 1 ? 3 : 4), 'richtige Antwort an jeder Stelle');
        }
      });
    }
  }
}

test('Wirkung: Antippen startet nur die angetippte Figur, Knopf alle Figuren mit diesem Knopf, gleichzeitig', () => {
  const d = { knoepfe: true, figuren: [
    { id: 'f1', bild: 'pixel', start: { x: 2, y: 2, r: 'rechts' }, programm: { v: 1, skripte: [
      { wenn: { typ: 'angetippt' }, tue: [{ b: 'sage', text: 'Hallo!' }] },
      { wenn: { typ: 'knopf', name: 'A' }, tue: [{ b: 'gehenach', r: 'oben', n: 2 }] }] } },
    { id: 'f2', bild: 'katze', start: { x: 6, y: 2, r: 'rechts' }, programm: { v: 1, skripte: [
      { wenn: { typ: 'knopf', name: 'A' }, tue: [{ b: 'gehenach', r: 'links', n: 1 }, { b: 'ton', ton: 'c' }] }] } }] };
  assert.deepStrictEqual(A.eingaben(d).map(e => e.k), ['start', 'tipp:f1', 'tipp:f2', 'knopf:A', 'knopf:B']);
  assert.strictEqual(A.beschreibe(d, 'tipp:f1'), 'Pixel sagt „Hallo!“.');
  assert.strictEqual(A.beschreibe(d, 'tipp:f2'), 'Es passiert nichts.');
  assert.strictEqual(A.beschreibe(d, 'knopf:A'), 'Pixel geht 2 Schritte nach oben. Die Katze geht 1 Schritt nach links und spielt einen Ton.');
  assert.strictEqual(A.beschreibe(d, 'start'), 'Es passiert nichts.');
  const w = A.wirkung(d, 'knopf:A');
  assert.deepStrictEqual([w.f1.x, w.f1.y, w.f2.x, w.f2.y, w.f2.toene], [2, 4, 5, 2, 1]);
  assert.deepStrictEqual(A.zeitplan({ x: 1, y: 1 }, [{ b: 'gehenach', r: 'rechts', n: 2 }, { b: 'sage', text: 'x' }, { b: 'gehenach', r: 'oben', n: 1 }]), [[1, 1], [2, 1], [3, 1], [3, 1], [3, 2]]);
});

test('Prüfung beim Bauen: Ergebnis zählt (D7), Fehlercodes', () => {
  const rng = LA.rng.mulberry32(5);
  const t = A.modes.baue.generate(4, 'S', rng), d = t.data;
  assert.strictEqual(d.auftraege.length, 3);
  // zusätzliche leere Programmteile und doppelte Köpfe stören nicht
  const mehr = { v: 1, skripte: d.loesung.skripte.concat([{ wenn: { typ: 'knopf', name: 'B' }, tue: [] }]) };
  assert.ok(A.modes.baue.check(t, J(mehr)).ok);
  // Start tut zusätzlich etwas → läuft von selbst
  const start = { v: 1, skripte: d.loesung.skripte.concat([{ wenn: { typ: 'start' }, tue: [{ b: 'ton', ton: 'c' }] }]) };
  assert.strictEqual(A.modes.baue.check(t, J(start)).errorCode, 'EREIGNIS_FALSCH');
  // falsche Zahl: kein Code
  const zahl = kopieMit(d.loesung, b => (b.b === 'gehenach' ? Object.assign({}, b, { n: b.n + 1 }) : b));
  const r = A.modes.baue.check(t, J(zahl));
  if (J(zahl) !== J(d.loesung)) { assert.ok(!r.ok); assert.ok(r.errorCode === undefined); }
  assert.strictEqual(A.modes.baue.check(t, '{kaputt').ok, false);
  assert.strictEqual(A.modes.baue.check(t, J({ v: 1, skripte: [] })).errorCode, 'COMPUTER_VERSTEHT');
});
function kopieMit(p, f) { return { v: 1, skripte: p.skripte.map(s => ({ wenn: s.wenn, tue: s.tue.map(f) })) }; }

test('Kindertexte: vollständig, ohne verbotene Wörter, Pixel ohne „er“/„sie“', () => {
  for (const [k, v] of Object.entries(texts)) {
    assert.ok(typeof v === 'string' && v.trim(), k);
    assert.ok(!/\b(Code|Bug|Sprite|Loop|Script|Skript)\b/i.test(v), 'verbotenes Wort in ' + k);
  }
  for (const k of ['ampel', 'rechner', 'foto', 'mikrowelle', 'automat', 'konsole', 'pixel.knopf', 'pixel.tipp']) for (const a of ['e', 'v', 'a']) assert.ok(texts['eva.' + k + '.' + a], k + a);
  for (const m of manifest.modes) { assert.ok(texts['ok.' + m.id], 'Lob ' + m.id); assert.ok(!/Skript|Script/.test(m.title)); }
  for (const s of [0, 1, 2, 3]) assert.ok(texts['res.' + s]);
});

console.log(`${n} Tests bestanden (r4_ereignisse).`);
