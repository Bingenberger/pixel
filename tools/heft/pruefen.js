/* pruefen.js – rechnet jede Aufgabe aus heft/aufgaben.json nach (CODING_LERNAPPS.md 5.12: „der Build bricht ab, wenn eine nicht stimmt“).
   Rasteraufgaben mit LA.Grid.simulate, Abläufe mit den Daten aus a1_alltag (LA.app.ABLAEUFE).
   pruefe(aufgaben) → { fehler: [Text], info: { id: { … abgeleitet: Endzustand, Spur, weitere richtige Reihenfolgen … } } }
   Aufruf von der Kommandozeile: node tools/heft/pruefen.js (Ausgabe der Fehler, Exitcode 1 bei Fehlern). */
'use strict';
const path = require('path');
const { laden } = require('./kern.js');

const ARTEN = ['ablauf', 'ordnen', 'fehlt', 'anleitung', 'ankommen', 'drehen', 'schreiben', 'sammeln', 'kurz', 'laeuft', 'fehler', 'malt', 'muster', 'baue'];
const strich = s => { const a = s[0] + ',' + s[1], b = s[2] + ',' + s[3]; return a < b ? a + '-' + b : b + '-' + a; };
const striche = spur => spur.map(strich);
const gleicheMenge = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const tue = p => p.skripte[0].tue;

/** Alle Blöcke (auch in Wiederholungen) */
function bloecke(liste, aus = []) { for (const b of liste) { aus.push(b); if (b.tue) bloecke(b.tue, aus); } return aus; }
function tiefe(liste) { return Math.max(0, ...liste.map(b => (b.b === 'wiederhole' ? 1 + tiefe(b.tue) : 0))); }

/** Befehle, die im Modul vorkommen dürfen (Heft folgt den Stufen der Apps) */
function erlaubt(modul, b) {
  if (modul === 'm1') return (b.b === 'gehenach' && b.n == null) || (b.b === 'gehe' && b.n === 1) || b.b === 'drehe';
  if (modul === 'm2') return ['gehenach', 'gehe', 'drehe'].includes(b.b);
  return ['gehenach', 'gehe', 'drehe', 'wiederhole'].includes(b.b);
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
      for (const key of ['programm', 'loesung']) if (t[key]) {
        const pp = LA.Programm && LA.Programm.pruefe ? LA.Programm.pruefe(t[key]) : [];
        if (pp && pp.length) f(key + ': ' + pp.join('; '));
        const nicht = bloecke(tue(t[key])).filter(b => !erlaubt(modul, b));
        if (nicht.length) f(key + ': Befehl passt nicht zum Modul: ' + JSON.stringify(nicht[0]));
      }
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

module.exports = { pruefe, reihenfolgen, kuerzester, bloecke, strich };

if (require.main === module) {
  const { fehler } = pruefe(require(path.join(__dirname, '..', '..', 'heft', 'aufgaben.json')).aufgaben);
  if (fehler.length) { console.error('Heftaufgaben stimmen nicht:\n  ' + fehler.join('\n  ')); process.exit(1); }
  console.log('Alle Heftaufgaben nachgerechnet.');
}
