/* r1_wege – Wege programmieren (Modul 1, CODING_LERNAPPS.md 5.8). Rasterwelt (core/components/grid) und Blockeditor (blocks).
   Übungsformen nach D2: Wo kommt Pixel an? (1) · Welches Programm passt zum Weg? (2) · Programm legen (4) · Sammle alles ein (4) ·
   Kürzester Weg (4, Forscher) · Zu zweit: ansagen und legen (4, Partner).
   Stufen: 1 Pfeile in Draufsicht, bis 4 Befehle · 2 Pfeile, bis 8 Befehle, Wände · 3 Sicht von Pixel (vor, drehen), bis 6 Befehle ·
   4 Sicht von Pixel, bis 10 Befehle, Start in jeder Blickrichtung.
   Aufgaben entstehen aus der Lösung: erst das Lösungsprogramm (Weg), dann die Welt dazu (5.7). Geprüft wird das Ergebnis (D7);
   Fehlercodes kommen aus dem Vergleich mit gezielt abgewandelten Programmen (Fehlvorstellungen 4.3). */
(function (g) {
  'use strict';
  const LA = g.LA;
  const R = ['oben', 'rechts', 'unten', 'links'];                         // im Uhrzeigersinn
  const D = { oben: [0, 1], rechts: [1, 0], unten: [0, -1], links: [-1, 0] };
  const STUFE = {
    1: { abs: true, b: 5, h: 5, laenge: { F: [1, 3], S: [2, 4], Fuchs: [3, 4] }, max: 6 },
    2: { abs: true, b: 6, h: 6, laenge: { F: [4, 6], S: [5, 8], Fuchs: [6, 8] }, max: 12, waende: [2, 4] },
    3: { abs: false, b: 5, h: 5, laenge: { F: [2, 4], S: [3, 6], Fuchs: [4, 6] }, max: 10, drehungen: 1 },
    4: { abs: false, b: 6, h: 6, laenge: { F: [4, 7], S: [5, 10], Fuchs: [7, 10] }, max: 14, drehungen: 2, jedeRichtung: true }
  };
  const AUSWAHL = { F: 2, S: 3, Fuchs: 4 };                                // Karten in „Welches Programm passt?“
  const PFEILE = R.map(r => ({ b: 'gehenach', r }));
  const SICHT = [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }, { b: 'drehe', r: 'rechts' }];
  const CODES = ['PERSPEKTIVE', 'LINKS_RECHTS', 'DREHEN_ALS_GEHEN', 'ZAEHLEN±1', 'REIHENFOLGE'];

  /* ================================================================ Logik (ohne DOM, in Node testbar) */
  const key = p => p[0] + ',' + p[1];
  const plus = (p, r, n) => [p[0] + D[r][0] * (n || 1), p[1] + D[r][1] * (n || 1)];
  const dreh = (r, wohin) => R[(R.indexOf(r) + (wohin === 'rechts' ? 1 : 3)) % 4];
  const prog = bloecke => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bloecke }] });
  const bloeckeVon = p => (p && p.skripte && p.skripte[0] && Array.isArray(p.skripte[0].tue) ? p.skripte[0].tue : []);
  const kopie = x => JSON.parse(JSON.stringify(x));
  function programmAus(antwort) {
    if (antwort == null) return null;
    let p = antwort;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
    if (!p || typeof p !== 'object' || !Array.isArray(p.skripte)) return null;
    return LA.Programm.laden(p).programm;
  }

  /** Wände als Menge (beide Richtungen). */
  function wandSet(welt) {
    const s = new Set();
    for (const w of welt.waende || []) { s.add(w.join(',')); s.add([w[2], w[3], w[0], w[1]].join(',')); }
    return s;
  }
  /** Schnelle Ausführung eines flachen Programms (nur gehe, gehenach, drehe) in der Rasterwelt.
      sem: "normal" | "perspektive" (Drehung gespiegelt, wenn Pixel nach unten schaut, also zum Kind) |
           "drehgeh" (Drehen bringt Pixel gleich ein Feld weiter). null, wenn andere Blöcke vorkommen.
      Gleiche Regeln wie LA.Grid.simulate (Test in tasks.test.js): Wand oder Rand beendet den Lauf. */
  function fahre(welt, bloecke, sem, ws) {
    ws = ws || wandSet(welt);
    let x = welt.figur.x, y = welt.figur.y, r = welt.figur.r || 'oben', stopp = false;
    const weg = [[x, y]], besucht = new Set([key([x, y])]);
    const schritt = n => {
      for (let i = 0; i < n; i++) {
        const [nx, ny] = plus([x, y], r);
        if (nx < 1 || ny < 1 || nx > welt.b || ny > welt.h || ws.has([x, y, nx, ny].join(','))) { stopp = true; return false; }
        x = nx; y = ny; weg.push([x, y]); besucht.add(key([x, y]));
      }
      return true;
    };
    for (const b of bloecke) {
      if (!b || typeof b !== 'object') return null;
      if (b.b === 'gehe') { const n = Number.isInteger(b.n) ? Math.max(0, Math.min(99, b.n)) : null; if (n == null) return null; if (!schritt(n)) break; }
      else if (b.b === 'gehenach') {
        if (!D[b.r]) return null;
        const n = b.n === undefined ? 1 : Number.isInteger(b.n) ? Math.max(0, Math.min(99, b.n)) : null;
        if (n == null) return null;
        r = b.r; if (!schritt(n)) break;
      } else if (b.b === 'drehe') {
        if (b.r !== 'links' && b.r !== 'rechts') return null;
        const w = sem === 'perspektive' && r === 'unten' ? (b.r === 'links' ? 'rechts' : 'links') : b.r;
        r = dreh(r, w);
        if (sem === 'drehgeh' && !schritt(1)) break;
      } else return null;
    }
    return { x, y, r, weg, stopp, besucht };
  }
  const amZiel = (welt, f) => !!f && welt.ziele.some(q => q[0] === f.x && q[1] === f.y);
  const alleDinge = (welt, f) => !!f && welt.dinge.every(d => f.besucht.has(key([d.x, d.y])));
  const gleicherWeg = (a, b) => !!a && !!b && !a.stopp && !b.stopp && a.weg.length === b.weg.length && a.weg.every((p, i) => p[0] === b.weg[i][0] && p[1] === b.weg[i][1]);

  /* ---------- Wege und Lösungen ---------- */
  /** Zufälliger Weg ohne doppelte Felder: m Schritte, gern geradeaus (Stücke wie im Roboterspiel). */
  function zufallsweg(rng, b, h, m, ws) {
    for (let v = 0; v < 400; v++) {
      const start = [rng.int(1, b), rng.int(1, h)];
      const besucht = new Set([key(start)]), moves = [];
      let p = start, last = null;
      for (let i = 0; i < m; i++) {
        const opts = R.filter(r => { const q = plus(p, r); return q[0] >= 1 && q[1] >= 1 && q[0] <= b && q[1] <= h && !besucht.has(key(q)) && !(ws && ws.has([p[0], p[1], q[0], q[1]].join(','))); });
        if (!opts.length) break;
        const r = last && opts.includes(last) && rng.chance(0.5) ? last : rng.pick(opts);
        moves.push(r); p = plus(p, r); besucht.add(key(p)); last = r;
      }
      if (moves.length === m) return { start, moves, ende: p };
    }
    return null;
  }
  /** Weg (Richtungen) in Befehle aus Sicht von Pixel: drehen, bis die Richtung stimmt, dann „gehe 1 Schritt“. */
  function relativ(moves, r0, rng) {
    const out = [];
    let r = r0;
    for (const m of moves) {
      const d = (R.indexOf(m) - R.indexOf(r) + 4) % 4;
      if (d === 1) out.push({ b: 'drehe', r: 'rechts' });
      else if (d === 3) out.push({ b: 'drehe', r: 'links' });
      else if (d === 2) { const w = rng.pick(['links', 'rechts']); out.push({ b: 'drehe', r: w }, { b: 'drehe', r: w }); }
      out.push({ b: 'gehe', n: 1 });
      r = m;
    }
    return out;
  }
  const istDrehe = b => b.b === 'drehe';
  const istGehen = b => b.b === 'gehe' || b.b === 'gehenach';

  /** Lösungsprogramm der Stufe und den Weg dazu. */
  function loesung(level, lp, rng) {
    const st = STUFE[level], [lmin, lmax] = st.laenge[lp] || st.laenge.S;
    for (let v = 0; v < 500; v++) {
      const n = rng.int(lmin, lmax);
      if (st.abs) {
        const w = zufallsweg(rng, st.b, st.h, n);
        if (!w) continue;
        return { start: w.start, r0: 'oben', bloecke: w.moves.map(r => ({ b: 'gehenach', r })), moves: w.moves };
      }
      const r0 = st.jedeRichtung ? rng.pick(R) : 'oben';
      const m = rng.int(1, n);
      const w = zufallsweg(rng, st.b, st.h, m);
      if (!w) continue;
      const bl = relativ(w.moves, r0, rng);
      const dr = bl.filter(istDrehe).length;
      if (bl.length < lmin || bl.length > lmax || dr < Math.min(st.drehungen, Math.floor(lmax / 3))) continue;
      return { start: w.start, r0, bloecke: bl, moves: w.moves };
    }
    throw new Error('keine Lösung für Stufe ' + level);
  }

  /** Wände neben dem Weg (Stufe 2): nie zwischen zwei Feldern, über die der Weg führt. */
  function waendeNeben(rng, st, weg, anzahl) {
    const benutzt = new Set();
    for (let i = 1; i < weg.length; i++) { benutzt.add([...weg[i - 1], ...weg[i]].join(',')); benutzt.add([...weg[i], ...weg[i - 1]].join(',')); }
    const kand = [];
    for (const p of weg) for (const r of R) {
      const q = plus(p, r);
      if (q[0] < 1 || q[1] < 1 || q[0] > st.b || q[1] > st.h) continue;
      const k = [...p, ...q].join(',');
      if (!benutzt.has(k)) kand.push([...p, ...q]);
    }
    const out = [], seen = new Set();
    for (const w of rng.shuffle(kand)) {
      const n = [Math.min(w[0], w[2]), Math.min(w[1], w[3]), Math.max(w[0], w[2]), Math.max(w[1], w[3])];
      if (seen.has(n.join(','))) continue;
      seen.add(n.join(',')); out.push(n);
      if (out.length >= anzahl) break;
    }
    return out;
  }

  /** Wände an zufälligen Stellen im Feld (für „Kürzester Weg“). */
  function zufallsWaende(rng, st, anzahl) {
    const out = [], seen = new Set();
    for (let v = 0; v < 100 && out.length < anzahl; v++) {
      const x = rng.int(1, st.b), y = rng.int(1, st.h), r = rng.pick(['rechts', 'oben']), q = plus([x, y], r);
      if (q[0] > st.b || q[1] > st.h) continue;
      const k = [x, y, q[0], q[1]].join(',');
      if (seen.has(k)) continue;
      seen.add(k); out.push([x, y, q[0], q[1]]);
    }
    return out;
  }

  /** Kürzeste Programme (Breitensuche): Pfeile über Felder, Sicht von Pixel über Feld und Blickrichtung. Liefert Abstände zum Ziel. */
  function abstaende(welt, abs) {
    const ws = wandSet(welt), dist = new Map(), q = [];
    const offen = (x, y, nx, ny) => nx >= 1 && ny >= 1 && nx <= welt.b && ny <= welt.h && !ws.has([x, y, nx, ny].join(','));
    for (const z of welt.ziele) {
      if (abs) { dist.set(key(z), 0); q.push([z[0], z[1]]); }
      else for (const r of R) { const k = z[0] + ',' + z[1] + ',' + r; dist.set(k, 0); q.push([z[0], z[1], r]); }
    }
    while (q.length) {                                                       // rückwärts vom Ziel aus
      const s = q.shift(), d = dist.get(s.join(','));
      const vor = [];
      if (abs) { for (const r of R) { const p = plus(s, r); if (offen(p[0], p[1], s[0], s[1])) vor.push([p[0], p[1]]); } }
      else {
        const r = s[2];
        const p = plus(s, r, -1);                                            // gehe: kam von hinten, gleiche Blickrichtung
        if (offen(p[0], p[1], s[0], s[1])) vor.push([p[0], p[1], r]);
        vor.push([s[0], s[1], dreh(r, 'links')], [s[0], s[1], dreh(r, 'rechts')]);   // drehe: vorher eine Vierteldrehung anders
      }
      for (const v of vor) { const k = v.join(','); if (!dist.has(k)) { dist.set(k, d + 1); q.push(v); } }
    }
    return { abs, get: (x, y, r) => { const v = dist.get(abs ? x + ',' + y : x + ',' + y + ',' + r); return v === undefined ? Infinity : v; } };
  }
  /** Ein kürzestes Programm (für „Kürzester Weg“). */
  function kuerzestes(welt, abs) {
    const A = abstaende(welt, abs), ws = wandSet(welt), out = [];
    let x = welt.figur.x, y = welt.figur.y, r = welt.figur.r;
    if (!isFinite(A.get(x, y, r))) return null;                             // Ziel nicht erreichbar
    const offen = (nx, ny) => nx >= 1 && ny >= 1 && nx <= welt.b && ny <= welt.h && !ws.has([x, y, nx, ny].join(','));
    for (let guard = 0; guard < 200 && A.get(x, y, r) > 0; guard++) {
      const d = A.get(x, y, r);
      if (abs) {
        const m = R.find(m => { const p = plus([x, y], m); return offen(p[0], p[1]) && A.get(p[0], p[1]) === d - 1; });
        out.push({ b: 'gehenach', r: m }); [x, y] = plus([x, y], m); r = m;
      } else {
        const p = plus([x, y], r);
        if (offen(p[0], p[1]) && A.get(p[0], p[1], r) === d - 1) { out.push({ b: 'gehe', n: 1 }); [x, y] = p; continue; }
        const w = ['links', 'rechts'].find(w => A.get(x, y, dreh(r, w)) === d - 1);
        out.push({ b: 'drehe', r: w }); r = dreh(r, w);
      }
    }
    return out;
  }

  /* ---------- Abwandlungen (Fehlvorstellungen, 4.3) ---------- */
  const tauscheLR = bl => bl.map(b => (b.b === 'drehe' || b.b === 'gehenach') && (b.r === 'links' || b.r === 'rechts') ? Object.assign({}, b, { r: b.r === 'links' ? 'rechts' : 'links' }) : b);
  /** Ein Programm, das mit gespiegelter Sicht denselben Weg ergibt wie bl (Drehungen gespiegelt, solange Pixel nach unten schaut). */
  function perspektivisch(bl, r0) {
    let r = r0;
    return bl.map(b => {
      if (b.b === 'gehenach') { r = b.r; return b; }
      if (b.b !== 'drehe') return b;
      const neu = r === 'unten' ? Object.assign({}, b, { r: b.r === 'links' ? 'rechts' : 'links' }) : b;
      r = dreh(r, b.r);
      return neu;
    });
  }
  /** Ein Schritt mehr oder weniger: jede Abwandlung einzeln. */
  function zaehlVarianten(bl) {
    const out = [];
    bl.forEach((b, i) => {
      if (!istGehen(b)) return;
      const n = b.n === undefined ? 1 : b.n;
      if (n > 1) out.push(bl.slice(0, i).concat([Object.assign({}, b, { n: n - 1 })], bl.slice(i + 1)));
      else out.push(bl.slice(0, i).concat(bl.slice(i + 1)));
      if (b.b === 'gehe') out.push(bl.slice(0, i).concat([Object.assign({}, b, { n: n + 1 })], bl.slice(i + 1)));
      out.push(bl.slice(0, i + 1).concat([Object.assign({}, b, b.b === 'gehe' ? { n: 1 } : { n: undefined })], bl.slice(i + 1)).map(x => { const y = Object.assign({}, x); if (y.n === undefined) delete y.n; return y; }));
    });
    return out;
  }
  function vertauschungen(bl) {
    const out = [];
    for (let i = 0; i < bl.length; i++) for (let j = i + 1; j < bl.length; j++) {
      if (JSON.stringify(bl[i]) === JSON.stringify(bl[j])) continue;
      const c = bl.slice(); [c[i], c[j]] = [c[j], c[i]]; out.push(c);
    }
    return out;
  }
  /** Fehlercode einer falschen Antwort: Welche Fehlvorstellung erklärt sie? passt(fahrt) sagt, ob eine Abwandlung „richtig“ wäre. */
  function fehlercode(welt, bl, abs, passt) {
    const ws = wandSet(welt);
    const geht = (b, sem) => passt(fahre(welt, b, sem || 'normal', ws));
    if (!abs && bl.some(istDrehe) && geht(bl, 'perspektive')) return 'PERSPEKTIVE';
    if (bl.some(b => b.r === 'links' || b.r === 'rechts') && geht(tauscheLR(bl))) return 'LINKS_RECHTS';
    if (!abs && bl.some(istDrehe) && geht(bl, 'drehgeh')) return 'DREHEN_ALS_GEHEN';
    if (zaehlVarianten(bl).some(v => geht(v))) return 'ZAEHLEN±1';
    if (bl.length <= 12 && vertauschungen(bl).some(v => geht(v))) return 'REIHENFOLGE';
    return undefined;
  }

  const ABSTAND = new WeakMap();                                       // Abstände zum Ziel je Aufgabe (nicht in den Aufgabendaten)
  /** Hilfe 1: Wo weicht Pixel vom Ziel ab? { index, grund: "wand" | "umweg" | "kurz" | "fehlt" | "laenger" | "leer" | null }. */
  function abweichung(task, antwort) {
    const p = programmAus(antwort), bl = p ? bloeckeVon(p) : [];
    const welt = task.data.welt, abs = task.data.abs, art = task.data.art;
    if (!bl.length) return { index: -1, grund: 'leer' };
    const ws = wandSet(welt);
    if (art === 'sammeln') {
      for (let i = 0; i < bl.length; i++) { const f = fahre(welt, bl.slice(0, i + 1), 'normal', ws); if (!f) return { index: i, grund: null }; if (f.stopp) return { index: i, grund: 'wand' }; }
      return { index: bl.length - 1, grund: alleDinge(welt, fahre(welt, bl, 'normal', ws)) ? null : 'fehlt' };
    }
    let A = ABSTAND.get(task.data);
    if (!A) { A = abstaende(welt, abs); ABSTAND.set(task.data, A); }
    // Abstand zum Ziel nach jedem Befehl. Abweichung: ein Befehl, nach dem Pixel dem Ziel nie wieder näher kommt als vorher
    // (ein Umweg, der später doch zum Ziel führt, ist kein Fehler, D7). Bei „Kürzester Weg“ zählt jeder Umweg sofort.
    const k = [A.get(welt.figur.x, welt.figur.y, welt.figur.r)];
    for (let i = 0; i < bl.length; i++) {
      const f = fahre(welt, bl.slice(0, i + 1), 'normal', ws);
      if (!f) return { index: i, grund: null };
      if (f.stopp) return { index: i, grund: 'wand' };
      k.push(amZiel(welt, f) ? 0 : A.get(f.x, f.y, f.r));
    }
    for (let i = 0; i < bl.length; i++) {
      if (k[i + 1] < k[i]) continue;
      const spaeter = Math.min(...k.slice(i + 1));
      if (art === 'kurz' || spaeter >= k[i]) return { index: i, grund: 'umweg' };
    }
    if (k[bl.length] === 0) return { index: bl.length - 1, grund: art === 'kurz' && bl.length > task.data.opt ? 'laenger' : null };
    return { index: bl.length - 1, grund: 'kurz' };
  }

  /* ---------- Aufgaben ---------- */
  let partnerZug = 0;
  function welt(level, start, r0) { const st = STUFE[level]; return { b: st.b, h: st.h, figur: { x: start[0], y: start[1], r: r0 }, waende: [], ziele: [], dinge: [] }; }
  const kurzText = b => (b.b === 'gehenach' ? LA.t('kurz.' + ({ oben: 'oben', unten: 'unten', links: 'l', rechts: 'r' }[b.r])) + (b.n > 1 ? ' ' + b.n : '')
    : b.b === 'gehe' ? LA.t('kurz.vor') + (b.n !== 1 ? ' ' + b.n : '') : b.b === 'drehe' ? LA.t('kurz.' + b.r) : '?');
  const brief = antwort => {
    if (typeof antwort === 'string' && /^\d+,\d+$/.test(antwort)) return antwort.replace(',', '|');
    const p = programmAus(antwort);
    return p ? (bloeckeVon(p).map(kurzText).join(', ') || '–') : '–';
  };

  function makeTask(art, level, lp, rng) {
    const st = STUFE[level];
    let L, w;
    if (art === 'kurz') {
      for (let v = 0; v < 400; v++) {
        const r0 = st.abs ? 'oben' : st.jedeRichtung ? rng.pick(R) : 'oben';
        const s = [rng.int(1, st.b), rng.int(1, st.h)], z = [rng.int(1, st.b), rng.int(1, st.h)];
        if (Math.abs(s[0] - z[0]) + Math.abs(s[1] - z[1]) < 2) continue;
        w = welt(level, s, r0); w.ziele = [z];
        w.waende = zufallsWaende(rng, st, rng.int(3, 6));
        const bl = kuerzestes(w, st.abs);
        const [lmin, lmax] = st.laenge[lp] || st.laenge.S;
        if (!bl || !amZiel(w, fahre(w, bl)) || bl.length < Math.max(lmin, 2) || bl.length > lmax) continue;
        if (!st.abs && bl.filter(istDrehe).length < st.drehungen) continue;   // Sicht von Pixel: mit Drehungen
        const direkt = Math.abs(s[0] - z[0]) + Math.abs(s[1] - z[1]);
        if (st.abs && bl.length === direkt && rng.chance(0.7)) continue;      // meist mit Umweg um Wände
        L = { start: s, r0, bloecke: bl };
        break;
      }
      if (!L) throw new Error('keine Aufgabe „kurz“');
    } else {
      L = loesung(level, lp, rng);
      w = welt(level, L.start, L.r0);
    }
    const f0 = fahre(w, L.bloecke);
    if (st.waende && art !== 'kurz') w.waende = waendeNeben(rng, st, f0.weg, rng.int(st.waende[0], st.waende[1]));
    if (art === 'legen' || art === 'partner' || art === 'welches') w.ziele = [[f0.x, f0.y]];
    if (art === 'sammeln') {
      const zellen = f0.weg.slice(1), n = Math.min(zellen.length, level === 1 ? rng.int(1, 2) : rng.int(2, 3));
      const wahl = [zellen[zellen.length - 1]].concat(rng.shuffle(zellen.slice(0, -1)).slice(0, n - 1));
      w.dinge = wahl.map(p => ({ x: p[0], y: p[1], art: rng.pick(LA.Grid.DINGE) }));
    }
    const sol = prog(L.bloecke);
    const data = { art, abs: st.abs, welt: w, loesung: sol, weg: f0.weg, ende: [f0.x, f0.y], r0: L.r0, opt: L.bloecke.length };
    const t = {
      key: art + '-' + level + '-' + key(L.start) + '-' + L.bloecke.map(kurzText).join('.') + '-' + (w.waende || []).length,
      level, data, solution: art === 'ankommen' ? key(data.ende) : JSON.stringify(sol), answerType: 'pixel', wide: art !== 'welches',
      prompt: LA.t('p.' + art, { n: data.opt }), meta: { ab: art === 'kurz' ? 'III' : art === 'ankommen' ? 'I' : 'II', competence: art === 'ankommen' || art === 'welches' ? 'lesen' : 'bauen' }
    };
    t.say = t.prompt;
    if (art === 'partner') { data.zug = partnerZug++ % 2; }
    if (art === 'welches') t.choices = auswahl(t, lp, rng);
    t.hints = hinweise(t);
    return t;
  }

  /** Karten für „Welches Programm passt?“: Lösung und Abwandlungen mit anderem Weg (je mit Fehlercode, wenn einer passt). */
  function auswahl(t, lp, rng) {
    const { welt: w, loesung: sol, abs, r0 } = t.data, bl = bloeckeVon(sol), ws = wandSet(w), soll = fahre(w, bl, 'normal', ws);
    const kand = [];
    kand.push(tauscheLR(bl));
    if (!abs) {
      kand.push(perspektivisch(bl, r0));
      const ohne = bl.filter((b, i) => !(b.b === 'gehe' && i > 0 && istDrehe(bl[i - 1]) && (i < 2 || !istDrehe(bl[i - 2]))));
      kand.push(ohne);
      bl.forEach((b, i) => { if (istDrehe(b)) kand.push(bl.map((x, j) => (j === i ? Object.assign({}, x, { r: x.r === 'links' ? 'rechts' : 'links' }) : x))); });
    } else {
      kand.push(bl.map(b => (b.r === 'oben' || b.r === 'unten') ? Object.assign({}, b, { r: b.r === 'oben' ? 'unten' : 'oben' }) : b));
    }
    for (const v of rng.shuffle(zaehlVarianten(bl))) kand.push(v);
    for (const v of rng.shuffle(vertauschungen(bl)).slice(0, 6)) kand.push(v);
    const gesehen = new Set([JSON.stringify(bl)]), gut = [];
    for (const c of kand) {
      const s = JSON.stringify(c);
      if (!c.length || gesehen.has(s) || gleicherWeg(fahre(w, c, 'normal', ws), soll)) continue;
      gesehen.add(s); gut.push(c);
    }
    const n = AUSWAHL[lp] || AUSWAHL.S;
    const vorne = gut.slice(0, 3), rest = rng.shuffle(gut.slice(3));            // Fehlvorstellungen zuerst, dann gemischt
    let ablenker = rng.shuffle(vorne).concat(rest).slice(0, n - 1);
    while (ablenker.length < n - 1) {                                       // sehr kurze Wege: einen Befehl ersetzen
      const c = bl.slice(), i = rng.int(0, c.length - 1);
      c[i] = rng.pick(abs ? PFEILE : SICHT);
      const s = JSON.stringify(c);
      if (!gesehen.has(s) && !gleicherWeg(fahre(w, c, 'normal', ws), soll)) { gesehen.add(s); ablenker.push(c); }
    }
    return rng.shuffle([bl].concat(ablenker)).map(c => {
      const value = JSON.stringify(prog(c));
      const k = { value, label: c.map(b => LA.Blocks.text(b)).join(', ') };
      if (c !== bl) { const code = pruefe(t, value).errorCode; if (code) k.code = code; }
      return k;
    });
  }

  function hinweise(t) {
    const d = t.data, bl = bloeckeVon(d.loesung);
    if (d.art === 'ankommen') {
      const n = Math.max(1, Math.floor(bl.length / 2));
      return [{ stage: 1, text: LA.t(n === 1 ? 'h1.ankommen.1' : 'h1.ankommen', { n }), action: { show: 'teil', n } },
              { stage: 2, text: LA.t('h2.ankommen'), action: { show: 'loesung' } }];
    }
    if (d.art === 'welches') return [{ stage: 1, text: LA.t(d.abs ? 'h1.welches.abs' : 'h1.welches.rel'), action: { show: 'zaehlen' } },
                                     { stage: 2, text: LA.t('h2.welches'), action: { show: 'loesung' } }];
    return [{ stage: 1, text: LA.t('h1.bau'), action: { show: 'abweichung' } },
            { stage: 2, text: LA.t(d.art === 'sammeln' ? 'h2.sammeln' : 'h2.bau'), action: { show: 'loesung' } }];
  }

  /** Prüfung über das Ergebnis (D7). */
  function pruefe(task, antwort) {
    const d = task.data, w = d.welt;
    if (d.art === 'ankommen') {
      const m = /^(\d+),(\d+)$/.exec(String(antwort == null ? '' : antwort));
      if (!m) return { ok: false };
      const a = [+m[1], +m[2]];
      if (a[0] === d.ende[0] && a[1] === d.ende[1]) return { ok: true };
      const bl = bloeckeVon(d.loesung), ws = wandSet(w), trifft = f => !!f && f.x === a[0] && f.y === a[1];
      if (!d.abs && bl.some(istDrehe) && trifft(fahre(w, bl, 'perspektive', ws))) return { ok: false, errorCode: 'PERSPEKTIVE' };
      if (bl.some(b => b.r === 'links' || b.r === 'rechts') && trifft(fahre(w, tauscheLR(bl), 'normal', ws))) return { ok: false, errorCode: 'LINKS_RECHTS' };
      if (!d.abs && bl.some(istDrehe) && trifft(fahre(w, bl, 'drehgeh', ws))) return { ok: false, errorCode: 'DREHEN_ALS_GEHEN' };
      const f = fahre(w, bl, 'normal', ws);
      if (trifft({ x: d.ende[0] + D[f.r][0], y: d.ende[1] + D[f.r][1] }) || trifft({ x: d.ende[0] - D[f.r][0], y: d.ende[1] - D[f.r][1] })) return { ok: false, errorCode: 'ZAEHLEN±1' };
      return { ok: false };
    }
    const p = programmAus(antwort);
    if (!p) return { ok: false };
    const bl = bloeckeVon(p);
    if (!bl.length) return { ok: false };
    const ws = wandSet(w);
    let f = fahre(w, bl, 'normal', ws);
    if (d.art === 'welches') {
      const soll = fahre(w, bloeckeVon(d.loesung), 'normal', ws);
      if (gleicherWeg(f, soll)) return { ok: true };
      return { ok: false, errorCode: fehlercode(w, bl, d.abs, x => gleicherWeg(x, soll)) };
    }
    if (!f) {                                                                 // andere Blöcke: über die Rasterwelt
      const s = LA.Grid.simulate(w, p);
      f = { x: s.zustand.figur.x, y: s.zustand.figur.y, r: s.zustand.figur.r, besucht: new Set(s.weg.map(key)), stopp: !!(s.ende && s.ende.grund === 'welt') };
    }
    const geschafft = d.art === 'sammeln' ? x => alleDinge(w, x) : x => amZiel(w, x);
    if (geschafft(f)) {
      if (d.art === 'kurz' && LA.Programm.zaehle(p) > d.opt) return { ok: false, laenger: true };
      return { ok: true };
    }
    return { ok: false, errorCode: fehlercode(w, bl, d.abs, geschafft) };
  }

  /* ================================================================ Darstellung */
  const h = (...a) => LA.h(...a);
  const TEMPI = [600, 300, 120];
  let tempoStufe = 1;
  const palette = task => (task.data.abs ? PFEILE : SICHT);

  function render(stage, task, ctx) {
    const d = task.data, ui = task._ui = { ctx };
    const feld = h('div', { class: 'r1-feld' }), rechts = h('div', { class: 'r1-seite' });
    const wrap = h('div', { class: 'r1 r1-' + d.art + (d.art === 'ankommen' || d.art === 'welches' ? '' : ' r1-bau') }, feld, rechts);
    stage.append(wrap);
    const startWelt = kopie(d.welt);
    if (d.art === 'ankommen') startWelt.ziele = [];
    ui.startWelt = startWelt;
    ui.ansicht = LA.Grid.ansicht(feld, startWelt, { tempo: TEMPI[tempoStufe], ton: false });
    const sicht = !d.abs && ((ctx.settings && ctx.settings.sichtHilfe) || ctx.lp === 'F');
    if (sicht) ui.ansicht.sicht(true);
    if (d.art === 'welches' || d.art === 'partner') ui.ansicht.zeigeWeg(d.weg);
    if (d.art === 'partner') {
      const a = LA.t('partner.' + (d.zug ? 'b' : 'a')), b = LA.t('partner.' + (d.zug ? 'a' : 'b'));
      rechts.append(h('p', { class: 'r1-rolle', text: LA.t('partner.rolle', { a, b }) }));
    }
    if (d.art === 'ankommen') {
      ui.ed = LA.Blocks.editor(rechts, d.loesung, { layout: 'streifen', karten: true, readonly: true });
    } else if (d.art !== 'welches') {
      ui.ed = LA.Blocks.editor(rechts, null, { layout: 'streifen', karten: true, palette: palette(task), maxBloecke: d.art === 'kurz' ? d.opt + 2 : STUFE[task.level].max,
        onChange: () => { if (ui.zustand) ui.zustand(); } });
    }
    ui.stopp = () => { if (ui.ip) { ui.ip.stopp(); ui.ip = null; } };
    // WebKit (iPad beim Drehen) rechnet Größen mit Container-Einheiten in verschachtelten Elementen nach einer Größenänderung
    // nicht neu: dann den Arbeitsbereich einmal aus- und wieder einhängen (wie a1_alltag, nachgetragen in Auftrag 7).
    let gr = null;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      const neu = stage.clientWidth + 'x' + stage.clientHeight;
      if (gr && gr !== neu && wrap.parentNode) { const p = wrap.parentNode, n = wrap.nextSibling; p.removeChild(wrap); p.insertBefore(wrap, n); }
      gr = neu;
    }) : null;
    if (ro) ro.observe(stage);
    if (ctx.onLeave) ctx.onLeave(() => { ui.stopp(); if (ro) ro.disconnect(); });
  }

  /** Lauf zeigen: Pixel auf Anfang, Programm (oder sein Anfang) animiert, Blöcke leuchten im Takt (D4). */
  function zeigeLauf(ui, programm, opts) {
    const o = Object.assign({}, opts);
    ui.stopp();
    ui.ansicht.set(ui.startWelt);
    ui.ansicht.tempo(TEMPI[tempoStufe]);
    return new Promise(res => {
      const ip = ui.ip = LA.Grid.lauf(ui.ansicht, programm, {
        automatisch: !o.schritt,
        onSchritt: s => { if (ui.ed && ui.ip === ip) ui.ed.aktiv(s.aktiv.map(a => a.pfad)); },
        onEnde: async e => { await ui.ansicht.fertig(); if (ui.ip === ip) { ui.ip = null; if (ui.ed) ui.ed.aktiv(null); } res(e); }
      });
      if (o.schritt) o.schritt(ip);
    });
  }

  function applyHint(hint, task, ctx) {
    const ui = task._ui, d = task.data, a = hint.action || {};
    if (!ui) return;
    const bl = bloeckeVon(d.loesung);
    if (a.show === 'teil') zeigeLauf(ui, prog(bl.slice(0, a.n)));
    if (a.show === 'zaehlen') { ui.ansicht.zeigeWeg(d.weg, { nummern: true }); if (!d.abs) ui.ansicht.sicht(true); }
    if (a.show === 'abweichung') {
      const p = ui.ed ? ui.ed.programm() : null, ab = abweichung(task, p);
      if (ab.grund === 'leer') {
        hint.text = LA.t(d.abs ? 'h1.leer.abs' : 'h1.leer.rel', { b: LA.Blocks.text(bl[0]) });
        ui.ansicht.geist(prog(bl.slice(0, 1)));
      } else {
        hint.text = LA.t('h1.' + (ab.grund || 'bau'));
        const teil = prog(bloeckeVon(p).slice(0, ab.index + 1));
        ui.ed.markiere([0, 'tue', ab.index]);
        ui.abw = ab;
        zeigeLauf(ui, teil);
      }
      if (!d.abs) ui.ansicht.sicht(true);
    }
    if (a.show === 'loesung') {
      if (ui.ed && d.art !== 'ankommen') { ui.ed.markiere(null); ui.ed.set(d.loesung); }
      zeigeLauf(ui, d.loesung).then(() => { if (d.art === 'ankommen') ui.ansicht.markiereFeld(d.ende[0], d.ende[1], 'hilfe'); });
    }
  }

  function input(el, task, submit) {
    const ui = task._ui, d = task.data;
    if (d.art === 'ankommen') {
      el.append(h('p', { class: 'r1-feldhinweis', text: LA.t('k.feld') }));
      ui.ansicht.waehle((x, y) => { ui.ansicht.markiereFeld(); ui.ansicht.markiereFeld(x, y, 'wahl'); submit(x + ',' + y); });
      return {
        mark: k => { if (k === 'ok') { ui.ansicht.waehle(null); zeigeLauf(ui, d.loesung); } },
        solution: () => ui.ansicht.waehle(null),
        lock: () => ui.ansicht.waehle(null)
      };
    }
    if (d.art === 'welches') {
      let last = null;
      const btns = task.choices.map(c => {
        const p = JSON.parse(c.value), b = h('button', { type: 'button', class: 'btn choice r1-karte', 'data-value': c.value, 'aria-label': c.label });
        b.append(h('span', { class: 'r1-zeile' }, bloeckeVon(p).map(x => h('span', { class: 'r1-sym r1-' + x.b, html: LA.Blocks.symbol(x) }))));
        b.addEventListener('click', () => { last = b; submit(c.value); });
        return b;
      });
      el.append(h('div', { class: 'choices r1-karten' }, btns));
      const clear = () => btns.forEach(b => b.classList.remove('fb-ok', 'fb-again', 'is-solution'));
      return {
        mark: k => { clear(); if (last && k) last.classList.add('fb-' + k); if (k === 'ok') zeigeLauf(ui, d.loesung); },
        solution: tk => { clear(); for (const b of btns) if (b.dataset.value === tk.solution) b.classList.add('is-solution'); },
        lock: () => btns.forEach(b => { b.disabled = true; })
      };
    }
    // Bauen: Start, Schritt, Tempo, Zurück auf Anfang
    const knopf = (cls, icon, label, fn) => { const b = LA.symLabel(h('button', { type: 'button', class: 'btn r1-k ' + cls, onclick: fn }), label, icon); return b; };
    let gesperrt = false, stepIp = null;
    const fertig = p => { stepIp = null; ui.zustand(); submit(JSON.stringify(p)); };
    const start = knopf('btn-primary r1-start', 'play', LA.t('k.start'), async () => {
      if (gesperrt || ui.ip || !ui.ed.anzahl()) return;
      const p = ui.ed.programm();
      ui.ed.markiere(null); ui.ansicht.geist(null);
      ui.laeuft = true; ui.zustand();
      const e = await zeigeLauf(ui, p);
      ui.laeuft = false;
      if (e && e.grund !== 'stopp') fertig(p); else ui.zustand();      // abgebrochen (Zurück auf Anfang, Aufgabe verlassen): keine Antwort
    });
    const schritt = knopf('r1-schritt', 'step', LA.t('k.schritt'), () => {
      if (gesperrt || !ui.ed.anzahl()) return;
      if (!stepIp || ui.ip !== stepIp) {
        const p = ui.ed.programm();
        ui.ed.markiere(null); ui.ansicht.geist(null);
        ui.laeuft = true; ui.zustand();
        zeigeLauf(ui, p, { schritt: ip => { stepIp = ip; ip.schritt(); } }).then(e => { ui.laeuft = false; if (e && e.grund !== 'stopp') fertig(p); else ui.zustand(); });
      } else stepIp.schritt();
    });
    const tempo = h('button', { type: 'button', class: 'btn r1-k r1-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; ui.ansicht.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
    const zeigeTempo = () => { tempo.textContent = LA.t('k.tempo') + ': ' + LA.t('k.tempo.' + tempoStufe); };
    zeigeTempo();
    const anfang = knopf('r1-anfang', 'rewind', LA.t('k.anfang'), () => { ui.stopp(); stepIp = null; ui.laeuft = false; ui.ansicht.set(ui.startWelt); if (ui.ed) ui.ed.aktiv(null); ui.zustand(); });
    el.append(h('div', { class: 'r1-knoepfe' }, start, schritt, tempo, anfang));
    ui.zustand = () => {
      const leer = !ui.ed.anzahl();
      start.disabled = gesperrt || leer || !!ui.laeuft;
      schritt.disabled = gesperrt || leer;
      ui.ed.el.classList.toggle('is-laeuft', !!ui.laeuft);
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
      label: task => LA.t('p.' + art, { n: task.data.opt }).split(/[.?!]/)[0] + ': ' + brief(task.data.loesung) + ' (Start ' + task.data.welt.figur.x + '|' + task.data.welt.figur.y + ')',
      brief,
      resultText: sum => LA.t('res.' + sum.stars)
    };
  }

  LA.app = {
    STUFE, fahre, abstaende, kuerzestes, abweichung, fehlercode, programmAus, bloeckeVon, zufallsweg, relativ, perspektivisch, tauscheLR,   // für Tests
    modes: { ankommen: modus('ankommen'), welches: modus('welches'), legen: modus('legen'), sammeln: modus('sammeln'), kurz: modus('kurz'), partner: modus('partner') }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
