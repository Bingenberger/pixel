/* pruefen.js – rechnet jede Aufgabe aus heft/aufgaben.json nach (CODING_LERNAPPS.md 5.12: „der Build bricht ab, wenn eine nicht stimmt“).
   Rasteraufgaben mit LA.Grid.simulate, Abläufe mit den Daten aus a1_alltag (LA.app.ABLAEUFE).
   Heft 2: Bühnenaufgaben (Modul 4) mit LA.Buehne.simulate auf 8 × 6 Feldern wie r4_ereignisse, Zähler (Modul 6) mit dem Interpreter
   über der Rasterwelt, Sortiermaschine (Modul 5) aus den Eigenschaften der Dinge.
   pruefe(aufgaben) → { fehler: [Text], info: { id: { … abgeleitet: Endzustand, Spur, weitere richtige Reihenfolgen … } } }
   Aufruf von der Kommandozeile: node tools/heft/pruefen.js (Ausgabe der Fehler, Exitcode 1 bei Fehlern). */
'use strict';
const path = require('path');
const { laden } = require('./kern.js');

const ARTEN = ['ablauf', 'ordnen', 'fehlt', 'anleitung', 'ankommen', 'drehen', 'schreiben', 'sammeln', 'kurz', 'laeuft', 'fehler', 'malt', 'muster', 'baue',
  'wer', 'wo', 'welches', 'kopf', 'weg', 'bedingung', 'welten', 'sortier', 'zaehlerEnde', 'tabelle', 'setzen', 'einsammeln'];
const BUEHNE = { b: 8, h: 6 };                      // wie r4_ereignisse
const strich = s => { const a = s[0] + ',' + s[1], b = s[2] + ',' + s[3]; return a < b ? a + '-' + b : b + '-' + a; };
const striche = spur => spur.map(strich);
const gleicheMenge = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const tue = p => p.skripte[0].tue;

/** Alle Blöcke (auch in Wiederholungen) */
function bloecke(liste, aus = []) { for (const b of liste) { aus.push(b); if (b.tue) bloecke(b.tue, aus); if (b.sonst) bloecke(b.sonst, aus); } return aus; }
function tiefe(liste) { return Math.max(0, ...liste.map(b => (b.b === 'wiederhole' ? 1 + tiefe(b.tue) : 0))); }

/** Befehle, die im Modul vorkommen dürfen (Heft folgt den Stufen der Apps) */
function erlaubt(modul, b) {
  if (modul === 'm1') return (b.b === 'gehenach' && b.n == null) || (b.b === 'gehe' && b.n === 1) || b.b === 'drehe';
  if (modul === 'm2') return ['gehenach', 'gehe', 'drehe'].includes(b.b);
  if (modul === 'm3') return ['gehenach', 'gehe', 'drehe', 'wiederhole'].includes(b.b);
  if (modul === 'm4') return ['gehenach', 'sage', 'ton', 'verstecke', 'zeige'].includes(b.b);           // wie r4_ereignisse
  if (modul === 'm5') return ['gehe', 'drehe', 'wiederhole', 'falls', 'bis'].includes(b.b);             // wie r5_bedingungen
  if (modul === 'm6') return ['gehe', 'gehenach', 'drehe', 'wiederhole', 'bis', 'setze', 'aendere'].includes(b.b);   // wie r6_zaehler
  return false;
}

/** Kürzester Weg (Zahl der Schritte) im Raster mit Wänden, Breitensuche */
function kuerzester(LA, welt) {
  const w = LA.Grid.normalisiere(welt), wand = new Set(w.waende.map(strich)), start = w.figur.x + ',' + w.figur.y;
  const ziel = new Set(w.ziele.map(z => z[0] + ',' + z[1])), dist = { [start]: 0 }, q = [[w.figur.x, w.figur.y]];
  while (q.length) {
    const [x, y] = q.shift(), k = x + ',' + y;
    if (ziel.has(k)) return dist[k];
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const nx = x + dx, ny = y + dy, nk = nx + ',' + ny;
      if (nx < 1 || ny < 1 || nx > w.b || ny > w.h || nk in dist || wand.has(strich([x, y, nx, ny]))) continue;
      dist[nk] = dist[k] + 1; q.push([nx, ny]);
    }
  }
  return null;
}

