/* Generator- und Prüffunktions-Tests von r6_zaehler: node apps/r6_zaehler/tasks.test.js
   Je Übungsform × Stufe × Lernweg 10 000 Aufgaben (R6_N), verteilt auf mehrere Worker. Alles Wesentliche unabhängig nachgerechnet:
   Wege, Zähler und gesammelte Punkte über den Interpreter (LA.Interp mit der Welt der Rasterwelt), die Fehlvorstellung „alter Wert“ mit
   einer eigenen kleinen Rechnung, Abwandlungen (setze ↔ ändere, Runden ± 1) mit eigenem Code.
   Geprüft: gültige Welten, Blöcke der Stufe, genau eine richtige Antwort, Ablenker mit nachgerechnetem Wert und Fehlercode, Zettel höchstens
   sechs Zeilen, Werte klein und nie unter 0; beim Einsammeln Weg fest, Dinge am Ende eines „gehe“, zählen am Ende reicht nicht; beim Bauen
   Lösung angenommen, drei Welten verschieden weit (eine feste Zahl reicht nicht), Palette reicht, Höchstzahl der Blöcke.
   Dazu: Ausführung = Interpreter, jeder Fehlercode durch einen Test, Hilfe 1 findet die Stelle, Kindertexte. */
'use strict';
const assert = require('assert');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/grid.js', 'components/blocks.js']
  .forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app, G = LA.Grid;
const N = Number(process.env.R6_N) || 10000;
const J = x => JSON.stringify(x);
const kopie = x => JSON.parse(JSON.stringify(x));
const prog = tue => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const blocks = p => p.skripte[0].tue;
const OPT = { F: 3, S: 3, Fuchs: 4 }, SPIEL = { F: 3, S: 2, Fuchs: 1 }, MAXW = { F: 12, S: 20, Fuchs: 30 };
const SA = 'ZAEHLER_SETZEN_AENDERN', ALT = 'ZAEHLER_ALT', ANZ = 'SCHLEIFE_ANZAHL±1';
const alle = (bl, f, out) => { out = out || []; for (const b of bl) { f(b) && out.push(b); if (Array.isArray(b.tue)) alle(b.tue, f, out); } return out; };
const mitPfad = (bl, pf, out) => { out = out || []; bl.forEach((b, i) => { const p = (pf || [0, 'tue']).concat(i); out.push({ b, pfad: p }); if (Array.isArray(b.tue)) mitPfad(b.tue, p.concat('tue'), out); }); return out; };
const bei = (bl, pfad, fn) => { const p = prog(kopie(bl)); fn(LA.Programm.knoten(p, pfad)); return blocks(p); };
const ohneZaehler = bl => bl.filter(b => b.b !== 'setze' && b.b !== 'aendere').map(b => (Array.isArray(b.tue) ? Object.assign({}, b, { tue: ohneZaehler(b.tue) }) : b));

/** Lauf über den Interpreter. Zähler am Ende, Weg, Anstoßen; Zeilen (jede Änderung eines Zählers), Runden je „bis“,
    und vor jedem neuen „gehe“ die Zähler und die bis dahin gesammelten Punkte (Werte der Dinge aus punkte). */
