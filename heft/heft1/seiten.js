/* seiten.js – Seitenplan Heft 1 (Module 0 bis 3, ab Klasse 2), freigegeben 2026-12-12 (README: Auftrag 9).
   Jede Seite: id, modul, typ, ichkann (Text-Schlüssel), standards, apps (Übungsformen, mit denen die Seite verbunden ist)
   und bau(s, ctx): legt die Felder an (tools/heft/layout.js). s.loes ist im Lösungsheft wahr.
   Kindertexte stehen in texts.json, Aufgaben (Welt, Programm, Lösung) in heft/aufgaben.json. */
'use strict';
const { BREITE, KOPF, FARBE } = require('../../tools/heft/layout.js');

const STD = {
  0: ['GI-I2-K2', 'MKR-6.2', 'GI-P5'],
  1: ['GI-I2-K2', 'LP-SU-SEQ', 'MKR-6.3', 'LP-M-WEG'],
  2: ['GI-I2-K4', 'GI-P2', 'MKR-6.3'],
  3: ['GI-I2-K4', 'MKR-6.2']
};
const ZELLE = 11;                                   // mm je Rasterfeld im Heft (Platz zum Hineinmalen)

/* ------------------------------------------------------------ Bausteine */
/** Rasterwelt einer Aufgabe; im Lösungsheft mit Weg bzw. Malspur und Pixel am Ende */
function welt(s, x, y, id, o = {}) {
  const t = s.ctx.aufgabe(id), w = (o.zelle || ZELLE) * t.welt.b;
  return s.bild(x, y, { typ: 'welt', aufgabe: id, loesung: s.loes && o.loesung !== false }, { w });
}
function prog(s, x, y, id, key, o = {}) { return s.bild(x, y, { typ: 'prog', aufgabe: id, key }, { h: o.h || 15, maxW: o.maxW }); }
/** Programm zum Schreiben: Heft leere Karten, Lösungsheft das Programm der Lösung */
function schreibfeld(s, x, y, id, n, o = {}) {
  if (s.loes) return prog(s, x, y, id, 'loesung', { h: o.h || 15, maxW: o.maxW || BREITE - x });
  return o.klammer ? klammerVorlage(s, x, y, o.klammer) : s.karten(x, y, n, { groesse: o.groesse || 15 });
}
/** Vorlage aus Karten und Klammern, z. B. [1, {k: 4}] = eine Karte, dann eine Klammer mit vier Karten; {k: [{k: 2}, 2]} = verschachtelt */
function klammerVorlage(s, x, y, teile, g = 13) {
  let cx = x;
  const breite = t => (typeof t === 'number' ? t * (g + 2) : 16 + inhalt(t.k) + 5), inhalt = l => [].concat(l).reduce((a, t) => a + breite(t), 0);
  const tiefe = t => (typeof t === 'number' ? 0 : 1 + Math.max(0, ...[].concat(t.k).map(tiefe)));
  const zeichne = (t, x0, y0, h) => {
    if (typeof t === 'number') { for (let i = 0; i < t; i++) s.rechteck(x0 + i * (g + 2), y0 + (h - g) / 2, g, g, { farbe: FARBE.blau, stark: 0.6, radius: 2.2 }); return t * (g + 2); }
    const w = 16 + inhalt(t.k) + 3;
    s.rechteck(x0, y0, w, h, { farbe: FARBE.orange, fuellung: FARBE.orange, radius: 3 });
    s.rechteck(x0 + 16, y0 + 2.5, w - 19, h - 5, { farbe: '#ffffff', fuellung: '#ffffff', radius: 2 });
    s.bild(x0 + 3.5, y0 + h / 2 - 9, { typ: 'symbolBlock', name: 'wiederhole', farbe: '#ffffff' }, { w: 8, h: 8 });
    s.rechteck(x0 + 2.5, y0 + h / 2, 11, 7, { farbe: '#ffffff', fuellung: '#ffffff', radius: 1.5 });
    let ix = x0 + 17.5;
    for (const u of [].concat(t.k)) ix += zeichne(u, ix, y0 + 2.5 + (typeof u === 'number' ? 0 : 0), h - 5) + (typeof u === 'number' ? 0 : 2);
    return w + 2;
  };
  for (const t of teile) { const h = g + 5 + 5 * tiefe(t); cx += zeichne(t, cx, y, Math.max(h, g)); }
  return { breite: cx - x };
}
function reihe(s, x, y, ids, ablauf, o = {}) {                       // Bilder eines Ablaufs mit Kästchen für die Zahl
  const w = o.w || 32, info = s.ctx.info('m0.' + ablauf.id);
  ids.forEach((id, i) => {
    const bx = x + i * (w + 4), bh = w - 10;
    s.rechteck(bx, y, w, bh + 30, { farbe: '#c9d1d8' });
    s.bild(bx + 5, y + 2, { typ: 'symbol', name: info.symbole[id] }, { w: bh, h: bh });
    if (o.texte) s.text(bx + 1, y + bh + 2, w - 2, 12, s.ctx.A(ablauf.ab + '.' + id), { size: 9, align: 'center' });
    if (o.zahlen) s.loesung(bx + w / 2 - 7, y + bh + 15, 14, 12, String(o.zahlen[i]), { frame: 'box', size: 16 });
  });
}
function spielanleitung(s, y, keySpiel, keyMaterial) {
  s.anweisung(0, y, BREITE, 'partner', s.ctx.T(keyMaterial), { h: 12 });
  s.rechteck(0, y + 15, BREITE, 62, { fuellung: FARBE.hell, farbe: FARBE.hell });
  s.text(4, y + 18, BREITE - 8, 58, s.ctx.T(keySpiel), { size: 15 });
  return y + 81;
}
function tablet(s, app, modi) {
  let y = KOPF + 16;
  y = s.anweisung(0, y, BREITE, 'tablet', s.ctx.T('tablet.text')).unten + 5;
  modi.forEach(([modus, profil], i) => {
    const x = (i % 2) * 92, yy = y + Math.floor(i / 2) * 64;
    s.rechteck(x, yy, 88, 60, { farbe: '#c9d1d8' });
    s.bild(x + 4, yy + 4, { typ: 'qr', app, modus, profil }, { w: 40, h: 40 });
    s.text(x + 47, yy + 6, 38, 30, s.ctx.T('qr.' + app + '.' + modus), { size: 15 });
    if (profil) s.lernweg(x + 47, yy + 30, profil, 24);
    s.rechteck(x + 6, yy + 47, 8, 8, { farbe: FARBE.blau, stark: 0.6, radius: 1 });
    s.text(x + 16, yy + 47, 40, 8, s.ctx.T('fertig'), { size: 13, farbe: FARBE.grau });
  });
}
function rueckblick(s, n) {
  s.titel(KOPF, s.ctx.T('rueckblick.titel'));
  s.text(0, KOPF + 16, BREITE, 10, s.ctx.T('rueckblick.text'), { size: 15 });
  s.bild(140, KOPF + 30, { typ: 'pixel', datei: 'pixel_freut_unten' }, { w: 36 });
  s.text(0, KOPF + 34, 130, 10, s.ctx.T('rueckblick.spass'), { size: 15 });
  s.linien(0, KOPF + 46, 130, 45, 2);
  s.rechteck(0, KOPF + 96, BREITE, 90, { farbe: '#c9d1d8' });                    // Platz zum Malen
  s.fuss = [1, 2, 3, 4].map(i => s.ctx.T('s' + n + '.ich.' + i));
}
const R = { o: 'oben', u: 'unten', l: 'links', r: 'rechts' };
/** Kästchen zum Ankreuzen: das richtige ist ein Lösungsfeld (im Lösungsheft mit X), die anderen bleiben leer */
function kreuz(s, x, y, richtig) {
  if (richtig) return s.loesung(x, y, 14, 10, 'X', { frame: 'box', size: 12 });
  return s.rechteck(x + 2, y, 10, 10, { farbe: '#1a1a1a', stark: 0.3, rund: false });
}

