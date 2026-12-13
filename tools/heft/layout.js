/* layout.js – Bausteine für Heftseiten im Format von abgen (.ablatt, document.json schemaVersion 4; abgen/docs/ki-anleitung.md).
   Eine Seite wird zweimal gebaut: als Heftseite und als Lösungsseite (loes = true). Bilder werden über ctx.bild(spec) angefordert:
   im ersten Durchgang (Bilder sammeln) nur gemerkt, im zweiten mit Größe und Prüfsumme aus heft/bilder/bilder.json eingesetzt.
   Maße in mm; Inhaltsbereich A4 hoch mit 15 mm Rand: 180 × 267, Kopf (zwei Zeilen) belegt die oberen 20 mm. */
'use strict';

const BREITE = 180, HOEHE = 267, KOPF = 22;
const FARBE = { text: '#1a1a1a', blau: '#2a62b8', orange: '#a85508', grau: '#5d6870', hell: '#eef2f7', linie: '#8d969c', gelb: '#f2c94c' };

const absatz = (text, marks) => ({ type: 'paragraph', content: text ? [Object.assign({ type: 'text', text }, marks ? { marks } : {})] : [] });
/** Text mit einfacher Auszeichnung: **fett** wird farbig (Grundschrift hat keinen Fettschnitt), Zeilen getrennt durch \n */
function doc(text, opts = {}) {
  const zeilen = String(text).split('\n');
  return {
    type: 'doc', content: zeilen.map(z => {
      const teile = z.split(/(\*\*[^*]+\*\*)/).filter(Boolean);
      return { type: 'paragraph', ...(opts.align ? { attrs: { align: opts.align } } : {}),
        content: teile.map(t => (t.startsWith('**') ? { type: 'text', text: t.slice(2, -2), marks: [{ type: 'color', attrs: { color: opts.farbe || FARBE.blau } }] } : { type: 'text', text: t })) };
    })
  };
}