/** Alle Reihenfolgen eines Ablaufs, die die Bedingungen „a vor b“ erfüllen (wie a1_alltag: ohne „vor“ gilt die Liste als Kette) */
function reihenfolgen(A0) {
  const ids = A0.s.map(x => x[0]), vor = A0.vor || ids.slice(1).map((id, i) => [ids[i], id]), aus = [];
  const geh = (rest, folge) => {
    if (!rest.length) { aus.push(folge); return; }
    for (const id of rest) if (vor.every(([a, b]) => b !== id || folge.includes(a))) geh(rest.filter(x => x !== id), folge.concat(id));
  };
  geh(ids, []);
  return aus;
}

/* ---------- Heft 2 ---------- */
/** Bühnenprojekt aus einer Aufgabe (wie projekt() in r4_ereignisse) */
function buehnenProjekt(t) {
  return { v: 1, titel: 'heft', stufe: 3, szenen: [{ name: '1', hintergrund: t.hintergrund || 'wiese' }], zaehler: [],
    figuren: t.figuren.map(f => ({ id: f.id, art: 'bild', bild: f.bild, start: Object.assign({}, f.start), programm: JSON.parse(JSON.stringify(f.programm)) })) };
}
const ereignis = k => (k === 'start' ? { typ: 'start' } : k.startsWith('tipp:') ? { typ: 'angetippt', figur: k.slice(5) } : { typ: 'knopf', name: k.slice(6) });
/** Alle Eingaben einer Bühnenaufgabe: Start, jede Figur antippen, Knopf A und B */
const eingaben = t => ['start', ...t.figuren.map(f => 'tipp:' + f.id), 'knopf:A', 'knopf:B'];
/** Wirkung einer Eingabe vom Anfang aus (wie wirkung() in r4_ereignisse): je Figur Endlage, Sprechblase, Töne, sichtbar, Rand */
function wirkung(LA, t, k) {
  const s = LA.Buehne.simulate(buehnenProjekt(t), { b: BUEHNE.b, h: BUEHNE.h, maxSchritte: 400, ereignisse: [ereignis(k)] }).abschnitte[0], out = {};
  for (const f of t.figuren) {
    const z = s.zustand.figuren[f.id];
    out[f.id] = { x: z.x, y: z.y, r: z.r, sagt: z.sagt || '', sichtbar: z.sichtbar, toene: s.verlauf.filter(e => e.t === 'ton' && e.figur === f.id).length,
      rand: s.verlauf.some(e => e.t === 'rand' && e.figur === f.id), bewegt: s.verlauf.some(e => e.t === 'schritt' && e.figur === f.id) };
  }
  return out;
}
const tutEtwas = (t, w, fid) => { const f = t.figuren.find(x => x.id === fid), z = w[fid]; return z.x !== f.start.x || z.y !== f.start.y || !!z.sagt || z.toene > 0 || !z.sichtbar || z.bewegt; };
/** Lauf über der Rasterwelt mit Zählern: Endlage, Anstoßen, jede Zähleränderung { z, wert } in der Reihenfolge des Programms */
function zaehlerLauf(LA, welt, programm) {
  const w = LA.Grid.welt(welt), log = [];
  w.zaehler = (z, wert) => log.push({ z, wert });
  let ende = null;
  const ip = LA.Interp.create(programm, w, { automatisch: false, maxSchritte: 2000, onEnde: e => { ende = e; }, onFehler: null });
  ip.start({ typ: 'start' }); ip.bisZumEnde();
  const z = w.zustand(), werte = {};
  for (const e of log) werte[e.z] = e.wert;
  return { log, werte, figur: [z.figur.x, z.figur.y], stoss: w.verlauf.some(e => e.t === 'stoss'), ende: ende && ende.grund, gesammelt: z.gesammelt.length };
}
/** Sortiermaschine: Kiste eines Dings nach dem Entscheidungsbaum { frage: { farbe | form | gross }, ja, nein } (Blatt: Name der Kiste) */
function kiste(baum, ding) {
  if (typeof baum === 'string') return baum;
  const [k, v] = Object.entries(baum.frage)[0];
  return kiste(ding[k] === v ? baum.ja : baum.nein, ding);
}
/** Knoten eines Programms an einem Pfad wie in programm.js ([skript, 'tue', i, 'tue', j …]) */
function knotenBei(programm, pfad) { let k = programm.skripte[pfad[0]]; for (let i = 1; i < pfad.length; i++) k = k[pfad[i]]; return k; }

