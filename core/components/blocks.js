/* blocks.js – Blockeditor von Pixel (CODING_LERNAPPS.md 5.6), Auftrag 4. Braucht programm.js; Ziffernblock aus core/numpad.js.
   Zwei Layouts mit demselben Datenformat (5.4): "streifen" (waagerechte Befehlskarten, Module 0 bis 2) und "stapel"
   (senkrechte Blöcke mit Klammern für Wiederholung und Entscheidung). Zwei gleichwertige Bedienwege: Ziehen (Pointer Events,
   Einrast-Vorschau) und Antippen (Block antippen, dann Einfügestelle antippen). Dazu die Tastatur: Pfeiltasten bewegen die Marke,
   Eingabetaste nimmt auf und setzt ab, Entf wirft weg, Strg+Z/Strg+Y.

   LA.Blocks.modell(programm, opts)  → Datenmodell ohne DOM (in Node testbar):
       einfuegen(block, stelle) → neuer Pfad | false      verschieben(pfad, stelle) → neuer Pfad | false
       entfernen(pfad), setze(pfad, feld, wert), leeren() → Zahl, rueckgaengig(), wiederholen(), kannRueck(), kannWieder()
       stellen(ohnePfad) → [{ pfad, art: "einfuegen" | "luecke", voll }]   ist(pfad) → { fest, werteFest, luecke, gefuellt, unbekannt }
       programm() (Export: ohne offene Lücken, ohne interne Marken), anzahl(), offen(), voll(), unter(pfad), leerbar(), block(pfad)
   LA.Blocks.editor(host, programm, opts) → { el, modell, programm(), set(p), aktiv(pfad|pfade|null), markiere(pfad|null),
       waehle(pfad|null), rueckgaengig(), wiederholen(), offen(), anzahl(), destroy() }
   opts: layout, palette ([name | Blockvorlage]), stufe (Palette ohne Angabe), maxBloecke, fest ([pfade]), luecken ([pfade]),
         readonly, bedingungen ([bed]), onChange(programm),
         karten (nur Streifen: Befehlskarten wie im Heft – Symbol und Werte, ohne Wörter, in einer Zeile; werden schmaler, bis alles passt (schmal: nur Symbol), sonst rollt die Zeile; Werte gelegter Blöcke fest; Wortlaut in aria-label/title),
         zahlen (mit karten: Zahlen und Bedingungen gelegter Karten bleiben änderbar, Richtungen fest; schmale Karten zeigen Symbol und Zahl),
         kategorien (Palette nach Kategorie: Reiter mit Farbe, Symbol und Form; sichtbar sind nur die Blöcke einer Kategorie),
         ortWahl(alt, fertig) („gehe zu“: statt Ziffernblock wählt die App das Feld, z. B. durch Antippen der Bühne; fertig({ x, y }) oder fertig(null)),
         onTippe(pfad) (mit readonly: Block antippen oder Eingabetaste meldet seinen Pfad, z. B. „Zeige den Befehl, der nicht stimmt“),
         ereignisWahl ([wenn]: Kopf jedes Skripts antippen und das Ereignis aus dieser Liste wählen; Modell: setzeEreignis(i, wenn)),
         skriptNeu (mit ereignisWahl: Knopf „Neuer Programmteil“ und Papierkorb je Teil; Modell: neuesSkript(wenn), entferneSkript(i)),
         namen(feld, block) → [Namen] (Namensfelder: Auswahl bekannter Namen, z. B. Zähler, Nachrichten, Textfelder, Szenen; dazu ein neuer Name),
         werte(feld, block, art) → [Wert] (Zahlenfelder: Wert-Chips wie { z: "Punkte" } oder { zufall: [1, 6] } neben dem Ziffernblock;
             Textfelder mit Zähler („setze Text von … auf …“): Chips { z }),
         bedFelder ([Feldnamen]: nach der Wahl einer Bedingung diese Felder der Bedingung einstellen, z. B. ["n", "text"]),
         verdeckt (Köpfe zeigen „Wenn … ?“ statt des Ereignisses: „Welches Ereignis startet das?“),
         bedVerdeckt (true: jede Bedingung zeigt „… ?“, auch im Vorlesetext: „Welche Bedingung fehlt?“; Liste von Pfaden: nur diese Blöcke)
   Lückenprogramm: Die Blöcke an den Pfaden in "luecken" werden zu leeren Lücken; alle anderen Blöcke sind fest, auch ihre Werte.
   Texte der Blöcke stehen in core/texts.json unter "bl.*" (Platzhalter {feld}, Einzahl/Mehrzahl {n:Schritt|Schritte}). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const t = (k, v) => (LA.t ? LA.t(k, v) : k);
  const P = () => LA.Programm;
  const kopie = x => JSON.parse(JSON.stringify(x));
  const istObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const gleichPfad = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const LUECKE = '_luecke';
  const MAX_RUECK = 50;
  const MAX_SKRIPTE = 8;                                     // Programmteile je Figur (Studio)
  let FIGUREN = {};                                          // Anzeige „berühre ich …“: id → Name der Figur (figurNamen)

  /* Kategorie: Farbe UND Symbol UND Form (D14: Farbe nie allein). Formen in blocks.css über data-form. */
  const KATEGORIEN = {
    bewegung:     { farbe: '#2a62b8', tinte: '#ffffff', form: 'kante' },
    aussehen:     { farbe: '#6f529c', tinte: '#ffffff', form: 'pille' },
    wiederholung: { farbe: '#a85508', tinte: '#ffffff', form: 'klammer' },
    ereignis:     { farbe: '#f2c94c', tinte: '#2f2600', form: 'hut' },
    buehne:       { farbe: '#b0336f', tinte: '#ffffff', form: 'fahne' },
    entscheidung: { farbe: '#0f7a7a', tinte: '#ffffff', form: 'spitz' },
    zaehler:      { farbe: '#7a4f24', tinte: '#ffffff', form: 'ecke' },
    app:          { farbe: '#37474f', tinte: '#ffffff', form: 'tafel' }
  };

  /* ---------- Symbole (24 × 24, Strich in Schriftfarbe) ---------- */
  const S = (inner, extra) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"${extra || ''}>${inner}</svg>`;
  const PFEIL = '<path d="M12 21V5"/><path d="M5 11.5L12 4.5l7 7"/>';
  const SYM = {
    gehe: S('<path d="M12 21V5"/><path d="M6 11L12 5l6 6"/><path d="M8 21h8"/>'),
    drehe_links: S('<path d="M17 21v-8a6 6 0 0 0-6-6H5"/><path d="M9 3L5 7l4 4"/>'),
    drehe_rechts: S('<path d="M7 21v-8a6 6 0 0 1 6-6h6"/><path d="M15 3l4 4-4 4"/>'),
    gehezu: S('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'),
    sage: S('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'),
    ton: S('<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
    warte: S('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/>'),
    zeige: S('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    verstecke: S('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><path d="M4 20L20 4"/>'),
    wiederhole: S('<path d="M4 11a8 8 0 0 1 14-5l2 2"/><path d="M20 3v5h-5"/><path d="M20 13a8 8 0 0 1-14 5l-2-2"/><path d="M4 21v-5h5"/>'),
    immer: S('<path d="M12 12c-2-3-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1 6-4s4-4 6-4a4 4 0 0 1 0 8c-2 0-4-1-6-4z"/>'),
    sende: S('<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 7l9 6 9-6"/>'),
    szene: S('<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 16l5-5 4 4 3-3 6 6"/>'),
    falls: S('<path d="M12 3l9 9-9 9-9-9z"/><path d="M12 8v5"/><circle cx="12" cy="16.3" r=".6" fill="currentColor"/>'),
    bis: S('<path d="M12 3l9 9-9 9-9-9z"/><path d="M9 12h6"/><path d="M12.5 9.5L15 12l-2.5 2.5"/>'),
    setze: S('<path d="M9 3L7 21"/><path d="M17 3l-2 18"/><path d="M4 9h17"/><path d="M3 15h17"/>'),
    aendere: S('<path d="M12 4v10"/><path d="M7 9h10"/><path d="M7 19h10"/>'),
    frage: S('<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M10 8.5a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6 1V12"/><circle cx="12" cy="14" r=".5" fill="currentColor"/>'),
    setzetext: S('<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M8 9.5h8"/><path d="M12 9.5v6"/>'),
    unbekannt: S('<path d="M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 1.7V15"/><circle cx="12" cy="19" r=".7" fill="currentColor"/>'),
    start: S('<path d="M5 21V4"/><path d="M5 4h12l-3 4 3 4H5" fill="currentColor"/>'),
    angetippt: S('<path d="M9 11V5a2 2 0 0 1 4 0v6"/><path d="M13 10a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v4a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-3l-3-5a2 2 0 0 1 3-2l2 2"/>'),
    knopf: S('<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="12" cy="12" r="2" fill="currentColor"/>'),
    taste: S('<path d="M12 3l3 4H9z" fill="currentColor"/><path d="M12 21l3-4H9z" fill="currentColor"/><path d="M3 12l4-3v6z" fill="currentColor"/><path d="M21 12l-4-3v6z" fill="currentColor"/>'),
    nachricht: S('<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 7l9 6 9-6"/>'),
    rueck: S('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
    wieder: S('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
    weg: S('<path d="M4 7h16"/><path d="M10 3h4"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v6"/><path d="M14 11v6"/>'),
    schloss: S('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    lautsprecher: S('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/>')
  };
  const WINKEL = { oben: 0, rechts: 90, unten: 180, links: 270 };
  const pfeil = r => S(PFEIL, ` style="transform:rotate(${WINKEL[r] || 0}deg)"`);

  /** Symbol eines Blocks (SVG-Text). Pfeile zeigen die Richtung, Drehen die Drehrichtung. */
  function symbol(b) {
    if (!istObj(b) || P().unbekannt(b)) return SYM.unbekannt;
    if (b.b === 'gehenach') return pfeil(b.r);
    if (b.b === 'drehe') return b.r === 'rechts' ? SYM.drehe_rechts : SYM.drehe_links;
    return SYM[b.b] || SYM.unbekannt;
  }
  function ereignisSymbol(w) { return (istObj(w) && SYM[w.typ]) || SYM.unbekannt; }

  /* ---------- Vorlagen ---------- */
  const VORGABE_BED = () => ({ t: 'frei', wo: 'vorn' });
  function grundwert(name) {
    switch (name) {
      case 'gehe': return { n: 1 };
      case 'gehenach': return { r: 'oben' };
      case 'drehe': return { r: 'links' };
      case 'gehezu': return { x: 1, y: 1 };
      case 'sage': return { text: t('bl.vorgabe.sage') };
      case 'ton': return { ton: 'c' };
      case 'warte': return { n: 1 };
      case 'wiederhole': return { n: 2, tue: [] };
      case 'immer': return { tue: [] };
      case 'sende': return { name: t('bl.vorgabe.nachricht') };
      case 'szene': return { name: t('bl.vorgabe.szene') };
      case 'falls': return { bed: VORGABE_BED(), tue: [] };
      case 'falls_sonst': return { bed: VORGABE_BED(), tue: [], sonst: [] };
      case 'bis': return { bed: VORGABE_BED(), tue: [] };
      case 'setze': return { z: t('bl.vorgabe.zaehler'), n: 0 };
      case 'aendere': return { z: t('bl.vorgabe.zaehler'), n: 1 };
      case 'frage': return { text: t('bl.vorgabe.frage') };
      case 'setzetext': return { feld: t('bl.vorgabe.textfeld'), text: t('bl.vorgabe.text') };
      default: return {};
    }
  }
  /** Neuer Block aus Name ("gehe", Alias "falls_sonst") oder Blockvorlage ({ b: "gehenach", r: "links" }); null, wenn unbekannt. */
  function vorlage(x) {
    if (typeof x === 'string') {
      const name = x === 'falls_sonst' ? 'falls' : x;
      if (!Object.prototype.hasOwnProperty.call(P().BLOECKE, name)) return null;
      return Object.assign({ b: name }, grundwert(x));
    }
    if (!istObj(x) || P().unbekannt(x)) return null;
    const b = Object.assign({ b: x.b }, grundwert(x.b), kopie(x));
    for (const k of Object.keys(b)) if (k[0] === '_') delete b[k];
    return b;
  }

  /* ---------- Texte ---------- */
  const OP = { '=': 'gleich', '<': 'kleiner', '>': 'groesser' };
  function wertText(v) {
    if (typeof v === 'number') return String(v);
    if (istObj(v) && v.z != null) return String(v.z);
    if (istObj(v) && Array.isArray(v.zufall)) return t('bl.zufall', { von: v.zufall[0], bis: v.zufall[1] });
    return '?';
  }
  function feldText(k, def, v) {
    if (!def) return v == null ? '?' : String(v);
    if (def.art === 'wert') return wertText(v);
    if (def.art === 'text') return '„' + (v == null ? '' : String(v)) + '“';
    if (def.art === 'textwert') return istObj(v) && v.z != null ? String(v.z) : '„' + (v == null ? '' : String(v)) + '“';   // Text oder Zähler
    if (def.art === 'bed') return bedText(v);
    if (def.art === 'name') {
      if (k === 'was' && (v === 'rand' || v === 'figur')) return t('bl.w.' + v);
      if (k === 'was' && Object.prototype.hasOwnProperty.call(FIGUREN, v)) return FIGUREN[v];
      return String(v == null ? '?' : v);
    }
    if (def.art === 'wahl') {
      if (k === 'ton') return t('bl.ton.' + v);
      if (k === 'op') return t('bl.op.' + (OP[v] || v));
      return t('bl.w.' + v);
    }
    return String(v);
  }
  const TOKEN = '\\{(\\w+)(?::([^}|]*)\\|([^}]*))?\\}';
  /** Vorlage zerlegen: [{ text, an? } | { feld, text, art }]; an: hängt ohne Abstand am Teil davor ("-mal"). */
  function zerlege(vorl, defs, obj) {
    const out = [];
    let last = 0, m;
    const lit = s => {
      if (!s.trim()) return;
      const an = !/^\s/.test(s) && out.length > 0;
      const teil = { text: s.trim() };
      if (an) teil.an = true;
      const vor = out[out.length - 1];
      if (vor && vor.feld == null && !an) vor.text += ' ' + teil.text; else out.push(teil);
    };
    const re = new RegExp(TOKEN, 'g');                       // eigener Zustand: zerlege ruft sich über Bedingungen selbst auf
    while ((m = re.exec(vorl))) {
      lit(vorl.slice(last, m.index));
      last = re.lastIndex;
      const k = m[1], v = obj[k];
      if (m[2] !== undefined) { lit(' ' + (v === 1 ? m[2] : m[3])); continue; }    // Einzahl/Mehrzahl
      const def = defs[k];
      out.push({ feld: k, text: feldText(k, def, v), art: def ? def.art : 'text' });
    }
    lit(vorl.slice(last));
    return out;
  }
  const verbinde = teile => teile.reduce((s, x, i) => s + (i && !x.an ? ' ' : '') + x.text, '');
  /** Platzhalter für eine verdeckte Bedingung („Welche Bedingung fehlt?“): nur im Speicher, nie im Programmformat */
  const BED_VERDECKT = Object.freeze({ t: '?' });
  /** Kopie des Programms (oder Blocks), in der jede Bedingung verdeckt ist: für Anzeige und Vorlesen mit Option bedVerdeckt.
      pfade (nur für ein Programm): Liste von Blockpfaden ([skript, 'tue', i, …]); dann nur die Bedingungen dieser Blöcke. */
  function verdeckeBed(x, pfade) {
    if (Array.isArray(pfade)) {
      const p = kopie(x);
      for (const pf of pfade) { const k = P().knoten(p, pf); if (istObj(k) && istObj(k.bed)) k.bed = BED_VERDECKT; }
      return p;
    }
    if (Array.isArray(x)) return x.map(y => verdeckeBed(y));
    if (!istObj(x)) return x;
    const o = {};
    for (const [k, v] of Object.entries(x)) o[k] = k === 'bed' && istObj(v) ? BED_VERDECKT : verdeckeBed(v);
    return o;
  }
  /** Ist die Bedingung dieses Blocks verdeckt? (Option bedVerdeckt: true oder Liste von Pfaden) */
  const bedIstVerdeckt = (opt, pfad) => (Array.isArray(opt) ? !!pfad && opt.some(q => JSON.stringify(q) === JSON.stringify(pfad)) : !!opt);
  function bedText(bed) {
    if (bed === BED_VERDECKT) return t('bl.bd.verdeckt');
    if (!istObj(bed) || P().bedingungUnbekannt(bed)) return t('bl.unbekannt');
    return verbinde(zerlege(t('bl.bd.' + bed.t), P().BEDINGUNGEN[bed.t].felder, bed));
  }
  /** Teile eines Blocks für die Anzeige. */
  function teile(b) {
    if (!istObj(b) || P().unbekannt(b)) return [{ text: t('bl.unbekannt') }];
    const key = b.b === 'gehenach' && b.n !== undefined ? 'bl.gehenach.n' : 'bl.' + b.b;
    return zerlege(t(key), P().BLOECKE[b.b].felder, b);
  }
  function text(b) { return verbinde(teile(b)); }
  function ereignisTeile(w) {
    if (P().ereignisUnbekannt(w)) return [{ text: t('bl.unbekannt') }];
    return zerlege(t('bl.ev.' + w.typ), P().EREIGNISSE[w.typ].felder, w);
  }
  function ereignisText(w) { return verbinde(ereignisTeile(w)); }
  /** Kurzform für die Kartenansicht: „Wenn Knopf A“ (Texte bl.evk.*; nur sichtbar, wo eine App sie zeigt) */
  function ereignisKurz(w) { return P().ereignisUnbekannt(w) ? t('bl.unbekannt') : verbinde(zerlege(t('bl.evk.' + w.typ), P().EREIGNISSE[w.typ].felder, w)); }
  /** Ganzes Programm als Vorlesetext: „Wenn Start gedrückt: gehe 2 Schritte. wiederhole 2-mal: … Ende der Wiederholung.“ */
  function vorlesen(programm) {
    const liste = l => (Array.isArray(l) ? l : []).filter(b => !(istObj(b) && b.b === LUECKE)).map(satz).join(' ');
    const satz = b => {
      const kinder = !P().unbekannt(b) && P().BLOECKE[b.b].kinder;
      if (!kinder) return text(b) + '.';
      const innen = [text(b) + ':', liste(b.tue)];
      if (b.b === 'falls' && Array.isArray(b.sonst)) innen.push(t('bl.sonst') + ':', liste(b.sonst));
      innen.push(t(b.b === 'falls' ? 'bl.ende.falls' : 'bl.ende.wiederholung') + '.');
      return innen.filter(Boolean).join(' ');
    };
    return ((programm && programm.skripte) || []).map(s => (ereignisText(s.wenn) + ': ' + liste(s.tue)).trim()).join(' ');
  }

  /* ---------- Datenmodell ---------- */
  function feldOk(def, v) {
    if (!def) return false;
    if (v === undefined) return !!def.opt;
    switch (def.art) {
      case 'wert': {
        const a = P().wertArt(v);
        return a === 'zahl' ? v >= def.von && v <= def.bis : a !== null;
      }
      case 'wahl': return def.liste.includes(v);
      case 'text': return typeof v === 'string' && v.length <= P().GRENZEN.text;
      case 'textwert': return (typeof v === 'string' && v.length <= P().GRENZEN.text) || P().wertArt(v) === 'zaehler';
      case 'name': return typeof v === 'string' && v.trim().length > 0 && v.length <= P().GRENZEN.name;
      case 'bed': return istObj(v) && !P().bedingungUnbekannt(v) && Object.entries(P().BEDINGUNGEN[v.t].felder).every(([k, d]) => feldOk(d, v[k]))
        && Object.keys(v).every(k => k === 't' || P().BEDINGUNGEN[v.t].felder[k]);
      default: return false;
    }
  }
  const ohneMarken = x => {
    if (Array.isArray(x)) return x.filter(b => !(istObj(b) && b.b === LUECKE)).map(ohneMarken);
    if (!istObj(x)) return x;
    const o = {};
    for (const [k, v] of Object.entries(x)) if (k[0] !== '_') o[k] = ohneMarken(v);
    return o;
  };

  class Modell {
    constructor(programm, opts) {
      this.o = Object.assign({}, opts);
      this.palette = Array.isArray(this.o.palette) ? new Set(this.o.palette.map(x => (typeof x === 'string' ? (x === 'falls_sonst' ? 'falls' : x) : x && x.b))) : null;
      this.rueck = []; this.vor = [];
      this.laden(programm);
    }
    laden(programm) {
      const p = P().laden(programm || P().leer()).programm;
      if (!p.skripte.length) p.skripte.push({ wenn: { typ: 'start' }, tue: [] });
      const luecken = Array.isArray(this.o.luecken) ? this.o.luecken : [];
      this.lueckenModus = luecken.length > 0;
      for (const pf of Array.isArray(this.o.fest) ? this.o.fest : []) { const b = P().knoten(p, pf); if (istObj(b)) b._f = 1; }
      if (this.lueckenModus) {
        P().jeder(p, b => { if (istObj(b)) { b._f = 1; b._w = 1; } });
        for (const pf of luecken) {
          const l = this.liste(pf.slice(0, -1), p), i = pf[pf.length - 1];
          if (l && Number.isInteger(i) && i >= 0 && i < l.length) l[i] = { b: LUECKE };
        }
      }
      this.p = p;
    }
    set(programm) { this.laden(programm); this.rueck = []; this.vor = []; }
    /** Liste zum Listenpfad [s, "tue"] oder [s, "tue", 2, "sonst"]; null, wenn es sie nicht gibt. */
    liste(lp, p) {
      p = p || this.p;
      if (!Array.isArray(lp) || lp.length < 2) return null;
      if (lp.length === 2) { const s = p.skripte[lp[0]]; return s && lp[1] === 'tue' && Array.isArray(s.tue) ? s.tue : null; }
      const b = P().knoten(p, lp.slice(0, -1)), k = lp[lp.length - 1];
      if (!istObj(b) || b.b === LUECKE || P().unbekannt(b) || !(P().BLOECKE[b.b].kinder || []).includes(k)) return null;
      return Array.isArray(b[k]) ? b[k] : null;
    }
    knoten(pfad) { return Array.isArray(pfad) && pfad.length >= 3 ? P().knoten(this.p, pfad) : null; }
    block(pfad) { const b = this.knoten(pfad); return istObj(b) && b.b !== LUECKE ? ohneMarken(b) : null; }
    ist(pfad) {
      const b = this.knoten(pfad);
      if (!istObj(b)) return null;
      return { fest: !!b._f, werteFest: !!b._w, luecke: b.b === LUECKE, gefuellt: !!b._l, unbekannt: b.b !== LUECKE && P().unbekannt(b) };
    }
    programm() { return ohneMarken(this.p); }
    zaehleIn(x) { let n = 0; P().jeder({ skripte: [{ tue: [x] }] }, b => { if (!(istObj(b) && b.b === LUECKE)) n++; }); return n; }
    anzahl() { let n = 0; P().jeder(this.p, b => { if (!(istObj(b) && b.b === LUECKE)) n++; }); return n; }
    offen() { let n = 0; P().jeder(this.p, b => { if (istObj(b) && b.b === LUECKE) n++; }); return n; }
    unter(pfad) { const b = this.knoten(pfad); return istObj(b) && b.b !== LUECKE ? this.zaehleIn(b) : 0; }
    voll() { return this.o.maxBloecke > 0 && this.anzahl() >= this.o.maxBloecke; }
    erlaubt(b) { return !this.palette || this.palette.has(b.b); }

    /** Änderung mit Eintrag zum Rückgängigmachen; fn liefert das Ergebnis (falsy: nichts geändert). */
    aendere(fn) {
      if (this.o.readonly) return false;
      const vorher = JSON.stringify(this.p);
      let r;
      try { r = fn(); } catch (e) { this.p = JSON.parse(vorher); return false; }
      if (!r || JSON.stringify(this.p) === vorher) { this.p = JSON.parse(vorher); return false; }
      this.rueck.push(vorher);
      if (this.rueck.length > MAX_RUECK) this.rueck.shift();
      this.vor = [];
      return r;
    }
    /** Ereignis des Skripts i ändern (mit ereignisWahl nur eines aus der Liste). */
    setzeEreignis(i, wenn) {
      const s = this.p.skripte[i];
      if (!s || !istObj(wenn) || P().ereignisUnbekannt(wenn) || P().pruefe({ v: P().VERSION, skripte: [{ wenn, tue: [] }] }).length) return false;
      if (Array.isArray(this.o.ereignisWahl) && !this.o.ereignisWahl.some(w => JSON.stringify(w) === JSON.stringify(wenn))) return false;
      return this.aendere(() => { s.wenn = kopie(wenn); return true; });
    }
    /** Neuer Programmteil mit Ereignis (mit ereignisWahl nur aus der Liste); Index oder false */
    neuesSkript(wenn) {
      if (this.p.skripte.length >= MAX_SKRIPTE || !istObj(wenn) || P().ereignisUnbekannt(wenn) || P().pruefe({ v: P().VERSION, skripte: [{ wenn, tue: [] }] }).length) return false;
      if (Array.isArray(this.o.ereignisWahl) && !this.o.ereignisWahl.some(w => JSON.stringify(w) === JSON.stringify(wenn))) return false;
      return this.aendere(() => { this.p.skripte.push({ wenn: kopie(wenn), tue: [] }); return this.p.skripte.length - 1; });
    }
    /** Programmteil i entfernen: nicht den letzten, nicht mit festen Blöcken oder Lücken */
    entferneSkript(i) {
      const s = this.p.skripte[i];
      if (!s || this.p.skripte.length < 2) return false;
      let fest = false;
      P().jeder({ skripte: [s] }, b => { if (istObj(b) && (b._f || b.b === LUECKE)) fest = true; });
      if (fest) return false;
      return this.aendere(() => { this.p.skripte.splice(i, 1); return true; });
    }
    verlauf() { return this.rueck.length; }
    kannRueck() { return this.rueck.length > 0; }
    kannWieder() { return this.vor.length > 0; }
    rueckgaengig() { if (!this.rueck.length) return false; this.vor.push(JSON.stringify(this.p)); this.p = JSON.parse(this.rueck.pop()); return true; }
    wiederholen() { if (!this.vor.length) return false; this.rueck.push(JSON.stringify(this.p)); this.p = JSON.parse(this.vor.pop()); return true; }

    /** Einfügestellen in Programmreihenfolge. ohne: Pfad eines Blocks, der gerade bewegt wird (nicht in sich selbst). */
    stellen(ohne) {
      if (this.o.readonly) return [];
      const out = [];
      if (this.lueckenModus) {
        P().jeder(this.p, (b, pfad) => {
          if (istObj(b) && (b.b === LUECKE || b._l)) out.push({ pfad, art: 'luecke', voll: b.b !== LUECKE });
        });
        return out;
      }
      const innen = pfad => ohne && pfad.length > ohne.length && gleichPfad(pfad.slice(0, ohne.length), ohne);
      const rek = (l, lp) => {
        for (let i = 0; i <= l.length; i++) {
          if (!innen(lp.concat(i))) out.push({ pfad: lp.concat(i), art: 'einfuegen' });
          const b = l[i];
          if (i < l.length && istObj(b) && b.b !== LUECKE && !P().unbekannt(b) && !(ohne && gleichPfad(lp.concat(i), ohne))) {
            for (const k of P().BLOECKE[b.b].kinder || []) if (Array.isArray(b[k])) rek(b[k], lp.concat(i, k));
          }
        }
      };
      this.p.skripte.forEach((s, i) => rek(s.tue, [i, 'tue']));
      return out;
    }

    einfuegen(block, stelle) {
      const b = vorlage(block);
      if (!b || !this.erlaubt(b) || !stelle || !Array.isArray(stelle.pfad)) return false;
      if (this.o.maxBloecke > 0 && this.anzahl() + this.zaehleIn(b) > this.o.maxBloecke) return false;
      const pf = stelle.pfad, l = this.liste(pf.slice(0, -1)), i = pf[pf.length - 1];
      if (!l || !Number.isInteger(i)) return false;
      return this.aendere(() => {
        if (this.lueckenModus) {
          if (!(i >= 0 && i < l.length && l[i].b === LUECKE)) return false;
          l[i] = Object.assign(b, { _l: 1 });
        } else {
          if (!(i >= 0 && i <= l.length)) return false;
          l.splice(i, 0, b);
        }
        return pf.slice();
      });
    }

    verschieben(von, stelle) {
      if (!stelle || !Array.isArray(stelle.pfad) || !Array.isArray(von)) return false;
      const b = this.knoten(von), ziel = stelle.pfad;
      if (!istObj(b) || b.b === LUECKE || b._f) return false;
      const vl = this.liste(von.slice(0, -1)), vi = von[von.length - 1];
      const zl = this.liste(ziel.slice(0, -1)), zi = ziel[ziel.length - 1];
      if (!vl || !zl || !Number.isInteger(zi)) return false;
      if (ziel.length > von.length && gleichPfad(ziel.slice(0, von.length), von)) return false;     // nicht in sich selbst
      if (this.lueckenModus) {
        if (!b._l || !(zi >= 0 && zi < zl.length && zl[zi].b === LUECKE)) return false;
        return this.aendere(() => { zl[zi] = vl[vi]; vl[vi] = { b: LUECKE }; return ziel.slice(); });
      }
      if (!(zi >= 0 && zi <= zl.length)) return false;
      if (vl === zl && (zi === vi || zi === vi + 1)) return false;
      return this.aendere(() => {
        const [x] = vl.splice(vi, 1);
        const j = vl === zl && zi > vi ? zi - 1 : zi;
        zl.splice(j, 0, x);
        return this.pfadVon(x);
      });
    }
    pfadVon(x) { let r = null; P().jeder(this.p, (b, pfad) => { if (b === x) r = pfad; }); return r; }

    entfernen(pfad) {
      const b = this.knoten(pfad);
      if (!istObj(b) || b.b === LUECKE || b._f) return false;
      const l = this.liste(pfad.slice(0, -1)), i = pfad[pfad.length - 1];
      return this.aendere(() => {
        if (this.lueckenModus) { if (!b._l) return false; l[i] = { b: LUECKE }; } else l.splice(i, 1);
        return true;
      });
    }

    /** Was leeren() wegnehmen würde (Zahl der Blöcke). */
    leerbar() {
      let n = 0;
      const rek = l => {
        for (const b of l) {
          if (!istObj(b) || b.b === LUECKE) continue;
          if (this.lueckenModus ? b._l : !b._f) { n += this.zaehleIn(b); continue; }
          if (!P().unbekannt(b)) for (const k of P().BLOECKE[b.b].kinder || []) if (Array.isArray(b[k])) rek(b[k]);
        }
      };
      this.p.skripte.forEach(s => rek(s.tue));
      return n;
    }
    leeren() {
      const n = this.leerbar();
      if (!n) return 0;
      const rek = l => {
        for (let i = l.length - 1; i >= 0; i--) {
          const b = l[i];
          if (!istObj(b) || b.b === LUECKE) continue;
          if (this.lueckenModus ? b._l : !b._f) { if (this.lueckenModus) l[i] = { b: LUECKE }; else l.splice(i, 1); continue; }
          if (!P().unbekannt(b)) for (const k of P().BLOECKE[b.b].kinder || []) if (Array.isArray(b[k])) rek(b[k]);
        }
      };
      return this.aendere(() => { this.p.skripte.forEach(s => rek(s.tue)); return n; }) || 0;
    }

    /** Feld setzen; feld ist ein Name ("n") oder ein Pfad im Block (["bed", "wo"]). */
    setze(pfad, feld, wert) {
      const b = this.knoten(pfad);
      if (!istObj(b) || b.b === LUECKE || b._w || P().unbekannt(b)) return false;
      const f = Array.isArray(feld) ? feld : [feld];
      let defs = P().BLOECKE[b.b].felder, obj = b;
      for (let i = 0; i < f.length - 1; i++) {
        const d = defs[f[i]];
        if (!d || d.art !== 'bed' || !istObj(obj[f[i]]) || P().bedingungUnbekannt(obj[f[i]])) return false;
        obj = obj[f[i]]; defs = P().BEDINGUNGEN[obj.t].felder;
      }
      const k = f[f.length - 1], def = defs[k];
      if (!def || wert === undefined || !feldOk(def, wert)) return false;
      if (JSON.stringify(obj[k]) === JSON.stringify(wert)) return false;
      return this.aendere(() => { obj[k] = kopie(wert); return true; });
    }
  }
  function modell(programm, opts) { return new Modell(programm, opts); }

  /* ---------- Editor (DOM) ---------- */
  const h = (...a) => LA.h(...a);
  const BED_VORGABEN = [{ t: 'frei', wo: 'vorn' }, { t: 'frei', wo: 'links' }, { t: 'frei', wo: 'rechts' }, { t: 'beruehrt', was: 'rand' }, { t: 'muenze' }];
  const keyPfad = s => s.split('.').map(x => (/^\d+$/.test(x) ? +x : x));

  class Editor {
    constructor(host, programm, opts) {
      this.o = Object.assign({ layout: 'stapel', stufe: 1 }, opts);
      if (!this.o.readonly && !Array.isArray(this.o.palette)) {
        this.o.palette = [];
        for (const [name, d] of Object.entries(P().BLOECKE)) {
          if (d.stufe > this.o.stufe) continue;
          this.o.palette.push(name);
          if (name === 'falls') this.o.palette.push('falls_sonst');
        }
      }
      this.m = modell(programm, this.o);
      this.hand = null;                 // { art: "vorlage", i } | { art: "block", pfad }
      this.marke = null;                // data-key der Marke (Tastatur)
      this.aktivPfade = []; this.stellePfad = null;
      this.el = h('div', { class: 'bl bl-' + this.o.layout + (this.o.readonly ? ' is-readonly' : '') + (this.o.karten ? ' is-karten' : '') + (this.o.karten && this.o.zahlen ? ' is-zahlen' : '') + (this.m.lueckenModus ? ' is-luecken' : ''), 'data-layout': this.o.layout });
      this.raster = h('div', { class: 'bl-raster' });
      this.leiste = h('div', { class: 'bl-leiste' });
      this.pal = h('div', { class: 'bl-palette', role: 'group', 'aria-label': t('bl.palette') });
      this.prog = h('div', { class: 'bl-programm', role: 'group', 'aria-label': t('bl.programm') });
      this.info = h('p', { class: 'bl-info', 'aria-live': 'polite' });
      const knopf = (sym, label, fn, cls) => h('button', { type: 'button', class: 'bl-knopf ' + cls, 'aria-label': label, title: label, html: SYM[sym], onclick: fn });
      this.kRueck = knopf('rueck', t('bl.rueck'), () => this.rueckgaengig(), 'bl-rueck');
      this.kWieder = knopf('wieder', t('bl.wieder'), () => this.wiederholen(), 'bl-wieder');
      this.kVorlesen = knopf('lautsprecher', t('bl.vorlesen'), () => this.vorlesen(), 'bl-vorlesen');
      this.kWeg = knopf('weg', t('bl.weg'), () => this.papierkorb(), 'bl-weg');
      if (this.o.readonly) this.leiste.append(this.kVorlesen);
      else this.leiste.append(this.kRueck, this.kWieder, this.kVorlesen, this.kWeg, this.info);
      this.raster.append(this.leiste);
      if (!this.o.readonly) this.raster.append(this.pal);
      this.raster.append(this.prog);
      this.el.append(this.raster);
      host.append(this.el);
      this.baueP();
      this.render();
      if (this.o.karten && !this.o.readonly && typeof ResizeObserver === 'function') { this._ro = new ResizeObserver(() => this.passe()); this._ro.observe(this.prog); }
      this._klick = e => this.klick(e);
      this._taste = e => this.taste(e);
      this._runter = e => this.runter(e);
      this.el.addEventListener('click', this._klick);
      this.el.addEventListener('keydown', this._taste);
      this.el.addEventListener('pointerdown', this._runter);
      // Safari auf iPad/iPhone kennt touch-action nur teilweise: Liegt der Finger auf einem Block, darf die Seite nicht rollen,
      // sonst bricht der Browser das Ziehen ab (pointercancel). Nicht passiv, damit preventDefault wirkt.
      this._touch = e => { if (this.zug && this.zug.touch) e.preventDefault(); };
      this.el.addEventListener('touchmove', this._touch, { passive: false });
    }

    /* --- Darstellung --- */
    blockEl(b, kontext) {
      const unb = P().unbekannt(b);
      const bedZu = bedIstVerdeckt(this.o.bedVerdeckt, kontext && kontext.pfad) && !unb && istObj(b) && istObj(b.bed);
      if (bedZu) b = Object.assign({}, b, { bed: BED_VERDECKT });             // Bedingung verdeckt: Anzeige, aria-label und Titel ohne sie
      const kat = unb ? 'unbekannt' : P().BLOECKE[b.b].kat, K = KATEGORIEN[kat] || {};
      const el = h('div', { class: 'bl-block', 'data-kat': kat, 'data-form': K.form || 'kante', 'data-b': unb ? 'unbekannt' : b.b, style: K.farbe ? `--k:${K.farbe};--kt:${K.tinte}` : null });
      const kopf = h('div', { class: 'bl-kopf' }, h('span', { class: 'bl-sym', html: symbol(b) }));
      for (const teil of teile(b)) {
        if (teil.feld == null && teil.an && kopf.lastChild) {                 // „-mal“, „, Reihe“: nicht allein umbrechen
          const vor = kopf.lastChild, paar = h('span', { class: 'bl-paar' });
          vor.replaceWith(paar); paar.append(vor, h('span', { class: 'bl-t is-an', text: teil.text }));
          continue;
        }
        if (teil.feld == null) { kopf.append(h('span', { class: 'bl-t', text: teil.text })); continue; }
        const offen = kontext.felder === true || (kontext.felder === 'wert' && (teil.art === 'wert' || teil.art === 'bed'));   // Karten mit Zahlen: auch die Bedingung (Auftrag 13)
        kopf.append(h(offen ? 'button' : 'span', { class: 'bl-feld', type: offen ? 'button' : null, tabindex: offen ? '-1' : null, 'data-feld': teil.feld, 'data-art': teil.art,
          'data-key': offen ? 'f:' + kontext.pfad.join('.') + ':' + teil.feld : null, 'aria-label': offen ? text(b) + ': ' + teil.text : null, text: teil.text }));
        if (bedZu && teil.art === 'bed') kopf.lastChild.classList.add('is-verdeckt');
      }
      el.append(kopf);
      el.setAttribute('aria-label', text(b));
      if (this.o.karten) el.title = text(b);
      return el;
    }
    baueP() {
      this.pal.replaceChildren();
      const kats = {};
      (this.o.palette || []).forEach((x, i) => {
        const b = vorlage(x);
        if (!b) return;
        const el = this.blockEl(b, { felder: false });
        el.classList.add('bl-vorlage');
        if (typeof x === 'string' && x === 'falls_sonst') el.append(h('div', { class: 'bl-sonst-marke', text: t('bl.sonst') }));
        Object.assign(el.dataset, { v: i, key: 'v:' + i });
        el.setAttribute('role', 'button'); el.tabIndex = -1;
        this.pal.append(el);
        if (!kats[el.dataset.kat]) kats[el.dataset.kat] = b;
      });
      // Palette nach Kategorie (Studio): Reiter mit Farbe, Symbol und Form, darunter nur die Blöcke der gewählten Kategorie
      const liste = Object.keys(kats);
      if (!this.o.kategorien || liste.length < 2) return;
      if (!liste.includes(this.katAktiv)) this.katAktiv = liste[0];
      const reiter = h('div', { class: 'bl-reiter', role: 'group', 'aria-label': t('bl.kategorien') });
      for (const k of liste) {
        const K = KATEGORIEN[k] || {};
        const r = h('button', { type: 'button', class: 'bl-reiter-k', 'data-kat': k, 'data-form': K.form || 'kante', 'aria-label': t('bl.kat.' + k), title: t('bl.kat.' + k),
          style: K.farbe ? `--k:${K.farbe};--kt:${K.tinte}` : null, html: symbol(kats[k]) });
        r.addEventListener('click', e => { e.stopPropagation(); this.katAktiv = k; this.zeigeKat(); });
        reiter.append(r);
      }
      this.katName = h('p', { class: 'bl-kat-name' });
      this.pal.prepend(reiter, this.katName);
      this.zeigeKat();
    }
    zeigeKat() {
      for (const v of this.pal.querySelectorAll('.bl-vorlage')) v.hidden = v.dataset.kat !== this.katAktiv;
      for (const r of this.pal.querySelectorAll('.bl-reiter-k')) r.setAttribute('aria-pressed', r.dataset.kat === this.katAktiv ? 'true' : 'false');
      if (this.katName) this.katName.textContent = t('bl.kat.' + this.katAktiv);
    }
    render() {
      const m = this.m, frei = !this.o.readonly;
      const liste = (l, lp) => {
        const box = h('div', { class: 'bl-liste', role: 'list', 'data-liste': lp.join('.') });
        const stelle = i => {
          const pf = lp.concat(i);
          return h('div', { class: 'bl-stelle' + (l.length === 0 ? ' is-leer' : ''), role: 'button', tabindex: '-1', 'data-stelle': pf.join('.'), 'data-key': 's:' + pf.join('.'),
            'aria-label': t('bl.hier') }, l.length === 0 && lp.length === 2 ? h('span', { text: t('bl.leer') }) : null);
        };
        l.forEach((b, i) => {
          const pf = lp.concat(i);
          if (frei && !m.lueckenModus) box.append(stelle(i));
          if (istObj(b) && b.b === LUECKE) {
            box.append(h('div', { class: 'bl-luecke', role: 'button', tabindex: '-1', 'data-stelle': pf.join('.'), 'data-key': 'l:' + pf.join('.'), 'aria-label': t('bl.luecke') }, h('span', { text: '?' })));
            return;
          }
          const ist = m.ist(pf);
          const offen = frei && !ist.werteFest && !ist.unbekannt && (!this.o.karten || (this.o.zahlen ? 'wert' : false));
          const el = this.blockEl(b, { felder: offen, pfad: pf });
          Object.assign(el.dataset, { pfad: pf.join('.'), key: 'b:' + pf.join('.') });
          el.setAttribute('role', this.o.readonly && this.o.onTippe ? 'button' : 'listitem'); el.tabIndex = -1;
          if (ist.fest) el.classList.add('is-fest');
          if (ist.fest && !m.lueckenModus) el.firstChild.append(h('span', { class: 'bl-schloss', html: SYM.schloss }));
          if (ist.gefuellt) el.classList.add('is-gefuellt', 'bl-luecke-voll');
          if (ist.gefuellt) el.dataset.stelle = pf.join('.');
          if (!ist.unbekannt && P().BLOECKE[b.b].kinder) {
            el.classList.add('bl-klammer');
            for (const k of P().BLOECKE[b.b].kinder) {
              if (!Array.isArray(b[k])) continue;
              if (k === 'sonst') el.append(h('div', { class: 'bl-sonst', text: t('bl.sonst') }));
              el.append(h('div', { class: 'bl-innen' }, liste(b[k], pf.concat(k))));
            }
            el.append(h('div', { class: 'bl-fuss' }));
          }
          box.append(el);
        });
        if (frei && !m.lueckenModus) box.append(stelle(l.length));
        return box;
      };
      const wahl = Array.isArray(this.o.ereignisWahl) && !this.o.readonly, verdeckt = !!this.o.verdeckt;
      this.prog.replaceChildren(...m.p.skripte.map((s, i) => {
        const txt = verdeckt ? t('bl.ev.verdeckt') : ereignisText(s.wenn);
        const kopf = h(wahl ? 'button' : 'div', { class: 'bl-ereignis' + (wahl ? ' is-wahl-ereignis' : '') + (verdeckt ? ' is-verdeckt' : ''), 'data-kat': 'ereignis', 'data-form': 'hut', style: `--k:${KATEGORIEN.ereignis.farbe};--kt:${KATEGORIEN.ereignis.tinte}` },
          h('span', { class: 'bl-sym', html: verdeckt ? SYM.unbekannt : ereignisSymbol(s.wenn) }), h('span', { class: 'bl-t', text: txt }),
          h('span', { class: 'bl-tk', 'aria-hidden': 'true', text: verdeckt ? txt : ereignisKurz(s.wenn) }));
        if (wahl) Object.assign(kopf, { type: 'button' }), kopf.dataset.skript = i, kopf.dataset.key = 'e:' + i, kopf.setAttribute('aria-label', txt + ' – ' + t('bl.ev.wahl'));
        if (this.o.karten) Object.assign(kopf, { title: txt }), kopf.setAttribute('role', wahl ? 'button' : 'img'), wahl || kopf.setAttribute('aria-label', txt);
        const sk = h('div', { class: 'bl-skript', 'data-skript': i }, kopf, liste(s.tue, [i, 'tue']));
        if (wahl && this.o.skriptNeu && m.p.skripte.length > 1) sk.classList.add('has-weg');
        if (wahl && this.o.skriptNeu && m.p.skripte.length > 1)                // Papierkorb am Ende des Teils: überdeckt nie den Kopf
          sk.append(h('button', { type: 'button', class: 'bl-knopf bl-skript-weg', 'data-skript-weg': i, 'aria-label': t('bl.skript.weg', { name: txt }), title: t('bl.skript.weg', { name: txt }), html: SYM.weg }));
        return sk;
      }));
      if (wahl && this.o.skriptNeu) {
        const voll = m.p.skripte.length >= MAX_SKRIPTE;
        this.prog.append(h('button', { type: 'button', class: 'bl-skript-neu', disabled: voll ? '' : null, text: '+ ' + t(voll ? 'bl.skript.voll' : 'bl.skript.neu') }));
      }
      this.zustand();
      this.passe();
    }
    /** Kartenansicht: Karten so schmal machen, dass das Programm in eine Zeile passt (bis 48 px; schmale Karten zeigen nur das Symbol).
        Reicht auch das nicht, rollt die Zeile. Nicht, während ein Block in der Hand ist: Die Ziele sollen nicht unter dem Finger wandern. */
    passe() {
      if (!this.o.karten || this.o.readonly || this.hand || !this.prog.isConnected) return;
      const p = this.prog, sk = p.querySelector('.bl-skript');
      const bl = [...p.querySelectorAll('.bl-block')].filter(b => !b.classList.contains('bl-klammer'));   // Karten; eine Klammer wächst mit ihren Karten
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, gross = 4.3 * rem, min = this.o.zahlen ? 48 + 0.5 * rem : 48;
      if (!bl.length || !sk || !p.clientWidth) { this.el.style.removeProperty('--karte'); this.el.classList.remove('is-schmal'); return; }
      const cs = getComputedStyle(p), innen = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const ende = sk.querySelector(':scope > .bl-liste > :last-child') || sk.lastElementChild;
      const noetig = ende.getBoundingClientRect().right - sk.getBoundingClientRect().left;
      const w = Math.max(min, Math.min(gross, Math.floor(bl[0].querySelector('.bl-kopf').getBoundingClientRect().width + (innen - noetig) / bl.length)));
      this.el.style.setProperty('--karte', w + 'px');
      this.el.classList.toggle('is-schmal', w < 3.8 * rem);
    }
    /** Klassen und Knöpfe passend zu Hand, Marke, Verlauf, Höchstzahl. */
    zustand() {
      const m = this.m, voll = m.voll();
      for (const v of this.pal.querySelectorAll('.bl-vorlage')) {
        const an = this.hand && this.hand.art === 'vorlage' && this.hand.i === +v.dataset.v;
        v.classList.toggle('is-hand', !!an); v.setAttribute('aria-pressed', an ? 'true' : 'false');
        v.classList.toggle('is-aus', voll); v.setAttribute('aria-disabled', voll ? 'true' : 'false');
      }
      for (const b of this.prog.querySelectorAll('.is-gehalten')) b.classList.remove('is-gehalten');
      if (this.hand && this.hand.art === 'block') { const b = this.blockAn(this.hand.pfad); if (b) b.classList.add('is-gehalten'); }
      this.el.classList.toggle('is-hand', !!this.hand);
      this.kRueck.disabled = !m.kannRueck(); this.kWieder.disabled = !m.kannWieder();
      this.kWeg.disabled = !!this.o.readonly || (m.leerbar() === 0);
      for (const p of this.aktivPfade) { const b = this.blockAn(p); if (b) b.classList.add('is-aktiv'); }
      if (this.stellePfad) { const b = this.blockAn(this.stellePfad); if (b) b.classList.add('is-stelle'); }
      if (this.wahlPfad) { const b = this.blockAn(this.wahlPfad); if (b) { b.classList.add('is-wahl'); b.setAttribute('aria-pressed', 'true'); } }
      this.infoText(this.hand ? t('bl.hand') : '');
      this.roving();
    }
    infoText(s) {
      if (this.o.readonly) return;
      const zahl = this.o.maxBloecke > 0 ? t('bl.zahl', { n: this.m.anzahl(), max: this.o.maxBloecke }) : '';
      this.info.textContent = [s, zahl].filter(Boolean).join(' ');
    }
    blockAn(pfad) { return this.prog.querySelector(`.bl-block[data-pfad="${pfad.join('.')}"]`); }

    /* --- Tastatur-Marke (roving tabindex) --- */
    stopps() {
      const sel = '.bl-vorlage, .bl-programm .bl-block, .bl-programm button.bl-feld, .bl-luecke' + (this.hand ? ', .bl-stelle' : '');
      return [...this.el.querySelectorAll(sel)].filter(e => !e.hidden && !e.closest('.is-gehalten .bl-innen') && !(e.classList.contains('bl-stelle') && e.closest('.is-gehalten')));
    }
    roving() {
      const st = this.stopps();
      let cur = this.marke && st.find(e => e.dataset.key === this.marke);
      if (!cur) cur = st[0];
      for (const e of this.el.querySelectorAll('[data-key]')) e.tabIndex = -1;
      if (cur) cur.tabIndex = 0;
    }
    setzeMarke(key, fokus) {
      this.marke = key;
      this.roving();
      const e = key && this.el.querySelector(`[data-key="${key}"]`);
      if (fokus) { const x = e || this.el.querySelector('[data-key][tabindex="0"]'); if (x) x.focus({ preventScroll: false }); }
    }

    /* --- Änderungen --- */
    geaendert(neueMarke) {
      const fokus = this.el.contains(document.activeElement) || this.fokusNachDialog;     // vor dem Neuzeichnen merken
      this.fokusNachDialog = false;
      this.render();
      if (neueMarke !== undefined) this.setzeMarke(neueMarke, fokus);
      else if (fokus) this.setzeMarke(this.marke, true);
      if (typeof this.o.onChange === 'function') this.o.onChange(this.programm());
    }
    nimm(hand) { this.hand = hand; this.zustand(); }
    lass() { if (!this.hand) return; this.hand = null; this.zustand(); }
    /** In-die-Hand-Ziel an einer Stelle ablegen. */
    ablegen(stellePfad) {
      const hand = this.hand;
      if (!hand) return false;
      const stelle = { pfad: stellePfad };
      let r;
      if (hand.art === 'vorlage') {
        if (this.m.voll()) { this.infoText(t('bl.voll')); return false; }
        r = this.m.einfuegen(this.o.palette[hand.i], stelle);
      } else r = this.m.verschieben(hand.pfad, stelle);
      this.hand = null;
      if (!r) { this.zustand(); return false; }
      this.geaendert('b:' + r.join('.'));
      this.zeige(this.blockAn(r), true);
      return true;
    }
    wegwerfen(pfad) {
      const n = this.m.unter(pfad), ist = this.m.ist(pfad);
      if (!n || !ist || ist.fest) return;
      const los = () => {
        this.hand = null;
        if (!this.m.entfernen(pfad)) { this.zustand(); return; }
        this.geaendert(this.nachbar(pfad));
      };
      if (n >= 3) this.frage(t('bl.weg.frage', { n }), los); else los();
    }
    /** Marke nach dem Wegwerfen: Block, der jetzt an der Stelle steht, sonst der davor, sonst die Klammer drumherum. */
    nachbar(pfad) {
      const i = pfad[pfad.length - 1], liste = pfad.slice(0, -1);
      for (const pf of [pfad, liste.concat(i - 1), pfad.length > 3 ? pfad.slice(0, -2) : null]) {
        if (pf && pf[pf.length - 1] >= 0 && this.m.knoten(pf)) return (this.m.ist(pf).luecke ? 'l:' : 'b:') + pf.join('.');
      }
      return null;
    }
    papierkorb() {
      if (this.hand && this.hand.art === 'block') return this.wegwerfen(this.hand.pfad);
      const n = this.m.leerbar();
      if (!n) return;
      const los = () => { this.hand = null; if (this.m.leeren()) this.geaendert(null); };
      if (n >= 3) this.frage(t('bl.weg.frage', { n }), los); else los();
    }
    rueckgaengig() { this.hand = null; if (this.m.rueckgaengig()) this.geaendert(); }
    wiederholen() { this.hand = null; if (this.m.wiederholen()) this.geaendert(); }
    /** Lautsprecher: liest den Block in der Hand (aus Palette oder Programm), sonst das ganze Programm. */
    vorlesen() {
      let s;
      if (this.hand) s = this.hand.art === 'vorlage' ? text(vorlage(this.o.palette[this.hand.i])) : text(this.m.block(this.hand.pfad));
      else s = vorlesen(this.o.bedVerdeckt ? verdeckeBed(this.m.p, Array.isArray(this.o.bedVerdeckt) ? this.o.bedVerdeckt : undefined) : this.m.p);
      this.gelesen = s;
      if (LA.speech && LA.speech.speak) LA.speech.speak(s);
      return s;
    }

    /* --- Antippen --- */
    klick(e) {
      if (this.nachZiehen) { this.nachZiehen = false; e.preventDefault(); return; }
      if (e.target.closest('.bl-leiste')) return;
      const feld = e.target.closest('.bl-programm button.bl-feld');
      if (feld) { this.lass(); this.marke = feld.dataset.key; this.feldOeffnen(feld); return; }
      const ev = e.target.closest('.bl-programm button.is-wahl-ereignis');
      if (ev) { this.lass(); this.ereignisOeffnen(+ev.dataset.skript); return; }
      if (e.target.closest('.bl-programm .bl-skript-neu')) { this.lass(); this.neuOeffnen(); return; }
      const skWeg = e.target.closest('.bl-programm .bl-skript-weg');
      if (skWeg) { this.lass(); this.skriptWeg(+skWeg.dataset.skriptWeg); return; }
      if (this.o.readonly) {
        const b = e.target.closest('.bl-programm .bl-block');
        if (b && this.o.onTippe) { this.marke = b.dataset.key; this.o.onTippe(keyPfad(b.dataset.pfad)); }
        return;
      }
      const st = e.target.closest('.bl-stelle, .bl-luecke');
      if (st && this.hand) { this.ablegen(keyPfad(st.dataset.stelle)); return; }
      const voll = e.target.closest('.bl-luecke-voll');
      if (voll && this.hand && this.hand.art === 'vorlage') {                       // gefüllte Lücke: tauschen
        const pf = keyPfad(voll.dataset.stelle), hand = this.hand;
        if (this.m.entfernen(pf)) { this.hand = hand; if (!this.ablegen(pf)) this.m.rueckgaengig(); }
        return;
      }
      const v = e.target.closest('.bl-vorlage');
      if (v) {
        if (this.m.voll()) { this.lass(); this.infoText(t('bl.voll')); return; }
        const i = +v.dataset.v;
        this.marke = v.dataset.key;
        if (this.hand && this.hand.art === 'vorlage' && this.hand.i === i) this.lass(); else this.nimm({ art: 'vorlage', i });
        return;
      }
      const b = e.target.closest('.bl-programm .bl-block');
      if (b) {
        const pf = keyPfad(b.dataset.pfad), ist = this.m.ist(pf);
        this.marke = b.dataset.key;
        if (this.hand && this.hand.art === 'block' && gleichPfad(this.hand.pfad, pf)) { this.lass(); return; }
        if (ist && !ist.fest && !ist.luecke) this.nimm({ art: 'block', pfad: pf }); else this.lass();
        return;
      }
      if (e.target.closest('.bl-palette') && this.hand && this.hand.art === 'block') { this.wegwerfen(this.hand.pfad); return; }
      this.lass();
    }

    /* --- Ziehen --- */
    runter(e) {
      if (this.o.readonly || e.button > 0 || this.zug) return;
      if (e.target.closest('button, .bl-leiste')) return;
      const el = e.target.closest('.bl-vorlage, .bl-programm .bl-block');
      if (!el) return;
      if (el.classList.contains('bl-block') && !el.classList.contains('bl-vorlage')) {
        const ist = this.m.ist(keyPfad(el.dataset.pfad));
        if (!ist || ist.fest) return;
      }
      if (el.classList.contains('bl-vorlage') && this.m.voll()) return;
      this.zug = { el, id: e.pointerId, x: e.clientX, y: e.clientY, an: false, touch: e.pointerType === 'touch' };
      this._zieh = ev => this.zieh(ev);
      this._los = ev => this.los(ev);
      g.addEventListener('pointermove', this._zieh, true);
      g.addEventListener('pointerup', this._los, true);
      g.addEventListener('pointercancel', this._los, true);
    }
    zieh(e) {
      const z = this.zug;
      if (!z || e.pointerId !== z.id) return;
      if (!z.an) {
        if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 8) return;
        z.an = true;
        const r = z.el.getBoundingClientRect();
        z.dx = z.x - r.left; z.dy = z.y - r.top;
        z.geist = z.el.cloneNode(true);
        z.geist.classList.add('bl-zieh'); z.geist.classList.remove('is-hand', 'is-aktiv');
        for (const x of z.geist.querySelectorAll('[data-key]')) x.removeAttribute('data-key');
        z.geist.removeAttribute('data-key'); z.geist.removeAttribute('tabindex');
        z.geist.setAttribute('aria-hidden', 'true');
        Object.assign(z.geist.style, { width: r.width + 'px', left: '0px', top: '0px' });
        this.el.append(z.geist);
        this.el.classList.add('is-zieht');
        if (z.el.classList.contains('bl-vorlage')) this.nimm({ art: 'vorlage', i: +z.el.dataset.v });
        else this.nimm({ art: 'block', pfad: keyPfad(z.el.dataset.pfad) });
      }
      e.preventDefault();
      z.geist.style.transform = `translate(${e.clientX - z.dx}px, ${e.clientY - z.dy}px)`;
      this.rollen(e.clientX, e.clientY);
      this.vorschau(this.zielBei(e.clientX, e.clientY));
    }
    rollen(x, y) {
      const r = this.prog.getBoundingClientRect(), rand = 48;
      if (this.prog.scrollHeight > this.prog.clientHeight) { if (y < r.top + rand) this.prog.scrollTop -= 12; else if (y > r.bottom - rand) this.prog.scrollTop += 12; }
      if (this.prog.scrollWidth > this.prog.clientWidth) { if (x < r.left + rand) this.prog.scrollLeft -= 12; else if (x > r.right - rand) this.prog.scrollLeft += 12; }
    }
    /** Block im Programmbereich ins Bild rollen (nur der Programmbereich rollt, nicht die Seite); mitStelle: auch die Einfügestelle dahinter. */
    zeige(el, mitStelle) {
      if (!el) return;
      const p = this.prog, a = p.getBoundingClientRect(), b = el.getBoundingClientRect(), rechts = b.right + (mitStelle ? 56 : 8);
      if (b.left < a.left) p.scrollLeft -= a.left - b.left + 8; else if (rechts > a.right) p.scrollLeft += rechts - a.right;
      if (b.top < a.top) p.scrollTop -= a.top - b.top + 8; else if (b.bottom > a.bottom) p.scrollTop += b.bottom - a.bottom + 8;
    }
    /** Ziel unter dem Zeiger: { weg: true } (Palette oder Papierkorb), { stelle: el } (nächste Einfügestelle) oder null. */
    zielBei(x, y) {
      const unter = document.elementFromPoint(x, y);
      if (unter && (unter.closest('.bl-palette') || unter.closest('.bl-weg'))) return this.hand && this.hand.art === 'block' ? { weg: true } : null;
      const pr = this.prog.getBoundingClientRect();
      if (x < pr.left - 24 || x > pr.right + 24 || y < pr.top - 24 || y > pr.bottom + 24) return null;
      let best = null, bd = Infinity;
      for (const s of this.prog.querySelectorAll('.bl-stelle, .bl-luecke')) {
        if (s.closest('.is-gehalten')) continue;
        const r = s.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
        const d = Math.hypot(dx, dy * 1.2);
        if (d < bd) { bd = d; best = s; }
      }
      return best && bd < 160 ? { stelle: best } : null;
    }
    vorschau(ziel) {
      for (const s of this.el.querySelectorAll('.is-vorschau')) s.classList.remove('is-vorschau');
      this.kWeg.classList.toggle('is-vorschau', !!(ziel && ziel.weg));
      if (ziel && ziel.stelle) ziel.stelle.classList.add('is-vorschau');
      this.zug.ziel = ziel;
    }
    los(e) {
      const z = this.zug;
      if (!z || e.pointerId !== z.id) return;
      g.removeEventListener('pointermove', this._zieh, true);
      g.removeEventListener('pointerup', this._los, true);
      g.removeEventListener('pointercancel', this._los, true);
      this.zug = null;
      if (!z.an) return;                                       // kein Ziehen: der Klick folgt (Antippen)
      this.nachZiehen = true;
      setTimeout(() => { this.nachZiehen = false; }, 60);
      z.geist.remove();
      this.el.classList.remove('is-zieht');
      for (const s of this.el.querySelectorAll('.is-vorschau')) s.classList.remove('is-vorschau');
      const ziel = e.type === 'pointerup' ? z.ziel : null;
      if (ziel && ziel.weg) { const pf = this.hand.pfad; this.lass(); this.wegwerfen(pf); return; }
      if (ziel && ziel.stelle) { this.ablegen(keyPfad(ziel.stelle.dataset.stelle)); return; }
      this.lass();
    }

    /* --- Tastatur --- */
    taste(e) {
      if (e.target.closest('.bl-dialog')) return;
      const k = e.key, strg = e.ctrlKey || e.metaKey;
      if (strg && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) this.wiederholen(); else this.rueckgaengig(); this.fokusMarke(); return; }
      if (strg && (k === 'y' || k === 'Y')) { e.preventDefault(); this.wiederholen(); this.fokusMarke(); return; }
      if (e.target.closest('.bl-leiste')) return;
      const st = this.stopps(), cur = e.target.closest('[data-key]'), i = cur ? st.indexOf(cur) : -1;
      const geh = j => { const x = st[Math.max(0, Math.min(st.length - 1, j))]; if (x) this.setzeMarke(x.dataset.key, true); };
      if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); geh(i + 1); return; }
      if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); geh(i - 1); return; }
      if (k === 'Home') { e.preventDefault(); geh(0); return; }
      if (k === 'End') { e.preventDefault(); geh(st.length - 1); return; }
      if (k === 'Escape') { if (this.hand) { e.preventDefault(); this.lass(); this.fokusMarke(); } return; }
      if (!cur) return;
      if (k === 'Delete' || k === 'Backspace') {
        if (cur.dataset.pfad) { e.preventDefault(); this.wegwerfen(keyPfad(cur.dataset.pfad)); }
        return;
      }
      if (k !== 'Enter' && k !== ' ') return;
      e.preventDefault();
      if (cur.classList.contains('bl-feld')) { this.lass(); this.feldOeffnen(cur); return; }
      if (this.o.readonly) { if (this.o.onTippe && cur.dataset.pfad) this.o.onTippe(keyPfad(cur.dataset.pfad)); return; }
      if (this.hand && cur.dataset.stelle && (cur.classList.contains('bl-stelle') || cur.classList.contains('bl-luecke'))) {
        if (!this.ablegen(keyPfad(cur.dataset.stelle))) this.fokusMarke();
        return;
      }
      if (cur.classList.contains('bl-vorlage')) {
        if (this.m.voll()) { this.infoText(t('bl.voll')); return; }
        const i2 = +cur.dataset.v;
        if (this.hand && this.hand.art === 'vorlage' && this.hand.i === i2) { this.lass(); this.fokusMarke(); return; }
        this.nimm({ art: 'vorlage', i: i2 });
        const ziel = this.ersteStelle();                       // Marke springt ins Programm (ans Ende bzw. zur ersten Lücke)
        if (ziel) this.setzeMarke(ziel, true);
        return;
      }
      if (cur.dataset.pfad) {
        const pf = keyPfad(cur.dataset.pfad), ist = this.m.ist(pf);
        if (this.hand && this.hand.art === 'block' && gleichPfad(this.hand.pfad, pf)) { this.lass(); this.fokusMarke(); return; }
        if (ist && !ist.fest) { this.nimm({ art: 'block', pfad: pf }); this.fokusMarke(); }
      }
    }
    ersteStelle() {
      if (this.m.lueckenModus) { const l = this.prog.querySelector('.bl-luecke'); return l ? l.dataset.key : null; }
      const s = this.prog.querySelectorAll('.bl-skript:first-child > .bl-liste > .bl-stelle');
      return s.length ? s[s.length - 1].dataset.key : null;
    }
    fokusMarke() { this.setzeMarke(this.marke, true); }

    /* --- Felder bearbeiten --- */
    dialog(titel, inhalt, zurueck) {
      const box = h('div', { class: 'bl-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': titel }, h('p', { class: 'bl-frage', text: titel }), inhalt);
      const ov = h('div', { class: 'bl-overlay' }, box);
      const zu = () => {
        ov.remove(); document.removeEventListener('keydown', esc, true); this.offenerDialog = null;
        if (this.np) { this.np.destroy(); this.np = null; }
        if (zurueck) this.setzeMarke(zurueck, true);
      };
      const esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zu(); } };
      document.addEventListener('keydown', esc, true);
      ov.addEventListener('click', e => { if (e.target === ov) zu(); });
      document.body.append(ov);
      this.offenerDialog = { el: box, zu };
      const f = box.querySelector('[aria-pressed="true"], input, button');
      if (f) f.focus();
      return zu;
    }
    frage(text, ja) {
      if (this.offenerDialog) return;
      const knoepfe = h('div', { class: 'bl-wahl' });
      const zu = this.dialog(text, knoepfe, this.marke);
      knoepfe.append(
        h('button', { type: 'button', class: 'bl-w bl-nein', text: t('bl.weg.nein'), onclick: () => zu() }),
        h('button', { type: 'button', class: 'bl-w bl-ja', text: t('bl.weg.ja'), onclick: () => { zu(); ja(); } }));
      knoepfe.firstChild.focus();
    }
    /** Ereignis eines Skripts wählen (ereignisWahl): große Auswahlknöpfe mit Symbol und Text */
    ereignisOeffnen(i) {
      if (this.offenerDialog || !this.m.p.skripte[i]) return;
      const box = h('div', { class: 'bl-wahl is-ereignisse' }), alt = JSON.stringify(this.m.p.skripte[i].wenn), zurueck = 'e:' + i;
      const zu = this.dialog(t('bl.ev.wahl'), box, null);
      for (const w of this.o.ereignisWahl) {
        const k = h('button', { type: 'button', class: 'bl-w', 'aria-pressed': JSON.stringify(w) === alt ? 'true' : 'false', 'data-wert': JSON.stringify(w),
          onclick: () => { zu(); if (this.m.setzeEreignis(i, w)) this.geaendert(); this.fokusEreignis(zurueck); } });
        k.innerHTML = ereignisSymbol(w);
        k.append(h('span', { text: ereignisText(w) }));
        box.append(k);
      }
      const an = box.querySelector('[aria-pressed="true"]') || box.firstChild;
      if (an) an.focus();
    }
    /** Neuer Programmteil (skriptNeu): Ereignis wählen, dann steht der leere Teil unten */
    neuOeffnen() {
      if (this.offenerDialog || this.m.p.skripte.length >= MAX_SKRIPTE) return;
      const box = h('div', { class: 'bl-wahl is-ereignisse' });
      const zu = this.dialog(t('bl.skript.wahl'), box, null);
      for (const w of this.o.ereignisWahl) {
        const k = h('button', { type: 'button', class: 'bl-w', 'data-wert': JSON.stringify(w),
          onclick: () => { zu(); const i = this.m.neuesSkript(w); if (i !== false) { this.geaendert(); this.fokusEreignis('e:' + i); const sk = this.prog.querySelector(`[data-skript="${i}"]`); if (sk && sk.scrollIntoView) sk.scrollIntoView({ block: 'nearest' }); } } });
        k.innerHTML = ereignisSymbol(w);
        k.append(h('span', { text: ereignisText(w) }));
        box.append(k);
      }
      if (box.firstChild) box.firstChild.focus();
    }
    /** Programmteil wegwerfen; mit Blöcken erst nach Rückfrage */
    skriptWeg(i) {
      const s = this.m.p.skripte[i];
      if (!s || this.offenerDialog) return;
      const weg = () => { if (this.m.entferneSkript(i)) this.geaendert(); else this.infoText(t('bl.skript.fest')); };
      if (s.tue.length) this.frage(t('bl.skript.weg.frage'), weg); else weg();
    }
    fokusEreignis(key) { const k = this.prog.querySelector(`[data-key="${key}"]`); if (k) k.focus(); }
    feldOeffnen(btn) {
      if (this.offenerDialog) return;
      const [, pfS, feld] = btn.dataset.key.split(':');
      const pfad = keyPfad(pfS), b = this.m.block(pfad);
      if (!b) return;
      const def = P().BLOECKE[b.b].felder[feld], v = b[feld], zurueck = btn.dataset.key;
      if (b.b === 'gehezu' && this.o.ortWahl) {                 // Ziel auf der Bühne antippen (Studio); Abbrechen lässt die Werte
        this.o.ortWahl({ x: b.x, y: b.y }, ort => {
          if (!ort) return this.setzeMarke(zurueck, true);
          const a = this.m.setze(pfad, 'x', ort.x), c = this.m.setze(pfad, 'y', ort.y);
          if (a || c) this.geaendert(zurueck); else this.setzeMarke(zurueck, true);
        });
        return;
      }
      this.feldDialog(feld, def, v, b, zurueck, w => {
        if (def.art === 'bed' && Array.isArray(this.o.bedFelder)) return this.bedFelder(pfad, w, zurueck);
        if (this.m.setze(pfad, feld, w)) this.geaendert(zurueck); else this.setzeMarke(zurueck, true);
      });
    }
    /** Nach der Wahl einer Bedingung ihre Felder einstellen (bedFelder), dann setzen */
    bedFelder(pfad, bed, zurueck) {
      const felder = Object.entries(P().BEDINGUNGEN[bed.t] ? P().BEDINGUNGEN[bed.t].felder : {}).filter(([k]) => this.o.bedFelder.includes(k));
      const weiter = i => {
        if (i >= felder.length) { if (this.m.setze(pfad, 'bed', bed)) this.geaendert(zurueck); else this.setzeMarke(zurueck, true); return; }
        const [k, d] = felder[i];
        this.feldDialog(k, d, bed[k], bed, zurueck, w => { bed[k] = w; weiter(i + 1); });
      };
      weiter(0);
    }
    /** Dialog für ein Feld: Ziffernblock (mit Wert-Chips), Auswahl, Bedingung, Text oder Name (mit bekannten Namen). fertig(wert) bei OK. */
    feldDialog(feld, def, v, b, zurueck, fertig) {
      let zu;
      const setze = w => { zu(); fertig(w); };
      const gleich = w => JSON.stringify(w) === JSON.stringify(v);
      const chips = (box, liste, txt) => {
        if (!liste.length) return;
        const reihe = h('div', { class: 'bl-chips' });
        for (const w of liste) reihe.append(h('button', { type: 'button', class: 'bl-w bl-chip', 'aria-pressed': gleich(w) ? 'true' : 'false', 'data-wert': JSON.stringify(w), text: txt(w), onclick: () => setze(kopie(w)) }));
        box.append(reihe);
      };
      const extra = art => (typeof this.o.werte === 'function' ? this.o.werte(feld, b, art) || [] : []);
      if (def.art === 'wert') {
        const box = h('div', { class: 'bl-np' });
        zu = this.dialog(t('bl.f.zahl', { von: Math.max(def.von, 0), bis: def.bis }), box, zurueck);
        this.np = new LA.Numpad(box, { maxLen: String(def.bis).length, okLabel: t('bl.ok'), onOk: n => {
          if (n < def.von || n > def.bis) { this.np.display.classList.remove('np-nudge'); void this.np.display.offsetWidth; this.np.display.classList.add('np-nudge'); return; }
          setze(n);
        } });
        chips(box, extra('wert').filter(w => { const a = P().wertArt(w); return a === 'zaehler' || a === 'zufall'; }), wertText);
        if (typeof v === 'number') { this.np.text = String(v); this.np.stale = true; this.np.render(); }
        this.np.ok.focus();                                    // Ziffern tippen, Eingabetaste = OK
        return;
      }
      if (def.art === 'wahl' || def.art === 'bed') {
        const box = h('div', { class: 'bl-wahl' + (def.art === 'bed' ? ' is-bed' : '') });
        const optionen = def.art === 'bed' ? (this.o.bedingungen || BED_VORGABEN) : def.liste;
        zu = this.dialog(t(def.art === 'bed' ? 'bl.f.bed' : 'bl.f.wahl'), box, zurueck);
        const anWert = def.art === 'bed' && istObj(v) && Array.isArray(this.o.bedFelder)            // mit bedFelder: gleiche Art reicht
          ? optionen.find(o => istObj(o) && o.t === v.t && Object.keys(o).every(k => this.o.bedFelder.includes(k) || o[k] === v[k])) : null;
        for (const o of optionen) {
          const an = anWert ? o === anWert : gleich(o);
          const sym = def.art === 'wahl' && (feld === 'r' || feld === 'richtung') ? (b && b.b === 'drehe' ? (o === 'rechts' ? SYM.drehe_rechts : SYM.drehe_links) : pfeil(o)) : '';
          const k = h('button', { type: 'button', class: 'bl-w', 'aria-pressed': an ? 'true' : 'false', 'data-wert': JSON.stringify(o), onclick: () => setze(kopie(o)) });
          k.innerHTML = sym;
          k.append(h('span', { text: def.art === 'bed' ? bedText(o) : feldText(feld, def, o) }));
          box.append(k);
        }
        const an = box.querySelector('[aria-pressed="true"]') || box.firstChild;
        if (an) an.focus();
        return;
      }
      // Text und Namen über die Gerätetastatur; bekannte Namen und Zähler als Chips darüber
      const istText = def.art === 'text' || def.art === 'textwert', max = istText ? P().GRENZEN.text : P().GRENZEN.name;
      const inp = h('input', { type: 'text', class: 'bl-eingabe', maxlength: max, value: v == null || istObj(v) ? '' : String(v), autocomplete: 'off', spellcheck: 'false', 'aria-label': t(istText ? 'bl.f.text' : 'bl.f.name') });
      const ok = h('button', { type: 'button', class: 'bl-w bl-ja', text: t('bl.ok') });
      const fertigT = () => { const w = inp.value.slice(0, max); if (def.art === 'name' && !w.trim()) { inp.focus(); return; } setze(def.art === 'name' ? w.trim() : w); };
      ok.addEventListener('click', fertigT);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fertigT(); } });
      const box = h('div', { class: 'bl-texte' });
      const namen = def.art === 'name' && typeof this.o.namen === 'function' ? (this.o.namen(feld, b) || []).filter(x => typeof x === 'string' && x.trim()) : [];
      chips(box, namen, String);
      if (def.art === 'textwert') chips(box, extra('textwert').filter(w => P().wertArt(w) === 'zaehler'), wertText);
      if (box.firstChild) box.append(h('p', { class: 'bl-oder', text: t(def.art === 'name' ? 'bl.f.neu' : 'bl.f.oder') }));
      box.append(h('div', { class: 'bl-textfeld' }, inp, ok));
      zu = this.dialog(t(istText ? 'bl.f.text' : (namen.length ? 'bl.f.namewahl' : 'bl.f.name')), box, zurueck);
      const an = box.querySelector('.bl-chip[aria-pressed="true"]');
      if (an) an.focus(); else { inp.focus(); inp.select(); }
    }

    /* --- Schnittstelle --- */
    programm() { return this.m.programm(); }
    set(programm) { this.hand = null; this.m.set(programm); this.render(); }
    anzahl() { return this.m.anzahl(); }
    offen() { return this.m.offen(); }
    /** Aufleuchten (D4): Pfad, Liste von Pfaden (mehrere Skripte) oder null. */
    aktiv(pfade) {
      for (const b of this.prog.querySelectorAll('.is-aktiv')) b.classList.remove('is-aktiv');
      this.aktivPfade = !pfade ? [] : Array.isArray(pfade[0]) ? pfade.filter(Array.isArray) : [pfade];
      for (const p of this.aktivPfade) {
        const b = this.blockAn(p);
        if (!b) continue;
        b.classList.add('is-aktiv');
        this.zeige(b);
      }
    }
    /** Stelle im Programm hervorheben (Hilfe 1: hier weicht Pixel ab). */
    markiere(pfad) {
      for (const b of this.prog.querySelectorAll('.is-stelle')) b.classList.remove('is-stelle');
      this.stellePfad = pfad || null;
      if (pfad) { const b = this.blockAn(pfad); if (b) { b.classList.add('is-stelle'); this.zeige(b); } }
    }
    /** Gewählten Block zeigen („Zeige den Befehl, der nicht stimmt“). */
    waehle(pfad) {
      for (const b of this.prog.querySelectorAll('.is-wahl')) { b.classList.remove('is-wahl'); b.setAttribute('aria-pressed', 'false'); }
      this.wahlPfad = pfad || null;
      if (pfad) { const b = this.blockAn(pfad); if (b) { b.classList.add('is-wahl'); b.setAttribute('aria-pressed', 'true'); } }
    }
    destroy() {
      if (this._ro) this._ro.disconnect();
      if (this.offenerDialog) this.offenerDialog.zu();
      if (this.zug) this.los({ pointerId: this.zug.id, type: 'pointercancel' });
      this.el.removeEventListener('click', this._klick);
      this.el.removeEventListener('keydown', this._taste);
      this.el.removeEventListener('pointerdown', this._runter);
      this.el.removeEventListener('touchmove', this._touch);
      this.el.remove();
    }
  }
  function editor(host, programm, opts) { return new Editor(host, programm, opts); }

  /** Namen der Figuren für „berühre ich …“ (id → Name); gilt für alle Editoren, bis die App andere setzt */
  function figurNamen(map) { FIGUREN = istObj(map) ? Object.assign({}, map) : {}; }
  LA.Blocks = { KATEGORIEN, MAX_SKRIPTE, figurNamen, vorlage, teile, text, ereignisText, ereignisKurz, ereignisTeile, verdeckeBed, bedText, vorlesen, symbol, modell, editor, SYM };
})(typeof window !== 'undefined' ? window : globalThis);
