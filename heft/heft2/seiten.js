/* seiten.js – Seitenplan Heft 2 (Module 4 bis 7, Klasse 3/4), freigegeben 2026-12-13 (README: Auftrag 18).
   Aufbau wie Heft 1 (heft/heft1/seiten.js): Jede Seite hat id, modul, typ, ichkann (Text-Schlüssel), standards, apps und bau(s, ctx).
   Neu: Bühnen aus r4_ereignisse (8 × 6 Felder), Karten aus der App des Moduls (r4, r5, r6), Seiten „Wo stecken Programme?“ (MKR 6.4),
   die Seiten zur eigenen App (Modul 7). Kindertexte in texts.json, Aufgaben in heft/aufgaben.json. */
'use strict';
const { BREITE, KOPF, FARBE } = require('../../tools/heft/layout.js');

const STD = {
  4: ['GI-I3-K4', 'LP-SU-EVA', 'MKR-6.1'],
  5: ['GI-I2-K4', 'MKR-6.3'],
  6: ['GI-I1', 'GI-I2-K4'],
  7: ['GI-P1', 'GI-P4', 'MKR-6.3', 'MKR-6.4']
};
const APP = { 4: 'r4_ereignisse', 5: 'r5_bedingungen', 6: 'r6_zaehler' };
const modulVon = id => +id.split('.')[0].slice(1);

