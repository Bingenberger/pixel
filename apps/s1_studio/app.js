/* s1_studio – Studio, Version 1 (CODING_LERNAPPS.md 5.9, Auftrag 11).
   Ein freier Modus „studio“: Projektliste, Editor mit Bühne, Auftragskarten der Stufen 1 und 2, Export und Import,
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
  const STUFEN = [1, 2];                                            // Version 1: Blockstufen 1 und 2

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
      auftraege: [p => hat(p, 'immer'), (p, s) => s.verlauf.some(e => e.t === 'schritt') && !s.verlauf.some(e => e.t === 'rand'), null] }
  ];
  const karte = id => KARTEN.find(k => k.id === id) || null;

  /** Neues Projekt aus einer Karte (Kopie, die Karte bleibt unverändert). */
  function karteProjekt(id) {
    const k = karte(id);
    if (!k) return null;
    const p = Bu().neu(t('karte.' + id + '.titel'), k.stufe);
    p.szenen[0].hintergrund = k.hg;
    k.figuren.forEach((f, i) => p.figuren.push(Object.assign({ id: 'f' + (i + 1), art: 'bild' }, kopie(f))));
    p.karte = { id, erledigt: [] };
    return p;
  }

  /** Aufträge einer Karte am Projekt prüfen: je Auftrag true/false, null = selbst abhaken. Ein einmal geschaffter Auftrag bleibt abgehakt. */
  function pruefeKarte(projekt) {
    const k = projekt && projekt.karte && karte(projekt.karte.id);
    if (!k || !k.auftraege) return [];
    let s = null;
    const lauf = () => s || (s = sim(projekt));
    return k.auftraege.map((fn, i) => {
      if (projekt.karte.erledigt.includes(i)) return true;
      if (!fn) return null;
      try { return !!fn(projekt, lauf()); } catch (e) { return false; }
    });
  }

  /** Freigeschaltete Stufen: Stufe 1 immer, jede weitere, wenn alle Karten der vorigen erledigt sind (automatische Freischaltung, 5.9). */
  function freiStufen(index) {
    const out = [STUFEN[0]];
    for (let i = 1; i < STUFEN.length; i++) {
      const vorige = KARTEN.filter(k => k.stufe === STUFEN[i - 1]);
      if (vorige.every(k => index.karten[k.id])) out.push(STUFEN[i]); else break;
    }
    return out;
  }

  /** Inhaltsverzeichnis des Projektspeichers, robust gegen fehlende oder fremde Daten. */
  function leseIndex(daten) {
    const d = daten && typeof daten === 'object' ? daten : {};
    const liste = Array.isArray(d.liste) ? d.liste.filter(x => typeof x === 'string').slice(0, MAX_PROJEKTE) : [];
    const karten = {};
    if (d.karten && typeof d.karten === 'object') for (const k of KARTEN) if (d.karten[k.id]) karten[k.id] = 1;
    return { liste, karten, n: Number.isInteger(d.n) && d.n > 0 ? d.n : liste.length + 1 };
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

  /** Der Arbeitsplatz eines Kindes: wechselt zwischen Projektliste, Karten und Editor. */
  function studio(box, ctx) {
    const st = ctx.store;
    const S = { index: leseIndex(st.get('studio')), aufraeumen: null };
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
      const frei = freiStufen(S.index);
      if (frei.length === 1) return neuAnlegen(frei[0]);
      const body = h('div', { class: 'st-wahl' }, frei.map(s => h('button', { type: 'button', class: 'btn st-stufe-w', 'data-stufe': s, text: t('st.stufe.' + s), onclick: () => { dlg.close(); neuAnlegen(s); } })));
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
        { label: t('st.loeschen.ja'), primary: true, onclick: () => { st.set('p:' + id, undefined); S.index.liste = S.index.liste.filter(x => x !== id); sichereIndex(); liste(); } }] });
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
    function kartenListe() {
      wechsle(() => {
        const frei = freiStufen(S.index);
        const sec = h('section', { class: 'st-kartenliste' },
          h('div', { class: 'st-listenkopf' }, knopf('st-zurueck', 'back', t('st.zurListe'), () => liste()),
            h('div', { class: 'prompt-row' }, h('h2', { class: 'st-h', text: t('st.karten') }), sprich(t('st.karten.sprich')))));
        for (const s of STUFEN) {
          const offen = frei.includes(s);
          const grid = h('div', { class: 'st-karten', role: 'list' });
          for (const k of KARTEN.filter(x => x.stufe === s)) {
            const fertig = !!S.index.karten[k.id];
            grid.append(h('button', { type: 'button', class: 'st-karte art-' + k.art + (fertig ? ' is-erledigt' : ''), role: 'listitem', 'data-karte': k.id, disabled: !offen,
              'aria-label': t('art.' + k.art) + ': ' + t('karte.' + k.id + '.titel') + (fertig ? ', ' + t('st.erledigt') : ''), onclick: () => karteOeffnen(k.id) },
              h('span', { class: 'st-art', text: t('art.' + k.art) }),
              h('span', { class: 'st-ktitel', text: t('karte.' + k.id + '.titel') }),
              fertig ? h('span', { class: 'st-haken', 'aria-hidden': 'true', text: '✓' }) : null));
          }
          sec.append(h('h3', { class: 'st-stufe-h', text: t('st.stufe.' + s) }), ...(offen ? [] : [h('p', { class: 'st-gesperrt', text: t('st.gesperrt', { s: s - 1 }) })]), grid);
        }
        root.append(sec);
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
      const vorher = freiStufen(S.index).length;
      S.index.karten[kid] = 1;
      sichereIndex();
      ctx.done({ anteil: anteil(S.index) });
      LA.feedback.tone();
      const neuFrei = freiStufen(S.index).length > vorher;
      LA.shell.toast(t(neuFrei ? 'st.freigeschaltet' : 'st.karte.geschafft', { s: freiStufen(S.index).slice(-1)[0] }));
    }

    /* ---------- Editor ---------- */
    function editor(id) {
      const p = projekt(id);
      if (!p) return liste();
      wechsle(() => bearbeite(id, p));
    }
    function bearbeite(id, p) {
      const E = { sel: p.figuren[0] ? p.figuren[0].id : null, ip: null, schrittIp: null, ortFertig: null, gefragt: false, antwort: null };
      const frei = freiStufen(S.index);
      const sichern = () => speichere(id, p);
      const selFig = () => p.figuren.find(f => f.id === E.sel) || null;

      // Kopf: zurück, Titel, Stufe, Export
      const titelK = h('button', { type: 'button', class: 'btn st-titel-k', 'aria-label': t('st.umbenennen'), text: p.titel, onclick: () => umbenennen() });
      const stufeK = h('div', { class: 'st-stufen', role: 'group', 'aria-label': t('st.stufe') });
      const zeigeStufen = () => stufeK.replaceChildren(...STUFEN.filter(s => frei.includes(s) || s === p.stufe).filter((s, i, l) => l.length > 1).map(s => h('button', { type: 'button', class: 'btn st-stufe-k', 'data-stufe': s, 'aria-pressed': s === p.stufe ? 'true' : 'false', text: t('st.stufe.kurz', { s }), onclick: () => { if (s !== p.stufe) { p.stufe = s; sichern(); baueEditor(); zeigeStufen(); } } })));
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
      const ansicht = Bu().ansicht(buehneHost, p, { tempo: TEMPI[tempoStufe], onFeld: ort => feld(ort) });
      const start = knopf('btn-primary st-start', 'play', t('k.start'), () => lauf(false));
      const stopp = knopf('st-stopp', 'stop', t('k.stopp'), () => halt());
      const schritt = knopf('st-schritt', 'step', t('k.schritt'), () => { if (E.schrittIp && E.ip === E.schrittIp) E.ip.schritt(); else lauf(true); });
      const tempo = h('button', { type: 'button', class: 'btn st-tempo', onclick: () => { tempoStufe = (tempoStufe + 1) % 3; ansicht.tempo(TEMPI[tempoStufe]); zeigeTempo(); } });
      const zeigeTempo = () => { tempo.textContent = t('k.tempo') + ': ' + t('k.tempo.' + tempoStufe); };
      zeigeTempo();
      const anfang = knopf('st-anfang', 'rewind', t('k.anfang'), () => { halt(); ansicht.set(p); });
      const figuren = h('div', { class: 'st-figleiste st-figuren', role: 'group', 'aria-label': t('st.figuren') });
      const hg = h('button', { type: 'button', class: 'btn st-hg', onclick: () => hintergrund() });

      const haupt = h('div', { class: 'st-haupt' },
        h('section', { class: 'st-prog' }, kartenBox, h('div', { class: 'st-kopfzeile' }, progH, info), progHost),
        h('section', { class: 'st-ausgabe' }, h('h2', { class: 'st-bh', text: t('st.ausgabe') }), buehneHost,
          h('div', { class: 'st-eingabe', role: 'group', 'aria-label': t('st.eingabe') }, h('h3', { class: 'st-eh', text: t('st.eingabe') + ':' }), start, stopp, schritt, tempo, anfang),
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
        ed = LA.Blocks.editor(progHost, f.programm, { layout: 'stapel', stufe: p.stufe, kategorien: true, maxBloecke: frei < 40 ? frei : 0,
          onChange: prog => { f.programm = prog; sichern(); pruefe(); zustand(); },
          ortWahl: (alt, fertig) => { halt(); E.ortFertig = fertig; ansicht.waehleFeld(true); ansicht.marke(alt); info.replaceChildren(h('span', { text: t('st.ort') }), h('button', { type: 'button', class: 'btn st-ort-ab', text: t('st.abbrechen'), onclick: () => ortEnde(null) })); } });
      }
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
        f.start.x = ort.x; f.start.y = ort.y;
        sichern(); ansicht.set(p); pruefe();
        info.textContent = t('st.platz', { name: Bu().figurName(p, f), x: ort.x, y: ort.y });
      }
      function zeigeFiguren() {
        figuren.replaceChildren(...p.figuren.map(f => h('button', { type: 'button', class: 'btn st-fig', 'data-id': f.id, 'aria-pressed': f.id === E.sel ? 'true' : 'false',
          'aria-label': Bu().figurName(p, f), onclick: () => { E.sel = f.id; zeigeFiguren(); baueEditor(); zustand(); } },
        h('span', { class: 'st-figbild', html: bildSvg(f.bild) }), h('span', { class: 'st-figname', text: Bu().figurName(p, f) }))));
        const voll = p.figuren.length >= Bu().GRENZEN.figuren;
        figuren.append(h('button', { type: 'button', class: 'btn st-fig-neu', disabled: voll, 'aria-label': t('st.figur.neu'), text: '+ ' + t('st.figur'), onclick: () => figurWahl() }));
        const f = selFig();
        figuren.append(...(f ? [
          h('button', { type: 'button', class: 'btn st-drehen', text: t('st.drehen'), 'aria-label': t('st.drehen.aria'), onclick: () => { f.start.r = Bu().RICHTUNGEN[(Bu().RICHTUNGEN.indexOf(f.start.r) + 1) % 4]; sichern(); ansicht.set(p); pruefe(); } }),
          h('button', { type: 'button', class: 'btn st-fig-weg', text: t('st.figur.weg'), 'aria-label': t('st.figur.weg.aria', { name: Bu().figurName(p, f) }), onclick: () => figurWeg(f) })] : []), hg);

        hg.textContent = t('st.hintergrund'); hg.setAttribute('aria-label', t('st.hintergrund') + ': ' + t('bu.hg.' + p.szenen[0].hintergrund));
      }
      function figurWahl() {
        const body = h('div', { class: 'st-bilder' }, Object.keys(Bu().BILDER).map(b => h('button', { type: 'button', class: 'btn st-bild', 'data-bild': b, 'aria-label': t('bu.bild.' + b), onclick: () => {
          dlg.close();
          const f = Bu().figur(p, b);
          if (!f) return;
          E.sel = f.id; sichern(); ansicht.set(p); zeigeFiguren(); baueEditor(); pruefe(); zustand();
          info.textContent = t('st.platz.tipp');
        } }, h('span', { class: 'st-figbild', html: bildSvg(b) }), h('span', { text: t('bu.bild.' + b) }))));
        const dlg = LA.shell.dialog({ title: t('st.figur.wahl'), body, cls: 'st-dlg', actions: [{ label: t('st.abbrechen'), esc: true }] });
      }
      function figurWeg(f) {
        const weg = () => { p.figuren = p.figuren.filter(x => x !== f); E.sel = p.figuren[0] ? p.figuren[0].id : null; sichern(); ansicht.set(p); zeigeFiguren(); baueEditor(); pruefe(); zustand(); };
        if (LA.Programm.zaehle(f.programm) < 3) return weg();
        LA.shell.dialog({ title: t('st.figur.weg.frage', { name: Bu().figurName(p, f) }), actions: [{ label: t('st.loeschen.nein'), esc: true }, { label: t('st.loeschen.ja'), primary: true, onclick: weg }] });
      }
      function hintergrund() {
        const body = h('div', { class: 'st-bilder' }, Object.keys(Bu().HINTERGRUENDE).map(b => h('button', { type: 'button', class: 'btn st-hgbild', 'data-hg': b, 'aria-pressed': p.szenen[0].hintergrund === b ? 'true' : 'false', onclick: () => { dlg.close(); p.szenen[0].hintergrund = b; sichern(); ansicht.set(p); zeigeFiguren(); } },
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
        const ip = E.ip = Bu().lauf(ansicht, p, { automatisch: !einzeln, maxSchritte: 2000,
          onSchritt: s => { if (ed && E.ip === ip) ed.aktiv(s.aktiv.filter(a => a.figur === E.sel).map(a => a.pfad)); },
          onEnde: e => {
            if (E.ip !== ip) return;
            E.ip = null; E.schrittIp = null;
            if (ed) ed.aktiv(null);
            if (e.grund === 'grenze') info.textContent = t('st.grenze');
            zustand();
            nachLauf(e);
          } });
        if (einzeln) { E.schrittIp = ip; ip.schritt(); }
        zustand();
      }
      function halt() { if (E.ip) { const ip = E.ip; ip.stopp(); if (E.ip === ip) { E.ip = null; E.schrittIp = null; if (ed) ed.aktiv(null); zustand(); } } }
      function zustand() {
        const laeuft = !!E.ip;
        start.disabled = laeuft || !p.figuren.length;
        stopp.disabled = !laeuft;
        schritt.disabled = !p.figuren.length;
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
        if (k.frage && E.antwort != null) {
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
        const k = p.karte && karte(p.karte.id);
        if (!k) { kartenBox.hidden = true; return; }
        kartenBox.hidden = false;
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
          h('p', { class: 'st-auftrag-t' }, h('span', { class: 'st-art', text: t('art.' + k.art) }), ' ', h('strong', { text: t('karte.' + k.id + '.titel') }), ' ', h('span', { text: text })), sprich(text), umschalten));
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

      baueEditor();
      zeigeFiguren();
      zeigeKarte();
      pruefe();
      zustand();
      S.aufraeumen = () => { halt(); if (ed) ed.destroy(); if (E.ortFertig) E.ortFertig = null; };
    }

    liste();
  }

  /* ================================================================ Ansehen-Modus (K3) */
  /** Projekte des Kindes zeigen: Bühne läuft, Blöcke sind sichtbar, nichts ist änderbar. */
  function review(box, daten, ctx) {
    const index = leseIndex(daten && daten.studio);
    const projekte = index.liste.map(id => Bu().pruefe(daten['p:' + id]).projekt).filter(Boolean);
    const erledigt = KARTEN.filter(k => index.karten[k.id]);
    box.append(h('p', { class: 'st-r-zahl', text: t('st.r.zahl', { n: projekte.length, k: erledigt.length, alle: KARTEN.length, s: freiStufen(index).slice(-1)[0] }) }));
    if (!projekte.length) return;
    const liste = h('div', { class: 'st-r-liste', role: 'list' });
    const spieler = h('div', { class: 'st-r-spieler' });
    let aufraeumen = null;
    const zeige = p => {
      if (aufraeumen) aufraeumen();
      spieler.replaceChildren();
      aufraeumen = spielen(spieler, p);
      for (const b of liste.querySelectorAll('.st-r-p')) b.setAttribute('aria-pressed', b.dataset.titel === p.titel ? 'true' : 'false');
    };
    for (const p of projekte) {
      const k = p.karte && karte(p.karte.id);
      liste.append(h('button', { type: 'button', class: 'btn st-r-p', role: 'listitem', 'data-titel': p.titel, 'aria-pressed': 'false', onclick: () => zeige(p) },
        h('span', { class: 'st-vorschau', html: Bu().vorschau(p) }), h('span', { class: 'st-titel', text: p.titel }),
        h('span', { class: 'st-r-info', text: t('st.r.info', { f: p.figuren.length, b: Bu().bloeckeIn(p), s: p.stufe }) + (k ? ' · ' + t('art.' + k.art) + ': ' + t('karte.' + k.id + '.titel') : '') })));
    }
    box.append(liste, spieler);
    zeige(projekte[0]);
    if (ctx && ctx.onLeave) ctx.onLeave(() => { if (aufraeumen) aufraeumen(); });
  }
  /** Spieler-Ansicht mit Bühne, Start, Stopp, Zurück auf Anfang und den Blöcken jeder Figur (nur lesen). */
  function spielen(host, p) {
    let ip = null, ed = null, sel = p.figuren[0] ? p.figuren[0].id : null;
    const feld = h('div', { class: 'st-buehne-feld' }), blHost = h('div', { class: 'st-r-bloecke' }), figs = h('div', { class: 'st-figuren' });
    const ansicht = Bu().ansicht(feld, p, { tempo: TEMPI[1], ton: false });
    const halt = () => { if (ip) { const x = ip; ip = null; x.stopp(); } if (ed) ed.aktiv(null); };
    const start = knopf('btn-primary st-start', 'play', t('k.start'), () => {
      halt();
      const x = ip = Bu().lauf(ansicht, p, { onSchritt: s => { if (ed && ip === x) ed.aktiv(s.aktiv.filter(a => a.figur === sel).map(a => a.pfad)); }, onEnde: () => { if (ip === x) { ip = null; if (ed) ed.aktiv(null); } } });
    });
    const stopp = knopf('st-stopp', 'stop', t('k.stopp'), halt);
    const anfang = knopf('st-anfang', 'rewind', t('k.anfang'), () => { halt(); ansicht.set(p); });
    const zeigeFig = () => {
      if (ed) ed.destroy();
      blHost.replaceChildren();
      const f = p.figuren.find(x => x.id === sel);
      figs.replaceChildren(...p.figuren.map(x => h('button', { type: 'button', class: 'btn st-fig', 'aria-pressed': x.id === sel ? 'true' : 'false', 'aria-label': Bu().figurName(p, x), onclick: () => { sel = x.id; zeigeFig(); } },
        h('span', { class: 'st-figbild', html: bildSvg(x.bild) }), h('span', { class: 'st-figname', text: Bu().figurName(p, x) }))));
      ed = f ? LA.Blocks.editor(blHost, f.programm, { layout: 'stapel', readonly: true }) : null;
    };
    host.append(h('div', { class: 'st-r-werk' }, h('div', { class: 'st-r-buehne' }, feld, h('div', { class: 'st-eingabe' }, start, stopp, anfang)), h('div', { class: 'st-r-prog' }, figs, blHost)));
    zeigeFig();
    return () => { halt(); if (ed) ed.destroy(); };
  }

  LA.app = {
    KARTEN, karte, karteProjekt, pruefeKarte, freiStufen, leseIndex, anteil, dateiName, MAX_PROJEKTE, STUFEN,   // für Tests
    modes: { studio: { free: studio, review } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