/* ------------------------------------------------------------ Seiten */
const S = [];
const seite = (n, modul, typ, ichkann, apps, bau, o = {}) => S.push(Object.assign({ id: 's' + n, nr: n, modul, typ, ichkann, apps, bau, standards: modul == null ? [] : STD[modul] }, o));

seite(1, null, 'deckblatt', null, [], (s, c) => {
  s.text(0, 20, BREITE, 30, c.T('s1.titel'), { size: 60, align: 'center', farbe: FARBE.blau });
  s.text(0, 50, BREITE, 14, c.T('s1.untertitel'), { size: 26, align: 'center' });
  s.bild(45, 75, { typ: 'pixel', datei: 'pixel_freut_rechts' }, { w: 90 });
  s.text(0, 178, BREITE, 10, c.T('s1.inhalt'), { size: 16, align: 'center', farbe: FARBE.grau });
  s.text(20, 205, 30, 10, c.T('name'), { size: 18 }); s.linien(50, 203, 110, 12, 4);
  s.text(20, 225, 30, 10, c.T('klasse'), { size: 18 }); s.linien(50, 223, 40, 12, 4);
}, { kopf: false });

seite(2, null, 'anleitung', null, [], (s, c) => {
  s.titel(4, c.T('s2.titel'));
  s.text(0, 20, BREITE, 22, c.T('s2.lp'), { size: 15 });
  ['F', 'S', 'Fuchs'].forEach((lp, i) => { s.lernweg(i * 60, 46, lp); s.text(i * 60 + 16, 54, 42, 8, c.T('s2.lp.' + lp), { size: 12, farbe: FARBE.grau }); });
  s.trenner(68);
  s.bild(0, 74, { typ: 'datei', pfad: 'assets/svg/icons/qr.svg' }, { w: 14, h: 14 });
  s.text(18, 75, BREITE - 18, 16, c.T('s2.tablet'), { size: 15 });
  s.trenner(96);
  s.text(0, 102, BREITE - 60, 22, c.T('s2.rueckblick'), { size: 15 });
  s.bild(BREITE - 50, 100, { typ: 'datei', pfad: 'heft/grafik/smileys.svg' }, { w: 50 });
  s.trenner(128);
  s.text(0, 134, BREITE, 10, c.T('s2.zeichen'), { size: 15 });
  ['write', 'paint', 'encircle', 'tick', 'partner', 'tablet'].forEach((z, i) => {
    const x = (i % 3) * 60, y = 148 + Math.floor(i / 3) * 18;
    s.feld({ type: 'pictogram', x, y, width: 12, height: 12, symbol: z, color: FARBE.blau });
    s.text(x + 15, y + 2, 42, 9, c.T('s2.z.' + z), { size: 14 });
  });
}, { kopf: false });

