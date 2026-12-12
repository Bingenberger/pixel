/* r6_zaehler – Zähler (Modul 6, CODING_LERNAPPS.md 5.8, Auftrag 14). Rasterwelt (core/components/grid), Sicht von Pixel (gehe, drehe),
   Blockeditor (blocks, Kartenansicht) mit den Zähler-Blöcken „setze Zähler auf n“ und „ändere Zähler um n“ (5.5, Stufe 5).
   Übungsformen nach D2: Was zeigt der Zähler am Ende? (1, Zettel zum Mitschreiben) · Setzen oder ändern? (2) ·
   Punkte zählen beim Einsammeln (3) · Baue ein Zählprogramm (4).
   Stufen: 1 setze und ändere, gerade Wege · 2 neu setzen mitten im Programm, Wege mit Kurve · 3 Zähler in einer Wiederholung ·
   4 „wiederhole bis …“ (bis der Zähler einen Wert erreicht, bis zum Rand), zwei Arten von Punkten.
   Aufgaben entstehen aus der Lösung (5.7). Geprüft wird das Ergebnis (D7): der Wert des Zählers (beim Einsammeln: zu jeder Zeit so viele
   Punkte, wie Pixel gesammelt hat), dazu Pixel am Stern. Fehlercodes aus gezielt abgewandelten Programmen: setze und ändere vertauscht
   (ZAEHLER_SETZEN_AENDERN), jedes „ändere“ vom letzten „setze“ aus gerechnet (ZAEHLER_ALT), eine Runde mehr oder weniger (SCHLEIFE_ANZAHL±1). */