function pruefe(aufgaben) {
  const { LA, a1 } = laden(), fehler = [], info = {};
  const lauf = (welt, programm) => {
    const r = LA.Grid.simulate(welt, programm, { maxSchritte: 2000 });
    return { r, stoss: r.verlauf.some(e => e.t === 'stoss'), spur: r.zustand.spur, ende: r.ende && r.ende.grund };
  };
  for (const [id, t] of Object.entries(aufgaben)) {
    const f = m => fehler.push(id + ': ' + m), modul = id.split('.')[0], i = info[id] = {};
    if (!ARTEN.includes(t.art)) { f('unbekannte Art ' + t.art); continue; }
    if (t.welt) {
      const p = LA.Grid.pruefe(t.welt); if (p.length) f('Welt: ' + p.join('; '));
      for (const key of ['programm', 'loesung']) if (t[key] && t[key].skripte) {
        const pp = LA.Programm && LA.Programm.pruefe ? LA.Programm.pruefe(t[key]) : [];
        if (pp && pp.length) f(key + ': ' + pp.join('; '));
        const nicht = bloecke(tue(t[key])).filter(b => !erlaubt(modul, b));
        if (nicht.length) f(key + ': Befehl passt nicht zum Modul: ' + JSON.stringify(nicht[0]));
      }
    }
    if (t.figuren) for (const fg of t.figuren) {
      const pp = LA.Programm.pruefe(fg.programm); if (pp && pp.length) f(fg.id + ': ' + pp.join('; '));
      const nicht = bloecke(fg.programm.skripte.flatMap(s => s.tue)).filter(b => !erlaubt(modul, b));
      if (nicht.length) f(fg.id + ': Befehl passt nicht zum Modul: ' + JSON.stringify(nicht[0]));
    }
    if (t.welten) for (const w of t.welten) { const p = LA.Grid.pruefe(w); if (p.length) f('Welt: ' + p.join('; ')); }
    if (t.programm && !t.welt) {
      const nicht = bloecke(tue(t.programm)).filter(b => !erlaubt(modul, b));
      if (nicht.length) f('programm: Befehl passt nicht zum Modul: ' + JSON.stringify(nicht[0]));
    }
    const zeige = key => { const l = lauf(t.welt, t[key]); i[key] = { figur: [l.r.zustand.figur.x, l.r.zustand.figur.y], r: l.r.zustand.figur.r, spur: l.spur, amZiel: l.r.amZiel, stoss: l.stoss, ende: l.ende, weg: l.r.weg }; return l; };
    const ohneStoss = (l, key) => { if (l.stoss) f(key + ': Pixel stößt an'); if (l.ende !== 'fertig') f(key + ': Lauf endet mit ' + l.ende); };
    const ohneDoppelt = (l, key) => { const s = striche(l.spur); if (new Set(s).size !== s.length) f(key + ': ein Strich wird doppelt gemalt'); };
    switch (t.art) {
      case 'ankommen': case 'drehen': {
        const l = zeige('programm'); ohneStoss(l, 'programm');
        const z = l.r.zustand.figur;
        if (z.x !== t.erwartet.figur[0] || z.y !== t.erwartet.figur[1]) f(`Pixel kommt bei (${z.x},${z.y}) an, erwartet (${t.erwartet.figur})`);
        if (t.erwartet.r && z.r !== t.erwartet.r) f(`Pixel schaut nach ${z.r}, erwartet ${t.erwartet.r}`);
        break;
      }
      case 'schreiben': case 'sammeln': case 'kurz': {
        const l = zeige('loesung'); ohneStoss(l, 'loesung');
        if (t.art !== 'sammeln' && !l.r.amZiel) f('Lösung kommt nicht ans Ziel');
        if (t.art === 'sammeln' && !l.r.alleDinge) f('Lösung sammelt nicht alles ein');
        if (t.art === 'kurz') {
          const k = kuerzester(LA, t.welt), n = bloecke(tue(t.loesung)).length; i.kuerzester = k;
          if (k == null) f('Ziel nicht erreichbar'); else if (n !== k) f(`Lösung hat ${n} Pfeile, kürzester Weg ${k}`);
        }
        break;
      }
      case 'laeuft': {
        const l = zeige('programm');
        if (l.r.amZiel !== t.erwartet.amZiel) f(`amZiel ist ${l.r.amZiel}, erwartet ${t.erwartet.amZiel}`);
        if (l.stoss !== !!t.erwartet.stoss) f(`Anstoßen ist ${l.stoss}, erwartet ${!!t.erwartet.stoss}`);
        break;
      }
      case 'fehler': {
        const p = zeige('programm'), l = zeige('loesung'); ohneStoss(l, 'loesung');
        if (p.r.amZiel && !p.stoss) f('fehlerhaftes Programm kommt doch ans Ziel');
        if (!l.r.amZiel) f('reparierte Lösung kommt nicht ans Ziel');
        const a = tue(t.programm), b = tue(t.loesung);
        if (a.length !== b.length) f('Lösung hat eine andere Länge');
        const anders = a.map((x, k) => (JSON.stringify(x) !== JSON.stringify(b[k]) ? k : -1)).filter(k => k >= 0);
        if (JSON.stringify(anders) !== JSON.stringify(t.fehler)) f(`Fehlerstellen ${anders}, angegeben ${t.fehler}`);
        break;
      }
      case 'malt': {
        if (!t.welt.malen) f('Welt malt nicht');
        const l = zeige('programm'); ohneStoss(l, 'programm'); ohneDoppelt(l, 'programm');
        if (!gleicheMenge(striche(l.spur), striche(t.erwartet.spur))) f('Bild stimmt nicht mit der angegebenen Lösung überein: ' + JSON.stringify(l.spur));
        if (!bloecke(tue(t.programm)).some(b => b.b === 'wiederhole')) f('ohne Wiederholung');
        break;
      }
      case 'muster': {
        const p = zeige('programm'), l = zeige('loesung'); ohneStoss(p, 'programm'); ohneDoppelt(p, 'programm');
        if (!gleicheMenge(striche(p.spur), striche(l.spur))) f('kurzes Programm malt ein anderes Bild');
        if (bloecke(tue(t.programm)).some(b => b.b === 'wiederhole')) f('langes Programm hat schon eine Wiederholung');
        if (!tue(t.loesung).some(b => b.b === 'wiederhole')) f('Lösung ohne Wiederholung');
        if (bloecke(tue(t.loesung)).length >= tue(t.programm).length) f('Lösung ist nicht kürzer');
        break;
      }
      case 'baue': {
        const l = zeige('loesung'); ohneStoss(l, 'loesung'); ohneDoppelt(l, 'loesung');
        if (!gleicheMenge(striche(l.spur), striche(t.welt.vorlage || []))) f('Lösung malt nicht genau die Vorlage: ' + JSON.stringify(l.spur));
        if (!tue(t.loesung).some(b => b.b === 'wiederhole')) f('Lösung ohne Wiederholung');
        if (!!t.verschachtelt !== (tiefe(tue(t.loesung)) === 2)) f('Verschachtelung passt nicht');
        break;
      }
      case 'wer': {                                   // Wer tut etwas, wenn …? (je Frage die Figuren, die etwas tun)
        for (const q of t.fragen) {
          const w = wirkung(LA, t, q.eingabe), wer = t.figuren.map(x => x.id).filter(id => tutEtwas(t, w, id));
          if (JSON.stringify(wer) !== JSON.stringify(q.wer)) f(`${q.eingabe}: es tun etwas ${JSON.stringify(wer)}, angegeben ${JSON.stringify(q.wer)}`);
        }
        break;
      }
      case 'wo': {                                    // Wo stehen die Figuren nach der Eingabe?
        const w = wirkung(LA, t, t.eingabe); i.wirkung = w;
        for (const [id, xy] of Object.entries(t.erwartet)) {
          if (w[id].x !== xy[0] || w[id].y !== xy[1]) f(`${id} steht bei (${w[id].x},${w[id].y}), erwartet (${xy})`);
          if (w[id].rand) f(id + ' stößt an den Rand');
        }
        if (!Object.keys(t.erwartet).some(id => tutEtwas(t, w, id))) f('die Eingabe bewegt keine Figur');
        break;
      }
      case 'welches': {                               // Welche Eingabe hat diese Wirkung? Genau eine.
        const soll = wirkung(LA, t, t.loesung);
        if (!t.figuren.some(x => tutEtwas(t, soll, x.id))) f('die Lösung tut nichts');
        for (const [id, e] of Object.entries(t.erwartet || {})) for (const [k, v] of Object.entries(e))      // die Wirkung, die im Heft beschrieben ist
          if (soll[id][k] !== v) f(`${id}.${k} ist ${soll[id][k]}, beschrieben ${v}`);
        if (!t.erwartet) f('ohne beschriebene Wirkung (erwartet)');
        const auch = eingaben(t).filter(k => k !== t.loesung && JSON.stringify(wirkung(LA, t, k)) === JSON.stringify(soll));
        if (auch.length) f('dieselbe Wirkung auch mit ' + auch.join(', '));
        if (!t.auswahl.includes(t.loesung)) f('Lösung steht nicht in der Auswahl');
        break;
      }
      case 'kopf': {                                  // Welches Ereignis gehört an den Kopf? Jeder Programmteil tut etwas, Köpfe je Figur verschieden
        for (const fg of t.figuren) {
          const koepfe = fg.programm.skripte.map(s => JSON.stringify(s.wenn));
          if (new Set(koepfe).size !== koepfe.length) f(fg.id + ': zwei Programmteile mit demselben Kopf');
          fg.programm.skripte.forEach(s => {
            const k = s.wenn.typ === 'start' ? 'start' : s.wenn.typ === 'angetippt' ? 'tipp:' + fg.id : 'knopf:' + s.wenn.name;
            if (!tutEtwas(t, wirkung(LA, t, k), fg.id)) f(fg.id + ': Programmteil „' + k + '“ tut nichts');
          });
        }
        break;
      }
      case 'weg': {                                   // Welchen Weg nimmt Pixel? (Bedingungen, wie ankommen)
        const l = zeige('programm'); ohneStoss(l, 'programm');
        if (!l.r.amZiel) f('Pixel kommt nicht zum Stern');
        if (!bloecke(tue(t.programm)).some(b => b.b === 'falls' || b.b === 'bis')) f('ohne Bedingung');
        break;
      }
      case 'bedingung': {                             // Welche Bedingung fehlt? Nur mit der Lösung kommt Pixel ohne Anstoßen zum Stern.
        const mit = bed => { const p = JSON.parse(JSON.stringify(t.programm)); knotenBei(p, t.pfad).bed = bed; return lauf(t.welt, p); };
        t.auswahl.forEach((bed, k) => {
          const l = mit(bed), ok = l.r.amZiel && !l.stoss && l.ende === 'fertig';
          if (ok !== (k === t.loesung)) f(`Bedingung ${JSON.stringify(bed)}: ${ok ? 'kommt auch zum Stern' : 'kommt nicht zum Stern'}`);
          if (k === t.loesung) i.programm = { weg: l.r.weg };
        });
        if (JSON.stringify(knotenBei(t.programm, t.pfad).bed) !== JSON.stringify(t.auswahl[t.loesung])) f('Programm enthält nicht die Lösung');
        break;
      }
      case 'welten': {                                // Ein Programm für drei Welten: überall ohne Anstoßen zum Stern, Wege verschieden
        const wege = t.welten.map((w, k) => {
          const l = lauf(w, t.programm);
          if (!l.r.amZiel || l.stoss || l.ende !== 'fertig') f(`Welt ${k + 1}: Pixel kommt nicht ohne Anstoßen zum Stern`);
          return JSON.stringify(l.r.weg);
        });
        if (new Set(wege).size !== wege.length) f('zwei Welten mit demselben Weg');
        break;
      }
      case 'sortier': {                               // Sortiermaschine: Kisten aus dem Entscheidungsbaum
        const ist = t.dinge.map(d => kiste(t.baum, d));
        if (JSON.stringify(ist) !== JSON.stringify(t.loesung)) f(`Kisten ${ist}, angegeben ${t.loesung}`);
        if (new Set(ist).size < 2) f('alles kommt in dieselbe Kiste');
        break;
      }
      case 'zaehlerEnde': {                           // Was zeigt der Zähler am Ende?
        const l = zaehlerLauf(LA, t.welt, t.programm);
        if (l.stoss) f('Pixel stößt an'); if (l.ende !== 'fertig') f('Lauf endet mit ' + l.ende);
        if (l.werte[t.zaehler] !== t.erwartet) f(`Zähler ${t.zaehler} zeigt ${l.werte[t.zaehler]}, erwartet ${t.erwartet}`);
        break;
      }
      case 'tabelle': {                               // Wertetabelle: Wert nach jeder Zähler-Karte
        const l = zaehlerLauf(LA, t.welt, t.programm), werte = l.log.map(e => e.wert);
        if (JSON.stringify(werte) !== JSON.stringify(t.erwartet)) f(`Werte ${werte}, angegeben ${t.erwartet}`);
        break;
      }
      case 'setzen': {                                // Setzen oder ändern? Nur das Verb der Lösung ergibt den Zielwert.
        const mit = verb => { const p = JSON.parse(JSON.stringify(t.programm)); knotenBei(p, t.pfad).b = verb; return zaehlerLauf(LA, t.welt, p).werte[t.zaehler]; };
        if (knotenBei(t.programm, t.pfad).b !== t.loesung) f('Programm enthält nicht die Lösung');
        if (mit(t.loesung) !== t.ziel) f(`mit ${t.loesung} zeigt der Zähler ${mit(t.loesung)}, Ziel ${t.ziel}`);
        const anders = t.loesung === 'setze' ? 'aendere' : 'setze';
        if (mit(anders) === t.ziel) f(`auch mit ${anders} zeigt der Zähler ${t.ziel}`);
        break;
      }
      case 'einsammeln': {                            // Münzen nach jeder Karte (Programm ohne Wiederholung)
        const bl = tue(t.programm), werte = bl.map((b, k) => zaehlerLauf(LA, t.welt, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bl.slice(0, k + 1) }] }).gesammelt);
        const l = zaehlerLauf(LA, t.welt, t.programm);
        if (l.stoss) f('Pixel stößt an');
        if (JSON.stringify(werte) !== JSON.stringify(t.erwartet)) f(`Münzen ${werte}, angegeben ${t.erwartet}`);
        if (l.gesammelt !== (t.welt.dinge || []).length) f('nicht alle Münzen eingesammelt');
        i.programm = { weg: LA.Grid.simulate(t.welt, t.programm, { maxSchritte: 2000 }).weg };
        break;
      }
      case 'ablauf': case 'ordnen': case 'fehlt': case 'anleitung': {
        const A0 = a1.ABLAEUFE[t.ablauf]; if (!A0) { f('unbekannter Ablauf ' + t.ablauf); break; }
        const ids = A0.s.map(x => x[0]), alle = reihenfolgen(A0), key = x => x.join(',');
        i.richtig = alle; i.symbole = Object.fromEntries(A0.s);
        const gez = t.gezeigt.filter(x => x != null);
        if (gez.some(x => !ids.includes(x)) || new Set(gez).size !== gez.length) f('gezeigte Schritte passen nicht zum Ablauf');
        if (t.art === 'ordnen') {
          if (gez.length !== ids.length) f('nicht alle Schritte gezeigt');
          if (!alle.some(r => key(r) === key(t.loesung))) f('Lösung ist keine richtige Reihenfolge');
          if (alle.some(r => key(r) === key(gez))) f('gezeigte Reihenfolge ist schon richtig');
          i.auchRichtig = alle.filter(r => key(r) !== key(t.loesung));
        } else if (t.art === 'fehlt') {
          const luecke = t.gezeigt.indexOf(null), [ab, s] = t.loesung.split('.');
          if (luecke < 0) f('keine Lücke');
          if (ab !== t.ablauf) f('Lösung gehört nicht zum Ablauf');
          const voll = t.gezeigt.slice(); voll[luecke] = s;
          if (!alle.some(r => key(r) === key(voll))) f('mit der Lösung entsteht keine richtige Reihenfolge');
          if (!t.auswahl.includes(t.loesung)) f('Lösung steht nicht in der Auswahl');
          for (const x of t.auswahl) { const [a2, s2] = x.split('.'); if (!a1.ABLAEUFE[a2] || !a1.ABLAEUFE[a2].s.some(e => e[0] === s2)) f('unbekannte Auswahl ' + x); else if (x !== t.loesung && a2 === t.ablauf) f('Ablenker aus demselben Ablauf: ' + x); }
          i.auswahlSymbole = Object.fromEntries(t.auswahl.map(x => { const [a2, s2] = x.split('.'); return [x, a1.ABLAEUFE[a2].s.find(e => e[0] === s2)[1]]; }));
        } else if (!alle.some(r => key(r) === key(gez))) f('gezeigte Reihenfolge ist nicht richtig');
        break;
      }
    }
  }
  return { fehler, info };
}

module.exports = { pruefe, reihenfolgen, kuerzester, bloecke, strich, buehnenProjekt, wirkung, eingaben, zaehlerLauf, kiste, knotenBei, BUEHNE };

if (require.main === module) {
  const { fehler } = pruefe(require(path.join(__dirname, '..', '..', 'heft', 'aufgaben.json')).aufgaben);
  if (fehler.length) { console.error('Heftaufgaben stimmen nicht:\n  ' + fehler.join('\n  ')); process.exit(1); }
  console.log('Alle Heftaufgaben nachgerechnet.');
}