seite(3, null, 'befehle', null, [], (s, c) => {
  s.titel(4, c.T('s3.titel'));
  s.bild(0, 20, { typ: 'pixel', datei: 'pixel_ruhig_rechts' }, { w: 30 });
  s.text(34, 22, BREITE - 34, 24, c.T('s3.intro'), { size: 15 });
  const zeile = (y, karte, key, h = 15) => { const b = s.bild(0, y, karte, { h }); s.text(Math.max(b.width, 22) + 6, y + 1, BREITE - Math.max(b.width, 22) - 6, h + 4, c.T(key), { size: 14 }); };
  zeile(54, { typ: 'karte', programm: [] }, 's3.start');
  zeile(76, { typ: 'karte', bloecke: [{ b: 'gehenach', r: 'oben' }, { b: 'gehenach', r: 'rechts' }, { b: 'gehenach', r: 'unten' }, { b: 'gehenach', r: 'links' }] }, 's3.pfeil');
  zeile(98, { typ: 'karte', bloecke: [{ b: 'gehenach', r: 'rechts', n: 3 }] }, 's3.pfeilZahl');
  zeile(120, { typ: 'karte', bloecke: [{ b: 'gehe', n: 1 }] }, 's3.sicht');
  zeile(142, { typ: 'karte', bloecke: [{ b: 'drehe', r: 'links' }, { b: 'drehe', r: 'rechts' }] }, 's3.drehen');
  zeile(166, { typ: 'karte', bloecke: [{ b: 'wiederhole', n: 3, tue: [{ b: 'gehenach', r: 'rechts', n: 1 }, { b: 'gehenach', r: 'oben', n: 1 }] }] }, 's3.wiederholung', 18);
}, { kopf: false });

/* ---------------- Modul 0: Abläufe im Alltag */
seite(4, 0, 'einstieg', 's4.ichkann', [{ app: 'a1_alltag', modus: 'anleitung' }], (s, c) => {
  s.titel(KOPF, c.T('s4.titel'));
  const y = spielanleitung(s, KOPF + 15, 's4.spiel', 's4.material');
  const t = c.aufgabe('m0.einstieg');
  t.gezeigt.forEach((id, i) => s.bild(10 + i * 42, y, { typ: 'symbol', name: c.info('m0.einstieg').symbole[id] }, { w: 30, h: 30 }));
  s.anweisung(0, y + 38, BREITE, 'write', c.T('s4.aufgabe'));
  s.linien(0, y + 52, BREITE, 45, 2);
});