function lauf(w, bl, punkte) {
  const welt = G.welt(w), zeilen = [], vorGehe = [], kopfe = {};
  let vorher = '', zVorher = {}, nVorher = 0, ende = null;
  const pkt = n => welt.verlauf.slice(0, n).filter(e => e.t === 'sammle').reduce((s, e) => s + ((punkte || {})[e.art] || 0), 0);
  const ip = LA.Interp.create(prog(bl), welt, { automatisch: false, maxSchritte: 3000, onEnde: e => { ende = e; }, onSchritt: s => {
    const a = s.aktiv[0], key = a ? a.pfad.join('.') : '';
    if (a && (a.b === 'setze' || a.b === 'aendere')) zeilen.push({ pfad: key, b: a.b, wert: s.zaehler[LA.Programm.knoten(prog(bl), a.pfad).z] });
    if (a && a.b === 'bis') kopfe[key] = (kopfe[key] || 0) + 1;
    if (a && a.b === 'gehe' && key !== vorher) vorGehe.push({ zaehler: zVorher, punkte: pkt(nVorher) });
    vorher = key; zVorher = Object.assign({}, s.zaehler); nVorher = welt.verlauf.length;
  } });
  ip.start({ typ: 'start' });
  ip.bisZumEnde();
  const z = welt.zustand(), weg = [[w.figur.x, w.figur.y]];
  for (const e of welt.verlauf) if (e.t === 'schritt') weg.push(e.nach.slice());
  const runden = {};
  for (const [k, n] of Object.entries(kopfe)) runden[k] = n - 1;            // der Kopf prüft einmal mehr, als die Runde läuft
  return { zaehler: ip.zustand().zaehler, weg, ende: z.figur, stoss: welt.verlauf.some(e => e.t === 'stoss'), fertig: !!ende && ende.grund === 'fertig',
    zeilen, vorGehe, punkte: pkt(welt.verlauf.length), schritte: weg.length - 1, runden, gesammelt: z.gesammelt.length };
}
/** Zählt richtig mit (eigene Fassung): vor jedem „gehe“ und am Ende Zähler = Punkte */
const zaehltRichtig = (r, P) => r.fertig && !r.stoss && r.vorGehe.every(x => (x.zaehler[P] || 0) === x.punkte) && (r.zaehler[P] || 0) === r.punkte;
/** „Alter Wert“ (eigene Rechnung, nur Zähler; „bis“ mit Zähler-Bedingung): ändere rechnet vom Wert beim letzten setze aus */
function altWert(bl, P) {
  const z = {}, basis = {};
  let n = 0;
  const geht = bed => { const a = z[bed.z] || 0; return bed.op === '=' ? a === bed.n : bed.op === '<' ? a < bed.n : a > bed.n; };
  const rek = l => { for (const b of l) {
    if (++n > 2000) throw new Error('zu lang');
    if (b.b === 'setze') { z[b.z] = b.n; basis[b.z] = b.n; }
    else if (b.b === 'aendere') z[b.z] = (basis[b.z] || 0) + b.n;
    else if (b.b === 'wiederhole') for (let k = 0; k < b.n; k++) rek(b.tue);
    else if (b.b === 'bis') { let k = 0; while (!geht(b.bed)) { if (++k > 100) throw new Error('zu lang'); rek(b.tue); } }
  } };
  try { rek(bl); } catch (e) { return null; }
  return z[P] || 0;
}
const W = (b, h, figur, dinge, ziele) => ({ b, h, waende: [], figur, ziele: ziele || [], dinge: dinge || [] });

