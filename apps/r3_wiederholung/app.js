/* r3_wiederholung – Wiederholung (Modul 3, CODING_LERNAPPS.md 5.8, Auftrag 8). Rasterwelt mit Malspur (core/components/grid)
   und Blockeditor (blocks, Layout „streifen“ mit Karten, Wiederholung als waagerechte Klammer).
   Übungsformen nach D2: Was malt Pixel? (1, Malspur) · Finde das Muster im langen Programm (2) · Mach es kürzer (3) ·
   Baue mit Wiederholung (4) · Wiederholung in der Wiederholung (4, Forscher).
   Stufen: 1 Pfeile, zwei Befehle werden wiederholt · 2 Pfeile mit Zahlen, bis drei Befehle, ein Befehl davor oder danach ·
   3 Sicht von Pixel (gehe, drehe) · 4 Sicht von Pixel, bis vier Befehle, Befehle davor und danach, Start in jeder Blickrichtung.
   Aufgaben entstehen aus der Lösung (5.7): erst das Programm mit Wiederholung (ein Muster), dann die Welt, in die das Bild passt.
   Geprüft wird das Ergebnis (D7): das gemalte Bild (Menge der Striche). Fehlercodes kommen aus dem Vergleich mit gezielt
   abgewandelten Programmen: Anzahl um eins, nur der letzte Befehl wiederholt, ein Befehl in statt vor/nach der Wiederholung. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const R = ['oben', 'rechts', 'unten', 'links'];                         // im Uhrzeigersinn
  const D = { oben: [0, 1], rechts: [1, 0], unten: [0, -1], links: [-1, 0] };
  /* koerper: erlaubte Längen des wiederholten Teils; anzahl: Wiederholungen; extra: Befehle davor und danach zusammen;
     flach: höchstens so viele Befehle im langen Programm („Finde das Muster“, „Mach es kürzer“). */
  const STUFE = {
    1: { abs: true, zahl: false, b: 6, h: 6, flach: 10,
      koerper: { F: [2], S: [2], Fuchs: [2, 3] }, anzahl: { F: [2, 3], S: [2, 4], Fuchs: [3, 5] }, extra: { F: [0, 0], S: [0, 0], Fuchs: [0, 1] },
      innen: [2, 3], aussen: [2, 3] },
    2: { abs: true, zahl: true, b: 7, h: 7, flach: 10,
      koerper: { F: [2], S: [2, 3], Fuchs: [2, 3] }, anzahl: { F: [2, 3], S: [2, 4], Fuchs: [3, 5] }, extra: { F: [0, 0], S: [0, 1], Fuchs: [0, 1] },
      innen: [2, 3], aussen: [2, 4] },
    3: { abs: false, zahl: true, b: 7, h: 7, flach: 10,
      koerper: { F: [2], S: [2, 4], Fuchs: [2, 4] }, anzahl: { F: [2, 4], S: [2, 4], Fuchs: [3, 4] }, extra: { F: [0, 0], S: [0, 1], Fuchs: [0, 1] },
      innen: [2, 3], aussen: [2, 4] },
    4: { abs: false, zahl: true, b: 7, h: 7, flach: 12, jedeRichtung: true,
      koerper: { F: [2], S: [2, 4], Fuchs: [4] }, anzahl: { F: [2, 4], S: [2, 5], Fuchs: [2, 4] }, extra: { F: [0, 1], S: [0, 2], Fuchs: [1, 2] },
      innen: [2, 3], aussen: [2, 4] }
  };
  const DOPPELT = { b: 7, h: 7 };                                          // „Wiederholung in der Wiederholung“: größeres Spielfeld
  const MAXN = 3;                                                          // größte Zahl in einem Befehl
  const CODE = { anzahl: 'SCHLEIFE_ANZAHL±1', letzter: 'SCHLEIFE_NUR_LETZTER', koerper: 'SCHLEIFE_KOERPER' };
  const BUCHSTABEN = ['A', 'B', 'C', 'D'];
  const SPIEL = { F: 2, S: 1, Fuchs: 1 };                                  // „Baue“: so viele Blöcke mehr als die Lösung

  /* ================================================================ Logik (ohne DOM, in Node testbar) */
  const plus = (p, r, n) => [p[0] + D[r][0] * (n || 1), p[1] + D[r][1] * (n || 1)];
  const dreh = (r, wohin) => R[(R.indexOf(r) + (wohin === 'rechts' ? 1 : 3)) % 4];
  const prog = bloecke => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bloecke }] });
  const bloeckeVon = p => (p && p.skripte && p.skripte[0] && Array.isArray(p.skripte[0].tue) ? p.skripte[0].tue : []);
  const kopie = x => JSON.parse(JSON.stringify(x));
  const J = x => JSON.stringify(x);
  const schleife = (n, tue) => ({ b: 'wiederhole', n, tue });
  const istSchleife = b => !!b && b.b === 'wiederhole' && Array.isArray(b.tue);
  function programmAus(antwort) {
    if (antwort == null) return null;
    let p = antwort;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
    if (!p || typeof p !== 'object' || !Array.isArray(p.skripte)) return null;
    return LA.Programm.laden(p).programm;
  }
  /** Ein Strich zwischen zwei Nachbarfeldern, ohne Richtung. */
  const strich = (a, b) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a[0], a[1], b[0], b[1]] : [b[0], b[1], a[0], a[1]]).join(',');
  /** Anzahl der Blöcke (die Wiederholung zählt mit, wie LA.Programm.zaehle). */
  const anzahl = bl => bl.reduce((s, b) => s + 1 + (istSchleife(b) ? anzahl(b.tue) : 0), 0);
  /** Programm ohne Wiederholung (das „lange Programm“). */
  const flach = bl => bl.flatMap(b => (istSchleife(b) ? Array.from({ length: b.n }, () => flach(b.tue)).flat() : [b]));

  const FEHLER = {};
  const ganz = (v, max) => (Number.isInteger(v) ? Math.max(0, Math.min(max, v)) : null);
  /** Schnelle Ausführung mit Malspur (gehe, gehenach, drehe, wiederhole), gleiche Regeln wie LA.Grid.simulate (Test):
      Wand oder Rand beendet den Lauf. Liefert die Striche mit dem Pfad des Blocks, der sie malt; null bei anderen Blöcken. */
  function male(welt, bl) {
    let x = welt.figur.x, y = welt.figur.y, r = welt.figur.r || 'oben', stopp = null, schritte = 0;
    const ws = new Set();
    for (const w of welt.waende || []) { ws.add(w.join(',')); ws.add([w[2], w[3], w[0], w[1]].join(',')); }
    const striche = [];
    const gehen = (n, pfad) => {
      for (let i = 0; i < n; i++) {
        const [nx, ny] = plus([x, y], r);
        if (nx < 1 || ny < 1 || nx > welt.b || ny > welt.h || ws.has([x, y, nx, ny].join(','))) { stopp = pfad; return false; }
        striche.push({ k: strich([x, y], [nx, ny]), pfad });
        x = nx; y = ny;
      }
      return true;
    };
    const lauf = (liste, pfad) => {
      for (let i = 0; i < liste.length; i++) {
        const b = liste[i], p = pfad.concat(i);
        if (!b || typeof b !== 'object') throw FEHLER;
        if (++schritte > 5000) throw FEHLER;
        if (b.b === 'wiederhole') {
          const n = ganz(b.n, 999);
          if (n == null || !Array.isArray(b.tue)) throw FEHLER;
          for (let k = 0; k < n; k++) if (!lauf(b.tue, p.concat('tue'))) return false;
        } else if (b.b === 'gehe') {
          const n = ganz(b.n, 99);
          if (n == null) throw FEHLER;
          if (!gehen(n, p)) return false;
        } else if (b.b === 'gehenach') {
          if (!D[b.r]) throw FEHLER;
          const n = b.n === undefined ? 1 : ganz(b.n, 99);
          if (n == null) throw FEHLER;
          r = b.r;
          if (!gehen(n, p)) return false;
        } else if (b.b === 'drehe') {
          if (b.r !== 'links' && b.r !== 'rechts') throw FEHLER;
          r = dreh(r, b.r);
        } else throw FEHLER;
      }
      return true;
    };
    try { lauf(bl, [0, 'tue']); } catch (e) { if (e === FEHLER) return null; throw e; }
    return { x, y, r, striche, stopp };
  }
  /** Bild eines Programms: { striche: Set, stopp }; andere Blöcke über die Rasterwelt. */
  function bild(welt, programm) {
    const bl = bloeckeVon(programm), m = male(welt, bl);
    if (m) return { striche: new Set(m.striche.map(s => s.k)), stopp: !!m.stopp };
    const s = LA.Grid.simulate(Object.assign({}, welt, { malen: true }), programm);
    return { striche: new Set(s.zustand.spur.map(q => strich([q[0], q[1]], [q[2], q[3]]))), stopp: !!(s.ende && s.ende.grund !== 'fertig') };
  }
  const gleich = (a, b) => a.size === b.size && [...a].every(k => b.has(k));
  /** Malt das Programm genau das Bild (ohne anzustoßen)? */
  const maltBild = (welt, bl, ziel) => { const m = male(welt, bl); return !!m && !m.stopp && gleich(new Set(m.striche.map(s => s.k)), ziel); };

  /* ---------- Muster erzeugen ---------- */
  const stufeVon = level => STUFE[level] || STUFE[1];
  /** Zwei Befehle nebeneinander, die sich zu einem zusammenfassen ließen (oder sich aufheben): im Muster nicht erlaubt. */
  const verschmilzt = (a, b) => a.b === b.b && (a.b !== 'gehenach' || a.r === b.r);
  function befehl(st, rng, art) {
    const max = st.maxn || MAXN;
    if (st.abs) { const r = rng.pick(R); return st.zahl ? { b: 'gehenach', r, n: rng.int(1, max) } : { b: 'gehenach', r }; }
    if ((art || rng.pick(['gehe', 'drehe'])) === 'gehe') return { b: 'gehe', n: rng.int(1, max) };
    return { b: 'drehe', r: rng.pick(['links', 'rechts']) };
  }
  /** Folge, in der keine zwei Nachbarn verschmelzen (ring: auch der letzte mit dem ersten, weil sie wiederholt wird). */
  function folge(st, rng, k, ring, vorher) {
    const out = [];
    for (let i = 0; i < k; i++) {
      for (let v = 0; v < 50; v++) {
        const links = i ? out[i - 1] : vorher;
        const art = st.abs ? null : links ? (links.b === 'gehe' ? 'drehe' : 'gehe') : null;
        const b = befehl(st, rng, art);
        if (links && verschmilzt(links, b)) continue;
        if (ring && i === k - 1 && k > 1 && verschmilzt(b, out[0])) continue;
        out.push(b); break;
      }
      if (out.length !== i + 1) return null;
    }
    return out;
  }
  const nachbarnOk = fl => fl.every((b, i) => !i || !verschmilzt(fl[i - 1], b));
  /** Bild auf freier Fläche malen: Striche ohne Wiederholung eines Strichs, Ausmaß. null, wenn ein Strich doppelt gemalt wird. */
  function frei(bl, r0) {
    const m = male({ b: 999, h: 999, figur: { x: 500, y: 500, r: r0 } }, bl);
    if (!m || m.stopp || !m.striche.length) return null;
    const ks = m.striche.map(s => s.k);
    if (new Set(ks).size !== ks.length) return null;
    let x0 = 500, x1 = 500, y0 = 500, y1 = 500;
    for (const k of ks) { const [a, b, c, d] = k.split(',').map(Number); x0 = Math.min(x0, a, c); x1 = Math.max(x1, a, c); y0 = Math.min(y0, b, d); y1 = Math.max(y1, b, d); }
    return { x0, x1, y0, y1 };
  }
  /** Start so wählen, dass das Bild ins Spielfeld passt. */
  function platziere(st, rng, bl, r0) {
    const a = frei(bl, r0);
    if (!a || a.x1 - a.x0 + 1 > st.b || a.y1 - a.y0 + 1 > st.h) return null;
    const sx = 500 - a.x0 + rng.int(1, st.b - (a.x1 - a.x0)), sy = 500 - a.y0 + rng.int(1, st.h - (a.y1 - a.y0));
    return { b: st.b, h: st.h, figur: { x: sx, y: sy, r: r0 }, waende: [], ziele: [], dinge: [], malen: true };
  }
  /** Ein Muster mit einer Wiederholung: { pre, body, n, post }. */
  function einfach(st, lp, rng, art) {
    const kL = st.koerper[lp] || st.koerper.S, nR = st.anzahl[lp] || st.anzahl.S, eR = st.extra[lp] || st.extra.S;
    for (let v = 0; v < 3000; v++) {
      const k = rng.pick(kL), n = rng.int(nR[0], nR[1]), e = rng.int(eR[0], eR[1]);
      if ((art === 'muster' || art === 'kuerzer') && e + k * n > st.flach + (art === 'muster' ? 2 : 0)) continue;   // „Finde das Muster“: nur lesen, darf umbrechen
      if (art === 'muster' && (n < 3 || e > 1)) continue;                           // „immer wieder“: mindestens drei Runden; kurze Auswahl
      const body = folge(st, rng, k, true);
      if (!body) continue;
      const vor = rng.int(0, e), pre = [], post = [];
      for (let i = 0; i < vor; i++) pre.unshift(befehl(st, rng));
      for (let i = vor; i < e; i++) post.push(befehl(st, rng));
      const S = { pre, body, n, post }, bl = baue(S), fl = flach(bl);
      if (!nachbarnOk(fl)) continue;
      if (post.length && post[post.length - 1].b === 'drehe') continue;           // eine Drehung am Ende malt nichts
      if (!st.abs && !body.some(b => b.b === 'drehe')) continue;
      const r0 = st.jedeRichtung ? rng.pick(R) : 'oben';
      const welt = platziere(st, rng, bl, r0);
      if (!welt) continue;
      return { S, bl, welt };
    }
    throw new Error('kein Muster für Stufe');
  }
  const baue = S => S.pre.concat([schleife(S.n, S.body)], S.post);
  /** Wiederholung in der Wiederholung: aussen × [ innen × [a, b], extra ] (extra davor oder danach). */
  function verschachtelt(st, lp, rng) {
    const stI = Object.assign({}, st, { maxn: st.abs ? 1 : 2 }), stE = Object.assign({}, st, { maxn: 2 });   // kleine Zahlen: das Bild passt aufs Feld
    for (let v = 0; v < 30000; v++) {
      const innenK = rng.int(st.innen[0], st.innen[1]), aussenN = rng.int(st.aussen[0], st.aussen[1]);
      const inner = folge(stI, rng, 2, true);
      if (!inner) continue;
      const extra = folge(stE, rng, st.abs ? 2 : rng.int(1, 2), false);      // Pfeile: ein Befehl allein führte immer zurück
      if (!extra) continue;
      const vorne = rng.chance(0.3);
      const koerper = vorne ? extra.concat([schleife(innenK, inner)]) : [schleife(innenK, inner)].concat(extra);
      const bl = [schleife(aussenN, koerper)], fl = flach(bl);
      if (!nachbarnOk(fl)) continue;
      if (!st.abs && !fl.some(b => b.b === 'drehe')) continue;
      const r0 = st.jedeRichtung ? rng.pick(R) : 'oben';
      const welt = platziere(Object.assign({}, st, DOPPELT), rng, bl, r0);
      if (!welt) continue;
      return { bl, welt, innenK, aussenN, inner, extra, vorne };
    }
    throw new Error('kein verschachteltes Muster');
  }

  /* ---------- Abgewandelte Programme (Ablenker und Fehlercodes) ---------- */
  /** Abwandlungen einer Lösung mit einer Wiederholung, je mit Fehlercode (in dieser Reihenfolge bevorzugt). */
  function abwandlungen(S) {
    const out = [], L = S.body, n = S.n;
    const add = (pre, loop, post, code) => out.push({ bl: pre.concat(loop ? [loop] : [], post), code });
    if (n > 2) add(S.pre, schleife(n - 1, L), S.post, CODE.anzahl);              // „1-mal“ wäre keine Wiederholung
    add(S.pre, schleife(n + 1, L), S.post, CODE.anzahl);
    add(S.pre.concat(L.slice(0, -1)), schleife(n, L.slice(-1)), S.post, CODE.letzter);
    add(S.pre.concat(L.slice(0, 1)), schleife(n, L.slice(1)), S.post, CODE.koerper);
    add(S.pre, schleife(n, L.slice(0, -1)), L.slice(-1).concat(S.post), CODE.koerper);
    if (S.post.length) add(S.pre, schleife(n, L.concat(S.post.slice(0, 1))), S.post.slice(1), CODE.koerper);
    if (S.pre.length) add(S.pre.slice(0, -1), schleife(n, S.pre.slice(-1).concat(L)), S.post, CODE.koerper);
    const seen = new Set(), res = [];
    for (const a of out) { const k = J(a.bl); if (!seen.has(k)) { seen.add(k); res.push(a); } }
    return res;
  }
  /** Drei Ablenker mit eigenem Bild: möglichst je Fehlercode einer, alle Bilder verschieden und ohne Anstoßen. */
  function ablenker(welt, S, rng) {
    const ziel = bild(welt, prog(baue(S))).striche, bilder = [ziel];
    const kand = abwandlungen(S).filter(a => {
      const m = male(welt, a.bl);
      if (!m || m.stopp) return false;
      a.striche = new Set(m.striche.map(s => s.k));
      return a.striche.size > 0 && !gleich(a.striche, ziel);
    });
    const out = [];
    const nimm = a => { if (out.includes(a) || bilder.some(b => gleich(b, a.striche))) return false; out.push(a); bilder.push(a.striche); return true; };
    for (const code of rng.shuffle([CODE.anzahl, CODE.letzter, CODE.koerper])) {
      for (const a of rng.shuffle(kand.filter(x => x.code === code))) if (nimm(a)) break;
    }
    for (const a of rng.shuffle(kand.slice())) { if (out.length >= 3) break; nimm(a); }
    return out.length >= 3 ? out.slice(0, 3) : null;
  }

  /** Wiederholungen im Programm: Liste (Pfad über die Indizes der Wiederholungen) und Stelle. */
  function schleifen(bl, lp, out) {
    lp = lp || []; out = out || [];
    bl.forEach((b, i) => { if (istSchleife(b)) { out.push({ lp, i }); schleifen(b.tue, lp.concat(i), out); } });
    return out;
  }
  function aendere(bl, lp, fn) {
    if (!lp.length) return fn(bl.slice());
    const [i, ...rest] = lp;
    return bl.map((b, j) => (j === i ? Object.assign({}, b, { tue: aendere(b.tue, rest, fn) }) : b));
  }
  /** Fehlercode eines Programms, das das Bild nicht malt: Welche einzelne Änderung an einer Wiederholung brächte das Bild?
      Reihenfolge: Anzahl um eins, nur der letzte Befehl wiederholt (davor stehende Befehle gehören hinein), ein Befehl
      hinein oder heraus. Kein Treffer: undefined. */
  function fehlercode(welt, bl, ziel) {
    const S = schleifen(bl), NEIN = {};
    const versuch = (lp, f) => {
      let c;
      try { c = aendere(bl, lp, l => { const r = f(l); if (!r) throw NEIN; return r; }); } catch (e) { if (e === NEIN) return false; throw e; }
      return maltBild(welt, c, ziel);
    };
    for (const { lp, i } of S) for (const d of [-1, 1]) {
      if (versuch(lp, l => { const s = l[i]; if (!Number.isInteger(s.n) || s.n + d < 1) return null; l[i] = Object.assign({}, s, { n: s.n + d }); return l; })) return CODE.anzahl;
    }
    for (const { lp, i } of S) for (let j = 1; j <= 4; j++) {
      if (versuch(lp, l => {
        const s = l[i];
        if (s.tue.length !== 1 || i - j < 0 || l.slice(i - j, i).some(istSchleife)) return null;
        return l.slice(0, i - j).concat([Object.assign({}, s, { tue: l.slice(i - j, i).concat(s.tue) })], l.slice(i + 1));
      })) return CODE.letzter;
    }
    const raus = [
      (l, i) => { const s = l[i]; return s.tue.length < 2 ? null : l.slice(0, i).concat([s.tue[0], Object.assign({}, s, { tue: s.tue.slice(1) })], l.slice(i + 1)); },
      (l, i) => { const s = l[i]; return s.tue.length < 2 ? null : l.slice(0, i).concat([Object.assign({}, s, { tue: s.tue.slice(0, -1) }), s.tue[s.tue.length - 1]], l.slice(i + 1)); },
      (l, i) => (i + 1 >= l.length ? null : l.slice(0, i).concat([Object.assign({}, l[i], { tue: l[i].tue.concat([l[i + 1]]) })], l.slice(i + 2))),
      (l, i) => (i < 1 ? null : l.slice(0, i - 1).concat([Object.assign({}, l[i], { tue: [l[i - 1]].concat(l[i].tue) })], l.slice(i + 1)))
    ];
    for (const { lp, i } of S) for (const f of raus) if (versuch(lp, l => f(l, i))) return CODE.koerper;
    return undefined;
  }

  /* ---------- Ablauf verfolgen (Hilfe 1): Ereignisse der Welt mit Takt und Pfad des Blocks ---------- */
  function verfolge(welt, programm) {
    const ev = [];
    let puffer = [];
    const w = LA.Grid.welt(Object.assign({}, welt, { malen: true }), { onEreignis: e => puffer.push(e) });
    const ip = LA.Interp.create(programm, w, {
      automatisch: false, maxSchritte: 2000, onFehler: null, onEnde: () => {},
      onSchritt: s => { const p = s.aktiv[0] ? s.aktiv[0].pfad : null; for (const e of puffer) ev.push({ takt: s.takt, pfad: p, e }); puffer = []; }
    });
    ip.start({ typ: 'start' });
    ip.bisZumEnde();
    return ev;
  }
  /** Hilfe 1: Wo weicht Pixel vom Bild ab? { pfad, takt, grund: "falsch" | "wand" | "fehlt" | "laenger" | "leer" | null }. */
  function abweichung(task, antwort) {
    const p = programmAus(antwort), bl = p ? bloeckeVon(p) : [], d = task.data;
    if (!bl.length) return { pfad: null, takt: 0, grund: 'leer' };
    const ziel = new Set(d.striche), ev = verfolge(d.welt, p);
    let letzt = null;
    for (const x of ev) {
      if (x.e.t === 'stoss') return { pfad: x.pfad, takt: x.takt, grund: 'wand' };
      if (x.e.t === 'schritt') {
        letzt = x;
        if (!ziel.has(strich(x.e.von, x.e.nach))) return { pfad: x.pfad, takt: x.takt, grund: 'falsch' };
      }
    }
    const b = bild(d.welt, p);
    if (gleich(b.striche, ziel)) return { pfad: null, takt: 0, grund: d.ziel && anzahl(bl) > d.ziel ? 'laenger' : null };
    return { pfad: letzt ? letzt.pfad : [0, 'tue', bl.length - 1], takt: letzt ? letzt.takt : 0, grund: 'fehlt' };
  }

  /* ---------- Aufgaben ---------- */
  const kurzText = b => (istSchleife(b) ? LA.t('k.mal', { n: b.n }) + ' (' + b.tue.map(kurzText).join(', ') + ')'
    : b.b === 'gehenach' ? LA.t('kurz.' + ({ oben: 'oben', unten: 'unten', links: 'l', rechts: 'r' }[b.r])) + (b.n !== undefined ? ' ' + b.n : '')
      : b.b === 'gehe' ? LA.t('kurz.vor') + ' ' + b.n : b.b === 'drehe' ? LA.t('kurz.' + b.r) : '?');
  const programmKurz = p => bloeckeVon(p).map(kurzText).join(', ') || '–';
  function brief(antwort, task) {
    if (typeof antwort === 'string' && BUCHSTABEN.includes(antwort)) {
      const o = task && task.data.optionen && task.data.optionen.find(x => x.id === antwort);
      return task && task.data.art === 'muster' && o ? antwort + ': ' + programmKurz(o.programm) : LA.t('k.bild', { x: antwort });
    }
    const p = programmAus(antwort);
    return p ? programmKurz(p) : '–';
  }

  function makeTask(art, level, lp, rng) {
    const st = stufeVon(level);
    for (let v = 0; v < 500; v++) {
      let data;
      if (art === 'doppelt') {
        const V = verschachtelt(st, lp, rng);
        data = { art, abs: st.abs, zahl: st.zahl, welt: V.welt, loesung: prog(V.bl) };
      } else {
        const E = einfach(st, lp, rng, art);
        data = { art, abs: st.abs, zahl: st.zahl, welt: E.welt, loesung: prog(E.bl), struktur: E.S };
        if (art === 'malt' || art === 'muster') {
          const ab = ablenker(E.welt, E.S, rng);
          if (!ab) continue;
          const opts = rng.shuffle([{ bl: E.bl, code: null }].concat(ab));
          data.optionen = opts.map((o, i) => ({ id: BUCHSTABEN[i], programm: prog(o.bl), code: o.code }));
        }
        if (art === 'muster' || art === 'kuerzer') data.programm = prog(flach(E.bl));
      }
      const t = vorbereiten({ level, data, lp });
      if (art === 'baue' || art === 'doppelt') {
        if (anzahl(flach(bloeckeVon(data.loesung))) <= t.max) continue;          // ohne Wiederholung passt das Bild nicht hinein
        if (art === 'doppelt' && einfachLaenge(bloeckeVon(data.loesung)) <= t.max) continue;
      }
      return t;
    }
    throw new Error('keine Aufgabe ' + art + ' Stufe ' + level);
  }
  /** Länge der naheliegenden Lösung mit nur einer Wiederholung (die innere ausgeschrieben). */
  const einfachLaenge = bl => anzahl(bl.map(b => (istSchleife(b) ? Object.assign({}, b, { tue: flach(b.tue) }) : b)));

  /** Abgeleitete Teile einer Aufgabe aus ihren Daten (auch für Tests mit selbst gebauten Welten). */
  function vorbereiten(t) {
    const d = t.data, art = d.art, lbl = bloeckeVon(d.loesung);
    t.answerType = 'pixel';
    t.wide = true;
    d.welt.malen = true;
    d.striche = [...bild(d.welt, d.loesung).striche].sort();
    const n0 = anzahl(lbl);
    t.prompt = t.say = LA.t('p.' + art, { n: n0 });
    t.meta = { ab: art === 'malt' || art === 'muster' ? 'I' : art === 'doppelt' ? 'III' : 'II', competence: art === 'malt' || art === 'muster' ? 'lesen' : 'bauen' };
    if (art === 'malt' || art === 'muster') {
      t.solution = d.optionen.find(o => o.code === null).id;
      t.choices = d.optionen.map(o => ({ value: o.id, label: LA.t('k.bild', { x: o.id }) }));
      const S = d.struktur;
      t.hints = art === 'malt'
        ? [{ stage: 1, text: LA.t(S && S.pre.length ? 'h1.malt.0' : 'h1.malt'), action: { show: 'einmal' } }, { stage: 2, text: LA.t('h2.malt'), action: { show: 'lauf' } }]
        : [{ stage: 1, text: LA.t('h1.muster'), action: { show: 'einheit' } }, { stage: 2, text: LA.t('h2.muster'), action: { show: 'lauf' } }];
    } else {
      t.solution = J(d.loesung);
      if (art === 'kuerzer') d.ziel = n0;
      else { d.welt.vorlage = d.striche.map(k => k.split(',').map(Number)); t.max = n0 + (art === 'doppelt' ? 1 : SPIEL[t.lp] || 1); }
      if (art === 'doppelt') t.max = Math.min(t.max, einfachLaenge(lbl) - 1);
      t.hints = [{ stage: 1, text: LA.t('h1.bau'), action: { show: 'abweichung' } }, { stage: 2, text: LA.t('h2.bau'), action: { show: 'loesung' } }];
    }
    t.key = t.key || art + '-' + t.level + '-' + d.welt.figur.x + '|' + d.welt.figur.y + d.welt.figur.r[0] + '-' + programmKurz(d.loesung);
    delete t.lp;
    return t;
  }

  /** Prüfung über das Ergebnis (D7): das gemalte Bild. */
  function pruefe(task, antwort) {
    const d = task.data, w = d.welt, ziel = new Set(d.striche);
    if (d.art === 'malt' || d.art === 'muster') {
      const o = d.optionen.find(x => x.id === antwort);
      if (!o) return { ok: false };
      return o.code === null ? { ok: true } : { ok: false, errorCode: o.code };
    }
    const p = programmAus(antwort);
    if (!p) return { ok: false };
    const bl = bloeckeVon(p);
    if (!bl.length) return { ok: false };
    const b = bild(w, p);
    if (!b.stopp && gleich(b.striche, ziel)) {
      if (d.art === 'kuerzer' && anzahl(bl) > d.ziel) return { ok: false, laenger: true };
      return { ok: true };
    }
    const m = male(w, bl);
    return m ? { ok: false, errorCode: fehlercode(w, bl, ziel) } : { ok: false };
  }

  /* ================================================================ Darstellung */
  const h = (...a) => LA.h(...a);
  const TEMPI = [600, 300, 120];
  let tempoStufe = 1;
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const e = g.document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  /** Kleines Bild für „Was malt Pixel?“: Raster, Startfeld (Kreis), Striche. */
  function bildSvg(welt, striche) {
    const U = 20, s = svgEl('svg', { viewBox: `-3 -3 ${welt.b * U + 6} ${welt.h * U + 6}`, class: 'r3-bild-svg', 'aria-hidden': 'true', focusable: 'false' });
    const cx = x => (x - 0.5) * U, cy = y => (welt.h - y + 0.5) * U;
    s.append(svgEl('rect', { x: 0, y: 0, width: welt.b * U, height: welt.h * U, class: 'r3-bild-grund' }));
    for (let i = 1; i < welt.b; i++) s.append(svgEl('line', { x1: i * U, x2: i * U, y1: 0, y2: welt.h * U, class: 'r3-bild-gitter' }));
    for (let i = 1; i < welt.h; i++) s.append(svgEl('line', { y1: i * U, y2: i * U, x1: 0, x2: welt.b * U, class: 'r3-bild-gitter' }));
    for (const k of striche) { const [a, b, c, d] = k.split(',').map(Number); s.append(svgEl('line', { x1: cx(a), y1: cy(b), x2: cx(c), y2: cy(d), class: 'r3-bild-strich' })); }
    s.append(svgEl('circle', { cx: cx(welt.figur.x), cy: cy(welt.figur.y), r: 5.5, class: 'r3-bild-start' }));
    return s;
  }
  /** Kurzes Programm als eine Zeile aus Befehlskarten: [⟳ 3 | → ↑] wie die Klammer im Blockeditor (für „Finde das Muster“). */
  function kompakt(bl) {
    const karte = b => {
      if (istSchleife(b)) {
        return h('span', { class: 'r3-schleife' },
          h('span', { class: 'r3-mal', html: LA.Blocks.symbol(b) + '<span>' + b.n + '</span>' }),
          h('span', { class: 'r3-innen' }, b.tue.map(karte)));
      }
      const wert = b.n !== undefined && b.b !== 'drehe' ? '<span>' + b.n + '</span>' : '';
      return h('span', { class: 'r3-karte', html: LA.Blocks.symbol(b) + wert });
    };
    return h('span', { class: 'r3-kompakt', 'aria-hidden': 'true' }, bl.map(karte));
  }
  const palette = st => (st.abs ? R.map(r => (st.zahl ? { b: 'gehenach', r, n: 1 } : { b: 'gehenach', r })) : [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }, { b: 'drehe', r: 'rechts' }]).concat(['wiederhole']);

  function render(stage, task, ctx) {
    const d = task.data, ui = task._ui = { ctx }, st = stufeVon(task.level);
    const bau = d.art === 'kuerzer' || d.art === 'baue' || d.art === 'doppelt';
    const feld = h('div', { class: 'r3-feld' }), rechts = h('div', { class: 'r3-seite' });
    const wrap = h('div', { class: 'r3 r3-' + d.art + (bau ? ' r3-bau' : ' r3-lesen') }, feld, rechts);
    stage.append(wrap);
    ui.startWelt = kopie(d.welt);
    ui.ansicht = LA.Grid.ansicht(feld, ui.startWelt, { tempo: TEMPI[tempoStufe], ton: false });
    if (!d.abs && ((ctx.settings && ctx.settings.sichtHilfe) || ctx.lp === 'F')) ui.ansicht.sicht(true);
    if (bau) {
      const start = d.art === 'kuerzer' ? d.programm : prog([]);
      ui.ed = LA.Blocks.editor(rechts, start, { layout: 'streifen', karten: true, zahlen: true, palette: palette(st), maxBloecke: d.art === 'kuerzer' ? null : task.max,
        onChange: () => { if (ui.zustand) ui.zustand(); } });
      if (d.art === 'kuerzer') { ui.zaehler = h('p', { class: 'r3-ziel', 'aria-live': 'polite' }); ui.ed.el.querySelector('.bl-leiste').append(ui.zaehler); }
    } else if (d.art === 'muster') {
      ui.ed = LA.Blocks.editor(rechts, d.programm, { layout: 'streifen', karten: true, readonly: true });
    } else {
      ui.ed = LA.Blocks.editor(rechts, d.loesung, { layout: 'streifen', karten: true, readonly: true });
    }
    ui.stopp = () => { if (ui.ip) { ui.ip.stopp(); ui.ip = null; } };
    // WebKit (iPad beim Drehen) rechnet Größen mit Container-Einheiten in verschachtelten Elementen nach einer Größenänderung
    // nicht neu: dann den Arbeitsbereich einmal aus- und wieder einhängen (wie a1_alltag, r2_fehlersuche).
    let gr = null;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      const neu = stage.clientWidth + 'x' + stage.clientHeight;
      if (gr && gr !== neu && wrap.parentNode) { const p = wrap.parentNode, n = wrap.nextSibling; p.removeChild(wrap); p.insertBefore(wrap, n); }
      gr = neu;
    }) : null;
    if (ro) ro.observe(stage);
    if (ctx.onLeave) ctx.onLeave(() => { ui.stopp(); if (ro) ro.disconnect(); });
  }

  /** Lauf zeigen: Pixel auf Anfang, Programm animiert, Blöcke leuchten im Takt (D4). bisTakt: nach diesem Takt anhalten (Hilfe 1). */
  function zeigeLauf(ui, programm, opts) {
    const o = Object.assign({}, opts);
    ui.stopp();
    ui.ansicht.set(ui.startWelt);
    ui.ansicht.tempo(TEMPI[tempoStufe]);
    return new Promise(res => {
      const ip = ui.ip = LA.Grid.lauf(ui.ansicht, programm, {
        automatisch: !o.schritt,
        onSchritt: s => {
          if (ui.ed && ui.ip === ip && !o.ohneAktiv) ui.ed.aktiv(s.aktiv.map(a => a.pfad));
          if (o.bisTakt && s.takt >= o.bisTakt) setTimeout(() => { if (ui.ip === ip) ip.stopp(); }, 0);
        },
        onEnde: async e => { await ui.ansicht.fertig(); if (ui.ip === ip) { ui.ip = null; if (ui.ed && !o.bisTakt) ui.ed.aktiv(null); } res(e); }
      });
      if (o.schritt) o.schritt(ip);
    });
  }

  function applyHint(hint, task) {
    const ui = task._ui, d = task.data, a = hint.action || {};
    if (!ui) return;
    if (a.show === 'einmal') {
      const S = d.struktur;
      zeigeLauf(ui, prog(S.pre.concat([schleife(1, S.body)])));
    }
    if (a.show === 'einheit') {
      const S = d.struktur, k = S.pre.length + S.body.length;
      const pfade = S.body.map((b, i) => [0, 'tue', S.pre.length + i]);
      zeigeLauf(ui, prog(bloeckeVon(d.programm).slice(0, k))).then(() => ui.ed.aktiv(pfade));
    }
    if (a.show === 'lauf') zeigeLauf(ui, d.art === 'muster' ? d.programm : d.loesung);
    if (a.show === 'abweichung') {
      const p = ui.ed.programm(), ab = abweichung(task, p);
      if (ab.grund === 'leer') {
        const b0 = flach(bloeckeVon(d.loesung))[0];
        hint.text = LA.t('h1.leer', { b: LA.Blocks.text(b0) });
        ui.ansicht.geist(prog([b0]));
      } else {
        hint.text = LA.t('h1.' + (ab.grund || 'bau'));
        ui.ed.markiere(ab.pfad);
        if (ab.grund === 'laenger') zeigeLauf(ui, p);
        else zeigeLauf(ui, p, ab.takt ? { bisTakt: ab.takt } : {});
      }
    }
    if (a.show === 'loesung') { ui.ed.markiere(null); ui.ed.set(d.loesung); zeigeLauf(ui, d.loesung); }
    if (!d.abs) ui.ansicht.sicht(true);
  }

  function input(el, task, submit) {
    const ui = task._ui, d = task.data;
    if (d.art === 'malt' || d.art === 'muster') {
      let last = null;
      const btns = d.optionen.map(o => {
        const label = d.art === 'malt' ? LA.t('k.bild', { x: o.id }) : o.id + ': ' + LA.Blocks.vorlesen(o.programm);
        const b = h('button', { type: 'button', class: 'btn choice r3-wahl', 'data-value': o.id, 'aria-label': label });
        b.append(h('span', { class: 'r3-buchstabe', text: o.id }));
        if (d.art === 'malt') b.append(bildSvg(d.welt, [...bild(d.welt, o.programm).striche]));
        else b.append(kompakt(bloeckeVon(o.programm)));
        b.addEventListener('click', () => { last = b; submit(o.id); });
        return b;
      });
      el.append(h('div', { class: 'choices r3-optionen r3-optionen-' + d.art }, btns));
      const clear = () => btns.forEach(b => b.classList.remove('fb-ok', 'fb-again', 'is-solution'));
      return {
        mark: k => { clear(); if (last && k) last.classList.add('fb-' + k); if (k === 'ok') zeigeLauf(ui, d.art === 'muster' ? d.programm : d.loesung); },
        solution: () => { clear(); for (const b of btns) if (b.dataset.value === task.solution) b.classList.add('is-solution'); },
        lock: () => btns.forEach(b => { b.disabled = true; })
      };
    }
    // Bauen: Start, Schritt, Tempo, Zurück auf Anfang (wie r1_wege)
    const knopf = (cls, icon, label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn r3-k ' + cls, onclick: fn }), label, icon);
    let gesperrt = false, stepIp = null;
    const fertig = p => { stepIp = null; ui.zustand(); submit(JSON.stringify(p)); };
    const start = knopf('btn-primary r3-start', 'play', LA.t('k.start'), async () => {
      if (gesperrt || ui.ip || !ui.ed.anzahl()) return;
      const p = ui.ed.programm();
      ui.ed.markiere(null); ui.ansicht.geist(null);
      ui.laeuft = true; ui.zustand();
      const e = await zeigeLauf(ui, p);
      ui.laeuft = false;
      if (e && e.grund !== 'stopp') fertig(p); else ui.zustand();
    });
    const schritt = knopf('r3-schritt', 'step', LA.t('k.schritt'), () => {
      if (gesperrt || !ui.ed.anzahl()) return;
      if (!stepIp || ui.ip !== stepIp) {
        const p = ui.ed.programm();
        ui.ed.markiere(null); ui.ansicht.geist(null);
        ui.laeuft = true; ui.zustand();
        zeigeLauf(ui, p, { schritt: ip => { stepIp = ip; ip.schritt(); } }).then(e => { ui.laeuft = false; if (e && e.grund !== 'stopp') fertig(p); else ui.zustand(); });
      } else stepIp.schritt();
    });
    const tempo = h('button', { type: 'button', class: 'btn r3-k r3-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; ui.ansicht.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
    const zeigeTempo = () => { tempo.textContent = LA.t('k.tempo') + ': ' + LA.t('k.tempo.' + tempoStufe); };
    zeigeTempo();
    const anfang = knopf('r3-anfang', 'rewind', LA.t('k.anfang'), () => { ui.stopp(); stepIp = null; ui.laeuft = false; ui.ansicht.set(ui.startWelt); ui.ed.aktiv(null); ui.zustand(); });
    el.append(h('div', { class: 'r3-knoepfe' }, start, schritt, tempo, anfang));
    ui.zustand = () => {
      const leer = !ui.ed.anzahl();
      start.disabled = gesperrt || leer || !!ui.laeuft;
      schritt.disabled = gesperrt || leer;
      ui.ed.el.classList.toggle('is-laeuft', !!ui.laeuft);
      if (ui.zaehler) {
        const n = LA.Programm.zaehle(ui.ed.programm());
        ui.zaehler.textContent = LA.t(n === 1 ? 'k.ziel.1' : 'k.ziel', { n, z: d.ziel });
        ui.zaehler.classList.toggle('is-ok', n <= d.ziel);
      }
    };
    ui.zustand();
    return {
      mark: k => { ui.ansicht.figurZustand(k === 'ok' ? 'freut' : 'stutzt'); },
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
      label: task => LA.t('p.' + art, { n: task.data.ziel }).split(/[.?!:]/)[0] + ': ' + programmKurz(task.data.loesung) + ' (Start ' + task.data.welt.figur.x + '|' + task.data.welt.figur.y + ')',
      brief,
      resultText: sum => LA.t('res.' + sum.stars)
    };
  }

  LA.app = {
    STUFE, CODE, male, bild, flach, anzahl, abwandlungen, fehlercode, abweichung, verfolge, vorbereiten, programmAus, bloeckeVon, einfachLaenge, strich,   // für Tests
    modes: { malt: modus('malt'), muster: modus('muster'), kuerzer: modus('kuerzer'), baue: modus('baue'), doppelt: modus('doppelt') }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