(function (g) {
  'use strict';
  const LA = g.LA;
  const R = ['oben', 'rechts', 'unten', 'links'];
  const CODE = { sa: 'ZAEHLER_SETZEN_AENDERN', alt: 'ZAEHLER_ALT', anzahl: 'SCHLEIFE_ANZAHL±1' };
  const BUCHSTABEN = ['A', 'B', 'C', 'D'];
  const OPTIONEN = { F: 3, S: 3, Fuchs: 4 };
  const SPIEL = { F: 3, S: 2, Fuchs: 1 };                                  // Bauen und Einsammeln: so viele Blöcke mehr als die Lösung
  const WELTEN = 3;
  const MAX_WERT = { F: 12, S: 20, Fuchs: 30 };                            // größter Wert, den ein Zähler in einer Aufgabe annimmt
  const MAX_ZEILEN = 6;                                                    // so oft ändert sich der Zähler beim Lesen höchstens (Zettel)
  const PUNKTE = { 1: { muenze: 1 }, 2: { muenze: 1 }, 3: { muenze: 1 }, 4: { beere: 1, muenze: 2 } };
  const RAND = { t: 'beruehrt', was: 'rand' };
  const stufe = level => Math.min(4, Math.max(1, level || 1));

  /* ================================================================ Logik (ohne DOM, in Node testbar) */
  const kopie = x => JSON.parse(JSON.stringify(x));
  const J = x => JSON.stringify(x);
  const prog = bloecke => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bloecke }] });
  const bloeckeVon = p => (p && p.skripte && p.skripte[0] && Array.isArray(p.skripte[0].tue) ? p.skripte[0].tue : []);
  const gehe = n => ({ b: 'gehe', n });
  const drehe = r => ({ b: 'drehe', r });
  const setze = (z, n) => ({ b: 'setze', z, n });
  const aendere = (z, n) => ({ b: 'aendere', z, n });
  const istZaehler = b => !!b && (b.b === 'setze' || b.b === 'aendere');
  const istSchleife = b => !!b && (b.b === 'wiederhole' || b.b === 'bis') && Array.isArray(b.tue);
  const name = k => LA.t('z.' + k);                                        // Zählernamen sind Kindertexte („Punkte“, „Schritte“)
  function programmAus(antwort) {
    if (antwort == null) return null;
    let p = antwort;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
    if (!p || typeof p !== 'object' || !Array.isArray(p.skripte)) return null;
    return LA.Programm.laden(p).programm;
  }
  /** Alle Blöcke mit Pfad (Pfade wie in programm.js: [0, "tue", i, "tue", j]) */
  function alleMitPfad(bl, pf, out) {
    out = out || [];
    bl.forEach((b, i) => { const p = (pf || [0, 'tue']).concat(i); out.push({ b, pfad: p }); if (Array.isArray(b.tue)) alleMitPfad(b.tue, p.concat('tue'), out); });
    return out;
  }
  const knoten = (bl, pfad) => LA.Programm.knoten(prog(bl), pfad);
  function aendereBei(bl, pfad, fn) { const p = prog(kopie(bl)); fn(LA.Programm.knoten(p, pfad)); return bloeckeVon(p); }
  /** setze ↔ ändere an einer Stelle (gleiche Zahl) */
  const tauscheVerb = (bl, pfad) => aendereBei(bl, pfad, k => { k.b = k.b === 'setze' ? 'aendere' : 'setze'; });

  /* ---------- Ausführung (eigene, kleine Ausführung über die Welt der Rasterwelt) ----------
     Rechnet wie der Interpreter (Test: gleiche Wege und Zählerwerte wie LA.Interp). Dazu hält sie fest: jede Änderung eines Zählers
     (Zeilen für den Zettel), vor jedem „gehe“ die Zähler und die gesammelten Punkte, die Runden jeder Wiederholung mit „bis“.
     mod „alt“: jedes „ändere um“ rechnet vom Wert beim letzten „setze auf“ (bzw. 0) aus, nicht vom aktuellen Wert (ZAEHLER_ALT). */
  function fuehre(welt, bl, opts) {
    const o = opts || {}, w = LA.Grid.welt(welt), wert = o.punkte || {};
    const z = {}, basis = {}, st = { n: 0, lang: false, stoss: false, zeilen: [], vorGehe: [], runden: {}, punkte: 0 };
    const grenze = o.grenze || 400;
    const zuLang = () => { if (++st.n > grenze) st.lang = true; return st.lang; };
    const frage = bed => {
      if (!bed) return false;
      if (bed.t === 'zaehler') { const a = z[bed.z] || 0, b = bed.n; return bed.op === '=' ? a === b : bed.op === '<' ? a < b : a > b; }
      if (bed.t === 'frei') return !!w.frage('frei', { wo: bed.wo });
      if (bed.t === 'beruehrt') return !!w.frage('beruehrt', { was: bed.was });
      return false;
    };
    const bewege = b => {
      const n0 = w.verlauf.length;
      if (b.b === 'gehe') st.vorGehe.push({ zaehler: Object.assign({}, z), punkte: st.punkte });
      const r = w.tue(b.b, b.b === 'gehe' ? { n: b.n } : { r: b.r });
      for (const e of w.verlauf.slice(n0)) if (e.t === 'sammle') st.punkte += wert[e.art] || 0;
      if (r && r.stopp === 'wand') st.stoss = true;                      // wie der Interpreter: Anstoßen beendet das Programm
    };
    const lauf = (liste, pfad) => {
      for (let i = 0; i < liste.length && !st.lang && !st.stoss; i++) {
        if (zuLang()) return;
        const b = liste[i], pf = pfad.concat(i), key = pf.join('.');
        if (b.b === 'gehe' || b.b === 'drehe') bewege(b);
        else if (b.b === 'setze' || b.b === 'aendere') {
          const n = typeof b.n === 'number' ? b.n : 0;
          if (b.b === 'setze') { z[b.z] = n; basis[b.z] = n; }
          else z[b.z] = o.mod === 'alt' ? (basis[b.z] || 0) + n : (z[b.z] || 0) + n;
          st.zeilen.push({ pfad: key, b: b.b, z: b.z, wert: z[b.z] });
        }
        else if (b.b === 'wiederhole') { for (let k = 0; k < b.n && !st.lang && !st.stoss; k++) lauf(b.tue, pf.concat('tue')); }
        else if (b.b === 'bis') {
          st.runden[key] = st.runden[key] || 0;
          while (!st.lang && !st.stoss && !frage(b.bed)) { if (zuLang()) return; st.runden[key]++; lauf(b.tue, pf.concat('tue')); }
        }
      }
    };
    lauf(bl, [0, 'tue']);
    const zu = w.zustand(), weg = [[welt.figur.x, welt.figur.y]];
    for (const e of w.verlauf) if (e.t === 'schritt') weg.push(e.nach.slice());
    return { weg, ende: { x: zu.figur.x, y: zu.figur.y, r: zu.figur.r }, stoss: st.stoss, lang: st.lang, zaehler: Object.assign({}, z), zeilen: st.zeilen,
      vorGehe: st.vorGehe, punkte: st.punkte, schritte: weg.length - 1, runden: st.runden, gesammelt: zu.gesammelt.length };
  }

  /* ---------- Welten ---------- */
  const startVon = (rng, b, h, lp) => ({ x: rng.int(1, b), y: rng.int(1, h), r: lp === 'F' ? 'rechts' : rng.pick(R) });
  /** Leere Welt, in der das Programm ohne Anstoßen durchläuft (Start wird gesucht) */
  function weltFuer(bl, b, h, lp, rng, passt) {
    for (let v = 0; v < 60; v++) {
      const w = { b, h, waende: [], figur: startVon(rng, b, h, lp), ziele: [], dinge: [] };
      const r = fuehre(w, bl);
      if (r.stoss || r.lang) continue;
      if (passt && !passt(r, w)) continue;
      return { welt: w, lauf: r };
    }
    return null;
  }

  /* ---------- Programme zum Lesen (ende, setzen) ---------- */
  function bewegung(rng, lp) {
    if (lp === 'F') return rng.chance(0.7) ? gehe(1) : drehe(rng.pick(['links', 'rechts']));
    return rng.chance(0.65) ? gehe(rng.int(1, 2)) : drehe(rng.pick(['links', 'rechts']));
  }
  /** Programm mit dem Zähler P. Stufe 1: setze, dann ändere · 2: noch einmal setzen · 3: ändere in „wiederhole n-mal“ ·
      4: „wiederhole bis P = / > T“. Zwischen den Zähler-Blöcken geht Pixel. */
  function zaehlProgramm(level, lp, rng, P) {
    const F = lp === 'F', klein = F ? 3 : 5, schritt = () => rng.int(1, F ? 2 : 3);
    const bl = [setze(P, rng.int(0, klein))];
    const mitBewegung = (x, p) => { if (rng.chance(p)) bl.push(bewegung(rng, lp)); bl.push(x); };
    if (level === 1) {
      const k = F ? rng.int(1, 2) : rng.int(2, 3);
      for (let i = 0; i < k; i++) mitBewegung(aendere(P, schritt()), 0.8);
    } else if (level === 2) {
      const muster = lp === 'Fuchs' && rng.chance(0.5) ? 'AASA' : rng.pick(['ASA', 'ASA', 'AAS']);
      for (const c of muster) mitBewegung(c === 'A' ? aendere(P, schritt()) : setze(P, rng.int(1, F ? 6 : 9)), 0.6);
      if (muster === 'AAS') mitBewegung(aendere(P, schritt()), 0.6);
    } else if (level === 3) {
      if (rng.chance(0.5)) bl.push(bewegung(rng, lp));
      const koerper = rng.chance(0.6) ? [gehe(1), aendere(P, schritt())] : [aendere(P, schritt()), gehe(1)];
      if (!F && rng.chance(0.25)) koerper.push(drehe(rng.pick(['links', 'rechts'])));
      bl.push({ b: 'wiederhole', n: rng.int(2, F ? 3 : 4), tue: koerper });
      if (lp === 'Fuchs' && rng.chance(0.5)) mitBewegung(aendere(P, schritt()), 0.5);
    } else {
      bl[0] = setze(P, rng.int(0, F ? 2 : 4));
      const a = bl[0].n, b = schritt(), k = rng.int(2, F ? 3 : 4), op = F || rng.chance(0.5) ? '=' : '>';
      const T = op === '=' ? a + k * b : rng.int(a + (k - 1) * b, a + k * b - 1);
      bl.push({ b: 'bis', bed: { t: 'zaehler', z: P, op, n: T }, tue: [gehe(1), aendere(P, b)] });
      if (lp === 'Fuchs' && rng.chance(0.4)) mitBewegung(aendere(P, schritt()), 0.5);
    }
    return bl;
  }
  /** Zähler-Werte bleiben klein und nie unter 0; der Zettel hat höchstens MAX_ZEILEN Zeilen */
  const lesbar = (r, P, lp) => !r.lang && !r.stoss && r.zeilen.length <= MAX_ZEILEN && r.zeilen.every(x => x.wert >= 0 && x.wert <= MAX_WERT[lp]) && r.schritte >= 1;

  /** Abwandlungen für Ablenker und Fehlercodes: [{ bl, code }] */
  function abwandlungen(bl, w) {
    const out = [];
    for (const { b, pfad } of alleMitPfad(bl)) {
      if (istZaehler(b)) out.push({ bl: tauscheVerb(bl, pfad), code: CODE.sa });
      if (b.b === 'wiederhole') for (const d of [-1, 1]) if (b.n + d >= 1) out.push({ bl: aendereBei(bl, pfad, k => { k.n = b.n + d; }), code: CODE.anzahl });
    }
    // „bis“: eine Runde mehr oder weniger (als feste Zahl von Runden gerechnet)
    if (w) {
      const r = fuehre(w, bl);
      for (const { b, pfad } of alleMitPfad(bl)) {
        if (b.b !== 'bis') continue;
        const k = r.runden[pfad.join('.')] || 0;
        for (const d of [-1, 1]) if (k + d >= 0) out.push({ bl: aendereBei(bl, pfad, x => { delete x.bed; x.b = 'wiederhole'; x.n = k + d; }), code: CODE.anzahl });
      }
    }
    return out;
  }

  /* ---------- Übungsform „Was zeigt der Zähler am Ende?“ ---------- */
  function endeAufgabe(level, lp, rng) {
    const zahl = OPTIONEN[lp] || 3, P = name('punkte');
    for (let v = 0; v < 4000; v++) {
      const bl = zaehlProgramm(level, lp, rng, P);
      const ge = weltFuer(bl, 6, 5, lp, rng, r => lesbar(r, P, lp));
      if (!ge) continue;
      const w = ge.welt, richtig = ge.lauf.zaehler[P];
      const kand = [];
      const nimm = (x, code) => { if (Number.isInteger(x) && x >= 0 && x <= MAX_WERT[lp] + 5 && x !== richtig) kand.push({ wert: x, code }); };
      for (const a of abwandlungen(bl, w)) { const r = fuehre(w, a.bl); if (!r.lang && !r.stoss) nimm(r.zaehler[P], a.code); }   // nur Programme, die zu Ende laufen
      const alt = fuehre(w, bl, { mod: 'alt' });
      if (!alt.lang && !alt.stoss) nimm(alt.zaehler[P], CODE.alt);
      for (const d of [-1, 1, -2, 2]) nimm(richtig + d, null);
      nimm(bl[0].n, null);
      const seen = new Set([richtig]), ablenker = [];
      for (const runde of [1, 2]) for (const code of [CODE.sa, CODE.alt, CODE.anzahl, null]) {     // erst je Code einer, dann auffüllen
        for (const k of rng.shuffle(kand.filter(x => x.code === code))) {
          if (seen.has(k.wert) || ablenker.length >= zahl - 1) continue;
          seen.add(k.wert); ablenker.push(k); if (runde === 1) break;
        }
      }
      if (ablenker.length < zahl - 1 || !ablenker.some(a => a.code)) continue;
      const werte = [{ wert: richtig, code: null, richtig: true }].concat(ablenker).sort((a, b) => a.wert - b.wert);
      const optionen = werte.map((o, i) => ({ id: BUCHSTABEN[i], wert: o.wert, code: o.richtig ? null : o.code || 'falsch' }));
      return { welt: w, loesung: prog(bl), z: P, optionen, zeilen: ge.lauf.zeilen.map(x => x.wert) };
    }
    throw new Error('keine Aufgabe ende');
  }

  /* ---------- Übungsform „Setzen oder ändern?“ ---------- */
  function setzenAufgabe(level, lp, rng) {
    const zahl = OPTIONEN[lp] || 3, P = name('punkte');
    for (let v = 0; v < 4000; v++) {
      const bl = zaehlProgramm(level, lp, rng, P);
      const ge = weltFuer(bl, 6, 5, lp, rng, r => lesbar(r, P, lp));
      if (!ge) continue;
      const w = ge.welt, ziel = ge.lauf.zaehler[P];
      // die Lücke: ein Zähler-Block, vor dem der Zähler nicht 0 zeigt (sonst wirken setze und ändere gleich); in Schleifen bevorzugt dort
      const stellen = alleMitPfad(bl).filter(x => istZaehler(x.b) && J(x.pfad) !== J([0, 'tue', 0]));
      const innen = stellen.filter(x => x.pfad.length > 3);
      const st = innen.length && rng.chance(0.7) ? rng.pick(innen) : rng.pick(stellen.length ? stellen : [null]);
      if (!st) continue;
      const echt = st.b, mit = blk => aendereBei(bl, st.pfad, k => { k.b = blk.b; k.n = blk.n; });
      const ergebnis = blk => { const r = fuehre(w, mit(blk)); return r.lang || r.stoss ? null : r.zaehler[P]; };
      const getauscht = { b: echt.b === 'setze' ? 'aendere' : 'setze', z: P, n: echt.n };
      if (ergebnis(getauscht) === ziel) continue;
      // „alter Wert“: ändere um (Ziel − Wert beim letzten setze davor) – so rechnet, wer die Änderungen dazwischen vergisst
      const vorher = fuehre(w, bl).zeilen, i = vorher.findIndex(x => x.pfad === st.pfad.join('.'));
      const letzteSetze = vorher.slice(0, i).reverse().find(x => x.b === 'setze');
      const kand = [{ blk: getauscht, code: CODE.sa }];
      if (letzteSetze && i >= 0) {
        const dazu = vorher[i].wert - letzteSetze.wert;
        if (dazu > 0 && J({ b: 'aendere', n: dazu }) !== J({ b: echt.b, n: echt.n })) kand.push({ blk: aendere(P, dazu), code: CODE.alt });
      }
      for (const d of [-1, 1, 2]) for (const verb of ['setze', 'aendere']) if (echt.n + d >= 1) kand.push({ blk: { b: verb, z: P, n: echt.n + d }, code: null });
      const gewaehlt = [{ blk: { b: echt.b, z: P, n: echt.n }, code: null, richtig: true }], seen = new Set([J(gewaehlt[0].blk)]);
      for (const runde of [1, 2]) for (const code of [CODE.sa, CODE.alt, null]) {
        for (const k of runde === 1 ? kand.filter(x => x.code === code) : rng.shuffle(kand.filter(x => x.code === code))) {
          if (gewaehlt.length >= zahl || seen.has(J(k.blk)) || ergebnis(k.blk) === ziel) continue;
          seen.add(J(k.blk)); gewaehlt.push(k); if (runde === 1) break;
        }
      }
      if (gewaehlt.length < zahl || !gewaehlt.some(x => x.code === CODE.sa)) continue;
      const optionen = rng.shuffle(gewaehlt).map((o, k) => ({ id: BUCHSTABEN[k], block: o.blk, code: o.richtig ? null : o.code || 'falsch' }));
      const vor = i > 0 ? vorher[i - 1].wert : 0;
      return { welt: w, loesung: prog(bl), z: P, ziel, pfad: st.pfad, optionen, vor };
    }
    throw new Error('keine Aufgabe setzen');
  }

  /* ---------- Übungsform „Punkte zählen beim Einsammeln“ ----------
     Der Weg ist fest (die Bewegungs-Blöcke sind gelegt und lassen sich nicht wegnehmen), Dinge liegen dort, wo ein „gehe“ endet.
     Das Kind legt Zähler-Blöcke dazu. Richtig: Vor jedem „gehe“ und am Ende zeigt der Zähler so viele Punkte, wie Pixel gesammelt hat. */
  function sammelWeg(level, lp, rng) {
    const F = lp === 'F';
    if (level === 1) return Array.from({ length: rng.int(3, F ? 4 : 5) }, () => gehe(1));
    if (level === 2) {
      const out = [];
      const k = rng.int(3, F ? 4 : 5);
      for (let i = 0; i < k; i++) {
        if (i > 0 && rng.chance(0.35) && out[out.length - 1].b === 'gehe') out.push(drehe(rng.pick(['links', 'rechts'])));
        out.push(gehe(F ? 1 : rng.int(1, 2)));
      }
      return out;
    }
    if (level === 3) {
      const koerper = [gehe(F ? 1 : rng.int(1, 2))];
      if (!F && rng.chance(0.4)) koerper.push(drehe(rng.pick(['links', 'rechts'])));
      const vor = rng.chance(0.4) ? [gehe(1)] : [];
      return vor.concat([{ b: 'wiederhole', n: rng.int(2, F ? 3 : 4), tue: koerper }]);
    }
    return [{ b: 'wiederhole', n: rng.int(2, 3), tue: [gehe(1), gehe(1)].concat(!F && rng.chance(0.4) ? [drehe(rng.pick(['links', 'rechts']))] : []) }];
  }
  /** Die Lösung: nach jedem „gehe“, das auf einem Ding endet, „ändere P um Wert“ (in der Wiederholung: im Körper) */
  function mitZaehlen(bl, ding, P, punkte) {
    const rek = (liste, pf) => {
      const out = [];
      liste.forEach((b, i) => {
        const p = pf.concat(i).join('.');
        if (Array.isArray(b.tue)) out.push(Object.assign({}, b, { tue: rek(b.tue, pf.concat(i, 'tue')) }));
        else out.push(b);
        if (ding[p]) out.push(aendere(P, punkte[ding[p]]));
      });
      return out;
    };
    return rek(bl, [0, 'tue']);
  }
  function sammelnAufgabe(level, lp, rng) {
    const P = name('punkte'), punkte = PUNKTE[level];
    for (let v = 0; v < 4000; v++) {
      const weg = sammelWeg(level, lp, rng);
      const ge = weltFuer(weg, 6, 5, lp, rng, r => r.schritte >= 3);
      if (!ge) continue;
      const w = ge.welt;
      // Endfelder der gehe-Blöcke (mit Pfad; in Schleifen jede Runde): dort liegen die Dinge
      const enden = gehEnden(w, weg);
      let ding = {};
      if (level === 4) { const [x, y] = rng.chance(0.5) ? ['beere', 'muenze'] : ['muenze', 'beere']; ding = { '0.tue.0.tue.0': x, '0.tue.0.tue.1': y }; }
      else if (level === 3) { for (const e of enden) if (e.pfad.split('.').length > 3) ding[e.pfad] = 'muenze'; if (rng.chance(0.5)) for (const e of enden) if (e.pfad.split('.').length === 3) ding[e.pfad] = 'muenze'; }
      else {
        const k = Math.min(enden.length - 1, rng.int(2, 3));
        for (const e of rng.shuffle(enden.slice()).slice(0, k)) ding[e.pfad] = 'muenze';
      }
      const felder = new Set();
      let ok = true;
      const dinge = [];
      for (const e of enden) {
        const art = ding[e.pfad];
        const f = e.feld.join(',');
        if (art) { if (felder.has(f)) { ok = false; break; } felder.add(f); dinge.push({ x: e.feld[0], y: e.feld[1], art }); }
      }
      if (!ok || !dinge.length) continue;
      // Jedes Ding-Feld betritt Pixel genau einmal (der Start zählt mit): kein Ding mitten auf einem „gehe 2“, keins auf dem Start
      const besuche = {};
      ge.lauf.weg.forEach(p => { const k = p.join(','); besuche[k] = (besuche[k] || 0) + 1; });
      if (dinge.some(d => besuche[d.x + ',' + d.y] !== 1)) continue;
      w.dinge = dinge;
      const loesung = mitZaehlen(weg, ding, P, punkte);
      const r = fuehre(w, loesung, { punkte });
      if (!pruefeZaehlen(r, P).ok || r.punkte < 2) continue;
      const fest = alleMitPfad(weg).map(x => x.pfad);
      return { welt: w, weg: prog(weg), loesung: prog(loesung), z: P, punkte, fest, max: LA.Programm.zaehle(prog(loesung)) + (SPIEL[lp] || 2) };
    }
    throw new Error('keine Aufgabe sammeln');
  }
  /** Endfelder der gehe-Blöcke eines Programms in einer Welt: [{ pfad, feld }] (jede Ausführung) */
  function gehEnden(welt, bl) {
    const w = LA.Grid.welt(welt), out = [];
    const lauf = (liste, pf) => liste.forEach((b, i) => {
      const p = pf.concat(i);
      if (b.b === 'gehe' || b.b === 'drehe') {
        w.tue(b.b, b.b === 'gehe' ? { n: b.n } : { r: b.r });
        if (b.b === 'gehe') { const f = w.zustand().figur; out.push({ pfad: p.join('.'), feld: [f.x, f.y] }); }
      } else if (b.b === 'wiederhole') for (let k = 0; k < b.n; k++) lauf(b.tue, p.concat('tue'));
    });
    lauf(bl, [0, 'tue']);
    return out;
  }
  /** Zählt der Zähler P richtig mit? Vor jedem „gehe“ und am Ende so viele Punkte wie gesammelt. */
  function pruefeZaehlen(r, P) {
    if (r.lang || r.stoss) return { ok: false };
    const i = r.vorGehe.findIndex(x => (x.zaehler[P] || 0) !== x.punkte);
    if (i >= 0) return { ok: false, gehe: i, punkte: r.vorGehe[i].punkte, zeigt: r.vorGehe[i].zaehler[P] || 0 };
    if ((r.zaehler[P] || 0) !== r.punkte) return { ok: false, gehe: -1, punkte: r.punkte, zeigt: r.zaehler[P] || 0 };
    return { ok: true };
  }
  function pruefeSammeln(d, bl) {
    const r = fuehre(d.welt, bl, { punkte: d.punkte }), soll = fuehre(d.welt, bloeckeVon(d.loesung), { punkte: d.punkte });
    if (J(r.weg) !== J(soll.weg) || r.ende.r !== soll.ende.r) return { ok: false };   // der Weg ist fest; anders gelaufen: nicht gezählt
    const z = pruefeZaehlen(r, d.z);
    if (z.ok) return { ok: true };
    const gut = x => { const q = fuehre(d.welt, x, { punkte: d.punkte }); return J(q.weg) === J(soll.weg) && pruefeZaehlen(q, d.z).ok; };
    const sa = alleMitPfad(bl).some(x => istZaehler(x.b) && gut(tauscheVerb(bl, x.pfad)));
    return Object.assign({ ok: false }, sa ? { errorCode: CODE.sa } : {}, { punkte: z.punkte, zeigt: z.zeigt });
  }

  /* ---------- Übungsform „Baue ein Zählprogramm“ ----------
     Stufe 1 und 2: eine Welt, Pixel geht zum Stern (gerade, dann mit einer Kurve), der Zähler „Schritte“ zeigt am Ende die Zahl der
     Schritte. Stufe 3: drei verschieden große Welten, der Stern liegt am Rand: Das Programm muss wirklich zählen („wiederhole bis Rand“).
     Stufe 4: wie 3, Pixel hat am Anfang schon a Punkte und bekommt je Schritt b Punkte dazu. */
  function baueAufgabe(level, lp, rng) {
    const F = lp === 'F';
    for (let v = 0; v < 4000; v++) {
      let bl, welten = [], soll;
      const S = name('schritte'), P = name('punkte');
      if (level <= 2) {
        const d1 = rng.int(2, F ? 3 : 5), d2 = level === 2 ? rng.int(1, F ? 2 : 3) : 0, r = rng.pick(['links', 'rechts']);
        const teil = d => (d === 1 ? [gehe(1), aendere(S, 1)] : [{ b: 'wiederhole', n: d, tue: [gehe(1), aendere(S, 1)] }]);
        bl = teil(d1).concat(level === 2 ? [drehe(r)].concat(teil(d2)) : []);
        const ge = weltFuer(bl, 6, 5, lp, rng);
        if (!ge) continue;
        ge.welt.ziele = [[ge.lauf.ende.x, ge.lauf.ende.y]];
        welten = [ge.welt];
        soll = { z: S, a: 0, b: 1 };
      } else {
        const a = level === 4 ? rng.int(2, F ? 5 : 9) : 0, b = level === 4 ? rng.int(2, 3) : 1, Z = level === 4 ? P : S;
        bl = (level === 4 ? [setze(Z, a)] : []).concat([{ b: 'bis', bed: kopie(RAND), tue: [gehe(1), aendere(Z, b)] }]);
        const start = { x: rng.int(2, 3), y: rng.int(2, 3), r: F ? 'rechts' : rng.pick(R) };
        const seen = new Set();
        for (let k = 0; k < WELTEN; k++) {
          for (let t = 0; t < 30; t++) {
            const w = { b: rng.int(4, 7), h: rng.int(4, 6), waende: [], figur: kopie(start), ziele: [], dinge: [] };
            const r = fuehre(w, bl);
            if (r.stoss || r.lang || r.schritte < 1 || seen.has(w.b + 'x' + w.h)) continue;
            w.ziele = [[r.ende.x, r.ende.y]];
            seen.add(w.b + 'x' + w.h); welten.push(w); break;
          }
        }
        if (welten.length < WELTEN) continue;
        if (new Set(welten.map(w => fuehre(w, bl).schritte)).size < 2) continue;   // verschieden weit: eine feste Zahl reicht nicht
        soll = { z: Z, a, b };
      }
      const p = prog(bl);
      return { welten, loesung: p, soll, max: LA.Programm.zaehle(p) + (SPIEL[lp] || 2) };
    }
    throw new Error('keine Aufgabe baue');
  }
  /** Ergebnis in einer Welt: am Stern ohne Anstoßen, und der Zähler zeigt a + b · Schritte */
  function schafftBau(w, bl, soll) {
    const r = fuehre(w, bl, { grenze: 300 });
    const am = !r.stoss && !r.lang && r.ende.x === w.ziele[0][0] && r.ende.y === w.ziele[0][1];
    const ist = r.zaehler[soll.z] || 0, wert = soll.a + soll.b * r.schritte;
    return { ok: am && ist === wert, am, ist, soll: wert, r };
  }
  function pruefeBau(d, bl) {
    const ok = x => d.welten.every(w => schafftBau(w, x, d.soll).ok);
    const falsch = d.welten.map((w, i) => (schafftBau(w, bl, d.soll).ok ? -1 : i)).filter(i => i >= 0);
    if (!falsch.length) return { ok: true };
    let errorCode = null;
    const alle = alleMitPfad(bl);
    if (alle.some(x => istZaehler(x.b) && ok(tauscheVerb(bl, x.pfad)))) errorCode = CODE.sa;
    else if (alle.some(x => x.b.b === 'wiederhole' && [-1, 1].some(dd => x.b.n + dd >= 1 && ok(aendereBei(bl, x.pfad, k => { k.n = x.b.n + dd; }))))) errorCode = CODE.anzahl;
    return Object.assign({ ok: false, welten: falsch }, errorCode ? { errorCode } : {});
  }

  /* ---------- Palette beim Bauen und Einsammeln ---------- */
  function palette(d, level) {
    const L = stufe(level);
    if (d.art === 'sammeln') return [aendere(d.z, 1)].concat(L >= 2 ? [setze(d.z, 0)] : []);
    const Z = d.soll.z, basis = [gehe(1), drehe('links'), drehe('rechts')];
    const schleife = L <= 2 ? ['wiederhole'] : [{ b: 'bis', bed: kopie(RAND), tue: [] }];
    return basis.concat(schleife, [setze(Z, 0), aendere(Z, 1)]);
  }
  const bedingungen = () => [kopie(RAND)];

  /* ---------- Aufgaben ---------- */
  function makeTask(art, level, lp, rng) {
    const L = stufe(level);
    let data;
    if (art === 'ende') data = endeAufgabe(L, lp, rng);
    else if (art === 'setzen') data = setzenAufgabe(L, lp, rng);
    else if (art === 'sammeln') data = sammelnAufgabe(L, lp, rng);
    else data = baueAufgabe(L, lp, rng);
    data.art = art;
    return vorbereiten({ level, data });
  }
  const blockWort = b => LA.Blocks.text(b);                                 // „setze Punkte auf 3“
  function vorbereiten(t) {
    const d = t.data, art = d.art, L = stufe(t.level);
    t.answerType = 'pixel';
    t.meta = { ab: { ende: 'I', setzen: 'II', sammeln: 'II', baue: 'III' }[art], competence: art === 'baue' || art === 'sammeln' ? 'bauen' : 'lesen' };
    if (art === 'ende') {
      t.prompt = LA.t('p.ende', { z: d.z });
      t.solution = d.optionen.find(o => o.code === null).id;
      t.hints = [{ stage: 1, text: LA.t('h1.ende'), action: { show: 'anfang' } }, { stage: 2, text: LA.t('h2.ende'), action: { show: 'lauf' } }];
      t.key = art + t.level + J(d.loesung.skripte) + J(d.welt.figur);
    } else if (art === 'setzen') {
      t.prompt = LA.t('p.setzen', { z: d.z, n: d.ziel });
      t.solution = d.optionen.find(o => o.code === null).id;
      t.hints = [{ stage: 1, text: LA.t('h1.setzen', { z: d.z, n: d.vor }), action: { show: 'bisLuecke' } }, { stage: 2, text: LA.t('h2.setzen'), action: { show: 'lauf' } }];
      t.key = art + t.level + J(d.loesung.skripte) + J(d.welt.figur) + J(d.pfad);
    } else if (art === 'sammeln') {
      t.prompt = LA.t(L === 4 ? 'p.sammeln.4' : 'p.sammeln', { z: d.z });
      t.solution = J(d.loesung);
      t.max = d.max;
      t.hints = [{ stage: 1, text: LA.t('h1.sammeln'), action: { show: 'abweichung' } }, { stage: 2, text: LA.t('h2.bau'), action: { show: 'loesung' } }];
      t.key = art + t.level + J(d.weg.skripte) + J(d.welt);
    } else {
      t.prompt = LA.t('p.baue.' + L, { z: d.soll.z, a: d.soll.a, b: d.soll.b });
      t.solution = J(d.loesung);
      t.max = d.max;
      t.hints = [{ stage: 1, text: LA.t('h1.bau'), action: { show: 'abweichung' } }, { stage: 2, text: LA.t('h2.bau'), action: { show: 'loesung' } }];
      t.key = art + t.level + J(d.loesung.skripte) + J(d.welten);
    }
    t.say = t.prompt;
    return t;
  }
  function pruefe(task, antwort) {
    const d = task.data;
    if (d.art === 'ende' || d.art === 'setzen') {
      const o = d.optionen.find(x => x.id === antwort);
      if (!o) return { ok: false };
      return o.code === null ? { ok: true } : o.code === 'falsch' ? { ok: false } : { ok: false, errorCode: o.code };
    }
    const p = programmAus(antwort);
    if (!p || !bloeckeVon(p).length) return { ok: false };
    const r = d.art === 'sammeln' ? pruefeSammeln(d, bloeckeVon(p)) : pruefeBau(d, bloeckeVon(p));
    const out = { ok: r.ok };
    if (r.errorCode) out.errorCode = r.errorCode;
    return out;
  }
  /** Hilfe 1 beim Bauen: erste Welt, in der etwas nicht stimmt, und was */
  function abweichung(d, bl) {
    for (let i = 0; i < d.welten.length; i++) {
      const e = schafftBau(d.welten[i], bl, d.soll);
      if (e.ok) continue;
      return { welt: i, grund: e.am ? 'zaehler' : 'ziel', ist: e.ist, soll: e.soll };
    }
    return null;
  }
  /** Hilfe 1 beim Einsammeln: Takt, nach dem das „gehe“ beginnt, vor dem der Zähler nicht stimmt (null: erst am Ende), dazu die Werte */
  function taktFehlerSammeln(d, bl) {
    const r = fuehre(d.welt, bl, { punkte: d.punkte }), z = pruefeZaehlen(r, d.z);
    if (z.ok || z.gehe == null) return null;
    if (z.gehe < 0) return { takt: null, punkte: z.punkte, zeigt: z.zeigt };
    // Ein „gehe“ beginnt, wenn ein gehe-Block aktiv wird, der im Takt davor nicht aktiv war (gehe 2 dauert zwei Takte)
    let vorher = '', n = -1, takt = null;
    const ip = LA.Interp.create(prog(bl), LA.Grid.welt(d.welt), { automatisch: false, maxSchritte: 600, onSchritt: s => {
      const a = s.aktiv[0], key = a ? a.pfad.join('.') : '';
      if (takt == null && a && a.b === 'gehe' && key !== vorher && ++n === z.gehe) takt = s.takt - 1;
      vorher = key;
    } });
    ip.start({ typ: 'start' });
    for (let i = 0; i < 600 && takt == null; i++) { const s = ip.schritt(); if (!s || s.status === 'fertig') break; }
    return { takt: Math.max(0, takt || 0), punkte: z.punkte, zeigt: z.zeigt };
  }
  function brief(antwort, task) {
    const d = task && task.data;
    if (!d) return String(antwort);
    if (d.art === 'ende') { const o = d.optionen.find(x => x.id === antwort); return o ? String(o.wert) : '–'; }
    if (d.art === 'setzen') { const o = d.optionen.find(x => x.id === antwort); return o ? blockWort(o.block) : '–'; }
    const p = programmAus(antwort);
    return p ? LA.Blocks.vorlesen(p) : '–';
  }

  /* ================================================================ Darstellung */
  const UI = {};
  const h = (...a) => LA.h(...a);
  const TEMPI = [600, 300, 120];
  let tempoStufe = 1;

  /** Anzeige eines Zählers: Name und großer Wert (Punktezettel im Kleinen) */
  function anzeige(nameZ, welt) {
    const wert = h('span', { class: 'r6-wert', text: '0' });
    const el = h('div', { class: 'r6-anzeige', role: 'status', 'aria-live': 'off', 'aria-label': welt ? LA.t('k.welt', { n: welt }) + ', ' + nameZ : null },
      welt ? h('span', { class: 'r6-welt-nr', 'aria-hidden': 'true', text: String(welt) }) : null, h('span', { class: 'r6-name', text: nameZ }), wert);
    return { el, set: v => { const t = String(v == null ? 0 : v); if (wert.textContent !== t) { wert.textContent = t; el.classList.remove('is-neu'); void el.offsetWidth; el.classList.add('is-neu'); } } };
  }

  /** Zettel zum Mitschreiben (ende): Zeile „Pixel“ füllt der Lauf, Zeile „Du“ schreibt das Kind (Ziffernblock). Nicht geprüft. */
  function zettel(task) {
    const d = task.data, max = Math.max(MAX_ZEILEN, d.zeilen.length) + 1;
    const du = [], pixel = [];
    const reiheP = h('div', { class: 'r6-zeile r6-zeile-pixel' }), reiheD = h('div', { class: 'r6-zeile r6-zeile-du' });
    const el = h('div', { class: 'r6-zettel', role: 'group', 'aria-label': LA.t('k.zettel') },
      h('p', { class: 'r6-zettel-titel', text: LA.t('k.zettel') + ': ' + d.z }),
      h('div', { class: 'r6-tabelle' }, h('span', { class: 'r6-wer', text: LA.t('k.pixel') }), reiheP, h('span', { class: 'r6-wer', text: LA.t('k.du') }), reiheD));
    let gesperrt = false;
    const zeige = () => {
      reiheP.replaceChildren(...pixel.map(v => h('span', { class: 'r6-zelle', text: String(v) })));
      const zellen = du.map((v, i) => h('button', { type: 'button', class: 'r6-zelle r6-du', text: String(v), 'aria-label': LA.t('k.schreib.feld', { n: i + 1 }) + ': ' + v, onclick: () => schreib(i) }));
      if (du.length < max && !gesperrt) zellen.push(LA.symLabel(h('button', { type: 'button', class: 'r6-zelle r6-plus', onclick: () => schreib(du.length) }), LA.t('k.schreib'), 'plus'));
      reiheD.replaceChildren(...zellen);
    };
    const schreib = i => {
      if (gesperrt || document.querySelector('.bl-overlay')) return;
      const box = h('div', { class: 'bl-np' });
      const dlg = h('div', { class: 'bl-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': LA.t('k.zahl') }, h('p', { class: 'bl-frage', text: LA.t('k.zahl') }), box);
      const ov = h('div', { class: 'bl-overlay r6-overlay' }, dlg);
      let np = null;
      const zu = () => { ov.remove(); document.removeEventListener('keydown', esc, true); if (np) np.destroy(); zeige(); const k = reiheD.children[Math.min(i, reiheD.children.length - 1)]; if (k) k.focus(); };
      const esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zu(); } };
      document.addEventListener('keydown', esc, true);
      ov.addEventListener('click', e => { if (e.target === ov) zu(); });
      np = new LA.Numpad(box, { maxLen: 2, okLabel: LA.t('k.ok'), onOk: n => { du[i] = n; zu(); } });
      if (i < du.length) { np.text = String(du[i]); np.stale = true; np.render(); }
      if (i < du.length) box.append(h('button', { type: 'button', class: 'btn r6-weg', text: LA.t('k.weg'), onclick: () => { du.splice(i, 1); zu(); } }));
      document.body.append(ov);
      np.ok.focus();
    };
    zeige();
    return { el, leeren: () => { pixel.length = 0; zeige(); }, pixel: v => { pixel.push(v); zeige(); }, sperre: () => { gesperrt = true; zeige(); }, du };
  }

  /** Karte eines Zähler-Blocks als Bild (Auswahl bei „Setzen oder ändern?“): „setze auf n“ / „ändere um n“ wie im Programm (Name nur im aria-label) */
  function blockKarte(b) {
    const teile = LA.Blocks.teile(b);
    const k = h('span', { class: 'r6-karte', 'data-b': b.b, 'aria-hidden': 'true' });
    for (const t of teile) if (t.feld !== 'z') k.append(h('span', { class: t.feld == null ? 'r6-karte-wort' : 'r6-karte-feld', 'data-feld': t.feld, text: t.text }));
    return k;
  }

  function render(stage, task, ctx) {
    const d = task.data, ui = task._ui = { ctx };
    const wrap = h('div', { class: 'r6 r6-' + d.art });
    stage.append(wrap);
    ui.stopp = () => { for (const ip of (ui.ips || []).concat(ui.pausiert || [])) ip.stopp(); ui.ips = []; ui.pausiert = []; };   // angehaltene Läufe (Hilfe 1) auch
    if (d.art === 'ende' || d.art === 'setzen') {
      wrap.classList.add('r6-lesen');
      const feld = h('div', { class: 'r6-feld' }), rechts = h('div', { class: 'r6-seite' });
      wrap.append(feld, rechts);
      ui.feld = feld; ui.seite = rechts;
      ui.startWelten = [kopie(d.welt)];
      ui.ansichten = [LA.Grid.ansicht(feld, ui.startWelten[0], { tempo: TEMPI[tempoStufe], ton: false })];
      ui.anzeigen = [anzeige(d.z)];
      if (d.art === 'ende') { ui.zettel = zettel(task); rechts.append(h('div', { class: 'r6-oben' }, ui.anzeigen[0].el, ui.zettel.el)); }
      else rechts.append(h('div', { class: 'r6-oben' }, ui.anzeigen[0].el));
      ui.ed = LA.Blocks.editor(rechts, d.loesung, { layout: 'streifen', karten: true, readonly: true, luecken: d.art === 'setzen' ? [d.pfad] : undefined });
    } else {
      wrap.classList.add('r6-bau');
      if ((d.art === 'sammeln' ? 1 : d.welten.length) === 1) wrap.classList.add('is-eine');
      const reihe = h('div', { class: 'r6-reihe' }), rechts = h('div', { class: 'r6-seite' });
      wrap.append(reihe, rechts);
      const welten = d.art === 'sammeln' ? [d.welt] : d.welten, Z = d.art === 'sammeln' ? d.z : d.soll.z;
      ui.welten = welten;
      ui.startWelten = welten.map(kopie);
      ui.boxen = []; ui.ansichten = []; ui.anzeigen = [];
      welten.forEach((w, i) => {
        const box = h('div', { class: 'r6-welt', 'data-welt': i + 1 });
        const an = anzeige(Z, welten.length > 1 ? i + 1 : 0);              // mehrere Welten: die Nummer steht im Zähler (spart eine Zeile)
        box.append(an.el);
        reihe.append(box);
        const a = LA.Grid.ansicht(box, ui.startWelten[i], { tempo: TEMPI[tempoStufe], ton: false });
        ui.boxen.push(box); ui.ansichten.push(a); ui.anzeigen.push(an);
      });
      const start = d.art === 'sammeln' ? d.weg : prog([]);
      ui.ed = LA.Blocks.editor(rechts, start, { layout: 'streifen', karten: true, zahlen: true, palette: palette(d, task.level), bedingungen: bedingungen(),
        fest: d.art === 'sammeln' ? d.fest : undefined, maxBloecke: task.max, onChange: () => { if (ui.zustand) ui.zustand(); ui.anfang && ui.anfang(); } });
    }
    // Welten: gleiche Feldgröße in allen, so groß wie die Reihe es zulässt (wie r5_bedingungen)
    const passe = () => {
      if (!wrap.isConnected) return;
      if (ui.feld) {                                                          // Lesen untereinander: das Feld nimmt die Höhe über dem Programm
        const unter = getComputedStyle(wrap).flexDirection === 'column', gap = parseFloat(getComputedStyle(wrap).rowGap) || 0;
        const hoehe = stage.clientHeight - ui.seite.offsetHeight - gap, w = d.welt;
        ui.feld.style.setProperty('--feld-h', unter ? Math.max(120, Math.floor(hoehe * w.b / w.h)) + 'px' : '');
        return;
      }
      if (!ui.boxen) return;
      const reihe = ui.boxen[0].parentNode, cs = getComputedStyle(reihe), gap = parseFloat(cs.columnGap) || 0, n = ui.boxen.length;
      const ob = ui.boxen[0], neben = getComputedStyle(ob).flexDirection === 'row', rand = 12;   // mehrere Welten: Zähler links neben der Welt
      const titel = neben ? 2 : ob.offsetHeight - ob.lastChild.offsetHeight + 2;
      const B = ui.welten.reduce((s, w) => s + w.b, 0), H = Math.max(...ui.welten.map(w => w.h));
      const unter = cs.flexDirection === 'column';                           // Handy: Welten untereinander, der Arbeitsbereich rollt
      // jede Box ist so breit wie ihre Welt oder ihr Zähler (der breitere): u so groß, dass alle Boxen nebeneinander passen
      const aw = ui.anzeigen.map(x => x.el.offsetWidth), frei = reihe.clientWidth - (n - 1) * gap - n * rand;
      const passt = u => ui.welten.reduce((sum, w, i) => sum + (neben ? aw[i] + 4 + u * w.b : Math.max(aw[i], u * w.b)), 0) <= frei;
      let u = unter ? Math.min(36, (reihe.clientWidth - rand) / Math.max(...ui.welten.map(w => w.b)))
        : Math.max(8, Math.min(frei / B, (reihe.clientHeight - titel - rand) / H, 70));
      if (!unter) { let lo = 8; if (!passt(u)) { for (let k = 0; k < 20; k++) { const m = (lo + u) / 2; if (passt(m)) lo = m; else u = m; } u = lo; } }
      ui.boxen.forEach((b, i) => { b.lastChild.style.width = Math.floor(u * ui.welten[i].b) + 'px'; });
    };
    ui.passe = passe;
    requestAnimationFrame(passe);
    setTimeout(passe, 0); setTimeout(passe, 200);
    // Größe geändert: WebKit rechnet die Container-Abfragen erst nach neuem Einhängen richtig (wie r5_bedingungen)
    let gr = null;
    const einhaengen = () => { if (wrap.parentNode) { const p = wrap.parentNode, n = wrap.nextSibling; p.removeChild(wrap); p.insertBefore(wrap, n); } passe(); };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      const neu = stage.clientWidth + 'x' + stage.clientHeight, geaendert = gr && gr !== neu;
      gr = neu;
      if (geaendert) einhaengen(); else passe();
      requestAnimationFrame(() => requestAnimationFrame(passe));
      if (geaendert) { (ui.passeT || []).forEach(clearTimeout); ui.passeT = [150, 500].map(ms => setTimeout(einhaengen, ms)); }
    }) : null;
    if (ro) { ro.observe(stage); if (ui.boxen) ro.observe(ui.boxen[0].parentNode); if (ui.seite) ro.observe(ui.seite); }
    if (ctx.onLeave) ctx.onLeave(() => { ui.stopp(); (ui.passeT || []).forEach(clearTimeout); if (ro) ro.disconnect(); });
  }

  /** Lauf in Welt i: Pixel auf Anfang, Programm animiert, Blöcke leuchten im Takt (D4), der Zähler zählt mit.
      bisTakt: danach anhalten · zettel: jede Änderung des Zählers in die Zeile „Pixel“ · bisZeilen: nach so vielen Änderungen anhalten */
  function zeigeLauf(ui, i, programm, opts) {
    const o = Object.assign({}, opts), a = ui.ansichten[i], an = ui.anzeigen[i], Z = an.el.querySelector('.r6-name').textContent;
    a.set(ui.startWelten[i]);
    a.tempo(TEMPI[tempoStufe]);
    an.set(0);
    if (o.zettel) o.zettel.leeren();
    if (ui.boxen) ui.boxen.forEach((b, k) => b.classList.toggle('is-aktiv', k === i && ui.boxen.length > 1));
    let zeilen = 0;
    return new Promise(res => {
      const ip = LA.Grid.lauf(a, programm, {
        onSchritt: s => {
          if (!(ui.ips || []).includes(ip)) return;
          if (ui.ed) ui.ed.aktiv(s.aktiv.map(x => x.pfad));
          an.set(s.zaehler[Z] || 0);
          const zb = s.aktiv[0] && (s.aktiv[0].b === 'setze' || s.aktiv[0].b === 'aendere');
          if (zb && o.zettel) o.zettel.pixel(s.zaehler[Z] || 0);
          if (zb) zeilen++;
          const halt = (o.bisTakt != null && s.takt >= o.bisTakt) || (o.bisZeilen && zeilen >= o.bisZeilen);
          if (halt) setTimeout(() => { if ((ui.ips || []).includes(ip)) { ip.pause(); ui.ips = ui.ips.filter(x => x !== ip); ui.pausiert = (ui.pausiert || []).concat([ip]); } res({ grund: 'halt' }); }, 0);
        },
        onEnde: async e => { await a.fertig(); if ((ui.ips || []).includes(ip)) { ui.ips = ui.ips.filter(x => x !== ip); if (ui.ed && o.bisTakt == null && !o.bisZeilen) ui.ed.aktiv(null); } res(e); }
      });
      ui.ips = (ui.ips || []).concat([ip]);
    });
  }
  /** Programm mit gefüllter Lücke (setzen) */
  const mitBlock = (d, blk) => prog(aendereBei(bloeckeVon(d.loesung), d.pfad, k => { k.b = blk.b; k.n = blk.n; }));

  function applyHint(hint, task) {
    const ui = task._ui, d = task.data, a = hint.action || {};
    if (!ui) return;
    if (a.show === 'anfang') { ui.stopp(); zeigeLauf(ui, 0, d.loesung, { zettel: ui.zettel, bisZeilen: Math.min(2, d.zeilen.length) }); }
    if (a.show === 'bisLuecke') {
      // bis vor die Lücke laufen: so viele Änderungen des Zählers, wie vor der Lücke kommen
      const vorher = fuehre(d.welt, bloeckeVon(d.loesung)).zeilen, i = vorher.findIndex(x => x.pfad === d.pfad.join('.'));
      ui.stopp();
      zeigeLauf(ui, 0, d.loesung, { bisZeilen: Math.max(1, i) }).then(() => ui.ed.aktiv([d.pfad]));
    }
    if (a.show === 'lauf') {
      ui.stopp();
      if (d.art === 'setzen') { ui.ed.set(d.loesung); }
      zeigeLauf(ui, 0, d.loesung, { zettel: ui.zettel });
    }
    if (a.show === 'abweichung') {
      const bl = bloeckeVon(ui.ed.programm());
      ui.stopp();
      if (d.art === 'sammeln') {
        const f = taktFehlerSammeln(d, bl);
        if (f) { hint.text = LA.t('h1.sammeln.falsch', { p: f.punkte, w: f.zeigt }); zeigeLauf(ui, 0, ui.ed.programm(), f.takt != null ? { bisTakt: f.takt } : {}); }
        else zeigeLauf(ui, 0, ui.ed.programm());
        return;
      }
      const ab = abweichung(d, bl);
      if (ab) {
        const eine = d.welten.length === 1 ? '.eine' : '';
        hint.text = LA.t('h1.bau' + eine + '.' + ab.grund, { n: ab.welt + 1, ist: ab.ist, soll: ab.soll });
        zeigeLauf(ui, ab.welt, ui.ed.programm());
      }
    }
    if (a.show === 'loesung') {
      ui.ed.markiere(null); ui.ed.set(d.loesung); ui.zustand && ui.zustand();
      ui.stopp();
      (async () => { for (let i = 0; i < ui.ansichten.length; i++) await zeigeLauf(ui, i, d.loesung); })();
    }
  }

  function input(el, task, submit) {
    const ui = task._ui, d = task.data;
    if (d.art === 'ende' || d.art === 'setzen') {
      let last = null;
      const btns = d.optionen.map(o => {
        const label = d.art === 'ende' ? o.id + ': ' + o.wert : o.id + ': ' + blockWort(o.block);
        const b = h('button', { type: 'button', class: 'btn choice r6-wahl', 'data-value': o.id, 'aria-label': label });
        if (d.art === 'ende') b.append(h('span', { class: 'r6-zahl', text: String(o.wert) }));
        else b.append(blockKarte(o.block));                                // Buchstabe nur im aria-label (wie bei den Zahlen)
        b.addEventListener('click', () => { last = b; submit(o.id); });
        return b;
      });
      el.append(h('div', { class: 'choices r6-optionen r6-optionen-' + d.art }, btns));
      const clear = () => btns.forEach(b => b.classList.remove('fb-ok', 'fb-again', 'is-solution'));
      return {
        mark: k => {
          clear(); if (last && k) last.classList.add('fb-' + k);
          if (k === 'ok') { ui.stopp(); if (d.art === 'setzen') ui.ed.set(d.loesung); zeigeLauf(ui, 0, d.loesung, { zettel: ui.zettel }); }
        },
        solution: () => { clear(); for (const b of btns) if (b.dataset.value === task.solution) b.classList.add('is-solution'); },
        lock: () => { btns.forEach(b => { b.disabled = true; }); if (ui.zettel) ui.zettel.sperre(); }
      };
    }
    // Bauen und Einsammeln: Start lässt das Programm in jeder Welt laufen, dann wird geprüft
    const knopf = (cls, icon, label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn r6-k ' + cls, onclick: fn }), label, icon);
    let gesperrt = false;
    const gut = (i, p) => (d.art === 'sammeln' ? pruefeSammeln(d, bloeckeVon(p)).ok : schafftBau(d.welten[i], bloeckeVon(p), d.soll).ok);
    const markiereWelten = p => ui.boxen.forEach((b, i) => { b.classList.remove('is-aktiv'); b.classList.toggle('is-ok', !!p && gut(i, p)); b.classList.toggle('is-falsch', !!p && !gut(i, p)); });
    const start = knopf('btn-primary r6-start', 'play', LA.t('k.start'), async () => {
      if (gesperrt || ui.laeuft || !ui.ed.anzahl()) return;
      const p = ui.ed.programm();
      ui.ed.markiere(null);
      ui.laeuft = true; ui.zustand(); markiereWelten(null);
      let abbruch = false;
      for (let i = 0; i < ui.ansichten.length && !abbruch; i++) { const e = await zeigeLauf(ui, i, p); if (!e || e.grund === 'stopp') abbruch = true; }
      ui.laeuft = false;
      if (abbruch) { ui.zustand(); return; }
      if (ui.boxen.length > 1) markiereWelten(p);
      ui.zustand();
      submit(J(p));
    });
    const tempo = h('button', { type: 'button', class: 'btn r6-k r6-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; for (const a of ui.ansichten) a.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
    const zeigeTempo = () => {
      const txt = LA.t('k.tempo') + ': ' + LA.t('k.tempo.' + tempoStufe);
      tempo.innerHTML = LA.icon('timer') + '<span>' + LA.esc(LA.t('k.tempo.' + tempoStufe)) + '</span>';
      tempo.setAttribute('aria-label', txt); tempo.title = txt;
    };
    zeigeTempo();
    ui.anfang = () => { if (ui.laeuft) return; ui.stopp(); ui.ansichten.forEach((a, i) => a.set(ui.startWelten[i])); ui.anzeigen.forEach(a => a.set(0)); ui.ed.aktiv(null); markiereWelten(null); };
    const anfang = knopf('r6-anfang', 'rewind', LA.t('k.anfang'), () => { ui.laeuft = false; ui.stopp(); ui.anfang(); ui.zustand(); });
    // Werkzeugleiste des Editors zu den Knöpfen: Palette und Programm haben die ganze Breite (wie r5_bedingungen)
    const leiste = ui.ed.el.querySelector('.bl-leiste');
    el.append(h('div', { class: 'r6-knoepfe' }, start, tempo, anfang));
    if (leiste) { leiste.classList.add('r6-leiste'); el.append(leiste); }
    ui.zustand = () => {
      const leer = !ui.ed.anzahl();
      start.disabled = gesperrt || leer || !!ui.laeuft;
      ui.ed.el.classList.toggle('is-laeuft', !!ui.laeuft);
      if (leiste) leiste.classList.toggle('is-laeuft', !!ui.laeuft);
    };
    ui.zustand();
    return {
      mark: k => { for (const a of ui.ansichten) a.figurZustand(k === 'ok' ? 'freut' : 'stutzt'); },
      retry: () => { ui.zustand(); },
      solution: () => { gesperrt = true; ui.zustand(); },
      lock: () => { gesperrt = true; ui.zustand(); }
    };
  }
  Object.assign(UI, { render, applyHint, input });

  function modus(art) {
    return {
      generate: (level, lp, rng) => makeTask(art, level, lp, rng),
      check: pruefe,
      render: (...a) => UI.render(...a),
      applyHint: (...a) => UI.applyHint(...a),
      input: (...a) => UI.input(...a),
      solve: task => task.solution,
      praise: () => LA.t('ok.' + art),
      variant: (task, rng, lp) => makeTask(art, task.level, lp, rng),
      example: (level, lp, rng) => makeTask(art, level, lp, rng),
      label: task => LA.t('m.' + art),
      brief,
      resultText: sum => LA.t('res.' + sum.stars)
    };
  }

  LA.app = {
    CODE, OPTIONEN, SPIEL, WELTEN, MAX_WERT, MAX_ZEILEN, PUNKTE,                                                           // für Tests
    fuehre, zaehlProgramm, alleMitPfad, tauscheVerb, abwandlungen, pruefeZaehlen, pruefeSammeln, pruefeBau, schafftBau, abweichung,
    taktFehlerSammeln, gehEnden, mitZaehlen, palette, bedingungen, vorbereiten, programmAus, bloeckeVon, makeTask, blockWort, UI,
    modes: { ende: modus('ende'), setzen: modus('setzen'), sammeln: modus('sammeln'), baue: modus('baue') }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
