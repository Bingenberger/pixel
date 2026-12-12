/* programm.js – Programmformat von Pixel (CODING_LERNAPPS.md 5.4) und Blockvorrat der Stufen 1 bis 6 (5.5).
   Ein Format für Lernapps, Studio, Heft-Lösungen und Tests:
     { v: 1, skripte: [ { wenn: { typ: "start" }, tue: [ { b: "gehe", n: 2 }, … ] } ] }
   LA.Programm.laden(json|objekt) → { programm, unbekannt: [pfade], probleme: [texte] }   wirft nie; Kopie, die Vorlage bleibt unverändert
   LA.Programm.pruefe(programm, { stufe }) → [texte]                                     Regeln aus 5.4/5.5 (für Build, Heft, Tests)
   LA.Programm.unbekannt(block) → true/false                                             der Interpreter überspringt solche Blöcke
   LA.Programm.knoten(programm, pfad), zaehle(programm), leer()
   Pfade: [Skript, "tue", 2, "sonst", 0] – Skript-Nummer, dann abwechselnd Liste und Stelle.
   Reine Logik ohne DOM, in Node testbar. Texte hier sind für Lehrkräfte und Entwicklung (Prüfmeldungen), nicht für Kinder. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const VERSION = 1;
  const RICHTUNGEN = ['oben', 'unten', 'links', 'rechts'];
  const TOENE = ['c', 'd', 'e', 'f', 'g', 'a', 'h', 'c2'];
  const GRENZEN = { bloecke: 200, zaehler: 3, text: 40, name: 20, buehneB: 16, buehneH: 12 };

  /* Felder: [art, …] mit art „wert“ (Zahl, Zähler oder Zufall; von, bis gelten für Zahlen), „text“, „name“, „bed“ oder eine Liste erlaubter Wörter.
     opt: Feld darf fehlen. kinder: Listen mit Blöcken (Klammerblöcke); kinderOpt: diese Liste darf fehlen. */
  const wert = (von, bis, opt) => ({ art: 'wert', von, bis, opt: !!opt });
  const wahl = (liste, opt) => ({ art: 'wahl', liste, opt: !!opt });
  const BLOECKE = {
    gehe:       { stufe: 1, kat: 'bewegung', felder: { n: wert(0, 99) } },
    gehenach:   { stufe: 1, kat: 'bewegung', felder: { r: wahl(RICHTUNGEN), n: wert(1, 99, true) } },
    drehe:      { stufe: 1, kat: 'bewegung', felder: { r: wahl(['links', 'rechts']) } },
    gehezu:     { stufe: 1, kat: 'bewegung', felder: { x: wert(1, GRENZEN.buehneB), y: wert(1, GRENZEN.buehneH) } },
    sage:       { stufe: 1, kat: 'aussehen', felder: { text: { art: 'text' } } },
    ton:        { stufe: 1, kat: 'aussehen', felder: { ton: wahl(TOENE) } },
    warte:      { stufe: 1, kat: 'aussehen', felder: { n: wert(0, 60) } },
    zeige:      { stufe: 1, kat: 'aussehen', felder: {} },
    verstecke:  { stufe: 1, kat: 'aussehen', felder: {} },
    wiederhole: { stufe: 2, kat: 'wiederholung', felder: { n: wert(0, 99) }, kinder: ['tue'] },
    immer:      { stufe: 2, kat: 'wiederholung', felder: {}, kinder: ['tue'] },
    sende:      { stufe: 3, kat: 'ereignis', felder: { name: { art: 'name' } } },
    szene:      { stufe: 3, kat: 'buehne', felder: { name: { art: 'name' } } },
    falls:      { stufe: 4, kat: 'entscheidung', felder: { bed: { art: 'bed' } }, kinder: ['tue', 'sonst'], kinderOpt: ['sonst'] },
    bis:        { stufe: 4, kat: 'entscheidung', felder: { bed: { art: 'bed' } }, kinder: ['tue'] },
    setze:      { stufe: 5, kat: 'zaehler', felder: { z: { art: 'name' }, n: wert(-999, 999) } },
    aendere:    { stufe: 5, kat: 'zaehler', felder: { z: { art: 'name' }, n: wert(-999, 999) } },
    frage:      { stufe: 6, kat: 'app', felder: { text: { art: 'text' } } },                       // frage „…“ und merke die Antwort
    setzetext:  { stufe: 6, kat: 'app', felder: { feld: { art: 'name' }, text: { art: 'textwert' } } }   // setze Text von Textfeld auf Text oder Zähler
  };
  const EREIGNISSE = {
    start:     { stufe: 1, felder: {} },
    angetippt: { stufe: 3, felder: {} },
    knopf:     { stufe: 3, felder: { name: { art: 'name' } } },
    taste:     { stufe: 3, felder: { richtung: wahl(RICHTUNGEN) } },
    nachricht: { stufe: 3, felder: { name: { art: 'name' } } },
    szene:     { stufe: 3, felder: { name: { art: 'name' } } }
  };
  const BEDINGUNGEN = {
    beruehrt: { stufe: 4, felder: { was: { art: 'name' } } },               // "rand" oder Name einer Figur
    frei:     { stufe: 4, felder: { wo: wahl(['vorn', 'links', 'rechts']) } },
    muenze:   { stufe: 4, felder: {} },
    zaehler:  { stufe: 5, felder: { z: { art: 'name' }, op: wahl(['=', '<', '>']), n: wert(-999, 999) } },
    antwort:  { stufe: 6, felder: { text: { art: 'text' } } }                // die Antwort ist „…“ (ohne Groß/klein, Leerzeichen am Rand)
  };
  const STUFE_WERTCHIPS = 5;                                              // Zähler und Zufall in Zahlenfeldern

  /* Migrationen: MIGRATIONEN[v](programm) liefert Version v + 1 (wie core/storage.js). Noch keine. */
  const MIGRATIONEN = {};

  const istObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const istName = x => typeof x === 'string' && x.trim().length > 0 && x.length <= GRENZEN.name;
  const kopie = x => JSON.parse(JSON.stringify(x));

  /** Art eines Wertes: "zahl", "zaehler", "zufall" oder null (ungültig). Keine Verschachtelung über diese drei hinaus. */
  function wertArt(v) {
    if (typeof v === 'number') return Number.isInteger(v) ? 'zahl' : null;
    if (!istObj(v)) return null;
    const k = Object.keys(v);
    if (k.length === 1 && k[0] === 'z') return istName(v.z) ? 'zaehler' : null;
    if (k.length === 1 && k[0] === 'zufall') return Array.isArray(v.zufall) && v.zufall.length === 2 && v.zufall.every(Number.isInteger) ? 'zufall' : null;
    return null;
  }

  /** Feld gültig? (für Interpreter: nur Auswahlfelder entscheiden, Werte und Texte werden beim Lauf zurechtgerückt) */
  function wahlOk(def, v) { return def.opt && v === undefined ? true : def.liste.includes(v); }

  /** Kennt der Interpreter diesen Block? Unbekannt sind fremde Namen und ungültige Auswahlwerte (z. B. drehe nach „oben“). */
  function unbekannt(block) {
    if (!istObj(block) || typeof block.b !== 'string' || !Object.prototype.hasOwnProperty.call(BLOECKE, block.b)) return true;
    const d = BLOECKE[block.b];
    return Object.entries(d.felder).some(([k, f]) => f.art === 'wahl' && !wahlOk(f, block[k]));
  }
  function ereignisUnbekannt(wenn) {
    if (!istObj(wenn) || typeof wenn.typ !== 'string' || !Object.prototype.hasOwnProperty.call(EREIGNISSE, wenn.typ)) return true;
    return Object.entries(EREIGNISSE[wenn.typ].felder).some(([k, f]) => f.art === 'wahl' && !wahlOk(f, wenn[k]));
  }
  function bedingungUnbekannt(bed) {
    if (!istObj(bed) || typeof bed.t !== 'string' || !Object.prototype.hasOwnProperty.call(BEDINGUNGEN, bed.t)) return true;
    return Object.entries(BEDINGUNGEN[bed.t].felder).some(([k, f]) => f.art === 'wahl' && !wahlOk(f, bed[k]));
  }

  /** Alle Blöcke mit Pfad durchlaufen (auch unbekannte; deren Inhalt nicht). fn(block, pfad). */
  function jeder(programm, fn) {
    const liste = (l, pfad) => {
      if (!Array.isArray(l)) return;
      l.forEach((b, i) => {
        const p = pfad.concat(i);
        fn(b, p);
        if (!unbekannt(b)) for (const k of BLOECKE[b.b].kinder || []) liste(b[k], p.concat(k));
      });
    };
    (programm && Array.isArray(programm.skripte) ? programm.skripte : []).forEach((s, i) => liste(istObj(s) ? s.tue : null, [i, 'tue']));
  }

  function migriere(p, probleme) {
    let v = Number.isInteger(p.v) && p.v >= 1 ? p.v : 1;
    if (v > VERSION) probleme.push(`Programm aus einer neueren Version (${v}); es wird so gut wie möglich geöffnet.`);
    let guard = 0;
    while (v < VERSION && MIGRATIONEN[v] && guard++ < 20) { p = MIGRATIONEN[v](p); v = p.v; }
    p.v = VERSION;
    return p;
  }

  /** Programm aus Text oder Objekt laden: Kopie, Migration, Grundform. Unbekanntes bleibt erhalten und wird gemeldet. */
  function laden(quelle) {
    const probleme = [];
    let p = quelle;
    if (typeof quelle === 'string') {
      try { p = JSON.parse(quelle); } catch (e) { p = null; probleme.push('Kein gültiges JSON.'); }
    } else if (istObj(quelle)) p = kopie(quelle);
    if (!istObj(p)) {
      if (!probleme.length) probleme.push('Kein Programm (erwartet ein Objekt mit „skripte“).');
      return { programm: { v: VERSION, skripte: [] }, unbekannt: [], probleme };
    }
    p = migriere(p, probleme);
    if (!Array.isArray(p.skripte)) { if (p.skripte !== undefined) probleme.push('„skripte“ ist keine Liste.'); p.skripte = []; }
    p.skripte = p.skripte.map(s => {
      if (!istObj(s)) return { tue: [] };
      if (!Array.isArray(s.tue)) s.tue = [];
      return s;
    });
    const unb = [];
    p.skripte.forEach((s, i) => { if (ereignisUnbekannt(s.wenn)) unb.push([i, 'wenn']); });
    jeder(p, (b, pfad) => { if (unbekannt(b)) unb.push(pfad); });
    unb.sort((a, b) => a[0] - b[0] || (a[1] === 'wenn' ? 1 : 0) - (b[1] === 'wenn' ? 1 : 0));
    return { programm: p, unbekannt: unb, probleme };
  }

  function knoten(programm, pfad) {
    if (!programm || !Array.isArray(programm.skripte) || !Array.isArray(pfad)) return null;
    let x = programm.skripte[pfad[0]];
    for (let i = 1; i < pfad.length; i++) { if (x == null) return null; x = x[pfad[i]]; }
    return x === undefined ? null : x;
  }

  function zaehle(programm) { let n = 0; jeder(programm, () => { n++; }); return n; }

  function leer() { return { v: VERSION, skripte: [{ wenn: { typ: 'start' }, tue: [] }] }; }

  /** Regeln aus 5.4 und 5.5 prüfen. opts.stufe: nur Blöcke, Bedingungen, Ereignisse und Wert-Chips bis zu dieser Stufe. */
  function pruefe(programm, opts) {
    const stufe = opts && opts.stufe, out = [], zaehler = new Set();
    const ort = pfad => pfad.join('.');
    const felder = (defs, obj, wo, was) => {
      for (const [k, f] of Object.entries(defs)) {
        const v = obj[k];
        if (v === undefined && f.opt) continue;
        if (f.art === 'wahl' && !f.liste.includes(v)) out.push(`${wo}: ${was} „${k}“ muss eines von ${f.liste.join(', ')} sein.`);
        if (f.art === 'name') {
          if (!istName(v)) out.push(`${wo}: ${was} „${k}“ braucht einen Namen (1 bis ${GRENZEN.name} Zeichen).`);
          else if (k === 'z') zaehler.add(v);
        }
        if (f.art === 'text' && (typeof v !== 'string' || v.length > GRENZEN.text)) out.push(`${wo}: ${was} „${k}“ ist ein Text mit höchstens ${GRENZEN.text} Zeichen.`);
        if (f.art === 'textwert') {                                          // Text des Textfelds: ein Text oder ein Zähler (5.5, Stufe 6)
          if (typeof v === 'string') { if (v.length > GRENZEN.text) out.push(`${wo}: ${was} „${k}“ ist ein Text mit höchstens ${GRENZEN.text} Zeichen.`); }
          else if (wertArt(v) === 'zaehler') zaehler.add(v.z);
          else out.push(`${wo}: ${was} „${k}“ ist ein Text oder ein Zähler.`);
        }
        if (f.art === 'bed') bedingung(v, wo);
        if (f.art === 'wert') {
          const a = wertArt(v);
          if (!a) out.push(`${wo}: ${was} „${k}“ ist eine ganze Zahl, ein Zähler oder ein Zufall.`);
          else if (a === 'zahl' && (v < f.von || v > f.bis)) out.push(`${wo}: ${was} „${k}“ liegt zwischen ${f.von} und ${f.bis}.`);
          else if (a !== 'zahl') {
            if (stufe && stufe < STUFE_WERTCHIPS) out.push(`${wo}: ${a === 'zaehler' ? 'Zähler' : 'Zufall'} als Wert erst ab Stufe ${STUFE_WERTCHIPS}.`);
            if (a === 'zaehler') zaehler.add(v.z);
            if (a === 'zufall' && v.zufall.some(x => x < f.von || x > f.bis)) out.push(`${wo}: Zufall in „${k}“ liegt zwischen ${f.von} und ${f.bis}.`);
          }
        }
      }
    };
    const bedingung = (bed, wo) => {
      if (bedingungUnbekannt(bed)) {
        out.push(`${wo}: Bedingung fehlt oder ist unbekannt (eine Abfrage oder ein Vergleich, ohne „und“/„oder“).`);
        return;
      }
      if (stufe && BEDINGUNGEN[bed.t].stufe > stufe) out.push(`${wo}: Bedingung „${bed.t}“ erst ab Stufe ${BEDINGUNGEN[bed.t].stufe}.`);
      felder(BEDINGUNGEN[bed.t].felder, bed, wo, 'Bedingung');
    };
    if (!istObj(programm) || !Array.isArray(programm.skripte)) return ['Kein Programm (erwartet ein Objekt mit „skripte“).'];
    if (programm.v !== VERSION) out.push(`Version ${programm.v} statt ${VERSION}.`);
    programm.skripte.forEach((s, i) => {
      if (!istObj(s)) { out.push(`${i}: Skript ist kein Objekt.`); return; }
      if (ereignisUnbekannt(s.wenn)) out.push(`${i}.wenn: Ereignis fehlt oder ist unbekannt.`);
      else {
        if (stufe && EREIGNISSE[s.wenn.typ].stufe > stufe) out.push(`${i}.wenn: Ereignis „${s.wenn.typ}“ erst ab Stufe ${EREIGNISSE[s.wenn.typ].stufe}.`);
        felder(EREIGNISSE[s.wenn.typ].felder, s.wenn, i + '.wenn', 'Ereignis');
      }
      if (!Array.isArray(s.tue)) out.push(`${i}.tue: keine Liste.`);
    });
    jeder(programm, (b, pfad) => {
      const wo = ort(pfad);
      if (!istObj(b) || typeof b.b !== 'string' || !BLOECKE[b.b]) { out.push(`${wo}: unbekannter Block ${istObj(b) && b.b ? '„' + b.b + '“' : ''}`.trim()); return; }
      const d = BLOECKE[b.b];
      if (stufe && d.stufe > stufe) out.push(`${wo}: Block „${b.b}“ erst ab Stufe ${d.stufe}.`);
      felder(d.felder, b, wo, `Block „${b.b}“, Feld`);
      for (const k of d.kinder || []) {
        if (b[k] === undefined && (d.kinderOpt || []).includes(k)) continue;
        if (!Array.isArray(b[k])) out.push(`${wo}: Block „${b.b}“ braucht die Liste „${k}“.`);
      }
      const erlaubt = new Set(['b', ...Object.keys(d.felder), ...(d.kinder || [])]);
      const fremd = Object.keys(b).filter(k => !erlaubt.has(k));
      if (fremd.length) out.push(`${wo}: Block „${b.b}“ hat unbekannte Felder: ${fremd.join(', ')}.`);
    });
    const n = zaehle(programm);
    if (n > GRENZEN.bloecke) out.push(`${n} Blöcke, erlaubt sind höchstens ${GRENZEN.bloecke} Blöcke.`);
    if (zaehler.size > GRENZEN.zaehler) out.push(`${zaehler.size} Zähler (${[...zaehler].join(', ')}), erlaubt sind höchstens ${GRENZEN.zaehler} Zähler.`);
    return out;
  }

  LA.Programm = { VERSION, BLOECKE, EREIGNISSE, BEDINGUNGEN, TOENE, RICHTUNGEN, GRENZEN, STUFE_WERTCHIPS, MIGRATIONEN,
    laden, pruefe, unbekannt, ereignisUnbekannt, bedingungUnbekannt, wertArt, knoten, zaehle, jeder, leer };
})(typeof window !== 'undefined' ? window : globalThis);
