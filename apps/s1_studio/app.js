/* s1_studio – Studio (CODING_LERNAPPS.md 5.9), Version 1 aus Auftrag 11, Version 2 aus Auftrag 15 (Blockstufen 3 bis 6:
   Ereignisse, Nachrichten, Szenen, Knöpfe, Textfelder, Steuerkreuz, Entscheidungen, Zähler, Frage und Antwort).
   Ein freier Modus „studio“: Projektliste, Editor mit Bühne, Auftragskarten der Stufen 1 bis 6, Export und Import,
   Ansehen-Modus (K3). Projekte liegen im Projektspeicher des Kerns (K1, ctx.store):
     "studio" → { liste: [ids], karten: { kartenId: 1 }, n: nächste Nummer }      "p:<id>" → Projekt (Format LA.Buehne)
   Logik ohne DOM (für tasks.test.js): KARTEN, karteProjekt, pruefeKarte, freiStufen, leseIndex. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const Bu = () => LA.Buehne;
  const t = (k, v) => LA.t(k, v);
  const kopie = x => JSON.parse(JSON.stringify(x));
  const MAX_PROJEKTE = 12;
  const STUFEN = [1, 2, 3, 4, 5, 6];                                // Version 2: alle Blockstufen
  const MAX_SZENEN = 4;

  /* ================================================================ Auftragskarten (D3) */
  const B = (b, f, tue) => Object.assign({ b }, f, tue ? { tue } : {});
  const fig = (bild, x, y, r, tue) => ({ bild, start: { x, y, r }, programm: { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: tue || [] }] } });
  const alleBloecke = p => { const out = []; for (const f of p.figuren) LA.Programm.jeder(f.programm, b => out.push(b)); return out; };
  const hat = (p, name) => alleBloecke(p).some(b => b.b === name);
  const sim = p => Bu().simulate(p, { maxSchritte: 600 });
  const toene = s => s.verlauf.filter(e => e.t === 'ton').map(e => e.ton);
  const figurMit = (p, s, bild) => { const f = p.figuren.find(x => x.bild === bild); return f ? s.zustand.figuren[f.id] : null; };
  const enthaelt = (text, wort) => String(text || '').toLowerCase().includes(wort);
  const sprechen = (p, s) => new Set(s.verlauf.filter(e => e.t === 'sage' && e.text.trim()).map(e => e.figur)).size;

  /* Stufen 3 bis 6: Figuren mit mehreren Programmteilen, Knöpfe, Textfelder. Prüfungen bekommen dazu L(ereignisse, antworten):
     ein Lauf mit Eingaben nacheinander (Antippen, Knopf, Pfeiltaste), je Eingabe ein Abschnitt (LA.Buehne.simulate). */
  const W = { start: { typ: 'start' }, tipp: { typ: 'angetippt' }, knopf: name => ({ typ: 'knopf', name }), taste: richtung => ({ typ: 'taste', richtung }),
    nachricht: name => ({ typ: 'nachricht', name }), szene: name => ({ typ: 'szene', name }) };
  const T = (wenn, tue) => ({ wenn, tue });
  const figS = (bild, x, y, r, ...teile) => ({ bild, start: { x, y, r }, programm: { v: 1, skripte: teile } });
  const knopfS = (name, x, y, ...teile) => ({ art: 'knopf', name, start: { x, y, r: 'rechts' }, programm: { v: 1, skripte: teile } });
  const textS = (name, text, x, y) => ({ art: 'textfeld', name, text, start: { x, y, r: 'rechts' }, programm: { v: 1, skripte: [] } });
  const Z = name => ({ z: name });
  const wer = (p, x) => p.figuren.find(f => f.bild === x || f.name === x) || null;
  const tippe = (p, x) => { const f = wer(p, x); return f ? Bu().antippen(p, f.id) : []; };
  const oft = (n, evs) => Array.from({ length: n }, () => evs).flat();
  const bloeckeVon = f => { const out = []; LA.Programm.jeder(f.programm, b => out.push(b)); return out; };
  const bedingungen = p => alleBloecke(p).filter(b => b.bed).map(b => b.bed);
  const hatEreignis = (p, typ) => p.figuren.some(f => f.programm.skripte.some(s => s.wenn.typ === typ));
  const knoepfe = p => p.figuren.filter(f => f.art === 'knopf');
  const textfelder = p => p.figuren.filter(f => f.art === 'textfeld');
  /** alles, was nach dem Start passiert (Antippen eines Knopfs gibt zwei Abschnitte: angetippt und Knopf gedrückt) */
  const nachStart = r => ({ verlauf: r.abschnitte.slice(1).flatMap(a => a.verlauf) });
  /** je Eingabe (Liste von Ereignissen, z. B. ein Antippen) ein Stück Verlauf */
  const jeEingabe = (r, n) => { const ab = r.abschnitte.slice(1), out = []; for (let i = 0; i < ab.length; i += n) out.push({ verlauf: ab.slice(i, i + n).flatMap(a => a.verlauf) }); return out; };
  const sagtIn = (abschnitt, wort) => abschnitt.verlauf.some(e => e.t === 'sage' && enthaelt(e.text, wort));
  const sagtIrgendwo = (s, wort) => s.verlauf.some(e => e.t === 'sage' && enthaelt(e.text, wort));
  /** falls-Blöcke mit einer Bedingung, die bed(b) erfüllt, und darin (auch tiefer) ein Block namens name */
  const fallsMit = (p, bed, name) => alleBloecke(p).some(b => b.b === 'falls' && bed(b.bed) && bloeckeVon({ programm: { v: 1, skripte: [{ wenn: W.start, tue: b.tue }] } }).some(x => x.b === name));
  /** Antworten für ein Quiz: die Texte der Antwort-Bedingungen in Programmreihenfolge */
  const richtigeAntworten = p => bedingungen(p).filter(b => b.t === 'antwort').map(b => b.text);

  /* art: ausprobieren (frage: Anzahl Antworten, richtig), verändern und erfinden (auftraege: Prüfung am Programm oder am Lauf,
     null = das Kind hakt selbst ab). Texte in texts.json unter karte.<id>.* */
  const KARTEN = [
    { id: 's1a', stufe: 1, art: 'ausprobieren', hg: 'wiese', frage: { n: 3, richtig: 1 },
      figuren: [fig('pixel', 3, 6, 'rechts', [B('sage', { text: 'Hallo!' }), B('gehe', { n: 4 }), B('sage', { text: 'Ich bin da!' })])] },
    { id: 's1b', stufe: 1, art: 'ausprobieren', hg: 'wiese', frage: { n: 3, richtig: 0 },
      figuren: [fig('katze', 3, 4, 'rechts', [B('sage', { text: 'Hallo, Hund!' }), B('warte', { n: 2 }), B('gehe', { n: 3 })]),
        fig('hund', 13, 4, 'links', [B('warte', { n: 1 }), B('sage', { text: 'Hallo, Katze!' }), B('gehe', { n: 3 })])] },
    { id: 's1c', stufe: 1, art: 'veraendern', hg: 'wiese',
      figuren: [fig('pixel', 2, 6, 'rechts', [B('gehe', { n: 3 }), B('sage', { text: 'Fertig!' })])],
      auftraege: [
        (p, s) => { const z = figurMit(p, s, 'pixel'); return !!z && z.x === 8 && z.y === 6; },
        (p, s) => { const z = figurMit(p, s, 'pixel'); return !!z && enthaelt(z.sagt, 'juhu'); },
        (p, s) => { const l = s.verlauf.filter(e => e.t !== 'rand'); return l.length > 0 && l[l.length - 1].t === 'ton'; }] },
    { id: 's1d', stufe: 1, art: 'veraendern', hg: 'zimmer',
      figuren: [fig('pixel', 8, 4, 'oben', [B('ton', { ton: 'c' }), B('ton', { ton: 'd' }), B('ton', { ton: 'e' })])],
      auftraege: [
        (p, s) => toene(s).join(',').startsWith('c,d,e,f,g'),
        p => hat(p, 'warte')] },
    { id: 's1e', stufe: 1, art: 'erfinden', hg: 'wiese', heft: true,
      figuren: [fig('katze', 4, 4, 'rechts')],
      auftraege: [p => p.figuren.length >= 2, (p, s) => sprechen(p, s) >= 2, null] },
    { id: 's1f', stufe: 1, art: 'erfinden', hg: 'wald', heft: true,
      figuren: [],
      auftraege: [
        (p, s) => s.verlauf.some(e => e.t === 'sichtbar' && !e.wert),
        (p, s) => { const i = s.verlauf.findIndex(e => e.t === 'sichtbar' && !e.wert); return i >= 0 && s.verlauf.slice(i).some(e => e.t === 'schritt' || e.t === 'springe') && s.verlauf.slice(i).some(e => e.t === 'sichtbar' && e.wert); },
        null] },
    { id: 's2a', stufe: 2, art: 'ausprobieren', hg: 'wiese', frage: { n: 3, richtig: 2 },
      figuren: [fig('pixel', 6, 4, 'oben', [B('wiederhole', { n: 4 }, [B('gehe', { n: 3 }), B('drehe', { r: 'rechts' })])])] },
    { id: 's2b', stufe: 2, art: 'ausprobieren', hg: 'leer', frage: { n: 3, richtig: 1 },
      figuren: [fig('ball', 2, 6, 'rechts', [B('immer', {}, [B('gehe', { n: 13 }), B('drehe', { r: 'rechts' }), B('drehe', { r: 'rechts' })])])] },
    { id: 's2c', stufe: 2, art: 'veraendern', hg: 'zimmer',
      figuren: [fig('pixel', 8, 4, 'oben', [B('wiederhole', { n: 3 }, [B('ton', { ton: 'c' }), B('warte', { n: 1 })])])],
      auftraege: [
        (p, s) => toene(s).length === 6,
        (p, s) => { const l = toene(s); return l.length >= 4 && l.every((x, i) => x === (i % 2 ? 'g' : 'c')); }] },
    { id: 's2d', stufe: 2, art: 'veraendern', hg: 'wiese',
      figuren: [fig('pixel', 2, 2, 'rechts', [B('wiederhole', { n: 2 }, [B('gehe', { n: 1 }), B('drehe', { r: 'links' }), B('gehe', { n: 1 }), B('drehe', { r: 'rechts' })])])],
      auftraege: [
        (p, s) => { const z = figurMit(p, s, 'pixel'); return !!z && z.x === 7 && z.y === 7; },
        (p, s) => { const z = figurMit(p, s, 'pixel'); return !!z && enthaelt(z.sagt, 'geschafft'); },
        p => alleBloecke(p).filter(b => b.b === 'wiederhole').length === 1] },
    { id: 's2e', stufe: 2, art: 'erfinden', hg: 'nacht', heft: true,
      figuren: [],
      auftraege: [
        p => p.figuren.length >= 2,
        p => p.figuren.filter(f => { let w = false; LA.Programm.jeder(f.programm, b => { if (b.b === 'wiederhole' || b.b === 'immer') w = true; }); return w; }).length >= 2,
        (p, s) => toene(s).length > 0] },
    { id: 's2f', stufe: 2, art: 'erfinden', hg: 'wiese', heft: true,
      figuren: [fig('hase', 3, 3, 'rechts')],
      auftraege: [p => hat(p, 'immer'), (p, s) => s.verlauf.some(e => e.t === 'schritt') && !s.verlauf.some(e => e.t === 'rand'), null] },

    /* ---------- Stufe 3: Ereignisse, Nachrichten, Szenen, Knöpfe, Steuerkreuz ---------- */
    { id: 's3a', stufe: 3, art: 'ausprobieren', hg: 'zimmer', frage: { n: 3, richtig: 1 }, eingabe: true,
      figuren: [figS('katze', 8, 5, 'rechts', T(W.tipp, [B('sage', { text: 'Miau!' }), B('ton', { ton: 'g' })]))] },
    { id: 's3b', stufe: 3, art: 'ausprobieren', hg: 'wiese', frage: { n: 3, richtig: 1 },
      figuren: [figS('pixel', 3, 4, 'rechts', T(W.start, [B('sage', { text: 'Los geht’s!' }), B('warte', { n: 2 }), B('sende', { name: 'los' })])),
        figS('hund', 12, 4, 'links', T(W.nachricht('los'), [B('gehe', { n: 3 }), B('sage', { text: 'Wau!' })]))] },
    { id: 's3c', stufe: 3, art: 'veraendern', hg: 'zimmer', beispiel: 'klick',            // Beispielprojekt Klick-Spiel
      figuren: [figS('katze', 4, 6, 'rechts', T(W.tipp, [B('ton', { ton: 'c' })]), T(W.nachricht('singen'), [B('ton', { ton: 'g' })])),
        figS('hund', 10, 6, 'links', T(W.tipp, [B('ton', { ton: 'e' })])),
        knopfS('Alle', 6, 2, T(W.tipp, [B('sende', { name: 'singen' })]))],
      auftraege: [
        (p, s, L) => sagtIn(nachStart(L([W.start].concat(tippe(p, 'katze')))), 'miau'),
        (p, s, L) => { const h = wer(p, 'hund'); return !!h && nachStart(L([W.start].concat(tippe(p, 'Alle')))).verlauf.some(e => e.t === 'ton' && e.figur === h.id); },
        (p, s, L) => p.figuren.filter(f => f.art === 'bild' && nachStart(L([W.start].concat(Bu().antippen(p, f.id)))).verlauf.some(e => e.t === 'ton')).length >= 3] },
    { id: 's3d', stufe: 3, art: 'veraendern', hg: 'wiese', steuer: true,
      figuren: [figS('pixel', 8, 6, 'rechts', T(W.taste('rechts'), [B('gehenach', { r: 'rechts' })]), T(W.taste('links'), [B('gehenach', { r: 'links' })]))],
      auftraege: [
        (p, s, L) => { const f = wer(p, 'pixel'); return !!f && L([W.start, W.taste('oben')]).zustand.figuren[f.id].y > f.start.y; },
        (p, s, L) => { const f = wer(p, 'pixel'); return !!f && L([W.start, W.taste('unten')]).zustand.figuren[f.id].y < f.start.y; },
        (p, s, L) => { const f = wer(p, 'pixel'); if (!f) return false; const r = L([W.start, W.taste('rechts'), W.taste('oben'), W.taste('links'), W.taste('unten')]).abschnitte; return r.slice(1).every(a => a.verlauf.some(e => e.t === 'ton' && e.figur === f.id)); }] },
    { id: 's3e', stufe: 3, art: 'erfinden', hg: 'wald', heft: true,
      figuren: [figS('eule', 5, 7, 'rechts', T(W.start, [B('sage', { text: 'Es wird Nacht …' })]))],
      auftraege: [
        p => p.szenen.length >= 2,
        (p, s) => { const i = s.verlauf.findIndex(e => e.t === 'szene'); return i >= 0 && hatEreignis(p, 'szene') && s.verlauf.slice(i + 1).some(e => e.t !== 'szene'); },
        null] },
    { id: 's3f', stufe: 3, art: 'erfinden', hg: 'leer', heft: true, figuren: [],
      auftraege: [
        p => knoepfe(p).length >= 1,
        (p, s, L) => knoepfe(p).some(k => nachStart(L([W.start].concat(Bu().antippen(p, k.id)))).verlauf.length > 0),
        null] },

    /* ---------- Stufe 4: Entscheidungen ---------- */
    { id: 's4a', stufe: 4, art: 'ausprobieren', hg: 'wiese', frage: { n: 3, richtig: 2 },
      figuren: [figS('pixel', 8, 5, 'rechts', T(W.start, [B('falls', { bed: { t: 'muenze' }, sonst: [B('sage', { text: 'Zahl!' })] }, [B('sage', { text: 'Kopf!' })])]))] },
    { id: 's4b', stufe: 4, art: 'ausprobieren', hg: 'leer', frage: { n: 3, richtig: 1 },
      figuren: [figS('ball', 2, 6, 'rechts', T(W.start, [B('immer', {}, [B('gehe', { n: 1 }), B('falls', { bed: { t: 'beruehrt', was: 'rand' } }, [B('drehe', { r: 'rechts' }), B('drehe', { r: 'rechts' })])])]))] },
    { id: 's4c', stufe: 4, art: 'veraendern', hg: 'wiese', beispiel: 'fang', steuer: true,   // Beispielprojekt Fang-Spiel
      szenen: [{ name: 'Spiel', hintergrund: 'wiese' }, { name: 'Gewonnen', hintergrund: 'nacht' }],
      figuren: [
        figS('pixel', 3, 3, 'rechts', ...['oben', 'rechts', 'unten', 'links'].map(r => T(W.taste(r), [B('gehenach', { r })]))),
        figS('ball', 8, 8, 'rechts', T(W.start, [B('immer', {}, [B('gehe', { n: 1 }),
          B('falls', { bed: { t: 'beruehrt', was: 'rand' } }, [B('drehe', { r: 'rechts' }), B('drehe', { r: 'rechts' })]),
          B('falls', { bed: { t: 'beruehrt', was: 'f1' } }, [B('sage', { text: 'Gefangen!' })])])]))],
      auftraege: [
        p => fallsMit(p, b => b.t === 'beruehrt' && b.was !== 'rand', 'ton'),
        p => alleBloecke(p).some(b => b.b === 'falls' && b.bed.t === 'beruehrt' && b.bed.was !== 'rand' && b.tue.some(x => x.b === 'szene' && x.name === p.szenen[1].name)),
        p => { const b = wer(p, 'ball'); return !!b && bloeckeVon(b).some(x => x.b === 'immer' && x.tue.some(y => y.b === 'gehe' && typeof y.n === 'number' && y.n >= 2)); }] },
    { id: 's4d', stufe: 4, art: 'veraendern', hg: 'wiese',
      figuren: [figS('pixel', 3, 6, 'rechts', T(W.start, [B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })])]))],
      auftraege: [
        (p, s) => { const z = figurMit(p, s, 'pixel'); return !!z && enthaelt(z.sagt, 'geschafft'); },
        (p, s) => { const z = figurMit(p, s, 'pixel'); return !!z && z.x === 1 && s.verlauf.some(e => e.t === 'schritt' && e.nach && e.nach[0] === 16); }] },
    { id: 's4e', stufe: 4, art: 'erfinden', hg: 'wiese', heft: true, steuer: true,
      figuren: [figS('pixel', 3, 3, 'rechts')],
      auftraege: [p => hatEreignis(p, 'taste'), p => bedingungen(p).some(b => b.t === 'beruehrt' && b.was !== 'rand'), null] },
    { id: 's4f', stufe: 4, art: 'erfinden', hg: 'wald', heft: true, figuren: [],
      auftraege: [p => bedingungen(p).some(b => b.t === 'muenze'), p => alleBloecke(p).some(b => b.b === 'falls' && Array.isArray(b.sonst) && b.sonst.length > 0), null] },

    /* ---------- Stufe 5: Zähler ---------- */
    { id: 's5a', stufe: 5, art: 'ausprobieren', hg: 'wiese', frage: { n: 3, richtig: 2 },
      figuren: [figS('pixel', 3, 6, 'rechts', T(W.start, [B('setze', { z: 'Schritte', n: 0 }), B('wiederhole', { n: 5 }, [B('gehe', { n: 1 }), B('aendere', { z: 'Schritte', n: 1 })])]))] },
    { id: 's5b', stufe: 5, art: 'ausprobieren', hg: 'zimmer', frage: { n: 3, richtig: 0 }, eingabe: true,
      figuren: [figS('katze', 8, 5, 'rechts', T(W.start, [B('setze', { z: 'Treffer', n: 0 })]),
        T(W.tipp, [B('aendere', { z: 'Treffer', n: 1 }), B('falls', { bed: { t: 'zaehler', z: 'Treffer', op: '=', n: 3 } }, [B('sage', { text: 'Drei!' })])]))] },
    { id: 's5c', stufe: 5, art: 'veraendern', hg: 'leer', beispiel: 'zaehl',               // Beispielprojekt Zähl-App
      figuren: [knopfS('+1', 2, 3, T(W.tipp, [B('aendere', { z: 'Anzahl', n: 1 })])), knopfS('0', 6, 3, T(W.tipp, [B('setze', { z: 'Anzahl', n: 0 })])),
        figS('pixel', 12, 6, 'links', T(W.start, [B('setze', { z: 'Anzahl', n: 0 }), B('sage', { text: 'Zähl mit mir!' })]))],
      auftraege: [
        (p, s, L) => { const plus = tippe(p, '+1'); return knoepfe(p).some(k => { const r = L([W.start].concat(plus, plus, Bu().antippen(p, k.id))); return r.zustand.zaehler.Anzahl === 1; }); },
        (p, s, L) => sagtIrgendwo(L([W.start].concat(oft(12, tippe(p, '+1')))), 'zehn')] },
    { id: 's5d', stufe: 5, art: 'veraendern', hg: 'wiese',
      figuren: [figS('ball', 8, 6, 'rechts', T(W.tipp, [B('aendere', { z: 'Punkte', n: 1 }), B('gehezu', { x: { zufall: [1, 16] }, y: { zufall: [1, 12] } })])),
        figS('pixel', 2, 2, 'rechts', T(W.start, [B('setze', { z: 'Punkte', n: 0 }), B('sage', { text: 'Fang den Ball!' })]))],
      auftraege: [
        (p, s, L) => L([W.start].concat(oft(3, tippe(p, 'ball')))).zustand.zaehler.Punkte === 6,
        (p, s, L) => sagtIrgendwo(L([W.start].concat(oft(12, tippe(p, 'ball')))), 'gewonnen')] },
    { id: 's5e', stufe: 5, art: 'erfinden', hg: 'leer', heft: true, figuren: [],
      auftraege: [
        p => hat(p, 'setze') || hat(p, 'aendere'),
        (p, s, L) => knoepfe(p).some(k => nachStart(L([W.start].concat(Bu().antippen(p, k.id)))).verlauf.some(e => e.t === 'zaehler')),
        null] },
    { id: 's5f', stufe: 5, art: 'erfinden', hg: 'wiese', heft: true, figuren: [],
      auftraege: [
        p => bedingungen(p).some(b => b.t === 'zaehler'),
        p => JSON.stringify(p.figuren.map(f => f.programm)).includes('"zufall"'),
        null] },

    /* ---------- Stufe 6: App-Bausteine (Frage und Antwort, Textfelder) ---------- */
    { id: 's6a', stufe: 6, art: 'ausprobieren', hg: 'zimmer', frage: { n: 3, richtig: 0 },
      figuren: [figS('pixel', 8, 5, 'rechts', T(W.start, [B('frage', { text: 'Wie heißt du?' }), B('sage', { text: 'Schöner Name!' })]))] },
    { id: 's6b', stufe: 6, art: 'ausprobieren', hg: 'leer', frage: { n: 3, richtig: 2 }, eingabe: true,
      figuren: [knopfS('Hallo', 3, 4, T(W.tipp, [B('setzetext', { feld: 'Anzeige', text: 'Hallo!' })])), textS('Anzeige', '', 8, 8)] },
    { id: 's6c', stufe: 6, art: 'veraendern', hg: 'zimmer', beispiel: 'quiz',               // Beispielprojekt Quiz
      figuren: [figS('pixel', 3, 6, 'rechts', T(W.start, [B('setze', { z: 'Punkte', n: 0 }), B('setzetext', { feld: 'Punkte', text: Z('Punkte') }),
        B('frage', { text: 'Wie viel ist 3 + 4?' }),
        B('falls', { bed: { t: 'antwort', text: '7' }, sonst: [B('sage', { text: 'Leider falsch.' })] }, [B('sage', { text: 'Richtig!' }), B('aendere', { z: 'Punkte', n: 1 })]),
        B('setzetext', { feld: 'Punkte', text: Z('Punkte') })])), textS('Punkte', '0', 10, 10)],
      auftraege: [
        p => alleBloecke(p).filter(b => b.b === 'frage').length >= 2,
        (p, s, L) => (L([W.start], richtigeAntworten(p)).zustand.zaehler.Punkte || 0) >= 2,
        (p, s, L) => { const r = L([W.start], richtigeAntworten(p)); return (r.zustand.zaehler.Punkte || 0) >= 2 && sagtIrgendwo(r, 'super'); }] },
    { id: 's6d', stufe: 6, art: 'veraendern', hg: 'zimmer', beispiel: 'wuerfel',            // Beispielprojekt Würfel-App
      figuren: [knopfS('Würfeln', 2, 3, T(W.tipp, [B('setze', { z: 'Würfel', n: { zufall: [1, 6] } }), B('setzetext', { feld: 'Augen', text: Z('Würfel') })])),
        textS('Augen', '?', 8, 6), figS('pixel', 13, 3, 'links', T(W.start, [B('sage', { text: 'Drück auf „Würfeln“!' })]))],
      auftraege: [
        (p, s, L) => {
          const tipp = tippe(p, 'Würfeln'), ab = jeEingabe(L([W.start].concat(oft(40, tipp))), tipp.length);
          const sechs = a => a.verlauf.some(e => e.t === 'text' && e.text === '6'), spricht = a => a.verlauf.some(e => e.t === 'sage' && e.text.trim());
          return ab.some(a => sechs(a) && spricht(a)) && ab.some(a => !sechs(a) && !spricht(a));
        },
        (p, s, L) => new Set(L([W.start].concat(oft(6, tippe(p, 'Würfeln')))).verlauf.filter(e => e.t === 'text' && /^[1-6]$/.test(e.text)).map(e => e.figur)).size >= 2] },
    { id: 's6e', stufe: 6, art: 'erfinden', hg: 'zimmer', heft: true, figuren: [figS('eule', 4, 5, 'rechts')],
      auftraege: [p => alleBloecke(p).filter(b => b.b === 'frage').length >= 3, p => bedingungen(p).some(b => b.t === 'antwort') && hat(p, 'aendere'), null] },
    { id: 's6f', stufe: 6, art: 'erfinden', hg: 'leer', heft: true, figuren: [],
      auftraege: [
        p => knoepfe(p).length >= 1 && textfelder(p).length >= 1,
        (p, s, L) => knoepfe(p).some(k => nachStart(L([W.start].concat(Bu().antippen(p, k.id)))).verlauf.some(e => e.t === 'text')),
        null] }
  ];
  const karte = id => KARTEN.find(k => k.id === id) || null;

  /** Neues Projekt aus einer Karte (Kopie, die Karte bleibt unverändert). */
  function karteProjekt(id) {
    const k = karte(id);
    if (!k) return null;
    const p = Bu().neu(t('karte.' + id + '.titel'), k.stufe);
    p.szenen[0].hintergrund = k.hg;
    if (k.szenen) p.szenen = kopie(k.szenen);
    k.figuren.forEach((f, i) => p.figuren.push(Object.assign({ id: 'f' + (i + 1), art: 'bild' }, kopie(f))));
    p.zaehler = zaehlerIn(p);
    p.karte = { id, erledigt: [] };
    return p;
  }

  /** Aufträge einer Karte am Projekt prüfen: je Auftrag true/false, null = selbst abhaken. Ein einmal geschaffter Auftrag bleibt abgehakt. */
  function pruefeKarte(projekt) {
    const k = projekt && projekt.karte && karte(projekt.karte.id);
    if (!k || !k.auftraege) return [];
    let s = null;
    const lauf = () => s || (s = sim(projekt));
    const L = (ereignisse, antworten) => Bu().simulate(projekt, { maxSchritte: 600, ereignisse, antworten });
    return k.auftraege.map((fn, i) => {
      if (projekt.karte.erledigt.includes(i)) return true;
      if (!fn) return null;
      try { return !!fn(projekt, lauf(), L); } catch (e) { return false; }
    });
  }

  /** Namen der Zähler im Projekt, in der Reihenfolge des Auftretens (Blöcke, Bedingungen, Werte) */
  function zaehlerIn(p) {
    const out = [];
    const neu = n => { if (typeof n === 'string' && n.trim() && !out.includes(n)) out.push(n); };
    const wert = v => { if (v && typeof v === 'object' && typeof v.z === 'string') neu(v.z); };
    for (const f of p.figuren) LA.Programm.jeder(f.programm, b => {
      if (b.b === 'setze' || b.b === 'aendere') neu(b.z);
      if (b.bed && b.bed.t === 'zaehler') { neu(b.bed.z); wert(b.bed.n); }
      for (const v of Object.values(b)) wert(v);
    });
    return out;
  }
  /** Namen der Nachrichten im Projekt (sende und „Wenn ich Nachricht … empfange“) */
  function nachrichtenIn(p) {
    const out = [];
    for (const f of p.figuren) {
      for (const s of f.programm.skripte) if (s.wenn.typ === 'nachricht' && !out.includes(s.wenn.name)) out.push(s.wenn.name);
      LA.Programm.jeder(f.programm, b => { if (b.b === 'sende' && typeof b.name === 'string' && !out.includes(b.name)) out.push(b.name); });
    }
    return out;
  }
  /** Hat das Projekt Programmteile, die auf Eingaben warten (Antippen, Knopf, Pfeiltaste)? */
  const wartetAufEingabe = p => p.figuren.some(f => f.programm.skripte.some(s => ['angetippt', 'knopf', 'taste'].includes(s.wenn.typ)));

  /** Freigeschaltete Stufen: Stufe 1 immer, jede weitere, wenn alle Karten der vorigen erledigt sind (automatische Freischaltung, 5.9),
      oder bis zur vorab freigegebenen Stufe der Lehrkraft. Eine festgehaltene Stufe (Vorgabe blockStufe) ist die einzige. */
  function freiStufen(index, vg) {
    if (vg && vg.stufe) return [vg.stufe];
    const bis = (vg && vg.freigabe) || 1;
    const out = [STUFEN[0]];
    for (let i = 1; i < STUFEN.length; i++) {
      const vorige = KARTEN.filter(k => k.stufe === STUFEN[i - 1]);
      if (STUFEN[i] <= bis || vorige.every(k => index.karten[k.id])) out.push(STUFEN[i]); else break;
    }
    return out;
  }

  /* ---------- Vorgabe der Lehrkraft (Auftrag 16): Einstellungen der App, gesetzt über Kursbaukasten, LearningView oder Lehrkraftbereich ---------- */
  const pruefsumme = str => { let x = 0x811c9dc5; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16).padStart(8, '0'); };
  const START_MAX = 20000;                                          // eigenes Startprojekt als Text: höchstens 20 000 Zeichen (Link, LearningView-Vorlage)
  const ganz = (v, min, max, sonst) => { const n = Number(v); return Number.isInteger(n) && n >= min && n <= max ? n : sonst; };
  /** settings (ctx.settings) → { stufe: 0 frei | 1–6 fest, freigabe: 1–6, karte: id | '', start: Projekt | null, auftrag: Text, maxFiguren: 1–8 } */
  function vorgabe(settings) {
    const s = settings && typeof settings === 'object' ? settings : {};
    const karteId = typeof s.karte === 'string' && karte(s.karte) ? s.karte : '';
    let start = null;
    if (!karteId && typeof s.startprojekt === 'string' && s.startprojekt.trim() && s.startprojekt.length <= START_MAX) {
      start = Bu().pruefe(s.startprojekt).projekt || null;
      if (start) delete start.karte;
    }
    const mf = Number(s.maxFiguren);
    return {
      kennung: karteId ? 'karte:' + karteId : start ? 'start:' + pruefsumme(s.startprojekt) : '',
      stufe: ganz(s.blockStufe, 1, 6, 0),
      freigabe: ganz(s.freigabe, 1, 6, 1),
      karte: karteId,
      start,
      auftrag: typeof s.auftrag === 'string' ? s.auftrag.trim().slice(0, 200) : '',
      maxFiguren: Number.isFinite(mf) && s.maxFiguren !== '' && s.maxFiguren != null ? Math.max(1, Math.min(Bu().GRENZEN.figuren, Math.round(mf))) : Bu().GRENZEN.figuren
    };
  }

  /* ---------- Bausteine-Nachweis (5.9, Beobachtungshilfe, keine Bewertung) ---------- */
  const BAUSTEINE = ['reihenfolge', 'wiederholung', 'ereignisse', 'entscheidung', 'zaehler'];
  const KURZ = { reihenfolge: 'Re', wiederholung: 'Wi', ereignisse: 'Er', entscheidung: 'En', zaehler: 'Zä' };
  /** Welche Grundbausteine kommen im Projekt vor? Reihenfolge: zwei Blöcke nacheinander (auch in einer Klammer) · Wiederholung:
      wiederhole, immer, wiederhole bis · Ereignisse: ein Programmteil mit Blöcken, der nicht mit Start beginnt · Entscheidung: falls,
      wiederhole bis · Zähler: setze, ändere, Zähler in einer Bedingung oder als Wert. */
  function bausteine(p) {
    const r = { reihenfolge: false, wiederholung: false, ereignisse: false, entscheidung: false, zaehler: false };
    const folge = liste => { if (Array.isArray(liste) && liste.length >= 2) r.reihenfolge = true; };
    for (const f of p.figuren) {
      for (const sk of f.programm.skripte) { folge(sk.tue); if (sk.wenn.typ !== 'start' && sk.tue.length) r.ereignisse = true; }
      LA.Programm.jeder(f.programm, b => {
        folge(b.tue); folge(b.sonst);
        if (['wiederhole', 'immer', 'bis'].includes(b.b)) r.wiederholung = true;
        if (['falls', 'bis'].includes(b.b)) r.entscheidung = true;
        if (['setze', 'aendere'].includes(b.b) || (b.bed && b.bed.t === 'zaehler')) r.zaehler = true;
        for (const v of Object.values(b)) if (v && typeof v === 'object' && typeof v.z === 'string') r.zaehler = true;
      });
    }
    return r;
  }
  /** Nachweis aus dem Projektspeicher eines Kindes: { projekte: [{ id, titel, stufe, bausteine: [...], gelaufen, projekt }], karten } */
  function nachweis(daten) {
    const d = daten && typeof daten === 'object' ? daten : {};
    const index = leseIndex(d.studio);
    const projekte = [];
    for (const id of index.liste) {
      const p = Bu().pruefe(d['p:' + id]).projekt;
      if (!p) continue;
      const b = bausteine(p);
      projekte.push({ id, titel: p.titel, stufe: p.stufe, bausteine: BAUSTEINE.filter(k => b[k]), gelaufen: !!index.gelaufen[id], projekt: p });
    }
    return { projekte, karten: Object.keys(index.karten).length };
  }
  /** K4: kurzer Nachweis für cmi.suspend_data (in der Lernplattform bei den Versuchsdaten lesbar), ohne Projekte. */
  function scormInfo(pdata) {
    const n = nachweis(pdata && pdata.app);
    return { karten: n.karten, projekte: n.projekte.map(x => ({ t: x.titel.slice(0, 28).trim(), s: x.stufe, b: x.bausteine.map(k => KURZ[k]).join(' '), g: x.gelaufen ? 1 : 0 })) };
  }

  /** Inhaltsverzeichnis des Projektspeichers, robust gegen fehlende oder fremde Daten. */
  function leseIndex(daten) {
    const d = daten && typeof daten === 'object' ? daten : {};
    const liste = Array.isArray(d.liste) ? d.liste.filter(x => typeof x === 'string').slice(0, MAX_PROJEKTE) : [];
    const karten = {};
    if (d.karten && typeof d.karten === 'object') for (const k of KARTEN) if (d.karten[k.id]) karten[k.id] = 1;
    const gelaufen = {};
    if (d.gelaufen && typeof d.gelaufen === 'object') for (const id of liste) if (d.gelaufen[id] === 1) gelaufen[id] = 1;
    const out = { liste, karten, n: Number.isInteger(d.n) && d.n > 0 ? d.n : liste.length + 1, gelaufen };
    const v = d.vorgabe;                                            // Projekt aus der Vorgabe der Lehrkraft: { k: Kennung der Vorgabe, id }
    if (v && typeof v === 'object' && typeof v.k === 'string' && liste.includes(v.id)) out.vorgabe = { k: v.k.slice(0, 40), id: v.id };
    return out;
  }
  const anteil = index => Object.keys(index.karten).length / KARTEN.length;

  /* ================================================================ Darstellung */
  const h = (...a) => LA.h(...a);
  const TEMPI = [700, 400, 150];
  let tempoStufe = 1;
  const knopf = (cls, icon, label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }), label, icon);
  const sprich = text => LA.speech.button(() => text);
  const dateiName = titel => (String(titel).replace(/[\\/:*?"<>|]+/g, '').trim() || t('bu.titel')) + '.codingprojekt';
  const bildSvg = bild => `<svg viewBox="-50 -50 100 100" aria-hidden="true">${Bu().figurInnen({ bild }, 'ruhig')}</svg>`;
  /** Bild einer Figur für Leisten: Tierbild, Knopf oder Textfeld (verkleinert) */
  const figurSvg = f => (f.art === 'knopf' || f.art === 'textfeld'
    ? `<svg viewBox="${-Bu().breite(f) * 50} -50 ${Bu().breite(f) * 100} 100" aria-hidden="true">${Bu().elementSvg(f, '')}</svg>` : bildSvg(f.bild));
  const RICHTUNG4 = ['links', 'oben', 'unten', 'rechts'];
  const PFEIL = { oben: 'M12 5l7 9H5z', unten: 'M12 19l7-9H5z', links: 'M5 12l9-7v14z', rechts: 'M19 12l-9-7v14z' };
  /** Steuerkreuz (Pfeiltasten auf dem Bildschirm, 5.5 Stufe 3): vier große Knöpfe in einer Reihe */
  function steuerkreuz(fn) {
    return h('div', { class: 'st-steuer', role: 'group', 'aria-label': t('st.steuer') }, RICHTUNG4.map(r =>
      h('button', { type: 'button', class: 'btn st-pfeil', 'data-r': r, 'aria-label': t('st.pfeil', { name: t('bl.w.' + r) }), title: t('st.pfeil', { name: t('bl.w.' + r) }),
        html: `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="${PFEIL[r]}" fill="currentColor"/></svg>`, onclick: () => fn(r) })));
  }
  /** Antwortfeld für „frage … und merke die Antwort“: steht unter der Bühne, solange eine Figur fragt */
  function antwortFeld(fn) {
    const frage = h('p', { class: 'st-frage-t' });
    const inp = h('input', { type: 'text', class: 'st-antwort-in', maxlength: 40, autocomplete: 'off', spellcheck: 'false', 'aria-label': t('st.antwort') });
    const ok = h('button', { type: 'submit', class: 'btn btn-primary st-antwort-ok', text: t('st.antwort.ok') });
    const el = h('form', { class: 'st-frage-box', hidden: true }, frage, h('div', { class: 'st-antwort-zeile' }, inp, ok));
    el.addEventListener('submit', e => { e.preventDefault(); const v = inp.value; el.hidden = true; fn(v); });
    return {
      el,
      zeige(text) { frage.textContent = text; inp.value = ''; el.hidden = false; inp.focus(); },
      zu() { el.hidden = true; }
    };
  }
  /** Zähleranzeige unter der Bühne: Name und Wert je Zähler */
  function zaehlerAnzeige() {
    const el = h('div', { class: 'st-zaehler', role: 'group', 'aria-label': t('st.zaehler'), hidden: true });
    let werte = {};
    const zeige = namen => {
      el.replaceChildren(...namen.map(n => h('span', { class: 'st-z', 'data-z': n }, h('span', { class: 'st-z-name', text: n }), h('strong', { class: 'st-z-wert', text: String(werte[n] || 0) }))));
      el.hidden = !namen.length;
    };
    return { el, zeige, setze(name, wert, namen) { werte[name] = wert; zeige(namen); }, leer(namen) { werte = {}; zeige(namen); } };
  }

  /** Der Arbeitsplatz eines Kindes: wechselt zwischen Projektliste, Karten und Editor. */
  function studio(box, ctx) {
    const st = ctx.store;
    const S = { index: leseIndex(st.get('studio')), aufraeumen: null };
    const VG = vorgabe(ctx.settings);                               // Vorgabe der Lehrkraft (Auftrag 16)
    const frei = () => freiStufen(S.index, VG);
    /** Gilt der Auftrag der Lehrkraft für dieses Projekt? Mit Karte oder Startprojekt nur dort, sonst überall. */
    const lkAuftrag = id => (VG.auftrag && (!VG.kennung || (S.index.vorgabe && S.index.vorgabe.id === id)) ? VG.auftrag : '');
    const root = h('div', { class: 'st' });
    box.append(root);
    if (ctx.onLeave) ctx.onLeave(() => { if (S.aufraeumen) S.aufraeumen(); });

    const sichereIndex = () => st.set('studio', S.index);
    const projekt = id => { const r = Bu().pruefe(st.get('p:' + id)); return r.projekt; };
    function speichere(id, p) {
      const r = st.set('p:' + id, p);
      if (!r.ok) LA.shell.toast(t(r.grund === 'voll' ? 'st.voll' : 'st.nichtGespeichert'));
      return r.ok;
    }
    function neuesProjekt(p) {
      if (S.index.liste.length >= MAX_PROJEKTE) { LA.shell.toast(t('st.max', { n: MAX_PROJEKTE })); return null; }
      const id = String(S.index.n);
      if (!speichere(id, p)) return null;
      S.index.n++;
      S.index.liste.unshift(id);
      sichereIndex();
      return id;
    }
    function wechsle(fn) { if (S.aufraeumen) { S.aufraeumen(); S.aufraeumen = null; } root.replaceChildren(); fn(); root.scrollIntoView && g.scrollTo && g.scrollTo(0, 0); }

    /* ---------- Projektliste ---------- */
    function liste() {
      wechsle(() => {
        const n = S.index.liste.length;
        const datei = h('input', { type: 'file', accept: '.codingprojekt,.json,application/json', class: 'st-datei', hidden: true });
        datei.addEventListener('change', () => { const f = datei.files && datei.files[0]; datei.value = ''; if (f) importiere(f); });
        const kopf = h('div', { class: 'st-listenkopf' },
          h('div', { class: 'prompt-row' }, h('h2', { class: 'st-h', text: t('st.projekte') }), sprich(t('st.projekte.sprich'))),
          h('p', { class: 'st-zahl', text: t('st.anzahl', { n, max: MAX_PROJEKTE }) }),
          VG.auftrag && !VG.kennung ? h('div', { class: 'prompt-row st-lk' }, h('p', { class: 'st-lk-t' }, h('strong', { text: t('st.lk') }), ' ', h('span', { text: VG.auftrag })), sprich(t('st.lk') + ' ' + VG.auftrag)) : null,
          h('div', { class: 'st-aktionen' },
            knopf('btn-primary st-neu', 'play', t('st.neu'), () => neuWahl()),
            knopf('st-karten-k', 'star', t('st.karten'), () => kartenListe()),
            knopf('st-import', 'more', t('st.import'), () => datei.click()), datei));
        const grid = h('div', { class: 'st-projekte', role: 'list' });
        for (const id of S.index.liste) {
          const p = projekt(id);
          if (!p) continue;
          const k = p.karte && karte(p.karte.id);
          grid.append(h('div', { class: 'st-projekt', role: 'listitem', 'data-id': id },
            h('button', { type: 'button', class: 'st-oeffnen', 'aria-label': t('st.oeffnen', { titel: p.titel }), onclick: () => editor(id) },
              h('span', { class: 'st-vorschau', html: Bu().vorschau(p) }),
              h('span', { class: 'st-titel', text: p.titel }),
              k ? h('span', { class: 'st-karte-chip', text: t('art.' + k.art) + (S.index.karten[k.id] ? ' ✓' : '') }) : null),
            h('div', { class: 'st-pknoepfe' },
              h('button', { type: 'button', class: 'btn st-export', text: t('st.export'), onclick: () => exportiere(p) }),
              h('button', { type: 'button', class: 'btn st-loeschen', 'aria-label': t('st.loeschen.aria', { titel: p.titel }), text: t('st.loeschen'), onclick: () => loesche(id, p) }))));
        }
        if (!grid.children.length) grid.append(h('p', { class: 'st-leer', text: t('st.leer') }));
        root.append(h('section', { class: 'st-liste' }, kopf, grid));
      });
    }
    function neuWahl() {
      const fs = frei();
      if (fs.length === 1) return neuAnlegen(fs[0]);
      const body = h('div', { class: 'st-wahl' }, fs.map(s => h('button', { type: 'button', class: 'btn st-stufe-w', 'data-stufe': s, text: t('st.stufe.' + s), onclick: () => { dlg.close(); neuAnlegen(s); } })));
      const dlg = LA.shell.dialog({ title: t('st.stufe.frage'), body, actions: [{ label: t('st.abbrechen'), esc: true }] });
    }
    function neuAnlegen(stufe) {
      const p = Bu().neu(t('st.titel.neu', { n: S.index.n }), stufe);
      Bu().figur(p, 'pixel');
      const id = neuesProjekt(p);
      if (id) editor(id);
    }
    function loesche(id, p) {
      LA.shell.dialog({ title: t('st.loeschen.frage', { titel: p.titel }), actions: [
        { label: t('st.loeschen.nein'), esc: true },
        { label: t('st.loeschen.ja'), primary: true, onclick: () => { st.set('p:' + id, undefined); S.index.liste = S.index.liste.filter(x => x !== id); delete S.index.gelaufen[id]; if (S.index.vorgabe && S.index.vorgabe.id === id) delete S.index.vorgabe; sichereIndex(); liste(); } }] });
    }
    function exportiere(p) { LA.storage.download(dateiName(p.titel), JSON.stringify(p, null, 1), 'application/json'); }
    function importiere(datei) {
      const melde = (key, v) => LA.shell.dialog({ title: t('st.import.titel'), text: t(key, v), cls: 'st-import-dlg', actions: [{ label: t('st.ok'), primary: true, esc: true }] });
      if (datei.size > Bu().GRENZEN.bytes) return melde('st.import.gross');
      const fr = new FileReader();
      fr.onerror = () => melde('st.import.kaputt');
      fr.onload = () => {
        const r = Bu().pruefe(String(fr.result || ''));
        if (!r.projekt) return melde('st.import.' + r.grund);
        if (r.projekt.karte && !karte(r.projekt.karte.id)) delete r.projekt.karte;
        const id = neuesProjekt(r.projekt);
        if (!id) return;
        liste();
        melde('st.import.ok', { titel: r.projekt.titel });
      };
      fr.readAsText(datei);
    }

    /* ---------- Auftragskarten ---------- */
    /** Auftragskarten: Reiter je Stufe, darunter die Karten dieser Stufe (ohne Rollen, D14). Gezeigt wird zuerst die höchste
        freigeschaltete Stufe mit offenen Karten. */
    function kartenListe(stufe) {
      wechsle(() => {
        const fs = frei();
        if (!STUFEN.includes(stufe)) stufe = fs.find(x => KARTEN.some(k => k.stufe === x && !S.index.karten[k.id])) || fs[fs.length - 1];
        const offen = fs.includes(stufe);
        const reiter = h('div', { class: 'st-stufen-reiter', role: 'group', 'aria-label': t('st.stufe') }, h('span', { class: 'st-stufe-l', 'aria-hidden': 'true', text: t('st.stufe') }),
          ...STUFEN.map(x => {
            const alle = KARTEN.filter(k => k.stufe === x), fertig = alle.every(k => S.index.karten[k.id]);
            return h('button', { type: 'button', class: 'btn st-stufe-r' + (fs.includes(x) ? '' : ' is-gesperrt'), 'data-stufe': x, 'aria-pressed': x === stufe ? 'true' : 'false',
              'aria-label': t('st.stufe.' + x) + (fertig ? ', ' + t('st.erledigt') : fs.includes(x) ? '' : ', ' + t('st.gesperrt.kurz')), title: t('st.stufe.' + x),
              text: String(x) + (fertig ? ' ✓' : ''), onclick: () => kartenListe(x) });
          }));
        const grid = h('div', { class: 'st-karten', role: 'list' });
        for (const k of KARTEN.filter(x => x.stufe === stufe)) {
          const fertig = !!S.index.karten[k.id];
          grid.append(h('button', { type: 'button', class: 'st-karte art-' + k.art + (fertig ? ' is-erledigt' : ''), role: 'listitem', 'data-karte': k.id, disabled: !offen,
            'aria-label': t('art.' + k.art) + ': ' + t('karte.' + k.id + '.titel') + (fertig ? ', ' + t('st.erledigt') : ''), onclick: () => karteOeffnen(k.id) },
            h('span', { class: 'st-art', text: t('art.' + k.art) }),
            h('span', { class: 'st-ktitel', text: t('karte.' + k.id + '.titel') }),
            fertig ? h('span', { class: 'st-haken', 'aria-hidden': 'true', text: '✓' }) : null));
        }
        root.append(h('section', { class: 'st-kartenliste' },
          h('div', { class: 'st-listenkopf' }, knopf('st-zurueck', 'back', t('st.zurListe'), () => liste()),
            h('div', { class: 'prompt-row' }, h('h2', { class: 'st-h', text: t('st.karten') }), sprich(t('st.karten.sprich'))), reiter),
          h('h3', { class: 'st-stufe-h', text: t('st.stufe.' + stufe) }), ...(offen ? [] : [h('p', { class: 'st-gesperrt', text: VG.stufe ? t('st.gesperrt.fest', { s: VG.stufe }) : t('st.gesperrt', { s: stufe - 1 }) })]), grid));
      });
    }
    function karteOeffnen(kid) {
      const vorhanden = S.index.liste.find(id => { const p = projekt(id); return p && p.karte && p.karte.id === kid; });
      if (vorhanden) return editor(vorhanden);
      const id = neuesProjekt(karteProjekt(kid));
      if (id) editor(id);
    }
    function karteErledigt(kid) {
      if (S.index.karten[kid]) return;
      const vorher = frei().length;
      S.index.karten[kid] = 1;
      sichereIndex();
      ctx.done({ anteil: anteil(S.index) });
      LA.feedback.tone();
      const neuFrei = frei().length > vorher;
      LA.shell.toast(t(neuFrei ? 'st.freigeschaltet' : 'st.karte.geschafft', { s: frei().slice(-1)[0] }));
    }

    /* ---------- Editor ---------- */
    function editor(id) {
      const p = projekt(id);
      if (!p) return liste();
      wechsle(() => bearbeite(id, p));
    }
    function bearbeite(id, p) {
      const E = { sel: p.figuren[0] ? p.figuren[0].id : null, ip: null, schrittIp: null, ortFertig: null, gefragt: false, antwort: null, wahl: [], beds: [], eingabe: false };
      const fs = frei();
      const sichern = () => speichere(id, p);
      const selFig = () => p.figuren.find(f => f.id === E.sel) || null;

      // Kopf: zurück, Titel, Stufe, Export
      const titelK = h('button', { type: 'button', class: 'btn st-titel-k', 'aria-label': t('st.umbenennen'), text: p.titel, onclick: () => umbenennen() });
      const stufeK = h('div', { class: 'st-stufen', role: 'group', 'aria-label': t('st.stufe') });
      // Stufe: ein Knopf „Stufe 3“; antippen zeigt die freigeschalteten Stufen zur Wahl
      const zeigeStufen = () => {
        const l = STUFEN.filter(s => fs.includes(s) || s === p.stufe);
        stufeK.replaceChildren(...(l.length > 1 ? [h('button', { type: 'button', class: 'btn st-stufe-wahl', 'aria-label': t('st.stufe.wechseln', { s: p.stufe }), text: t('st.stufe.kurz', { s: p.stufe }), onclick: () => {
          const body = h('div', { class: 'st-wahl' }, l.map(s => h('button', { type: 'button', class: 'btn st-stufe-k', 'data-stufe': s, 'aria-pressed': s === p.stufe ? 'true' : 'false', text: t('st.stufe.' + s),
            onclick: () => { dlg.close(); if (s !== p.stufe) { halt(); p.stufe = s; sichern(); baueEditor(); zeigeStufen(); zeigeFiguren(); zeigeSteuer(); } } })));
          const dlg = LA.shell.dialog({ title: t('st.stufe.frage'), body, cls: 'st-dlg', actions: [{ label: t('st.abbrechen'), esc: true }] });
        } })] : []));
      };
      zeigeStufen();
      const kopf = h('div', { class: 'st-kopf' }, knopf('st-zurueck', 'back', t('st.zurListe'), () => liste()), titelK, stufeK,
        h('button', { type: 'button', class: 'btn st-export', text: t('st.export'), onclick: () => exportiere(p) }));

      // Karte
      const kartenBox = h('div', { class: 'st-auftrag' });

      // Programm
      const progH = h('h2', { class: 'st-bh' });
      const progHost = h('div', { class: 'st-editor' });
      const info = h('p', { class: 'st-info', 'aria-live': 'polite' });
      // Bühne, Eingabe, Figuren
      const buehneHost = h('div', { class: 'st-buehne-feld' });
      const ansicht = Bu().ansicht(buehneHost, p, { tempo: TEMPI[tempoStufe], onFeld: ort => feld(ort),
        onFigur: id => (E.ip && !E.ortFertig ? eingabe(Bu().antippen(p, id)) : false),
        onZaehler: (name, wert) => zAnz.setze(name, wert, zNamen()) });
      const zAnz = zaehlerAnzeige();
      const zNamen = () => { p.zaehler = zaehlerIn(p).slice(0, LA.Programm.GRENZEN.zaehler); return p.zaehler; };
      const antwort = antwortFeld(v => { if (E.ip) { E.eingabe = true; E.ip.antwort(v); } });
      const steuer = steuerkreuz(r => eingabe([{ typ: 'taste', richtung: r }]));
      const start = knopf('btn-primary st-start', 'play', t('k.start'), () => lauf(false));
      const stopp = knopf('st-stopp', 'stop', t('k.stopp'), () => halt());
      const schritt = knopf('st-schritt', 'step', t('k.schritt'), () => { if (E.schrittIp && E.ip === E.schrittIp) E.ip.schritt(); else lauf(true); });
      const tempo = h('button', { type: 'button', class: 'btn st-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; ansicht.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
      const zeigeTempo = () => { tempo.textContent = t('k.tempo') + ': ' + t('k.tempo.' + tempoStufe); };
      zeigeTempo();
      const anfang = knopf('st-anfang', 'rewind', t('k.anfang'), () => { halt(); ansicht.set(p); zAnz.leer(zNamen()); });
      const figuren = h('div', { class: 'st-figleiste st-figuren', role: 'group', 'aria-label': t('st.figuren') });
      const hg = h('button', { type: 'button', class: 'btn st-hg', onclick: () => hintergrund() });

      const haupt = h('div', { class: 'st-haupt' },
        h('section', { class: 'st-prog' }, kartenBox, h('div', { class: 'st-kopfzeile' }, progH, info), progHost),
        h('section', { class: 'st-ausgabe' }, h('h2', { class: 'st-bh', text: t('st.ausgabe') }), buehneHost,
          antwort.el, zAnz.el,
          h('div', { class: 'st-eingabe', role: 'group', 'aria-label': t('st.eingabe') }, h('h3', { class: 'st-eh', text: t('st.eingabe') + ':' }), start, stopp, schritt, tempo, anfang, steuer),
          figuren));
      root.append(h('section', { class: 'st-werk' }, kopf, haupt));

      let ed = null;
      function baueEditor() {
        if (ed) { ed.destroy(); ed = null; }
        progHost.replaceChildren();
        const f = selFig();
        progH.textContent = f ? t('st.programm', { name: Bu().figurName(p, f) }) : t('st.programm.leer');
        if (!f) { progHost.append(h('p', { class: 'st-leer', text: t('st.keineFigur') })); return; }
        const andere = Bu().bloeckeIn(p) - LA.Programm.zaehle(f.programm);
        const frei = Math.max(0, Bu().GRENZEN.bloecke - andere);        // Grenze 200 je Projekt; die Zahl erscheint erst kurz davor
        const namen = {};
        for (const x of p.figuren) if (x.art === 'bild') namen[x.id] = Bu().figurName(p, x);
        LA.Blocks.figurNamen(namen);
        listen(f);
        ed = LA.Blocks.editor(progHost, f.programm, { layout: 'stapel', stufe: p.stufe, kategorien: true, maxBloecke: frei < 40 ? frei : 0,
          ereignisWahl: p.stufe >= 3 ? E.wahl : undefined, skriptNeu: p.stufe >= 3, bedingungen: p.stufe >= 4 ? E.beds : undefined, bedFelder: ['n', 'text'],
          namen: feld => namenFuer(feld),
          werte: (feld, b, art) => (p.stufe < 5 ? [] : zaehlerIn(p).map(z => ({ z })).concat(art === 'wert' ? [{ zufall: [1, 6] }, { zufall: [1, 10] }] : [])),
          onChange: prog => {
            if (zaehlerIn(Object.assign({}, p, { figuren: p.figuren.map(x => (x === f ? Object.assign({}, x, { programm: prog }) : x)) })).length > LA.Programm.GRENZEN.zaehler) {
              LA.shell.toast(t('st.zaehler.max', { n: LA.Programm.GRENZEN.zaehler }));
              setTimeout(() => { if (ed) ed.rueckgaengig(); }, 0);      // vierter Zähler: zurücknehmen (5.5: höchstens 3)
              return;
            }
            f.programm = prog; sichern(); pruefe(); listen(f); zAnz.leer(zNamen()); zeigeSteuer(); zustand();
          },
          ortWahl: (alt, fertig) => { halt(); E.ortFertig = fertig; ansicht.waehleFeld(true); ansicht.marke(alt); info.replaceChildren(h('span', { text: t('st.ort') }), h('button', { type: 'button', class: 'btn st-ort-ab', text: t('st.abbrechen'), onclick: () => ortEnde(null) })); } });
      }
      /** Auswahllisten des Editors (Ereignisse, Bedingungen) zum Projekt passend; dieselben Felder, damit der Editor sie sieht */
      function listen(f) {
        const ev = [{ typ: 'start' }];
        if (p.stufe >= 3) {
          ev.push({ typ: 'angetippt' });
          for (const k of p.figuren.filter(x => x.art === 'knopf')) ev.push({ typ: 'knopf', name: k.name });
          for (const r of ['oben', 'unten', 'links', 'rechts']) ev.push({ typ: 'taste', richtung: r });
          const nachr = nachrichtenIn(p);
          for (const n of nachr.length ? nachr : [t('bl.vorgabe.nachricht')]) ev.push({ typ: 'nachricht', name: n });
          for (const sz of p.szenen) ev.push({ typ: 'szene', name: sz.name });
        }
        E.wahl.splice(0, E.wahl.length, ...ev);
        const bd = [{ t: 'beruehrt', was: 'rand' }, { t: 'beruehrt', was: 'figur' }];
        for (const x of p.figuren) if (x.art === 'bild' && (!f || x.id !== f.id)) bd.push({ t: 'beruehrt', was: x.id });
        bd.push({ t: 'frei', wo: 'vorn' }, { t: 'muenze' });
        if (p.stufe >= 5) { const zs = zaehlerIn(p); for (const z of zs.length ? zs : [t('bl.vorgabe.zaehler')]) for (const op of ['=', '<', '>']) bd.push({ t: 'zaehler', z, op, n: 0 }); }
        if (p.stufe >= 6) bd.push({ t: 'antwort', text: '' });
        E.beds.splice(0, E.beds.length, ...bd);
      }
      /** bekannte Namen für Namensfelder: Zähler, Nachrichten, Szenen, Textfelder */
      function namenFuer(feld) {
        if (feld === 'z') return zaehlerIn(p);
        if (feld === 'feld') return p.figuren.filter(x => x.art === 'textfeld').map(x => x.name);
        if (feld === 'name') return nachrichtenIn(p).concat(p.szenen.map(sz => sz.name)).filter((x, i, l) => l.indexOf(x) === i);
        return [];
      }
      /** Eingabe während des Laufs: Antippen, Knopf, Pfeil. Ohne laufendes Projekt nichts (Figuren werden dann gewählt oder versetzt). */
      function eingabe(evs) {
        if (!E.ip || !evs.length) return false;
        E.eingabe = true;
        if (E.schrittIp !== E.ip) info.textContent = '';
        for (const ev of evs) E.ip.start(ev);
        zustand();
        return true;
      }
      const steuerNoetig = () => p.stufe >= 3 && p.figuren.some(x => x.programm.skripte.some(sk => sk.wenn.typ === 'taste'));
      const zeigeSteuer = () => { steuer.hidden = !E.ip || !steuerNoetig(); };
      function ortEnde(ort) {
        const fn = E.ortFertig;
        E.ortFertig = null; ansicht.waehleFeld(false); ansicht.marke(null); info.replaceChildren();
        if (fn) fn(ort);
      }
      function feld(ort) {
        if (E.ortFertig) return ortEnde(ort);
        if (E.ip) return;
        const f = selFig();
        ansicht.marke(null);
        if (!f) return;
        f.start.x = Math.min(ort.x, Bu().B - Bu().breite(f) + 1); f.start.y = ort.y;   // Knöpfe und Textfelder ganz auf der Bühne
        sichern(); ansicht.set(p); pruefe();
        info.textContent = t('st.platz', { name: Bu().figurName(p, f), x: ort.x, y: ort.y });
      }
      function zeigeFiguren() {
        figuren.replaceChildren(...p.figuren.map(f => h('button', { type: 'button', class: 'btn st-fig' + (f.art !== 'bild' ? ' is-' + f.art : ''), 'data-id': f.id, 'aria-pressed': f.id === E.sel ? 'true' : 'false',
          'aria-label': Bu().figurName(p, f), onclick: () => { E.sel = f.id; zeigeFiguren(); baueEditor(); zustand(); } },
        h('span', { class: 'st-figbild', html: figurSvg(f) }), h('span', { class: 'st-figname', text: f.art === 'bild' ? Bu().figurName(p, f) : f.name }))));
        if (E.ip) return;                               // während des Laufs nur die Figuren (Platz für das Steuerkreuz)
        const voll = p.figuren.length >= Math.min(Bu().GRENZEN.figuren, VG.maxFiguren);
        figuren.append(h('button', { type: 'button', class: 'btn st-fig-neu', disabled: voll, 'aria-label': t('st.figur.neu'), text: '+ ' + t('st.figur'), onclick: () => figurWahl() }));
        const f = selFig();
        figuren.append(...(f ? [
          f.art === 'bild'
            ? h('button', { type: 'button', class: 'btn st-drehen', text: t('st.drehen'), 'aria-label': t('st.drehen.aria'), onclick: () => { f.start.r = Bu().RICHTUNGEN[(Bu().RICHTUNGEN.indexOf(f.start.r) + 1) % 4]; sichern(); ansicht.set(p); pruefe(); } })
            : h('button', { type: 'button', class: 'btn st-aufschrift', text: t('st.aufschrift'), 'aria-label': t('st.aufschrift.aria', { name: Bu().figurName(p, f) }), onclick: () => elementName(f) }),
          h('button', { type: 'button', class: 'btn st-fig-weg', text: t('st.figur.weg'), 'aria-label': t('st.figur.weg.aria', { name: Bu().figurName(p, f) }), onclick: () => figurWeg(f) })] : []), hg);
        if (p.stufe >= 3) { hg.textContent = t('st.szenen'); hg.setAttribute('aria-label', t('st.szenen')); hg.classList.add('st-szenen-k'); }
        else { hg.textContent = t('st.hintergrund'); hg.setAttribute('aria-label', t('st.hintergrund') + ': ' + t('bu.hg.' + p.szenen[0].hintergrund)); hg.classList.remove('st-szenen-k'); }
      }
      /** Namen abfragen (Knopf, Textfeld, Szene): Dialog mit Eingabe; fertig(name) nur mit Text */
      function nameDialog(titel, alt, fertig) {
        const inp = h('input', { type: 'text', class: 'st-titel-in st-name-in', maxlength: LA.Programm.GRENZEN.name, value: alt || '', autocomplete: 'off', 'aria-label': titel });
        const ok = () => { const v = inp.value.trim(); if (!v) { inp.focus(); return false; } fertig(v.slice(0, LA.Programm.GRENZEN.name)); };
        const dlg = LA.shell.dialog({ title: titel, body: inp, actions: [{ label: t('st.abbrechen'), esc: true }, { label: t('st.ok'), primary: true, onclick: ok }] });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (ok() !== false) dlg.close(); } });
        inp.select();
      }
      const eindeutig = (art, name, ohne) => { const belegt = new Set(p.figuren.filter(x => x.art === art && x !== ohne).map(x => x.name)); let n = name, i = 2; while (belegt.has(n)) n = name + ' ' + i++; return n; };
      function elementNeu(art) {
        nameDialog(t('st.' + art + '.name'), '', name => {
          halt();
          const f = art === 'knopf' ? Bu().knopf(p, name) : Bu().textfeld(p, name, name);
          if (!f) return;
          E.sel = f.id; sichern(); ansicht.set(p); zeigeFiguren(); baueEditor(); pruefe(); zustand();
          info.textContent = t('st.platz.tipp');
        });
      }
      /** Knopf oder Textfeld umbenennen; Programmteile „Wenn Knopf … gedrückt“ und „setze Text von …“ wandern mit */
      function elementName(f) {
        nameDialog(t('st.' + f.art + '.name'), f.name, name => {
          const alt = f.name, neu = eindeutig(f.art, name, f);
          if (neu === alt) return;
          halt();
          f.name = neu;
          if (f.art === 'textfeld' && f.text === alt) f.text = neu;
          for (const x of p.figuren) {
            for (const sk of x.programm.skripte) if (f.art === 'knopf' && sk.wenn.typ === 'knopf' && sk.wenn.name === alt) sk.wenn.name = neu;
            if (f.art === 'textfeld') LA.Programm.jeder(x.programm, b => { if (b.b === 'setzetext' && b.feld === alt) b.feld = neu; });
          }
          sichern(); ansicht.set(p); zeigeFiguren(); baueEditor(); pruefe(); zustand();
        });
      }
      /** Szenen (Stufe 3): bis zu 4, je Name und Hintergrund; „wechsle zu Szene“ und „Wenn Szene beginnt“ wandern beim Umbenennen mit */
      function szenen() {
        const body = h('div', { class: 'st-szenen' });
        let dlg;
        const neuZeichnen = () => {
          body.replaceChildren(...p.szenen.map((sz, i) => h('div', { class: 'st-szene', 'data-i': i },
            h('span', { class: 'st-hgvorschau st-szene-bild', html: `<svg viewBox="0 0 1600 1200" aria-hidden="true">${Bu().hintergrundSvg(sz.hintergrund)}</svg>` }),
            h('button', { type: 'button', class: 'btn st-szene-name', 'aria-label': t('st.szene.umbenennen', { name: sz.name }), text: sz.name, onclick: () => { dlg.close(); nameDialog(t('st.szene.name'), sz.name, n => { szeneUmbenennen(sz, n); szenen(); }); } }),
            h('button', { type: 'button', class: 'btn st-szene-hg', 'aria-label': t('st.szene.hg', { name: sz.name }), text: t('bu.hg.' + sz.hintergrund), onclick: () => { dlg.close(); hintergrund(i, () => szenen()); } }),
            p.szenen.length > 1 ? h('button', { type: 'button', class: 'btn st-szene-weg', 'aria-label': t('st.szene.weg.aria', { name: sz.name }), text: t('st.figur.weg'), onclick: () => { p.szenen.splice(i, 1); sichern(); ansicht.set(p); baueEditor(); neuZeichnen(); } }) : null)));
          if (p.szenen.length < MAX_SZENEN) body.append(h('button', { type: 'button', class: 'btn st-szene-neu', text: '+ ' + t('st.szene.neu'), onclick: () => {
            let n = p.szenen.length + 1;
            while (p.szenen.some(sz => sz.name === t('st.szene') + ' ' + n)) n++;
            p.szenen.push({ name: t('st.szene') + ' ' + n, hintergrund: 'leer' }); sichern(); baueEditor(); neuZeichnen();
          } }));
        };
        neuZeichnen();
        dlg = LA.shell.dialog({ title: t('st.szene.wahl'), body, cls: 'st-dlg st-szenen-dlg', actions: [{ label: t('st.ok'), primary: true, esc: true }] });
      }
      function szeneUmbenennen(sz, name) {
        const alt = sz.name;
        let neu = name, i = 2;
        while (p.szenen.some(x => x !== sz && x.name === neu)) neu = name + ' ' + i++;
        if (neu === alt) return;
        sz.name = neu;
        for (const x of p.figuren) {
          for (const sk of x.programm.skripte) if (sk.wenn.typ === 'szene' && sk.wenn.name === alt) sk.wenn.name = neu;
          LA.Programm.jeder(x.programm, b => { if (b.b === 'szene' && b.name === alt) b.name = neu; });
        }
        sichern(); baueEditor();
      }
      function figurWahl() {
        // ab Stufe 3 auch Knöpfe, ab Stufe 6 Textfelder (zählen zu den 8 Figuren)
        const elemente = [p.stufe >= 3 ? 'knopf' : null, p.stufe >= 6 || p.figuren.some(x => x.art === 'textfeld') ? 'textfeld' : null].filter(Boolean).map(art =>
          h('button', { type: 'button', class: 'btn st-bild st-' + art + '-neu', 'data-art': art, 'aria-label': t('st.' + art + '.neu'), onclick: () => { dlg.close(); elementNeu(art); } },
            h('span', { class: 'st-figbild st-elbild', html: figurSvg({ art, name: '' }) }), h('span', { text: t('st.' + art) })));
        const body = h('div', { class: 'st-bilder' }, ...elemente, ...Object.keys(Bu().BILDER).map(b => h('button', { type: 'button', class: 'btn st-bild', 'data-bild': b, 'aria-label': t('bu.bild.' + b), onclick: () => {
          dlg.close();
          const f = Bu().figur(p, b);
          if (!f) return;
          E.sel = f.id; sichern(); ansicht.set(p); zeigeFiguren(); baueEditor(); pruefe(); zustand();
          info.textContent = t('st.platz.tipp');
        } }, h('span', { class: 'st-figbild', html: bildSvg(b) }), h('span', { text: t('bu.bild.' + b) }))));
        const dlg = LA.shell.dialog({ title: t('st.figur.wahl'), body, cls: 'st-dlg', actions: [{ label: t('st.abbrechen'), esc: true }] });
      }
      function figurWeg(f) {
        const weg = () => { halt(); p.figuren = p.figuren.filter(x => x !== f); E.sel = p.figuren[0] ? p.figuren[0].id : null; sichern(); ansicht.set(p); zeigeFiguren(); baueEditor(); pruefe(); zustand(); };
        if (LA.Programm.zaehle(f.programm) < 3) return weg();
        LA.shell.dialog({ title: t('st.figur.weg.frage', { name: Bu().figurName(p, f) }), actions: [{ label: t('st.loeschen.nein'), esc: true }, { label: t('st.loeschen.ja'), primary: true, onclick: weg }] });
      }
      function hintergrund(i, danach) {
        if (typeof i !== 'number') { if (p.stufe >= 3) return szenen(); i = 0; }
        const body = h('div', { class: 'st-bilder' }, Object.keys(Bu().HINTERGRUENDE).map(b => h('button', { type: 'button', class: 'btn st-hgbild', 'data-hg': b, 'aria-pressed': p.szenen[i].hintergrund === b ? 'true' : 'false', onclick: () => { dlg.close(); p.szenen[i].hintergrund = b; sichern(); ansicht.set(p); zeigeFiguren(); if (danach) danach(); } },
          h('span', { class: 'st-hgvorschau', html: `<svg viewBox="0 0 1600 1200" aria-hidden="true">${Bu().hintergrundSvg(b)}</svg>` }), h('span', { text: t('bu.hg.' + b) }))));
        const dlg = LA.shell.dialog({ title: t('st.hintergrund.wahl'), body, cls: 'st-dlg', actions: [{ label: t('st.abbrechen'), esc: true }] });
      }
      function umbenennen() {
        const inp = h('input', { type: 'text', class: 'st-titel-in', maxlength: Bu().GRENZEN.titel, value: p.titel, autocomplete: 'off', 'aria-label': t('st.umbenennen') });
        const ok = () => { const v = inp.value.trim(); if (!v) { inp.focus(); return false; } p.titel = v.slice(0, Bu().GRENZEN.titel); titelK.textContent = p.titel; sichern(); };
        const dlg = LA.shell.dialog({ title: t('st.umbenennen'), body: inp, actions: [{ label: t('st.abbrechen'), esc: true }, { label: t('st.ok'), primary: true, onclick: ok }] });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (ok() !== false) dlg.close(); } });
        inp.select();
      }

      // Lauf (D4: Blöcke der gewählten Figur leuchten im Takt)
      function lauf(einzeln) {
        if (!p.figuren.length) return;
        const k = p.karte && karte(p.karte.id);
        if (k && k.frage && E.antwort == null) return frage(() => lauf(einzeln));
        halt();
        if (E.ortFertig) ortEnde(null);
        info.textContent = '';
        E.eingabe = false;
        zAnz.leer(zNamen());
        const ip = E.ip = Bu().lauf(ansicht, p, { start: false, automatisch: !einzeln, maxSchritte: 2000, seed: 1 + Math.floor(Math.random() * 1e6),   // Zufall und Münze je Lauf neu
          onFrage: e => { if (E.ip === ip) antwort.zeige(e.text); },
          onSchritt: s => { if (ed && E.ip === ip) ed.aktiv(s.aktiv.filter(a => a.figur === E.sel).map(a => a.pfad)); },
          onEnde: e => {
            if (E.ip !== ip) return;
            if (ed) ed.aktiv(null);
            // Projekte mit Knöpfen, Antippen oder Pfeilen warten nach dem Start auf Eingaben (Sitzung bis Stopp)
            if (e.grund === 'fertig' && wartetAufEingabe(p)) { info.textContent = t('st.wartet'); zustand(); nachLauf(e); return; }
            E.ip = null; E.schrittIp = null;
            antwort.zu();
            if (e.grund === 'grenze') info.textContent = t('st.grenze');
            zustand();
            nachLauf(e);
          } });
        if (!S.index.gelaufen[id]) { S.index.gelaufen[id] = 1; sichereIndex(); }   // Bausteine-Nachweis: das Projekt ist gelaufen
        ip.start({ typ: 'start' });                     // erst jetzt: ohne „Wenn Start“ endet der Lauf sofort (onEnde braucht E.ip)
        if (einzeln && E.ip === ip) { E.schrittIp = ip; ip.schritt(); }
        zustand();
      }
      function halt() {
        antwort.zu();
        if (!E.ip) return;
        const ip = E.ip;
        ip.stopp();
        if (E.ip === ip) { E.ip = null; E.schrittIp = null; if (ed) ed.aktiv(null); if (info.textContent === t('st.wartet')) info.textContent = ''; zustand(); }
      }
      function zustand() {
        const laeuft = !!E.ip;
        start.disabled = laeuft || !p.figuren.length;
        stopp.disabled = !laeuft;
        schritt.disabled = !p.figuren.length;
        steuer.hidden = !laeuft || !steuerNoetig();
        if (ed) ed.el.classList.toggle('is-laeuft', laeuft);
        zeigeFiguren();
      }

      // Auftragskarte: Vorhersage (Ausprobieren), Aufträge mit Haken (Verändern, Erfinden)
      function frage(weiter) {
        const k = karte(p.karte.id);
        const body = h('div', { class: 'st-wahl st-frage' }, Array.from({ length: k.frage.n }, (_, i) => h('button', { type: 'button', class: 'btn st-antwort', 'data-i': i, text: t('karte.' + k.id + '.a' + i), onclick: () => { dlg.close(); E.antwort = i; zeigeKarte(); weiter(); } })));
        const dlg = LA.shell.dialog({ title: t('karte.' + k.id + '.frage'), body, cls: 'st-dlg st-frage-dlg', actions: [{ label: t('st.abbrechen'), esc: true }] });
        const sp = sprich(t('karte.' + k.id + '.frage'));
        dlg.el.querySelector('h2').after(sp);
      }
      function nachLauf(e) {
        const k = p.karte && karte(p.karte.id);
        if (!k) return;
        if (k.frage && E.antwort != null && (!k.eingabe || E.eingabe)) {
          const richtig = E.antwort === k.frage.richtig;
          E.rueck = t(richtig ? 'st.vorhersage.ja' : 'st.vorhersage.nein', { a: t('karte.' + k.id + '.a' + k.frage.richtig) });
          zeigeKarte();
          karteErledigt(k.id);
        }
        if (k.auftraege) pruefe();
      }
      function pruefe() {
        const k = p.karte && karte(p.karte.id);
        if (!k || !k.auftraege) return;
        const r = pruefeKarte(p);
        let neu = false;
        r.forEach((ok, i) => { if (ok === true && !p.karte.erledigt.includes(i)) { p.karte.erledigt.push(i); neu = true; } });
        if (neu) sichern();
        if (p.karte.erledigt.length === k.auftraege.length && !S.index.karten[k.id]) { karteErledigt(k.id); E.kartAuf = false; }
        zeigeKarte();
      }
      function zeigeKarte() {
        kartenBox.replaceChildren();
        const k = p.karte && karte(p.karte.id), lk = lkAuftrag(id);
        if (!k && !lk) { kartenBox.hidden = true; return; }
        kartenBox.hidden = false;
        // Auftrag der Lehrkraft: ohne Karte eine eigene Zeile, mit Karte vorn im Kartentext (spart im Hochformat eine Zeile)
        const lkTeil = lk ? h('span', { class: 'st-lk-in' }, h('strong', { text: t('st.lk') }), ' ', h('span', { class: 'st-lk-text', text: lk }), ' ') : null;
        if (!k) { kartenBox.classList.remove('is-zu'); kartenBox.append(h('div', { class: 'prompt-row st-lk' }, h('p', { class: 'st-lk-t' }, lkTeil), sprich(t('st.lk') + ' ' + lk))); return; }
        const text = t('karte.' + k.id + '.text');
        if (E.kartAuf == null) E.kartAuf = !S.index.karten[k.id];
        const n = k.auftraege ? p.karte.erledigt.length : 0;
        const stand = k.auftraege ? t('st.stand', { n, alle: k.auftraege.length }) : E.antwort == null ? '' : t('st.deine', { a: t('karte.' + k.id + '.a' + E.antwort) });
        const umschalten = h('button', { type: 'button', class: 'btn st-auf-k', 'aria-expanded': E.kartAuf ? 'true' : 'false', 'aria-label': t(E.kartAuf ? 'st.auftrag.zu' : 'st.auftrag.auf'), title: t(E.kartAuf ? 'st.auftrag.zu' : 'st.auftrag.auf'),
          html: `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="${E.kartAuf ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`,
          onclick: () => { E.kartAuf = !E.kartAuf; zeigeKarte(); } });
        kartenBox.classList.toggle('is-zu', !E.kartAuf);
        if (!E.kartAuf) {                                              // eingeklappt: eine Zeile mit Titel und Stand
          kartenBox.append(h('div', { class: 'st-auftrag-zeile' }, h('span', { class: 'st-art', text: t('art.' + k.art) }), h('strong', { class: 'st-auftrag-titel', text: t('karte.' + k.id + '.titel') }),
            S.index.karten[k.id] ? h('span', { class: 'st-stand', text: t('st.karte.geschafft') + ' ✓' }) : stand ? h('span', { class: 'st-stand', text: stand }) : null, umschalten));
          return;
        }
        kartenBox.append(h('div', { class: 'prompt-row st-auftrag-zeile' },
          h('p', { class: 'st-auftrag-t' }, lkTeil, h('span', { class: 'st-art', text: t('art.' + k.art) }), ' ', h('strong', { text: t('karte.' + k.id + '.titel') }), ' ', h('span', { text: text })), sprich(lk ? t('st.lk') + ' ' + lk + ' ' + text : text), umschalten));
        if (k.frage) {
          kartenBox.append(h('p', { class: 'st-vorhersage', text: E.antwort == null ? t('st.vorhersage') : t('st.deine', { a: t('karte.' + k.id + '.a' + E.antwort) }) }));
          if (E.rueck) kartenBox.append(h('p', { class: 'st-rueck', text: E.rueck }));
        }
        if (k.auftraege) {
          const ul = h('ul', { class: 'st-haken-liste' });
          k.auftraege.forEach((fn, i) => {
            const ok = p.karte.erledigt.includes(i);
            const label = t('karte.' + k.id + '.' + i);
            if (fn) ul.append(h('li', { class: 'st-a' + (ok ? ' is-ok' : ''), 'data-i': i }, h('span', { class: 'st-box', 'aria-hidden': 'true', text: ok ? '✓' : '' }), h('span', { text: label }), h('span', { class: 'sr-only', text: ok ? t('st.erledigt') : t('st.offen') })));
            else ul.append(h('li', { class: 'st-a is-selbst' + (ok ? ' is-ok' : ''), 'data-i': i }, h('label', {},
              h('input', { type: 'checkbox', class: 'st-selbst', checked: ok, onchange: ev => { const an = ev.target.checked; p.karte.erledigt = p.karte.erledigt.filter(x => x !== i); if (an) p.karte.erledigt.push(i); sichern(); pruefe(); } }),
              h('span', { text: label }), h('span', { class: 'st-selbst-t', text: t('st.selbst') }))));
          });
          kartenBox.append(ul);
          if (k.heft) kartenBox.append(h('p', { class: 'st-heft', text: t('st.heft') }));
          if (S.index.karten[k.id]) kartenBox.append(h('p', { class: 'st-rueck', text: t('st.karte.fertig') }));
        }
      }

      // Pfeiltasten der Tastatur wie das Steuerkreuz, solange das Projekt läuft (nicht in Eingabefeldern und im Blockeditor)
      const TASTE = { ArrowUp: 'oben', ArrowDown: 'unten', ArrowLeft: 'links', ArrowRight: 'rechts' };
      const tasten = e => {
        if (!TASTE[e.key] || !E.ip || e.target.closest && e.target.closest('input, textarea, .bl, [role="dialog"]')) return;
        e.preventDefault();
        eingabe([{ typ: 'taste', richtung: TASTE[e.key] }]);
      };
      document.addEventListener('keydown', tasten);

      baueEditor();
      zeigeFiguren();
      zeigeKarte();
      pruefe();
      zeigeSteuer();
      zAnz.leer(zNamen());
      zustand();
      S.aufraeumen = () => { halt(); document.removeEventListener('keydown', tasten); if (ed) ed.destroy(); if (E.ortFertig) E.ortFertig = null; LA.Blocks.figurNamen({}); };
    }

    /** Start: Mit Karte oder Startprojekt aus der Vorgabe öffnet sich gleich dieses Projekt (beim ersten Mal als Kopie angelegt,
        nach dem Löschen wieder neu); sonst die Projektliste. */
    function vorgabeProjekt() {
      const v = S.index.vorgabe;
      if (v && v.k === VG.kennung) return v.id;
      const vorhanden = VG.karte && S.index.liste.find(x => { const q = projekt(x); return q && q.karte && q.karte.id === VG.karte; });
      const pid = vorhanden || neuesProjekt(VG.karte ? karteProjekt(VG.karte) : kopie(VG.start));
      if (!pid) return null;
      S.index.vorgabe = { k: VG.kennung, id: pid };
      sichereIndex();
      return pid;
    }
    const vid = VG.kennung ? vorgabeProjekt() : null;
    if (vid) editor(vid); else liste();
  }

  /* ================================================================ Ansehen-Modus (K3) */
  /** Projekte des Kindes zeigen: Bühne läuft, Blöcke sind sichtbar, nichts ist änderbar. */
  /* Texte für die Lehrkraft (wie im Lehrkraftbereich des Kerns direkt hier, keine Kindertexte) */
  const LK = { reihenfolge: 'Reihenfolge', wiederholung: 'Wiederholung', ereignisse: 'Ereignisse', entscheidung: 'Entscheidung', zaehler: 'Zähler' };
  const nachweisText = x => (x.bausteine.length ? 'Bausteine: ' + x.bausteine.map(k => LK[k]).join(', ') : 'noch keine Grundbausteine') + ' · ' + (x.gelaufen ? 'gelaufen' : 'noch nicht gelaufen');
  const HINWEIS = 'Bausteine-Nachweis: welche Grundbausteine in einem Projekt vorkommen und ob das Kind es laufen ließ. Eine Beobachtungshilfe, keine Bewertung.';

  /** Klassenansicht (Lehrkraftbereich und LearningView, 5.11): je Projekt Name, Stufe, Bausteine-Nachweis, „gelaufen“; Antippen öffnet den Ansehen-Modus.
      kinder: [{ name, pdata | null, note, open(projektId) | null }] */
  function classView(box, kinder) {
    const kopf = ['Kind', 'Projekt', 'Stufe'].concat(BAUSTEINE.map(k => LK[k]), ['gelaufen']);
    const zeilen = [];
    for (const kind of kinder) {
      const n = nachweis(kind.pdata && kind.pdata.app);
      const nameZelle = (erste) => h('td', { class: 'st-k-name' }, h('span', { text: kind.name }), erste ? h('small', { class: 't-mute', text: ' · ' + n.karten + ' von ' + KARTEN.length + ' Karten' }) : null);
      if (!n.projekte.length) { zeilen.push(h('tr', { class: 'st-k-leer' }, nameZelle(!!kind.pdata), h('td', { colspan: String(kopf.length - 1), class: 't-mute', text: kind.note || 'noch kein Projekt' }))); continue; }
      n.projekte.forEach((x, i) => zeilen.push(h('tr', { 'data-projekt': x.id },
        nameZelle(i === 0),
        h('td', {}, kind.open ? h('button', { type: 'button', class: 'btn btn-small t-pick st-k-p', 'aria-label': 'Ansehen: ' + x.titel + ' von ' + kind.name, text: x.titel, onclick: () => kind.open(x.id) }) : x.titel),
        h('td', { text: String(x.stufe) }),
        ...BAUSTEINE.map(k => x.bausteine.includes(k) ? h('td', { class: 'st-k-ja', 'aria-label': LK[k] + ': ja', text: '✓' }) : h('td', { class: 'st-k-nein', 'aria-label': LK[k] + ': nein', text: '–' })),
        h('td', { class: x.gelaufen ? 'st-k-ja' : 'st-k-nein', text: x.gelaufen ? 'ja' : 'nein' }))));
    }
    box.append(h('p', { class: 't-mute st-k-hinweis', text: HINWEIS + ' Auf ein Projekt tippen: ansehen und abspielen.' }),
      h('div', { class: 't-scroll' }, h('table', { class: 't-table st-klasse' }, h('thead', {}, h('tr', {}, kopf.map(x => h('th', { text: x })))), h('tbody', {}, zeilen))));
  }

  function review(box, daten, ctx) {
    const index = leseIndex(daten && daten.studio);
    const nw = nachweis(daten);
    const projekte = nw.projekte.map(x => x.projekt);
    const erledigt = KARTEN.filter(k => index.karten[k.id]);
    box.append(h('p', { class: 'st-r-zahl', text: t('st.r.zahl', { n: projekte.length, k: erledigt.length, alle: KARTEN.length, s: freiStufen(index, vorgabe(ctx && ctx.settings)).slice(-1)[0] }) }));
    if (!projekte.length) return;
    box.append(h('p', { class: 't-mute st-r-hinweis', text: HINWEIS }));
    const liste = h('div', { class: 'st-r-liste', role: 'list' });
    const spieler = h('div', { class: 'st-r-spieler' });
    let aufraeumen = null;
    const zeige = p => {
      if (aufraeumen) aufraeumen();
      spieler.replaceChildren();
      aufraeumen = spielen(spieler, p);
      for (const b of liste.querySelectorAll('.st-r-p')) b.setAttribute('aria-pressed', b.dataset.id === p.id ? 'true' : 'false');
    };
    for (const x of nw.projekte) {
      const p = x.projekt, k = p.karte && karte(p.karte.id);
      p.id = x.id;                                                   // nur für die Ansicht (Kopie aus dem Speicher)
      liste.append(h('button', { type: 'button', class: 'btn st-r-p', role: 'listitem', 'data-titel': p.titel, 'data-id': x.id, 'aria-pressed': 'false', onclick: () => zeige(p) },
        h('span', { class: 'st-vorschau', html: Bu().vorschau(p) }), h('span', { class: 'st-titel', text: p.titel }),
        h('span', { class: 'st-r-info', text: t('st.r.info', { f: p.figuren.length, b: Bu().bloeckeIn(p), s: p.stufe }) + (k ? ' · ' + t('art.' + k.art) + ': ' + t('karte.' + k.id + '.titel') : '') }),
        h('span', { class: 'st-r-nachweis', text: nachweisText(x) })));
    }
    box.append(liste, spieler);
    const erstes = (ctx && ctx.oeffne && projekte.find(p => p.id === ctx.oeffne)) || projekte[0];
    zeige(erstes);
    if (erstes !== projekte[0] && spieler.scrollIntoView) setTimeout(() => liste.querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'start' }), 0);
    if (ctx && ctx.onLeave) ctx.onLeave(() => { if (aufraeumen) aufraeumen(); });
  }
  /** Spieler-Ansicht mit Bühne, Start, Stopp, Zurück auf Anfang und den Blöcken jeder Figur (nur lesen). */
  function spielen(host, p) {
    let ip = null, ed = null, sel = p.figuren[0] ? p.figuren[0].id : null;
    const feld = h('div', { class: 'st-buehne-feld' }), blHost = h('div', { class: 'st-r-bloecke' }), figs = h('div', { class: 'st-figuren' });
    const antw = antwortFeld(v => { if (ip) ip.antwort(v); });
    const eingabe = evs => { if (!ip) return false; for (const ev of evs) ip.start(ev); return true; };
    const ansicht = Bu().ansicht(feld, p, { tempo: TEMPI[1], ton: false, onFigur: id => eingabe(Bu().antippen(p, id)) });
    const halt = () => { antw.zu(); if (ip) { const x = ip; ip = null; x.stopp(); } if (ed) ed.aktiv(null); };
    const start = knopf('btn-primary st-start', 'play', t('k.start'), () => {
      halt();
      const x = ip = Bu().lauf(ansicht, p, { start: false, seed: 1 + Math.floor(Math.random() * 1e6), onFrage: e => { if (ip === x) antw.zeige(e.text); },
        onSchritt: s => { if (ed && ip === x) ed.aktiv(s.aktiv.filter(a => a.figur === sel).map(a => a.pfad)); },
        onEnde: e => { if (ip === x) { if (ed) ed.aktiv(null); if (!(e.grund === 'fertig' && wartetAufEingabe(p))) ip = null; } } });
      x.start({ typ: 'start' });
    });
    const stopp = knopf('st-stopp', 'stop', t('k.stopp'), halt);
    const anfang = knopf('st-anfang', 'rewind', t('k.anfang'), () => { halt(); ansicht.set(p); });
    const zeigeFig = () => {
      if (ed) ed.destroy();
      blHost.replaceChildren();
      const f = p.figuren.find(x => x.id === sel);
      figs.replaceChildren(...p.figuren.map(x => h('button', { type: 'button', class: 'btn st-fig', 'aria-pressed': x.id === sel ? 'true' : 'false', 'aria-label': Bu().figurName(p, x), onclick: () => { sel = x.id; zeigeFig(); } },
        h('span', { class: 'st-figbild', html: figurSvg(x) }), h('span', { class: 'st-figname', text: Bu().figurName(p, x) }))));
      const namen = {};
      for (const x of p.figuren) if (x.art === 'bild') namen[x.id] = Bu().figurName(p, x);
      LA.Blocks.figurNamen(namen);
      ed = f ? LA.Blocks.editor(blHost, f.programm, { layout: 'stapel', readonly: true }) : null;
    };
    const steuer = steuerkreuz(r => eingabe([{ typ: 'taste', richtung: r }]));
    steuer.hidden = !p.figuren.some(x => x.programm.skripte.some(sk => sk.wenn.typ === 'taste'));
    host.append(h('div', { class: 'st-r-werk' }, h('div', { class: 'st-r-buehne' }, feld, antw.el, h('div', { class: 'st-eingabe' }, start, stopp, anfang, steuer)), h('div', { class: 'st-r-prog' }, figs, blHost)));
    zeigeFig();
    return () => { halt(); if (ed) ed.destroy(); };
  }

  LA.app = {
    KARTEN, karte, karteProjekt, pruefeKarte, freiStufen, leseIndex, anteil, dateiName, MAX_PROJEKTE, STUFEN, MAX_SZENEN,   // für Tests
    zaehlerIn, nachrichtenIn, wartetAufEingabe, vorgabe, START_MAX, BAUSTEINE, bausteine, nachweis, scormInfo,
    classView,
    modes: { studio: { free: studio, review } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
