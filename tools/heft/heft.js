/* heft.js – Hefte aus diesem Repository (CODING_LERNAPPS.md 5.12). Aufruf über build.py:
     node tools/heft/heft.js bilder  <heft[,heft…]> <web>  Aufgaben nachrechnen, Heftbilder aller genannten Hefte nach heft/bilder/ (SVG; PNG für HTML-Bausteine)
     node tools/heft/heft.js ablatt  <heft> <abgen>        .ablatt-Dateien nach heft/<heft>/ (Heft) und heft/<heft>/loesung/ (Lösungsheft),
                                                           geprüft mit abgen (parseIncomingDocument); core/hefte.json neu
     node tools/heft/heft.js setzen  <heft> <abgen> <aus>  PDF mit abgen setzen (HTML-Fassung in Chromium), je Datei und Fassung
     node tools/heft/heft.js verweise <heft>               Heftverweise in den Manifesten der Apps aus dem Seitenplan neu schreiben
   Bilder: Rasterwelten und Programme zeichnet das gebaute App-Bündel (dist/r3_wiederholung.html; Karten von Heft 2 die App des Moduls,
   Bühnen dist/r4_ereignisse.html) – so sehen Heft und App gleich aus. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { laden, ROOT } = require('./kern.js');
const { pruefe, buehnenProjekt, wirkung, BUEHNE } = require('./pruefen.js');
const { Seite, doc, KOPF } = require('./layout.js');

const BILDER = path.join(ROOT, 'heft', 'bilder');
const AUFGABEN = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'heft', 'aufgaben.json'), 'utf8')).aufgaben;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
/** JSON mit sortierten Schlüsseln auf allen Ebenen (für stabile Bildnamen) */
const stabil = o => (Array.isArray(o) ? '[' + o.map(stabil).join(',') + ']' : o && typeof o === 'object' ? '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + stabil(o[k])).join(',') + '}' : JSON.stringify(o));

function heftLaden(heft) {
  const dir = path.join(ROOT, 'heft', heft);
  delete require.cache[require.resolve(path.join(dir, 'seiten.js'))];
  return { dir, plan: require(path.join(dir, 'seiten.js')), texte: JSON.parse(fs.readFileSync(path.join(dir, 'texts.json'), 'utf8')) };
}

/** Kontext für den Seitenbau */
function kontext(heft, loes, bilder) {
  const { plan, texte } = heftLaden(heft), { texteA1 } = laden();
  const auf = AUFGABEN(), { info } = pruefe(auf), probleme = [], angefordert = new Map();
  const ctx = {
    loes, probleme, angefordert, plan,
    T(key, vars) {
      if (!(key in texte)) { probleme.push('fehlender Text ' + key); return key; }
      return texte[key].replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m));
    },
    A(key) { if (!(key in texteA1)) probleme.push('fehlender Text (a1_alltag) ' + key); return texteA1[key] || key; },
    aufgabe(id) { if (!auf[id]) probleme.push('unbekannte Aufgabe ' + id); return auf[id] || { welt: { b: 1, h: 1 } }; },
    info(id) { return info[id] || {}; },
    /** Bild aus der Symbol-Bibliothek freigegeben? (assets/symbole/manifest.json, approved: true – sonst zeigt das Heft das Wort) */
    symbolFrei(name) { const e = symbolManifest()[name]; return !!(e && e.approved === true); },
    problem(m) { probleme.push(m); },
    bild(spec) {
      const name = bildName(spec); angefordert.set(name, spec);
      if (!bilder) return null;
      const b = bilder[name]; if (!b) { probleme.push('Bild fehlt: ' + name + ' (zuerst: build.py --heftbilder)'); return null; }
      return Object.assign({ id: name }, b);
    }
  };
  return ctx;
}

let symbolCache = null;
const symbolManifest = () => symbolCache || (symbolCache = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'symbole', 'manifest.json'), 'utf8')));

