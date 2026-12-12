/* material.js – Unplugged-Material zu Heft 1 (CODING_LERNAPPS.md 5.12) als PDF nach dist/material/.
   Die Karten und das Raster kommen aus der gebauten App (dist/r3_wiederholung.html), sehen also aus wie dort.
   Aufruf: node tools/heft/material.js [ausgabeordner]   (Vorgabe dist/material) */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'heft', 'material', 'texts.json'), 'utf8'));
const HEFT = JSON.parse(fs.readFileSync(path.join(ROOT, 'heft', 'heft1', 'texts.json'), 'utf8'));
const svgDatei = p => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/<\?xml[^>]*>/, '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const absatz = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n').map(z => '<p>' + z + '</p>').join('');

const R = ['oben', 'unten', 'links', 'rechts'];
/* Karten und Raster werden erst gesammelt, dann mit der App gezeichnet (heft.js bildRenderer) und als Bild eingesetzt */
const BILDER = new Map();
const merke = spec => { const k = JSON.stringify(spec); if (!BILDER.has(k)) BILDER.set(k, { id: 'b' + BILDER.size, spec }); return BILDER.get(k).id; };
const karte = (bloecke, ohneStart = true) => `<img class="karte" data-bild="${merke({ karte: bloecke, ohneStart })}">`;
const start = () => `<img class="karte" data-bild="${merke({ karte: [], ohneStart: false })}">`;
const zahl = n => `<div class="zahl">${n}</div>`;
/** Klammer zum Hineinlegen von Karten, wie die Klammervorlagen im Heft (seiten.js klammerVorlage); n leer = Zahl selbst schreiben */
const SCHLEIFE = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11a8 8 0 0 1 14-5l2 2"/><path d="M20 3v5h-5"/><path d="M20 13a8 8 0 0 1-14 5l-2-2"/><path d="M4 21v-5h5"/></svg>';
const klammer = (n, plaetze) => `<div class="klammer"><div class="kkopf">${SCHLEIFE}<div class="kzahl">${n || ''}</div></div><div class="kinnen">${'<div class="platz"></div>'.repeat(plaetze)}</div></div>`;
const fuss = `<div class="fuss">${esc(T.fuss)}</div>`;

/** Die fünf Dokumente: Dateiname, Format, Seiten (HTML) */
function dokumente() {
  const schneide = (zellen, spalten, h) => `<div class="schnitt" style="grid-template-columns:repeat(${spalten},1fr);grid-auto-rows:${h}mm">${zellen.map(z => '<div>' + z + '</div>').join('')}</div>`;
  const befehle = [
    `<h1>${esc(T['titel.befehlskarten'])}</h1><p class="hinweis">${esc(T['hinweis.befehlskarten'])}</p>` +
      schneide([start(), start(), ...R.flatMap(r => Array(5).fill(karte([{ b: 'gehenach', r }])))], 4, 31) + fuss,
    `<h1>${esc(T['titel.befehlskarten'])}</h1>` +
      schneide([...Array(6).fill(karte([{ b: 'gehe', n: 1 }])), ...Array(5).fill(karte([{ b: 'drehe', r: 'links' }])), ...Array(5).fill(karte([{ b: 'drehe', r: 'rechts' }])), ...Array(4).fill(`<div class="stern">${svgDatei('heft/grafik/stern.svg')}</div>`), ...Array(4).fill(`<div class="pix">${svgDatei('assets/svg/pixel/pixel_laeuft_oben.svg')}</div>`)], 4, 31) + fuss,
    `<h1>${esc(T['titel.zahlen'])}</h1><p class="hinweis">${esc(T['hinweis.zahlen'])}</p>` +
      schneide([2, 3, 4, 5, 2, 3, 4, 5, 2, 3, 4, 5].map(zahl), 6, 26) +
      schneide([klammer('', 4), klammer('', 4), klammer('', 3)], 1, 46) + fuss
  ];
  const welt = { b: 5, h: 5, figur: { x: 1, y: 1, r: 'oben' }, ziele: [[4, 4]] };
  const raster = [`<h1>${esc(T['titel.raster'])}</h1><p>${esc(T['raster.text'])}</p><div class="schritte">${absatz(T['raster.schritte'])}</div>
    <div class="plan"><div class="oben">↑ ${esc(T['raster.oben'])}</div><img class="welt" data-bild="${merke({ welt })}"><div class="start">${esc(T['raster.start'])}</div></div>
    <p class="hinweis">${esc(T['raster.legende'])}</p>${fuss}`,
    `<div class="schild">${esc(T['raster.schild'])}<div class="schildpfeil">↑</div></div>`];
  const rollen = [['programmierer', 'assets/svg/icons/hand.svg'], ['roboter', 'assets/svg/pixel/pixel_laeuft_rechts.svg'], ['pruefer', 'assets/svg/icons/eye.svg']];
  const rollenSeite = `<h1>${esc(T['titel.rollen'])}</h1>` + rollen.map(([k, bild]) =>
    `<div class="rolle"><div class="rbild">${svgDatei(bild)}</div><div><h2>${esc(T['rolle.' + k])}</h2>${absatz(T['rolle.' + k + '.text'])}<p class="klein">${esc(T['rolle.tauschen'])}</p></div></div>`).join('') + fuss;
  const tafel = [
    [start(), karte([{ b: 'gehenach', r: 'oben' }]), karte([{ b: 'gehenach', r: 'unten' }])],
    [karte([{ b: 'gehenach', r: 'links' }]), karte([{ b: 'gehenach', r: 'rechts' }]), karte([{ b: 'gehe', n: 1 }])],
    [karte([{ b: 'drehe', r: 'links' }]), karte([{ b: 'drehe', r: 'rechts' }]), karte([{ b: 'gehenach', r: 'rechts', n: 3 }])],
    [klammer('', 3)],
    [zahl(2), zahl(3), zahl(4), zahl(5)]
  ].map(z => `<div class="tafel">${z.map(x => '<div>' + x + '</div>').join('')}</div>`);
  const W = ['Befehl', 'Programm', 'Reihenfolge', 'Schritt', 'Start', 'Ziel', 'testen', 'Fehler suchen', 'Wiederholung'];
  const bild = { Befehl: karte([{ b: 'gehenach', r: 'rechts' }]), Programm: karte([{ b: 'gehenach', r: 'rechts' }, { b: 'gehenach', r: 'oben' }], false), Start: start(),
    Ziel: `<div class="stern">${svgDatei('heft/grafik/stern.svg')}</div>`, Wiederholung: karte([{ b: 'wiederhole', n: 2, tue: [{ b: 'gehe', n: 1 }] }]) };
  const plakat = `<h1 class="gross">${esc(T['titel.wortspeicher'])}</h1><div class="worte">${W.map(w =>
    `<div class="wort"><h2>${esc(w)}</h2><div class="wbild">${bild[w] || ''}</div><p>${esc(HEFT['w.' + w])}</p></div>`).join('')}</div>${fuss}`;
  return [
    ['befehlskarten', 'A4', befehle],
    ['bodenraster', 'A4', raster],
    ['rollenkarten', 'A4', [rollenSeite]],
    ['tafelkarten', 'A4 landscape', tafel],
    ['wortspeicher_plakat', 'A3', [plakat]]
  ];
}

