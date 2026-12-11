/* r2_fehlersuche – Fehler suchen (Modul 2, CODING_LERNAPPS.md 5.8, Auftrag 7). Rasterwelt (core/components/grid) und Blockeditor (blocks).
   Übungsformen nach D2: Läuft das Programm zum Ziel? ja/nein mit Begründung (1) · Zeige den Befehl, der nicht stimmt (2) ·
   Repariere das Programm (3) · Zwei Fehler (3, Forscher).
   Stufen: 1 Pfeile, bis 5 Befehle, eine oder zwei Wände · 2 Pfeile mit Zahlen, bis 6 Befehle, Wände · 3 Sicht von Pixel (gehe, drehe), bis 6 Befehle ·
   4 Sicht von Pixel, bis 8 Befehle, Wände, Start in jeder Blickrichtung.
   Aufgaben entstehen aus der Lösung (5.7): erst das Lösungsprogramm, dann die Welt, dann werden Fehler gezielt eingebaut
   (fehlender, überzähliger, falscher Befehl, vertauschte Reihenfolge, falsche Zahl). Die Aufgabe gilt nur, wenn das fehlerhafte
   Programm das Ziel verfehlt (Auftrag 7). Geprüft wird das Ergebnis (D7); Fehlercodes kommen aus dem Vergleich mit gezielt
   abgewandelten Programmen: Welcher einzelne Eingriff brächte Pixel zum Stern? */