/* ------------------------------------------------------------ Bausteine */
/** Bühne einer Aufgabe (Startlage); im Lösungsheft jede Figur dort, wo sie nach der Eingabe steht */
function buehne(s, x, y, id, o = {}) {
  return s.bild(x, y, { typ: 'buehne', aufgabe: id, loesung: s.loes && o.loesung !== false && s.ctx.aufgabe(id).eingabe != null }, { w: o.w || 52 });
}
/** Rasterwelt einer Aufgabe; im Lösungsheft mit Weg und Pixel am Ende (index: eine der Welten bei „welten“) */
function welt(s, x, y, id, o = {}) {
  const t = s.ctx.aufgabe(id), w0 = o.index != null ? t.welten[o.index] : t.welt;
  return s.bild(x, y, { typ: 'welt', aufgabe: id, ...(o.index != null ? { index: o.index } : {}), loesung: s.loes && o.loesung !== false }, { w: (o.zelle || 10) * w0.b });
}
/** Programm einer Aufgabe als Karten der App des Moduls */
function prog(s, x, y, id, o = {}) {
  return s.bild(x, y, { typ: 'prog', aufgabe: id, key: o.key || 'programm', app: APP[modulVon(id)], ...(o.variante ? { variante: o.variante } : {}), ...(o.opts ? { opts: o.opts } : {}) },
    { h: o.h || 14, maxW: o.maxW || BREITE - x });
}
/** Programmteile einer Figur untereinander, mit Namen; ohneKopf: Kopf leer zum Hineinschreiben */
function teile(s, x, y, id, fid, o = {}) {
  const t = s.ctx.aufgabe(id), f = t.figuren.find(q => q.id === fid), h = o.h || 9;
  s.text(x, y, 60, 7, '**' + s.ctx.T('fig.' + f.bild) + '**', { size: 13 });
  let yy = y + 7;
  f.programm.skripte.forEach((sk, i) => {
    const spec = { typ: 'prog', aufgabe: id, key: 'programm', figur: fid, variante: (o.ohneKopf ? 'ohne' : 's') + i, app: APP[4], opts: { skript: i }, ...(o.ohneKopf ? { ohneKopf: true } : {}) };
    if (o.ohneKopf) {
      s.rechteck(x, yy, 46, h, { farbe: '#c99a1c', fuellung: '#fff4cf', radius: 3 });
      s.text(x + 1.5, yy + (h - 8) / 2, 14, 8, s.ctx.T('wenn'), { size: 13 });
      s.loesung(x + 16, yy + 1, 28.5, h - 2, s.ctx.T('ev.' + (sk.wenn.typ === 'knopf' ? 'knopf.' + sk.wenn.name : sk.wenn.typ === 'angetippt' ? 'tipp.' + f.bild : 'start')), { size: 13 });
      s.bild(x + 48, yy, spec, { h, maxW: o.maxW || 60 });
    } else s.bild(x, yy, spec, { h, maxW: o.maxW || BREITE - x });
    yy += h + 2;
  });
  return yy;
}
/** Karte(n) ohne Aufgabe, z. B. zum Erklären: bloecke (ohne Kopf) oder nur ein Kopf (wenn) */
function karte(s, x, y, modul, inhalt, o = {}) {
  return s.bild(x, y, Object.assign({ typ: 'karte', app: APP[modul] || 'r3_wiederholung' }, inhalt), { h: o.h || 12, maxW: o.maxW });
}
/** Kästchen zum Ankreuzen: das richtige ist ein Lösungsfeld (im Lösungsheft mit X), die anderen bleiben leer */
function kreuz(s, x, y, richtig) {
  if (richtig) return s.loesung(x, y, 14, 10, 'X', { frame: 'box', size: 12 });
  return s.rechteck(x + 2, y, 10, 10, { farbe: '#1a1a1a', stark: 0.3, rund: false });
}
/** Bild eines Geräts aus der Symbol-Bibliothek; ohne Freigabe das Wort in einem Rahmen */
function geraet(s, x, y, name, w = 22) {
  if (s.ctx.symbolFrei(name)) return s.bild(x, y, { typ: 'symbol', name }, { w, h: w });
  s.rechteck(x, y, w, w, { farbe: '#c9d1d8' });
  return s.text(x + 1, y + 2, w - 2, w - 4, s.ctx.T('g.' + name), { size: 9, align: 'center' });
}
function spielanleitung(s, y, keySpiel, keyMaterial, h = 62) {
  s.anweisung(0, y, BREITE, 'partner', s.ctx.T(keyMaterial), { h: 12 });
  s.rechteck(0, y + 15, BREITE, h, { fuellung: FARBE.hell, farbe: FARBE.hell });
  s.text(4, y + 18, BREITE - 8, h - 4, s.ctx.T(keySpiel), { size: 15 });
  return y + h + 19;
}
function merke(s, y, key, h) {
  s.rechteck(0, y, BREITE, h, { fuellung: FARBE.hell, farbe: FARBE.hell });
  return s.text(3, y + 2, BREITE - 6, h - 4, s.ctx.T(key), { size: 14 });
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
function rueckblick(s, n, titel) {
  s.titel(KOPF, titel || s.ctx.T('rueckblick.titel'));
  s.text(0, KOPF + 16, BREITE, 10, s.ctx.T('rueckblick.text'), { size: 15 });
  s.bild(140, KOPF + 30, { typ: 'pixel', datei: 'pixel_freut_unten' }, { w: 36 });
  s.text(0, KOPF + 34, 130, 10, s.ctx.T('rueckblick.spass'), { size: 15 });
  s.linien(0, KOPF + 46, 130, 45, 2);
  s.rechteck(0, KOPF + 96, BREITE, 90, { farbe: '#c9d1d8' });                    // Platz zum Malen
  s.fuss = [1, 2, 3, 4].map(i => s.ctx.T('s' + n + '.ich.' + i));
}
/** Zeile zum Schreiben mit Wort davor („Wenn“, „dann“ …) */
function schreibzeile(s, x, y, wort, w = BREITE - x) {
  s.text(x, y + 3, 18, 8, wort, { size: 15, farbe: FARBE.blau });
  return s.linien(x + 19, y, w - 19, 14, 2);
}
/** Dinge der Sortiermaschine als Formen aus abgen (Kreis, Quadrat, Dreieck; groß oder klein, in Farbe) */
const FARBEN = { rot: '#d64541', blau: '#2a62b8', gelb: '#f2c94c' };
function ding(s, x, y, d) {
  const g = d.gross ? 15 : 9, o = { fuellung: FARBEN[d.farbe], farbe: '#1a1a1a', stark: 0.4 }, dx = x + (15 - g) / 2, dy = y + (15 - g);
  if (d.form === 'kreis') return s.form('ellipse', dx, dy, g, g, o);
  if (d.form === 'quadrat') return s.form('rect', dx, dy, g, g, o);
  return s.form('polygon', dx, dy, g, g, { ...o, params: { sides: 3 } });
}
/** Entscheidungsbaum: Frage oben, „ja“ links, „nein“ rechts; Blätter sind Kisten (Buchstaben), Knoten weitere Fragen */
function baum(s, x, y, w, b) {
  const fragen = { kreis: 'f.kreis', rot: 'f.rot', true: 'f.gross' };
  const [k, v] = Object.entries(b.frage)[0];
  const bw = Math.min(52, w - 2);
  s.rechteck(x + w / 2 - bw / 2, y, bw, 11, { farbe: FARBE.blau, fuellung: '#ffffff', stark: 0.6, radius: 4 });
  s.text(x + w / 2 - bw / 2 + 1, y + 1.5, bw - 2, 8, s.ctx.T(fragen[String(v)] || 'f.' + k), { size: 12, align: 'center' });
  const yl = y + 11, xa = x + w / 4, xb = x + 3 * w / 4;
  s.rechteck(x + w / 2 - 0.2, yl, 0.4, 4, { farbe: FARBE.text, fuellung: FARBE.text, rund: false, stark: 0.01 });
  s.rechteck(xa, yl + 4, xb - xa, 0.4, { farbe: FARBE.text, fuellung: FARBE.text, rund: false, stark: 0.01 });
  for (const [xx, zweig, wort] of [[xa, b.ja, 'ja'], [xb, b.nein, 'nein']]) {
    s.rechteck(xx - 0.2, yl + 4, 0.4, 6, { farbe: FARBE.text, fuellung: FARBE.text, rund: false, stark: 0.01 });
    s.text(xx + 1, yl + 3.5, 14, 6, s.ctx.T(wort), { size: 11, farbe: FARBE.grau });
    if (typeof zweig === 'string') {
      s.rechteck(xx - 9, yl + 10, 18, 12, { farbe: FARBE.orange, stark: 0.8, radius: 2 });
      s.text(xx - 8, yl + 11.5, 16, 8, s.ctx.T('kiste', { k: zweig }), { size: 12, align: 'center', farbe: FARBE.orange });
    } else baum(s, xx - w / 4, yl + 10, w / 2, zweig);
  }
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
  s.bild(0, 101, { typ: 'datei', pfad: 'heft/grafik/lupe.svg' }, { w: 14, h: 14 });
  s.text(18, 102, BREITE - 18, 16, c.T('s2.programme'), { size: 15 });
  s.trenner(124);
  s.text(0, 130, BREITE - 60, 22, c.T('s2.rueckblick'), { size: 15 });
  s.bild(BREITE - 50, 128, { typ: 'datei', pfad: 'heft/grafik/smileys.svg' }, { w: 50 });
  s.trenner(156);
  s.text(0, 162, BREITE, 10, c.T('s2.zeichen'), { size: 15 });
  ['write', 'paint', 'encircle', 'tick', 'partner', 'tablet'].forEach((z, i) => {
    const x = (i % 3) * 60, y = 176 + Math.floor(i / 3) * 18;
    s.feld({ type: 'pictogram', x, y, width: 12, height: 12, symbol: z, color: FARBE.blau });
    s.text(x + 15, y + 2, 42, 9, c.T('s2.z.' + z), { size: 14 });
  });
}, { kopf: false });