const SCHRIFT = ['400', '700'].map(g => `@font-face{font-family:"Lernapps Schrift";font-weight:${g};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'assets', 'fonts', 'andika-' + g + '.woff2')).toString('base64')})}`).join('');
const CSS = `
html,body{margin:0;padding:0;background:#fff;overflow:visible!important;height:auto!important}
body{font-family:"Lernapps Schrift",sans-serif;color:#1a1a1a}
.seite{box-sizing:border-box;padding:12mm 12mm 10mm;page-break-after:always;position:relative;overflow:hidden}
.seite:last-child{page-break-after:auto}
h1{font-size:22pt;margin:0 0 3mm}h1.gross{font-size:44pt;text-align:center;margin-bottom:8mm}
h2{font-size:20pt;margin:0 0 2mm}
p{margin:0 0 2mm;font-size:13pt;line-height:1.35}
.hinweis{font-size:11pt;color:#555}.klein{font-size:11pt;color:#555;margin-top:3mm}
.schnitt{display:grid;border-top:0.4mm dashed #999;border-left:0.4mm dashed #999;margin:3mm 0 5mm}
.schnitt>div{border-right:0.4mm dashed #999;border-bottom:0.4mm dashed #999;display:flex;align-items:center;justify-content:center;overflow:hidden}
.karte{height:23mm}.tafel .karte{height:62mm}.wbild .karte{height:20mm}
.klammer{display:flex;background:#a85508;border-radius:4mm;padding:3mm;gap:3mm;height:38mm;box-sizing:border-box}
.kkopf{width:16mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2mm}.kkopf svg{width:10mm;height:10mm}
.kzahl{width:13mm;height:11mm;background:#fff;border-radius:2mm;font-size:22pt;font-weight:700;text-align:center;line-height:11mm;color:#a85508}
.kinnen{background:#fff;border-radius:2.5mm;display:flex;gap:3mm;padding:3mm;align-items:center}
.platz{width:24mm;height:24mm;border:0.5mm dashed #a85508;border-radius:2mm}
.tafel .klammer{height:100mm;border-radius:10mm;padding:7mm;gap:7mm}.tafel .kkopf{width:40mm}.tafel .kkopf svg{width:26mm;height:26mm}
.tafel .kzahl{width:34mm;height:28mm;line-height:28mm;font-size:60pt;border-radius:5mm}.tafel .kinnen{padding:6mm;gap:6mm}.tafel .platz{width:55mm;height:55mm}
.zahl{width:15mm;height:15mm;border-radius:3mm;border:0.6mm solid #1f5fbf;color:#1f5fbf;font-size:30pt;font-weight:700;display:flex;align-items:center;justify-content:center;background:#fff}
.tafel .zahl{width:45mm;height:45mm;border-radius:7mm;font-size:90pt;border-width:1.5mm}
.stern svg,.pix svg{width:22mm;height:22mm}.wbild .stern svg{width:16mm;height:16mm}
.schritte p{font-size:13pt}
.plan{margin:6mm auto 4mm;width:120mm;text-align:center}
.plan .oben,.plan .start{font-size:14pt;font-weight:700;margin:2mm 0}
.plan .welt{width:120mm;height:120mm;display:block}.plan .start{text-align:left}
.schild{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:150pt;font-weight:700;color:#1f5fbf}
.schildpfeil{font-size:200pt;line-height:1}
.rolle{display:flex;gap:8mm;align-items:center;border:0.8mm solid #c9d1d8;border-radius:5mm;padding:6mm;margin:0 0 6mm;height:68mm;box-sizing:border-box}
.rbild svg{width:40mm;height:40mm}.rolle p{font-size:16pt}
.tafel{height:100%;display:flex;align-items:center;justify-content:space-around;flex-wrap:wrap;gap:8mm}
.tafel>div{border:0.4mm dashed #999;padding:6mm;display:flex;align-items:center;justify-content:center}
.worte{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6mm}
.wort{border:0.8mm solid #c9d1d8;border-radius:5mm;padding:6mm;min-height:105mm;box-sizing:border-box}
.wort h2{font-size:30pt;color:#1f5fbf}.wort p{font-size:17pt}.wbild{height:24mm;display:flex;align-items:center;margin:2mm 0 3mm}
.fuss{position:absolute;bottom:4mm;left:12mm;font-size:8pt;color:#888}
`;