class Seite {
  constructor(ctx, def) {
    this.ctx = ctx; this.def = def; this.loes = ctx.loes; this.items = []; this.n = 0;
  }
  id(art) { return this.def.id + '-' + art + '-' + (++this.n); }
  feld(o) {
    const it = Object.assign({ id: this.id(o.type), rotation: 0, locked: false }, o);
    for (const k of ['x', 'y', 'width', 'height']) it[k] = Math.round(it[k] * 10) / 10;
    if (it.x < 0 || it.y < 0 || it.x + it.width > BREITE + 0.01 || it.y + it.height > HOEHE + 0.01)
      this.ctx.problem(`${this.def.id}: Feld ${it.id} ragt aus dem Inhaltsbereich (${it.x}, ${it.y}, ${it.width} × ${it.height})`);
    this.items.push(it); return it;
  }
  /** Höhe eines Textes in Grundschrift, geschätzt und an abgen gemessen: je Zeile 0,56 × Schriftgröße mm, Zeichenbreite 0,165 × Schriftgröße mm */
  static hoehe(text, w, size = 16) {
    const zeilen = String(text).replace(/\*\*/g, '').split('\n').reduce((n, z) => n + Math.max(1, Math.ceil(z.length * size * 0.165 / w)), 0);
    return zeilen * size * 0.56 + 1.5;
  }
  text(x, y, w, h, text, o = {}) {
    if (h == null || h < Seite.hoehe(text, w, o.size || 16)) h = Math.max(h || 0, Seite.hoehe(text, w, o.size || 16));
    return this.feld({ type: 'text', x, y, width: w, height: h, fontSize: o.size || 16, ...(o.align ? { align: o.align } : {}), ...(o.font ? { font: { family: o.font } } : {}),
      content: doc(text, o), effects: [] });
  }
  titel(y, text, o = {}) { return this.text(0, y, BREITE, 14, text, { size: o.size || 24, farbe: FARBE.blau }); }
  /** Arbeitsanweisung mit Piktogramm (abgen: pictogram, Symbole aus Teil 2 der Anleitung) */
  anweisung(x, y, w, symbol, text, o = {}) {
    this.feld({ type: 'pictogram', x, y, width: 11, height: 11, symbol, color: FARBE.blau });
    const t = this.text(x + 13, y + 0.5, w - 13, o.h || null, text, { size: o.size || 16 });
    t.unten = y + Math.max(11, t.height + 0.5);
    return t;
  }
  /** Bild; spec beschreibt, was tools/heft/bilder.js zeichnet. Höhe aus dem Seitenverhältnis, wenn nicht angegeben. */
  bild(x, y, spec, o = {}) {
    const b = this.ctx.bild(spec);
    let w = o.w, h = o.h;
    if (w == null && h == null) w = 40;
    const verh = b && b.w && b.h ? b.w / b.h : 1;
    if (w == null) w = h * verh; else if (h == null) h = w / verh;
    if (o.maxW && w > o.maxW) { w = o.maxW; h = w / verh; }
    if (!b) return { x, y, width: w, height: h };
    return this.feld({ type: 'image', x, y, width: w, height: h, assetId: b.id, crop: { top: 0, right: 0, bottom: 0, left: 0 },
      flip: { horizontal: false, vertical: false }, whiteToTransparent: false, opacity: 1, style: 'color' });
  }
  /** Lösung zum Eintragen: auf dem Arbeitsblatt leer (Linie oder Kasten), auf dem Lösungsblatt rot */
  loesung(x, y, w, h, antwort, o = {}) {
    return this.feld({ type: 'solutionText', x, y, width: w, height: h, answer: String(antwort), frame: o.frame || 'underline', equalWidthOnPage: false,
      fontSize: o.size || 16 });
  }
  /** Text, der nur im Lösungsheft steht (Marke solution: erscheint nur auf dem Lösungsblatt) */
  hinweisLoesung(x, y, w, h, text, o = {}) {
    if (!this.loes) return null;
    const d = doc(text, o);
    for (const p of d.content) for (const t of p.content) t.marks = (t.marks || []).concat([{ type: 'solution' }]);
    return this.feld({ type: 'text', x, y, width: w, height: h, fontSize: o.size || 13, content: d, effects: [] });
  }
  rechteck(x, y, w, h, o = {}) {
    return this.feld({ type: 'shape', kind: o.rund === false ? 'rect' : 'roundRect', x, y, width: w, height: h,
      stroke: { color: o.farbe || FARBE.linie, weight: o.stark || 0.5, dash: o.strich || 'solid', startCap: 'none', endCap: 'none' },
      fill: o.fuellung ? { kind: 'solid', color: o.fuellung } : { kind: 'none' }, params: o.rund === false ? {} : { radius: o.radius || 2.5 } });
  }
  /** n leere Karten zum Hineinzeichnen (gleiche Form wie die Befehlskarten der App) */
  karten(x, y, n, o = {}) {
    const g = o.groesse || 17, a = o.abstand || 2.5, aus = [];
    for (let i = 0; i < n; i++) aus.push(this.rechteck(x + i * (g + a), y, g, g, { farbe: FARBE.blau, stark: 0.6, radius: 2.5 }));
    return { breite: n * g + (n - 1) * a, hoehe: g };
  }
  /** leere Wiederholung: Klammer mit „___-mal“ und n leeren Karten darin */
  klammer(x, y, n, o = {}) {
    const g = o.groesse || 17, a = 2.5, kopf = 16, w = kopf + n * (g + a) + a + 3, h = g + 6;
    this.rechteck(x, y, w, h, { farbe: FARBE.orange, fuellung: FARBE.orange, radius: 3 });
    this.rechteck(x + kopf, y + 3, w - kopf - 3, g, { farbe: '#ffffff', fuellung: '#ffffff', radius: 2 });
    this.text(x + 1, y + 2.5, kopf - 1.5, 7, '⟳', { size: 16, align: 'center', farbe: '#ffffff' });
    this.rechteck(x + 2.5, y + h - 10, kopf - 5, 7.5, { farbe: '#ffffff', fuellung: '#ffffff', radius: 1.5 });
    for (let i = 0; i < n; i++) this.rechteck(x + kopf + a + i * (g + a), y + 3, g, g, { farbe: FARBE.blau, stark: 0.6, radius: 2.5 });
    return { breite: w, hoehe: h };
  }
  /** Linien zum Schreiben (abgen: linedText, grade 2 = Vierlinien 10 mm) */
  linien(x, y, w, h, grade = 2) {
    return this.feld({ type: 'linedText', x, y, width: w, height: h, grade, lineHeightPercent: 100, ratio: '1:1:1', highlightMainRow: false, rowGap: grade === 1 ? 6 : 5 });
  }
  /** Lernweg-Zeichen (lila Eule, graue Eule, Fuchs) mit Namen */
  lernweg(x, y, lp, breite = 40) {
    const fig = { F: 'eule-lila', S: 'eule-grau', Fuchs: 'fuchs' }[lp];
    this.bild(x, y, { typ: 'datei', pfad: 'assets/svg/' + fig + '.svg' }, { h: 13 });
    return this.text(x + 16, y + 2, breite, 9, this.ctx.T('lp.' + lp), { size: 13, farbe: FARBE.grau });
  }
  /** Form aus abgen (ellipse, polygon mit params.sides, diamond, star …), z. B. für Dinge der Sortiermaschine */
  form(kind, x, y, w, h, o = {}) {
    return this.feld({ type: 'shape', kind, x, y, width: w, height: h,
      stroke: { color: o.farbe || FARBE.text, weight: o.stark || 0.5, dash: o.strich || 'solid', startCap: 'none', endCap: 'none' },
      fill: o.fuellung ? { kind: 'solid', color: o.fuellung } : { kind: 'none' }, params: o.params || {} });
  }
  /** Tabelle aus Rechtecken: spalten = Breiten in mm, zeilen = Anzahl, h = Zeilenhöhe; kopf = Texte der ersten Zeile (fett/farbig) */
  tabelle(x, y, spalten, zeilen, h, kopf, o = {}) {
    let cx = x;
    spalten.forEach((w, i) => {
      for (let r = 0; r < zeilen; r++) this.rechteck(cx, y + r * h, w, h, { farbe: '#8d969c', rund: false, stark: 0.4, ...(r === 0 && kopf ? { fuellung: FARBE.hell } : {}) });
      if (kopf && kopf[i]) this.text(cx + 1.5, y + 1, w - 3, h - 2, kopf[i], { size: o.size || 13, farbe: FARBE.blau });
      cx += w;
    });
    return { unten: y + zeilen * h, spalteX: i => x + spalten.slice(0, i).reduce((a, b) => a + b, 0) };
  }
  trenner(y) { return this.rechteck(0, y, BREITE, 0.4, { farbe: '#c9d1d8', fuellung: '#c9d1d8', rund: false, stark: 0.01 }); }
}

module.exports = { Seite, doc, absatz, BREITE, HOEHE, KOPF, FARBE };