function bildName(s) {
  const k = x => String(x).replace(/[^a-zA-Z0-9_-]+/g, '-');
  switch (s.typ) {
    case 'welt': return s.aufgabe ? 'welt_' + k(s.aufgabe) + (s.index != null ? '_' + s.index : '') + (s.loesung ? '_loesung' : '') : 'welt_' + k(s.name);
    case 'buehne': return 'buehne_' + k(s.aufgabe) + (s.loesung ? '_loesung' : '');
    case 'prog': return 'prog_' + k(s.aufgabe) + '_' + s.key + (s.figur ? '_' + k(s.figur) : '') + (s.variante ? '_' + k(s.variante) : '');
    case 'karte': return 'karte_' + sha(stabil(s)).slice(0, 10);
    case 'qr': return 'qr_' + s.app + '_' + s.modus + (s.profil ? '_' + s.profil : '');
    case 'symbol': return 'symbol_' + k(s.name);
    case 'pixel': return 'pixel_' + k(s.datei);
    case 'datei': return 'datei_' + k(path.basename(s.pfad).replace(/\.\w+$/, ''));
    case 'symbolBlock': return 'sym_' + k(s.name) + '_' + k(s.farbe || 'schwarz');
  }
  throw new Error('unbekannte Bildart ' + s.typ);
}

/** Alle Seiten einer Fassung bauen */
function bauen(heft, loes, bilder) {
  const ctx = kontext(heft, loes, bilder), seiten = [];
  for (const def of ctx.plan.seiten) {
    const s = new Seite(ctx, def);
    def.bau(s, ctx);
    seiten.push({ def, items: s.items, fuss: s.fuss || null });
  }
  return { ctx, seiten };
}

/* ================================================================ Bilder */
function svgMasse(text) {
  const vb = /viewBox="\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)/.exec(text);
  if (vb) return { w: Math.round(+vb[3]), h: Math.round(+vb[4]) };
  const w = /width="([\d.]+)/.exec(text), h = /height="([\d.]+)/.exec(text);
  return { w: w ? Math.round(+w[1]) : 100, h: h ? Math.round(+h[1]) : 100 };
}
const pngMasse = b => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20) });

/** Welt im Lösungsheft: nach dem Lauf, mit Weg (bzw. Malspur) und Pixel am Ende (index: eine der Welten bei „welten“) */
function loesungsWelt(LA, t, index) {
  const key = ['ankommen', 'drehen', 'laeuft', 'malt', 'muster', 'weg', 'bedingung', 'welten', 'zaehlerEnde', 'einsammeln'].includes(t.art) ? 'programm' : 'loesung';
  const welt = index != null ? t.welten[index] : t.welt;
  const r = LA.Grid.simulate(welt, t[key], { maxSchritte: 2000 }), z = r.zustand, d = JSON.parse(JSON.stringify(welt));
  d.figur = { x: z.figur.x, y: z.figur.y, r: z.figur.r };
  d.dinge = z.dinge;
  if (welt.malen) d.spur = z.spur;
  else d.spur = r.weg.slice(1).map((p, i) => [r.weg[i][0], r.weg[i][1], p[0], p[1]]).filter(s => s[0] !== s[2] || s[1] !== s[3]);
  return d;
}

/** Bühne im Lösungsheft: jede Figur dort, wo sie nach der Eingabe steht (versteckte Figuren fehlen) */
function loesungsBuehne(LA, t) {
  const w = wirkung(LA, t, t.eingabe), p = buehnenProjekt(t);
  p.figuren = p.figuren.filter(f => w[f.id].sichtbar);
  for (const f of p.figuren) f.start = { x: w[f.id].x, y: w[f.id].y, r: w[f.id].r };
  return p;
}