seite(3, null, 'befehle', null, [], (s, c) => {
  s.titel(4, c.T('s3.titel'));
  const b = buehne(s, 0, 20, 'm4.wer', { w: 60, loesung: false });
  s.text(66, 21, BREITE - 66, 40, c.T('s3.intro'), { size: 14 });
  const zeile = (y, modul, inhalt, key, h = 12) => {
    const k = karte(s, 0, y, modul, inhalt, { h, maxW: 80 });
    const x = Math.max(k.width, 30) + 5;
    s.text(x, y + 0.5, BREITE - x, h + 3, c.T(key), { size: 13 });
  };
  let y = 20 + b.height + 6;
  zeile(y, 4, { wenn: { typ: 'start' }, bloecke: [] }, 's3.start'); y += 18;
  zeile(y, 4, { wenn: { typ: 'angetippt' }, bloecke: [] }, 's3.tipp'); y += 18;
  zeile(y, 4, { wenn: { typ: 'knopf', name: 'A' }, bloecke: [] }, 's3.knopf'); y += 20;
  zeile(y, 5, { bloecke: [{ b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [{ b: 'gehe', n: 1 }], sonst: [{ b: 'drehe', r: 'links' }] }] }, 's3.falls', 20); y += 27;
  zeile(y, 5, { bloecke: [{ b: 'bis', bed: { t: 'beruehrt', was: 'rand' }, tue: [{ b: 'gehe', n: 1 }] }] }, 's3.bis', 20); y += 27;
  zeile(y, 6, { bloecke: [{ b: 'setze', z: 'Punkte', n: 0 }, { b: 'aendere', z: 'Punkte', n: 1 }] }, 's3.zaehler', 14);
}, { kopf: false });

/* ---------------- Modul 4: Ereignisse */
seite(4, 4, 'einstieg', 's4.ichkann', [{ app: 'r4_ereignisse', modus: 'wasPassiert' }], (s, c) => {
  s.titel(KOPF, c.T('s4.titel'));
  let y = spielanleitung(s, KOPF + 15, 's4.spiel', 's4.material', 54);
  [1, 2].forEach(i => { s.rechteck(0, y, BREITE, 11, { farbe: FARBE.blau, stark: 0.5 }); s.text(3, y + 1.5, BREITE - 6, 8, c.T('s4.bsp.' + i), { size: 14 }); y += 14; });
  y = s.anweisung(0, y + 2, BREITE, 'write', c.T('s4.aufgabe')).unten + 4;
  for (let i = 0; i < 2; i++) { schreibzeile(s, 0, y, c.T('wenn')); schreibzeile(s, 0, y + 17, c.T('dann')); y += 40; }
});

seite(5, 4, 'entdecken', 's5.ichkann', [{ app: 'r4_ereignisse', modus: 'wasPassiert' }], (s, c) => {
  s.titel(KOPF, c.T('s5.titel'));
  merke(s, KOPF + 14, 's5.intro', 16);
  const y0 = KOPF + 34, t = c.aufgabe('m4.wer');
  buehne(s, 0, y0, 'm4.wer', { w: 64, loesung: false });
  let y = teile(s, 70, y0, 'm4.wer', 'f1');
  teile(s, 70, y + 2, 'm4.wer', 'f2');
  const ya = s.anweisung(0, y0 + 56, BREITE, 'tick', c.T('s5.a')).unten + 3;
  const sp = [70, 30, 30, 34], tb = s.tabelle(0, ya, sp, t.fragen.length + 1, 13, [c.T('s5.du'), c.T('fig.pixel'), c.T('fig.katze'), c.T('s5.niemand')]);
  t.fragen.forEach((q, i) => {
    const yy = ya + (i + 1) * 13;
    s.text(1.5, yy + 2, sp[0] - 3, 9, c.T('s5.q.' + q.eingabe.replace(':', '.')), { size: 14 });
    kreuz(s, tb.spalteX(1) + 8, yy + 1.5, q.wer.includes('f1'));
    kreuz(s, tb.spalteX(2) + 8, yy + 1.5, q.wer.includes('f2'));
    kreuz(s, tb.spalteX(3) + 10, yy + 1.5, q.wer.length === 0);
  });
  merke(s, tb.unten + 6, 's5.merke', 18);
});