/* ---------------------------------------------------------------- Prüfung der Generatoren (in Workern) */
function generatorTest(art, level, lp) {
  const codes = {};
  const erlaubt = { 1: ['setze', 'aendere', 'gehe', 'drehe'], 2: ['setze', 'aendere', 'gehe', 'drehe'], 3: ['setze', 'aendere', 'gehe', 'drehe', 'wiederhole'], 4: ['setze', 'aendere', 'gehe', 'drehe', 'bis'] };
  const keys = new Set();
  for (let s = 1; s <= N; s++) {
    const rng = LA.rng.mulberry32(s * 2654435761 + level * 7 + lp.length);
    const t = A.modes[art].generate(level, lp, rng), d = t.data;
    const wo = ` (${art} ${level} ${lp} Aufgabe ${s})`;
    keys.add(t.key);
    assert.ok(t.prompt && !/\{\w+\}/.test(t.prompt), 'Auftrag ohne Platzhalter' + wo);
    if (art === 'ende' || art === 'setzen') {
      const w = d.welt, bl = blocks(d.loesung), P = d.z;
      assert.deepStrictEqual(G.pruefe(w), [], 'Welt gültig' + wo);
      assert.strictEqual(w.waende.length + w.dinge.length, 0, 'leere Welt' + wo);
      assert.ok(alle(bl, () => true).every(b => erlaubt[level].includes(b.b)), 'Blöcke der Stufe' + wo);
      assert.ok(alle(bl, b => b.b === 'setze' || b.b === 'aendere').every(b => b.z === P && Number.isInteger(b.n) && b.n >= 0), 'ein Zähler, Zahlen' + wo);
      assert.strictEqual(bl[0].b, 'setze', 'erst setzen' + wo);
      if (level === 1) assert.strictEqual(alle(bl, b => b.b === 'setze').length, 1, 'Stufe 1: einmal setzen' + wo);
      if (level === 2) assert.ok(alle(bl, b => b.b === 'setze').length >= 2, 'Stufe 2: neu setzen' + wo);
      if (level === 3) assert.ok(bl.some(b => b.b === 'wiederhole' && b.tue.some(x => x.b === 'aendere')), 'Stufe 3: ändere in der Wiederholung' + wo);
      if (level === 4) assert.ok(bl.some(b => b.b === 'bis' && b.bed.t === 'zaehler' && b.bed.z === P), 'Stufe 4: bis mit Zähler' + wo);
      const r = lauf(w, bl);
      assert.ok(r.fertig && !r.stoss && r.schritte >= 1, 'läuft durch, Pixel geht' + wo);
      assert.ok(r.zeilen.length <= 6 && r.zeilen.every(x => x.wert >= 0 && x.wert <= MAXW[lp]), 'Zettel: höchstens 6 Zeilen, Werte 0 bis ' + MAXW[lp] + wo);
      const richtig = r.zaehler[P];
      if (art === 'ende') {
        assert.deepStrictEqual(d.zeilen, r.zeilen.map(x => x.wert), 'Zeilen des Zettels' + wo);
        const o = d.optionen;
        assert.strictEqual(o.length, OPT[lp], 'Zahl der Antworten' + wo);
        assert.deepStrictEqual(o.map(x => x.id), ['A', 'B', 'C', 'D'].slice(0, o.length), 'Buchstaben' + wo);
        assert.deepStrictEqual(o.map(x => x.wert), o.map(x => x.wert).slice().sort((a, b) => a - b), 'Zahlen der Größe nach' + wo);
        assert.strictEqual(new Set(o.map(x => x.wert)).size, o.length, 'verschiedene Zahlen' + wo);
        assert.strictEqual(o.filter(x => x.code === null).length, 1, 'genau eine richtige' + wo);
        assert.strictEqual(o.find(x => x.code === null).wert, richtig, 'richtige Zahl = Interpreter' + wo);
        assert.strictEqual(t.solution, o.find(x => x.code === null).id);
        assert.ok(o.some(x => x.code && x.code !== 'falsch'), 'mindestens ein Ablenker mit Fehlercode' + wo);
        const tausch = mitPfad(bl).filter(x => x.b.b === 'setze' || x.b.b === 'aendere').map(x => lauf(w, bei(bl, x.pfad, k => { k.b = k.b === 'setze' ? 'aendere' : 'setze'; })))
          .filter(q => q.fertig).map(q => q.zaehler[P]);
        const anz = [];
        for (const x of mitPfad(bl)) {
          if (x.b.b === 'wiederhole') for (const dd of [-1, 1]) if (x.b.n + dd >= 1) anz.push(lauf(w, bei(bl, x.pfad, k => { k.n = x.b.n + dd; })).zaehler[P]);
          if (x.b.b === 'bis') { const k0 = r.runden[x.pfad.join('.')]; for (const dd of [-1, 1]) if (k0 + dd >= 0) anz.push(lauf(w, bei(bl, x.pfad, k => { delete k.bed; k.b = 'wiederhole'; k.n = k0 + dd; })).zaehler[P]); }
        }
        for (const x of o) {
          if (x.code) codes[x.code] = 1;
          if (x.code === SA) assert.ok(tausch.includes(x.wert), 'setze ↔ ändere nachgerechnet' + wo);
          if (x.code === ALT) assert.strictEqual(x.wert, altWert(bl, P), 'alter Wert nachgerechnet' + wo);
          if (x.code === ANZ) assert.ok(anz.includes(x.wert), 'eine Runde mehr oder weniger nachgerechnet' + wo);
          assert.ok(x.wert >= 0, 'nie unter 0' + wo);
        }
        assert.ok(A.modes.ende.check(t, t.solution).ok);
      } else {
        const st = LA.Programm.knoten(d.loesung, d.pfad);
        assert.ok(st && (st.b === 'setze' || st.b === 'aendere') && J(d.pfad) !== J([0, 'tue', 0]), 'Lücke an einem Zähler-Block' + wo);
        assert.strictEqual(d.ziel, richtig, 'Ziel = Interpreter' + wo);
        assert.ok(t.prompt.includes(String(d.ziel)), 'Ziel im Auftrag' + wo);
        const i = r.zeilen.findIndex(x => x.pfad === d.pfad.join('.'));
        assert.strictEqual(d.vor, i > 0 ? r.zeilen[i - 1].wert : 0, 'Wert vor der Lücke (Hilfe 1)' + wo);
        const o = d.optionen;
        assert.strictEqual(o.length, OPT[lp], 'Zahl der Antworten' + wo);
        const ergebnis = x => { const q = lauf(w, bei(bl, d.pfad, k => { k.b = x.block.b; k.n = x.block.n; })); return q.fertig && !q.stoss ? q.zaehler[P] : null; };
        assert.deepStrictEqual(o.filter(x => ergebnis(x) === d.ziel).map(x => x.id), [t.solution], 'genau ein Block passt' + wo);
        const ok = o.find(x => x.code === null);
        assert.deepStrictEqual([ok.block.b, ok.block.n], [st.b, st.n], 'richtig ist der Block der Lösung' + wo);
        assert.strictEqual(new Set(o.map(x => J(x.block))).size, o.length, 'verschiedene Blöcke' + wo);
        const sa = o.find(x => x.code === SA);
        assert.ok(sa && sa.block.n === st.n && sa.block.b !== st.b, 'setze ↔ ändere mit gleicher Zahl' + wo);
        for (const x of o) {
          if (x.code) codes[x.code] = 1;
          assert.ok(x.block.z === P && x.block.n >= 1, 'Zähler und Zahl' + wo);
          if (x.code === ALT) {
            const vorSetze = r.zeilen.slice(0, i).reverse().find(q => q.b === 'setze');
            assert.ok(x.block.b === 'aendere' && vorSetze && x.block.n === r.zeilen[i].wert - vorSetze.wert, 'alter Wert: ändere um (Wert danach − Wert beim letzten setze)' + wo);
          }
        }
      }
    } else if (art === 'sammeln') {
      const w = d.welt, P = d.z, weg = blocks(d.weg), lsg = blocks(d.loesung);
      assert.deepStrictEqual(G.pruefe(w), [], 'Welt gültig' + wo);
      assert.ok(alle(weg, () => true).every(b => ['gehe', 'drehe', 'wiederhole'].includes(b.b)), 'Weg aus Bewegungen' + wo);
      assert.deepStrictEqual(ohneZaehler(lsg), weg, 'Lösung = Weg mit Zähler-Blöcken' + wo);
      assert.ok(alle(lsg, b => b.b === 'setze' || b.b === 'aendere').every(b => b.z === P), 'ein Zähler' + wo);
      assert.deepStrictEqual(d.fest, mitPfad(weg).map(x => x.pfad), 'alle Bewegungen fest' + wo);
      assert.deepStrictEqual(d.punkte, level === 4 ? { beere: 1, muenze: 2 } : { muenze: 1 }, 'Punkte der Dinge' + wo);
      if (level === 4) assert.deepStrictEqual(new Set(w.dinge.map(x => x.art)).size, 2, 'Stufe 4: Beeren und Münzen' + wo);
      if (level >= 3) assert.ok(weg.some(b => b.b === 'wiederhole'), 'Stufe 3 und 4: Wiederholung' + wo);
      const r = lauf(w, lsg, d.punkte);
      assert.strictEqual(r.gesammelt, w.dinge.length, 'alle Dinge gesammelt' + wo);
      assert.ok(r.punkte >= 2, 'mindestens 2 Punkte' + wo);
      assert.ok(zaehltRichtig(r, P), 'Lösung zählt richtig (Interpreter)' + wo);
      assert.ok(A.modes.sammeln.check(t, t.solution).ok, 'Lösung angenommen' + wo);
      assert.ok(!A.modes.sammeln.check(t, J(d.weg)).ok && !zaehltRichtig(lauf(w, weg, d.punkte), P), 'ohne Zählen: nicht angenommen' + wo);
      const amEnde = weg.concat(alle(lsg, b => b.b === 'aendere'));
      assert.ok(!zaehltRichtig(lauf(w, amEnde, d.punkte), P) && !A.modes.sammeln.check(t, J(prog(amEnde))).ok, 'erst am Ende zählen reicht nicht' + wo);
      // setze statt ändere (überall): nicht angenommen, Code setze/ändere
      const s1 = JSON.parse(J(lsg).replace(/"b":"aendere"/g, '"b":"setze"'));
      const rs = A.modes.sammeln.check(t, J(prog(s1)));
      assert.ok(!rs.ok && !zaehltRichtig(lauf(w, s1, d.punkte), P), 'setze statt ändere: nicht angenommen' + wo);
      if (alle(lsg, b => b.b === 'aendere').length === 1) { assert.strictEqual(rs.errorCode, SA, 'setze statt ändere: Fehlercode' + wo); codes.sa = 1; }
      assert.strictEqual(t.max, LA.Programm.zaehle(d.loesung) + SPIEL[lp], 'Höchstzahl' + wo);
      const pal = A.palette(d, level).map(b => b.b);
      assert.ok(alle(lsg, b => b.b === 'aendere' || b.b === 'setze').every(b => pal.includes(b.b)), 'Palette reicht' + wo);
      // Dinge liegen am Ende eines „gehe“
      const enden = new Set(A.gehEnden(w, weg).map(e => e.feld.join(',')));
      assert.ok(w.dinge.every(x => enden.has(x.x + ',' + x.y)), 'Dinge am Ende eines „gehe“' + wo);
    } else {
      const ws = d.welten, bl = blocks(d.loesung), soll = d.soll;
      assert.strictEqual(ws.length, level <= 2 ? 1 : 3, 'Zahl der Welten' + wo);
      for (const w of ws) {
        assert.deepStrictEqual(G.pruefe(w), [], 'Welt gültig' + wo);
        assert.strictEqual(w.waende.length, 0, 'ohne Wände' + wo);
        const r = lauf(w, bl);
        assert.ok(r.fertig && !r.stoss && r.ende.x === w.ziele[0][0] && r.ende.y === w.ziele[0][1], 'Lösung am Stern' + wo);
        assert.strictEqual(r.zaehler[soll.z], soll.a + soll.b * r.schritte, 'Zähler = a + b · Schritte' + wo);
      }
      assert.ok(A.modes.baue.check(t, t.solution).ok, 'Lösung angenommen' + wo);
      if (level >= 3) {
        assert.strictEqual(new Set(ws.map(w => J(w.figur))).size, 1, 'gleicher Start' + wo);
        assert.strictEqual(new Set(ws.map(w => w.b + 'x' + w.h)).size, 3, 'verschieden groß' + wo);
        const n = ws.map(w => lauf(w, bl).schritte);
        assert.ok(new Set(n).size >= 2, 'verschieden weit' + wo);
        // ohne Zählen: gerade so weit wie in Welt 1, dann die Zahl hinschreiben – klappt nicht überall
        const fest = (soll.a ? [{ b: 'setze', z: soll.z, n: soll.a + soll.b * n[0] }] : [{ b: 'setze', z: soll.z, n: n[0] }]).concat([{ b: 'bis', bed: { t: 'beruehrt', was: 'rand' }, tue: [{ b: 'gehe', n: 1 }] }]);
        assert.ok(!A.modes.baue.check(t, J(prog(fest))).ok, 'eine feste Zahl reicht nicht' + wo);
        if (level === 4) assert.ok(t.prompt.includes(String(soll.a)) && t.prompt.includes(String(soll.b)), 'a und b im Auftrag' + wo);
      }
      assert.strictEqual(t.max, LA.Programm.zaehle(d.loesung) + SPIEL[lp], 'Höchstzahl' + wo);
      const pal = A.palette(d, level);
      const pk = pal.map(b => (typeof b === 'string' ? b : b.b));
      assert.ok(alle(bl, () => true).every(b => pk.includes(b.b)), 'Palette reicht' + wo);
      // setze statt ändere beim Zählen: Code
      const s1 = JSON.parse(J(bl).replace(/"b":"aendere"/g, '"b":"setze"'));
      const rs = A.modes.baue.check(t, J(prog(s1)));
      assert.ok(!rs.ok, 'setze statt ändere: nicht angenommen' + wo);
      if (alle(bl, b => b.b === 'aendere').length === 1) { assert.strictEqual(rs.errorCode, SA, 'setze statt ändere: Fehlercode' + wo); codes.sa = 1; }
      for (const x of mitPfad(bl)) if (x.b.b === 'wiederhole') {
        const rr = A.modes.baue.check(t, J(prog(bei(bl, x.pfad, k => { k.n = x.b.n + 1; }))));
        assert.ok(!rr.ok, 'eine Runde mehr: nicht angenommen' + wo);
        if (rr.errorCode) { assert.strictEqual(rr.errorCode, ANZ, 'eine Runde mehr: Fehlercode' + wo); codes.anz = 1; }
      }
    }
  }
  assert.ok(keys.size > Math.min(N, 30) * 0.5, 'genug verschiedene Aufgaben (' + keys.size + ')');
  return codes;
}