async function bilderBauen(hefte, web) {
  const { LA } = laden(), auf = AUFGABEN();
  const { fehler } = pruefe(auf);
  if (fehler.length) throw new Error('Heftaufgaben stimmen nicht:\n  ' + fehler.join('\n  '));
  const specs = new Map();
  for (const heft of [].concat(hefte)) for (const loes of [false, true]) for (const [n, s] of bauen(heft, loes, null).ctx.angefordert) specs.set(n, s);
  fs.mkdirSync(BILDER, { recursive: true });
  const index = {}, schreibe = (name, ext, mime, daten, masse) => {
    fs.writeFileSync(path.join(BILDER, name + '.' + ext), daten);
    index[name] = { datei: name + '.' + ext, mime, w: masse.w, h: masse.h, sha256: sha(daten) };
  };
  const browser = [];
  for (const [name, s] of specs) {
    if (s.typ === 'datei' || s.typ === 'symbol' || s.typ === 'pixel') {
      let p = s.typ === 'datei' ? path.join(ROOT, s.pfad) : s.typ === 'pixel' ? path.join(ROOT, 'assets', 'svg', 'pixel', s.datei + '.svg') : null;
      if (s.typ === 'symbol') {
        if (!symbolManifest()[s.name] || symbolManifest()[s.name].approved !== true) throw new Error('Bild nicht freigegeben: assets/symbole/' + s.name + ' (Kontaktbogen, approved: true)');
        p = ['svg', 'png'].map(e => path.join(ROOT, 'assets', 'symbole', s.name + '.' + e)).find(f => fs.existsSync(f));
      }
      if (!p || !fs.existsSync(p)) throw new Error('Bilddatei fehlt: ' + (p || s.name));
      const b = fs.readFileSync(p), png = p.endsWith('.png');
      schreibe(name, png ? 'png' : 'svg', png ? 'image/png' : 'image/svg+xml', b, png ? pngMasse(b) : svgMasse(b.toString()));
    } else if (s.typ === 'symbolBlock') {                                   // Symbol einer Befehlskarte (LA.Blocks.SYM), wie in der App
      const svg = LA.Blocks.SYM[s.name].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/currentColor/g, s.farbe || '#1a1a1a');
      schreibe(name, 'svg', 'image/svg+xml', Buffer.from(svg), svgMasse(svg));
    } else if (s.typ === 'qr') {
      const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', s.app, 'manifest.json'), 'utf8'));
      const url = qrAdresse(manifest, s, web), svg = LA.qr.svg(url, { label: 'QR-Code: ' + url });
      schreibe(name, 'svg', 'image/svg+xml', Buffer.from(svg), svgMasse(svg));
    } else browser.push([name, s]);
  }
  if (browser.length) await imBrowser(browser, auf, (name, ext, mime, daten, masse) => schreibe(name, ext, mime, daten, masse));
  for (const f of fs.readdirSync(BILDER)) if (f !== 'bilder.json' && !Object.values(index).some(b => b.datei === f)) fs.unlinkSync(path.join(BILDER, f));
  const sortiert = Object.fromEntries(Object.keys(index).sort().map(k => [k, index[k]]));
  fs.writeFileSync(path.join(BILDER, 'bilder.json'), JSON.stringify(sortiert, null, 1) + '\n');
  return Object.keys(index).length;
}

/** QR-Ziel über den Link-Generator des Kerns (core/link.js), Basisadresse aus build.py (WEB) */
function qrAdresse(manifest, s, web) {
  const { LA } = laden();
  const alt = { manifest: LA.data.manifest, build: LA.data.build };
  LA.data.manifest = manifest; LA.data.build = { scorm: true, web };
  try { return LA.link.address({ modeId: s.modus, level: s.stufe != null ? s.stufe : null, lp: s.profil || null, lock: false }); }
  finally { LA.data.manifest = alt.manifest; LA.data.build = alt.build; }
}

