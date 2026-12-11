/* pixel.js – die Leitfigur Pixel, ein Käfer in Draufsicht (CODING_LERNAPPS.md 5.3). Selbst gezeichnetes SVG, CC0.
   Blickrichtung eindeutig: dunkler Kopf mit Augen und Fühlern mit gelben Spitzen zeigt nach vorn.
   Vier Zustände: ruhig, laeuft (Beine wechseln, als CSS-Animation), freut (Augen lachen, Funken), stutzt (große Augen, Fühler geknickt).
   Vier Richtungen: oben, rechts, unten, links (Drehung um die Mitte).
   LA.Pixel.inner(zustand, animiert)  → SVG-Inhalt (ohne <svg>), Blick nach oben, Koordinaten -55 … 55
   LA.Pixel.svg(zustand, { richtung, groesse, label }) → vollständiges <svg> als Text
   tools/pixel_svg.js schreibt daraus die 16 Dateien assets/svg/pixel/pixel_<zustand>_<richtung>.svg (für Heft und Handbuch). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const ZUSTAENDE = ['ruhig', 'laeuft', 'freut', 'stutzt'];
  const RICHTUNGEN = ['oben', 'rechts', 'unten', 'links'];
  const WINKEL = { oben: 0, rechts: 90, unten: 180, links: 270 };
  const F = { koerper: '#3a9a5e', rand: '#1f5e3a', dunkel: '#26302b', gelb: '#f2b134', weiss: '#ffffff' };

  const linien = (d, farbe, breite) => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const spiegeln = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => `${-x} ${y}`);
  const paar = d => d + ' ' + spiegeln(d);

  const BEINE_A = 'M-21 -4 L-34 -13 M-24 10 L-38 9 M-21 24 L-33 35';
  const BEINE_B = 'M-21 -4 L-36 -5 M-24 10 L-36 20 M-21 24 L-29 39';
  const beine = (d, extra) => `<g class="px-beine${extra ? ' ' + extra : ''}">${linien(paar(d), F.dunkel, 4.5)}</g>`;

  /** animiert: „laeuft“ mit zwei Beinstellungen, die CSS im Wechsel zeigt (grid.css); sonst eine feste Laufstellung (Datei, Heft). */
  function inner(zustand, animiert) {
    const z = ZUSTAENDE.includes(zustand) ? zustand : 'ruhig';
    const out = [];
    if (z === 'laeuft' && animiert) out.push(beine(BEINE_A, 'px-a'), beine(BEINE_B, 'px-b'));
    else if (z === 'laeuft') out.push(beine(BEINE_B));
    else out.push(beine(z === 'stutzt' ? 'M-21 -4 L-32 -16 M-24 10 L-38 6 M-21 24 L-35 31' : BEINE_A));
    // Fühler (zeigen nach vorn)
    const fuehler = z === 'freut' ? 'M-5 -32 Q-7 -46 -15 -49' : z === 'stutzt' ? 'M-5 -32 L-12 -40 L-18 -38' : 'M-5 -32 Q-9 -42 -15 -47';
    const spitze = z === 'freut' ? [-15, -49] : z === 'stutzt' ? [-18, -38] : [-15, -47];
    out.push(linien(paar(fuehler), F.dunkel, 3.5),
      `<circle cx="${spitze[0]}" cy="${spitze[1]}" r="4" fill="${F.gelb}" stroke="${F.dunkel}" stroke-width="1.5"/>`,
      `<circle cx="${-spitze[0]}" cy="${spitze[1]}" r="4" fill="${F.gelb}" stroke="${F.dunkel}" stroke-width="1.5"/>`);
    // Körper mit Flügeldecken und Punkten
    out.push(`<ellipse cx="0" cy="11" rx="24" ry="28" fill="${F.koerper}" stroke="${F.rand}" stroke-width="3"/>`,
      linien('M0 -13 V38', F.rand, 3),
      `<circle cx="-11" cy="5" r="5" fill="${F.rand}"/><circle cx="11" cy="19" r="5" fill="${F.rand}"/><circle cx="-10" cy="26" r="3.8" fill="${F.rand}"/><circle cx="10" cy="1" r="3.8" fill="${F.rand}"/>`);
    // Kopf mit Augen (vorn)
    out.push(`<circle cx="0" cy="-21" r="13.5" fill="${F.dunkel}"/>`);
    if (z === 'freut') out.push(linien('M-10 -25 Q-6 -31 -2 -25 M2 -25 Q6 -31 10 -25', F.weiss, 2.8));
    else if (z === 'stutzt') out.push(`<circle cx="-6" cy="-25" r="5.5" fill="${F.weiss}"/><circle cx="6" cy="-25" r="5.5" fill="${F.weiss}"/><circle cx="-6" cy="-25" r="1.8" fill="${F.dunkel}"/><circle cx="6" cy="-25" r="1.8" fill="${F.dunkel}"/>`);
    else out.push(`<circle cx="-6" cy="-25" r="4.3" fill="${F.weiss}"/><circle cx="6" cy="-25" r="4.3" fill="${F.weiss}"/><circle cx="-6" cy="-27" r="2.1" fill="${F.dunkel}"/><circle cx="6" cy="-27" r="2.1" fill="${F.dunkel}"/>`);
    if (z === 'freut') out.push(`<g class="px-funken" fill="${F.gelb}" stroke="${F.dunkel}" stroke-width="1"><path d="M-33 -30 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3z"/><path d="M33 -30 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3z"/></g>`);
    if (z === 'stutzt') out.push(`<g class="px-schreck">${linien('M-24 -36 L-30 -42 M-20 -41 L-23 -48 M24 -36 L30 -42 M20 -41 L23 -48', F.gelb, 3)}</g>`);
    return out.join('');
  }

  function svg(zustand, opts) {
    const o = Object.assign({ richtung: 'oben', groesse: 64, label: 'Pixel' }, opts);
    const w = WINKEL[o.richtung] || 0;
    const label = String(o.label).replace(/[<&"]/g, c => ({ '<': '&lt;', '&': '&amp;', '"': '&quot;' })[c]);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-55 -55 110 110" width="${o.groesse}" height="${o.groesse}" role="img" aria-label="${label}">` +
      `<g class="px px-${ZUSTAENDE.includes(zustand) ? zustand : 'ruhig'}" transform="rotate(${w})">${inner(zustand)}</g></svg>`;
  }

  LA.Pixel = { ZUSTAENDE, RICHTUNGEN, WINKEL, FARBEN: F, inner, svg };
})(typeof window !== 'undefined' ? window : globalThis);