seite(5, 0, 'entdecken', 's5.ichkann', [{ app: 'a1_alltag', modus: 'ordnen' }], (s, c) => {
  s.titel(KOPF, c.T('s5.titel'));
  const a = c.aufgabe('m0.ordnen.blume'), b = c.aufgabe('m0.ordnen.zaehne');
  s.anweisung(0, KOPF + 16, BREITE, 'write', c.T('s5.a'));
  reihe(s, 6, KOPF + 32, a.gezeigt, { id: 'ordnen.blume', ab: 'ab.blume' }, { w: 38, zahlen: a.gezeigt.map(x => a.loesung.indexOf(x) + 1), texte: true });
  s.anweisung(0, KOPF + 100, BREITE, 'write', c.T('s5.b'));
  reihe(s, 2, KOPF + 116, b.gezeigt, { id: 'ordnen.zaehne', ab: 'ab.zaehne' }, { w: 32, zahlen: b.gezeigt.map(x => b.loesung.indexOf(x) + 1), texte: true });
  const auch = c.info('m0.ordnen.zaehne').auchRichtig.map(f => f.map(id => c.A('ab.zaehne.' + id)).join(' → '));
  s.hinweisLoesung(0, KOPF + 172, BREITE, 40, c.T('auchRichtig', { folgen: '\n' + auch.join('\n') }), { size: 12 });
});

seite(6, 0, 'ueben', 's6.ichkann', [{ app: 'a1_alltag', modus: 'ordnen' }, { app: 'a1_alltag', modus: 'fehlt' }, { app: 'a1_alltag', modus: 'anleitung' }], (s, c) => {
  s.titel(KOPF, c.T('s6.titel'));
  const k = c.aufgabe('m0.ordnen.kakao'), f = c.aufgabe('m0.fehlt.brief'), a = c.aufgabe('m0.anleitung.kuchen');
  let y = KOPF + 15;
  s.lernweg(0, y, 'F'); s.text(50, y + 1, BREITE - 50, null, c.T('s6.F'), { size: 14 });
  reihe(s, 10, y + 18, k.gezeigt, { id: 'ordnen.kakao', ab: 'ab.kakao' }, { w: 28, zahlen: k.gezeigt.map(x => k.loesung.indexOf(x) + 1), texte: true });
  y += 70; s.trenner(y - 3);
  s.lernweg(0, y, 'S'); s.text(50, y + 1, BREITE - 50, null, c.T('s6.S'), { size: 14 });
  const inf = c.info('m0.fehlt.brief');
  f.gezeigt.forEach((id, i) => {
    const x = 6 + i * 30;
    if (id == null) { s.rechteck(x, y + 18, 26, 26, { farbe: FARBE.orange, strich: 'dashed', stark: 0.8 }); s.text(x, y + 24, 26, null, '?', { size: 20, align: 'center', farbe: FARBE.orange }); }
    else s.bild(x + 1, y + 19, { typ: 'symbol', name: inf.symbole[id] }, { w: 24, h: 24 });
  });
  f.auswahl.forEach((x, i) => {
    const bx = 126 + (i % 3) * 18;
    s.bild(bx, y + 18, { typ: 'symbol', name: inf.auswahlSymbole[x] }, { w: 15, h: 15 });
    kreuz(s, bx + 0.5, y + 35, x === f.loesung);
  });
  y += 50; s.trenner(y - 3);
  s.lernweg(0, y, 'Fuchs'); s.text(50, y + 1, BREITE - 50, null, c.T('s6.Fuchs'), { size: 14 });
  a.gezeigt.forEach((id, i) => {
    const yy = y + 15 + i * 18.5;
    s.bild(4, yy, { typ: 'symbol', name: c.info('m0.anleitung.kuchen').symbole[id] }, { w: 15, h: 15 });
    s.loesung(24, yy + 3, BREITE - 24, 12, c.A('ab.kuchen.' + id) + '.', { size: 14 });
  });
});

seite(7, 0, 'tablet', 's7.ichkann', [{ app: 'a1_alltag', modus: 'ordnen' }, { app: 'a1_alltag', modus: 'fehlt' }, { app: 'a1_alltag', modus: 'befolgen' }, { app: 'a1_alltag', modus: 'anleitung' }], (s, c) => {
  s.titel(KOPF, c.T('s7.titel'));
  tablet(s, 'a1_alltag', [['ordnen'], ['fehlt'], ['befolgen'], ['anleitung']]);
});

