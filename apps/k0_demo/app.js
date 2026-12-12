/* k0_demo – Demo-App für den Kern. Modus „Tippe den Befehl an“ (ohne Rasterwelt) und freier Modus „Mein Weg“ (K1 bis K4):
   Ein kleines Spielfeld zeigt Pixel und einen Stern. Das Kind tippt den Befehl (Stufe 1) oder das Programm (Stufen 2 und 3) an,
   mit dem Pixel zum Stern kommt. Befehle in Draufsicht (nach oben, unten, links, rechts; D8). Geprüft wird das Ergebnis (D7).
   Das Spielfeld ist nur ein Bild; die Rasterwelt mit Wänden und Animation kommt mit Auftrag 3 (core/components/grid). */
(function (g) {
  'use strict';
  const LA = g.LA;
  const SIZE = 5;                                                   // Spielfeld 5 × 5, Spalten und Reihen ab 1 von links unten
  const STEP = { o: [0, 1], u: [0, -1], l: [-1, 0], r: [1, 0] };
  const DIRS = ['o', 'u', 'l', 'r'];
  const CHOICES = { F: [2, 2, 2], S: [4, 3, 3], Fuchs: [4, 4, 4] };  // Zahl der Karten je Lernweg und Stufe

  /* ---------- Logik (ohne DOM, in Node testbar) ---------- */
  const parse = v => (v == null || v === '' ? [] : String(v).split(','));
  const join = p => p.join(',');
  const inside = ([x, y]) => x >= 1 && x <= SIZE && y >= 1 && y <= SIZE;
  function walk(start, prog) {
    let [x, y] = start;
    for (const c of prog) { x += STEP[c][0]; y += STEP[c][1]; }
    return [x, y];
  }
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const swap = (p, a, b) => p.map(c => (c === a ? b : c === b ? a : c));
  const words = p => p.map(c => LA.t('dir.' + c)).join(', ');

  /** Prüfung über das Ergebnis: jedes Programm, das Pixel zum Stern bringt, ist richtig. Fehlercodes nach CODING_LERNAPPS.md 4.3. */
  function check(task, answer) {
    const prog = parse(answer);
    if (!prog.every(c => c in STEP)) return { ok: false };
    const { start, ziel } = task.data;
    if (same(walk(start, prog), ziel)) return { ok: true };
    if (!prog.length) return { ok: false };
    if (prog.some(c => c === 'l' || c === 'r') && same(walk(start, swap(prog, 'l', 'r')), ziel)) return { ok: false, errorCode: 'LINKS_RECHTS' };
    const oneLess = prog.some((_, i) => same(walk(start, prog.filter((__, j) => j !== i)), ziel));
    const oneMore = DIRS.some(d => same(walk(start, prog.concat(d)), ziel));
    if (oneLess || oneMore) return { ok: false, errorCode: 'ZAEHLEN±1' };
    return { ok: false };
  }

  /** Weg der Stufe: so viele Befehle wie die Stufe, Richtungsgruppen in zufälliger Reihenfolge (z. B. o,o,r oder r,o,o). */
  function makeSolution(level, rng) {
    const opts = [];
    for (let dx = -level; dx <= level; dx++) {
      const rest = level - Math.abs(dx);
      for (const dy of rest ? [rest, -rest] : [0]) if (Math.abs(dx) < SIZE && Math.abs(dy) < SIZE) opts.push([dx, dy]);
    }
    const [dx, dy] = rng.pick(opts);
    const h = Array(Math.abs(dx)).fill(dx > 0 ? 'r' : 'l'), v = Array(Math.abs(dy)).fill(dy > 0 ? 'o' : 'u');
    return rng.chance(0.5) ? v.concat(h) : h.concat(v);
  }

  /** Ablenker: gespiegelt (links/rechts, oben/unten, beides), ein Befehl weniger oder mehr. Keiner führt zum Stern. */
  function distractors(level, prog, start, ziel) {
    const cands = level === 1 ? DIRS.map(d => [d]) : [
      swap(prog, 'l', 'r'), swap(prog, 'o', 'u'), swap(swap(prog, 'l', 'r'), 'o', 'u'),
      prog.slice(0, -1), prog.concat(prog[prog.length - 1]), prog.slice(1)
    ];
    const seen = new Set([join(prog)]), out = [];
    for (const c of cands) {
      const v = join(c);
      if (!c.length || seen.has(v) || same(walk(start, c), ziel)) continue;
      seen.add(v); out.push(c);
    }
    return out;
  }

  function makeTask(level, lp, rng) {
    const prog = makeSolution(level, rng);
    const [dx, dy] = walk([0, 0], prog);
    const xs = [], ys = [];
    for (let x = 1; x <= SIZE; x++) if (inside([x, 1]) && inside([x + dx, 1])) xs.push(x);
    for (let y = 1; y <= SIZE; y++) if (inside([1, y]) && inside([1, y + dy])) ys.push(y);
    const start = [rng.pick(xs), rng.pick(ys)], ziel = [start[0] + dx, start[1] + dy];
    const sol = join(prog);
    const pool = rng.shuffle(distractors(level, prog, start, ziel));
    const n = CHOICES[lp] ? CHOICES[lp][level - 1] : CHOICES.S[level - 1];
    const task = { data: { start, ziel, prog }, solution: sol };
    const choices = rng.shuffle([sol].concat(pool.slice(0, n - 1).map(join))).map(v => {
      const c = { value: v, label: words(parse(v)) };
      if (v !== sol) { const code = check(task, v).errorCode; if (code) c.code = code; }
      return c;
    });
    const k = level === 1 ? '1' : 'n';
    const prompt = LA.t('p.' + k);
    return {
      key: level + '-' + start.join('.') + '-' + ziel.join('.'), level,
      prompt, say: prompt,
      data: task.data, choices, answerType: 'befehl', solution: sol,
      hints: [{ stage: 1, text: LA.t('h1.' + k), action: { show: 'seiten' } },
              { stage: 2, text: LA.t('h2', { prog: words(prog) }), action: { show: 'weg' } }],
      meta: { ab: 'I', competence: 'befehl' }
    };
  }
  const generate = (level, lp, rng) => makeTask(level, lp, rng);

  /* ---------- Darstellung: Spielfeld als SVG ---------- */
  const h = (...a) => LA.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const C = 56, M = 40, W = SIZE * C + 2 * M;                     // Feldgröße, Rand für die Richtungswörter
  const cx = x => M + (x - 0.5) * C, cy = y => M + (SIZE - y + 0.5) * C;
  const svg = (tag, attrs, kids) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    for (const kid of kids || []) el.append(kid);
    return el;
  };
  /** Pixel, der Käfer (vorläufige Zeichnung, Blick nach oben; die endgültige Figur kommt mit Auftrag 3). */
  /** Pixel aus core/components/pixel.js, Blick nach oben (k0 kennt nur Pfeile in Draufsicht). */
  function beetle() {
    const g0 = svg('g', { class: 'pixel', 'aria-hidden': 'true', transform: 'scale(' + (C / 110 * 0.95).toFixed(3) + ')' });
    g0.innerHTML = LA.Pixel.inner('ruhig');
    return g0;
  }
  function star(x, y) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 21, a = Math.PI / 5 * i - Math.PI / 2; pts.push((cx(x) + r * Math.cos(a)).toFixed(1) + ',' + (cy(y) + r * Math.sin(a)).toFixed(1)); }
    return svg('polygon', { class: 'star', points: pts.join(' ') });
  }
  /** Pfeil als SVG (die eingebettete Schrift hat keine Pfeilzeichen). */
  function arrowIcon(d) {
    const rot = { o: 0, r: 90, u: 180, l: 270 }[d];
    const s = svg('svg', { viewBox: '0 0 24 24', class: 'cmd-arrow', 'aria-hidden': 'true' });
    s.innerHTML = '<path transform="rotate(' + rot + ' 12 12)" d="M12 3 4 12h5v9h6v-9h5z" fill="currentColor"/>';
    return s;
  }

  /** Weg mit nummerierten Pfeilen in die Ebene help zeichnen; gibt das Ende zurück. */
  function drawPath(help, start, prog) {
    help.replaceChildren();
    let p = start;
    prog.forEach((c, i) => {
      const q = walk(p, [c]);
      const mx = (cx(p[0]) + cx(q[0])) / 2, my = (cy(p[1]) + cy(q[1])) / 2, rot = { o: 0, r: 90, u: 180, l: 270 }[c];
      help.append(svg('line', { class: 'path', x1: cx(p[0]), y1: cy(p[1]), x2: cx(q[0]), y2: cy(q[1]) }),
        svg('path', { class: 'path-head', d: 'M0 -9 9 4H-9z', transform: 'translate(' + mx + ' ' + my + ') rotate(' + rot + ')' }));
      const num = svg('text', { class: 'path-num', x: mx + (c === 'o' || c === 'u' ? 14 : 0), y: my + (c === 'l' || c === 'r' ? -12 : 0), 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
      num.textContent = String(i + 1);
      help.append(num);
      p = q;
    });
    return p;
  }

  function render(stage, task, ctx) {
    const { start, ziel } = task.data;
    const board = makeBoard(start, ziel, LA.t('board', { px: start[0], py: start[1], zx: ziel[0], zy: ziel[1] }));
    const wrap = h('div', { class: 'board-wrap' + (ctx.settings.richtungen ? ' show-sides' : '') });
    wrap.append(board);
    stage.append(wrap);
  }

  /** Spielfeld: Felder, Richtungswörter am Rand, Ebene für Hilfen und Wege, Stern (falls ziel), Pixel auf start. */
  function makeBoard(start, ziel, label) {
    const board = svg('svg', { class: 'board', viewBox: '0 0 ' + W + ' ' + W, role: 'img', 'aria-label': label });
    const grid = svg('g', { class: 'cells' });
    for (let x = 1; x <= SIZE; x++) for (let y = 1; y <= SIZE; y++)
      grid.append(svg('rect', { x: M + (x - 1) * C, y: M + (SIZE - y) * C, width: C, height: C }));
    const sides = svg('g', { class: 'sides' });
    for (const [d, x, y] of [['o', W / 2, M * 0.62], ['u', W / 2, W - M * 0.3], ['l', M * 0.5, W / 2], ['r', W - M * 0.5, W / 2]]) {
      const t = svg('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
      if (d === 'l' || d === 'r') t.setAttribute('transform', 'rotate(' + (d === 'l' ? -90 : 90) + ' ' + x + ' ' + y + ')');
      t.textContent = LA.t('side.' + d);
      sides.append(t);
    }
    const help = svg('g', { class: 'help' });
    const fig = svg('g', { class: 'fig', transform: 'translate(' + cx(start[0]) + ' ' + cy(start[1]) + ')' }, [beetle()]);
    board.append(grid, sides, help);
    if (ziel) board.append(star(ziel[0], ziel[1]));
    board.append(fig);
    return board;
  }

  /* ---------- Freier Modus „Mein Weg“ (Erprobung von K1 bis K4, Auftrag 10) ----------
     Das Kind legt mit Pfeilen einen Weg für Pixel. Der Weg liegt im Projektspeicher (ctx.store, Schlüssel „weg“) und übersteht
     Neuladen und Gerätewechsel mit Datei-Export. „Ich bin fertig“ meldet fertig (ctx.done). Die Lehrkraft sieht den Weg im Ansehen-Modus. */
  const WEG_START = [1, 1], WEG_MAX = 12;
  const wegLesen = daten => { const w = daten && daten.weg; return w && Array.isArray(w.prog) ? w.prog.filter(c => c in STEP) : []; };
  /** Weg gültig, wenn er im Spielfeld bleibt und höchstens WEG_MAX Befehle hat. */
  function wegOk(prog) {
    if (prog.length > WEG_MAX) return false;
    let p = WEG_START;
    for (const c of prog) { p = walk(p, [c]); if (!inside(p)) return false; }
    return true;
  }
  function wegBoard(prog) {
    const board = makeBoard(WEG_START, null, LA.t('weg.board', { n: prog.length }));
    const end = drawPath(board.querySelector('.help'), WEG_START, prog);
    board.querySelector('.fig').setAttribute('transform', 'translate(' + cx(end[0]) + ' ' + cy(end[1]) + ')');
    const wrap = h('div', { class: 'board-wrap show-sides' });
    wrap.append(board);
    return wrap;
  }
  function weg(box, ctx) {
    let prog = wegLesen({ weg: ctx.store.get('weg') });
    const stage = h('div', { class: 'stage weg-stage' }), info = h('p', { class: 'prompt weg-info', 'aria-live': 'polite' });
    const fertig = h('button', { type: 'button', class: 'btn btn-primary weg-fertig', text: LA.t('weg.fertig') });
    const pfeile = DIRS.map(d => {
      const b = h('button', { type: 'button', class: 'btn cmd weg-pfeil', 'data-dir': d, 'aria-label': LA.t('dir.' + d) }, h('span', { class: 'cmd-card cmd-' + d }, arrowIcon(d), h('span', { class: 'cmd-word', text: LA.t('side.' + d) })));
      b.addEventListener('click', () => setze(prog.concat(d)));
      return b;
    });
    const zurueck = h('button', { type: 'button', class: 'btn weg-zurueck', text: LA.t('weg.zurueck'), onclick: () => setze(prog.slice(0, -1)) });
    const neu = h('button', { type: 'button', class: 'btn weg-neu', text: LA.t('weg.neu'), onclick: () => setze([]) });
    function zeige(text) {
      stage.replaceChildren(wegBoard(prog));
      info.textContent = text || (prog.length ? LA.t(prog.length === 1 ? 'weg.info1' : 'weg.info', { n: prog.length }) : LA.t('weg.leer'));
      pfeile.forEach(b => { b.disabled = !wegOk(prog.concat(b.dataset.dir)); });
      zurueck.disabled = neu.disabled = !prog.length;
      fertig.disabled = !prog.length;
    }
    function setze(neuProg) {
      if (!wegOk(neuProg)) return;
      const r = ctx.store.set('weg', { prog: neuProg });
      if (!r.ok) return zeige(LA.t('weg.nichtGespeichert'));
      prog = neuProg;
      zeige();
    }
    fertig.addEventListener('click', () => { ctx.done({ anteil: 1 }); zeige(LA.t('weg.gemeldet')); LA.feedback.tone(); });
    box.append(h('div', { class: 'weg' },
      h('div', { class: 'weg-feld' }, h('div', { class: 'prompt-row' }, h('p', { class: 'prompt', text: LA.t('weg.auftrag') }), LA.speech.button(() => LA.t('weg.auftrag'))), stage),
      h('div', { class: 'weg-steuer' }, info, h('div', { class: 'weg-pfeile' }, pfeile), h('div', { class: 'weg-knoepfe' }, zurueck, neu, fertig))));
    zeige();
  }
  /** K3: Ansehen-Modus – derselbe Weg, nichts ist änderbar. */
  function wegReview(box, daten) {
    const prog = wegLesen(daten);
    if (!prog.length) return box.append(h('p', { text: LA.t('weg.review.leer') }));
    box.append(wegBoard(prog), h('p', { text: LA.t(prog.length === 1 ? 'weg.review1' : 'weg.review', { n: prog.length, prog: words(prog) }) }));
  }

  function applyHint(hint, task, ctx) {
    const board = ctx.stage.querySelector('.board');
    const show = (hint.action || {}).show;
    if (!board || !show) return;
    const { start } = task.data, help = board.querySelector('.help');
    board.parentNode.classList.add('show-sides');
    if (show === 'seiten') {                                          // Hilfe 1: Richtungswörter und Kreuz durch Pixel
      help.replaceChildren(
        svg('line', { class: 'cross', x1: M, x2: W - M, y1: cy(start[1]), y2: cy(start[1]) }),
        svg('line', { class: 'cross', y1: M, y2: W - M, x1: cx(start[0]), x2: cx(start[0]) }));
    }
    if (show === 'weg') {                                             // Hilfe 2: Weg mit Pfeilen, Pixel geht zum Stern
      const p = drawPath(help, start, task.data.prog);
      const fig = board.querySelector('.fig');
      fig.classList.add('is-moving');
      fig.setAttribute('transform', 'translate(' + cx(p[0]) + ' ' + cy(p[1]) + ')');
    }
  }

  /** Befehlskarten zum Antippen (eigene Eingabe, damit die Karten Pfeile zeigen können). */
  function input(el, task, submit) {
    let last = null;
    const btns = task.choices.map(c => {
      const prog = parse(c.value);
      const b = h('button', { type: 'button', class: 'btn choice cmd', 'data-value': c.value, 'aria-label': c.label });
      b.append(h('span', { class: 'cmd-row' }, prog.map(d => h('span', { class: 'cmd-card cmd-' + d }, arrowIcon(d), task.level === 1 ? h('span', { class: 'cmd-word', text: LA.t('dir.' + d) }) : null))));
      b.addEventListener('click', () => { last = b; submit(c.value); });
      return b;
    });
    el.append(h('div', { class: 'choices cmds' + (task.level === 1 ? ' is-single' : '') }, btns));
    const clear = () => btns.forEach(b => b.classList.remove('fb-ok', 'fb-again', 'is-solution'));
    return {
      mark: kind => { clear(); if (last && kind) last.classList.add('fb-' + kind); },
      retry: () => {},                                                // orange Markierung bleibt, bis das Kind neu wählt
      solution: tk => { clear(); for (const b of btns) if (b.dataset.value === tk.solution) b.classList.add('is-solution'); },
      lock: () => btns.forEach(b => { b.disabled = true; })
    };
  }

  const side = c => LA.t('side.' + c);
  LA.app = {
    walk, parse, wegOk, wegLesen,                                     // für Tests
    modes: {
      weg: { free: weg, review: wegReview },
      befehl: {
        generate, check, render, applyHint, input,
        solve: task => task.solution,                                   // für Browser-Tests: Runde automatisch lösen
        praise: task => LA.t(task.level === 1 ? 'ok.1' : 'ok.n', { prog: words(task.data.prog) }),
        variant: (task, rng, lp) => generate(task.level, lp, rng),     // Wiederholung: gleiche Stufe, anderer Weg
        example: (level, lp, rng) => makeTask(level, lp, rng),
        label: task => 'Stern ' + task.data.prog.map(side).join(' ') + ' (Start ' + task.data.start.join('|') + ')',
        brief: answer => parse(answer).map(side).join(' ') || '–',
        resultText: sum => LA.t('res.' + sum.stars)
      }
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