/* ---------------------------------------------------------------- Einzeltests */
function einzeltests(test) {
  test('Ausführung = Interpreter (1000 Zufallsprogramme mit Zählern, Wiederholungen, „bis“, Dingen)', () => {
    const rng = LA.rng.mulberry32(42);
    const zufall = tief => {
      const out = [], k = rng.int(1, 4);
      for (let i = 0; i < k; i++) {
        const x = rng.next();
        if (x < 0.25) out.push({ b: 'gehe', n: rng.int(1, 2) });
        else if (x < 0.4) out.push({ b: 'drehe', r: rng.pick(['links', 'rechts']) });
        else if (x < 0.55) out.push({ b: 'setze', z: rng.pick(['A', 'B']), n: rng.int(0, 5) });
        else if (x < 0.75) out.push({ b: 'aendere', z: rng.pick(['A', 'B']), n: rng.int(-2, 3) });
        else if (x < 0.87 && tief < 2) out.push({ b: 'wiederhole', n: rng.int(1, 3), tue: zufall(tief + 1) });
        else if (tief < 2) out.push({ b: 'bis', bed: rng.chance(0.5) ? { t: 'zaehler', z: 'A', op: rng.pick(['=', '<', '>']), n: rng.int(0, 6) } : { t: 'beruehrt', was: 'rand' }, tue: zufall(tief + 1) });
      }
      return out;
    };
    let verglichen = 0;
    for (let i = 0; i < 1000; i++) {
      const w = W(6, 5, { x: rng.int(1, 6), y: rng.int(1, 5), r: rng.pick(['oben', 'rechts', 'unten', 'links']) },
        Array.from({ length: rng.int(0, 4) }, () => ({ x: rng.int(1, 6), y: rng.int(1, 5), art: rng.pick(['muenze', 'beere']) })).filter((d, k, a) => a.findIndex(e => e.x === d.x && e.y === d.y) === k));
      const bl = zufall(0), punkte = { muenze: 2, beere: 1 };
      const a = A.fuehre(w, bl, { punkte, grenze: 600 }), b = lauf(w, bl, punkte);
      if (a.lang || !b.fertig && !b.stoss) continue;
      verglichen++;
      assert.deepStrictEqual(a.weg, b.weg, 'Weg ' + J(bl));
      assert.strictEqual(a.stoss, b.stoss, 'Anstoßen ' + J(bl));
      for (const z of ['A', 'B']) assert.strictEqual(a.zaehler[z] || 0, b.zaehler[z] || 0, 'Zähler ' + z + ' ' + J(bl));
      assert.strictEqual(a.punkte, b.punkte, 'Punkte ' + J(bl));
      assert.deepStrictEqual(a.zeilen.map(x => x.wert), b.zeilen.map(x => x.wert), 'Zeilen ' + J(bl));
      assert.deepStrictEqual(a.vorGehe, b.vorGehe, 'vor jedem gehe ' + J(bl));
      if (!a.stoss) for (const [k, n] of Object.entries(a.runden)) if (b.runden[k] != null && k.split('.').length === 3) assert.strictEqual(n, b.runden[k], 'Runden ' + J(bl));
    }
    assert.ok(verglichen > 700, 'genug Programme verglichen (' + verglichen + ')');
  });
  test('Fehlvorstellungen in der Ausführung: setze ↔ ändere, alter Wert, Runden', () => {
    const w = W(6, 5, { x: 1, y: 1, r: 'rechts' });
    const bl = [{ b: 'setze', z: 'P', n: 2 }, { b: 'aendere', z: 'P', n: 3 }, { b: 'gehe', n: 1 }, { b: 'aendere', z: 'P', n: 1 }];
    assert.strictEqual(A.fuehre(w, bl).zaehler.P, 6);
    assert.strictEqual(A.fuehre(w, bl, { mod: 'alt' }).zaehler.P, 3, 'alter Wert: 2 + 1');
    assert.strictEqual(altWert(bl, 'P'), 3);
    assert.strictEqual(A.fuehre(w, A.tauscheVerb(bl, [0, 'tue', 1])).zaehler.P, 4, 'setze auf 3, dann + 1');
    const sch = [{ b: 'setze', z: 'P', n: 0 }, { b: 'wiederhole', n: 3, tue: [{ b: 'gehe', n: 1 }, { b: 'aendere', z: 'P', n: 2 }] }];
    assert.strictEqual(A.fuehre(w, sch).zaehler.P, 6);
    assert.strictEqual(A.fuehre(w, sch, { mod: 'alt' }).zaehler.P, 2, 'alter Wert in der Schleife: 0 + 2');
    const ab = A.abwandlungen(sch, w).map(x => ({ code: x.code, wert: A.fuehre(w, x.bl).zaehler.P }));
    assert.ok(ab.some(x => x.code === 'SCHLEIFE_ANZAHL±1' && x.wert === 4) && ab.some(x => x.code === 'SCHLEIFE_ANZAHL±1' && x.wert === 8));
    assert.ok(ab.some(x => x.code === 'ZAEHLER_SETZEN_AENDERN' && x.wert === 2), 'setze auf 2 in der Schleife');
    const bis = [{ b: 'setze', z: 'P', n: 1 }, { b: 'bis', bed: { t: 'zaehler', z: 'P', op: '>', n: 6 }, tue: [{ b: 'gehe', n: 1 }, { b: 'aendere', z: 'P', n: 2 }] }];
    const r = A.fuehre(w, bis);
    assert.strictEqual(r.zaehler.P, 7);
    assert.strictEqual(r.runden['0.tue.1'], 3);
    const ab2 = A.abwandlungen(bis, w).filter(x => x.code === 'SCHLEIFE_ANZAHL±1').map(x => A.fuehre(w, x.bl).zaehler.P).sort();
    assert.deepStrictEqual(ab2, [5, 9], '„bis“: eine Runde weniger oder mehr');
  });
  test('Einsammeln: zählen, sobald Pixel etwas aufgesammelt hat; Fehlercode setze ↔ ändere; Hilfe 1 findet das „gehe“', () => {
    const w = W(6, 3, { x: 1, y: 1, r: 'rechts' }, [{ x: 2, y: 1, art: 'muenze' }, { x: 4, y: 1, art: 'muenze' }]);
    const weg = [{ b: 'gehe', n: 1 }, { b: 'gehe', n: 1 }, { b: 'gehe', n: 1 }, { b: 'gehe', n: 1 }];
    const lsg = [weg[0], { b: 'aendere', z: 'P', n: 1 }, weg[1], weg[2], { b: 'aendere', z: 'P', n: 1 }, weg[3]];
    const d = { art: 'sammeln', welt: w, weg: prog(weg), loesung: prog(lsg), z: 'P', punkte: { muenze: 1 } };
    assert.ok(A.pruefeSammeln(d, lsg).ok);
    assert.ok(A.pruefeSammeln(d, lsg.concat([{ b: 'drehe', r: 'links' }].slice(0, 0))).ok);
    const spaet = [weg[0], weg[1], { b: 'aendere', z: 'P', n: 1 }, weg[2], { b: 'aendere', z: 'P', n: 1 }, weg[3]];
    assert.deepStrictEqual(A.pruefeSammeln(d, spaet), { ok: false, punkte: 1, zeigt: 0 }, 'zu spät gezählt: kein Code');
    const st = [weg[0], { b: 'setze', z: 'P', n: 1 }, weg[1], weg[2], { b: 'setze', z: 'P', n: 1 }, weg[3]];
    assert.strictEqual(A.pruefeSammeln(d, st).errorCode, 'ZAEHLER_SETZEN_AENDERN', 'zweimal setze auf 1');
    assert.ok(!A.pruefeSammeln(d, weg.slice(0, 3)).ok, 'anderer Weg: nicht angenommen');
    const h = A.taktFehlerSammeln(d, spaet);
    assert.deepStrictEqual([h.punkte, h.zeigt], [1, 0]);
    assert.strictEqual(h.takt, 1, 'vor dem zweiten „gehe“ (nach Takt 1) anhalten');
    const amEnde = weg.concat([{ b: 'aendere', z: 'P', n: 2 }]);
    assert.deepStrictEqual(A.taktFehlerSammeln(d, amEnde), { takt: 1, punkte: 1, zeigt: 0 });
    assert.strictEqual(A.taktFehlerSammeln(d, lsg), null);
  });
  test('Bauen: Fehlercodes setze ↔ ändere und eine Runde mehr; Hilfe 1 nennt Welt und Werte', () => {
    const w = W(6, 3, { x: 1, y: 1, r: 'rechts' }, [], [[4, 1]]);
    const d = { art: 'baue', welten: [w], soll: { z: 'S', a: 0, b: 1 } };
    const lsg = [{ b: 'wiederhole', n: 3, tue: [{ b: 'gehe', n: 1 }, { b: 'aendere', z: 'S', n: 1 }] }];
    assert.ok(A.pruefeBau(d, lsg).ok);
    assert.ok(A.pruefeBau(d, [{ b: 'gehe', n: 3 }, { b: 'setze', z: 'S', n: 3 }]).ok, 'D7: auch so stimmt das Ergebnis');
    assert.strictEqual(A.pruefeBau(d, [{ b: 'wiederhole', n: 3, tue: [{ b: 'gehe', n: 1 }, { b: 'setze', z: 'S', n: 1 }] }]).errorCode, 'ZAEHLER_SETZEN_AENDERN');
    assert.strictEqual(A.pruefeBau(d, [{ b: 'wiederhole', n: 3, tue: [{ b: 'gehe', n: 1 }] }, { b: 'wiederhole', n: 2, tue: [{ b: 'aendere', z: 'S', n: 1 }] }]).errorCode, 'SCHLEIFE_ANZAHL±1');
    assert.strictEqual(A.pruefeBau(d, [{ b: 'gehe', n: 3 }]).errorCode, undefined, 'nicht gezählt: kein Code');
    assert.deepStrictEqual(A.abweichung(d, [{ b: 'gehe', n: 3 }]), { welt: 0, grund: 'zaehler', ist: 0, soll: 3 });
    assert.deepStrictEqual(A.abweichung(d, [{ b: 'gehe', n: 2 }, { b: 'setze', z: 'S', n: 2 }]), { welt: 0, grund: 'ziel', ist: 2, soll: 2 });
    assert.strictEqual(A.abweichung(d, lsg), null);
  });
  test('Kindertexte: vollständig, ohne verbotene Wörter, Pixel ohne „er“/„sie“; Blöcke in Worten', () => {
    for (const [k, v] of Object.entries(texts)) {
      assert.ok(typeof v === 'string' && v.trim(), k);
      assert.ok(!/\b(Code|Bug|Sprite|Loop|Script|Skript)\b/i.test(v), 'verbotenes Wort in ' + k);
      assert.ok(!/Pixel[^.?!]*\b(er|sie|ihm|ihr|sein|seine)\b/.test(v), '„er“/„sie“ für Pixel in ' + k);
    }
    for (const m of manifest.modes) for (const k of ['m.', 'ok.']) assert.ok(texts[k + m.id], k + m.id);
    for (const k of ['p.ende', 'p.setzen', 'p.sammeln', 'p.sammeln.4', 'p.baue.1', 'p.baue.2', 'p.baue.3', 'p.baue.4']) assert.ok(texts[k], k);
    assert.strictEqual(A.blockWort({ b: 'setze', z: 'Punkte', n: 3 }), 'setze Punkte auf 3');
    assert.strictEqual(A.blockWort({ b: 'aendere', z: 'Punkte', n: 2 }), 'ändere Punkte um 2');
    assert.deepStrictEqual(Object.keys(manifest.errorCodes), [SA, ALT, ANZ]);
  });
}