(function (g) {
  'use strict';
  const LA = g.LA;
  const R = ['oben', 'rechts', 'unten', 'links'];                         // im Uhrzeigersinn
  const D = { oben: [0, 1], rechts: [1, 0], unten: [0, -1], links: [-1, 0] };
  const STUFE = {
    1: { abs: true, zahl: false, b: 5, h: 5, laenge: { F: [2, 3], S: [3, 4], Fuchs: [4, 5] }, waende: [1, 2] },
    2: { abs: true, zahl: true, b: 6, h: 6, laenge: { F: [2, 4], S: [3, 5], Fuchs: [4, 6] }, waende: [2, 4] },
    3: { abs: false, zahl: true, b: 5, h: 5, laenge: { F: [3, 4], S: [3, 6], Fuchs: [4, 6] }, drehungen: 1 },
    4: { abs: false, zahl: true, b: 6, h: 6, laenge: { F: [4, 6], S: [5, 8], Fuchs: [6, 8] }, drehungen: 2, jedeRichtung: true, waende: [1, 3] }
  };
  const MAXN = 5;                                                          // größte Zahl in einem Block (Spielfeld bis 6 Felder)
  const ARTEN = { 1: ['fehlt', 'zuviel', 'falsch', 'reihenfolge'], 2: ['fehlt', 'zuviel', 'falsch', 'reihenfolge', 'zahl'] };
  ARTEN[3] = ARTEN[4] = ARTEN[2];
  const CODE = { fehlt: 'BEFEHL_FEHLT', zuviel: 'BEFEHL_ZUVIEL', falsch: 'BEFEHL_FALSCH', reihenfolge: 'REIHENFOLGE', zahl: 'ZAEHLEN±1' };
  const AUSGAENGE = ['ja', 'wand', 'vorbei', 'woanders'];
  const ANTEIL_RICHTIG = 0.35;                                             // „Läuft das Programm?“: so oft ist das Programm richtig

  /* ================================================================ Logik (ohne DOM, in Node testbar) */
  const key = p => p[0] + ',' + p[1];
  const plus = (p, r, n) => [p[0] + D[r][0] * (n || 1), p[1] + D[r][1] * (n || 1)];
  const dreh = (r, wohin) => R[(R.indexOf(r) + (wohin === 'rechts' ? 1 : 3)) % 4];
  const prog = bloecke => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bloecke }] });
  const bloeckeVon = p => (p && p.skripte && p.skripte[0] && Array.isArray(p.skripte[0].tue) ? p.skripte[0].tue : []);
  const kopie = x => JSON.parse(JSON.stringify(x));
  const J = x => JSON.stringify(x);
  function programmAus(antwort) {
    if (antwort == null) return null;
    let p = antwort;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
    if (!p || typeof p !== 'object' || !Array.isArray(p.skripte)) return null;
    return LA.Programm.laden(p).programm;
  }
  function wandSet(welt) {
    const s = new Set();
    for (const w of welt.waende || []) { s.add(w.join(',')); s.add([w[2], w[3], w[0], w[1]].join(',')); }
    return s;
  }
  /** Schnelle Ausführung eines flachen Programms (gehe, gehenach, drehe), gleiche Regeln wie LA.Grid.simulate (Test):
      Wand oder Rand beendet den Lauf (stopp). null, wenn andere Blöcke vorkommen. */
  function fahre(welt, bloecke, ws) {
    ws = ws || wandSet(welt);
    let x = welt.figur.x, y = welt.figur.y, r = welt.figur.r || 'oben', stopp = false;
    const weg = [[x, y]];
    const schritt = n => {
      for (let i = 0; i < n; i++) {
        const [nx, ny] = plus([x, y], r);
        if (nx < 1 || ny < 1 || nx > welt.b || ny > welt.h || ws.has([x, y, nx, ny].join(','))) { stopp = true; return false; }
        x = nx; y = ny; weg.push([x, y]);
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
        r = dreh(r, b.r);
      } else return null;
    }
    return { x, y, r, weg, stopp };
  }
  const amZiel = (welt, x, y) => welt.ziele.some(q => q[0] === x && q[1] === y);
  /** Kommt Pixel an? Am Stern und ohne Anstoßen (Anstoßen ist ein Fehler, auch wenn Pixel auf dem Stern steht). */
  const an = (welt, bl, ws) => { const f = fahre(welt, bl, ws); return !!f && !f.stopp && amZiel(welt, f.x, f.y); };

  /* ---------- Lösungen ---------- */
  function zufallsweg(rng, b, h, m, gerade) {
    for (let v = 0; v < 400; v++) {
      const start = [rng.int(1, b), rng.int(1, h)];
      const besucht = new Set([key(start)]), moves = [];
      let p = start, last = null;
      for (let i = 0; i < m; i++) {
        const opts = R.filter(r => { const q = plus(p, r); return q[0] >= 1 && q[1] >= 1 && q[0] <= b && q[1] <= h && !besucht.has(key(q)); });
        if (!opts.length) break;
        const r = last && opts.includes(last) && rng.chance(gerade) ? last : rng.pick(opts);
        moves.push(r); p = plus(p, r); besucht.add(key(p)); last = r;
      }
      if (moves.length === m) return { start, moves, ende: p };
    }
    return null;
  }
  /** Weg (Richtungen) in Befehle aus Sicht von Pixel. */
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
  /** Gleiche Schritte hintereinander zu einem Block mit Zahl zusammenfassen („→ 3“, „gehe 2 Schritte“). */
  function zusammenfassen(bl) {
    const out = [];
    for (const b of bl) {
      const v = out[out.length - 1];
      if (b.b === 'drehe') { out.push(Object.assign({}, b)); continue; }
      if (v && v.b === b.b && v.r === b.r) v.n += b.n || 1;
      else out.push(Object.assign({}, b, { n: b.n || 1 }));
    }
    return out;
  }
  const istDrehe = b => b.b === 'drehe';

  function loesung(level, lp, rng) {
    const st = STUFE[level], [lmin, lmax] = st.laenge[lp] || st.laenge.S;
    for (let v = 0; v < 1000; v++) {
      if (st.abs) {
        const w = zufallsweg(rng, st.b, st.h, rng.int(lmin, st.zahl ? 2 * lmax + 1 : lmax), st.zahl ? 0.6 : 0.4);
        if (!w) continue;
        let bl = w.moves.map(r => ({ b: 'gehenach', r }));
        if (st.zahl) bl = zusammenfassen(bl);
        if (bl.length < lmin || bl.length > lmax || bl.some(b => b.n > MAXN)) continue;
        return { start: w.start, r0: 'oben', bloecke: bl };
      }
      const r0 = st.jedeRichtung ? rng.pick(R) : 'oben';
      const w = zufallsweg(rng, st.b, st.h, rng.int(1, 2 * lmax), 0.6);
      if (!w) continue;
      const bl = zusammenfassen(relativ(w.moves, r0, rng));
      if (bl.length < lmin || bl.length > lmax || bl.some(b => b.n > MAXN)) continue;
      if (bl.filter(istDrehe).length < Math.min(st.drehungen, Math.floor(lmax / 3))) continue;
      return { start: w.start, r0, bloecke: bl };
    }
    throw new Error('keine Lösung für Stufe ' + level);
  }
  /** Wände neben dem Weg: nie zwischen zwei Feldern, über die der Weg führt. */
  function waendeNeben(rng, st, weg, anzahl) {
    const benutzt = new Set();
    for (let i = 1; i < weg.length; i++) { benutzt.add([...weg[i - 1], ...weg[i]].join(',')); benutzt.add([...weg[i], ...weg[i - 1]].join(',')); }
    const kand = [];
    for (const p of weg) for (const r of R) {
      const q = plus(p, r);
      if (q[0] < 1 || q[1] < 1 || q[0] > st.b || q[1] > st.h) continue;
      if (!benutzt.has([...p, ...q].join(','))) kand.push([...p, ...q]);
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

  /* ---------- Fehler einbauen und finden ---------- */
  const stufeVon = level => STUFE[level] || STUFE[1];
  /** Alle Blöcke der Stufe (für Ersetzen und Einfügen). */
  function vorrat(st) {
    if (st.abs) return st.zahl ? R.flatMap(r => [1, 2, 3, 4, 5].map(n => ({ b: 'gehenach', r, n }))) : R.map(r => ({ b: 'gehenach', r }));
    return [{ b: 'drehe', r: 'links' }, { b: 'drehe', r: 'rechts' }].concat([1, 2, 3, 4, 5].map(n => ({ b: 'gehe', n })));
  }
  const palette = st => (st.abs ? R.map(r => (st.zahl ? { b: 'gehenach', r, n: 1 } : { b: 'gehenach', r })) : [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }, { b: 'drehe', r: 'rechts' }]);
  const klein = b => !b.n || b.n <= 2;

  /** Einen Fehler der Art „art“ in bl einbauen → { bl, index, mit? } oder null. */
  function einbauen(bl, art, rng, st) {
    const V = vorrat(st);
    if (art === 'fehlt') {
      if (bl.length < 2) return null;
      const i = rng.int(0, bl.length - 1);
      return { bl: bl.slice(0, i).concat(bl.slice(i + 1)), index: i };
    }
    if (art === 'zuviel') {
      const i = rng.int(0, bl.length);
      return { bl: bl.slice(0, i).concat([rng.pick(V.filter(klein))], bl.slice(i)), index: i };
    }
    if (art === 'falsch') {
      const i = rng.int(0, bl.length - 1), a = bl[i];
      const kand = V.filter(v => (v.b !== a.b || v.r !== a.r) && (st.abs ? v.n === a.n : (v.b === 'drehe' || klein(v))));
      return { bl: bl.map((b, j) => (j === i ? rng.pick(kand) : b)), index: i };
    }
    if (art === 'zahl') {
      const mit = bl.map((b, i) => i).filter(i => Number.isInteger(bl[i].n));
      if (!st.zahl || !mit.length) return null;
      const i = rng.pick(mit), n = bl[i].n, opts = [n - 1, n + 1].filter(x => x >= 1 && x <= MAXN);
      return { bl: bl.map((b, j) => (j === i ? Object.assign({}, b, { n: rng.pick(opts) }) : b)), index: i };
    }
    if (art === 'reihenfolge') {
      const paare = [];
      for (let i = 0; i < bl.length; i++) for (let j = i + 1; j < bl.length; j++) if (J(bl[i]) !== J(bl[j])) paare.push([i, j]);
      if (!paare.length) return null;
      const nah = paare.filter(p => p[1] === p[0] + 1);
      const [i, j] = nah.length && rng.chance(0.6) ? rng.pick(nah) : rng.pick(paare);
      const c = bl.slice(); [c[i], c[j]] = [c[j], c[i]];
      return { bl: c, index: i, mit: j };
    }
    return null;
  }
  /** Fehlercode eines Programms, das nicht ankommt: Welcher einzelne Eingriff brächte Pixel zum Stern?
      Reihenfolge der Prüfung: Zahl um eins, einen Befehl löschen, zwei tauschen, einen ersetzen, zuletzt einen einfügen
      (Einfügen passt oft irgendwie und ist die gröbste Deutung). Kein Eingriff: undefined. */
  function fehlercode(welt, bl, st) {
    if (!bl.length || !fahre(welt, bl)) return undefined;
    const V = vorrat(st), ws = wandSet(welt), ok = c => an(welt, c, ws);
    for (let i = 0; i < bl.length; i++) {
      if (!Number.isInteger(bl[i].n)) continue;
      for (const d of [-1, 1]) { const n = bl[i].n + d; if (n >= 1 && ok(bl.map((b, j) => (j === i ? Object.assign({}, b, { n }) : b)))) return CODE.zahl; }
    }
    for (let i = 0; i < bl.length; i++) if (ok(bl.slice(0, i).concat(bl.slice(i + 1)))) return CODE.zuviel;
    for (let i = 0; i < bl.length; i++) for (let j = i + 1; j < bl.length; j++) { const c = bl.slice(); [c[i], c[j]] = [c[j], c[i]]; if (ok(c)) return CODE.reihenfolge; }
    for (let i = 0; i < bl.length; i++) for (const v of V) if (ok(bl.map((b, j) => (j === i ? v : b)))) return CODE.falsch;
    for (let i = 0; i <= bl.length; i++) for (const v of V) if (ok(bl.slice(0, i).concat([v], bl.slice(i)))) return CODE.fehlt;
    return undefined;
  }
  /** „Zeige den Befehl“: alle Befehle, an denen ein einzelner Eingriff (löschen, ersetzen, mit einem anderen tauschen) Pixel zum Stern bringt (D7). */
  function stellen(welt, bl, st) {
    const V = vorrat(st), ws = wandSet(welt), ok = c => an(welt, c, ws), out = [];
    for (let i = 0; i < bl.length; i++) {
      let geht = ok(bl.slice(0, i).concat(bl.slice(i + 1)));
      for (let k = 0; !geht && k < V.length; k++) geht = ok(bl.map((b, j) => (j === i ? V[k] : b)));
      for (let j = 0; !geht && j < bl.length; j++) if (j !== i) { const c = bl.slice(); [c[i], c[j]] = [c[j], c[i]]; geht = ok(c); }
      if (geht) out.push(i);
    }
    return out;
  }
  /** Ausgang eines Programms für „Läuft das Programm?“: alle zutreffenden Antworten (die erste ist die Musterantwort). */
  function ausgang(welt, bl) {
    const f = fahre(welt, bl);
    if (!f.stopp && amZiel(welt, f.x, f.y)) return ['ja'];
    const out = [];
    const vorher = f.weg.slice(0, -1).some(p => amZiel(welt, p[0], p[1])), amEnde = amZiel(welt, f.x, f.y);
    if (f.stopp) out.push('wand');
    if (vorher && !amEnde) out.push('vorbei');
    if (!vorher && !amEnde) out.push('woanders');
    return out;
  }

  /* ---------- Abstände zum Ziel (Hilfe 1) ---------- */
  function abstaende(welt, abs) {
    const ws = wandSet(welt), dist = new Map(), q = [];
    const offen = (x, y, nx, ny) => nx >= 1 && ny >= 1 && nx <= welt.b && ny <= welt.h && !ws.has([x, y, nx, ny].join(','));
    for (const z of welt.ziele) {
      if (abs) { dist.set(key(z), 0); q.push([z[0], z[1]]); }
      else for (const r of R) { dist.set(z[0] + ',' + z[1] + ',' + r, 0); q.push([z[0], z[1], r]); }
    }
    while (q.length) {
      const s = q.shift(), d = dist.get(s.join(',')), vor = [];
      if (abs) { for (const r of R) { const p = plus(s, r); if (offen(p[0], p[1], s[0], s[1])) vor.push([p[0], p[1]]); } }
      else {
        const r = s[2], p = plus(s, r, -1);
        if (offen(p[0], p[1], s[0], s[1])) vor.push([p[0], p[1], r]);
        vor.push([s[0], s[1], dreh(r, 'links')], [s[0], s[1], dreh(r, 'rechts')]);
      }
      for (const v of vor) { const k = v.join(','); if (!dist.has(k)) { dist.set(k, d + 1); q.push(v); } }
    }
    return { get: (x, y, r) => { const v = dist.get(abs ? x + ',' + y : x + ',' + y + ',' + r); return v === undefined ? Infinity : v; } };
  }
  const ABSTAND = new WeakMap();
  /** Hilfe 1: Wo weicht Pixel vom Ziel ab? { index, grund: "wand" | "umweg" | "kurz" | "leer" | null } (wie r1_wege). */
  function abweichung(task, antwort) {
    const p = programmAus(antwort), bl = p ? bloeckeVon(p) : [];
    const welt = task.data.welt;
    if (!bl.length) return { index: -1, grund: 'leer' };
    const ws = wandSet(welt);
    let A = ABSTAND.get(task.data);
    if (!A) { A = abstaende(welt, task.data.abs); ABSTAND.set(task.data, A); }
    const k = [A.get(welt.figur.x, welt.figur.y, welt.figur.r)];
    for (let i = 0; i < bl.length; i++) {
      const f = fahre(welt, bl.slice(0, i + 1), ws);
      if (!f) return { index: i, grund: null };
      if (f.stopp) return { index: i, grund: 'wand' };
      k.push(amZiel(welt, f.x, f.y) ? 0 : A.get(f.x, f.y, f.r));
    }
    for (let i = 0; i < bl.length; i++) {
      if (k[i + 1] < k[i]) continue;
      if (Math.min(...k.slice(i + 1)) >= k[i]) return { index: i, grund: 'umweg' };
    }
    if (k[bl.length] === 0) return { index: bl.length - 1, grund: null };
    return { index: bl.length - 1, grund: 'kurz' };
  }

  /* ---------- Aufgaben ---------- */
  const kurzText = b => (b.b === 'gehenach' ? LA.t('kurz.' + ({ oben: 'oben', unten: 'unten', links: 'l', rechts: 'r' }[b.r])) + (b.n !== undefined ? ' ' + b.n : '')
    : b.b === 'gehe' ? LA.t('kurz.vor') + ' ' + b.n : b.b === 'drehe' ? LA.t('kurz.' + b.r) : '?');
  const programmKurz = p => bloeckeVon(p).map(kurzText).join(', ') || '–';
  function brief(antwort) {
    if (AUSGAENGE.includes(antwort)) return LA.t('a.' + antwort);
    if (typeof antwort === 'string' && /^\d+$/.test(antwort)) return LA.t('k.befehl', { n: +antwort + 1 });
    const p = programmAus(antwort);
    return p ? programmKurz(p) : '–';
  }

  function makeTask(art, level, lp, rng) {
    const st = stufeVon(level);
    // Fehlerarten zuerst wählen und dabei bleiben: sonst kämen seltene Arten (vertauschte Pfeile ändern nur selten das Ziel) zu kurz.
    const richtig = art === 'laeuft' && rng.chance(ANTEIL_RICHTIG);
    const pool = ARTEN[level].filter(a => art !== 'zeigen' || a !== 'fehlt');
    const wahl = richtig ? [] : (art === 'zwei' ? [rng.pick(pool), rng.pick(pool)] : [rng.pick(pool)]);
    for (let v = 0; v < 2000; v++) {
      const L = loesung(level, lp, rng);
      const w = { b: st.b, h: st.h, figur: { x: L.start[0], y: L.start[1], r: L.r0 }, waende: [], ziele: [], dinge: [] };
      const f0 = fahre(w, L.bloecke);
      if (st.waende) w.waende = waendeNeben(rng, st, f0.weg, rng.int(st.waende[0], st.waende[1]));
      w.ziele = [[f0.x, f0.y]];
      let fb = L.bloecke, fehler = [];
      if (!richtig) {
        const anzahl = wahl.length;
        for (let k = 0; k < anzahl; k++) {
          const a = wahl[k], e = einbauen(fb, a, rng, st);
          if (!e) break;
          fb = e.bl;
          const f = { art: a, index: e.index, code: CODE[a] };
          if (e.mit !== undefined) f.mit = e.mit;
          fehler.push(f);
        }
        if (fehler.length !== anzahl || an(w, fb)) continue;                // Auftrag 7: nur gültig, wenn Pixel das Ziel verfehlt
        if (art === 'zeigen') {
          const s = stellen(w, fb, st);
          if (s.length >= fb.length || !s.includes(fehler[0].index)) continue;
        }
        if (art === 'zwei' && fehlercode(w, fb, st) !== undefined) continue; // beide Fehler müssen repariert werden
      }
      const data = { art, abs: st.abs, zahl: st.zahl, welt: w, loesung: prog(L.bloecke), programm: prog(fb), weg: f0.weg, fehler };
      const t = vorbereiten({ level, data });
      t.key = art + '-' + level + '-' + key(L.start) + L.r0[0] + '-' + programmKurz(data.programm) + '>' + key(w.ziele[0]) + '-' + w.waende.map(x => x.join('')).join('.');
      return t;
    }
    throw new Error('keine Aufgabe ' + art + ' Stufe ' + level);
  }
  /** Abgeleitete Teile einer Aufgabe aus ihren Daten (auch für Tests mit selbst gebauten Welten). */
  function vorbereiten(t) {
    const d = t.data, st = stufeVon(t.level), fb = bloeckeVon(d.programm), art = d.art;
    t.answerType = 'pixel';
    t.wide = true;
    t.prompt = t.say = LA.t('p.' + art);
    t.meta = { ab: art === 'laeuft' ? 'I' : art === 'zwei' ? 'III' : 'II', competence: art === 'laeuft' || art === 'zeigen' ? 'testen' : 'reparieren' };
    t.key = t.key || art + '-' + J(d.programm);
    if (art === 'laeuft') {
      d.wahr = ausgang(d.welt, fb);
      t.solution = d.wahr[0];
      t.choices = AUSGAENGE.map(a => ({ value: a, label: LA.t('a.' + a) }));
      const n = Math.max(1, Math.floor(fb.length / 2));
      t.hints = [{ stage: 1, text: LA.t(n === 1 ? 'h1.laeuft.1' : 'h1.laeuft', { n }), action: { show: 'teil', n } },
                 { stage: 2, text: LA.t('h2.laeuft.' + d.wahr[0]), action: { show: 'lauf' } }];
    } else if (art === 'zeigen') {
      d.stellen = stellen(d.welt, fb, st);
      t.solution = String(d.fehler[0].index);
      t.hints = [{ stage: 1, text: LA.t('h1.zeigen'), action: { show: 'weg' } },
                 { stage: 2, text: LA.t('f.' + d.fehler[0].art) + ' ' + LA.t('h2.zeigen'), action: { show: 'stelle' } }];
    } else {
      t.solution = J(d.loesung);
      t.max = Math.max(fb.length, bloeckeVon(d.loesung).length) + 2;
      t.hints = [{ stage: 1, text: LA.t('h1.bau'), action: { show: 'abweichung' } },
                 { stage: 2, text: LA.t('h2.bau'), action: { show: 'loesung' } }];
    }
    return t;
  }

  /** Prüfung über das Ergebnis (D7). */
  function pruefe(task, antwort) {
    const d = task.data, w = d.welt, fehler = d.fehler[0];
    if (d.art === 'laeuft') {
      if (!AUSGAENGE.includes(antwort)) return { ok: false };
      if (d.wahr.includes(antwort)) return { ok: true };
      return antwort === 'ja' && fehler ? { ok: false, errorCode: fehler.code } : { ok: false };
    }
    if (d.art === 'zeigen') {
      if (typeof antwort !== 'string' || !/^\d+$/.test(antwort)) return { ok: false };
      if (d.stellen.includes(+antwort)) return { ok: true };
      return +antwort < bloeckeVon(d.programm).length && fehler ? { ok: false, errorCode: fehler.code } : { ok: false };
    }
    const p = programmAus(antwort);
    if (!p) return { ok: false };
    const bl = bloeckeVon(p);
    if (!bl.length) return { ok: false };
    if (fahre(w, bl)) return an(w, bl) ? { ok: true } : { ok: false, errorCode: fehlercode(w, bl, stufeVon(task.level)) };
    const s = LA.Grid.simulate(w, p);                                         // andere Blöcke: über die Rasterwelt
    return { ok: !!s.amZiel && (!s.ende || s.ende.grund === 'fertig') };
  }

  /* ================================================================ Darstellung */
  const h = (...a) => LA.h(...a);
  const TEMPI = [600, 300, 120];
  let tempoStufe = 1;

  function render(stage, task, ctx) {
    const d = task.data, ui = task._ui = { ctx }, st = stufeVon(task.level);
    const bau = d.art === 'reparieren' || d.art === 'zwei';
    const feld = h('div', { class: 'r2-feld' }), rechts = h('div', { class: 'r2-seite' });
    const wrap = h('div', { class: 'r2 r2-' + d.art + (bau ? ' r2-bau' : '') }, feld, rechts);
    stage.append(wrap);
    ui.startWelt = kopie(d.welt);
    ui.ansicht = LA.Grid.ansicht(feld, ui.startWelt, { tempo: TEMPI[tempoStufe], ton: false });
    if (!d.abs && ((ctx.settings && ctx.settings.sichtHilfe) || ctx.lp === 'F')) ui.ansicht.sicht(true);
    if (bau) {
      ui.ed = LA.Blocks.editor(rechts, d.programm, { layout: 'streifen', karten: true, zahlen: st.zahl, palette: palette(st), maxBloecke: task.max,
        onChange: () => { if (ui.zustand) ui.zustand(); } });
    } else {
      ui.ed = LA.Blocks.editor(rechts, d.programm, { layout: 'streifen', karten: true, readonly: true,
        onTippe: d.art === 'zeigen' ? pf => { if (ui.tippe) ui.tippe(pf); } : null });
    }
    ui.stopp = () => { if (ui.ip) { ui.ip.stopp(); ui.ip = null; } };
    // WebKit (iPad beim Drehen) rechnet Größen mit Container-Einheiten in verschachtelten Elementen nach einer Größenänderung
    // nicht neu: dann den Arbeitsbereich einmal aus- und wieder einhängen (wie a1_alltag).
    let gr = null;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      const neu = stage.clientWidth + 'x' + stage.clientHeight;
      if (gr && gr !== neu && wrap.parentNode) { const p = wrap.parentNode, n = wrap.nextSibling; p.removeChild(wrap); p.insertBefore(wrap, n); }
      gr = neu;
    }) : null;
    if (ro) ro.observe(stage);
    if (ctx.onLeave) ctx.onLeave(() => { ui.stopp(); if (ro) ro.disconnect(); });
  }

  /** Lauf zeigen: Pixel auf Anfang, Programm animiert, Blöcke leuchten im Takt (D4) – außer das Programm steht nicht im Editor. */
  function zeigeLauf(ui, programm, opts) {
    const o = Object.assign({}, opts);
    ui.stopp();
    ui.ansicht.set(ui.startWelt);
    ui.ansicht.tempo(TEMPI[tempoStufe]);
    return new Promise(res => {
      const ip = ui.ip = LA.Grid.lauf(ui.ansicht, programm, {
        automatisch: !o.schritt,
        onSchritt: s => { if (ui.ed && ui.ip === ip && !o.ohneAktiv) ui.ed.aktiv(s.aktiv.map(a => a.pfad)); },
        onEnde: async e => { await ui.ansicht.fertig(); if (ui.ip === ip) { ui.ip = null; if (ui.ed) ui.ed.aktiv(null); } res(e); }
      });
      if (o.schritt) o.schritt(ip);
    });
  }

  function applyHint(hint, task) {
    const ui = task._ui, d = task.data, a = hint.action || {};
    if (!ui) return;
    if (a.show === 'teil') zeigeLauf(ui, prog(bloeckeVon(d.programm).slice(0, a.n)));
    if (a.show === 'lauf') zeigeLauf(ui, d.programm);
    if (a.show === 'weg') { zeigeLauf(ui, d.programm); ui.ansicht.zeigeWeg(d.weg); }    // nach dem Zurücksetzen der Welt
    if (a.show === 'stelle') {
      ui.ed.waehle(null);
      ui.ed.markiere([0, 'tue', d.fehler[0].index]);
      zeigeLauf(ui, d.loesung, { ohneAktiv: true });
      ui.ansicht.zeigeWeg(d.weg);
    }
    if (a.show === 'abweichung') {
      const p = ui.ed.programm(), ab = abweichung(task, p);
      if (ab.grund === 'leer') {
        const b0 = bloeckeVon(d.loesung)[0];
        hint.text = LA.t('h1.leer', { b: LA.Blocks.text(b0) });
        ui.ansicht.geist(prog([b0]));
      } else {
        hint.text = LA.t('h1.' + (ab.grund || 'bau'));
        ui.ed.markiere([0, 'tue', ab.index]);
        zeigeLauf(ui, prog(bloeckeVon(p).slice(0, ab.index + 1)));
      }
    }
    if (a.show === 'loesung') { ui.ed.markiere(null); ui.ed.set(d.loesung); zeigeLauf(ui, d.loesung); }
    if (!d.abs) ui.ansicht.sicht(true);
  }

  function input(el, task, submit) {
    const ui = task._ui, d = task.data;
    if (d.art === 'laeuft') {
      let last = null;
      const btns = task.choices.map(c => {
        const b = h('button', { type: 'button', class: 'btn choice r2-antwort r2-' + c.value, 'data-value': c.value, text: c.label });
        b.addEventListener('click', () => { last = b; submit(c.value); });
        return b;
      });
      el.append(h('div', { class: 'choices r2-antworten' }, btns));
      const clear = () => btns.forEach(b => b.classList.remove('fb-ok', 'fb-again', 'is-solution'));
      return {
        mark: k => { clear(); if (last && k) last.classList.add('fb-' + k); if (k === 'ok') zeigeLauf(ui, d.programm); },
        solution: () => { clear(); for (const b of btns) if (d.wahr.includes(b.dataset.value)) b.classList.add('is-solution'); },
        lock: () => btns.forEach(b => { b.disabled = true; })
      };
    }
    if (d.art === 'zeigen') {
      el.append(h('p', { class: 'r2-tipphinweis', text: LA.t('k.tippe') }));
      ui.tippe = pf => { ui.ed.waehle(pf); submit(String(pf[pf.length - 1])); };
      return {
        mark: k => { ui.ansicht.figurZustand(k === 'ok' ? 'freut' : 'stutzt'); if (k === 'ok') ui.tippe = null; },
        retry: () => { ui.ed.waehle(null); },
        solution: () => { ui.tippe = null; },
        lock: () => { ui.tippe = null; }
      };
    }
    // Reparieren: Start, Schritt, Tempo, Zurück auf Anfang (wie r1_wege)
    const knopf = (cls, icon, label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn r2-k ' + cls, onclick: fn }), label, icon);
    let gesperrt = false, stepIp = null;
    const fertig = p => { stepIp = null; ui.zustand(); submit(JSON.stringify(p)); };
    const start = knopf('btn-primary r2-start', 'play', LA.t('k.start'), async () => {
      if (gesperrt || ui.ip || !ui.ed.anzahl()) return;
      const p = ui.ed.programm();
      ui.ed.markiere(null); ui.ansicht.geist(null);
      ui.laeuft = true; ui.zustand();
      const e = await zeigeLauf(ui, p);
      ui.laeuft = false;
      if (e && e.grund !== 'stopp') fertig(p); else ui.zustand();
    });
    const schritt = knopf('r2-schritt', 'step', LA.t('k.schritt'), () => {
      if (gesperrt || !ui.ed.anzahl()) return;
      if (!stepIp || ui.ip !== stepIp) {
        const p = ui.ed.programm();
        ui.ed.markiere(null); ui.ansicht.geist(null);
        ui.laeuft = true; ui.zustand();
        zeigeLauf(ui, p, { schritt: ip => { stepIp = ip; ip.schritt(); } }).then(e => { ui.laeuft = false; if (e && e.grund !== 'stopp') fertig(p); else ui.zustand(); });
      } else stepIp.schritt();
    });
    const tempo = h('button', { type: 'button', class: 'btn r2-k r2-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; ui.ansicht.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
    const zeigeTempo = () => { tempo.textContent = LA.t('k.tempo') + ': ' + LA.t('k.tempo.' + tempoStufe); };
    zeigeTempo();
    const anfang = knopf('r2-anfang', 'rewind', LA.t('k.anfang'), () => { ui.stopp(); stepIp = null; ui.laeuft = false; ui.ansicht.set(ui.startWelt); ui.ed.aktiv(null); ui.zustand(); });
    el.append(h('div', { class: 'r2-knoepfe' }, start, schritt, tempo, anfang));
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
      label: task => LA.t('p.' + art).split(/[.?!]/)[0] + ': ' + programmKurz(task.data.programm) + ' (Start ' + task.data.welt.figur.x + '|' + task.data.welt.figur.y + ')',
      brief,
      resultText: sum => LA.t('res.' + sum.stars)
    };
  }

  LA.app = {
    STUFE, fahre, abweichung, fehlercode, stellen, ausgang, einbauen, vorbereiten, programmAus, bloeckeVon, zusammenfassen,   // für Tests
    modes: { laeuft: modus('laeuft'), zeigen: modus('zeigen'), reparieren: modus('reparieren'), zwei: modus('zwei') }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