/** Zeichnet Rasterwelten (SVG), Bühnen (SVG) und Befehlskarten (PNG) mit einer gebauten App (Standard dist/r3_wiederholung.html), wie sie dort aussehen */
async function bildRenderer(app = 'r3_wiederholung') {
  const { chromium } = require(process.env.PW_PATH || 'playwright');
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await b.newPage({ deviceScaleFactor: 4, viewport: { width: 1800, height: 900 } });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const fehler = []; p.on('pageerror', e => fehler.push(e));
  await p.goto('file://' + path.join(ROOT, 'dist', app + '.html') + '?embed=1');
  await p.waitForFunction(() => window.LA && (LA.Grid || LA.Buehne) && LA.Blocks);
  await p.evaluate(() => document.fonts.ready);
  const pruefe = () => { if (fehler.length) throw fehler[0]; };
  return {
    async welt(welt) {
      const svg = await p.evaluate(w => {
        document.body.innerHTML = '<div id="w" style="width:' + (60 * w.b) + 'px;height:' + (60 * w.h) + 'px"></div>';
        LA.Grid.ansicht(document.getElementById('w'), w, { tempo: 0, ton: false });
        const s0 = document.querySelector('#w svg');
        const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'display', 'visibility', 'transform', 'transform-origin', 'transform-box'];
        const klon = s0.cloneNode(true), orig = [s0, ...s0.querySelectorAll('*')], kl = [klon, ...klon.querySelectorAll('*')];
        orig.forEach((e, i) => { const c = getComputedStyle(e); kl[i].setAttribute('style', props.map(k => k + ':' + c.getPropertyValue(k)).join(';')); kl[i].removeAttribute('class'); });
        klon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        klon.removeAttribute('width'); klon.removeAttribute('height');
        return new XMLSerializer().serializeToString(klon);
      }, welt);
      pruefe(); return svg;
    },
    /** Bühne als SVG (LA.Buehne.vorschau, wie die Startansicht der App); b, h: Größe wie in r4_ereignisse */
    async buehne(projekt, masse) {
      const svg = await p.evaluate(([pr, m]) => LA.Buehne.vorschau(pr, m), [projekt, masse]);
      pruefe(); return svg;
    },
    async karte(programm, ohneStart, extra) {
      const box = await p.evaluate(([prog, ohneStart, extra]) => {
        // in der Wurzel der App (z. B. .r4, .r6): dort blendet die App Kurzformen und Wörter auf den Karten ein
        const wurzel = extra && extra.wurzel;
        document.body.innerHTML = (wurzel ? '<div class="' + wurzel + '" style="display:block;width:auto;height:auto">' : '') + '<div id="p" style="width:1700px;background:#fff"></div>' + (wurzel ? '</div>' : '');
        const o = Object.assign({}, extra || {}); delete o.wurzel; delete o.skript;
        LA.Blocks.editor(document.getElementById('p'), prog, Object.assign({ layout: 'streifen', karten: true, readonly: true }, o));
        const sk = document.querySelectorAll('#p .bl-skript')[extra && extra.skript || 0];
        let el = [...sk.querySelectorAll(':scope > *, :scope > .bl-liste > *')].filter(e => e.getBoundingClientRect().width && !e.classList.contains('bl-liste'));
        if (ohneStart) el = el.filter(e => !e.classList.contains('bl-ereignis'));
        const r = el.map(e => e.getBoundingClientRect()), x = Math.min(...r.map(q => q.left)), y = Math.min(...r.map(q => q.top));
        return { x: x - 2, y: y - 2, width: Math.max(...r.map(q => q.right)) - x + 4, height: Math.max(...r.map(q => q.bottom)) - y + 4 };
      }, [programm, ohneStart, extra || null]);
      const png = await p.screenshot({ clip: box, omitBackground: true });
      pruefe(); return png;
    },
    close: () => b.close()
  };
}

/** Programm eines Bildes: Aufgabe (key, bei Bühnen die Figur), sonst Karten mit Kopf (wenn) oder ohne */
function bildProgramm(s, auf) {
  if (s.typ === 'prog') {
    const t = auf[s.aufgabe];
    return s.figur ? t.figuren.find(f => f.id === s.figur).programm : t[s.key];
  }
  return { v: 1, skripte: [{ wenn: s.wenn || { typ: 'start' }, tue: s.bloecke || [] }] };
}
/** App, deren Bündel ein Bild zeichnet: Bühnen r4_ereignisse, Karten die angegebene App, sonst r3_wiederholung (wie Heft 1) */
const zeichner = s => (s.typ === 'buehne' ? 'r4_ereignisse' : (s.typ === 'prog' || s.typ === 'karte') && s.app ? s.app : 'r3_wiederholung');

async function imBrowser(liste, auf, schreibe) {
  const { LA } = laden();
  const nachApp = new Map();
  for (const e of liste) { const a = zeichner(e[1]); if (!nachApp.has(a)) nachApp.set(a, []); nachApp.get(a).push(e); }
  for (const [app, teil] of nachApp) {
    const r = await bildRenderer(app);
    try {
      for (const [name, s] of teil) {
        if (s.typ === 'welt') {
          const t = s.aufgabe ? auf[s.aufgabe] : null;
          const svg = await r.welt(s.welt || (s.loesung ? loesungsWelt(LA, t, s.index) : s.index != null ? t.welten[s.index] : t.welt));
          schreibe(name, 'svg', 'image/svg+xml', Buffer.from(svg), svgMasse(svg));
        } else if (s.typ === 'buehne') {
          const t = auf[s.aufgabe];
          const svg = await r.buehne(s.loesung ? loesungsBuehne(LA, t) : buehnenProjekt(t), BUEHNE);
          schreibe(name, 'svg', 'image/svg+xml', Buffer.from(svg), svgMasse(svg));
        } else {
          const extra = app === 'r3_wiederholung' ? s.opts : Object.assign({ wurzel: app.split('_')[0] }, s.opts);
          const png = await r.karte(bildProgramm(s, auf), s.typ === 'karte' ? !!s.bloecke && !s.wenn : !!s.ohneKopf, extra);
          schreibe(name, 'png', 'image/png', png, pngMasse(png));
        }
      }
    } finally { await r.close(); }
  }
}