/* ---------------------------------------------------------------- Ablauf: Einzeltests hier, Generatoren in Workern */
if (isMainThread) {
  let n = 0;
  const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
  einzeltests(test);
  const jobs = [];
  for (const m of manifest.modes) for (const l of manifest.levels) for (const lp of m.profiles) jobs.push({ art: m.id, level: l.id, lp });
  const ergebnis = new Array(jobs.length), codes = {};
  let naechst = 0, fertig = 0, fehler = null, gedruckt = 0;
  const druck = () => { while (gedruckt < jobs.length && ergebnis[gedruckt]) { const j = jobs[gedruckt]; console.log(`  ✔ Generator ${j.art} · Stufe ${j.level} · Lernweg ${j.lp}: ${N} Aufgaben`); n++; gedruckt++; } };
  const start = () => {
    if (naechst >= jobs.length) return;
    const i = naechst++, wk = new Worker(__filename, { workerData: jobs[i] });
    wk.on('message', m => {
      if (m.fehler) { fehler = fehler || `Generator ${jobs[i].art} · Stufe ${jobs[i].level} · Lernweg ${jobs[i].lp}: ${m.fehler}`; }
      else { ergebnis[i] = true; for (const c of Object.keys(m.codes)) (codes[jobs[i].art] = codes[jobs[i].art] || {})[c] = 1; }
    });
    wk.on('error', e => { fehler = fehler || String(e && e.stack || e); });
    wk.on('exit', () => {
      fertig++; druck();
      if (fehler) { console.error('  ✘ ' + fehler); process.exit(1); }
      if (fertig === jobs.length) {
        // jeder Fehlercode kommt über die Generatoren vor
        assert.ok(codes.ende && codes.ende[SA] && codes.ende[ALT] && codes.ende[ANZ], 'Was zeigt der Zähler: alle drei Codes');
        assert.ok(codes.setzen && codes.setzen[SA] && codes.setzen[ALT], 'Setzen oder ändern: setze/ändere und alter Wert');
        assert.ok(codes.sammeln && codes.sammeln.sa, 'Einsammeln: setze/ändere');
        assert.ok(codes.baue && codes.baue.sa && codes.baue.anz, 'Bauen: setze/ändere und Runden');
        console.log('  ✔ jeder Fehlercode kommt in den Aufgaben vor');
        console.log(`${n + 1} Tests bestanden (r6_zaehler).`);
      } else start();
    });
  };
  const P = Math.max(1, Math.min(jobs.length, (require('os').availableParallelism ? require('os').availableParallelism() : 4) - 2, 14));
  for (let k = 0; k < P; k++) start();
} else {
  try { parentPort.postMessage({ codes: generatorTest(workerData.art, workerData.level, workerData.lp) }); }
  catch (e) { parentPort.postMessage({ fehler: (e && e.message) || String(e) }); }
}
