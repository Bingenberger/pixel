/* r4_ereignisse – Ereignisse (Modul 4, CODING_LERNAPPS.md 5.8, Auftrag 12). Bühne des Studios (core/components/buehne,
   verkleinert auf 8 × 6 Felder) und Blockeditor (blocks, Layout „streifen“ mit Wörtern: je Programmteil eine Zeile, vorn das Ereignis).
   Übungsformen nach D2: Was passiert, wenn …? (1) · Welches Ereignis startet das? (2) · Eingabe, Verarbeitung, Ausgabe zuordnen (2, EVA) ·
   Zwei Figuren, zwei Programme: Wer ist wann wo? (1) · Baue: Pixel reagiert auf Antippen und Knopf (4).
   Stufen: 1 eine Figur, Start und Antippen · 2 dazu die Knöpfe A und B, bis zwei Befehle · 3 zwei Figuren, Ereignisse selbst wählen ·
   4 zwei Figuren, zwei Programmteile einer Figur dürfen auf dasselbe Ereignis hören, beim Bauen drei Aufträge.
   Eingabe (D13): Start, Antippen einer Figur auf der Bühne, Knopf A und Knopf B. Ein Ereignis startet alle Programmteile, deren Kopf passt,
   gleichzeitig (Reihum-Takt des Interpreters). Wirkung eines Ereignisses = Lauf vom Anfang aus nur mit diesem Ereignis (LA.Buehne.simulate).
   Geprüft wird das Ergebnis (D7): beim Bauen die Wirkung jedes Ereignisses, nicht der Wortlaut des Programms. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const MASS = { b: 8, h: 6 };
  const R = ['oben', 'rechts', 'unten', 'links'];
  const D = { oben: [0, 1], rechts: [1, 0], unten: [0, -1], links: [-1, 0] };
  const TIERE = ['katze', 'hund', 'hase', 'maus', 'frosch'];
  const SAETZE = 6;                                                        // sag.1 … sag.6 in texts.json
  const TOENE = ['c', 'e', 'g'];
  const HINTERGRUND = ['wiese', 'zimmer', 'wald'];
  const KNOEPFE = ['A', 'B'];
  const BUCHSTABEN = ['A', 'B', 'C', 'D'];
  const CODE = { ereignis: 'EREIGNIS_FALSCH', gleich: 'GLEICHZEITIG', versteht: 'COMPUTER_VERSTEHT' };
  /* figuren: wie viele Figuren · knoepfe: Knöpfe A und B · laenge: Befehle je Programmteil · teile: Programmteile je Figur (Pixel, Tier)
     mehrfach: zwei Programmteile einer Figur dürfen auf dasselbe Ereignis hören · bau: Aufträge beim Bauen, wahl: Ereignisse selbst wählen */
  const STUFE = {
    1: { figuren: 1, knoepfe: false, laenge: [1, 1], teile: [[2, 2]], bau: 1, wahl: false, gleich: [1, 1] },
    2: { figuren: 1, knoepfe: true, laenge: [1, 2], teile: [[2, 3]], bau: 2, wahl: false, gleich: [2, 2] },
    3: { figuren: 2, knoepfe: true, laenge: [1, 2], teile: [[2, 2], [1, 2]], bau: 2, wahl: true, gleich: [2, 3] },
    4: { figuren: 2, knoepfe: true, laenge: [1, 2], teile: [[2, 3], [1, 1]], mehrfach: true, bau: 3, wahl: true, gleich: [3, 3] }
  };
  const OPTIONEN = { F: 3, S: 3, Fuchs: 4 };
  const SPIEL = { F: 3, S: 2, Fuchs: 1 };                                  // „Baue“: so viele Blöcke mehr als die Lösung

  /* ================================================================ Logik (ohne DOM, in Node testbar) */
  const kopie = x => JSON.parse(JSON.stringify(x));
  const J = x => JSON.stringify(x);
  const stufeVon = level => STUFE[level] || STUFE[1];
  const gross = s => s.charAt(0).toUpperCase() + s.slice(1);
  const satz = i => LA.t('sag.' + i);

  /* ---------- Figuren, Eingaben, Projekt ---------- */
  const name = (d, id) => { const f = d.figuren.find(x => x.id === id); return f.bild === 'pixel' ? 'Pixel' : LA.t('fig.' + f.bild); };
  /** Alle Eingaben einer Aufgabe in fester Reihenfolge: Start, jede Figur antippen, Knopf A, Knopf B. */
  function eingaben(d) {
    const out = [{ k: 'start', ev: { typ: 'start' } }];
    for (const f of d.figuren) out.push({ k: 'tipp:' + f.id, ev: { typ: 'angetippt', figur: f.id } });
    if (d.knoepfe) for (const n of KNOEPFE) out.push({ k: 'knopf:' + n, ev: { typ: 'knopf', name: n } });
    return out;
  }
  const evVon = k => (k === 'start' ? { typ: 'start' } : k.startsWith('tipp:') ? { typ: 'angetippt', figur: k.slice(5) } : { typ: 'knopf', name: k.slice(6) });
  /** Kopf eines Programmteils zur Eingabe (Antippen: nur im Programm der angetippten Figur). */
  const wennVon = k => (k === 'start' ? { typ: 'start' } : k.startsWith('tipp:') ? { typ: 'angetippt' } : { typ: 'knopf', name: k.slice(6) });
  /** Hört der Programmteil (Kopf wenn, Figur fid) auf die Eingabe k? */
  const hoert = (wenn, fid, k) => J(wenn) === J(wennVon(k)) && (!k.startsWith('tipp:') || k.slice(5) === fid);

  function projekt(d, programme) {
    const p = { v: 1, titel: 'r4', stufe: 3, szenen: [{ name: '1', hintergrund: d.hintergrund || 'wiese' }], figuren: [], zaehler: [] };
    for (const f of d.figuren) p.figuren.push({ id: f.id, art: 'bild', bild: f.bild, start: kopie(f.start), programm: kopie((programme && programme[f.id]) || f.programm) });
    return p;
  }

  /* ---------- Wirkung eines Ereignisses ---------- */
  /** Lauf vom Anfang aus nur mit dieser Eingabe: je Figur Endlage, Sprechblase, Töne, sichtbar. */
  function wirkung(d, k, programme) {
    const p = projekt(d, programme), s = LA.Buehne.simulate(p, { b: MASS.b, h: MASS.h, maxSchritte: 400, ereignisse: [evVon(k)] }).abschnitte[0];
    const out = {};
    for (const f of d.figuren) {
      const z = s.zustand.figuren[f.id];
      out[f.id] = { x: z.x, y: z.y, sagt: norm(z.sagt), sichtbar: z.sichtbar, toene: s.verlauf.filter(e => e.t === 'ton' && e.figur === f.id).length,
        rand: s.verlauf.some(e => e.t === 'rand' && e.figur === f.id), bewegt: s.verlauf.some(e => e.t === 'schritt' && e.figur === f.id) };
    }
    return out;
  }
  const norm = s => String(s || '').toLowerCase().replace(/[^a-zäöüß0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  /** Tut die Wirkung etwas (gegenüber dem Anfang)? */
  const tutEtwas = (d, w, fid) => { const f = d.figuren.find(x => x.id === fid), z = w[fid]; return z.x !== f.start.x || z.y !== f.start.y || !!z.sagt || z.toene > 0 || !z.sichtbar || z.bewegt; };
  const gleicheWirkung = (a, b) => J(a) === J(b);

  /* ---------- Texte zu Programmen ---------- */
  function befehlText(b, form) {
    const f = form === 'inf' ? 'i.' : 'w.';
    if (b.b === 'gehenach') return LA.t(f + 'geht' + (b.n === 1 ? '.1' : ''), { n: b.n, r: LA.t('bl.w.' + b.r) });
    if (b.b === 'sage') return LA.t(f + 'sagt', { text: b.text });
    if (b.b === 'ton') return LA.t(f + 'ton');
    if (b.b === 'verstecke') return LA.t(f + 'versteckt');
    return '?';
  }
  const verbinde = teile => (teile.length < 2 ? teile.join('') : teile.slice(0, -1).join(', ') + ' ' + LA.t('w.und') + ' ' + teile[teile.length - 1]);
  /** Befehle einer Figur, die auf die Eingabe hören (alle passenden Programmteile, nacheinander aufgezählt). */
  const befehleFuer = (d, fid, k, programme) => {
    const p = (programme && programme[fid]) || d.figuren.find(x => x.id === fid).programm;
    return p.skripte.filter(s => hoert(s.wenn, fid, k)).flatMap(s => s.tue);
  };
  /** „Pixel geht 2 Schritte nach oben und sagt „Hallo!“. Die Katze spielt einen Ton.“ (nur Figuren, die etwas tun) */
  function beschreibe(d, k, nur) {
    const saetze = [];
    for (const f of d.figuren) {
      if (nur && !nur.includes(f.id)) continue;
      const bl = befehleFuer(d, f.id, k);
      if (bl.length) saetze.push(gross(name(d, f.id)) + ' ' + verbinde(bl.map(b => befehlText(b, 'w'))) + '.');
    }
    return saetze.length ? saetze.join(' ') : LA.t('w.nichts');
  }
  /** „Pixel soll „Hallo!“ sagen.“ */
  const sollText = (d, fid, bl) => LA.t('i.soll', { fig: gross(name(d, fid)), was: verbinde(bl.map(b => befehlText(b, 'inf'))) });
  const eingabeText = (d, k, form) => (k === 'start' ? LA.t(form + '.start') : k.startsWith('tipp:') ? LA.t(form + '.tipp', { fig: name(d, k.slice(5)) }) : LA.t(form + '.knopf', { name: k.slice(6) }));

  /* ---------- Programme erzeugen ---------- */
  const startFeld = rng => ({ x: rng.int(3, 6), y: rng.int(3, 4), r: rng.pick(['rechts', 'links', 'oben', 'unten']) });
  function befehl(rng, art) {
    art = art || rng.pick(['gehenach', 'gehenach', 'sage', 'ton']);
    if (art === 'gehenach') return { b: 'gehenach', r: rng.pick(R), n: rng.int(1, 2) };
    if (art === 'sage') return { b: 'sage', text: satz(rng.int(1, SAETZE)) };
    return { b: 'ton', ton: rng.pick(TOENE) };
  }
  const GEGEN = { oben: 'unten', unten: 'oben', links: 'rechts', rechts: 'links' };
  /** Befehlsfolge ohne zwei gleiche Arten nebeneinander (keine „gehe, gehe“, kein doppeltes „sage“) und ohne Rückweg
      (hin und zurück sähe am Ende aus, als wäre die Figur nicht gegangen). */
  function folge(rng, n) {
    const out = [];
    for (let v = 0; out.length < n && v < 100; v++) {
      const b = befehl(rng);
      if (out.length && out[out.length - 1].b === b.b) continue;
      if (b.b === 'gehenach' && out.some(x => x.b === 'gehenach' && x.r === GEGEN[b.r])) continue;
      out.push(b);
    }
    return out;
  }
  /** Figuren mit Programmen: jede Figur hört auf einige Eingaben (Kopf), jeder Programmteil tut etwas Eigenes. */
  function figurenMitProgrammen(st, rng) {
    const d = { knoepfe: st.knoepfe, hintergrund: rng.pick(HINTERGRUND), figuren: [] };
    const belegt = new Set();
    for (let i = 0; i < st.figuren; i++) {
      let s;
      do s = startFeld(rng); while (belegt.has(s.x + ',' + s.y) || belegt.has((s.x + 1) + ',' + s.y) || belegt.has((s.x - 1) + ',' + s.y));
      belegt.add(s.x + ',' + s.y);
      d.figuren.push({ id: 'f' + (i + 1), bild: i === 0 ? 'pixel' : rng.pick(TIERE), start: s, programm: { v: 1, skripte: [] } });
    }
    const ks = eingaben(d).map(e => e.k);
    d.figuren.forEach((f, i) => {
      const [a, b] = st.teile[i] || st.teile[0];
      const moeglich = ks.filter(k => !k.startsWith('tipp:') || k === 'tipp:' + f.id);
      const zahl = Math.min(rng.int(a, b), moeglich.length);
      const wahl = rng.shuffle(moeglich.slice()).slice(0, zahl);
      if (st.mehrfach && i === 0 && rng.chance(0.5)) wahl[wahl.length - 1] = wahl[0];     // zwei Programmteile auf dasselbe Ereignis
      wahl.forEach((k, j) => {
        // ein zweiter Programmteil auf dasselbe Ereignis bewegt die Figur nicht (zwei Wege gleichzeitig wären nicht zu verfolgen)
        const zweiter = wahl.indexOf(k) < j;
        f.programm.skripte.push({ wenn: wennVon(k), tue: zweiter ? (rng.chance(0.5) ? [befehl(rng, 'sage')] : [befehl(rng, 'ton'), befehl(rng, 'sage')]) : folge(rng, rng.int(st.laenge[0], st.laenge[1])) });
      });
    });
    return d;
  }
  /** Bleiben alle Figuren bei jeder Eingabe auf der Bühne (kein Anstoßen), und bewirkt jede Eingabe, die etwas tut, etwas anderes?
      (sonst wären zwei Antworten gleich richtig, z. B. „geht und spielt einen Ton“ und „spielt einen Ton und geht“) */
  function randFrei(d) {
    const ws = eingaben(d).map(e => wirkung(d, e.k));
    if (!ws.every(w => Object.values(w).every(z => !z.rand))) return false;
    // jede Figur, die auf eine Eingabe hört, tut dabei sichtbar etwas (nicht hin und wieder zurück)
    if (eingaben(d).some((e, i) => d.figuren.some(f => befehleFuer(d, f.id, e.k).length && !tutEtwas(d, ws[i], f.id)))) return false;
    const tun = ws.filter(w => d.figuren.some(f => tutEtwas(d, w, f.id))).map(J);
    return new Set(tun).size === tun.length;
  }

  /* ---------- Übungsform „Was passiert, wenn …?“ ---------- */
  /** Zahl der Antworten: Lernweg, in Stufe 1 höchstens drei (eine Figur, zwei Programmteile: mehr verschiedene Wirkungen gibt es nicht) */
  const optionenZahl = (lp, level) => Math.min(OPTIONEN[lp] || 3, level === 1 ? 3 : 4);
  function wasPassiert(st, lp, rng, level) {
    for (let v = 0; v < 2000; v++) {
      const d = figurenMitProgrammen(st, rng);
      if (!randFrei(d)) continue;
      const ks = eingaben(d).map(e => e.k);
      const frage = rng.pick(ks);
      const richtig = beschreibe(d, frage);
      const kand = [];
      for (const k of ks) if (k !== frage) { const t = beschreibe(d, k); if (t !== LA.t('w.nichts')) kand.push({ text: t, code: CODE.ereignis }); }
      // nur ein Teil reagiert: eine von zwei Figuren (meint, ein Ereignis starte nur einen Programmteil)
      const tun = d.figuren.filter(f => befehleFuer(d, f.id, frage).length).map(f => f.id);
      if (tun.length > 1) for (const fid of tun) kand.push({ text: beschreibe(d, frage, [fid]), code: CODE.ereignis });
      if (richtig !== LA.t('w.nichts')) kand.push({ text: LA.t('w.nichts'), code: null, nichts: true });
      const n = optionenZahl(lp, level), seen = new Set([richtig]), ab = [];
      for (const c of rng.shuffle(kand)) { if (seen.has(c.text) || ab.length >= n - 1) continue; seen.add(c.text); ab.push(c); }
      if (ab.length < n - 1) continue;
      if (richtig === LA.t('w.nichts') && v % 3) continue;                    // „Es passiert nichts“ seltener als richtige Antwort
      const opts = rng.shuffle([{ text: richtig, richtig: true }].concat(ab));
      d.frage = frage;
      d.optionen = opts.map((o, i) => ({ id: BUCHSTABEN[i], text: o.text, code: o.richtig ? null : (o.code || 'kein') }));
      return d;
    }
    throw new Error('keine Aufgabe wasPassiert');
  }

  /* ---------- Übungsform „Welches Ereignis startet das?“ ---------- */
  function welches(st, lp, rng) {
    for (let v = 0; v < 2000; v++) {
      const d = figurenMitProgrammen(st, rng);
      if (!randFrei(d)) continue;
      const ks = eingaben(d).map(e => e.k);
      const mit = ks.filter(k => beschreibe(d, k) !== LA.t('w.nichts'));
      if (mit.length < 2) continue;
      const ziel = rng.pick(mit), text = beschreibe(d, ziel);
      if (ks.some(k => k !== ziel && beschreibe(d, k) === text)) continue;     // eindeutig
      d.ziel = ziel;
      d.auftrag = d.figuren.filter(f => befehleFuer(d, f.id, ziel).length).map(f => sollText(d, f.id, befehleFuer(d, f.id, ziel))).join(' ');
      d.optionen = ks.map(k => ({ id: k, text: gross(eingabeText(d, k, 'e')), code: k === ziel ? null : CODE.ereignis }));
      return d;
    }
    throw new Error('keine Aufgabe welches');
  }

  /* ---------- Übungsform „Wer ist wann wo?“ ---------- */
  /** Lage einer Figur nach jedem Takt (gehe nach: ein Feld je Takt; sagen und Ton: ein Takt). [0] = Anfang. */
  function zeitplan(start, bl) {
    let x = start.x, y = start.y;
    const out = [[x, y]];
    for (const b of bl) {
      if (b.b === 'gehenach') for (let i = 0; i < Math.max(1, b.n); i++) { if (i < b.n) { x += D[b.r][0]; y += D[b.r][1]; } out.push([x, y]); }
      else out.push([x, y]);
    }
    return out;
  }
  const bei = (plan, t) => plan[Math.min(t, plan.length - 1)];
  const drauf = ([x, y]) => x >= 1 && y >= 1 && x <= MASS.b && y <= MASS.h;
  function gleichzeitig(st, lp, rng, level) {
    const [la, lb] = st.gleich, kurz = lp === 'F' ? 1 : 0;
    for (let v = 0; v < 5000; v++) {
      const d = { knoepfe: false, hintergrund: rng.pick(HINTERGRUND), figuren: [] };
      const tier = rng.pick(TIERE);
      const sA = { x: rng.int(1, MASS.b), y: rng.int(1, MASS.h), r: 'rechts' }, sB = { x: rng.int(1, MASS.b), y: rng.int(1, MASS.h), r: 'rechts' };
      if (Math.abs(sA.y - sB.y) < 2 && Math.abs(sA.x - sB.x) < 3) continue;
      const nA = Math.max(1, rng.int(la, lb) - kurz), nB = Math.max(1, rng.int(la, lb) - kurz);
      const mit = n => {                                                     // mindestens ein Weg, hier bis 3 Schritte (sonst zu wenig Felder zur Wahl)
        const bl = folge(rng, n).map(b => (b.b === 'gehenach' ? Object.assign(b, { n: rng.int(1, 3) }) : b));
        if (!bl.some(b => b.b === 'gehenach')) bl[rng.int(0, bl.length - 1)] = { b: 'gehenach', r: rng.pick(R), n: rng.int(1, 3) };
        return bl;
      };
      const blA = level === 1 ? [befehl(rng, 'gehenach')] : mit(nA), blB = level === 1 ? [{ b: 'gehenach', r: rng.pick(R), n: rng.int(2, 4) }] : mit(nB);
      const pA = zeitplan(sA, blA), pB = zeitplan(sB, blB);
      if (!pA.every(drauf) || !pB.every(drauf)) continue;
      // gefragt ist die Figur X, wenn Y fertig ist; Stufe 1 und 2: das Tier, wenn Pixel fertig ist
      const tauschen = level >= 3 && rng.chance(0.5);
      const [pX, pY] = tauschen ? [pA, pB] : [pB, pA];
      const tY = pY.length - 1, richtig = bei(pX, tY), start = pX[0], ende = pX[pX.length - 1];
      const gl = p => p[0] === richtig[0] && p[1] === richtig[1];
      if (gl(start)) continue;                                                // X hat sich bis dahin bewegt
      if (level <= 2 && (gl(ende) || tY >= pX.length - 1)) continue;          // Stufe 1 und 2: X ist noch unterwegs
      const kand = [{ ort: start, code: CODE.gleich }];                      // meint: X wartet, bis Y fertig ist
      if (!gl(ende)) kand.push({ ort: ende, code: 'kein' });
      for (const dt of [-1, 1, -2, 2]) { const o = bei(pX, Math.max(0, tY + dt)); kand.push({ ort: o, code: 'kein' }); }
      for (const o of pX) kand.push({ ort: o, code: 'kein' });                // weitere Felder auf dem Weg
      const n = optionenZahl(lp, level), seen = new Set([J(richtig)].concat([J(pY[pY.length - 1])])), ab = [];
      for (const c of kand) { if (seen.has(J(c.ort)) || ab.length >= n - 1) continue; seen.add(J(c.ort)); ab.push(c); }
      if (ab.length < n - 1 || !ab.some(c => c.code === CODE.gleich)) continue;
      d.figuren.push({ id: 'f1', bild: 'pixel', start: sA, programm: { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: blA }] } });
      d.figuren.push({ id: 'f2', bild: tier, start: sB, programm: { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: blB }] } });
      d.gefragt = tauschen ? 'f1' : 'f2'; d.fertig = tauschen ? 'f2' : 'f1'; d.takt = tY;
      const opts = rng.shuffle([{ ort: richtig, code: null }].concat(ab));
      d.optionen = opts.map((o, i) => ({ id: BUCHSTABEN[i], x: o.ort[0], y: o.ort[1], code: o.code }));
      return d;
    }
    throw new Error('keine Aufgabe gleichzeitig');
  }

  /* ---------- Übungsform „Eingabe, Verarbeitung, Ausgabe“ ---------- */
  const EVA = ['e', 'v', 'a'];
  const GERAETE = ['ampel', 'rechner', 'foto', 'mikrowelle', 'automat', 'konsole'];
  const PIXEL_EVA = ['knopf', 'tipp'];
  function eva(st, lp, rng, level) {
    // Stufe 1 ein Gerät, 2 zwei Geräte, 3 Pixel und ein Gerät, 4 Pixel mit Knopf und Pixel mit Antippen (leicht zu verwechseln);
    // Lernweg F eine Quelle weniger. Höchstens sechs Karten: mehr passen nicht ohne Rollen auf das Tablet (D14)
    const zahl = Math.max(1, (level === 1 ? 1 : 2) - (lp === 'F' ? 1 : 0));
    const pixel = level === 4 ? rng.shuffle(PIXEL_EVA.map(x => 'pixel.' + x)).slice(0, lp === 'F' ? 1 : 2) : level === 3 ? ['pixel.' + rng.pick(PIXEL_EVA)] : [];
    const quellen = pixel.concat(rng.shuffle(GERAETE.slice())).slice(0, zahl);
    const karten = [];
    for (const q of quellen) for (const art of EVA) karten.push({ id: q + '.' + art, quelle: q, art });
    return { karten: rng.shuffle(karten) };
  }

  /* ---------- Übungsform „Baue“ ---------- */
  const KOPF_WAHL = [{ typ: 'start' }, { typ: 'angetippt' }, { typ: 'knopf', name: 'A' }, { typ: 'knopf', name: 'B' }];
  function baue(st, lp, rng) {
    for (let v = 0; v < 2000; v++) {
      const d = { knoepfe: st.knoepfe, hintergrund: rng.pick(HINTERGRUND), figuren: [{ id: 'f1', bild: 'pixel', start: startFeld(rng), programm: { v: 1, skripte: [] } }] };
      const ks = st.knoepfe ? rng.shuffle(['tipp:f1', 'knopf:A', 'knopf:B']).slice(0, st.bau) : ['tipp:f1'];
      if (st.bau === 2 && !ks.includes('tipp:f1') && rng.chance(0.6)) continue;   // Antippen meistens dabei
      d.figuren[0].programm.skripte = ks.map(k => ({ wenn: wennVon(k), tue: folge(rng, rng.int(st.laenge[0], Math.min(2, st.laenge[1]))) }));
      if (!randFrei(d)) continue;
      const texte = ks.map(k => beschreibe(d, k));
      if (new Set(texte).size !== texte.length) continue;
      d.auftraege = ks.map(k => ({ k, text: LA.t('b.auftrag', { e: eingabeText(d, k, 'e2'), was: verbinde(befehleFuer(d, 'f1', k).map(b => befehlText(b, 'inf'))) }) }));
      d.wahl = st.wahl;
      d.loesung = d.figuren[0].programm;
      d.anfang = { v: 1, skripte: ks.map(k => ({ wenn: d.wahl ? { typ: 'start' } : wennVon(k), tue: [] })) };
      const texteSag = [...new Set(d.loesung.skripte.flatMap(s => s.tue).filter(b => b.b === 'sage').map(b => b.text))];
      while (texteSag.length < 2) { const t = satz(rng.int(1, SAETZE)); if (!texteSag.includes(t)) texteSag.push(t); }
      d.saetze = rng.shuffle(texteSag);
      d.max = LA.Programm.zaehle(d.loesung) + (SPIEL[lp] || 2);
      return d;
    }
    throw new Error('keine Aufgabe baue');
  }
  /** Prüfung beim Bauen: Wirkung jeder Eingabe wie bei der Lösung. Fehlercode aus dem Vergleich. */
  function pruefeBau(d, programm) {
    const prog = { f1: programm }, ks = eingaben(d).map(e => e.k);
    const soll = {}, ist = {};
    for (const k of ks) { soll[k] = wirkung(d, k, { f1: d.loesung }); ist[k] = wirkung(d, k, prog); }
    const falsch = ks.filter(k => !gleicheWirkung(soll[k], ist[k]));
    if (!falsch.length) return { ok: true };
    // Die gewünschte Wirkung kommt, aber von der falschen Eingabe (oder eine Eingabe tut etwas, das nicht verlangt war)
    const getauscht = falsch.some(k => tutEtwas(d, ist[k], 'f1') && ks.some(j => j !== k && tutEtwas(d, soll[j], 'f1') && gleicheWirkung(ist[k], soll[j])));
    const vonSelbst = falsch.includes('start') && tutEtwas(d, ist.start, 'f1') && !tutEtwas(d, soll.start, 'f1');
    if (getauscht || vonSelbst) return { ok: false, errorCode: CODE.ereignis, falsch };
    // Etwas fehlt: eine Eingabe, die etwas tun soll, tut nichts – der Rest stimmt (der Computer errät die Absicht nicht)
    if (falsch.every(k => !tutEtwas(d, ist[k], 'f1') && tutEtwas(d, soll[k], 'f1'))) return { ok: false, errorCode: CODE.versteht, falsch };
    return { ok: false, falsch };
  }

  /* ---------- Aufgaben ---------- */
  function makeTask(art, level, lp, rng) {
    const st = stufeVon(level);
    let data;
    if (art === 'wasPassiert') data = wasPassiert(st, lp, rng, level);
    else if (art === 'welches') data = welches(st, lp, rng);
    else if (art === 'gleichzeitig') data = gleichzeitig(st, lp, rng, level);
    else if (art === 'eva') data = eva(st, lp, rng, level);
    else data = baue(st, lp, rng);
    data.art = art;
    return vorbereiten({ level, data });
  }
  function vorbereiten(t) {
    const d = t.data, art = d.art;
    t.answerType = 'pixel';                                                  // Layout „side“: Material links in voller Höhe, Auftrag und Antworten rechts
    t.meta = { ab: { wasPassiert: 'I', gleichzeitig: 'I', welches: 'II', eva: 'II', baue: 'II' }[art], competence: art === 'eva' ? 'eva' : art === 'baue' ? 'bauen' : 'lesen' };
    if (art === 'wasPassiert') {
      t.prompt = t.say = LA.t('p.wasPassiert', { e: eingabeText(d, d.frage, 'e2') });
      t.solution = d.optionen.find(o => o.code === null).id;
      t.hints = [{ stage: 1, text: LA.t('h1.wasPassiert', { e: eingabeText(d, d.frage, 'e2') }), action: { show: 'koepfe' } }, { stage: 2, text: LA.t('h2.zeige'), action: { show: 'lauf' } }];
      t.key = art + '-' + t.level + '-' + d.frage + '-' + J(d.figuren.map(f => [f.bild, f.start, f.programm.skripte]));
    } else if (art === 'welches') {
      t.prompt = t.say = d.auftrag + ' ' + LA.t('p.welches');
      t.solution = d.ziel;
      t.hints = [{ stage: 1, text: LA.t('h1.welches'), action: { show: 'probieren' } }, { stage: 2, text: LA.t('h2.welches'), action: { show: 'aufdecken' } }];
      t.key = art + '-' + t.level + '-' + d.ziel + '-' + J(d.figuren.map(f => [f.bild, f.start, f.programm.skripte]));
    } else if (art === 'gleichzeitig') {
      t.prompt = t.say = LA.t('p.gleichzeitig', { a: gross(name(d, 'f1')), b: name(d, 'f2'), x: name(d, d.gefragt), y: name(d, d.fertig) });
      t.solution = d.optionen.find(o => o.code === null).id;
      t.hints = [{ stage: 1, text: LA.t('h1.gleichzeitig', { y: name(d, d.fertig), n: d.takt, x: name(d, d.gefragt) }), action: { show: 'zaehle' } }, { stage: 2, text: LA.t('h2.gleichzeitig'), action: { show: 'bisTakt' } }];
      t.key = art + '-' + t.level + '-' + J(d.figuren.map(f => [f.bild, f.start, f.programm.skripte])) + d.gefragt;
    } else if (art === 'eva') {
      t.prompt = t.say = LA.t('p.eva');
      t.solution = J(Object.fromEntries(d.karten.map(k => [k.id, k.art])));
      t.hints = [{ stage: 1, text: LA.t('h1.eva'), action: { show: 'eva' } }, { stage: 2, text: LA.t('h2.eva'), action: { show: 'evaLoesung' } }];
      t.key = art + '-' + t.level + '-' + d.karten.map(k => k.id).sort().join(',');
    } else {
      // Aufträge als Liste im Auftrag (Zeilenumbrüche), so bleibt neben der Bühne Platz für den Editor
      // der Hinweis „Tippe auf Wenn …“ wird vorgelesen; sichtbar zeigt ihn das Dreieck am Ereignis (Platz im Hochformat)
      t.prompt = LA.t('p.baue') + '\n' + d.auftraege.map(a => '• ' + a.text).join('\n');
      t.say = [LA.t('p.baue')].concat(d.auftraege.map(a => a.text), d.wahl ? [LA.t('p.baue.wahl')] : []).join(' ');
      t.solution = J(d.loesung);
      t.max = d.max;
      t.hints = [{ stage: 1, text: LA.t('h1.baue'), action: { show: 'baueStelle' } }, { stage: 2, text: LA.t('h2.baue'), action: { show: 'loesung' } }];
      t.key = art + '-' + t.level + '-' + J(d.loesung.skripte) + J(d.figuren[0].start);
    }
    return t;
  }

  function programmAus(antwort) {
    let p = antwort;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
    if (!p || typeof p !== 'object' || !Array.isArray(p.skripte)) return null;
    return LA.Programm.laden(p).programm;
  }
  function pruefe(task, antwort) {
    const d = task.data;
    if (d.art === 'wasPassiert' || d.art === 'gleichzeitig' || d.art === 'welches') {
      const o = d.optionen.find(x => x.id === antwort);
      if (!o) return { ok: false };
      return o.code === null ? { ok: true } : o.code === 'kein' ? { ok: false } : { ok: false, errorCode: o.code };
    }
    if (d.art === 'eva') {
      let a;
      try { a = typeof antwort === 'string' ? JSON.parse(antwort) : antwort; } catch (e) { return { ok: false }; }
      if (!a || typeof a !== 'object') return { ok: false };
      const falsch = d.karten.filter(k => a[k.id] !== k.art).map(k => k.id);
      return falsch.length ? { ok: false, falsch } : { ok: true };
    }
    const p = programmAus(antwort);
    if (!p || !p.skripte.some(s => s.tue.length)) return { ok: false, errorCode: CODE.versteht };
    return pruefeBau(d, p);
  }

  const kurz = (d, k) => eingabeText(d, k, 'e');
  function brief(antwort, task) {
    const d = task && task.data;
    if (!d) return String(antwort);
    if (d.art === 'wasPassiert') { const o = d.optionen.find(x => x.id === antwort); return o ? o.text : '–'; }
    if (d.art === 'welches') return antwort && typeof antwort === 'string' && (antwort === 'start' || antwort.includes(':')) ? gross(kurz(d, antwort)) : '–';
    if (d.art === 'gleichzeitig') { const o = d.optionen.find(x => x.id === antwort); return o ? LA.t('k.feld', { x: o.x, y: o.y }) : '–'; }
    if (d.art === 'eva') {
      let a; try { a = JSON.parse(antwort); } catch (e) { return '–'; }
      return d.karten.map(k => LA.t('eva.' + k.id) + ' → ' + LA.t('eva.box.' + (a[k.id] || '?'))).join('; ');
    }
    const p = programmAus(antwort);
    return p ? LA.Blocks.vorlesen(p) : '–';
  }

  /* ================================================================ Darstellung */
  const h = (...a) => LA.h(...a);
  const TEMPI = [700, 400, 180];
  let tempoStufe = 1;
  const palette = d => R.map(r => ({ b: 'gehenach', r, n: 1 })).concat(d.saetze.map(text => ({ b: 'sage', text })), [{ b: 'ton', ton: 'c' }]);

  function render(stage, task, ctx) {
    const d = task.data, ui = task._ui = { ctx, ed: {} };
    const wrap = h('div', { class: 'r4 r4-' + d.art });
    stage.append(wrap);
    ui.stopp = () => { if (ui.ip) { const ip = ui.ip; ui.ip = null; ip.stopp(); } };
    if (d.art === 'eva') { ui.eva = renderEva(wrap, task); return; }
    // Bühne (Ausgabe) und Programm nebeneinander, darunter die Eingabe (D13: räumlich getrennt und benannt)
    const feld = h('div', { class: 'r4-feld' }, h('p', { class: 'r4-titel', text: LA.t('k.ausgabe') })), rechts = h('div', { class: 'r4-seite' });
    wrap.append(feld, rechts);
    ui.projekt = projekt(d);
    // Platz für das Programm unter der Bühne, erste Schätzung (rem); nach dem Zeichnen misst ui.passe die wirkliche Höhe
    const prog = d.art === 'baue' ? 7.4 + d.anfang.skripte.length * 2.95 : 1.7 + d.figuren.reduce((n, f) => n + f.programm.skripte.length * 2.75 + 1, 0);
    wrap.style.setProperty('--prog', prog.toFixed(2) + 'rem');
    const live = d.art === 'welches' || d.art === 'baue';
    ui.ansicht = LA.Buehne.ansicht(feld, ui.projekt, { b: MASS.b, h: MASS.h, tempo: TEMPI[tempoStufe], ton: !!(ctx.settings ? ctx.settings.ton !== false : true),
      onFigur: id => { if (ui.eingabeAn) ui.eingabe('tipp:' + id); } });
    ui.eingabeLeiste = h('div', { class: 'r4-eingabe', role: 'group', 'aria-label': LA.t('k.eingabe') }, h('span', { class: 'r4-titel', text: LA.t('k.eingabe') }));
    wrap.append(ui.eingabeLeiste);
    // Programme: je Figur eine Spalte mit Bild und Namen, Programmteile als Zeilen (streifen)
    const progTitel = h('p', { class: 'r4-titel', text: LA.t('k.programm') });
    rechts.append(progTitel);
    if (d.art === 'baue') {
      ui.ed.f1 = LA.Blocks.editor(h('div', { class: 'r4-prog' }), d.anfang, { layout: 'streifen', karten: true, zahlen: true, palette: palette(d), maxBloecke: d.max,
        fest: [], ereignisWahl: d.wahl ? KOPF_WAHL : null, onChange: () => { if (ui.zustand) ui.zustand(); ui.zuruecksetzen(); ui.passe(); } });
      rechts.append(ui.ed.f1.el);
      ui.ed.f1.el.querySelector('.bl-leiste').prepend(progTitel);              // Überschrift und Werkzeugleiste in einer Zeile (Platz)
    } else {
      for (const f of d.figuren) {
        const kopf = h('div', { class: 'r4-figkopf', title: gross(name(d, f.id)) }, h('span', { class: 'r4-figbild', html: `<svg viewBox="-50 -50 100 100" aria-hidden="true">${LA.Buehne.figurInnen(f)}</svg>` }), h('span', { class: 'sr-only', text: gross(name(d, f.id)) }));
        const box = h('div', { class: 'r4-figprog', 'data-figur': f.id }, kopf);
        rechts.append(box);
        ui.ed[f.id] = LA.Blocks.editor(box, f.programm, { layout: 'streifen', karten: true, readonly: true, verdeckt: d.art === 'welches' });
      }
    }
    // Eingabe: Start, Knopf A, Knopf B (Antippen auf der Bühne), Zurück auf Anfang, Tempo
    const knopf = (cls, icon, label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn r4-k ' + cls, onclick: fn }), label, icon);
    ui.knoepfe = {};
    ui.knoepfe.start = knopf('btn-primary r4-start', 'play', LA.t('k.start'), () => ui.eingabe('start'));
    ui.eingabeLeiste.append(ui.knoepfe.start);
    if (d.knoepfe) for (const n of KNOEPFE) {
      ui.knoepfe['knopf:' + n] = h('button', { type: 'button', class: 'btn r4-k r4-knopf r4-knopf-' + n, 'data-knopf': n, 'aria-label': LA.t('k.knopf', { name: n }), title: LA.t('k.knopf', { name: n }), onclick: () => ui.eingabe('knopf:' + n) },
        h('span', { class: 'r4-knopf-rund', 'aria-hidden': 'true', text: n }));
      ui.eingabeLeiste.append(ui.knoepfe['knopf:' + n]);
    }
    ui.anfang = knopf('r4-anfang', 'rewind', LA.t('k.anfang'), () => { ui.zuruecksetzen(); });
    ui.tempo = h('button', { type: 'button', class: 'btn r4-k r4-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; ui.ansicht.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
    const zeigeTempo = () => {                                                // Symbol und Stufe sichtbar, ganzer Wortlaut für Vorlesehilfen
      const txt = LA.t('k.tempo') + ': ' + LA.t('k.tempo.' + tempoStufe);
      ui.tempo.innerHTML = LA.icon('timer') + '<span>' + LA.esc(LA.t('k.tempo.' + tempoStufe)) + '</span>';
      ui.tempo.setAttribute('aria-label', txt); ui.tempo.title = txt;
    };
    zeigeTempo();
    ui.eingabeLeiste.append(h('span', { class: 'r4-luecke' }), ui.anfang, ui.tempo);
    /* Lauf: ein Interpreter für alle Eingaben; „Start“ und „Zurück auf Anfang“ stellen alles auf Anfang */
    ui.programme = () => (d.art === 'baue' ? { f1: ui.ed.f1.programm() } : null);
    ui.zuruecksetzen = () => {
      ui.stopp();
      ui.ansicht.set(ui.projekt);
      ui.ansicht.tempo(TEMPI[tempoStufe]);
      for (const ed of Object.values(ui.ed)) ed.aktiv(null);
    };
    ui.neuerLauf = () => {
      ui.stopp();
      const p = projekt(d, ui.programme());
      const ip = ui.ip = LA.Buehne.lauf(ui.ansicht, p, { start: false, maxSchritte: 2000,
        onSchritt: s => { if (ui.ip !== ip) return; for (const [fid, ed] of Object.entries(ui.ed)) ed.aktiv(s.aktiv.filter(a => a.figur === fid).map(a => a.pfad)); },
        onEnde: () => { if (ui.ip === ip) for (const ed of Object.values(ui.ed)) ed.aktiv(null); if (ui.beiEnde) { const f = ui.beiEnde; ui.beiEnde = null; f(); } } });
      return ip;
    };
    /** Eingabe k: Start beginnt von vorn, alles andere läuft im aktuellen Zustand weiter */
    ui.eingabe = (k, fertig) => {
      if (!ui.eingabeAn && !fertig) return;
      if (k === 'start' || !ui.ip) ui.neuerLauf();
      const b = ui.knoepfe[k];
      if (b) { b.classList.remove('is-gedrueckt'); void b.offsetWidth; b.classList.add('is-gedrueckt'); }
      ui.beiEnde = fertig || null;
      ui.ip.start(evVon(k));
    };
    ui.schalte = an => {
      ui.eingabeAn = an;
      for (const b of Object.values(ui.knoepfe)) { b.disabled = !an; }
      ui.ansicht.wrap.classList.toggle('is-tippbar', an);
    };
    ui.schalte(live);
    if (d.art === 'gleichzeitig') ui.ansicht.zeichen(d.optionen.map(o => ({ x: o.x, y: o.y, text: o.id })));
    /* Die Bühne bekommt, was das Programm übrig lässt: Höhe des Programms messen (lange Zeilen brechen um) */
    ui.passe = () => {
      if (!rechts.isConnected) return;
      const alt = wrap.style.getPropertyValue('--prog'), neu = [...rechts.children].reduce((n, c) => n + c.offsetHeight, 0) + (parseFloat(getComputedStyle(rechts).rowGap) || 0) * Math.max(0, rechts.children.length - 1);
      if (!alt.endsWith('px') || Math.abs(neu - parseFloat(alt)) > 2) wrap.style.setProperty('--prog', neu + 'px');
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(ui.passe);
    // WebKit (iPad beim Drehen): Arbeitsbereich nach einer Größenänderung einmal neu einhängen (wie r3_wiederholung)
    let gr = null;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      const neu = stage.clientWidth + 'x' + stage.clientHeight;
      if (gr && gr !== neu && wrap.parentNode) { const p = wrap.parentNode, n = wrap.nextSibling; p.removeChild(wrap); p.insertBefore(wrap, n); }
      gr = neu;
      ui.passe();
    }) : null;
    if (ro) ro.observe(stage);
    // Inhalt des Programms ändert seine Höhe (Schrift geladen, Palette bricht um, Blöcke gelegt): Bühne nachführen
    const roProg = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => ui.passe()) : null;
    if (roProg) for (const c of rechts.children) roProg.observe(c);
    if (ctx.onLeave) ctx.onLeave(() => { ui.stopp(); if (ro) ro.disconnect(); if (roProg) roProg.disconnect(); });
  }

  /** Eine Eingabe vorführen (nach der Antwort, Hilfe 2): vom Anfang aus, Knopf leuchtet kurz auf. */
  function zeige(ui, k) {
    return new Promise(res => {
      ui.zuruecksetzen();
      ui.ansicht.zeichen([]);
      setTimeout(() => ui.eingabe(k, res), 250);
    });
  }
  /** „Wer ist wann wo?“: Start, nach dem Takt anhalten (Hilfe 2) */
  function bisTakt(ui, d) {
    ui.zuruecksetzen();
    const p = projekt(d);
    const ip = ui.ip = LA.Buehne.lauf(ui.ansicht, p, { start: false,
      onSchritt: s => {
        if (ui.ip !== ip) return;
        for (const [fid, ed] of Object.entries(ui.ed)) ed.aktiv(s.aktiv.filter(a => a.figur === fid).map(a => a.pfad));
        if (s.takt >= d.takt) setTimeout(() => { if (ui.ip === ip) { ui.ip = null; ip.pause(); ui.ansicht.marke({ x: d.optionen.find(o => o.code === null).x, y: d.optionen.find(o => o.code === null).y }); } }, 0);
      } });
    ip.start({ typ: 'start' });
  }

  function applyHint(hint, task) {
    const ui = task._ui, d = task.data, a = hint.action || {};
    if (!ui) return;
    if (a.show === 'koepfe') {
      for (const f of d.figuren) {
        const pf = f.programm.skripte.map((s, i) => (hoert(s.wenn, f.id, d.frage) ? s.tue.map((b, j) => [i, 'tue', j]) : [])).flat();
        ui.ed[f.id].aktiv(pf.length ? pf : null);
      }
    }
    if (a.show === 'lauf') zeige(ui, d.frage);
    if (a.show === 'probieren') ui.schalte(true);
    if (a.show === 'aufdecken') {
      for (const f of d.figuren) {
        const box = ui.ed[f.id].el.parentNode;
        ui.ed[f.id].destroy(); ui.ed[f.id].el.remove();
        ui.ed[f.id] = LA.Blocks.editor(box, f.programm, { layout: 'streifen', karten: true, readonly: true });
      }
      zeige(ui, d.ziel);
    }
    if (a.show === 'zaehle' || a.show === 'bisTakt') bisTakt(ui, d);
    if (a.show === 'eva' && ui.eva) ui.eva.hilfe();
    if (a.show === 'evaLoesung' && ui.eva) ui.eva.loesung();
    if (a.show === 'baueStelle') {
      const r = pruefe(task, J(ui.ed.f1.programm()));
      const k = (r.falsch || []).find(x => d.auftraege.some(au => au.k === x)) || (r.falsch || [])[0];
      if (k) {
        hint.text = LA.t(k === 'start' ? 'h1.baue.start' : 'h1.baue.k', { e: eingabeText(d, k, 'e2'), soll: (d.auftraege.find(au => au.k === k) || {}).text || '' });
        zeige(ui, k);
      }
    }
    if (a.show === 'loesung') { ui.ed.f1.set(d.loesung); ui.zustand && ui.zustand(); }
  }

  /* ---------- Eingabe, Verarbeitung, Ausgabe: Karten antippen, dann den Kasten ---------- */
  function renderEva(wrap, task) {
    const d = task.data, wo = {};
    let gewaehlt = null, gesperrt = false;
    const vorrat = h('div', { class: 'r4-vorrat', role: 'list', 'aria-label': LA.t('eva.vorrat') });
    const kaesten = {};
    const reihe = h('div', { class: 'r4-kaesten' }, EVA.map(art => {
      const liste = h('div', { class: 'r4-kasten-liste', role: 'list' });
      const k = h('button', { type: 'button', class: 'r4-kasten-kopf', 'data-art': art, onclick: () => lege(art) },
        h('span', { class: 'r4-kasten-sym', html: LA.Blocks.SYM[{ e: 'knopf', v: 'wiederhole', a: 'sage' }[art]] || '' }), h('span', { text: LA.t('eva.box.' + art) }));
      kaesten[art] = liste;
      return h('div', { class: 'r4-kasten r4-kasten-' + art, 'data-art': art, onclick: e => { if (!e.target.closest('.r4-karte')) lege(art); } }, k, h('p', { class: 'r4-kasten-info', text: LA.t('eva.info.' + art) }), liste);
    }));
    wrap.append(vorrat, reihe);
    const karten = {};
    for (const k of d.karten) {
      karten[k.id] = h('button', { type: 'button', class: 'r4-karte', 'data-id': k.id, 'aria-pressed': 'false', onclick: () => waehle(k.id) },
        h('span', { class: 'r4-karte-quelle', text: LA.t('eva.q.' + k.quelle) }), h('span', { class: 'r4-karte-text', text: LA.t('eva.' + k.id) }));
    }
    const zeichne = () => {
      vorrat.replaceChildren(...d.karten.filter(k => !wo[k.id]).map(k => karten[k.id]));
      for (const art of EVA) kaesten[art].replaceChildren(...d.karten.filter(k => wo[k.id] === art).map(k => karten[k.id]));
      for (const k of d.karten) { const an = gewaehlt === k.id; karten[k.id].classList.toggle('is-gewaehlt', an); karten[k.id].setAttribute('aria-pressed', an ? 'true' : 'false'); }
      wrap.classList.toggle('is-hand', !!gewaehlt);
      vorrat.classList.toggle('is-leer', d.karten.every(k => wo[k.id]));
      if (api.zustand) api.zustand();
    };
    const waehle = id => { if (gesperrt) return; gewaehlt = gewaehlt === id ? null : id; zeichne(); };
    const lege = art => { if (gesperrt || !gewaehlt) return; wo[gewaehlt] = art; gewaehlt = null; for (const k of d.karten) karten[k.id].classList.remove('fb-again'); zeichne(); };
    const api = {
      wo, zeichne, karten,
      antwort: () => J(wo),
      voll: () => d.karten.every(k => wo[k.id]),
      zurueck: ids => { for (const id of ids) { delete wo[id]; karten[id].classList.add('fb-again'); } zeichne(); },
      hilfe: () => { for (const art of EVA) wrap.querySelector('.r4-kasten-' + art + ' .r4-kasten-info').classList.add('is-hilfe'); },
      loesung: () => { for (const k of d.karten) wo[k.id] = k.art; gewaehlt = null; zeichne(); },
      sperre: () => { gesperrt = true; for (const b of wrap.querySelectorAll('button')) b.disabled = true; }
    };
    zeichne();
    return api;
  }

  function input(el, task, submit) {
    const ui = task._ui, d = task.data;
    if (d.art === 'eva') {
      const fertig = LA.symLabel(h('button', { type: 'button', class: 'btn btn-primary r4-fertig', onclick: () => { if (ui.eva.voll()) submit(ui.eva.antwort()); } }), LA.t('k.fertig'), 'check');
      el.append(h('div', { class: 'r4-knoepfe' }, fertig));
      ui.eva.zustand = () => { fertig.disabled = !ui.eva.voll(); };
      ui.eva.zustand();
      return {
        mark: k => { if (k !== 'ok') { const r = pruefe(task, ui.eva.antwort()); if (r.falsch) ui.eva.zurueck(r.falsch); } },
        solution: () => { ui.eva.loesung(); ui.eva.sperre(); },
        lock: () => ui.eva.sperre()
      };
    }
    if (d.art !== 'baue') {
      let last = null;
      const btns = d.optionen.map(o => {
        const label = d.art === 'gleichzeitig' ? LA.t('k.feldwahl', { x: o.id }) : o.text;
        const b = h('button', { type: 'button', class: 'btn choice r4-wahl', 'data-value': o.id, 'aria-label': label });
        if (d.art !== 'welches') b.append(h('span', { class: 'r4-buchstabe', text: o.id }));
        if (d.art === 'welches') b.append(h('span', { class: 'r4-wahl-sym', html: LA.Blocks.SYM[o.id === 'start' ? 'start' : o.id.startsWith('tipp:') ? 'angetippt' : 'knopf'] }));
        if (d.art !== 'gleichzeitig') b.append(h('span', { class: 'r4-wahl-text', text: o.text }));
        b.addEventListener('click', () => { last = b; ui.schalte(false); submit(o.id); });
        return b;
      });
      el.append(h('div', { class: 'choices r4-optionen r4-optionen-' + d.art }, btns));
      const clear = () => btns.forEach(b => b.classList.remove('fb-ok', 'fb-again', 'is-solution'));
      const vorfuehren = () => {
        if (d.art === 'wasPassiert') zeige(ui, d.frage);
        else if (d.art === 'welches') zeige(ui, d.ziel);
        else bisTakt(ui, d);
      };
      return {
        mark: k => { clear(); if (last && k) last.classList.add('fb-' + k); if (k === 'ok') vorfuehren(); else if (d.art === 'welches') ui.schalte(true); },
        solution: () => { clear(); for (const b of btns) if (b.dataset.value === task.solution) b.classList.add('is-solution'); vorfuehren(); },
        lock: () => btns.forEach(b => { b.disabled = true; })
      };
    }
    // Bauen: ausprobieren mit der Eingabe, dann „Fertig“
    let gesperrt = false;
    const fertig = LA.symLabel(h('button', { type: 'button', class: 'btn btn-primary r4-fertig', onclick: () => {
      if (gesperrt || !ui.ed.f1.anzahl()) return;
      ui.zuruecksetzen();
      submit(J(ui.ed.f1.programm()));
    } }), LA.t('k.fertig'), 'check');
    el.append(h('div', { class: 'r4-knoepfe' }, fertig));
    ui.zustand = () => { fertig.disabled = gesperrt || !ui.ed.f1.anzahl(); };
    ui.zustand();
    return {
      mark: k => { ui.ansicht.figurZustand && ui.ansicht.figurZustand(k === 'ok' ? 'freut' : 'stutzt'); },
      retry: () => { ui.zustand(); },
      solution: () => { gesperrt = true; ui.zustand(); },
      lock: () => { gesperrt = true; ui.zustand(); ui.schalte(false); }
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
      label: task => (task.prompt || '').split(/[?!]/)[0].slice(0, 90),
      brief,
      resultText: sum => LA.t('res.' + sum.stars)
    };
  }

  LA.app = {
    STUFE, MASS, CODE, OPTIONEN, optionenZahl, KOPF_WAHL, GERAETE, PIXEL_EVA, EVA,        // für Tests
    eingaben, wirkung, beschreibe, zeitplan, pruefeBau, projekt, vorbereiten, programmAus, hoert, evVon, wennVon, befehleFuer, tutEtwas,
    modes: { wasPassiert: modus('wasPassiert'), welches: modus('welches'), eva: modus('eva'), gleichzeitig: modus('gleichzeitig'), baue: modus('baue') }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