/* ================================================================ .ablatt */
const JETZT = '2026-12-12T08:00:00.000Z';
const SETUP = { output: 'paper', size: { width: 210, height: 297 }, orientation: 'portrait', margins: { top: 15, right: 15, bottom: 15, left: 15 }, duplex: false,
  lineWeight: 1, solutionColor: 'solution', placeValueColors: null, locale: 'de-DE', handDrawn: false, taskStyle: 'friendly', grid: { step: 5, visible: false } };

function rahmen(def, ctx, fuss) {
  const zeile = blocks => ({ blocks });
  const kopf = def.modul == null ? ctx.plan.titel : ctx.T('kopf', { m: def.modul, ichkann: def.ichkann ? ctx.T(def.ichkann) : ctx.T('rueckblick.titel') });
  return {
    id: 'r-' + def.id, name: 'Seite ' + def.nr,
    header: [zeile([{ kind: 'text', content: doc(kopf) }, { kind: 'text', content: doc(ctx.T('seite', { n: def.nr })) }]),
      zeile([{ kind: 'name', label: ctx.T('name') }, { kind: 'date', label: ctx.T('datum') }])],
    footer: (fuss || []).map(t => zeile([{ kind: 'text', content: doc(t) }, { kind: 'selfAssessment', style: 'smileys', levels: 3 }])),
    ...(fuss ? { stripes: { header: false, footer: true } } : {}),
    taskBlocks: 1, pointsColumn: { enabled: false, sumInFooter: false }, lines: [], font: { family: 'grundschrift' }, fontSize: 12
  };
}

function dokument(ctx, seiten, datei, loes, bilder) {
  const plan = ctx.plan, frames = {}, assets = {}, pages = [];
  for (const s of seiten) {
    if (s.def.kopf !== false) frames['r-' + s.def.id] = rahmen(s.def, ctx, s.fuss);
    for (const it of s.items) if (it.type === 'image') {
      const b = bilder[it.assetId];
      assets[it.assetId] = { id: it.assetId, kind: 'image', mime: b.mime, hash: b.sha256, meta: { name: it.assetId, tags: ['pixel'], widthPx: b.w, heightPx: b.h },
        license: { spdx: 'CC0-1.0', author: 'Pixel – Coding-Lernumgebung (GGS Niederkassel)', attributionRequired: false } };
    }
    pages.push({ id: s.def.id, ...(s.def.kopf !== false ? { frameId: 'r-' + s.def.id } : {}), items: s.items });
  }
  const titel = plan.titel + ' – ' + datei + (loes ? ' (Lösungen)' : '');
  return {
    schemaVersion: 4, id: 'pixel-heft' + plan.heft + '-' + datei + (loes ? '-loesung' : ''),
    meta: { title: titel, tags: ['Informatik', 'Pixel'], authorId: 'pixel', createdAt: JETZT, updatedAt: JETZT },
    setup: SETUP, styles: { defaultFont: { family: 'grundschrift' }, defaultFontSize: 16, textColor: '#1a1a1a' },
    frames, assets, pages, seed: 1, language: { syllableOverrides: {} }
  };
}

/** ZIP ohne Kompression mit festen Zeitstempeln (gleiche Eingabe → gleiche Datei) */
function zip(dateien) {
  const loc = [], cen = []; let off = 0, n = 0;
  for (const [name, daten] of dateien) {
    const b = Buffer.isBuffer(daten) ? daten : Buffer.from(daten), nb = Buffer.from(name), c = zlib.crc32(b) >>> 0;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 10); h.writeUInt16LE(0x5b8c, 12);
    h.writeUInt32LE(c, 14); h.writeUInt32LE(b.length, 18); h.writeUInt32LE(b.length, 22); h.writeUInt16LE(nb.length, 26);
    const d = Buffer.alloc(46); d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(20, 4); d.writeUInt16LE(20, 6); d.writeUInt16LE(0x0800, 8); d.writeUInt16LE(0, 12); d.writeUInt16LE(0x5b8c, 14);
    d.writeUInt32LE(c, 16); d.writeUInt32LE(b.length, 20); d.writeUInt32LE(b.length, 24); d.writeUInt16LE(nb.length, 28); d.writeUInt32LE(off, 42);
    loc.push(h, nb, b); cen.push(d, nb); off += 30 + nb.length + b.length; n++;
  }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(n, 8); e.writeUInt16LE(n, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}