seite(6, 4, 'ueben', 's6.ichkann', [{ app: 'r4_ereignisse', modus: 'wasPassiert' }, { app: 'r4_ereignisse', modus: 'gleichzeitig' }], (s, c) => {
  s.titel(KOPF, c.T('s6.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'paint', c.T('s6.anweisung'));
  let y = KOPF + 30;
  for (const [lp, id] of [['F', 'm4.wo.F'], ['S', 'm4.wo.S'], ['Fuchs', 'm4.wo.Fuchs']]) {
    s.lernweg(0, y, lp);
    s.text(50, y + 1, BREITE - 50, null, c.T('s6.' + lp), { size: 14 });
    const b = buehne(s, 0, y + 14, id, { w: 52 }), t = c.aufgabe(id);
    let yy = y + 14;
    for (const f of t.figuren) yy = teile(s, 58, yy, id, f.id) + 1;
    y += Math.max(b.height, yy - y - 14) + 21;
  }
  s.hinweisLoesung(0, y - 6, BREITE, 8, c.T('s6.loesung'), { size: 12 });
});

seite(7, 4, 'programme', 's7.ichkann', [{ app: 'r4_ereignisse', modus: 'eva' }], (s, c) => {
  s.titel(KOPF, c.T('s7.titel'));
  s.bild(BREITE - 14, KOPF, { typ: 'datei', pfad: 'heft/grafik/lupe.svg' }, { w: 14, h: 14 });
  merke(s, KOPF + 15, 's7.intro', 22);
  let y = s.anweisung(0, KOPF + 40, BREITE, 'write', c.T('s7.anweisung')).unten + 4;
  const ORD = { klingel: ['a', 'e', 'v'], ampel: ['v', 'a', 'e'], toaster: ['e', 'a', 'v'] };
  for (const g of ['klingel', 'ampel', 'toaster']) {
    geraet(s, 0, y + 2, g, 24);
    s.text(0, y + 27, 28, 6, c.T('g.' + g), { size: 10, align: 'center', farbe: FARBE.grau });
    ORD[g].forEach((k, i) => {
      s.loesung(32, y + i * 11, 12, 9.5, k.toUpperCase(), { frame: 'box', size: 14 });
      s.text(47, y + i * 11 + 1, BREITE - 47, 9, c.T('eva.' + g + '.' + k), { size: 14 });
    });
    y += 38;
  }
  s.trenner(y - 3);
  y = s.anweisung(0, y, BREITE, 'paint', c.T('s7.b')).unten + 3;
  s.rechteck(0, y, BREITE, 267 - y, { farbe: '#c9d1d8' });
});

seite(8, 4, 'tablet', 's8.ichkann', ['wasPassiert', 'welches', 'eva', 'gleichzeitig', 'baue'].map(modus => ({ app: 'r4_ereignisse', modus })), (s, c) => {
  s.titel(KOPF, c.T('s8.titel'));
  tablet(s, 'r4_ereignisse', [['wasPassiert'], ['welches'], ['eva'], ['gleichzeitig', 'Fuchs'], ['baue']]);
});

seite(9, 4, 'knobel', 's9.ichkann', [{ app: 'r4_ereignisse', modus: 'welches' }, { app: 'r4_ereignisse', modus: 'baue' }], (s, c) => {
  s.titel(KOPF, c.T('s9.titel'));
  const t = c.aufgabe('m4.welches');
  let ua = s.anweisung(0, KOPF + 14, BREITE, 'tick', c.T('s9.a')).unten + 3;
  buehne(s, 0, ua, 'm4.welches', { w: 52, loesung: false });
  const y1 = teile(s, 58, ua, 'm4.welches', 'f1', { h: 8.5 });
  const y2 = teile(s, 120, ua, 'm4.welches', 'f2', { h: 8.5 });
  let y = Math.max(y1, y2, ua + 40) + 3;
  t.auswahl.forEach((k, i) => {
    const x = i * 45;
    kreuz(s, x, y, k === t.loesung);
    s.text(x + 15, y + 0.5, 30, 9, c.T('s9.e.' + k.replace(':', '.')), { size: 13 });
  });
  s.trenner(y + 15);
  ua = s.anweisung(0, y + 19, BREITE, 'write', c.T('s9.b')).unten + 2;
  merke(s, ua, 's9.b.app', 22);
  ua += 26;
  buehne(s, 0, ua, 'm4.kopf', { w: 48, loesung: false });
  const yk = teile(s, 54, ua, 'm4.kopf', 'f1', { ohneKopf: true, h: 10 });
  teile(s, 54, yk + 2, 'm4.kopf', 'f2', { ohneKopf: true, h: 10 });
});

seite(10, 4, 'rueckblick', null, [], (s) => rueckblick(s, 10));

/* ---------------- Modul 5: Bedingungen */
seite(11, 5, 'einstieg', 's11.ichkann', [{ app: 'r5_bedingungen', modus: 'sortier' }], (s, c) => {
  s.titel(KOPF, c.T('s11.titel'));
  let y = spielanleitung(s, KOPF + 15, 's11.spiel', 's11.material', 58);
  s.rechteck(0, y, BREITE, 20, { farbe: FARBE.blau, stark: 0.5 });
  s.text(3, y + 1.5, BREITE - 6, 17, c.T('s11.bsp'), { size: 14 });
  y = s.anweisung(0, y + 24, BREITE, 'write', c.T('s11.aufgabe')).unten + 4;
  schreibzeile(s, 0, y, c.T('falls')); schreibzeile(s, 0, y + 17, c.T('dann')); schreibzeile(s, 0, y + 34, c.T('sonst'));
  y += 56;
  schreibzeile(s, 0, y, c.T('falls')); schreibzeile(s, 0, y + 17, c.T('dann')); schreibzeile(s, 0, y + 34, c.T('sonst'));
});

seite(12, 5, 'entdecken', 's12.ichkann', [{ app: 'r5_bedingungen', modus: 'sortier' }], (s, c) => {
  s.titel(KOPF, c.T('s12.titel'));
  merke(s, KOPF + 14, 's12.intro', 16);
  let y = KOPF + 34;
  for (const [id, key] of [['m5.sortier.1', 's12.a'], ['m5.sortier.2', 's12.b']]) {
    const t = c.aufgabe(id);
    y = s.anweisung(0, y, BREITE, 'write', c.T(key)).unten + 3;
    const tiefe = typeof t.baum.ja === 'string' ? 1 : 2;
    baum(s, 0, y, 90, t.baum);
    t.dinge.forEach((d, i) => {
      const x = 96 + (i % 3) * 28, yy = y + Math.floor(i / 3) * 30;
      ding(s, x, yy, d);
      s.loesung(x + 17, yy + 4, 9, 10, t.loesung[i], { frame: 'box', size: 14 });
    });
    y += Math.max(tiefe === 1 ? 36 : 58, 60) + 6;
    if (id === 'm5.sortier.1') s.trenner(y - 4);
  }
});

seite(13, 5, 'ueben', 's13.ichkann', [{ app: 'r5_bedingungen', modus: 'weg' }, { app: 'r5_bedingungen', modus: 'bis' }], (s, c) => {
  s.titel(KOPF, c.T('s13.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'paint', c.T('s13.anweisung'));
  let y = KOPF + 30;
  for (const [lp, id] of [['F', 'm5.weg.F'], ['S', 'm5.weg.S'], ['Fuchs', 'm5.weg.Fuchs']]) {
    s.lernweg(0, y, lp);
    const b = welt(s, 0, y + 14, id, { zelle: 10 });
    prog(s, b.width + 6, y + 14 + Math.max(0, b.height / 2 - 10), id, { h: 20 });
    y += b.height + 21;
  }
});

seite(14, 5, 'programme', 's14.ichkann', [{ app: 'r5_bedingungen', modus: 'weg' }], (s, c) => {
  s.titel(KOPF, c.T('s14.titel'));
  s.bild(BREITE - 14, KOPF, { typ: 'datei', pfad: 'heft/grafik/lupe.svg' }, { w: 14, h: 14 });
  merke(s, KOPF + 15, 's14.intro', 16);
  let y = s.anweisung(0, KOPF + 35, BREITE, 'write', c.T('s14.anweisung')).unten + 4;
  for (const g of ['tuer', 'strassenlaterne', 'waschmaschine']) {
    geraet(s, 0, y, g, 24);
    s.text(0, y + 25, 28, 6, c.T('g.' + g), { size: 10, align: 'center', farbe: FARBE.grau });
    s.text(30, y, BREITE - 30, 9, c.T('s14.' + g + '.falls'), { size: 15 });
    s.text(30, y + 11, 16, 8, c.T('dann'), { size: 14, farbe: FARBE.blau }); s.loesung(48, y + 10, BREITE - 48, 9, c.T('s14.' + g + '.dann'), { size: 14 });
    s.text(30, y + 22, 16, 8, c.T('sonst'), { size: 14, farbe: FARBE.blau }); s.loesung(48, y + 21, BREITE - 48, 9, c.T('s14.' + g + '.sonst'), { size: 14 });
    y += 38;
  }
  s.hinweisLoesung(0, y - 6, BREITE, 8, c.T('auchRichtig.antwort'), { size: 12 });
  s.trenner(y - 2);
  y = s.anweisung(0, y + 1, BREITE, 'write', c.T('s14.b')).unten + 3;
  schreibzeile(s, 0, y, c.T('falls')); schreibzeile(s, 0, y + 17, c.T('dann')); schreibzeile(s, 0, y + 34, c.T('sonst'));
});

seite(15, 5, 'tablet', 's15.ichkann', ['weg', 'sortier', 'fehlt', 'welten', 'bis'].map(modus => ({ app: 'r5_bedingungen', modus })), (s, c) => {
  s.titel(KOPF, c.T('s15.titel'));
  tablet(s, 'r5_bedingungen', [['weg'], ['sortier'], ['fehlt'], ['welten'], ['bis', 'Fuchs']]);
});

seite(16, 5, 'knobel', 's16.ichkann', [{ app: 'r5_bedingungen', modus: 'fehlt' }, { app: 'r5_bedingungen', modus: 'welten' }], (s, c) => {
  s.titel(KOPF, c.T('s16.titel'));
  const t = c.aufgabe('m5.bedingung');
  const ua = s.anweisung(0, KOPF + 14, BREITE, 'tick', c.T('s16.a')).unten + 3;
  const b = welt(s, 0, ua, 'm5.bedingung', { zelle: 10 });
  prog(s, b.width + 6, ua, 'm5.bedingung', { h: 19, opts: { bedVerdeckt: [t.pfad] }, variante: 'verdeckt' });
  t.auswahl.forEach((bed, i) => {
    const yy = ua + 22 + i * 11;
    kreuz(s, b.width + 6, yy, i === t.loesung);
    s.text(b.width + 22, yy + 0.5, BREITE - b.width - 22, 9, c.T('bed.' + (bed.wo || bed.was)), { size: 14 });
  });
  const y = ua + Math.max(b.height, 55) + 4;
  s.trenner(y);
  const ub = s.anweisung(0, y + 4, BREITE, 'paint', c.T('s16.b')).unten + 3;
  const p = prog(s, 0, ub, 'm5.welten', { h: 15, maxW: BREITE });
  [0, 1, 2].forEach(i => {
    const x = i * 62;
    s.text(x, ub + p.height + 4, 30, 7, c.T('s16.welt', { n: i + 1 }), { size: 13, farbe: FARBE.grau });
    welt(s, x, ub + p.height + 11, 'm5.welten', { index: i, zelle: 11 });
  });
});

seite(17, 5, 'rueckblick', null, [], (s) => rueckblick(s, 17));

/* ---------------- Modul 6: Zähler */
seite(18, 6, 'einstieg', 's18.ichkann', [{ app: 'r6_zaehler', modus: 'sammeln' }], (s, c) => {
  s.titel(KOPF, c.T('s18.titel'));
  let y = spielanleitung(s, KOPF + 15, 's18.spiel', 's18.material', 50);
  y = s.anweisung(0, y, BREITE, 'write', c.T('s18.aufgabe')).unten + 3;
  const sp = [30, 50, 50, 50], n = 9, tb = s.tabelle(0, y, sp, n + 1, 11.5, [c.T('s18.wurf'), c.T('s18.treffer'), c.T('s18.zettel'), c.T('s18.zettel2')]);
  for (let i = 1; i <= n; i++) s.text(2, y + i * 11.5 + 2, sp[0] - 4, 8, i === 1 ? c.T('s18.anfang') : String(i - 1), { size: 14 });
  s.text(tb.spalteX(1) + 2, y + 11.5 + 2, 46, 8, '–', { size: 14 });
  s.text(tb.spalteX(2) + 2, y + 11.5 + 2, 46, 8, c.T('s18.null'), { size: 14 });
  s.text(tb.spalteX(3) + 2, y + 11.5 + 2, 46, 8, c.T('s18.null'), { size: 14 });
  s.text(0, tb.unten + 4, 120, 9, c.T('s18.ende'), { size: 15 }); s.linien(120, tb.unten + 2, 60, 12, 2);
});

seite(19, 6, 'entdecken', 's19.ichkann', [{ app: 'r6_zaehler', modus: 'setzen' }], (s, c) => {
  s.titel(KOPF, c.T('s19.titel'));
  merke(s, KOPF + 14, 's19.intro', 16);
  let y = KOPF + 34;
  for (const [b, key] of [[{ b: 'setze', z: 'Punkte', n: 0 }, 's19.setze'], [{ b: 'aendere', z: 'Punkte', n: 2 }, 's19.aendere']]) {
    const k = karte(s, 0, y, 6, { bloecke: [b] }, { h: 16 });
    s.text(k.width + 6, y + 1, BREITE - k.width - 6, 16, c.T(key), { size: 14 });
    y += 21;
  }
  s.trenner(y);
  const t = c.aufgabe('m6.tabelle');
  y = s.anweisung(0, y + 4, BREITE, 'write', c.T('s19.a')).unten + 3;
  const p = prog(s, 0, y, 'm6.tabelle', { h: 18, maxW: BREITE });
  y += p.height + 5;
  const sp = [30].concat(t.erwartet.map(() => 28)), tb = s.tabelle(0, y, sp, 2, 13, [c.T('s19.karte')].concat(t.erwartet.map((_, i) => String(i + 1))));
  s.text(1.5, y + 15, 27, 9, c.T('z.Punkte'), { size: 14 });
  t.erwartet.forEach((w, i) => s.loesung(tb.spalteX(i + 1) + 7, y + 14.5, 14, 10, String(w), { frame: 'box', size: 15 }));
  merke(s, tb.unten + 6, 's19.merke', 16);
});

seite(20, 6, 'ueben', 's20.ichkann', [{ app: 'r6_zaehler', modus: 'ende' }], (s, c) => {
  s.titel(KOPF, c.T('s20.titel'));
  s.anweisung(0, KOPF + 14, BREITE, 'write', c.T('s20.anweisung'));
  let y = KOPF + 30;
  for (const [lp, id] of [['F', 'm6.ende.F'], ['S', 'm6.ende.S'], ['Fuchs', 'm6.ende.Fuchs']]) {
    const t = c.aufgabe(id);
    s.lernweg(0, y, lp);
    let yy = y + 14, x = 0;
    if (lp === 'Fuchs') { const b = welt(s, 0, yy, id, { zelle: 9, loesung: false }); yy += b.height + 4; }
    const p = prog(s, x, yy, id, { h: 17, maxW: 130 });
    s.text(136, yy, 44, 7, c.T('z.' + t.zaehler) + ':', { size: 13, farbe: FARBE.grau });
    s.loesung(140, yy + 7, 20, 12, String(t.erwartet), { frame: 'box', size: 18 });
    y = yy + Math.max(p.height, 20) + 9;
  }
});

seite(21, 6, 'programme', 's21.ichkann', [{ app: 'r6_zaehler', modus: 'ende' }], (s, c) => {
  s.titel(KOPF, c.T('s21.titel'));
  s.bild(BREITE - 14, KOPF, { typ: 'datei', pfad: 'heft/grafik/lupe.svg' }, { w: 14, h: 14 });
  merke(s, KOPF + 15, 's21.intro', 16);
  let y = s.anweisung(0, KOPF + 35, BREITE, 'write', c.T('s21.anweisung')).unten + 4;
  const sp = [34, 60, 86], tb = s.tabelle(0, y + 10, sp, 3, 40, null);
  s.rechteck(0, y, BREITE, 10, { farbe: '#8d969c', fuellung: FARBE.hell, rund: false, stark: 0.4 });
  [c.T('s21.geraet'), c.T('s21.was'), c.T('s21.wann')].forEach((k, i) => s.text(tb.spalteX(i) + 1.5, y + 1, sp[i] - 3, 8, k, { size: 13, farbe: FARBE.blau }));
  ['fussball', 'aufzug', 'kasse'].forEach((g, i) => {
    const yy = y + 10 + 40 * i + 6;
    geraet(s, 5, yy + 1, g, 22);
    s.text(1, yy + 23, 32, 6, c.T('g.' + g), { size: 11, align: 'center', farbe: FARBE.grau });
    s.loesung(tb.spalteX(1) + 2, yy + 2, sp[1] - 4, 12, c.T('s21.' + g + '.was'), { size: 13 });
    s.loesung(tb.spalteX(2) + 2, yy + 2, sp[2] - 4, 12, c.T('s21.' + g + '.wann'), { size: 13 });
    s.linien(tb.spalteX(1) + 2, yy + 17, sp[1] - 4, 10, 2); s.linien(tb.spalteX(2) + 2, yy + 17, sp[2] - 4, 10, 2);
  });
  s.hinweisLoesung(0, tb.unten + 1, BREITE, 8, c.T('auchRichtig.antwort'), { size: 12 });
  y = s.anweisung(0, tb.unten + 10, BREITE, 'write', c.T('s21.b')).unten + 2;
  s.linien(0, y, BREITE, 267 - y, 2);
});

seite(22, 6, 'tablet', 's22.ichkann', ['ende', 'setzen', 'sammeln', 'baue'].map(modus => ({ app: 'r6_zaehler', modus })), (s, c) => {
  s.titel(KOPF, c.T('s22.titel'));
  tablet(s, 'r6_zaehler', [['ende'], ['setzen'], ['sammeln'], ['baue', 'Fuchs']]);
});

seite(23, 6, 'knobel', 's23.ichkann', [{ app: 'r6_zaehler', modus: 'setzen' }, { app: 'r6_zaehler', modus: 'sammeln' }], (s, c) => {
  s.titel(KOPF, c.T('s23.titel'));
  let y = s.anweisung(0, KOPF + 14, BREITE, 'tick', c.T('s23.a')).unten + 3;
  for (const id of ['m6.setzen.1', 'm6.setzen.2', 'm6.setzen.3']) {
    const t = c.aufgabe(id), k = (function knoten(p, pf) { let x = p.skripte[pf[0]]; for (let i = 1; i < pf.length; i++) x = x[pf[i]]; return x; })(t.programm, t.pfad);
    s.text(0, y, BREITE, 7, c.T('s23.ziel', { n: t.ziel }), { size: 14 });
    const p = prog(s, 0, y + 8, id, { h: 15, maxW: 96, opts: { luecken: [t.pfad] }, variante: 'luecke' });
    ['setze', 'aendere'].forEach((verb, i) => {
      const x = 104 + i * 38;
      const kk = karte(s, x, y + 8, 6, { bloecke: [{ b: verb, z: k.z, n: k.n }] }, { h: 15 });
      kreuz(s, x + kk.width + 1, y + 11, verb === t.loesung);
    });
    y += Math.max(p.height, 15) + 13;
  }
  s.trenner(y - 2);
  const t = c.aufgabe('m6.einsammeln');
  y = s.anweisung(0, y + 2, BREITE, 'write', c.T('s23.b')).unten + 3;
  const b = welt(s, 0, y, 'm6.einsammeln', { zelle: 9 });
  prog(s, b.width + 6, y + 4, 'm6.einsammeln', { h: 15, maxW: BREITE - b.width - 6 });
  y += b.height + 4;
  const sp = [34].concat(t.erwartet.map(() => 24)), tb = s.tabelle(0, y, sp, 2, 12, [c.T('s23.karte')].concat(t.erwartet.map((_, i) => String(i + 1))));
  s.text(1.5, y + 14, 31, 9, c.T('z.Muenzen'), { size: 14 });
  t.erwartet.forEach((w, i) => s.loesung(tb.spalteX(i + 1) + 5, y + 13.5, 14, 9.5, String(w), { frame: 'box', size: 15 }));
});

seite(24, 6, 'rueckblick', null, [], (s) => rueckblick(s, 24));

/* ---------------- Modul 7: Eigene App */
seite(25, 7, 'einstieg', 's25.ichkann', [{ app: 's1_studio', modus: 'studio' }], (s, c) => {
  s.titel(KOPF, c.T('s25.titel'));
  merke(s, KOPF + 14, 's25.intro', 22);
  let y = s.anweisung(0, KOPF + 40, BREITE, 'write', c.T('s25.a')).unten + 3;
  s.linien(0, y, BREITE, 30, 2);
  y += 34;
  y = s.anweisung(0, y, BREITE, 'tick', c.T('s25.b')).unten + 3;
  ['spiel', 'quiz', 'geschichte'].forEach((k, i) => {
    const x = i * 61;
    s.rechteck(x, y, 57, 40, { farbe: '#c9d1d8' });
    s.text(x + 3, y + 2, 51, 8, '**' + c.T('s25.' + k) + '**', { size: 15 });
    s.text(x + 3, y + 10, 51, 22, c.T('s25.' + k + '.text'), { size: 12 });
    s.rechteck(x + 3, y + 31, 7, 7, { farbe: '#1a1a1a', stark: 0.3, rund: false });
  });
  y += 46;
  s.rechteck(0, y, BREITE, 52, { farbe: '#c9d1d8' });
  s.bild(4, y + 4, { typ: 'qr', app: 's1_studio', modus: 'studio' }, { w: 44, h: 44 });
  s.text(54, y + 6, BREITE - 58, 40, c.T('s25.studio'), { size: 15 });
});

seite(26, 7, 'planung', 's26.ichkann', [], (s, c) => {
  s.titel(KOPF, c.T('s26.titel'));
  s.text(0, KOPF + 16, 50, 9, c.T('s26.name'), { size: 15 }); s.linien(50, KOPF + 14, BREITE - 50, 12, 2);
  s.text(0, KOPF + 32, BREITE, 9, c.T('s26.idee'), { size: 15 }); s.linien(0, KOPF + 42, BREITE, 40, 2);
  let y = KOPF + 88;
  s.text(0, y, BREITE, 9, c.T('s26.figuren'), { size: 15 });
  [0, 1, 2].forEach(i => { const x = i * 61; s.rechteck(x, y + 10, 57, 44, { farbe: '#c9d1d8' }); s.linien(x, y + 56, 57, 12, 2); });
  y += 74;
  s.text(0, y, BREITE, 9, c.T('s26.buehne'), { size: 15 });
  ['wiese', 'zimmer', 'wald', 'nacht', 'wasser', 'leer'].forEach((h, i) => {
    const x = (i % 3) * 61, yy = y + 11 + Math.floor(i / 3) * 12;
    s.rechteck(x, yy, 7, 7, { farbe: '#1a1a1a', stark: 0.3, rund: false });
    s.text(x + 10, yy - 0.5, 48, 8, c.T('hg.' + h), { size: 14 });
  });
  y += 38;
  s.text(0, y, BREITE, 9, c.T('s26.male'), { size: 15 });
  s.rechteck(0, y + 10, BREITE, 267 - y - 10, { farbe: '#c9d1d8' });
});

seite(27, 7, 'planung', 's27.ichkann', [], (s, c) => {
  s.titel(KOPF, c.T('s27.titel'));
  s.text(0, KOPF + 14, BREITE, 10, c.T('s27.text'), { size: 14 });
  let y = KOPF + 26;
  const sp = [58, 32, 90], tb = s.tabelle(0, y, sp, 7, 15, [c.T('s27.wenn'), c.T('s27.figur'), c.T('s27.was')]);
  ['bsp.wenn', 'bsp.figur', 'bsp.was'].forEach((k, i) => s.text(tb.spalteX(i) + 1.5, y + 17, sp[i] - 3, 11, c.T('s27.' + k), { size: 12, farbe: FARBE.grau }));
  y = tb.unten + 6;
  s.rechteck(0, y, BREITE, 46, { farbe: FARBE.orange, stark: 0.6 });
  s.text(3, y + 2, BREITE - 6, 8, '**' + c.T('s27.zaehler') + '**', { size: 15, farbe: FARBE.orange });
  s.text(3, y + 12, 52, 9, c.T('s27.z.name'), { size: 14 }); s.linien(55, y + 10, 70, 11, 2);
  s.text(3, y + 23, 52, 9, c.T('s27.z.start'), { size: 14 }); s.linien(55, y + 21, 40, 11, 2);
  s.text(3, y + 34, 52, 9, c.T('s27.z.wann'), { size: 14 }); s.linien(55, y + 32, BREITE - 58, 11, 2);
  y += 52;
  s.rechteck(0, y, BREITE, 46, { farbe: FARBE.blau, stark: 0.6 });
  s.text(3, y + 2, BREITE - 6, 8, '**' + c.T('s27.bedingung') + '**', { size: 15 });
  schreibzeile(s, 3, y + 11, c.T('falls'), BREITE - 6); schreibzeile(s, 3, y + 28, c.T('dann'), BREITE - 6);
});

seite(28, 7, 'testprotokoll', 's28.ichkann', [], (s, c) => {
  s.titel(KOPF, c.T('s28.titel'));
  s.text(0, KOPF + 14, BREITE, 10, c.T('s28.text'), { size: 14 });
  let y = KOPF + 30;
  const sp = [46, 54, 54, 26], tb = s.tabelle(0, y, sp, 6, 24, [c.T('s28.test'), c.T('s28.soll'), c.T('s28.ist'), c.T('s28.ok')]);
  for (let i = 1; i < 6; i++) s.rechteck(tb.spalteX(3) + 8, y + i * 24 + 7, 10, 10, { farbe: '#1a1a1a', stark: 0.3, rund: false });
  y = tb.unten + 6;
  s.text(0, y, BREITE, 9, c.T('s28.fehler'), { size: 15 }); s.linien(0, y + 10, BREITE, 22, 2);
  y += 36;
  s.text(0, y, BREITE, 9, c.T('s28.repariert'), { size: 15 }); s.linien(0, y + 10, BREITE, 267 - y - 10, 2);
});

seite(29, 7, 'rueckmeldung', 's29.ichkann', [], (s, c) => {
  s.titel(KOPF, c.T('s29.titel'));
  s.text(0, KOPF + 16, 60, 9, c.T('s29.von'), { size: 15 }); s.linien(60, KOPF + 14, BREITE - 60, 12, 2);
  s.text(0, KOPF + 31, 60, 9, c.T('s29.app'), { size: 15 }); s.linien(60, KOPF + 29, BREITE - 60, 12, 2);
  let y = KOPF + 46;
  s.text(0, y, BREITE, 9, c.T('s29.kreuze'), { size: 14 });
  y += 10;
  [1, 2, 3].forEach(i => {
    s.text(0, y + 2, 120, 9, c.T('s29.frage.' + i), { size: 14 });
    s.bild(124, y, { typ: 'datei', pfad: 'heft/grafik/smileys.svg' }, { w: 48 });
    y += 16;
  });
  for (const k of ['gut', 'klappt', 'tipp']) {
    s.text(0, y + 2, BREITE, 9, '**' + c.T('s29.' + k) + '**', { size: 15 });
    s.linien(0, y + 12, BREITE, 28, 2);
    y += 44;
  }
});

seite(30, 7, 'vorstellen', 's30.ichkann', [], (s, c) => {
  s.titel(KOPF, c.T('s30.titel'));
  s.rechteck(0, KOPF + 14, BREITE, 210, { farbe: FARBE.blau, stark: 0.8, radius: 5 });
  let y = KOPF + 19;
  s.text(5, y + 2, 50, 9, c.T('s30.name'), { size: 15 }); s.linien(55, y, BREITE - 60, 12, 2);
  y += 18;
  for (const [k, h] of [['macht', 26], ['bedienen', 26], ['gelernt', 26]]) {
    s.text(5, y, BREITE - 10, 9, '**' + c.T('s30.' + k) + '**', { size: 15 });
    s.linien(5, y + 10, BREITE - 10, h, 2);
    y += h + 15;
  }
  s.text(5, y, BREITE - 10, 9, '**' + c.T('s30.bild') + '**', { size: 15 });
  s.rechteck(5, y + 10, BREITE - 10, KOPF + 14 + 210 - y - 15, { farbe: '#c9d1d8' });
  s.text(0, KOPF + 227, BREITE, 10, c.T('s30.tipp'), { size: 13, farbe: FARBE.grau });
});

seite(31, null, 'rueckblick', null, [], (s, c) => rueckblick(s, 31, c.T('s31.titel')));

seite(32, null, 'wortspeicher', null, [], (s, c) => {
  s.titel(4, c.T('s32.titel'));
  const W = [
    ['Ereignis', { typ: 'karte', app: APP[4], wenn: { typ: 'knopf', name: 'A' }, bloecke: [] }],
    ['Eingabe', null], ['Ausgabe', null],
    ['Bedingung', { typ: 'karte', app: APP[5], bloecke: [{ b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [{ b: 'gehe', n: 1 }], sonst: [{ b: 'drehe', r: 'links' }] }] }],
    ['Schleife', { typ: 'karte', app: APP[5], bloecke: [{ b: 'bis', bed: { t: 'beruehrt', was: 'rand' }, tue: [{ b: 'gehe', n: 1 }] }] }],
    ['Zähler', { typ: 'karte', app: APP[6], bloecke: [{ b: 'aendere', z: 'Punkte', n: 1 }] }],
    ['Figur', { typ: 'pixel', datei: 'pixel_ruhig_rechts' }], ['Bühne', null],
    ['Block', { typ: 'karte', app: APP[5], bloecke: [{ b: 'gehe', n: 1 }] }]
  ];
  W.forEach(([wort, b], i) => {
    const y = 22 + i * 26;
    s.text(0, y, 60, 10, '**' + wort + '**', { size: 17 });
    s.text(0, y + 9, b ? 120 : BREITE, 14, c.T('w.' + wort), { size: 13 });
    if (b) s.bild(126, y, b, { h: 14, maxW: 54 });
    if (i < W.length - 1) s.trenner(y + 23.5);
  });
}, { kopf: false });

module.exports = { seiten: S, titel: 'Pixel – Mein Programmierheft 2', heft: '2', klassen: '3–4',
  dateien: [['vorspann', [1, 2, 3, 31, 32]], ['modul4', [4, 5, 6, 7, 8, 9, 10]], ['modul5', [11, 12, 13, 14, 15, 16, 17]], ['modul6', [18, 19, 20, 21, 22, 23, 24]], ['modul7', [25, 26, 27, 28, 29, 30]]] };
