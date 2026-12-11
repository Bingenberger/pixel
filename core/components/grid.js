/* grid.js – Rasterwelt für die Lernapps (CODING_LERNAPPS.md 5.6). Braucht programm.js, interp.js und pixel.js
   (Manifest: "components": ["programm", "interp", "pixel", "grid"]).

   Welt als reine Daten, gezählt ab 1 von links unten:
     { b, h, waende: [[x1,y1,x2,y2]] (zwischen Nachbarfeldern), figur: { x, y, r }, ziele: [[x,y]], dinge: [{ x, y, art }],
       spur: [[x1,y1,x2,y2]], vorlage: [[x1,y1,x2,y2]], malen, sichtbar, sagt, gesammelt }          r: oben | rechts | unten | links
       vorlage: vorgezeichnetes Bild (gestrichelt, unter der Malspur), ohne Wirkung auf den Lauf („Male dieses Bild“)
   LA.Grid.normalisiere(daten), LA.Grid.pruefe(daten) → [Probleme]
   LA.Grid.welt(daten, { onEreignis }) → Welt für LA.Interp (tue, frage) mit zustand() und verlauf
   LA.Grid.simulate(daten, programm, { seed, maxSchritte }) → { zustand, verlauf, ende, takte, amZiel, alleZiele, alleDinge, weg }
       ohne Darstellung, für Aufgabenprüfung und Tests (D7: geprüft wird das Ergebnis)
   LA.Grid.ansicht(host, daten, { tempo, ton }) → Darstellung als SVG: set(daten), ereignis(e), fertig(), tempo(ms),
       figurZustand(z), geist(programm|null) (geplanter Weg), sicht(an) (Pfeile vorn/links/rechts aus Sicht der Figur, PERSPEKTIVE)
   LA.Grid.lauf(ansicht, programm, { onSchritt, onEnde, … }) → animierter Lauf (Interpreter mit Zeitgeber), Welt in ip.welt
   Verlauf (Ereignisse der Welt): schritt {von,nach,r} · stoss {bei,r} · drehe {von,nach} · springe {von,nach} · sammle {bei,art}
       · ziel {bei} · sage {text} · ton {ton} · sichtbar {wert}. Die Ansicht spielt genau diese Ereignisse ab:
       der animierte Lauf zeigt deshalb, was simulate berechnet.
   „Bewegung reduzieren“ (Systemeinstellung): keine Gehbewegung und keine Beinanimation, Pixel springt von Feld zu Feld. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const RICHTUNGEN = ['oben', 'rechts', 'unten', 'links'];
  const DELTA = { oben: [0, 1], rechts: [1, 0], unten: [0, -1], links: [-1, 0] };
  const DINGE = ['blatt', 'beere', 'muenze'];
  const MAX_B = 16, MAX_H = 12;
  const istInt = v => Number.isInteger(v);
  const liste = v => (Array.isArray(v) ? v : []);
  const kopie = x => JSON.parse(JSON.stringify(x));
  const relativ = (r, wo) => RICHTUNGEN[(RICHTUNGEN.indexOf(r) + { vorn: 0, rechts: 1, links: 3 }[wo]) % 4];

  /* ---------------------------------------------------------------- Daten */
  function normalisiere(d) {
    d = d && typeof d === 'object' ? d : {};
    const f = d.figur && typeof d.figur === 'object' ? d.figur : {};
    return {
      b: istInt(d.b) ? d.b : 5, h: istInt(d.h) ? d.h : 5,
      waende: liste(d.waende).filter(Array.isArray).map(w => w.slice(0, 4)),
      figur: { x: istInt(f.x) ? f.x : 1, y: istInt(f.y) ? f.y : 1, r: RICHTUNGEN.includes(f.r) ? f.r : 'oben' },
      ziele: liste(d.ziele).filter(Array.isArray).map(z => [z[0], z[1]]),
      dinge: liste(d.dinge).filter(t => t && typeof t === 'object').map(t => ({ x: t.x, y: t.y, art: DINGE.includes(t.art) ? t.art : 'blatt' })),
      spur: liste(d.spur).filter(Array.isArray).map(s => s.slice(0, 4)),
      vorlage: liste(d.vorlage).filter(Array.isArray).map(s => s.slice(0, 4)),
      malen: !!d.malen, sichtbar: d.sichtbar !== false, sagt: typeof d.sagt === 'string' ? d.sagt : '',
      gesammelt: liste(d.gesammelt).map(kopie)
    };
  }

  function pruefe(d) {
    const out = [];
    if (!d || typeof d !== 'object') return ['Keine Welt.'];
    if (!istInt(d.b) || !istInt(d.h) || d.b < 1 || d.h < 1 || d.b > MAX_B || d.h > MAX_H) return [`Größe: b 1 bis ${MAX_B}, h 1 bis ${MAX_H}.`];
    const drauf = (x, y) => istInt(x) && istInt(y) && x >= 1 && y >= 1 && x <= d.b && y <= d.h;
    const f = d.figur || {};
    if (!drauf(f.x, f.y)) out.push('Figur steht nicht auf dem Spielfeld.');
    if (!RICHTUNGEN.includes(f.r)) out.push('Blickrichtung muss oben, rechts, unten oder links sein.');
    liste(d.ziele).forEach((z, i) => { if (!Array.isArray(z) || !drauf(z[0], z[1])) out.push(`Ziel ${i + 1} liegt nicht auf dem Spielfeld.`); });
    liste(d.dinge).forEach((t, i) => {
      if (!t || !drauf(t.x, t.y)) out.push(`Ding ${i + 1} liegt nicht auf dem Spielfeld.`);
      else if (t.art !== undefined && !DINGE.includes(t.art)) out.push(`Ding ${i + 1}: unbekannte Art ${t.art}.`);
    });
    liste(d.waende).forEach((w, i) => {
      const ok = Array.isArray(w) && w.length === 4 && drauf(w[0], w[1]) && drauf(w[2], w[3]) && Math.abs(w[0] - w[2]) + Math.abs(w[1] - w[3]) === 1;
      if (!ok) out.push(`Wand ${i + 1} liegt nicht zwischen zwei Nachbarfeldern.`);
    });
    liste(d.vorlage).forEach((w, i) => {
      const ok = Array.isArray(w) && w.length === 4 && drauf(w[0], w[1]) && drauf(w[2], w[3]) && Math.abs(w[0] - w[2]) + Math.abs(w[1] - w[3]) === 1;
      if (!ok) out.push(`Strich ${i + 1} der Vorlage liegt nicht zwischen zwei Nachbarfeldern.`);
    });
    return out;
  }

  /* ---------------------------------------------------------------- Welt für den Interpreter */
  function welt(daten, opts) {
    const z = normalisiere(daten);
    const on = opts && typeof opts.onEreignis === 'function' ? opts.onEreignis : null;
    const verlauf = [], besucht = new Set();
    const wand = new Set(z.waende.map(w => w.join(',')));
    const drauf = (x, y) => x >= 1 && y >= 1 && x <= z.b && y <= z.h;
    const offen = (x, y, nx, ny) => drauf(nx, ny) && !wand.has([x, y, nx, ny].join(',')) && !wand.has([nx, ny, x, y].join(','));
    const emit = e => { verlauf.push(e); if (on) on(kopie(e)); };
    const ankommen = (x, y) => {
      const i = z.dinge.findIndex(t => t.x === x && t.y === y);
      if (i >= 0) { const t = z.dinge.splice(i, 1)[0]; z.gesammelt.push(t); emit({ t: 'sammle', bei: [x, y], art: t.art }); }
      if (z.ziele.some(q => q[0] === x && q[1] === y)) { besucht.add(x + ',' + y); emit({ t: 'ziel', bei: [x, y] }); }
    };
    const gehen = (r, n) => {
      const f = z.figur, [dx, dy] = DELTA[r];
      for (let i = 0; i < n; i++) {
        if (!offen(f.x, f.y, f.x + dx, f.y + dy)) { emit({ t: 'stoss', bei: [f.x, f.y], r }); return { takte: i + 1, stopp: 'wand' }; }
        const von = [f.x, f.y];
        f.x += dx; f.y += dy;
        if (z.malen) z.spur.push([von[0], von[1], f.x, f.y]);
        emit({ t: 'schritt', von, nach: [f.x, f.y], r });
        ankommen(f.x, f.y);
      }
      return { takte: Math.max(1, n) };
    };
    const drehen = nach => { const von = z.figur.r; if (von !== nach) { z.figur.r = nach; emit({ t: 'drehe', von, nach }); } };
    return {
      verlauf,
      zustand: () => kopie(z),
      besucht: () => [...besucht],
      tue(name, a) {
        switch (name) {
          case 'gehe': return gehen(z.figur.r, a.n);
          case 'gehenach': drehen(a.r); return gehen(a.r, a.n);
          case 'drehe': drehen(RICHTUNGEN[(RICHTUNGEN.indexOf(z.figur.r) + (a.r === 'rechts' ? 1 : 3)) % 4]); return;
          case 'gehezu': {
            const von = [z.figur.x, z.figur.y], x = Math.min(z.b, Math.max(1, a.x)), y = Math.min(z.h, Math.max(1, a.y));
            z.figur.x = x; z.figur.y = y;
            emit({ t: 'springe', von, nach: [x, y] });
            ankommen(x, y);
            return;
          }
          case 'sage': z.sagt = a.text; emit({ t: 'sage', text: a.text }); return;
          case 'ton': emit({ t: 'ton', ton: a.ton }); return;
          case 'zeige': case 'verstecke': z.sichtbar = name === 'zeige'; emit({ t: 'sichtbar', wert: z.sichtbar }); return;
          default: return;                                         // szene: in der Rasterwelt ohne Wirkung
        }
      },
      frage(t, a) {
        const f = z.figur;
        if (t === 'frei') { const [dx, dy] = DELTA[relativ(f.r, a.wo)]; return offen(f.x, f.y, f.x + dx, f.y + dy); }
        if (t === 'beruehrt') return a.was === 'rand' && (f.x === 1 || f.y === 1 || f.x === z.b || f.y === z.h);
        return false;
      }
    };
  }

  function simulate(daten, programm, opts) {
    const w = welt(daten);
    let ende = null, takte = 0;
    const ip = LA.Interp.create(programm, w, Object.assign({}, opts, { automatisch: false, onSchritt: () => { takte++; }, onEnde: e => { ende = e; }, onFehler: null }));
    ip.start({ typ: 'start' });
    ip.bisZumEnde();
    const z = w.zustand(), start = normalisiere(daten).figur;
    const weg = [[start.x, start.y]];
    for (const e of w.verlauf) if (e.t === 'schritt' || e.t === 'springe') weg.push(e.nach.slice());
    const besucht = new Set(w.besucht());
    return {
      zustand: z, verlauf: w.verlauf.slice(), ende, takte, weg,
      amZiel: z.ziele.some(q => q[0] === z.figur.x && q[1] === z.figur.y),
      alleZiele: z.ziele.length > 0 && z.ziele.every(q => besucht.has(q[0] + ',' + q[1])),
      alleDinge: z.dinge.length === 0
    };
  }

  /* ---------------------------------------------------------------- Darstellung */
  const U = 100, RAND = 8, PX = 0.86;
  const NS = 'http://www.w3.org/2000/svg';
  const WINKEL = { oben: 0, rechts: 90, unten: 180, links: 270 };
  const TON_HZ = { c: 261.63, d: 293.66, e: 329.63, f: 349.23, g: 392, a: 440, h: 493.88, c2: 523.25 };
  const DING_SVG = {
    blatt: '<path d="M-20 16 C-22 -8 -4 -22 20 -20 C22 4 6 20 -20 16Z" fill="#8bc34a" stroke="#4f7a1f" stroke-width="3"/><path d="M-20 16 L12 -12" stroke="#4f7a1f" stroke-width="3" stroke-linecap="round"/>',
    beere: '<circle cx="-8" cy="6" r="12" fill="#7e57c2" stroke="#4a2f80" stroke-width="3"/><circle cx="9" cy="8" r="11" fill="#7e57c2" stroke="#4a2f80" stroke-width="3"/><path d="M0 -6 Q2 -16 12 -20" stroke="#4f7a1f" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    muenze: '<circle r="20" fill="#f2c14e" stroke="#a87a12" stroke-width="3.5"/><circle r="12" fill="none" stroke="#a87a12" stroke-width="2.5"/>'
  };
  const stern = (r1, r2) => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 5 * i - Math.PI / 2; p.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1)); } return p.join(' '); };

  function el(tag, attrs, html) {
    const e = g.document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v);
    if (html) e.innerHTML = html;
    return e;
  }
  const reduziert = () => (LA.reducedMotion ? LA.reducedMotion() : false);
  const naechsterFrame = () => new Promise(res => { let fertig = false; const done = () => { if (!fertig) { fertig = true; res(); } }; if (g.requestAnimationFrame) g.requestAnimationFrame(done); setTimeout(done, 40); });

  class Ansicht {
    constructor(host, daten, opts) {
      this.o = Object.assign({ tempo: 250, ton: true }, opts);
      this.wrap = g.document.createElement('div');
      this.wrap.className = 'gr-wrap';
      this.svg = el('svg', { class: 'gr', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
      this.wrap.append(this.svg);
      host.append(this.wrap);
      this.q = []; this.gen = 0; this.spielt = false; this.warten = []; this.sichtAn = false;
      this.set(daten);
      if (g.ResizeObserver) {                                   // Schrift bleibt bei jeder Größe mindestens 20 px groß
        let w0 = 0;
        this.ro = new g.ResizeObserver(() => { const w = this.svg.getBoundingClientRect().width; if (Math.abs(w - w0) > 1) { w0 = w; this.sicht(this.sichtAn); this.sage(this.z.sagt); } });
        this.ro.observe(this.svg);
      }
    }
    /** SVG-Einheiten je Bildschirmpixel (1, solange nicht gerendert). */
    einheit() {
      const w = this.svg.getBoundingClientRect ? this.svg.getBoundingClientRect().width : 0;
      return w > 0 ? (this.z.b * U + 2 * RAND) / w : 1;
    }
    /** Schriftgröße in SVG-Einheiten: mindestens 26 Einheiten und mindestens 20 Bildschirmpixel (5.2). */
    schrift() { return Math.max(26, Math.ceil(20.5 * this.einheit())); }
    cx(x) { return (x - 0.5) * U; }
    cy(y) { return (this.z.h - y + 0.5) * U; }

    /** Welt sofort zeigen (bricht laufende Animationen ab). */
    set(daten) {
      this.gen++; this.q = []; this.spielt = false;
      this.z = normalisiere(daten);
      const z = this.z, s = this.svg;
      s.setAttribute('viewBox', `${-RAND} ${-RAND} ${z.b * U + 2 * RAND} ${z.h * U + 2 * RAND}`);
      s.replaceChildren();
      const L = name => { const e = el('g', { class: 'gr-' + name }); s.append(e); return e; };
      const felder = L('felder'), wahl = L('wahl'), pfad = L('pfad'), vorlage = L('vorlage'), spur = L('spur'), ziele = L('ziele'), dinge = L('dinge'), geist = L('geist'), waende = L('waende');
      for (let x = 1; x <= z.b; x++) for (let y = 1; y <= z.h; y++)
        felder.append(el('rect', { class: 'gr-feld' + ((x + y) % 2 ? ' gr-feld-b' : ''), x: (x - 1) * U, y: (z.h - y) * U, width: U, height: U }));
      felder.append(el('rect', { class: 'gr-umriss', x: 0, y: 0, width: z.b * U, height: z.h * U }));
      for (const q of z.ziele) ziele.append(el('polygon', { class: 'gr-ziel', 'data-x': q[0], 'data-y': q[1], points: stern(36, 15), transform: `translate(${this.cx(q[0])} ${this.cy(q[1])})` }));
      for (const t of z.dinge) dinge.append(el('g', { class: 'gr-ding gr-' + t.art, 'data-x': t.x, 'data-y': t.y, transform: `translate(${this.cx(t.x)} ${this.cy(t.y)})` }, DING_SVG[t.art]));
      for (const sg of z.vorlage) vorlage.append(el('line', { class: 'gr-vorlage-linie', x1: this.cx(sg[0]), y1: this.cy(sg[1]), x2: this.cx(sg[2]), y2: this.cy(sg[3]) }));
      for (const sg of z.spur) this.strecke(spur, sg);
      for (const w of z.waende) waende.append(this.wandLinie(w));
      this.lSpur = spur; this.lGeist = geist; this.lWahl = wahl; this.lPfad = pfad;
      this.fig = el('g', { class: 'gr-figur' });
      this.dreh = el('g', { class: 'gr-dreh' });
      this.figInner = el('g', { transform: `scale(${PX})` });
      this.dreh.append(this.figInner);
      this.lSicht = el('g', { class: 'gr-sicht' });
      this.blase = el('g', { class: 'gr-blase', visibility: 'hidden' });
      this.blase.append(el('rect', { rx: 14 }), el('text', { 'text-anchor': 'middle' }));
      this.fig.append(this.dreh, this.lSicht, this.blase);
      s.append(this.fig);
      this.pos = { x: this.cx(z.figur.x), y: this.cy(z.figur.y), w: WINKEL[z.figur.r] };
      this.figurZustand('ruhig');
      this.zeichneFigur();
      this.fig.style.opacity = z.sichtbar ? '' : '0';
      if (z.sagt) this.sage(z.sagt);
      this.sicht(this.sichtAn);
      this.beschreibe();
      if (this.wahlFn) this.zeigeMarke(false);
    }
    strecke(layer, s) { layer.append(el('line', { class: 'gr-spur-linie', x1: this.cx(s[0]), y1: this.cy(s[1]), x2: this.cx(s[2]), y2: this.cy(s[3]) })); }
    wandLinie(w) {
      const h = this.z.h;
      if (w[0] !== w[2]) { const X = (Math.max(w[0], w[2]) - 1) * U; return el('line', { class: 'gr-wand', x1: X, x2: X, y1: (h - w[1]) * U, y2: (h - w[1] + 1) * U }); }
      const Y = (h - Math.max(w[1], w[3]) + 1) * U;
      return el('line', { class: 'gr-wand', y1: Y, y2: Y, x1: (w[0] - 1) * U, x2: w[0] * U });
    }
    zeichneFigur() {
      const z = this.z.figur;
      this.fig.setAttribute('transform', `translate(${this.pos.x.toFixed(1)} ${this.pos.y.toFixed(1)})`);
      this.dreh.setAttribute('transform', `rotate(${this.pos.w.toFixed(1)})`);
      this.fig.setAttribute('data-x', z.x); this.fig.setAttribute('data-y', z.y); this.fig.setAttribute('data-r', z.r);
    }
    /** Zustand der Figur: ruhig, laeuft, freut, stutzt (5.3). */
    figurZustand(name) {
      if (!LA.Pixel.ZUSTAENDE.includes(name) || this.zustandName === name) return;
      this.zustandName = name;
      this.figInner.innerHTML = LA.Pixel.inner(name, true);
      this.fig.setAttribute('data-zustand', name);
    }
    tempo(ms) { if (ms != null) this.o.tempo = Math.max(0, +ms || 0); return this.o.tempo; }
    daten() { return kopie(this.z); }
    beschreibe() {
      const z = this.z, t = LA.t || (k => k);
      const teile = [t('gr.feld', { b: z.b, h: z.h }), t('gr.pixel', { x: z.figur.x, y: z.figur.y, r: t('gr.r.' + z.figur.r) })];
      for (const q of z.ziele) teile.push(t('gr.ziel', { x: q[0], y: q[1] }));
      if (z.dinge.length) teile.push(t('gr.dinge', { n: z.dinge.length }));
      if (z.vorlage.length) teile.push(t('gr.vorlage', { n: z.vorlage.length }));
      this.svg.setAttribute('aria-label', teile.join(' '));
    }

    /** Ereignis der Welt abspielen (in Reihenfolge). */
    ereignis(e) { this.q.push(e); if (!this.spielt) this.pumpe(); }
    fertig() { return this.spielt ? new Promise(r => this.warten.push(r)) : Promise.resolve(); }
    async pumpe() {
      const gen = this.gen;
      this.spielt = true;
      while (this.q.length && gen === this.gen) await this.spiele(this.q.shift(), gen);
      if (gen !== this.gen) return;
      this.spielt = false;
      if (this.zustandName === 'laeuft') this.figurZustand('ruhig');
      this.beschreibe();
      const w = this.warten; this.warten = [];
      w.forEach(r => r());
    }
    async tween(dauer, fn, gen) {
      if (dauer <= 0 || reduziert()) { fn(1); return; }
      const t0 = Date.now();
      for (;;) {
        await naechsterFrame();
        if (gen !== this.gen) return;
        const p = Math.min(1, (Date.now() - t0) / dauer);
        fn(p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
        if (p >= 1) return;
      }
    }
    async spiele(e, gen) {
      const d = this.o.tempo * 0.9, z = this.z;
      switch (e.t) {
        case 'schritt': {
          this.figurZustand('laeuft');
          const a = { x: this.cx(e.von[0]), y: this.cy(e.von[1]) }, b = { x: this.cx(e.nach[0]), y: this.cy(e.nach[1]) };
          z.figur.x = e.nach[0]; z.figur.y = e.nach[1];
          await this.tween(d, p => { this.pos.x = a.x + (b.x - a.x) * p; this.pos.y = a.y + (b.y - a.y) * p; this.zeichneFigur(); }, gen);
          if (z.malen) { z.spur.push([e.von[0], e.von[1], e.nach[0], e.nach[1]]); this.strecke(this.lSpur, z.spur[z.spur.length - 1]); }
          break;
        }
        case 'drehe': {
          const a = WINKEL[e.von];
          let diff = WINKEL[e.nach] - a;
          if (diff > 180) diff -= 360;
          if (diff < -180) diff += 360;
          z.figur.r = e.nach;
          this.sicht(this.sichtAn);
          await this.tween(d * 0.6, p => { this.pos.w = a + diff * p; this.zeichneFigur(); }, gen);
          this.pos.w = WINKEL[e.nach]; this.zeichneFigur();
          break;
        }
        case 'stoss': {
          this.figurZustand('stutzt');
          const [dx, dy] = DELTA[e.r], x0 = this.pos.x, y0 = this.pos.y;
          await this.tween(d * 0.6, p => { const k = Math.sin(p * Math.PI) * 14; this.pos.x = x0 + dx * k; this.pos.y = y0 - dy * k; this.zeichneFigur(); }, gen);
          this.pos.x = x0; this.pos.y = y0; this.zeichneFigur();
          break;
        }
        case 'springe':
          z.figur.x = e.nach[0]; z.figur.y = e.nach[1];
          this.pos.x = this.cx(e.nach[0]); this.pos.y = this.cy(e.nach[1]);
          this.zeichneFigur();
          await this.tween(d * 0.5, () => {}, gen);
          break;
        case 'sammle': {
          const i = z.dinge.findIndex(t => t.x === e.bei[0] && t.y === e.bei[1]);
          if (i >= 0) z.gesammelt.push(z.dinge.splice(i, 1)[0]);
          const node = this.svg.querySelector(`.gr-ding[data-x="${e.bei[0]}"][data-y="${e.bei[1]}"]`);
          if (node) { node.classList.add('is-weg'); await this.tween(d * 0.4, () => {}, gen); node.remove(); }
          break;
        }
        case 'ziel': {
          const node = this.svg.querySelector(`.gr-ziel[data-x="${e.bei[0]}"][data-y="${e.bei[1]}"]`);
          if (node) node.classList.add('is-erreicht');
          break;
        }
        case 'sage': z.sagt = e.text; this.sage(e.text); break;
        case 'sichtbar': z.sichtbar = e.wert; this.fig.style.opacity = e.wert ? '' : '0'; break;
        case 'ton': this.ton(e.ton); await this.tween(d, () => {}, gen); break;
      }
    }
    sage(text) {
      text = text == null ? '' : String(text);
      this.z.sagt = text;
      const tx = this.blase.querySelector('text'), rect = this.blase.querySelector('rect');
      tx.textContent = text;
      if (!text) { this.blase.setAttribute('visibility', 'hidden'); return; }
      const fs = this.schrift(), hoch = fs * 1.55, oben = -U * 0.45 - hoch;
      tx.style.fontSize = fs + 'px';
      let w = text.length * fs * 0.55 + fs;
      try { const l = tx.getComputedTextLength(); if (l > 0) w = l + fs; } catch (e) { /* nicht gerendert */ }
      rect.setAttribute('x', -w / 2); rect.setAttribute('y', oben); rect.setAttribute('width', w); rect.setAttribute('height', hoch);
      tx.setAttribute('y', oben + hoch * 0.7);
      this.blase.setAttribute('visibility', 'visible');
    }
    ton(name) {
      if (!this.o.ton || !TON_HZ[name]) return;
      try {
        const AC = g.AudioContext || g.webkitAudioContext;
        if (!AC) return;
        const ac = this.ac = this.ac || new AC(), o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
        o.frequency.value = TON_HZ[name];
        v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.25, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + 0.4);
      } catch (e) { /* ohne Ton */ }
    }
    /** Pfeile vorn, links, rechts aus Sicht der Figur (Hilfe bei PERSPEKTIVE). */
    sicht(an) {
      this.sichtAn = !!an;
      this.lSicht.replaceChildren();
      if (!an) return;
      const t = LA.t || (k => k), r = this.z.figur.r, fs = this.schrift(), k = fs / 26;
      for (const wo of ['vorn', 'links', 'rechts']) {
        const [dx, dy] = DELTA[relativ(r, wo)], X = dx * U * 0.66, Y = -dy * U * 0.66;
        const ang = Math.atan2(-dy, dx) * 180 / Math.PI;
        const grp = el('g', { class: 'gr-sicht-' + wo, 'data-wo': wo, transform: `translate(${X.toFixed(1)} ${Y.toFixed(1)})` });
        grp.append(el('path', { d: 'M-14 -9 L6 -9 L6 -18 L22 0 L6 18 L6 9 L-14 9Z', transform: `rotate(${ang.toFixed(0)}) scale(${Math.min(k, 1.6).toFixed(2)})` }));
        const label = el('text', { 'text-anchor': 'middle', y: (dy > 0 ? -26 * Math.min(k, 1.6) : 18 * Math.min(k, 1.6) + fs).toFixed(0) });
        label.style.fontSize = fs + 'px';
        label.textContent = t('gr.' + wo);
        grp.append(label);
        this.lSicht.append(grp);
      }
    }
    /** Geisterfigur: geplanten Weg eines Programms gestrichelt zeigen (null: aus). Liefert das Ergebnis von simulate. */
    geist(programm, opts) {
      this.lGeist.replaceChildren();
      if (!programm) return null;
      const r = simulate(this.z, programm, opts);
      const pts = r.weg.map(p => this.cx(p[0]).toFixed(0) + ',' + this.cy(p[1]).toFixed(0)).join(' ');
      this.lGeist.append(el('polyline', { class: 'gr-geist-weg', points: pts }));
      const f = r.zustand.figur;
      const gf = el('g', { class: 'gr-geist-figur', transform: `translate(${this.cx(f.x)} ${this.cy(f.y)}) rotate(${WINKEL[f.r]}) scale(${PX})` }, LA.Pixel.inner('ruhig'));
      this.lGeist.append(gf);
      return r;
    }
    /** Felder wählbar machen (Antippen, Maus, Tastatur: Pfeiltasten bewegen die Marke, Eingabe/Leertaste wählt). fn(x, y); null schaltet ab. */
    waehle(fn) {
      this.wahlFn = fn || null;
      const s = this.svg;
      if (!this._wahlKlick) {
        this._wahlKlick = e => {
          if (!this.wahlFn) return;
          const m = s.getScreenCTM();
          if (!m) return;
          const pt = s.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
          const q = pt.matrixTransform(m.inverse());
          const x = Math.floor(q.x / U) + 1, y = this.z.h - Math.floor(q.y / U);
          if (x < 1 || y < 1 || x > this.z.b || y > this.z.h) return;
          this.marke = [x, y]; this.zeigeMarke(false);
          this.wahlFn(x, y);
        };
        this._wahlTaste = e => {
          if (!this.wahlFn) return;
          const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
          const m = this.marke || [this.z.figur.x, this.z.figur.y];
          if (d) {
            e.preventDefault();
            this.marke = [Math.min(this.z.b, Math.max(1, m[0] + d[0])), Math.min(this.z.h, Math.max(1, m[1] + d[1]))];
            this.zeigeMarke(true);
          } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.marke = m; this.wahlFn(m[0], m[1]); }
        };
        s.addEventListener('click', this._wahlKlick);
        s.addEventListener('keydown', this._wahlTaste);
      }
      s.classList.toggle('is-waehlbar', !!fn);
      if (fn) { s.setAttribute('tabindex', '0'); s.setAttribute('role', 'application'); }
      else { s.removeAttribute('tabindex'); s.setAttribute('role', 'img'); this.marke = null; }
      this.zeigeMarke(false);
    }
    zeigeMarke(sichtbar) {
      const alt = this.lWahl.querySelector('.gr-marke');
      if (alt) alt.remove();
      if (!this.wahlFn || !this.marke || !sichtbar) return;
      const [x, y] = this.marke;
      this.lWahl.append(el('rect', { class: 'gr-marke', x: (x - 1) * U + 6, y: (this.z.h - y) * U + 6, width: U - 12, height: U - 12, rx: 10 }));
      const t = LA.t || (k => k);
      this.svg.setAttribute('aria-label', t('gr.marke', { x, y }));
    }
    /** Feld hervorheben (art: "wahl" – gewählt, "ok" – richtig, "hilfe" – Lösung); ohne x löscht alle. */
    markiereFeld(x, y, art) {
      if (x == null) { for (const r of this.lWahl.querySelectorAll('.gr-feldmarke')) r.remove(); return; }
      this.lWahl.append(el('rect', { class: 'gr-feldmarke is-' + (art || 'wahl'), 'data-x': x, 'data-y': y, x: (x - 1) * U + 5, y: (this.z.h - y) * U + 5, width: U - 10, height: U - 10, rx: 12 }));
    }
    /** Weg als Linie mit einem Pfeil je Schritt (weg: [[x, y], …]); opts.nummern zählt die Schritte. null löscht. */
    zeigeWeg(weg, opts) {
      this.lPfad.replaceChildren();
      if (!weg || weg.length < 2) return;
      const o = Object.assign({}, opts);
      this.lPfad.append(el('polyline', { class: 'gr-pfad-linie', points: weg.map(p => this.cx(p[0]).toFixed(0) + ',' + this.cy(p[1]).toFixed(0)).join(' ') }));
      for (let i = 1; i < weg.length; i++) {
        const a = weg[i - 1], b = weg[i], mx = (this.cx(a[0]) + this.cx(b[0])) / 2, my = (this.cy(a[1]) + this.cy(b[1])) / 2;
        const w = Math.atan2(this.cy(b[1]) - this.cy(a[1]), this.cx(b[0]) - this.cx(a[0])) * 180 / Math.PI + 90;
        this.lPfad.append(el('path', { class: 'gr-pfad-pfeil', d: 'M0 -13 L13 9 L-13 9Z', transform: `translate(${mx.toFixed(0)} ${my.toFixed(0)}) rotate(${w.toFixed(0)})` }));
        if (o.nummern) {
          const tx = el('text', { class: 'gr-pfad-nr', 'text-anchor': 'middle', x: this.cx(b[0]).toFixed(0), y: (this.cy(b[1]) - U * 0.18).toFixed(0) });
          tx.style.fontSize = this.schrift() + 'px';
          tx.textContent = String(i);
          this.lPfad.append(tx);
        }
      }
    }
  }

  function ansicht(host, daten, opts) { return new Ansicht(host, daten, opts); }

  /** Animierter Lauf: Welt aus dem Stand der Ansicht, Ereignisse gehen an die Ansicht, Takt nach ihrem Tempo. */
  function lauf(a, programm, opts) {
    const o = Object.assign({}, opts);
    const w = welt(a.daten(), { onEreignis: e => a.ereignis(e) });
    const ip = LA.Interp.create(programm, w, Object.assign({ taktMs: () => a.tempo() }, o));
    ip.welt = w;
    if (o.start !== false) ip.start({ typ: 'start' });
    return ip;
  }

  LA.Grid = { RICHTUNGEN, DINGE, MAX_B, MAX_H, normalisiere, pruefe, welt, simulate, ansicht, lauf, relativ };
})(typeof window !== 'undefined' ? window : globalThis);