const MASSE = { 'A4': [210, 297], 'A4 landscape': [297, 210], 'A3': [297, 420] };

async function material(aus) {
  const docs = dokumente(), urls = {};
  const r = await require('./heft.js').bildRenderer();
  try {
    for (const { id, spec } of BILDER.values()) {
      if (spec.welt) urls[id] = 'data:image/svg+xml;base64,' + Buffer.from(await r.welt(spec.welt)).toString('base64');
      else urls[id] = 'data:image/png;base64,' + (await r.karte({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: spec.karte }] }, spec.ohneStart)).toString('base64');
    }
  } finally { await r.close(); }
  const { chromium } = require(process.env.PW_PATH || 'playwright');
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const fehler = [], ergebnis = [];
  fs.mkdirSync(aus, { recursive: true });
  try {
    for (const [datei, format, seiten] of docs) {
      const [w, h] = MASSE[format];
      const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
      p.on('pageerror', e => fehler.push(datei + ': ' + e.message));
      await p.emulateMedia({ reducedMotion: 'reduce' });
      const html = seiten.map(x => '<div class="seite">' + x + '</div>').join('').replace(/data-bild="(b\d+)"/g, (m, id) => 'src="' + urls[id] + '"');
      await p.setContent(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>${SCHRIFT}@page{size:${w}mm ${h}mm;margin:0}${CSS}.seite{width:${w}mm;height:${h}mm}</style></head><body>${html}</body></html>`);
      await p.waitForFunction(() => [...document.images].every(i => i.complete));
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(300);
      // nichts darf über den Rand einer Seite oder Schnittzelle laufen
      const ueber = await p.evaluate(() => [...document.querySelectorAll('.seite, .schnitt > div, .tafel > div, .wort, .rolle')]
        .filter(e => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2).map(e => e.className + ': ' + e.textContent.trim().slice(0, 40)));
      if (ueber.length) fehler.push(datei + ': Inhalt läuft über – ' + ueber.join(' | '));
      const pdf = path.join(aus, datei + '.pdf');
      await p.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true });
      ergebnis.push({ datei: path.relative(ROOT, pdf), seiten: seiten.length });
      await p.close();
    }
  } finally { await b.close(); }
  if (fehler.length) throw new Error(fehler.join('\n'));
  return ergebnis;
}

module.exports = { material, dokumente, T };

if (require.main === module) {
  material(path.resolve(process.argv[2] || path.join(ROOT, 'dist', 'material')))
    .then(r => r.forEach(e => console.log(`  ${e.datei}  ${e.seiten} Seite(n)`)))
    .catch(e => { console.error(e.message || e); process.exit(1); });
}