async function abgenPruefer(abgen) {
  const f = path.join(abgen, 'packages', 'model', 'dist', 'exchange.js');
  if (!fs.existsSync(f)) throw new Error('abgen nicht gefunden: ' + f + ' (build.py: ABGEN bzw. Umgebungsvariable ABGEN_PATH)');
  return (await import(f)).parseIncomingDocument;
}

/** Seiten, die ins Lösungsheft kommen: dort steht etwas anderes als im Heft (Lösung zum Eintragen, Lösungsbild, Hinweis) */
function hatLoesung(heftSeite, loesSeite) {
  return loesSeite.items.some(i => i.type === 'solutionText') || JSON.stringify(heftSeite.items) !== JSON.stringify(loesSeite.items);
}

function ablattDatei(d, bilder) {
  return zip([['manifest.json', JSON.stringify({ format: 'ablatt', version: 1, title: d.meta.title, createdAt: JETZT, generator: 'pixel build.py --hefte' }, null, 1)],
    ['document.json', JSON.stringify(d, null, 1)],
    ...Object.values(d.assets).map(a => ['assets/' + a.hash, fs.readFileSync(path.join(BILDER, bilder[a.id].datei))])]);
}

async function ablattBauen(heft, abgen, gesamtNach) {
  const bilder = JSON.parse(fs.readFileSync(path.join(BILDER, 'bilder.json'), 'utf8'));
  const parse = await abgenPruefer(abgen), { dir, plan } = heftLaden(heft);
  const fassungen = { heft: bauen(heft, false, bilder), loesung: bauen(heft, true, bilder) };
  const probleme = [...fassungen.heft.ctx.probleme, ...fassungen.loesung.ctx.probleme];
  if (probleme.length) throw new Error('Heft ' + heft + ':\n  ' + [...new Set(probleme)].join('\n  '));
  const ausgabe = { dateien: [], loesungsseiten: [] };
  for (const [art, f] of Object.entries(fassungen)) {
    const ziel = art === 'heft' ? dir : path.join(dir, 'loesung');
    fs.mkdirSync(ziel, { recursive: true });
    for (const alt of fs.readdirSync(ziel)) if (alt.endsWith('.ablatt')) fs.unlinkSync(path.join(ziel, alt));
    for (const [datei, nummern] of plan.dateien) {
      let seiten = f.seiten.filter(s => nummern.includes(s.def.nr));
      if (art === 'loesung') seiten = seiten.filter(s => hatLoesung(fassungen.heft.seiten.find(h => h.def.nr === s.def.nr), s));
      if (!seiten.length) continue;
      const d = dokument(f.ctx, seiten, datei, art === 'loesung', bilder);
      const r = parse(JSON.parse(JSON.stringify(d)));
      if (!r.ok) throw new Error(`abgen lehnt ${art}/${datei} ab:\n  ` + r.problems.map(p => p.path + ': ' + p.message).join('\n  '));
      fs.writeFileSync(path.join(ziel, datei + '.ablatt'), ablattDatei(d, bilder));
      ausgabe.dateien.push({ art, datei, seiten: seiten.map(s => s.def.nr), pfad: path.relative(ROOT, path.join(ziel, datei + '.ablatt')) });
      if (art === 'loesung') ausgabe.loesungsseiten.push(...seiten.map(s => s.def.nr));
    }
  }
  fs.writeFileSync(path.join(dir, 'dateien.json'), JSON.stringify(ausgabe, null, 1) + '\n');
  if (gesamtNach) {                                             // ganzes Heft und ganzes Lösungsheft in je einem Dokument, nur zum Setzen
    fs.mkdirSync(gesamtNach, { recursive: true });
    for (const [art, f] of Object.entries(fassungen)) {
      const seiten = f.seiten.filter(sx => art === 'heft' || ausgabe.loesungsseiten.includes(sx.def.nr)).sort((x, y) => x.def.nr - y.def.nr);
      const d = dokument(f.ctx, seiten, 'gesamt', art === 'loesung', bilder);
      const r = parse(JSON.parse(JSON.stringify(d)));
      if (!r.ok) throw new Error(`abgen lehnt ${art}/gesamt ab:\n  ` + r.problems.map(p => p.path + ': ' + p.message).join('\n  '));
      fs.writeFileSync(path.join(gesamtNach, art + '.ablatt'), ablattDatei(d, bilder));
      ausgabe.gesamt = ausgabe.gesamt || []; ausgabe.gesamt.push({ art, pfad: path.join(gesamtNach, art + '.ablatt'), seiten: seiten.map(sx => sx.def.nr) });
    }
  }
  heftverzeichnis(heft);
  return ausgabe;
}

