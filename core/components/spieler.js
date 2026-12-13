/* spieler.js – Spieler-Ansicht des Studios und „Als App speichern“ (CODING_LERNAPPS.md 5.9, Auftrag 17).
   LA.Spieler.spiele(host, projekt, opts): Bühne mit Start, Stopp, Zurück auf Anfang, Antwortfeld, Zähleranzeige, Steuerkreuz und
     Pfeiltasten; Figuren und Knöpfe antippen, solange das Projekt läuft. Ohne Blockeditor (genutzt vom Ansehen-Modus und der App-Datei).
   LA.Spieler.datei(quellen, projekt): eigenständige HTML-Datei, die nur dieses Projekt abspielt. Die Bausteine (Schrift, CSS, Kern-Module)
     kommen aus der laufenden Datei (LA.Spieler.quellen(document)): build.py setzt vor jedes Modul eine Kennzeile „/* ===== pfad ===== *\/“.
   Bausteine des Spielers: base, rng, programm, interp, pixel, buehne, spieler; Tiere und Maskottchen nur, soweit das Projekt sie zeigt. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const h = (...a) => LA.h(...a), t = (k, v) => LA.t(k, v);
  const Bu = () => LA.Buehne;

  const JS = ['core/base.js', 'core/rng.js', 'core/components/programm.js', 'core/components/interp.js', 'core/components/pixel.js', 'core/components/buehne.js', 'core/components/spieler.js'];
  const CSS = ['core/core.css', 'core/components/buehne.css', 'core/components/spieler.css'];
  const TEXTE = ['bu.', 'ip.', 'sp.', 'bl.w.', 'k.start', 'k.stopp', 'k.anfang'];
  const ICONS = ['play', 'stop', 'rewind'];
  const TIERE = ['katze', 'hund', 'hase', 'baer', 'maus', 'frosch', 'pinguin', 'loewe'];
  const MASKOTTCHEN = { eule: 'eule-lila', fuchs: 'fuchs' };
  const TEMPO = 400;
  const ZU = '<' + '/script>';                                       // nie wörtlich im Quelltext (build.py prüft das)

  const RICHTUNG4 = ['links', 'oben', 'unten', 'rechts'];
  const PFEIL = { oben: 'M12 5l7 9H5z', unten: 'M12 19l7-9H5z', links: 'M5 12l9-7v14z', rechts: 'M19 12l-9-7v14z' };
  const knopf = (cls, icon, label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }), label, icon);

  /** Steuerkreuz (Pfeiltasten auf dem Bildschirm, 5.5 Stufe 3): vier große Knöpfe in einer Reihe */
  function steuerkreuz(fn) {
    return h('div', { class: 'st-steuer', role: 'group', 'aria-label': t('sp.steuer') }, RICHTUNG4.map(r =>
      h('button', { type: 'button', class: 'btn st-pfeil', 'data-r': r, 'aria-label': t('sp.pfeil', { name: t('bl.w.' + r) }), title: t('sp.pfeil', { name: t('bl.w.' + r) }),
        html: `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="${PFEIL[r]}" fill="currentColor"/></svg>`, onclick: () => fn(r) })));
  }
  /** Antwortfeld für „frage … und merke die Antwort“: steht unter der Bühne, solange eine Figur fragt */
  function antwortFeld(fn) {
    const frage = h('p', { class: 'st-frage-t' });
    const inp = h('input', { type: 'text', class: 'st-antwort-in', maxlength: 40, autocomplete: 'off', spellcheck: 'false', 'aria-label': t('sp.antwort') });
    const ok = h('button', { type: 'submit', class: 'btn btn-primary st-antwort-ok', text: t('sp.antwort.ok') });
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
    const el = h('div', { class: 'st-zaehler', role: 'group', 'aria-label': t('sp.zaehler'), hidden: true });
    let werte = {};
    const zeige = namen => {
      el.replaceChildren(...namen.map(n => h('span', { class: 'st-z', 'data-z': n }, h('span', { class: 'st-z-name', text: n }), h('strong', { class: 'st-z-wert', text: String(werte[n] || 0) }))));
      el.hidden = !namen.length;
    };
    return { el, zeige, setze(name, wert, namen) { werte[name] = wert; zeige(namen); }, leer(namen) { werte = {}; zeige(namen); } };
  }

  const hatEreignis = (p, typ) => p.figuren.some(f => f.programm.skripte.some(s => s.wenn.typ === typ));
  /** Wartet das Projekt nach dem Start auf Eingaben (Antippen, Knopf, Pfeiltaste)? Dann läuft es bis Stopp. */
  const wartetAufEingabe = p => ['angetippt', 'knopf', 'taste'].some(typ => hatEreignis(p, typ));
  const TASTE = { ArrowUp: 'oben', ArrowDown: 'unten', ArrowLeft: 'links', ArrowRight: 'rechts' };

  /** Spieler: Bühne und Eingabe für ein Projekt (nur abspielen). opts: { tempo, ton, onSchritt(s), onHalt() }.
      Gibt { el, halt, aufraeumen } zurück. */
  function spiele(host, p, opts) {
    opts = opts || {};
    let ip = null;
    const feld = h('div', { class: 'st-buehne-feld' });
    const zAnz = zaehlerAnzeige();
    const namen = () => (p.zaehler || []).slice();
    const antw = antwortFeld(v => { if (ip) ip.antwort(v); });
    const eingabe = evs => { if (!ip) return false; for (const ev of evs) ip.start(ev); return true; };
    const ansicht = Bu().ansicht(feld, p, { tempo: opts.tempo || TEMPO, ton: opts.ton !== false, onFigur: id => eingabe(Bu().antippen(p, id)),
      onZaehler: (name, wert) => zAnz.setze(name, wert, namen().includes(name) ? namen() : namen().concat([name])) });
    const zustand = () => { start.disabled = !!ip; stopp.disabled = !ip; };
    const halt = () => {
      antw.zu();
      if (ip) { const x = ip; ip = null; x.stopp(); }
      if (opts.onHalt) opts.onHalt();
      zustand();
    };
    const start = knopf('btn-primary st-start', 'play', t('k.start'), () => {
      halt();
      zAnz.leer(namen());
      const x = ip = Bu().lauf(ansicht, p, { start: false, seed: 1 + Math.floor(Math.random() * 1e6), onFrage: e => { if (ip === x) antw.zeige(e.text); },
        onSchritt: s => { if (ip === x && opts.onSchritt) opts.onSchritt(s); },
        onEnde: e => { if (ip !== x) return; if (!(e.grund === 'fertig' && wartetAufEingabe(p))) { ip = null; antw.zu(); if (opts.onHalt) opts.onHalt(); } zustand(); } });
      x.start({ typ: 'start' });
      zustand();
    });
    const stopp = knopf('st-stopp', 'stop', t('k.stopp'), halt);
    const anfang = knopf('st-anfang', 'rewind', t('k.anfang'), () => { halt(); ansicht.set(p); zAnz.leer(namen()); });
    const steuer = steuerkreuz(r => eingabe([{ typ: 'taste', richtung: r }]));
    steuer.hidden = !hatEreignis(p, 'taste');
    const tasten = e => {
      if (!TASTE[e.key] || !ip || (e.target.closest && e.target.closest('input, textarea, [role="dialog"]'))) return;
      e.preventDefault();
      eingabe([{ typ: 'taste', richtung: TASTE[e.key] }]);
    };
    if (g.document) g.document.addEventListener('keydown', tasten);
    const el = h('div', { class: 'sp-spieler' }, feld, antw.el, zAnz.el, h('div', { class: 'st-eingabe' }, start, stopp, anfang, steuer));
    host.append(el);
    zAnz.leer(namen());
    zustand();
    return { el, halt, aufraeumen() { halt(); if (g.document) g.document.removeEventListener('keydown', tasten); } };
  }

  /* ---------- „Als App speichern“ ---------- */
  const KENN = /\/\* ===== ([\w./-]+) ===== \*\/\n/g;
  /** Text mit Kennzeilen in { pfad: inhalt } zerlegen */
  function zerlege(text, out) {
    const teile = String(text).split(KENN);
    for (let i = 1; i < teile.length; i += 2) out[teile[i]] = teile[i + 1].replace(/\s+$/, '') + '\n';
    return out;
  }
  /** Bausteine aus der laufenden Datei: Schrift (@font-face), CSS und Kern-Module nach Kennzeilen */
  function quellen(doc) {
    const css = {}, js = {};
    let schrift = '';
    for (const s of doc.querySelectorAll('style')) {
      const text = s.textContent;
      schrift += (text.match(/@font-face\{[^}]*\}/g) || []).join('\n');
      zerlege(text, css);
    }
    for (const s of doc.querySelectorAll('script')) zerlege(s.textContent, js);
    return { schrift, css, js };
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const jsJson = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

  /** Eigenständige HTML-Datei mit Spieler und Projekt. quellen: { schrift, css: { pfad }, js: { pfad } }. Fehlt ein Baustein: Fehler. */
  function datei(q, projekt) {
    const p = JSON.parse(JSON.stringify(projekt));
    delete p.karte;
    for (const f of JS.concat(CSS)) if (!(f in (f.endsWith('.css') ? q.css : q.js))) throw new Error('Baustein fehlt: ' + f);
    const alle = LA.data.texts || {}, texts = {};
    for (const k of Object.keys(alle)) if (TEXTE.some(x => (x.endsWith('.') ? k.startsWith(x) : k === x))) texts[k] = alle[k];
    const icons = {}, mascots = {}, tiere = {};
    for (const i of ICONS) if (LA.icon(i)) icons[i] = LA.icon(i);
    for (const f of p.figuren) {
      if (TIERE.includes(f.bild) && LA.profiles && LA.profiles.animalSvg) tiere[f.bild] = LA.profiles.animalSvg(f.bild);
      const m = MASKOTTCHEN[f.bild];
      if (m && LA.data.assets.mascots[m]) mascots[m] = LA.data.assets.mascots[m];
    }
    const data = { manifest: { id: 'spieler', title: p.titel }, texts, assets: { mascots, icons, tiere }, build: { spieler: true } };
    const js = JS.map(f => '/* ===== ' + f + ' ===== */\n' + q.js[f]).join('\n');
    if (/<\/script/i.test(js)) throw new Error('Skript-Ende im Spieler');
    return '<!DOCTYPE html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
      '<meta name="generator" content="GGS Pixel Studio – Spieler">\n<title>' + esc(p.titel) + '</title>\n<style>\n' + q.schrift + '\n' +
      CSS.map(f => '/* ===== ' + f + ' ===== */\n' + q.css[f]).join('\n') + '</style>\n</head>\n<body class="sp-body">\n<div id="app"><noscript>Diese App braucht JavaScript.</noscript></div>\n' +
      '<script>\nvar LA_DATA = ' + jsJson(data) + ';\nvar LA_PROJEKT = ' + jsJson(p) + ';\n' + ZU + '\n<script>\n' + js + ZU + '\n' +
      '<script>\nLA.profiles = { animalSvg: function (id) { return LA.data.assets.tiere[id] || \'\'; } };\nLA.Spieler.app(document.getElementById(\'app\'), LA_PROJEKT);\n' + ZU + '\n</body>\n</html>\n';
  }
  /** Dateiname der App: Titel ohne verbotene Zeichen, Endung .html */
  const dateiName = titel => (String(titel).replace(/[\\/:*?"<>|]+/g, '').trim() || t('bu.titel')) + '.html';

  /** Startseite der App-Datei: Titel und Spieler (Projekt wie ein Import geprüft) */
  function app(root, roh) {
    const r = Bu().pruefe(roh);
    if (!r.projekt) { root.append(h('p', { class: 'sp-fehler', text: t('sp.kaputt') })); return; }
    const p = r.projekt;
    root.append(h('main', { class: 'sp-app' }, h('h1', { class: 'sp-titel', text: p.titel })));
    spiele(root.querySelector('.sp-app'), p);
  }

  LA.Spieler = { spiele, steuerkreuz, antwortFeld, zaehlerAnzeige, wartetAufEingabe, quellen, zerlege, datei, dateiName, app, JS, CSS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
