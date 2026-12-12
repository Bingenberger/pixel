/* buehne.js – Bühne für das Studio (CODING_LERNAPPS.md 5.6, 5.9). Braucht programm.js, interp.js und pixel.js
   (Manifest: "components": ["programm", "interp", "pixel", "blocks", "buehne"]).

   Projekt als reine Daten (5.9):
     { v: 1, titel, stufe, szenen: [{ name, hintergrund }], figuren: [{ id, art: "bild", bild, start: { x, y, r }, programm }], zaehler: [], karte? }
     Auftrag 15: Figuren auch { id, art: "knopf", name, start, programm } (3 Felder breit, Aufschrift = Name) und
     { id, art: "textfeld", name, text, start, programm } (5 Felder breit). Beide zählen zu den 8 Figuren, werden nicht „berührt“
     und liegen ab start.x nach rechts. LA.Buehne.knopf(projekt, name), textfeld(projekt, name, text), breite(figur),
     antippen(projekt, id) → Ereignisse beim Antippen (Knopf: dazu „Wenn Knopf … gedrückt“).
     Bühne 16 × 12 Felder, gezählt ab 1 von links unten; r: oben | rechts | unten | links (nur Vierteldrehungen).
   LA.Buehne.pruefe(roh) → { projekt | null, probleme: [Texte für Lehrkräfte], grund }   für Import und Laden: prüft Format, Größe
       (≤ 200 KB) und Grenzen (8 Figuren, 4 Szenen, 200 Blöcke) und verwirft alles Unbekannte (fremde Felder, unbekannte Bilder).
   LA.Buehne.neu(titel, stufe), LA.Buehne.figur(projekt, bild) → neue Figur (oder null, wenn voll)
   LA.Buehne.welt(projekt, { onEreignis, b, h }) → Welt für LA.Interp (tue, frage) mit zustand() und verlauf
   LA.Buehne.simulate(projekt, { seed, maxSchritte, b, h, ereignisse }) → { zustand, verlauf, ende, takte, abschnitte }
       ohne Darstellung (Auftragskarten, Lernapps, Tests). ereignisse: Liste wie [{ typ: "start" }, { typ: "angetippt", figur },
       { typ: "knopf", name }], nacheinander, jedes läuft bis zum Ende (Voreinstellung: nur Start); abschnitte: je Ereignis
       { ereignis, verlauf, zustand, takte, ende }.
   LA.Buehne.ansicht(host, projekt, { tempo, ton, onFeld, onFigur, b, h }) → SVG-Bühne: set(projekt), ereignis(e), takt(), tempo(ms),
       waehleFeld(an), zeichen([{ x, y, text }]) (Buchstaben auf Feldern, z. B. Antworten „Wo ist …?“).
       onFigur(id): eine sichtbare Figur wurde angetippt (dann kein onFeld; gibt onFigur false zurück, doch onFeld). onZaehler(name, wert).
   LA.Buehne.lauf(ansicht, projekt, opts) → Interpreter mit Zeitgeber; jede Figur mit eigenem Programm, alle starten gleichzeitig
     (opts.onFrage(e): eine Figur fragt; die Antwort geht mit ip.antwort(text) zurück)
       (opts.start === false: noch nichts starten, Ereignisse mit ip.start(ereignis))
   LA.Buehne.vorschau(projekt, { b, h }) → SVG-Text des Ausgangszustands (Vorschaubild der Projektliste, kein Bildschirmfoto)
   Größe: Voreinstellung 16 × 12 (Studio); b und h (Auftrag 12) verkleinern die Bühne für die Lernapps, das Projektformat bleibt gleich.
   Namen für Kinder in core/texts.json (bu.bild.*, bu.hg.*). LA.Buehne.BILDER, HINTERGRUENDE: Bibliothek (eigene Zeichnungen, Tiere wie in der Profilwahl, Pixel, Eulen und Fuchs).
   Verlauf: schritt {figur, nach, r} · rand {figur, bei} · drehe {figur, nach} · springe {figur, nach} · sage {figur, text}
            · ton {figur, ton} · sichtbar {figur, wert} · szene {nr} · text {figur, text} (Textfeld) · frage {figur, text}
            · zaehler {name, wert}.
   Frage (Stufe 6): simulate antwortet mit opts.antworten der Reihe nach (dann leer); im Lauf wartet das Skript auf ip.antwort(text).
   Takt (D4): „gehe 3“ dauert 3 Takte; die Ansicht zeigt je Takt einen Schritt jeder Figur, im selben Takt leuchtet der Block.
   Am Rand bleibt die Figur stehen (Ereignis „rand“), der Lauf geht weiter: Auf der Bühne ist der Rand kein Fehler. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const B = 16, H = 12;
  const RICHTUNGEN = ['oben', 'rechts', 'unten', 'links'];
  const DELTA = { oben: [0, 1], rechts: [1, 0], unten: [0, -1], links: [-1, 0] };
  const GRENZEN = { figuren: 8, szenen: 4, bloecke: 200, bytes: 200 * 1024, titel: 30, zaehler: 3 };
  const t = (k, v) => (LA.t ? LA.t(k, v) : k);
  const istInt = v => Number.isInteger(v);
  const istObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const kopie = x => JSON.parse(JSON.stringify(x));
  const bytes = s => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).byteLength : unescape(encodeURIComponent(s)).length);

  /* ---------------------------------------------------------------- Bibliothek */
  const tier = id => () => (LA.profiles ? LA.profiles.animalSvg(id) : '');
  const maskottchen = id => () => ((LA.data && LA.data.assets && LA.data.assets.mascots) || {})[id] || '';
  /** dreht: Draufsicht, die Figur dreht sich mit der Richtung (sonst zeigt ein kleiner Pfeil die Richtung) */
  const BILDER = {
    pixel: { dreht: true },
    katze: { svg: tier('katze') },
    hund: { svg: tier('hund') },
    hase: { svg: tier('hase') },
    baer: { svg: tier('baer') },
    maus: { svg: tier('maus') },
    frosch: { svg: tier('frosch') },
    pinguin: { svg: tier('pinguin') },
    loewe: { svg: tier('loewe') },
    eule: { svg: maskottchen('eule-lila') },
    fuchs: { svg: maskottchen('fuchs') },
    ball: { svg: () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#e8553f" stroke="#3b4043" stroke-width="2"/><path d="M8 18q16 8 32 0M8 30q16-8 32 0" fill="none" stroke="#fff" stroke-width="3"/></svg>' },
    stern: { svg: () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M24 3l6.2 13.6 14.8 1.6-11 10 3.1 14.6L24 35.4 10.9 42.8 14 28.2 3 18.2l14.8-1.6z" fill="#f2c94c" stroke="#9a6f00" stroke-width="2" stroke-linejoin="round"/></svg>' },
    blume: { svg: () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M24 30v15" stroke="#4f7a1f" stroke-width="3"/><g fill="#f08bb4" stroke="#3b4043" stroke-width="1.5"><circle cx="24" cy="10" r="7"/><circle cx="34" cy="18" r="7"/><circle cx="30" cy="29" r="7"/><circle cx="18" cy="29" r="7"/><circle cx="14" cy="18" r="7"/></g><circle cx="24" cy="21" r="5" fill="#f2c94c"/></svg>' },
    haus: { svg: () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M6 22 24 6l18 16" fill="#c0392b" stroke="#3b4043" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="21" width="28" height="22" fill="#f4e3c1" stroke="#3b4043" stroke-width="2"/><rect x="20" y="30" width="8" height="13" fill="#8a5a2b"/></svg>' }
  };
  const HINTERGRUENDE = {
    leer: {},
    wiese: {},
    nacht: {},
    wasser: {},
    zimmer: {},
    wald: {}
  };

  /* ---------------------------------------------------------------- Projekt prüfen */
  const BREITE = { bild: 1, knopf: 3, textfeld: 5 };
  const breite = f => BREITE[f && f.art] || 1;
  const NAME_MAX = 20, TEXT_MAX = 40;
  /** freier Name: „Los“, sonst „Los 2“, „Los 3“ … (je Art eindeutig) */
  function freierName(projekt, art, name, ohne) {
    const basis = String(name || '').trim().slice(0, NAME_MAX - 3) || t('bu.' + art);
    const belegt = new Set(projekt.figuren.filter(f => f.art === art && f !== ohne).map(f => f.name));
    if (!belegt.has(basis)) return basis;
    let n = 2;
    while (belegt.has(basis + ' ' + n)) n++;
    return basis + ' ' + n;
  }
  function neuesElement(projekt, art, name, extra) {
    if (projekt.figuren.length >= GRENZEN.figuren) return null;
    let n = 1;
    while (projekt.figuren.some(f => f.id === 'f' + n)) n++;
    const w = BREITE[art], y = 1 + ((projekt.figuren.length * 2) % H);
    const f = Object.assign({ id: 'f' + n, art, name: freierName(projekt, art, name) }, extra, { start: { x: Math.max(1, Math.min(B - w + 1, 2)), y, r: 'rechts' }, programm: LA.Programm.leer() });
    projekt.figuren.push(f);
    return f;
  }
  const knopf = (projekt, name) => neuesElement(projekt, 'knopf', name);
  const textfeld = (projekt, name, text) => neuesElement(projekt, 'textfeld', name, { text: String(text == null ? '' : text).slice(0, TEXT_MAX) });
  /** Ereignisse beim Antippen einer Figur: „Wenn ich angetippt werde“, beim Knopf dazu „Wenn Knopf … gedrückt“ */
  function antippen(projekt, id) {
    const f = projekt.figuren.find(x => x.id === id);
    if (!f) return [];
    return [{ typ: 'angetippt', figur: id }].concat(f.art === 'knopf' ? [{ typ: 'knopf', name: f.name }] : []);
  }
  function neu(titel, stufe) {
    return { v: 1, titel: String(titel || t('bu.titel')).slice(0, GRENZEN.titel), stufe: istInt(stufe) ? stufe : 1,
      szenen: [{ name: t('bu.szene', { n: 1 }), hintergrund: 'wiese' }], figuren: [], zaehler: [] };
  }
  function figur(projekt, bild) {
    if (projekt.figuren.length >= GRENZEN.figuren || !BILDER[bild]) return null;
    let n = 1;
    while (projekt.figuren.some(f => f.id === 'f' + n)) n++;
    const belegt = new Set(projekt.figuren.map(f => f.start.x + ',' + f.start.y));
    let x = 2 + ((n - 1) % 4) * 4, y = 6;
    while (belegt.has(x + ',' + y) && x < B) x++;
    const f = { id: 'f' + n, art: 'bild', bild, start: { x, y, r: 'rechts' }, programm: LA.Programm.leer() };
    projekt.figuren.push(f);
    return f;
  }
  const bildName = id => (BILDER[id] ? t('bu.bild.' + id) : '?');
  /** Name zum Anzeigen: „Katze“, bei mehreren „Katze 2“; Knopf „Los“, Textfeld „Anzeige“ */
  function figurName(projekt, f) {
    if (f.art === 'knopf' || f.art === 'textfeld') return t('bu.' + f.art + '.name', { name: f.name });
    const gleiche = projekt.figuren.filter(x => x.bild === f.bild);
    const base = bildName(f.bild);
    return gleiche.length > 1 ? base + ' ' + (gleiche.indexOf(f) + 1) : base;
  }

  function pruefe(roh) {
    const probleme = [];
    const nein = (grund, text) => ({ projekt: null, probleme: [text], grund });
    let o = roh;
    if (typeof roh === 'string') {
      if (bytes(roh) > GRENZEN.bytes) return nein('gross', 'Die Datei ist größer als 200 KB.');
      try { o = JSON.parse(roh); } catch (e) { return nein('kaputt', 'Die Datei ist kein lesbares Projekt (kein JSON).'); }
    } else if (bytes(JSON.stringify(roh === undefined ? null : roh)) > GRENZEN.bytes) return nein('gross', 'Das Projekt ist größer als 200 KB.');
    if (!istObj(o) || o.v !== 1 || !Array.isArray(o.figuren)) return nein('kaputt', 'Die Datei ist kein Pixel-Projekt (Version 1).');
    const p = { v: 1, titel: typeof o.titel === 'string' && o.titel.trim() ? o.titel.trim().slice(0, GRENZEN.titel) : t('bu.titel'),
      stufe: istInt(o.stufe) && o.stufe >= 1 && o.stufe <= 6 ? o.stufe : 1, szenen: [], figuren: [], zaehler: [] };
    for (const s of Array.isArray(o.szenen) ? o.szenen : []) {
      if (p.szenen.length >= GRENZEN.szenen) { probleme.push('Mehr als 4 Szenen: der Rest wurde weggelassen.'); break; }
      if (!istObj(s)) continue;
      p.szenen.push({ name: typeof s.name === 'string' && s.name.trim() ? s.name.trim().slice(0, 20) : t('bu.szene', { n: p.szenen.length + 1 }),
        hintergrund: HINTERGRUENDE[s.hintergrund] ? s.hintergrund : 'leer' });
    }
    if (!p.szenen.length) p.szenen.push({ name: t('bu.szene', { n: 1 }), hintergrund: 'leer' });
    let bloecke = 0;
    const ids = new Set();
    for (const f of o.figuren) {
      if (p.figuren.length >= GRENZEN.figuren) { probleme.push('Mehr als 8 Figuren: der Rest wurde weggelassen.'); break; }
      const art = istObj(f) && (f.art === 'knopf' || f.art === 'textfeld') ? f.art : 'bild';
      if (!istObj(f) || (f.art !== undefined && !BREITE[f.art])) { probleme.push('Eine Figur unbekannter Art wurde weggelassen.'); continue; }
      if (art === 'bild' && !BILDER[f.bild]) { probleme.push('Eine Figur mit unbekanntem Bild wurde weggelassen.'); continue; }
      let id = typeof f.id === 'string' && /^[a-z0-9]{1,8}$/.test(f.id) && !ids.has(f.id) ? f.id : null;
      if (!id) { let n = 1; while (ids.has('f' + n)) n++; id = 'f' + n; }
      ids.add(id);
      const st = istObj(f.start) ? f.start : {};
      const geladen = LA.Programm.laden(f.programm);
      const n = LA.Programm.zaehle(geladen.programm);
      if (bloecke + n > GRENZEN.bloecke) return nein('grenze', 'Das Projekt hat mehr als 200 Blöcke.');
      bloecke += n;
      if (geladen.unbekannt.length) probleme.push('Unbekannte Blöcke werden grau gezeigt und übersprungen.');
      const xMax = B - BREITE[art] + 1;
      const start = { x: istInt(st.x) && st.x >= 1 ? Math.min(st.x, xMax) : 1, y: istInt(st.y) && st.y >= 1 && st.y <= H ? st.y : 1, r: RICHTUNGEN.includes(st.r) ? st.r : 'rechts' };
      if (art === 'bild') { if (istInt(st.x) && st.x > B) start.x = 1; p.figuren.push({ id, art, bild: f.bild, start, programm: geladen.programm }); continue; }
      const neuF = { id, art, name: freierName(p, art, typeof f.name === 'string' ? f.name : '') };
      if (art === 'textfeld') neuF.text = typeof f.text === 'string' ? f.text.slice(0, TEXT_MAX) : '';
      p.figuren.push(Object.assign(neuF, { start, programm: geladen.programm }));
    }
    for (const z of Array.isArray(o.zaehler) ? o.zaehler : []) if (typeof z === 'string' && z.trim() && p.zaehler.length < GRENZEN.zaehler) p.zaehler.push(z.trim().slice(0, 20));
    if (istObj(o.karte) && typeof o.karte.id === 'string') p.karte = { id: o.karte.id.slice(0, 40), erledigt: Array.isArray(o.karte.erledigt) ? o.karte.erledigt.filter(istInt).slice(0, 10) : [] };
    return { projekt: p, probleme: [...new Set(probleme)], grund: null };
  }
  const bloeckeIn = p => p.figuren.reduce((n, f) => n + LA.Programm.zaehle(f.programm), 0);

  /* ---------------------------------------------------------------- Welt für den Interpreter */
  /** Größe der Bühne aus den Optionen (Lernapps), sonst 16 × 12 */
  const masse = o => ({ b: o && istInt(o.b) && o.b >= 1 && o.b <= B ? o.b : B, h: o && istInt(o.h) && o.h >= 1 && o.h <= H ? o.h : H });
  function startZustand(p, m) {
    const figuren = {}, mb = (m || masse()).b, mh = (m || masse()).h;
    for (const f of p.figuren) {
      figuren[f.id] = { x: Math.max(1, Math.min(mb - breite(f) + 1, f.start.x)), y: Math.min(mh, f.start.y), r: f.start.r, sichtbar: true, sagt: '' };
      if (f.art === 'textfeld') figuren[f.id].text = f.text || '';
    }
    return { szene: 0, figuren, zaehler: {} };
  }
  function welt(projekt, opts) {
    const p = projekt, m = masse(opts), z = startZustand(p, m), B = m.b, H = m.h;
    const on = opts && typeof opts.onEreignis === 'function' ? opts.onEreignis : null;
    const verlauf = [];
    const emit = e => { verlauf.push(e); if (on) on(kopie(e)); };
    const drauf = (x, y) => x >= 1 && y >= 1 && x <= B && y <= H;
    const gehen = (id, r, n) => {
      const f = z.figuren[id], [dx, dy] = DELTA[r];
      for (let i = 0; i < n; i++) {
        if (!drauf(f.x + dx, f.y + dy)) { emit({ t: 'rand', figur: id, bei: [f.x, f.y] }); break; }
        f.x += dx; f.y += dy;
        emit({ t: 'schritt', figur: id, nach: [f.x, f.y], r });
      }
      return { takte: Math.max(1, n) };
    };
    const drehen = (id, nach) => { const f = z.figuren[id]; if (f.r !== nach) { f.r = nach; emit({ t: 'drehe', figur: id, nach }); } };
    const art = {};
    for (const f of p.figuren) art[f.id] = f.art || 'bild';
    const antworten = opts && Array.isArray(opts.antworten) ? opts.antworten.slice() : null;   // simulate: vorbereitete Antworten
    return {
      verlauf,
      zaehler(name, wert) { z.zaehler[name] = wert; emit({ t: 'zaehler', name, wert }); },
      zustand: () => kopie(z),
      tue(name, a, ctx) {
        const id = ctx && ctx.figur, f = z.figuren[id];
        if (!f) return;
        switch (name) {
          case 'gehe': return gehen(id, f.r, Math.max(0, a.n));
          case 'gehenach': drehen(id, a.r); return gehen(id, a.r, Math.max(0, a.n));
          case 'drehe': drehen(id, RICHTUNGEN[(RICHTUNGEN.indexOf(f.r) + (a.r === 'rechts' ? 1 : 3)) % 4]); return;
          case 'gehezu': f.x = Math.min(B, Math.max(1, a.x)); f.y = Math.min(H, Math.max(1, a.y)); emit({ t: 'springe', figur: id, nach: [f.x, f.y] }); return;
          case 'sage': f.sagt = String(a.text == null ? '' : a.text); emit({ t: 'sage', figur: id, text: f.sagt }); return;
          case 'ton': emit({ t: 'ton', figur: id, ton: a.ton }); return;
          case 'zeige': case 'verstecke': f.sichtbar = name === 'zeige'; emit({ t: 'sichtbar', figur: id, wert: f.sichtbar }); return;
          case 'szene': { const i = p.szenen.findIndex(s => s.name === a.name); if (i >= 0 && i !== z.szene) { z.szene = i; emit({ t: 'szene', nr: i }); } return; }
          case 'setzetext': {
            const tf = p.figuren.find(x => x.art === 'textfeld' && x.name === a.feld);
            if (tf) { z.figuren[tf.id].text = String(a.text); emit({ t: 'text', figur: tf.id, text: z.figuren[tf.id].text }); }
            return;
          }
          case 'frage':
            emit({ t: 'frage', figur: id, text: String(a.text) });
            if (antworten) return { antwort: antworten.length ? String(antworten.shift()) : '' };
            return { frage: true };
          default: return;
        }
      },
      frage(t, a, ctx) {
        const f = z.figuren[ctx && ctx.figur];
        if (!f) return false;
        if (t === 'beruehrt') {
          if (a.was === 'rand') return f.x === 1 || f.y === 1 || f.x === B || f.y === H;
          // eine bestimmte Figur (id) oder irgendeine („figur“); Knöpfe und Textfelder berührt man nicht
          return Object.entries(z.figuren).some(([id, o]) => id !== ctx.figur && art[id] === 'bild' && (a.was === id || !art[a.was]) && o.sichtbar && o.x === f.x && o.y === f.y);
        }
        if (t === 'frei') { const [dx, dy] = DELTA[RICHTUNGEN[(RICHTUNGEN.indexOf(f.r) + { vorn: 0, rechts: 1, links: 3 }[a.wo]) % 4]]; return drauf(f.x + dx, f.y + dy); }
        return false;
      }
    };
  }
  const akteure = p => p.figuren.map(f => ({ figur: f.id, programm: f.programm }));

  function simulate(projekt, opts) {
    const o = Object.assign({}, opts), w = welt(projekt, { b: o.b, h: o.h, antworten: Array.isArray(o.antworten) ? o.antworten : [] });
    let ende = null, takte = 0, t0 = 0;
    const ip = LA.Interp.create(akteure(projekt), w, Object.assign({}, o, { automatisch: false, onSchritt: () => { takte++; }, onEnde: e => { ende = e; }, onFehler: null }));
    const abschnitte = [];
    for (const ev of Array.isArray(o.ereignisse) ? o.ereignisse : [{ typ: 'start' }]) {
      const v0 = w.verlauf.length;
      ende = null; t0 = takte;
      ip.start(ev);
      ip.bisZumEnde();
      abschnitte.push({ ereignis: kopie(ev), verlauf: w.verlauf.slice(v0), zustand: w.zustand(), takte: takte - t0, ende: ende || { grund: 'fertig' } });
    }
    return { zustand: w.zustand(), verlauf: w.verlauf.slice(), ende, takte, abschnitte };
  }

  /* ---------------------------------------------------------------- Darstellung */
  const U = 100;
  const NS = 'http://www.w3.org/2000/svg';
  const WINKEL = { oben: 0, rechts: 90, unten: 180, links: 270 };
  const TON_HZ = { c: 261.63, d: 293.66, e: 329.63, f: 349.23, g: 392, a: 440, h: 493.88, c2: 523.25 };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const W = B * U, HH = H * U;

  function hintergrundSvg(id, opts) {
    const m = masse(opts), mw = m.b * U, mh = m.h * U;
    const raster = () => { let s = ''; for (let x = 1; x < m.b; x++) s += `<line x1="${x * U}" y1="0" x2="${x * U}" y2="${mh}"/>`; for (let y = 1; y < m.h; y++) s += `<line x1="0" y1="${y * U}" x2="${mw}" y2="${y * U}"/>`; return s; };
    const sterne = () => [[150, 120], [420, 260], [700, 90], [980, 210], [1250, 140], [1480, 300], [300, 420], [1120, 420]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff8c4"/>`).join('');
    const baum = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-14" y="0" width="28" height="90" fill="#7a5233"/><circle cx="0" cy="-20" r="70" fill="#3f8f4a"/><circle cx="-40" cy="10" r="45" fill="#4c9f57"/><circle cx="40" cy="10" r="45" fill="#4c9f57"/></g>`;
    const bilder = {
      leer: `<rect width="${W}" height="${HH}" fill="#f7f9fb"/>`,
      wiese: `<rect width="${W}" height="${HH}" fill="#cfe8fb"/><rect y="${HH * 0.55}" width="${W}" height="${HH * 0.45}" fill="#a9d68a"/><circle cx="1420" cy="170" r="90" fill="#f6d55c"/>`,
      nacht: `<rect width="${W}" height="${HH}" fill="#24345c"/>${sterne()}<circle cx="1380" cy="180" r="80" fill="#f4f1d0"/><circle cx="1410" cy="160" r="70" fill="#24345c"/><rect y="${HH * 0.8}" width="${W}" height="${HH * 0.2}" fill="#2f4a3c"/>`,
      wasser: `<rect width="${W}" height="${HH}" fill="#cfe8fb"/><rect y="${HH * 0.4}" width="${W}" height="${HH * 0.6}" fill="#5aa7d8"/><path d="M0 ${HH * 0.4} q100 -40 200 0 t200 0 t200 0 t200 0 t200 0 t200 0 t200 0 t200 0" fill="none" stroke="#e8f4fc" stroke-width="12"/>`,
      zimmer: `<rect width="${W}" height="${HH}" fill="#f4e3c1"/><rect y="${HH * 0.7}" width="${W}" height="${HH * 0.3}" fill="#c9965f"/><rect x="200" y="180" width="320" height="260" fill="#cfe8fb" stroke="#8a5a2b" stroke-width="16"/><line x1="360" y1="180" x2="360" y2="440" stroke="#8a5a2b" stroke-width="10"/>`,
      wald: `<rect width="${W}" height="${HH}" fill="#d8efd0"/><rect y="${HH * 0.7}" width="${W}" height="${HH * 0.3}" fill="#8cc47a"/>${baum(150, 760, 1.4)}${baum(520, 700, 1)}${baum(1050, 740, 1.2)}${baum(1450, 690, 1.5)}`
    };
    const bild = bilder[id] || bilder.leer;
    return (m.b === B && m.h === H ? bild : `<g transform="scale(${m.b / B} ${m.h / H})">${bild}</g>`) + `<g class="bu-raster" stroke="#1a1a1a" stroke-opacity=".10" stroke-width="2">${raster()}</g>`;
  }
  function figurInnen(f, zustand) {
    const b = BILDER[f.bild] || BILDER.ball;
    if (b.dreht) return `<g transform="scale(0.82)">${LA.Pixel.inner(zustand || 'ruhig')}</g>`;
    const svg = String(b.svg()).replace(/<\?xml[^>]*>/, '');
    const vb = /viewBox="([^"]+)"/.exec(svg), inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    const [x0, y0, w, h] = (vb ? vb[1] : '0 0 48 48').split(/[\s,]+/).map(Number), s = 84 / Math.max(w, h);
    return `<g transform="scale(${s.toFixed(4)}) translate(${-x0 - w / 2} ${-y0 - h / 2})">${inner}</g>`;
  }
  /** Knopf und Textfeld (Mitte 0,0, so breit wie ihre Felder): Knopf rund mit Aufschrift, Textfeld weiß mit Rahmen */
  function elementSvg(f, text) {
    const w = breite(f) * U - 14, hh = U - 18, inhalt = esc(String(text == null ? '' : text));
    const fs = Math.max(26, Math.min(46, Math.floor((w - 24) / Math.max(1, String(text || '').length) / 0.56)));
    if (f.art === 'knopf') return `<rect x="${-w / 2}" y="${-hh / 2 + 4}" width="${w}" height="${hh}" rx="${hh / 2}" fill="#1b4f8a"/><rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="${hh / 2}" fill="#2f7fd1" stroke="#1b4f8a" stroke-width="4"/>`
      + `<text x="0" y="${fs * 0.35}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff">${inhalt}</text>`;
    return `<rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="10" fill="#fff" stroke="#3b4043" stroke-width="4"/>`
      + `<text class="bu-tf-text" x="0" y="${fs * 0.35}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#2f3437">${inhalt}</text>`;
  }
  const mitte = f => (breite(f) - 1) / 2;                                 // Knopf/Textfeld: Mitte liegt rechts vom Startfeld
  const RICHTPFEIL = '<g class="bu-richtung"><circle r="15" fill="#fff" stroke="#3b4043" stroke-width="3"/><path d="M0 -9 8 4H-8z" fill="#3b4043"/></g>';

  /** Vorschaubild als SVG-Text (Ausgangszustand, erste Szene) */
  function vorschau(projekt, opts) {
    const p = projekt, sz = p.szenen[0] || { hintergrund: 'leer' }, m = masse(opts), W = m.b * U, HH = m.h * U, z = startZustand(p, m).figuren;
    const fig = p.figuren.map(f => {
      const b = BILDER[f.bild] || {}, x = (z[f.id].x - 0.5 + mitte(f)) * U, y = (m.h - z[f.id].y + 0.5) * U;
      if (f.art === 'knopf' || f.art === 'textfeld') return `<g transform="translate(${x} ${y})">${elementSvg(f, f.art === 'knopf' ? f.name : f.text)}</g>`;
      return `<g transform="translate(${x} ${y})"><g transform="rotate(${b.dreht ? WINKEL[f.start.r] : 0})">${figurInnen(f)}</g></g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${HH}" role="img" aria-label="${esc(p.titel)}">${hintergrundSvg(sz.hintergrund, m)}${fig}</svg>`;
  }

  function el(tag, attrs, html) {
    const e = g.document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v);
    if (html != null) e.innerHTML = html;
    return e;
  }
  const reduziert = () => (LA.reducedMotion ? LA.reducedMotion() : false);

  class Ansicht {
    constructor(host, projekt, opts) {
      this.o = Object.assign({ tempo: 400, ton: true }, opts);
      const m = masse(this.o);
      this.B = m.b; this.H = m.h; this.W = m.b * U; this.HH = m.h * U;
      this.wrap = g.document.createElement('div');
      this.wrap.className = 'bu-wrap';
      this.wrap.style.setProperty('--bu-seite', `${m.b} / ${m.h}`);
      this.svg = el('svg', { class: 'bu', viewBox: `0 0 ${this.W} ${this.HH}`, role: 'img', preserveAspectRatio: 'xMidYMid meet' });
      this.wrap.append(this.svg);
      host.append(this.wrap);
      this.svg.addEventListener('click', e => this.klick(e));
      this.set(projekt);
    }
    tempo(ms) { if (ms != null) this.o.tempo = ms; return this.o.tempo; }
    cx(x) { return (x - 0.5) * U; }
    cy(y) { return (this.H - y + 0.5) * U; }
    /** Ausgangszustand zeigen (bricht laufende Animationen ab) */
    set(projekt) {
      this.p = projekt;
      this.z = startZustand(projekt, { b: this.B, h: this.H });
      this.q = {};
      this.svg.replaceChildren();
      this.lHg = el('g', { class: 'bu-hg' });
      this.lFig = el('g', { class: 'bu-figuren' });
      this.lBlasen = el('g', { class: 'bu-blasen' });
      this.lMarke = el('g', { class: 'bu-marke' });
      this.lZeichen = el('g', { class: 'bu-zeichen' });
      this.svg.append(this.lHg, this.lFig, this.lZeichen, this.lBlasen, this.lMarke);
      this.zeigeSzene(0);
      this.figEl = {};
      for (const f of projekt.figuren) {
        const gF = el('g', { class: 'bu-figur' + (f.art !== 'bild' ? ' bu-' + f.art : ''), 'data-id': f.id });
        const element = f.art === 'knopf' || f.art === 'textfeld';
        const dreh = el('g', { class: 'bu-dreh' }, element ? elementSvg(f, f.art === 'knopf' ? f.name : this.z.figuren[f.id].text) : figurInnen(f, 'ruhig'));
        gF.append(dreh);
        if (!element && !(BILDER[f.bild] || {}).dreht) gF.append(el('g', { class: 'bu-pfeil', transform: 'translate(34 34)' }, RICHTPFEIL));
        const blase = el('g', { class: 'bu-blase', visibility: 'hidden' });
        blase.append(el('rect', { rx: 16 }), el('text', { 'text-anchor': 'middle' }));
        this.lBlasen.append(blase);
        this.lFig.append(gF);
        this.figEl[f.id] = { g: gF, dreh, blase, f };
        this.q[f.id] = [];
        this.zeichne(f.id, true);
      }
      this.beschreibe();
    }
    zeigeSzene(i) {
      const s = this.p.szenen[i] || this.p.szenen[0] || { hintergrund: 'leer' };
      this.z.szene = i;
      this.lHg.innerHTML = hintergrundSvg(s.hintergrund, { b: this.B, h: this.H });
    }
    zeichne(id, sofort) {
      const e = this.figEl[id], s = this.z.figuren[id];
      if (!e) return;
      const dauer = sofort || reduziert() ? 0 : Math.min(this.o.tempo * 0.9, 600);
      for (const n of [e.g, e.dreh]) n.style.transition = dauer ? `transform ${dauer}ms ease-in-out, opacity 200ms` : 'none';
      const mx = this.cx(s.x) + mitte(e.f) * U;
      e.g.style.transform = `translate(${mx}px, ${this.cy(s.y)}px)`;
      e.g.setAttribute('transform', `translate(${mx} ${this.cy(s.y)})`);
      const dreht = e.f.art === 'bild' && (BILDER[e.f.bild] || {}).dreht;
      e.dreh.style.transform = dreht ? `rotate(${this.winkel(id, s.r)}deg)` : '';
      const pf = e.g.querySelector('.bu-pfeil .bu-richtung');
      if (pf) pf.setAttribute('transform', `rotate(${WINKEL[s.r]})`);
      e.g.style.opacity = s.sichtbar ? '' : '0';
      this.blase(id);
    }
    /** kürzester Drehweg (keine volle Umdrehung bei links ↔ oben) */
    winkel(id, r) {
      const e = this.figEl[id], alt = e.w == null ? WINKEL[r] : e.w;
      let d = WINKEL[r] - (((alt % 360) + 360) % 360);
      if (d > 180) d -= 360; if (d < -180) d += 360;
      e.w = alt + d;
      return e.w;
    }
    blase(id) {
      const e = this.figEl[id], s = this.z.figuren[id], text = s.sagt;
      if (!text || !s.sichtbar) { e.blase.setAttribute('visibility', 'hidden'); return; }
      const t = e.blase.querySelector('text'), r = e.blase.querySelector('rect'), fs = 44;
      t.textContent = text;
      t.setAttribute('font-size', fs);
      const W = this.W, w = Math.min(W - 20, Math.max(120, text.length * fs * 0.55 + 40)), hh = fs + 30;
      let x = this.cx(s.x) + mitte(e.f) * U, y = this.cy(s.y) - 60 - hh / 2;
      x = Math.min(W - w / 2 - 10, Math.max(w / 2 + 10, x)); if (y - hh / 2 < 8) y = this.cy(s.y) + 60 + hh / 2;
      r.setAttribute('x', x - w / 2); r.setAttribute('y', y - hh / 2); r.setAttribute('width', w); r.setAttribute('height', hh);
      t.setAttribute('x', x); t.setAttribute('y', y + fs * 0.35);
      e.blase.setAttribute('visibility', 'visible');
    }
    /** Ereignis der Welt: Bewegungen warten auf ihren Takt, alles andere zeigt sich sofort */
    ereignis(e) {
      if (e.t === 'schritt' || e.t === 'springe') { (this.q[e.figur] = this.q[e.figur] || []).push(e); return; }
      const s = e.figur != null ? this.z.figuren[e.figur] : null;
      if (e.t === 'drehe' && s) { this.q[e.figur].push(e); return; }
      if (e.t === 'sage' && s) { s.sagt = e.text; this.blase(e.figur); }
      if (e.t === 'frage' && s) { s.sagt = e.text; this.blase(e.figur); }               // die Frage steht in der Sprechblase
      if (e.t === 'text' && s && this.figEl[e.figur]) { s.text = e.text; this.figEl[e.figur].dreh.innerHTML = elementSvg(this.figEl[e.figur].f, e.text); }
      if (e.t === 'zaehler') { this.z.zaehler = this.z.zaehler || {}; this.z.zaehler[e.name] = e.wert; if (this.o.onZaehler) this.o.onZaehler(e.name, e.wert); }
      if (e.t === 'sichtbar' && s) { s.sichtbar = e.wert; this.zeichne(e.figur); }
      if (e.t === 'ton') this.spiele(e.ton);
      if (e.t === 'szene') this.zeigeSzene(e.nr);
      if (e.t === 'rand' && this.figEl[e.figur]) { const gF = this.figEl[e.figur].g; gF.classList.remove('bu-stoss'); void gF.getBoundingClientRect(); gF.classList.add('bu-stoss'); }
    }
    /** ein Takt: je Figur die nächste Bewegung */
    takt() {
      for (const id of Object.keys(this.q)) {
        const e = this.q[id].shift();
        if (!e) continue;
        const s = this.z.figuren[id];
        if (e.t === 'drehe') { s.r = e.nach; const n = this.q[id][0]; if (n && n.t === 'schritt') { this.q[id].shift(); s.x = n.nach[0]; s.y = n.nach[1]; } }
        else { s.x = e.nach[0]; s.y = e.nach[1]; if (e.r) s.r = e.r; }
        this.zeichne(id, e.t === 'springe');
      }
    }
    /** Lauf zu Ende: übrige Bewegungen sofort zeigen */
    fertig() { for (const id of Object.keys(this.q)) while (this.q[id].length) this.takt(); }
    spiele(ton) {
      if (!this.o.ton || !TON_HZ[ton]) return;
      try {
        const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
        this.ac = this.ac || new AC();
        const o = this.ac.createOscillator(), v = this.ac.createGain();
        o.frequency.value = TON_HZ[ton]; v.gain.value = 0.15;
        o.connect(v); v.connect(this.ac.destination); o.start(); o.stop(this.ac.currentTime + 0.35);
      } catch (e) { /* kein Ton */ }
    }
    beschreibe() {
      const namen = this.p.figuren.map(f => t('bu.aria.figur', { name: figurName(this.p, f), x: f.start.x, y: f.start.y }));
      this.svg.setAttribute('aria-label', t('bu.aria') + ' ' + (namen.length ? namen.join(' ') : t('bu.aria.leer')));
    }
    /** Feld antippen (Ziel für „gehe zu“, Startplatz einer Figur): an = true zeigt das Raster deutlicher */
    waehleFeld(an) { this.wrap.classList.toggle('is-wahl', !!an); }
    feldBei(e) {
      const pt = this.svg.createSVGPoint ? this.svg.createSVGPoint() : null;
      if (!pt || !this.svg.getScreenCTM()) return null;
      pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(this.svg.getScreenCTM().inverse());
      const x = Math.floor(q.x / U) + 1, y = this.H - Math.floor(q.y / U);
      return x >= 1 && x <= this.B && y >= 1 && y <= this.H ? { x, y } : null;
    }
    /** sichtbare Figur auf dem Feld (die zuletzt gezeichnete liegt oben) */
    figurBei(ort) {
      const ids = this.p.figuren.filter(f => { const s = this.z.figuren[f.id]; return s && s.sichtbar && s.y === ort.y && ort.x >= s.x && ort.x < s.x + breite(f); }).map(f => f.id);
      return ids.length ? ids[ids.length - 1] : null;
    }
    /** Figur nahe beim Tippen: auf ihrem Feld oder höchstens 26 px (Bildschirm) neben der Mitte, damit die Tippfläche
        auch auf einer kleinen Bühne mindestens 48 px misst (D14) */
    figurNahe(e) {
      const pt = this.svg.createSVGPoint ? this.svg.createSVGPoint() : null, m = this.svg.getScreenCTM();
      if (!pt || !m) return null;
      pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(m.inverse()), r = Math.max(U * 0.5, 26 / (m.a || 1));
      let best = null, bd = Infinity;
      for (const f of this.p.figuren) {
        const s = this.z.figuren[f.id];
        if (!s || !s.sichtbar) continue;
        const halb = mitte(f) * U, dx = Math.max(0, Math.abs(q.x - (this.cx(s.x) + halb)) - halb);   // breite Elemente: ganze Fläche
        const d = Math.max(dx, Math.abs(q.y - this.cy(s.y)));
        if (d <= r && d <= bd) { best = f.id; bd = d; }
      }
      return best;
    }
    klick(e) {
      if (this.o.onFigur) { const id = this.figurNahe(e); if (id != null && this.o.onFigur(id) !== false) return; }   // false: wie ein Feld behandeln
      const ort = this.feldBei(e);
      if (!ort) return;
      if (!this.o.onFeld) return;
      this.marke(ort);
      this.o.onFeld(ort);
    }
    marke(ort) {
      this.lMarke.replaceChildren();
      if (!ort) return;
      this.lMarke.append(el('rect', { class: 'bu-markiert', x: (ort.x - 1) * U + 4, y: (this.H - ort.y) * U + 4, width: U - 8, height: U - 8, rx: 12 }));
    }
    /** Buchstaben auf Feldern, z. B. die Antworten bei „Wo ist …?“: gestrichelter Rahmen, Buchstabe in der Ecke (über den Figuren,
        damit er auch auf einem besetzten Feld zu sehen ist); [] oder null räumt sie weg */
    zeichen(liste) {
      this.lZeichen.replaceChildren();
      for (const z of liste || []) {
        const gz = el('g', { class: 'bu-zeichen-feld', 'data-text': z.text, transform: `translate(${this.cx(z.x)} ${this.cy(z.y)})` });
        gz.append(el('rect', { x: -U / 2 + 5, y: -U / 2 + 5, width: U - 10, height: U - 10, rx: 14 }), el('circle', { cx: -U / 2 + 22, cy: -U / 2 + 22, r: 20 }),
          el('text', { 'text-anchor': 'middle', x: -U / 2 + 22, y: -U / 2 + 33, 'font-size': 32 }));
        gz.lastChild.textContent = z.text;
        this.lZeichen.append(gz);
      }
    }
  }
  function ansicht(host, projekt, opts) { return new Ansicht(host, projekt, opts); }

  function lauf(a, projekt, opts) {
    a.set(projekt);
    const o = Object.assign({}, opts);
    const w = welt(projekt, { onEreignis: e => { a.ereignis(e); if (e.t === 'frage' && o.onFrage) o.onFrage(e); }, b: a.B, h: a.H });   // onFrage: Eingabe zeigen, dann ip.antwort
    const schritt = o.onSchritt;
    const ip = LA.Interp.create(akteure(projekt), w, Object.assign({ taktMs: () => a.tempo() }, o, {
      onSchritt: s => { a.takt(); if (schritt) schritt(s); },
      onEnde: e => { a.fertig(); if (o.onEnde) o.onEnde(e); }
    }));
    ip.welt = w;
    if (o.start !== false) ip.start({ typ: 'start' });
    return ip;
  }

  LA.Buehne = { B, H, GRENZEN, RICHTUNGEN, BILDER, HINTERGRUENDE, BREITE, neu, figur, knopf, textfeld, breite, antippen, figurName, bildName, figurInnen, elementSvg,
    pruefe, bloeckeIn, welt, simulate, ansicht, lauf, vorschau, hintergrundSvg };
})(typeof window !== 'undefined' ? window : globalThis);