seite(8, 0, 'knobel', 's8.ichkann', [{ app: 'a1_alltag', modus: 'befolgen' }, { app: 'a1_alltag', modus: 'anleitung' }], (s, c) => {
  s.titel(KOPF, c.T('s8.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'read', c.T('s8.a'));
  const legebild = (x, y, folge, buchst) => {
    s.text(x, y + 9, 8, 10, buchst, { size: 18, farbe: FARBE.blau });
    folge.forEach((sym, i) => { s.rechteck(x + 10 + i * 26, y, 24, 24, { farbe: '#c9d1d8', rund: false }); if (sym) s.bild(x + 12 + i * 26, y + 2, { typ: 'symbol', name: sym }, { w: 20, h: 20 }); });
  };
  legebild(0, KOPF + 34, ['apfel', 'becher', null], 'A');
  legebild(92, KOPF + 34, [null, 'becher', 'apfel'], 'B');
  s.anweisung(0, KOPF + 66, BREITE, 'write', c.T('s8.a2'));
  s.linien(0, KOPF + 80, BREITE, 30, 2);
  s.hinweisLoesung(0, KOPF + 112, BREITE, 8, c.T('s8.a.loesung'), { size: 13 });
  s.trenner(KOPF + 124);
  s.anweisung(0, KOPF + 130, BREITE, 'paint', c.T('s8.b'));
  s.text(4, KOPF + 145, BREITE - 4, 30, c.T('s8.b.anleitung'), { size: 15 });
  ['apfel', 'brot', 'becher'].forEach((sym, i) => {
    s.rechteck(30 + i * 42, KOPF + 180, 40, 40, { farbe: '#8d969c', rund: false });
    if (s.loes) s.bild(34 + i * 42, KOPF + 184, { typ: 'symbol', name: sym }, { w: 32, h: 32 });
  });
});

seite(9, 0, 'rueckblick', null, [], (s) => rueckblick(s, 9));

/* ---------------- Modul 1: Befehl und Reihenfolge */
seite(10, 1, 'einstieg', 's10.ichkann', [{ app: 'r1_wege', modus: 'partner' }], (s, c) => {
  s.titel(KOPF, c.T('s10.titel'));
  const y = spielanleitung(s, KOPF + 15, 's10.spiel', 's10.material');
  s.text(0, y, BREITE, 10, c.T('s10.beispiel'), { size: 15 });
  welt(s, 0, y + 12, 'm1.einstieg', { loesung: false });
  prog(s, 56, y + 24, 'm1.einstieg', 'loesung', { h: 16 });
});

seite(11, 1, 'entdecken', 's11.ichkann', [{ app: 'r1_wege', modus: 'ankommen' }], (s, c) => {
  s.titel(KOPF, c.T('s11.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'paint', c.T('s11.anweisung'));
  let y = KOPF + 34;
  for (const id of ['m1.ankommen.1', 'm1.ankommen.2', 'm1.ankommen.3']) {
    const b = welt(s, 0, y, id);
    prog(s, b.width + 8, y + 4, id, 'programm', { h: 15 });
    y += b.height + 9;
  }
});

seite(12, 1, 'entdecken', 's12.ichkann', [{ app: 'r1_wege', modus: 'ankommen' }], (s, c) => {
  s.titel(KOPF, c.T('s12.titel'));
  s.rechteck(0, KOPF + 14, BREITE, 22, { fuellung: FARBE.hell, farbe: FARBE.hell });
  s.text(3, KOPF + 16, BREITE - 6, 20, c.T('s12.intro'), { size: 14 });
  s.anweisung(0, KOPF + 40, BREITE, 'paint', c.T('s12.a'));
  ['m1.sicht.1', 'm1.sicht.2', 'm1.sicht.3'].forEach((id, i) => {
    const x = i * 61;
    welt(s, x, KOPF + 55, id, { zelle: 11 });
    prog(s, x + 35, KOPF + 61, id, 'programm', { h: 13 });
  });
  s.trenner(KOPF + 97);
  s.anweisung(0, KOPF + 101, BREITE, 'paint', c.T('s12.b'));
  const b = welt(s, 0, KOPF + 116, 'm1.sicht.weg', { zelle: 13 });
  prog(s, b.width + 8, KOPF + 120, 'm1.sicht.weg', 'programm', { h: 16, maxW: BREITE - b.width - 8 });
});

seite(13, 1, 'ueben', 's13.ichkann', [{ app: 'r1_wege', modus: 'legen' }, { app: 'r1_wege', modus: 'welches' }], (s, c) => {
  s.titel(KOPF, c.T('s13.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'write', c.T('s13.anweisung'));
  let y = KOPF + 29;
  for (const [lp, id, n] of [['F', 'm1.schreiben.F', 3], ['S', 'm1.schreiben.S', 5], ['Fuchs', 'm1.schreiben.Fuchs', 5]]) {
    s.lernweg(0, y, lp);
    if (lp === 'Fuchs') s.text(50, y, BREITE - 50, null, c.T('s13.Fuchs'), { size: 12 });
    const b = welt(s, 0, y + 15, id, { zelle: 10, loesung: true });
    schreibfeld(s, b.width + 6, y + 15 + b.height / 2 - 8, id, n);
    y += b.height + 22;
  }
  s.hinweisLoesung(0, y - 4, BREITE, 8, c.T('andereWege'), { size: 12 });
});

seite(14, 1, 'tablet', 's14.ichkann', ['ankommen', 'welches', 'legen', 'sammeln', 'kurz', 'partner'].map(modus => ({ app: 'r1_wege', modus })), (s, c) => {
  s.titel(KOPF, c.T('s14.titel'));
  tablet(s, 'r1_wege', [['ankommen'], ['welches'], ['legen'], ['sammeln'], ['kurz', 'Fuchs'], ['partner']]);
});

seite(15, 1, 'knobel', 's15.ichkann', [{ app: 'r1_wege', modus: 'sammeln' }, { app: 'r1_wege', modus: 'kurz' }], (s, c) => {
  s.titel(KOPF, c.T('s15.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'write', c.T('s15.a'));
  const a = welt(s, 0, KOPF + 29, 'm1.sammeln', { zelle: 10 });
  schreibfeld(s, a.width + 6, KOPF + 45, 'm1.sammeln', 6, { groesse: 13.5 });
  s.trenner(KOPF + 86);
  s.anweisung(0, KOPF + 89, BREITE, 'think', c.T('s15.b'));
  const b = welt(s, 0, KOPF + 110, 'm1.kurz', { zelle: 13 });
  s.loesung(b.width + 10, KOPF + 130, 16, 12, String(c.info('m1.kurz').kuerzester), { frame: 'box', size: 18 });
  s.text(b.width + 30, KOPF + 131, 40, 10, c.T('s15.b.antwort'), { size: 16 });
  if (s.loes) prog(s, 0, KOPF + 166, 'm1.kurz', 'loesung', { h: 13, maxW: BREITE });
  s.hinweisLoesung(0, KOPF + 182, BREITE, 8, c.T('andereWege'), { size: 12 });
});

seite(16, 1, 'rueckblick', null, [], (s) => rueckblick(s, 16));

/* ---------------- Modul 2: Fehler suchen */
seite(17, 2, 'einstieg', 's17.ichkann', [{ app: 'r2_fehlersuche', modus: 'zeigen' }], (s, c) => {
  s.titel(KOPF, c.T('s17.titel'));
  const y = spielanleitung(s, KOPF + 15, 's17.spiel', 's10.material');
  s.anweisung(0, y, BREITE, 'encircle', c.T('s17.beispiel'));
  welt(s, 0, y + 15, 'm2.einstieg');
  prog(s, 56, y + 27, 'm2.einstieg', 'programm', { h: 16 });
  if (s.loes) prog(s, 56, y + 47, 'm2.einstieg', 'loesung', { h: 16 });
});

seite(18, 2, 'entdecken', 's18.ichkann', [{ app: 'r2_fehlersuche', modus: 'laeuft' }], (s, c) => {
  s.titel(KOPF, c.T('s18.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'tick', c.T('s18.anweisung'));
  let y = KOPF + 30;
  for (const id of ['m2.laeuft.1', 'm2.laeuft.2', 'm2.laeuft.3']) {
    const b = welt(s, 0, y, id), ok = c.aufgabe(id).erwartet.amZiel, x = b.width + 8;
    prog(s, x, y + 2, id, 'programm', { h: 15 });
    kreuz(s, x, y + 24, ok); s.text(x + 16, y + 24, 16, null, c.T('s18.ja'), { size: 15 });
    kreuz(s, x + 38, y + 24, !ok); s.text(x + 54, y + 24, 20, null, c.T('s18.nein'), { size: 15 });
    y += b.height + 9;
  }
});

seite(19, 2, 'ueben', 's19.ichkann', [{ app: 'r2_fehlersuche', modus: 'zeigen' }, { app: 'r2_fehlersuche', modus: 'reparieren' }], (s, c) => {
  s.titel(KOPF, c.T('s19.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'encircle', c.T('s19.anweisung'));
  let y = KOPF + 30;
  for (const [lp, id] of [['F', 'm2.fehler.F'], ['S', 'm2.fehler.S'], ['Fuchs', 'm2.fehler.Fuchs']]) {
    s.lernweg(0, y, lp);
    const b = welt(s, 0, y + 15, id, { zelle: 10, loesung: false }), x = b.width + 6;
    prog(s, x, y + 17, id, 'programm', { h: 15 });
    if (s.loes) prog(s, x, y + 36, id, 'loesung', { h: 15 });
    y += Math.max(b.height, 40) + 22;
  }
});

seite(20, 2, 'tablet', 's20.ichkann', ['laeuft', 'zeigen', 'reparieren', 'zwei'].map(modus => ({ app: 'r2_fehlersuche', modus })), (s, c) => {
  s.titel(KOPF, c.T('s20.titel'));
  tablet(s, 'r2_fehlersuche', [['laeuft'], ['zeigen'], ['reparieren'], ['zwei', 'Fuchs']]);
});

seite(21, 2, 'knobel', 's21.ichkann', [{ app: 'r2_fehlersuche', modus: 'zwei' }], (s, c) => {
  s.titel(KOPF, c.T('s21.titel'));
  const ua = s.anweisung(0, KOPF + 14, BREITE, 'encircle', c.T('s21.a')).unten;
  const b = welt(s, 0, ua + 3, 'm2.zwei', { zelle: 10, loesung: false });
  prog(s, b.width + 6, ua + 7, 'm2.zwei', 'programm', { h: 15 });
  if (s.loes) prog(s, b.width + 6, ua + 27, 'm2.zwei', 'loesung', { h: 15 }); else s.karten(b.width + 6, ua + 27, 3, { groesse: 15 });
  s.trenner(ua + b.height + 7);
  const ub = s.anweisung(0, ua + b.height + 11, BREITE, 'partner', c.T('s21.b')).unten;
  s.bild(0, ub + 3, { typ: 'welt', name: 'leer5', welt: { b: 5, h: 5, figur: { x: 1, y: 1, r: 'oben' }, ziele: [[5, 4]] } }, { w: 55 });
  s.karten(62, ub + 18, 5, { groesse: 15 });
});

seite(22, 2, 'rueckblick', null, [], (s) => rueckblick(s, 22));

/* ---------------- Modul 3: Wiederholung */
seite(23, 3, 'einstieg', 's23.ichkann', [{ app: 'r3_wiederholung', modus: 'malt' }], (s, c) => {
  s.titel(KOPF, c.T('s23.titel'));
  const y = spielanleitung(s, KOPF + 15, 's23.spiel', 's23.material');
  const u = s.anweisung(0, y, BREITE, 'paint', c.T('s23.aufgabe')).unten;
  klammerVorlage(s, 10, u + 4, [{ k: 2 }], 22);
  s.text(0, u + 40, BREITE, 10, c.T('s24.info'), { size: 14, farbe: FARBE.grau });
});

seite(24, 3, 'entdecken', 's24.ichkann', [{ app: 'r3_wiederholung', modus: 'malt' }], (s, c) => {
  s.titel(KOPF, c.T('s24.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'paint', c.T('s24.anweisung'));
  s.text(13, KOPF + 25, BREITE - 13, 8, c.T('s24.info'), { size: 12, farbe: FARBE.grau });
  let y = KOPF + 36;
  for (const id of ['m3.malt.1', 'm3.malt.2', 'm3.malt.3']) {
    const b = welt(s, 0, y, id, { zelle: 11 });
    prog(s, b.width + 8, y + 6, id, 'programm', { h: 17, maxW: BREITE - b.width - 8 });
    y += b.height + 8;
  }
});

seite(25, 3, 'entdecken', 's25.ichkann', [{ app: 'r3_wiederholung', modus: 'muster' }, { app: 'r3_wiederholung', modus: 'kuerzer' }], (s, c) => {
  s.titel(KOPF, c.T('s25.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'encircle', c.T('s25.anweisung'));
  let y = KOPF + 34;
  for (const [id, n] of [['m3.muster.1', 2], ['m3.muster.2', 4]]) {
    const b = welt(s, 0, y, id, { zelle: 10 });
    prog(s, 0, y + b.height + 4, id, 'programm', { h: 13, maxW: BREITE });
    schreibfeld(s, b.width + 10, y + 10, id, 0, { klammer: [{ k: n }] });
    y += b.height + 30;
  }
});

seite(26, 3, 'ueben', 's26.ichkann', [{ app: 'r3_wiederholung', modus: 'baue' }], (s, c) => {
  s.titel(KOPF, c.T('s26.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'write', c.T('s26.anweisung'));
  let y = KOPF + 34;
  for (const [lp, id, k] of [['F', 'm3.baue.F', [{ k: 2 }]], ['S', 'm3.baue.S', [1, { k: 4 }]], ['Fuchs', 'm3.baue.Fuchs', [{ k: 2 }]]]) {
    s.lernweg(0, y, lp);
    const b = welt(s, 0, y + 15, id, { zelle: 9 });
    schreibfeld(s, b.width + 6, y + 15 + b.height / 2 - 9, id, 0, { klammer: k });
    y += b.height + 21;
  }
});

seite(27, 3, 'tablet', 's27.ichkann', ['malt', 'muster', 'kuerzer', 'baue', 'doppelt'].map(modus => ({ app: 'r3_wiederholung', modus })), (s, c) => {
  s.titel(KOPF, c.T('s27.titel'));
  tablet(s, 'r3_wiederholung', [['malt'], ['muster'], ['kuerzer'], ['baue'], ['doppelt', 'Fuchs']]);
});

seite(28, 3, 'knobel', 's28.ichkann', [{ app: 'r3_wiederholung', modus: 'doppelt' }], (s, c) => {
  s.titel(KOPF, c.T('s28.titel'), { size: 20 });
  s.anweisung(0, KOPF + 14, BREITE, 'paint', c.T('s28.a'));
  const a = welt(s, 0, KOPF + 28, 'm3.doppelt.malt', { zelle: 10 });
  prog(s, a.width + 6, KOPF + 36, 'm3.doppelt.malt', 'programm', { h: 15, maxW: BREITE - a.width - 6 });
  s.trenner(KOPF + 84);
  s.anweisung(0, KOPF + 88, BREITE, 'write', c.T('s28.b'));
  const b = welt(s, 0, KOPF + 108, 'm3.doppelt.baue', { zelle: 10 });
  schreibfeld(s, 0, KOPF + 152, 'm3.doppelt.baue', 0, { klammer: [{ k: [{ k: 2 }, 2] }], maxW: BREITE });
}, {});

seite(29, 3, 'rueckblick', null, [], (s) => rueckblick(s, 29));

seite(30, null, 'wortspeicher', null, [], (s, c) => {
  s.titel(4, c.T('s30.titel'));
  const W = [
    ['Befehl', { typ: 'karte', bloecke: [{ b: 'gehenach', r: 'rechts' }] }], ['Programm', { typ: 'karte', bloecke: [{ b: 'gehenach', r: 'rechts' }, { b: 'gehenach', r: 'oben' }] }],
    ['Reihenfolge', null], ['Schritt', null], ['Start', { typ: 'karte', programm: [] }], ['Ziel', { typ: 'datei', pfad: 'heft/grafik/stern.svg' }],
    ['testen', null], ['Fehler suchen', null], ['Wiederholung', { typ: 'karte', bloecke: [{ b: 'wiederhole', n: 2, tue: [{ b: 'gehe', n: 1 }] }] }]
  ];
  W.forEach(([wort, b], i) => {
    const y = 22 + i * 26;
    s.text(0, y, 50, 10, '**' + wort + '**', { size: 17 });
    s.text(0, y + 9, b ? 120 : BREITE, 14, c.T('w.' + wort), { size: 13 });
    if (b) s.bild(126, y, b, { h: 14, maxW: 54 });
    if (i < W.length - 1) s.trenner(y + 23.5);
  });
}, { kopf: false });

module.exports = { seiten: S, titel: 'Pixel – Mein Programmierheft 1', heft: '1', klassen: '2–4',
  dateien: [['vorspann', [1, 2, 3, 30]], ['modul0', [4, 5, 6, 7, 8, 9]], ['modul1', [10, 11, 12, 13, 14, 15, 16]], ['modul2', [17, 18, 19, 20, 21, 22]], ['modul3', [23, 24, 25, 26, 27, 28, 29]]] };