/* ================================================================ core/hefte.json und Verweise */
/** Themen-ID je Heft und Modul, z. B. „P1.m1“ (P = Pixel-Heft) */
const thema = (heft, modul) => 'P' + heft + '.m' + modul;
function heftverzeichnis(heft) {
  const { plan, texte } = heftLaden(heft), f = path.join(ROOT, 'core', 'hefte.json');
  const alle = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const k of Object.keys(alle)) if (k.startsWith('P' + plan.heft + '.')) delete alle[k];
  for (const s of plan.seiten) {
    if (s.modul == null) continue;
    const id = thema(plan.heft, s.modul);
    alle[id] = alle[id] || { reihe: 'Pixel', heft: plan.heft, nr: 'Heft ' + plan.heft, titel: texte['modul.' + s.modul], modul: s.modul, seiten: {} };
    alle[id].seiten[s.nr] = { typ: s.typ, ichkann: s.ichkann ? texte[s.ichkann] : null, standards: s.standards, apps: s.apps.map(a => a.app + '/' + a.modus) };
  }
  fs.writeFileSync(f, JSON.stringify(alle, null, 1) + '\n');
}
/** Verweise App → Heftseiten, wie sie in den Manifesten stehen müssen: { app: { kompetenz: ['P1.m1 S. 11', …] } } */
function sollVerweise(heft) {
  const { plan } = heftLaden(heft), soll = {};
  for (const s of plan.seiten) for (const a of s.apps) {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', a.app, 'manifest.json'), 'utf8'));
    const k = m.competences.find(c => c.modes.includes(a.modus));
    if (!k) throw new Error(`Seite ${s.nr}: ${a.app} hat keine Kompetenz mit ${a.modus}`);
    const l = ((soll[a.app] = soll[a.app] || {})[k.id] = soll[a.app][k.id] || []), ref = thema(plan.heft, s.modul) + ' S. ' + s.nr;
    if (!l.includes(ref)) l.push(ref);
  }
  return soll;
}
function verweiseSchreiben(heft) {
  const soll = sollVerweise(heft), eigene = 'P' + heftLaden(heft).plan.heft + '.';
  const nr = r => [+r.slice(1, r.indexOf('.')), +r.split('S. ')[1]];
  for (const app of Object.keys(soll)) {
    const f = path.join(ROOT, 'apps', app, 'manifest.json'), text = fs.readFileSync(f, 'utf8'), m = JSON.parse(text);
    let neu = text;
    for (const c of m.competences) {
      // Verweise anderer Hefte bleiben stehen; sortiert nach Heft, dann Seite
      const andere = Object.values(c.hefte || {}).flat().filter(r => !r.startsWith(eigene));
      const refs = andere.concat(soll[app][c.id] || []).sort((a, b) => nr(a)[0] - nr(b)[0] || nr(a)[1] - nr(b)[1]);
      const fmt = o => JSON.stringify(o).replace(/","/g, '", "').replace(/":\[/g, '": [');      // so wie die Manifeste geschrieben sind
      const alt = fmt(c.hefte || {}), jetzt = fmt(refs.length ? { standard: refs } : {});
      const zeile = new RegExp('("id": "' + c.id + '"[^\\n]*"hefte": )' + alt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (!zeile.test(neu)) throw new Error(f + ': Heftverweis der Kompetenz ' + c.id + ' nicht gefunden');
      neu = neu.replace(zeile, (x, a) => a + jetzt);
    }
    if (neu !== text) { JSON.parse(neu); fs.writeFileSync(f, neu); console.log('  Heftverweise neu: ' + path.relative(ROOT, f)); }
  }
}

/* ================================================================ Setzen mit abgen */
/** Setzt das ganze Heft und das ganze Lösungsheft mit abgen: aus/<heft>.pdf und aus/loesungs<heft>.pdf */
async function setzen(heft, abgen, aus) {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pixel-heft-'));
  const r = await ablattBauen(heft, abgen, tmp);
  const liste = { dateien: r.gesamt.map(g => ({ art: g.art, datei: g.art === 'heft' ? heft : 'loesungs' + heft, seiten: g.seiten, pfad: g.pfad })) };
  const html = path.join(abgen, 'apps', 'web', 'dist-html', 'abgen.html');
  if (!fs.existsSync(html)) throw new Error('abgen-HTML-Fassung fehlt: ' + html + ' (in abgen: pnpm build:html)');
  const { chromium } = require(process.env.PW_PATH || 'playwright');
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ergebnis = [], meldungen = [];
  fs.mkdirSync(aus, { recursive: true });
  try {
    for (const d of liste.dateien) {
      const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
      const fehler = []; p.on('pageerror', e => fehler.push(e.message));
      await p.addInitScript(() => { window.__gedruckt = 0; window.print = () => { window.__gedruckt++; }; });
      await p.goto('file://' + html);
      await p.getByLabel('Arbeitsblatt einlesen').setInputFiles(d.pfad);
      await p.getByTestId('zoom').waitFor({ timeout: 30000 });
      await p.waitForTimeout(1500);
      await p.getByRole('button', { name: 'Drucken', exact: true }).click();
      const dlg = p.getByRole('dialog', { name: 'Drucken' });
      await dlg.getByLabel(d.art === 'heft' ? 'Nur Arbeitsblatt' : 'Nur Lösungsblatt').check();
      await p.waitForTimeout(500);
      const warn = await dlg.locator('[role=status] li').allTextContents();
      if (warn.length) meldungen.push(...warn.map(w => d.datei + ': ' + w.replace(/Seite (\d+)/, (m, n) => 'Heftseite ' + d.seiten[n - 1])));
      await dlg.getByRole('button', { name: 'Drucken …' }).click();
      await p.waitForTimeout(300);
      const ok = p.getByRole('button', { name: 'Verstanden' }); if (await ok.count()) await ok.click();
      await p.waitForFunction(() => window.__gedruckt > 0, null, { timeout: 60000 });
      await p.waitForTimeout(500);
      const blaetter = await p.evaluate(() => document.querySelectorAll('#print-root .ab-sheet').length);
      if (blaetter !== d.seiten.length) throw new Error(`${d.pfad}: ${blaetter} Blätter gesetzt, ${d.seiten.length} erwartet`);
      const datei = path.join(aus, d.datei + '.pdf');
      await p.pdf({ path: datei, preferCSSPageSize: true, printBackground: true });
      if (fehler.length) throw new Error(d.pfad + ': ' + fehler.join('; '));
      ergebnis.push({ ...d, pdf: datei });
      await p.close();
    }
  } finally { await b.close(); }
  if (meldungen.length) throw new Error('abgen meldet vor dem Druck:\n  ' + meldungen.join('\n  '));
  fs.rmSync(tmp, { recursive: true, force: true });
  return ergebnis.map(e => ({ datei: path.relative(ROOT, e.pdf), seiten: e.seiten.length }));
}

module.exports = { bildRenderer, pngMasse, svgMasse, dokument, abgenPruefer, heftLaden, AUFGABEN, BILDER, bauen, bildName, bilderBauen, ablattBauen, setzen, sollVerweise, verweiseSchreiben, heftverzeichnis, qrAdresse, loesungsWelt, loesungsBuehne, bildProgramm, zeichner, hatLoesung, zip, thema };

if (require.main === module) {
  const [cmd, heft, a, b2] = process.argv.slice(2);
  (async () => {
    if (cmd === 'bilder') console.log(`  ${await bilderBauen(heft.split(','), a)} Heftbilder in heft/bilder/ (${heft.split(',').join(', ')})`);
    else if (cmd === 'ablatt') { const r = await ablattBauen(heft, a); console.log(`  ${r.dateien.length} .ablatt-Dateien (von abgen angenommen), Lösungsheft: ${r.loesungsseiten.length} Seiten`); }
    else if (cmd === 'setzen') { for (const e of await setzen(heft, a, b2)) console.log(`  ${e.datei}  ${e.seiten} Seiten (von abgen gesetzt)`); }
    else if (cmd === 'verweise') verweiseSchreiben(heft);
    else { console.error('Aufruf: heft.js bilder|ablatt|setzen|verweise <heft> …'); process.exit(2); }
  })().catch(e => { console.error(e.message || e); process.exit(1); });
}
