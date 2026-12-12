/* r5_bedingungen – Bedingungen (Modul 5, CODING_LERNAPPS.md 5.8, Auftrag 13). Rasterwelt mit Wänden (core/components/grid), Sicht von Pixel
   (gehe, drehe), Blockeditor (blocks, Kartenansicht: „falls … sonst …“ und „wiederhole bis …“ als waagerechte Klammern).
   Übungsformen nach D2: Welchen Weg nimmt Pixel? (1) · Sortiermaschine: Was kommt in welche Kiste? (1, Entscheidungsbaum) ·
   Welche Bedingung fehlt? (2) · Ein Programm für drei Welten (4) · Wiederhole bis … (4).
   Bedingungen (5.5, Stufe 4): Ist das Feld vorn / links / rechts frei? (aus Sicht von Pixel) · Berühre ich den Rand?
   Stufen: 1 falls ohne sonst, nur „vorn“ · 2 falls … sonst …, vorn/links/rechts · 3 falls … sonst … in „wiederhole n-mal“ ·
   4 „wiederhole bis …“ mit falls darin, dazu der Rand.
   Aufgaben entstehen aus der Lösung (5.7): erst das Programm, dann Welten mit Wänden, in denen es ohne Anstoßen durchläuft. Bei den
   Bau-Aufgaben haben drei Welten denselben Start, aber verschiedene Ziele: Ein Programm ohne Bedingung kann nicht alle drei schaffen.
   Geprüft wird das Ergebnis (D7): Pixel steht am Ende auf dem Stern, ohne anzustoßen, in jeder Welt. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const R = ['oben', 'rechts', 'unten', 'links'];
  const CODE = { um: 'BEDINGUNG_UMGEKEHRT', einmal: 'BEDINGUNG_EINMAL', koerper: 'SCHLEIFE_KOERPER' };
  const BUCHSTABEN = ['A', 'B', 'C', 'D'];
  const OPTIONEN = { F: 3, S: 3, Fuchs: 4 };
  const SPIEL = { F: 3, S: 2, Fuchs: 1 };                                  // Bauen: so viele Blöcke mehr als die Lösung
  const WELTEN = 3;
  const MAX_PRIMS = 16;                                                    // so viele Befehle führt Pixel in einer Aufgabe höchstens aus
  const BED = { vorn: { t: 'frei', wo: 'vorn' }, links: { t: 'frei', wo: 'links' }, rechts: { t: 'frei', wo: 'rechts' }, rand: { t: 'beruehrt', was: 'rand' } };
  /* b, h: Spielfeld · beds: Bedingungen in falls · sonst: falls mit sonst · schleife: um das falls herum · wand: Anteil der Wände
     bis: Bedingungen und Form bei „Wiederhole bis …“ (groessen: Welten verschieden groß statt Wände, für den Rand) */
  const STUFE = {
    1: { b: 5, h: 5, beds: ['vorn'], sonst: false, schleife: null, wand: 0.3, bis: { beds: ['rand'], nach: [0, 0], groessen: true } },
    2: { b: 5, h: 5, beds: ['vorn', 'links', 'rechts'], sonst: true, schleife: null, wand: 0.3, bis: { beds: ['rand'], nach: [1, 2], groessen: true } },
    3: { b: 6, h: 5, beds: ['vorn', 'links', 'rechts'], sonst: true, schleife: 'wiederhole', wand: 0.25, bis: { beds: ['links', 'rechts'], nach: [1, 2], wand: 0.35 } },
    4: { b: 6, h: 5, beds: ['vorn', 'links', 'rechts'], sonst: true, schleife: 'bis', wand: 0.25, bis: { beds: ['rand', 'links', 'rechts'], zwei: true, wand: 0.3 } }
  };
  const stufeVon = level => STUFE[level] || STUFE[1];

  /* ================================================================ Logik (ohne DOM, in Node testbar) */
  const kopie = x => JSON.parse(JSON.stringify(x));
  const J = x => JSON.stringify(x);
  const prog = bloecke => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bloecke }] });
  const bloeckeVon = p => (p && p.skripte && p.skripte[0] && Array.isArray(p.skripte[0].tue) ? p.skripte[0].tue : []);
  const gehe = n => ({ b: 'gehe', n });
  const drehe = r => ({ b: 'drehe', r });
  const istSchleife = b => !!b && (b.b === 'wiederhole' || b.b === 'bis') && Array.isArray(b.tue);
  const gross = s => s.charAt(0).toUpperCase() + s.slice(1);
  function programmAus(antwort) {
    if (antwort == null) return null;
    let p = antwort;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
    if (!p || typeof p !== 'object' || !Array.isArray(p.skripte)) return null;
    return LA.Programm.laden(p).programm;
  }

  /* ---------- Ausführung (eigene, kleine Ausführung über die Welt der Rasterwelt) ----------
     Ohne Abwandlung rechnet sie wie der Interpreter (Test: gleicher Weg wie LA.Grid.simulate). Mit Abwandlung rechnet sie die
     Fehlvorstellungen nach: „tausch“ falls- und sonst-Teil vertauscht · „einmal“ falls prüft dauerhaft (außerhalb einer Schleife wie
     „solange“; in einer Schleife entscheidet die erste Prüfung für alle Runden) · „ohne“ die Bedingung wird nicht beachtet (immer falls-Teil). */
  function fuehre(welt, bl, mod, extra, grenze) {
    const w = LA.Grid.welt(welt);
    const st = { n: 0, prims: [], stoss: false, lang: false, zweige: {}, einmal: {}, werte: {} };
    const frage = bed => (bed && bed.t === 'frei' ? !!w.frage('frei', { wo: bed.wo }) : bed && bed.t === 'beruehrt' ? !!w.frage('beruehrt', { was: bed.was }) : false);
    const zuLang = () => { if (++st.n > (grenze || 300)) st.lang = true; return st.lang; };
    const prim = b => {
      st.prims.push(b.b === 'gehe' ? 'v' + b.n : b.r === 'links' ? 'L' : 'R');
      const r = w.tue(b.b, b.b === 'gehe' ? { n: b.n } : { r: b.r });
      if (r && r.stopp === 'wand') st.stoss = true;                      // wie der Interpreter: Anstoßen beendet das Programm
    };
    const lauf = (liste, pfad, tief) => {
      for (let i = 0; i < liste.length && !st.lang && !st.stoss; i++) {
        if (zuLang()) return;
        const b = liste[i], pf = pfad.concat(i);
        if (b.b === 'gehe' || b.b === 'drehe') prim(b);
        else if (b.b === 'wiederhole') { for (let k = 0; k < b.n && !st.lang && !st.stoss; k++) lauf(b.tue, pf.concat('tue'), tief + 1); }
        else if (b.b === 'bis') { while (!st.lang && !st.stoss && !frage(b.bed)) { if (zuLang()) return; lauf(b.tue, pf.concat('tue'), tief + 1); } }
        else if (b.b === 'falls') {
          const key = pf.join('.');
          let ja;
          if (mod === 'einmal' && tief > 0) { if (!(key in st.einmal)) st.einmal[key] = frage(b.bed); ja = st.einmal[key]; }
          else ja = frage(b.bed);
          if (mod === 'tausch') ja = !ja;
          if (mod === 'ohne') ja = true;
          if (mod === 'nie') ja = false;
          (st.zweige[key] = st.zweige[key] || {})[ja ? 'ja' : 'nein'] = true;
          if (extra) (st.werte[key] = st.werte[key] || []).push({ ja, andere: extra.map(frage) });     // was andere Bedingungen hier sagen würden
          if (mod === 'einmal' && tief === 0 && ja) {
            lauf(b.tue, pf.concat('tue'), tief);
            while (!st.lang && !st.stoss && frage(b.bed)) { if (zuLang()) return; lauf(b.tue, pf.concat('tue'), tief); }
          } else lauf(ja ? b.tue : (b.sonst || []), pf.concat(ja ? 'tue' : 'sonst'), tief);
        }
      }
    };
    lauf(bl, [0, 'tue'], 0);
    const z = w.zustand(), weg = [[welt.figur.x, welt.figur.y]];
    for (const e of w.verlauf) if (e.t === 'schritt') weg.push(e.nach.slice());
    return { weg, ende: { x: z.figur.x, y: z.figur.y, r: z.figur.r }, stoss: st.stoss, lang: st.lang, prims: st.prims, zweige: st.zweige, werte: st.werte };
  }
  /** Ergebnis in einer Welt mit Stern: angekommen, ohne anzustoßen */
  const schafft = (welt, bl) => { const r = fuehre(welt, bl, null, null, 150); return !r.stoss && !r.lang && r.ende.x === welt.ziele[0][0] && r.ende.y === welt.ziele[0][1]; };

  /* ---------- Programme aus der Lösung ---------- */
  function befehle(rng, k, maxN) {
    const out = [];
    while (out.length < k) {
      const v = out[out.length - 1];
      let b = rng.chance(0.55) ? gehe(rng.int(1, maxN)) : drehe(rng.pick(['links', 'rechts']));
      if (v && v.b === 'gehe' && b.b === 'gehe') b = drehe(rng.pick(['links', 'rechts']));   // keine zwei „gehe“ nacheinander
      if (v && v.b === 'drehe' && b.b === 'drehe') b = gehe(rng.int(1, maxN));                // keine zwei Drehungen nacheinander
      out.push(b);
    }
    return out;
  }
  /** falls-Teil, der zur Bedingung passt: vorn frei → gehen; links frei → links abbiegen und gehen */
  const passend = (rng, wo, maxN) => (wo === 'vorn' ? [gehe(rng.int(1, maxN))] : [drehe(wo), gehe(rng.int(1, maxN))]).concat(wo === 'vorn' && rng.chance(0.3) ? [drehe(rng.pick(['links', 'rechts']))] : []);
  function sonstTeil(rng, wo, ja) {
    const k = rng.pick([[drehe('rechts')], [drehe('links')], [gehe(1)], [drehe('rechts'), gehe(1)], [drehe('links'), gehe(1)]]);
    return J(k) === J(ja) || (wo === 'vorn' && k[0].b === 'gehe') ? [drehe(rng.pick(['links', 'rechts']))] : k;
  }
  function falls(st, lp, rng, beds) {
    const wo = rng.pick(beds || st.beds), maxN = lp === 'F' ? 1 : 2;
    const tue = passend(rng, wo, maxN);
    const b = { b: 'falls', bed: kopie(BED[wo]), tue };
    if (st.sonst) b.sonst = sonstTeil(rng, wo, tue);
    return b;
  }
  /** Programm für Lesen und „drei Welten“ (falls, je nach Stufe in einer Schleife) */
  function fallsProgramm(st, lp, rng) {
    const maxN = lp === 'F' ? 1 : 2, mehr = lp === 'Fuchs' ? 1 : 0;
    const vor = befehle(rng, rng.int(0, lp === 'F' ? 0 : 1), maxN), nach = befehle(rng, rng.int(st.schleife ? 0 : 2, st.schleife ? 1 + mehr : 2 + mehr), maxN);
    let mitte;
    if (st.schleife === 'wiederhole') mitte = { b: 'wiederhole', n: rng.int(2, lp === 'F' ? 3 : 4), tue: [falls(st, lp, rng)] };
    else if (st.schleife === 'bis') {
      // bekannte Muster: an der Wand entlang („vorn frei: gehe, sonst drehe“) oder an der Seite entlang („links frei: abbiegen, sonst gehe“)
      const wo = rng.pick(['vorn', 'vorn', 'links', 'rechts']), seite = rng.pick(['links', 'rechts']);
      const f = wo === 'vorn' ? { b: 'falls', bed: kopie(BED.vorn), tue: [gehe(1)], sonst: [drehe(seite)] }
        : { b: 'falls', bed: kopie(BED[wo]), tue: [drehe(wo), gehe(1)], sonst: [gehe(1)] };
      const ende = wo === 'vorn' ? rng.pick(['rand', 'links', 'rechts']) : 'rand';
      mitte = { b: 'bis', bed: kopie(BED[ende]), tue: [f] };
    }
    else mitte = falls(st, lp, rng);
    return vor.concat([mitte], nach);
  }
  /** Programm für „Wiederhole bis …“ */
  function bisProgramm(st, lp, rng) {
    const B = st.bis, maxN = lp === 'F' ? 1 : 2;
    const schleife = wo => ({ b: 'bis', bed: kopie(BED[wo]), tue: [gehe(1)] });
    const wo = rng.pick(B.beds);
    const vor = B.groessen && lp !== 'F' && rng.chance(0.4) ? [drehe(rng.pick(['links', 'rechts']))] : [];
    const out = vor.concat([schleife(wo)]);
    if (B.zwei) out.push(drehe(rng.pick(['links', 'rechts'])), schleife(rng.pick(B.beds)));
    else if (B.nach[1] > 0) {
      const seite = wo === 'rand' ? rng.pick(['links', 'rechts']) : wo;                   // durch die Lücke: in ihre Richtung drehen
      out.push(drehe(seite), gehe(rng.int(1, maxN)));
      if (B.nach[1] > 1 && lp === 'Fuchs' && rng.chance(0.4)) out.push(drehe(rng.pick(['links', 'rechts'])));
    }
    return out;
  }

  /* ---------- Welten ---------- */
  function waende(b, h, p, rng) {
    const out = [];
    for (let x = 1; x <= b; x++) for (let y = 1; y <= h; y++) {
      if (x < b && rng.chance(p)) out.push([x, y, x + 1, y]);
      if (y < h && rng.chance(p)) out.push([x, y, x, y + 1]);
    }
    return out;
  }
  const startVon = (rng, b, h, lp) => ({ x: rng.int(1, b), y: rng.int(1, h), r: lp === 'F' ? 'oben' : rng.pick(R) });
  /** Eine Welt, in der das Programm ohne Anstoßen durchläuft und Pixel woanders ankommt; der Stern liegt am Ende. */
  function weltFuer(bl, groesse, start, p, rng, versuche, passt) {
    for (let v = 0; v < (versuche || 60); v++) {
      const w = { b: groesse.b, h: groesse.h, waende: waende(groesse.b, groesse.h, p, rng), figur: kopie(start), ziele: [] };
      if (start.x > w.b || start.y > w.h) return null;
      const r = fuehre(w, bl);
      if (r.stoss || r.lang || r.prims.length > MAX_PRIMS || r.weg.length < 2) continue;
      if (r.ende.x === start.x && r.ende.y === start.y) continue;
      if (passt && !passt(r, w)) continue;
      w.ziele = [[r.ende.x, r.ende.y]];
      return { welt: w, lauf: r };
    }
    return null;
  }
  /** Jeder falls-Teil wird irgendwo genommen und jeder sonst-Teil (bzw. das Überspringen) auch */
  function abgedeckt(bl, laeufe) {
    const keys = [];
    const sammle = (l, pf) => l.forEach((b, i) => {
      if (b.b === 'falls') keys.push(pf.concat(i).join('.'));
      for (const k of ['tue', 'sonst']) if (Array.isArray(b[k])) sammle(b[k], pf.concat(i, k));
    });
    sammle(bl, [0, 'tue']);
    return keys.every(k => laeufe.some(r => r.zweige[k] && r.zweige[k].ja) && laeufe.some(r => r.zweige[k] && r.zweige[k].nein));
  }

  /* ---------- Übungsform „Welchen Weg nimmt Pixel?“ ---------- */
  /** Abwandlungen für Ablenker: Block aus der Schleife heraus oder hinein (SCHLEIFE_KOERPER) */
  function koerperAbwandlungen(bl) {
    const out = [];
    bl.forEach((b, i) => {
      if (!istSchleife(b)) return;
      const nach = bl[i + 1], vor = bl[i - 1];
      if (nach && !istSchleife(nach)) out.push(bl.slice(0, i).concat([Object.assign({}, b, { tue: b.tue.concat([nach]) })], bl.slice(i + 2)));
      if (vor && !istSchleife(vor)) out.push(bl.slice(0, i - 1).concat([Object.assign({}, b, { tue: [vor].concat(b.tue) })], bl.slice(i + 1)));
      if (b.tue.length > 1) {
        out.push(bl.slice(0, i).concat([Object.assign({}, b, { tue: b.tue.slice(0, -1) }), b.tue[b.tue.length - 1]], bl.slice(i + 1)));
        out.push(bl.slice(0, i).concat([b.tue[0], Object.assign({}, b, { tue: b.tue.slice(1) })], bl.slice(i + 1)));
      }
    });
    return out;
  }
  const wegKey = r => r.weg.map(p => p.join(',')).join(' ');
  function wegAufgabe(st, lp, level, rng) {
    const zahl = st.schleife ? OPTIONEN[lp] || 3 : 3;                       // ohne Schleife gibt es nur drei verschiedene Wege
    for (let v = 0; v < 4000; v++) {
      const bl = fallsProgramm(st, lp, rng);
      // in der Schleife kommen beide Teile vor; der vertauschte Weg ist ein anderer (Ablenker „umgekehrt“ gibt es immer)
      const ge = weltFuer(bl, st, startVon(rng, st.b, st.h, lp), st.wand, rng, 40,
        (r, w) => (!st.schleife || abgedeckt(bl, [r])) && wegKey(fuehre(w, bl, 'tausch', null, 60)) !== wegKey(r));
      if (!ge) continue;
      const w = ge.welt, sol = ge.lauf;
      w.ziele = [];
      const kand = [];
      // Ablenker dürfen anstoßen oder endlos laufen (Pixel dreht sich im Kreis): gezeigt wird der Weg bis dahin
      const nimm = (r, code) => { if (r && r.weg.length >= 2) kand.push({ weg: r.weg, ende: r.ende, code, key: wegKey(r) }); };
      nimm(fuehre(w, bl, 'tausch', null, 60), CODE.um);
      nimm(fuehre(w, bl, 'einmal', null, 60), CODE.einmal);
      for (const a of koerperAbwandlungen(bl)) nimm(fuehre(w, a, null, null, 60), CODE.koerper);
      nimm(fuehre(w, bl, 'ohne', null, 60), 'falsch');
      nimm(fuehre(w, bl, 'nie', null, 60), 'falsch');
      const pf = erstesFalls(bl), echt = knoten(bl, pf).bed;
      for (const wo of ['vorn', 'links', 'rechts']) if (J(BED[wo]) !== J(echt)) nimm(fuehre(w, mitBed(bl, pf, BED[wo]), null, null, 60), 'falsch');
      const seen = new Set([wegKey(sol)]), ablenker = [];
      for (const runde of [1, 2]) for (const code of [CODE.um, CODE.einmal, CODE.koerper, 'falsch']) {    // erst je Code einer, dann auffüllen
        for (const k of rng.shuffle(kand.filter(x => x.code === code))) {
          if (seen.has(k.key) || ablenker.length >= zahl - 1) continue;
          seen.add(k.key); ablenker.push(k); if (runde === 1) break;
        }
      }
      if (ablenker.length < zahl - 1 || !ablenker.some(a => a.code === CODE.um)) continue;
      const optionen = rng.shuffle([{ weg: sol.weg, ende: sol.ende, code: null }].concat(ablenker)).map((o, i) => ({ id: BUCHSTABEN[i], weg: o.weg, ende: o.ende, code: o.code }));
      return { welt: w, loesung: prog(bl), optionen };
    }
    throw new Error('keine Aufgabe weg');
  }

  /* ---------- Übungsform „Welche Bedingung fehlt?“ ---------- */
  const tauscheFalls = bl => bl.map(b => {
    if (b.b === 'falls') return Object.assign({}, b, { tue: tauscheFalls(b.sonst || []), sonst: tauscheFalls(b.tue) });
    return istSchleife(b) ? Object.assign({}, b, { tue: tauscheFalls(b.tue) }) : b;
  });
  /** Pfad des ersten falls (in Schleifen: das falls darin) */
  function erstesFalls(bl, pf) {
    for (let i = 0; i < bl.length; i++) {
      const b = bl[i], p = (pf || [0, 'tue']).concat(i);
      if (b.b === 'falls') return p;
      if (istSchleife(b)) { const q = erstesFalls(b.tue, p.concat('tue')); if (q) return q; }
    }
    return null;
  }
  const knoten = (bl, pfad) => LA.Programm.knoten(prog(bl), pfad);
  function mitBed(bl, pfad, bed) { const p = prog(kopie(bl)); LA.Programm.knoten(p, pfad).bed = kopie(bed); return bloeckeVon(p); }
  function fehltAufgabe(st, lp, level, rng) {
    const zahl = Math.min(OPTIONEN[lp] || 3, level === 4 ? 4 : 3);
    const woher = level === 4 ? ['vorn', 'links', 'rechts', 'rand'] : ['vorn', 'links', 'rechts'];
    for (let v = 0; v < 4000; v++) {
      const bl = fallsProgramm(st, lp, rng);
      const ge = weltFuer(bl, st, startVon(rng, st.b, st.h, lp), st.wand, rng, 40, r => !st.schleife || abgedeckt(bl, [r]));
      if (!ge) continue;
      const w = ge.welt, pfad = erstesFalls(bl), echt = knoten(bl, pfad).bed;
      const wahl = rng.shuffle(woher.filter(x => J(BED[x]) !== J(echt))).slice(0, zahl - 1).map(x => BED[x]).concat([echt]);
      // genau eine Bedingung führt zum Stern
      if (wahl.filter(bed => schafft(w, mitBed(bl, pfad, bed))).length !== 1) continue;
      // falsche Bedingung „umgekehrt“: es gibt einen sonst-Teil, und sie sagt an jeder Prüfung das Gegenteil der richtigen
      const werte = fuehre(w, bl, null, wahl).werte[pfad.join('.')] || [];
      const optionen = rng.shuffle(wahl).map((bed, i) => {
        const ist = J(bed) === J(echt), k = wahl.indexOf(bed);
        const um = !ist && st.sonst && werte.length > 0 && werte.every(x => x.andere[k] === !x.ja);
        return { id: BUCHSTABEN[i], bed: kopie(bed), code: ist ? null : um ? CODE.um : 'falsch' };
      });
      return { welt: w, loesung: prog(bl), pfad, optionen };
    }
    throw new Error('keine Aufgabe fehlt');
  }

  /* ---------- Bauen: ein Programm für drei Welten ---------- */
  function weltenAufgabe(art, st, lp, level, rng) {
    for (let v = 0; v < 4000; v++) {
      const bl = art === 'bis' ? bisProgramm(st, lp, rng) : fallsProgramm(st, lp, rng);
      const B = st.bis, groessen = art === 'bis' && B.groessen;
      const start = startVon(rng, groessen ? 4 : st.b, groessen ? 4 : st.h, lp);
      if (groessen && (start.x === 1 || start.y === 1)) continue;                 // am Rand ist „bis Rand“ sofort erfüllt
      const welten = [], laeufe = [];
      for (let k = 0; k < WELTEN; k++) {
        const gr = groessen ? { b: rng.int(4, 7), h: rng.int(4, 6) } : st;
        // Welt 2 hat ein anderes Ziel als Welt 1 (sonst ginge es ohne Bedingung); Welt 3 nimmt die Teile, die noch fehlen
        const passt = k === 1 ? r => r.ende.x !== welten[0].ziele[0][0] || r.ende.y !== welten[0].ziele[0][1]
          : k === 2 && art !== 'bis' ? r => abgedeckt(bl, laeufe.concat([r])) : null;
        const ge = weltFuer(bl, gr, start, groessen ? 0 : art === 'bis' ? B.wand : st.wand, rng, 60, passt);
        if (!ge) break;
        welten.push(ge.welt); laeufe.push(ge.lauf);
      }
      if (welten.length < WELTEN) continue;
      const ziele = new Set(welten.map(w => w.ziele[0].join(',')));
      if (ziele.size < 2) continue;                                                // sonst ginge es ohne Bedingung
      if (new Set(welten.map(w => J([w.b, w.h, w.waende]))).size < WELTEN) continue;
      if (art !== 'bis' && !abgedeckt(bl, laeufe)) continue;
      if (art === 'bis' && new Set(laeufe.map(r => r.prims.length)).size < 2) continue;
      return { welten, loesung: prog(bl), max: LA.Programm.zaehle(prog(bl)) + (SPIEL[lp] || 2) };
    }
    throw new Error('keine Aufgabe ' + art);
  }
  /** Prüfung beim Bauen: in jeder Welt am Stern, ohne Anstoßen. Fehlercodes aus gezielt abgewandelten Programmen des Kindes. */
  function pruefeBau(d, bl) {
    const ok = x => d.welten.every(w => schafft(w, x));
    const falsch = d.welten.map((w, i) => (schafft(w, bl) ? -1 : i)).filter(i => i >= 0);
    if (!falsch.length) return { ok: true };
    return { ok: false, errorCode: fehlercode(bl, ok), welten: falsch };
  }
  function fehlercode(bl, ok) {
    // falls- und sonst-Teil vertauscht (bei einem falls)
    const alle = [];
    const sammle = (l, pf) => l.forEach((b, i) => { if (b.b === 'falls') alle.push(pf.concat(i)); for (const k of ['tue', 'sonst']) if (Array.isArray(b[k])) sammle(b[k], pf.concat(i, k)); });
    sammle(bl, [0, 'tue']);
    for (const pf of alle) {
      const p = prog(kopie(bl)), k = LA.Programm.knoten(p, pf), tue = k.tue;
      k.tue = k.sonst || []; k.sonst = tue;
      if (ok(bloeckeVon(p))) return CODE.um;
    }
    // ein Block in die Schleife hinein oder aus ihr heraus (vor „einmal“: gibt es schon eine Schleife, gehört das falls hinein)
    if (koerperAbwandlungen(bl).some(ok)) return CODE.koerper;
    // falls steht allein, gemeint war: immer wieder prüfen (falls in eine Wiederholung oder „wiederhole bis“)
    for (let i = 0; i < bl.length; i++) {
      const b = bl[i];
      if (b.b !== 'falls') continue;
      for (let n = 2; n <= 8; n++) if (ok(bl.slice(0, i).concat([{ b: 'wiederhole', n, tue: [b] }], bl.slice(i + 1)))) return CODE.einmal;
      for (const wo of ['rand', 'vorn', 'links', 'rechts']) if (ok(bl.slice(0, i).concat([{ b: 'bis', bed: kopie(BED[wo]), tue: [b] }], bl.slice(i + 1)))) return CODE.einmal;
      if (!b.sonst) for (const wo of ['rand', 'vorn', 'links', 'rechts']) if (ok(bl.slice(0, i).concat([{ b: 'bis', bed: kopie(BED[wo]), tue: b.tue }], bl.slice(i + 1)))) return CODE.einmal;
    }
    return null;
  }

  /* ---------- Sortiermaschine ---------- */
  const FORMEN = ['kreis', 'quadrat', 'dreieck'], FARBEN = ['rot', 'blau', 'gelb'];
  const FRAGEN = FARBEN.map(w => ({ art: 'farbe', wert: w })).concat(FORMEN.map(w => ({ art: 'form', wert: w })), [{ art: 'gross' }]);
  const antwort = (ding, f) => (f.art === 'gross' ? ding.gross : ding[f.art] === f.wert);
  const frageKey = f => f.art + (f.wert ? ':' + f.wert : '');
  /** Kiste eines Dings (Weg von oben durch den Baum); flip: an dieser Frage (Tiefe) die Antwort umdrehen */
  function kisteVon(baum, ding, flip) {
    let k = baum, tiefe = 0;
    while (!k.kiste) { let ja = antwort(ding, k.frage); if (tiefe === flip) ja = !ja; k = ja ? k.ja : k.nein; tiefe++; }
    return k.kiste;
  }
  const SORT = { 1: { form: 'eins', dinge: 3 }, 2: { form: 'kette', dinge: 4 }, 3: { form: 'voll', dinge: 4 }, 4: { form: 'voll', dinge: 5 } };
  function sortierAufgabe(level, lp, rng) {
    const S = SORT[level] || SORT[1];
    for (let v = 0; v < 4000; v++) {
      const fragen = rng.shuffle(FRAGEN.slice());
      const q1 = fragen[0], anders = f => fragen.find(x => x.art !== q1.art && (!f || x.art !== f.art)) || fragen[1];
      let baum;
      if (S.form === 'eins') baum = { frage: q1, ja: { kiste: 'A' }, nein: { kiste: 'B' } };
      else if (S.form === 'kette') baum = rng.chance(0.5) ? { frage: q1, ja: { kiste: 'A' }, nein: { frage: anders(), ja: { kiste: 'B' }, nein: { kiste: 'C' } } }
        : { frage: q1, ja: { frage: anders(), ja: { kiste: 'A' }, nein: { kiste: 'B' } }, nein: { kiste: 'C' } };
      else {
        const q2 = anders(), q3 = rng.chance(0.5) ? q2 : anders(q2);
        baum = { frage: q1, ja: { frage: q2, ja: { kiste: 'A' }, nein: { kiste: 'B' } }, nein: { frage: q3, ja: { kiste: 'C' }, nein: { kiste: 'D' } } };
      }
      const zahl = S.dinge - (lp === 'F' ? 1 : 0), dinge = [], seen = new Set();
      for (let i = 0; dinge.length < zahl && i < 50; i++) {
        const d = { form: rng.pick(FORMEN), farbe: rng.pick(FARBEN), gross: rng.chance(0.5) };
        const k = J(d);
        if (seen.has(k)) continue;
        seen.add(k); dinge.push(Object.assign({ id: 'd' + (dinge.length + 1) }, d));
      }
      if (dinge.length < zahl) continue;
      const kisten = dinge.map(d => kisteVon(baum, d));
      const zahlKisten = { eins: 2, kette: 3, voll: 4 }[S.form];
      if (new Set(kisten).size < Math.min(zahlKisten, S.form === 'eins' ? 2 : 3)) continue;
      return { baum, dinge, loesung: Object.fromEntries(dinge.map((d, i) => [d.id, kisten[i]])), kisten: BUCHSTABEN.slice(0, zahlKisten) };
    }
    throw new Error('keine Aufgabe sortier');
  }
  function pruefeSortier(d, a) {
    const falsch = d.dinge.filter(x => a[x.id] !== d.loesung[x.id]).map(x => x.id);
    if (!falsch.length) return { ok: true };
    // umgedreht: die Kiste, in die das Ding käme, wenn man eine Frage andersherum beantwortet
    const um = falsch.some(id => { const x = d.dinge.find(y => y.id === id); return a[id] && [0, 1, 2].some(t => kisteVon(d.baum, x, t) === a[id] && a[id] !== d.loesung[id]); });
    return um ? { ok: false, falsch, errorCode: CODE.um } : { ok: false, falsch };
  }

  /* ---------- Aufgaben ---------- */
  function makeTask(art, level, lp, rng) {
    const st = stufeVon(level);
    let data;
    if (art === 'weg') data = wegAufgabe(st, lp, level, rng);
    else if (art === 'fehlt') data = fehltAufgabe(st, lp, level, rng);
    else if (art === 'sortier') data = sortierAufgabe(level, lp, rng);
    else data = weltenAufgabe(art, st, lp, level, rng);
    data.art = art;
    return vorbereiten({ level, data });
  }
  const bedWort = bed => LA.Blocks.text({ b: 'bis', bed, tue: [] }).replace(/^\S+\s+\S+\s+/, '');   // „das Feld vorn frei ist“
  function vorbereiten(t) {
    const d = t.data, art = d.art;
    t.answerType = 'pixel';
    t.meta = { ab: { weg: 'I', sortier: 'I', fehlt: 'II', welten: 'III', bis: 'II' }[art], competence: art === 'welten' || art === 'bis' ? 'bauen' : 'lesen' };
    t.prompt = t.say = LA.t('p.' + art);
    if (art === 'weg') {
      t.solution = d.optionen.find(o => o.code === null).id;
      t.hints = [{ stage: 1, text: LA.t('h1.weg'), action: { show: 'entscheidung' } }, { stage: 2, text: LA.t('h2.weg'), action: { show: 'lauf' } }];
      t.key = art + t.level + J(d.loesung.skripte) + J(d.welt);
    } else if (art === 'fehlt') {
      t.solution = d.optionen.find(o => o.code === null).id;
      t.hints = [{ stage: 1, text: LA.t('h1.fehlt'), action: { show: 'geist' } }, { stage: 2, text: LA.t('h2.fehlt'), action: { show: 'lauf' } }];
      t.key = art + t.level + J(d.loesung.skripte) + J(d.welt);
    } else if (art === 'sortier') {
      t.solution = J(d.loesung);
      t.hints = [{ stage: 1, text: LA.t('h1.sortier'), action: { show: 'pfad' } }, { stage: 2, text: LA.t('h2.sortier'), action: { show: 'loesung' } }];
      t.key = art + t.level + J(d.baum) + J(d.dinge);
    } else {
      t.solution = J(d.loesung);
      t.max = d.max;
      t.hints = [{ stage: 1, text: LA.t('h1.bau'), action: { show: 'abweichung' } }, { stage: 2, text: LA.t('h2.bau'), action: { show: 'loesung' } }];
      t.key = art + t.level + J(d.loesung.skripte) + J(d.welten);
    }
    return t;
  }
  function pruefe(task, antwort) {
    const d = task.data;
    if (d.art === 'weg' || d.art === 'fehlt') {
      const o = d.optionen.find(x => x.id === antwort);
      if (!o) return { ok: false };
      return o.code === null ? { ok: true } : o.code === 'falsch' ? { ok: false } : { ok: false, errorCode: o.code };
    }
    if (d.art === 'sortier') {
      let a;
      try { a = typeof antwort === 'string' ? JSON.parse(antwort) : antwort; } catch (e) { return { ok: false }; }
      if (!a || typeof a !== 'object') return { ok: false };
      return pruefeSortier(d, a);
    }
    const p = programmAus(antwort);
    if (!p || !bloeckeVon(p).length) return { ok: false };
    return pruefeBau(d, bloeckeVon(p));
  }
  /** Erste Welt, in der das Programm nicht ankommt, und die Stelle (Pfad des Blocks, der anstößt) */
  function abweichung(d, bl) {
    for (let i = 0; i < d.welten.length; i++) {
      const w = d.welten[i];
      if (schafft(w, bl)) continue;
      const s = LA.Grid.simulate(w, prog(bl), { maxSchritte: 600 });
      const stoss = s.verlauf.find(e => e.t === 'stoss');
      return { welt: i, grund: stoss ? 'wand' : 'ziel', pfad: stoss ? stossPfad(w, bl) : null };
    }
    return null;
  }
  /** Pfad des Blocks, bei dem Pixel anstößt (Interpreter Takt für Takt) */
  function stossPfad(w, bl) {
    const welt = LA.Grid.welt(w);
    let pfad = null, aktiv = null;
    const ip = LA.Interp.create(prog(bl), welt, { automatisch: false, maxSchritte: 600, onSchritt: s => { aktiv = s.aktiv && s.aktiv[0] && s.aktiv[0].pfad; } });
    ip.start({ typ: 'start' });
    for (let i = 0; i < 600 && !pfad; i++) {
      const n = welt.verlauf.length;
      const z = ip.schritt();
      if (welt.verlauf.slice(n).some(e => e.t === 'stoss')) pfad = aktiv;
      if (!z || z.status === 'fertig' || z.status === 'gestoppt') break;
    }
    return pfad;
  }
  function brief(antwort, task) {
    const d = task && task.data;
    if (!d) return String(antwort);
    if (d.art === 'weg') return LA.t('k.weg', { x: antwort });
    if (d.art === 'fehlt') { const o = d.optionen.find(x => x.id === antwort); return o ? bedWort(o.bed) : '–'; }
    if (d.art === 'sortier') {
      let a; try { a = JSON.parse(antwort); } catch (e) { return '–'; }
      return d.dinge.map(x => dingName(x) + ' → ' + LA.t('k.kiste', { x: a[x.id] || '?' })).join('; ');
    }
    const p = programmAus(antwort);
    return p ? LA.Blocks.vorlesen(p) : '–';
  }
  const dingName = x => LA.t('ding.' + x.form, { g: LA.t('g.' + (x.gross ? 'gross' : 'klein')), f: LA.t('fa.' + x.farbe) });
  const frageText = f => LA.t('f.' + frageKey(f).replace(':', '.'));

  /* ================================================================ Darstellung */
  const h = (...a) => LA.h(...a);
  const TEMPI = [600, 300, 120];
  let tempoStufe = 1;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); return e; };
  /** Kleines Bild eines Wegs: Raster, Wände, Linie vom Start (Kreis) zum Ende (Pfeilspitze) */
  function wegSvg(welt, weg) {
    const U = 20, W = welt.b * U, H = welt.h * U, cx = x => (x - 0.5) * U, cy = y => (welt.h - y + 0.5) * U;
    const s = svg('svg', { viewBox: `-3 -3 ${W + 6} ${H + 6}`, class: 'r5-weg-svg', 'aria-hidden': 'true' });
    s.append(svg('rect', { x: 0, y: 0, width: W, height: H, class: 'r5-weg-grund' }));
    for (let x = 1; x < welt.b; x++) s.append(svg('line', { x1: x * U, y1: 0, x2: x * U, y2: H, class: 'r5-weg-gitter' }));
    for (let y = 1; y < welt.h; y++) s.append(svg('line', { x1: 0, y1: y * U, x2: W, y2: y * U, class: 'r5-weg-gitter' }));
    for (const [x1, y1, x2, y2] of welt.waende) {
      if (x1 !== x2) { const x = Math.max(x1, x2) - 1; s.append(svg('line', { x1: x * U, y1: (welt.h - y1) * U, x2: x * U, y2: (welt.h - y1 + 1) * U, class: 'r5-weg-wand' })); }
      else { const y = Math.max(y1, y2); s.append(svg('line', { x1: (x1 - 1) * U, y1: (welt.h - y) * U, x2: x1 * U, y2: (welt.h - y) * U, class: 'r5-weg-wand' })); }
    }
    s.append(svg('polyline', { points: weg.map(p => cx(p[0]) + ',' + cy(p[1])).join(' '), class: 'r5-weg-linie' }));
    s.append(svg('circle', { cx: cx(weg[0][0]), cy: cy(weg[0][1]), r: 5, class: 'r5-weg-start' }));
    const e = weg[weg.length - 1];
    s.append(svg('rect', { x: cx(e[0]) - 5, y: cy(e[1]) - 5, width: 10, height: 10, class: 'r5-weg-ende' }));
    return s;
  }
  /** Ding der Sortiermaschine als Zeichnung */
  function dingSvg(x) {
    const r = x.gross ? 40 : 24, s = svg('svg', { viewBox: '-50 -50 100 100', class: 'r5-ding-svg', 'aria-hidden': 'true' });
    const a = { class: 'r5-f-' + x.farbe };
    if (x.form === 'kreis') s.append(svg('circle', Object.assign({ r }, a)));
    else if (x.form === 'quadrat') s.append(svg('rect', Object.assign({ x: -r * 0.85, y: -r * 0.85, width: r * 1.7, height: r * 1.7, rx: 4 }, a)));
    else s.append(svg('polygon', Object.assign({ points: `0,${-r} ${r * 0.95},${r * 0.75} ${-r * 0.95},${r * 0.75}` }, a)));
    return s;
  }
  const palette = (art, level) => {
    const basis = [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }, { b: 'drehe', r: 'rechts' }];
    if (art === 'bis') return basis.concat([{ b: 'bis', bed: kopie(BED[STUFE[level].bis.beds[0]]), tue: [] }]);
    const st = stufeVon(level);
    return basis.concat(st.schleife === 'wiederhole' ? ['wiederhole'] : st.schleife === 'bis' ? [{ b: 'bis', bed: kopie(BED.rand), tue: [] }] : [], st.sonst ? ['falls_sonst'] : ['falls']);   // ein leerer sonst-Teil wirkt wie falls allein: eine Karte spart Platz
  };
  const bedingungen = (art, level) => (art === 'bis' ? STUFE[level].bis.beds : stufeVon(level).beds.concat(level === 4 ? ['rand'] : [])).map(x => kopie(BED[x]));

  function render(stage, task, ctx) {
    const d = task.data, ui = task._ui = { ctx };
    const wrap = h('div', { class: 'r5 r5-' + d.art });
    stage.append(wrap);
    ui.stopp = () => { for (const ip of ui.ips || []) ip.stopp(); ui.ips = []; };
    if (d.art === 'sortier') ui.sortier = renderSortier(wrap, task);
    else if (d.art === 'weg' || d.art === 'fehlt') {
      wrap.classList.add('r5-lesen');
      const feld = h('div', { class: 'r5-feld' }), rechts = h('div', { class: 'r5-seite' });
      wrap.append(feld, rechts);
      ui.feld = feld; ui.seite = rechts;
      ui.startWelten = [kopie(d.welt)];
      if (d.art === 'fehlt') ui.startWelten[0].ziele = d.welt.ziele;
      ui.ansichten = [LA.Grid.ansicht(feld, ui.startWelten[0], { tempo: TEMPI[tempoStufe], ton: false })];
      ui.ansichten[0].sicht(true);
      ui.ed = LA.Blocks.editor(rechts, d.loesung, { layout: 'streifen', karten: true, readonly: true, bedVerdeckt: d.art === 'fehlt' ? [d.pfad] : false });
    } else if (d.art === 'welten' || d.art === 'bis') {
      wrap.classList.add('r5-bau');
      const reihe = h('div', { class: 'r5-reihe' }), rechts = h('div', { class: 'r5-seite' });
      wrap.append(reihe, rechts);
      ui.startWelten = d.welten.map(kopie);
      ui.boxen = []; ui.ansichten = [];
      d.welten.forEach((w, i) => {
        const feld = h('div', { class: 'r5-welt', 'data-welt': i + 1 }, h('p', { class: 'r5-welt-titel', text: LA.t('k.welt', { n: i + 1 }) }));
        reihe.append(feld);
        const a = LA.Grid.ansicht(feld, ui.startWelten[i], { tempo: TEMPI[tempoStufe], ton: false });
        // gleicher Start in allen Welten: die Pfeile in Welt 1 reichen (passe schaltet sie ein, wenn die Felder groß genug sind)
        ui.boxen.push(feld); ui.ansichten.push(a);
      });
      ui.ed = LA.Blocks.editor(rechts, prog([]), { layout: 'streifen', karten: true, zahlen: true, palette: palette(d.art, task.level), bedingungen: bedingungen(d.art, task.level),
        maxBloecke: task.max, onChange: () => { if (ui.zustand) ui.zustand(); ui.anfang && ui.anfang(); } });
    }
    // Welten beim Bauen: gleiche Feldgröße in allen drei, so groß wie die Reihe es zulässt
    const passe = () => {
      if (!wrap.isConnected) return;
      if (ui.feld) {                                                          // Lesen untereinander: das Feld nimmt die Höhe über dem Programm
        const unter = getComputedStyle(wrap).flexDirection === 'column', gap = parseFloat(getComputedStyle(wrap).rowGap) || 0;
        const hoehe = stage.clientHeight - ui.seite.offsetHeight - gap, w = d.welt;
        ui.feld.style.setProperty('--feld-h', unter ? Math.max(120, Math.floor(hoehe * w.b / w.h)) + 'px' : '');
        return;
      }
      if (!ui.boxen) return;
      const reihe = ui.boxen[0].parentNode, cs = getComputedStyle(reihe), gap = parseFloat(cs.columnGap) || 0;
      const ob = ui.boxen[0], titel = ob.offsetHeight - ob.lastChild.offsetHeight + 2, rand = 12;   // titel: alles in der Box außer dem Bild (Titel, Abstände)
      const B = d.welten.reduce((s, w) => s + w.b, 0), H = Math.max(...d.welten.map(w => w.h));
      const unter = cs.flexDirection === 'column';                           // Handy: Welten untereinander, der Arbeitsbereich rollt
      const u = unter ? Math.min(36, (reihe.clientWidth - rand) / Math.max(...d.welten.map(w => w.b)))
        : Math.max(8, Math.min((reihe.clientWidth - 2 * gap - 3 * rand) / B, (reihe.clientHeight - titel - rand) / H));
      ui.boxen.forEach((b, i) => { b.lastChild.style.width = Math.floor(u * d.welten[i].b) + 'px'; });
      const sicht = u >= 44;                                                   // Pfeile mit Wörtern nur, wenn die Felder groß genug sind
      if (ui.sicht !== sicht) { ui.sicht = sicht; ui.ansichten[0].sicht(sicht); }
    };
    ui.passe = passe;
    requestAnimationFrame(passe);
    setTimeout(passe, 0); setTimeout(passe, 200);                              // auch ohne Bild (WebKit ohne Fenster ruft rAF und ResizeObserver manchmal spät)
    // Größe des Arbeitsbereichs geändert: WebKit rechnet die Container-Abfragen erst nach neuem Einhängen richtig (wie r3_wiederholung).
    // Kommt die Größe in Schritten an, kann das Einhängen zu früh sein: darum nach der letzten Änderung noch zweimal einhängen und messen.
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

  /** Lauf in Welt i zeigen: Pixel auf Anfang, Programm animiert, Blöcke leuchten im Takt (D4). bisTakt: danach anhalten. */
  function zeigeLauf(ui, i, programm, opts) {
    const o = Object.assign({}, opts), a = ui.ansichten[i];
    a.set(ui.startWelten[i]);
    a.tempo(TEMPI[tempoStufe]);
    if (ui.boxen) ui.boxen.forEach((b, k) => b.classList.toggle('is-aktiv', k === i));
    return new Promise(res => {
      const ip = LA.Grid.lauf(a, programm, {
        onSchritt: s => {
          if (!(ui.ips || []).includes(ip)) return;
          if (ui.ed) ui.ed.aktiv(s.aktiv.map(x => x.pfad));
          if (o.bisTakt && s.takt >= o.bisTakt) setTimeout(() => { if ((ui.ips || []).includes(ip)) ip.pause(); res({ grund: 'halt' }); }, 0);
        },
        onEnde: async e => { await a.fertig(); if ((ui.ips || []).includes(ip)) { ui.ips = ui.ips.filter(x => x !== ip); if (ui.ed && !o.bisTakt) ui.ed.aktiv(null); } res(e); }
      });
      ui.ips = (ui.ips || []).concat([ip]);
    });
  }
  /** Takt, in dem das erste falls entschieden wird (Hilfe 1: dort anhalten) */
  function taktEntscheidung(welt, bl) {
    const pf = erstesFalls(bl);
    let takt = 0, gefunden = null;
    const ip = LA.Interp.create(prog(bl), LA.Grid.welt(welt), { automatisch: false, maxSchritte: 600, onSchritt: s => { takt = s.takt; if (!gefunden && s.aktiv.some(a => J(a.pfad) === J(pf))) gefunden = takt; } });
    ip.start({ typ: 'start' });
    for (let i = 0; i < 600 && !gefunden; i++) { const z = ip.schritt(); if (!z || z.status === 'fertig') break; }
    return gefunden;
  }

  function applyHint(hint, task) {
    const ui = task._ui, d = task.data, a = hint.action || {};
    if (!ui) return;
    if (d.art === 'sortier') { if (a.show === 'pfad') ui.sortier.hilfe(); if (a.show === 'loesung') ui.sortier.loesung(); return; }
    if (a.show === 'entscheidung') {
      const bl = bloeckeVon(d.loesung), takt = taktEntscheidung(d.welt, bl);
      ui.stopp();
      zeigeLauf(ui, 0, d.loesung, { bisTakt: takt || 1 }).then(() => ui.ed.aktiv([erstesFalls(bl)]));
    }
    if (a.show === 'lauf') { ui.stopp(); zeigeLauf(ui, 0, d.loesung); }
    if (a.show === 'geist') ui.ansichten[0].geist(d.loesung);
    if (a.show === 'abweichung') {
      const bl = bloeckeVon(ui.ed.programm()), ab = abweichung(d, bl);
      if (ab) {
        hint.text = LA.t(ab.grund === 'wand' ? 'h1.bau.wand' : 'h1.bau.ziel', { n: ab.welt + 1 });
        ui.ed.markiere(ab.pfad || null);
        ui.stopp();
        zeigeLauf(ui, ab.welt, ui.ed.programm());
      }
    }
    if (a.show === 'loesung') {
      ui.ed.markiere(null); ui.ed.set(d.loesung); ui.zustand && ui.zustand();
      ui.stopp();
      (async () => { for (let i = 0; i < d.welten.length; i++) await zeigeLauf(ui, i, d.loesung); })();
    }
  }

  /* ---------- Sortiermaschine: Ding antippen, dann die Kiste ---------- */
  function renderSortier(wrap, task) {
    const d = task.data, wo = {};
    let gewaehlt = null, gesperrt = false;
    const vorrat = h('div', { class: 'r5-vorrat', role: 'list', 'aria-label': LA.t('k.dinge') });
    const dinge = {};
    for (const x of d.dinge) {
      dinge[x.id] = h('button', { type: 'button', class: 'r5-ding', 'data-id': x.id, 'aria-pressed': 'false', 'aria-label': dingName(x), title: dingName(x),
        onclick: e => { e.stopPropagation(); if (gewaehlt && gewaehlt !== x.id && wo[x.id]) lege(wo[x.id]); else waehle(x.id); } });   // in der Kiste: mit Ding in der Hand dorthin legen
      dinge[x.id].append(dingSvg(x));
    }
    // Baum: Spalten = Kisten, Zeilen = Tiefe; Fragen über ihren Kisten, Kisten unten
    const tiefe = k => (k.kiste ? 0 : 1 + Math.max(tiefe(k.ja), tiefe(k.nein)));
    const T = tiefe(d.baum), baum = h('div', { class: 'r5-baum', style: `--spalten:${d.kisten.length};--zeilen:${T + 1}` });
    const kisten = {}, fragen = [];
    let spalte = 0;
    const zeichne = (k, z, antwortText) => {
      if (k.kiste) {
        const liste = h('div', { class: 'r5-kiste-inhalt' });
        // Kiste: Tippfläche mit den Dingen darin (kein <button>, denn die Dinge darin sind selbst Knöpfe)
        const knopf = h('div', { class: 'r5-kiste', role: 'button', tabindex: '0', 'data-kiste': k.kiste, 'aria-label': LA.t('k.kiste', { x: k.kiste }), onclick: () => lege(k.kiste),
          onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lege(k.kiste); } } },
          h('span', { class: 'r5-kiste-name', text: k.kiste }), liste);
        const zelle = h('div', { class: 'r5-zelle r5-zelle-kiste', style: `grid-column:${spalte + 1};grid-row:${z + 1} / ${T + 2}` },
          antwortText ? h('span', { class: 'r5-antwort r5-antwort-' + antwortText, text: LA.t('k.' + antwortText) }) : null, h('span', { class: 'r5-strich' }), knopf);
        kisten[k.kiste] = { knopf, liste };
        baum.append(zelle);
        spalte++;
        return [spalte - 1, spalte];
      }
      const zelle = h('div', { class: 'r5-zelle r5-zelle-frage', style: `grid-row:${z + 1}` },
        antwortText ? h('span', { class: 'r5-antwort r5-antwort-' + antwortText, text: LA.t('k.' + antwortText) }) : null,
        h('span', { class: 'r5-frage', text: frageText(k.frage) }));
      baum.append(zelle);
      const a = zeichne(k.ja, z + 1, 'ja'), b = zeichne(k.nein, z + 1, 'nein');
      zelle.style.gridColumn = `${a[0] + 1} / ${b[1] + 1}`;
      fragen.push({ k, zelle });
      return [a[0], b[1]];
    };
    zeichne(d.baum, 0, null);
    wrap.append(vorrat, baum);
    const zeige = () => {
      vorrat.replaceChildren(...d.dinge.filter(x => !wo[x.id]).map(x => dinge[x.id]));
      for (const k of d.kisten) kisten[k].liste.replaceChildren(...d.dinge.filter(x => wo[x.id] === k).map(x => dinge[x.id]));
      for (const x of d.dinge) { const an = gewaehlt === x.id; dinge[x.id].classList.toggle('is-gewaehlt', an); dinge[x.id].setAttribute('aria-pressed', an ? 'true' : 'false'); }
      wrap.classList.toggle('is-hand', !!gewaehlt);
      if (api.zustand) api.zustand();
    };
    const waehle = id => { if (gesperrt) return; gewaehlt = gewaehlt === id ? null : id; zeige(); };
    const lege = k => { if (gesperrt || !gewaehlt) return; wo[gewaehlt] = k; gewaehlt = null; for (const x of d.dinge) dinge[x.id].classList.remove('fb-again'); zeige(); };
    const markiere = x => {                                                // Weg eines Dings durch den Baum hervorheben
      for (const f of fragen) f.zelle.classList.remove('is-pfad', 'is-ja', 'is-nein');
      let k = d.baum;
      while (!k.kiste) { const ja = antwort(x, k.frage), f = fragen.find(q => q.k === k); f.zelle.classList.add('is-pfad', ja ? 'is-ja' : 'is-nein'); k = ja ? k.ja : k.nein; }
      for (const kk of d.kisten) kisten[kk].knopf.classList.toggle('is-pfad', kk === k.kiste);
    };
    const api = {
      wo, zeige,
      antwort: () => J(wo),
      voll: () => d.dinge.every(x => wo[x.id]),
      zurueck: ids => { for (const id of ids) { delete wo[id]; dinge[id].classList.add('fb-again'); } zeige(); },
      hilfe: () => { const x = d.dinge.find(y => wo[y.id] !== d.loesung[y.id]) || d.dinge[0]; markiere(x); if (!wo[x.id]) { gewaehlt = x.id; zeige(); } },
      loesung: () => { for (const x of d.dinge) wo[x.id] = d.loesung[x.id]; gewaehlt = null; zeige(); },
      sperre: () => { gesperrt = true; for (const b of wrap.querySelectorAll('button')) b.disabled = true; for (const k of Object.values(kisten)) k.knopf.setAttribute('aria-disabled', 'true'); }
    };
    zeige();
    return api;
  }

  function input(el, task, submit) {
    const ui = task._ui, d = task.data;
    if (d.art === 'sortier') {
      const fertig = LA.symLabel(h('button', { type: 'button', class: 'btn btn-primary r5-fertig', onclick: () => { if (ui.sortier.voll()) submit(ui.sortier.antwort()); } }), LA.t('k.fertig'), 'check');
      el.append(h('div', { class: 'r5-knoepfe' }, fertig));
      ui.sortier.zustand = () => { fertig.disabled = !ui.sortier.voll(); };
      ui.sortier.zustand();
      return {
        mark: k => { if (k !== 'ok') { const r = pruefe(task, ui.sortier.antwort()); if (r.falsch) ui.sortier.zurueck(r.falsch); } },
        solution: () => { ui.sortier.loesung(); ui.sortier.sperre(); },
        lock: () => ui.sortier.sperre()
      };
    }
    if (d.art === 'weg' || d.art === 'fehlt') {
      let last = null;
      const btns = d.optionen.map(o => {
        const label = d.art === 'weg' ? LA.t('k.weg', { x: o.id }) : o.id + ': ' + bedWort(o.bed);
        const b = h('button', { type: 'button', class: 'btn choice r5-wahl', 'data-value': o.id, 'aria-label': label });
        b.append(h('span', { class: 'r5-buchstabe', text: o.id }));
        if (d.art === 'weg') b.append(wegSvg(d.welt, o.weg));
        else b.append(h('span', { class: 'r5-bed-text', text: gross(bedWort(o.bed)) }));
        b.addEventListener('click', () => { last = b; submit(o.id); });
        return b;
      });
      el.append(h('div', { class: 'choices r5-optionen r5-optionen-' + d.art }, btns));
      const clear = () => btns.forEach(b => b.classList.remove('fb-ok', 'fb-again', 'is-solution'));
      return {
        mark: k => { clear(); if (last && k) last.classList.add('fb-' + k); if (k === 'ok') { ui.stopp(); zeigeLauf(ui, 0, d.loesung); } },
        solution: () => { clear(); for (const b of btns) if (b.dataset.value === task.solution) b.classList.add('is-solution'); },
        lock: () => btns.forEach(b => { b.disabled = true; })
      };
    }
    // Bauen: Start lässt das Programm in allen drei Welten nacheinander laufen, dann wird geprüft
    const knopf = (cls, icon, label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn r5-k ' + cls, onclick: fn }), label, icon);
    let gesperrt = false;
    const markiereWelten = p => ui.boxen.forEach((b, i) => { b.classList.remove('is-aktiv'); b.classList.toggle('is-ok', !!p && schafft(d.welten[i], bloeckeVon(p))); b.classList.toggle('is-falsch', !!p && !schafft(d.welten[i], bloeckeVon(p))); });
    const start = knopf('btn-primary r5-start', 'play', LA.t('k.start'), async () => {
      if (gesperrt || ui.laeuft || !ui.ed.anzahl()) return;
      const p = ui.ed.programm();
      ui.ed.markiere(null);
      for (const a of ui.ansichten) a.geist(null);
      ui.laeuft = true; ui.zustand(); markiereWelten(null);
      let abbruch = false;
      for (let i = 0; i < d.welten.length && !abbruch; i++) { const e = await zeigeLauf(ui, i, p); if (!e || e.grund === 'stopp') abbruch = true; }
      ui.laeuft = false;
      if (abbruch) { ui.zustand(); return; }
      markiereWelten(p);
      ui.zustand();
      submit(J(p));
    });
    const tempo = h('button', { type: 'button', class: 'btn r5-k r5-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; for (const a of ui.ansichten) a.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
    const zeigeTempo = () => {
      const txt = LA.t('k.tempo') + ': ' + LA.t('k.tempo.' + tempoStufe);
      tempo.innerHTML = LA.icon('timer') + '<span>' + LA.esc(LA.t('k.tempo.' + tempoStufe)) + '</span>';
      tempo.setAttribute('aria-label', txt); tempo.title = txt;
    };
    zeigeTempo();
    ui.anfang = () => { if (ui.laeuft) return; ui.stopp(); ui.ansichten.forEach((a, i) => a.set(ui.startWelten[i])); ui.ed.aktiv(null); markiereWelten(null); };
    const anfang = knopf('r5-anfang', 'rewind', LA.t('k.anfang'), () => { ui.laeuft = false; ui.stopp(); ui.anfang(); ui.zustand(); });
    // Werkzeugleiste des Editors (Rückgängig, Vorlesen, Papierkorb, Zahl der Blöcke) zu den Knöpfen: Palette und Programm haben die ganze Breite
    const leiste = ui.ed.el.querySelector('.bl-leiste');
    el.append(h('div', { class: 'r5-knoepfe' }, start, tempo, anfang));
    if (leiste) { leiste.classList.add('r5-leiste'); el.append(leiste); }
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

  function modus(art) {
    return {
      generate: (level, lp, rng) => makeTask(art, level, lp, rng),
      check: pruefe, render, applyHint, input,
      solve: task => task.solution,
      praise: () => LA.t('ok.' + art),
      variant: (task, rng, lp) => makeTask(art, task.level, lp, rng),
      example: (level, lp, rng) => makeTask(art, level, lp, rng),
      label: task => LA.t('p.' + art).split(/[.?!:]/)[0],
      brief,
      resultText: sum => LA.t('res.' + sum.stars)
    };
  }

  LA.app = {
    STUFE, CODE, BED, OPTIONEN, SPIEL, WELTEN, MAX_PRIMS, SORT, FRAGEN, fallsProgramm, bisProgramm, weltFuer,                                                // für Tests
    fuehre, schafft, pruefeBau, fehlercode, abweichung, stossPfad, kisteVon, antwort, pruefeSortier, tauscheFalls, erstesFalls, mitBed,
    koerperAbwandlungen, vorbereiten, programmAus, bloeckeVon, palette, bedingungen, bedWort, dingName, frageText, taktEntscheidung,
    modes: { weg: modus('weg'), sortier: modus('sortier'), fehlt: modus('fehlt'), welten: modus('welten'), bis: modus('bis') }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
