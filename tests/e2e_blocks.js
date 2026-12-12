/* E2E-Test des Blockeditors (core/components/blocks.js), Auftrag 4: node tests/e2e_blocks.js [--shots] [--webkit]
   Abnahme: Jede Aufgabe (Aufgabenarten aus Auftrag 5, r1_wege) lässt sich nur durch Antippen (Touch) und nur durch Ziehen lösen;
   Tastaturbedienung; Rückgängig; Lückenprogramm; Aufleuchten im Takt des Interpreters. Dazu Felder, Papierkorb mit Rückfrage,
   Höchstzahl, feste Blöcke, Vorlesen, Layout in vier Formaten (dazu Handy) mit Zielen ≥ 44 px und Schrift ≥ 20 px. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, main } = require('./e2e_lib.js');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { handy: [390, 800], tablet_hoch: [768, 1024], tablet_quer: [1024, 768], tafel: [1920, 1080] };

function seite(tmp) {
  const font = w => fs.readFileSync(path.join(ROOT, 'assets', 'fonts', `andika-${w}.woff2`)).toString('base64');
  const data = { manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
  for (const f of fs.readdirSync(path.join(ROOT, 'assets', 'svg', 'icons'))) data.assets.icons[f.replace('.svg', '')] = fs.readFileSync(path.join(ROOT, 'assets', 'svg', 'icons', f), 'utf8');
  const css = ['core.css', 'components/grid.css', 'components/blocks.css'].map(f => fs.readFileSync(path.join(ROOT, 'core', f), 'utf8')).join('\n');
  const js = ['base.js', 'rng.js', 'numpad.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/grid.js', 'components/blocks.js']
    .map(f => '<script>' + fs.readFileSync(path.join(ROOT, 'core', f), 'utf8') + '</script>').join('\n');
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
@font-face{ font-family:"Lernapps Schrift"; font-weight:400; src:url(data:font/woff2;base64,${font(400)}) format("woff2"); }
@font-face{ font-family:"Lernapps Schrift"; font-weight:700; src:url(data:font/woff2;base64,${font(700)}) format("woff2"); }
${css}
body{ overflow:auto; } main{ padding:12px; max-width:60rem; margin:0 auto; }
</style>
<script>window.LA_DATA = ${JSON.stringify(data)};</script>
${js}
</head><body><main id="m"></main></body></html>`;
  const f = path.join(tmp, 'blocks.html');
  fs.writeFileSync(f, html);
  return 'file://' + f;
}

/* Aufgaben wie in r1_wege (Auftrag 5): Palette, Welt, Lösung als Folge von Palettenplätzen. Das Ziel ergibt sich aus der Lösung. */
const PFEILE = ['oben', 'rechts', 'unten', 'links'].map(r => ({ b: 'gehenach', r }));
const SICHT = [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }, { b: 'drehe', r: 'rechts' }];
const AUFGABEN = [
  { name: 'Stufe 1: Pfeile, bis 4 Befehle', palette: PFEILE, maxBloecke: 4, welt: { b: 5, h: 5, figur: { x: 1, y: 1, r: 'oben' } }, loesung: [1, 1, 0] },
  { name: 'Stufe 2: Pfeile mit Hindernissen', palette: PFEILE, maxBloecke: 8, welt: { b: 6, h: 6, figur: { x: 1, y: 1, r: 'oben' }, waende: [[1, 1, 2, 1], [3, 3, 4, 3]] }, loesung: [0, 0, 1, 1, 0, 1, 2, 1] },
  { name: 'Stufe 3: Sicht der Figur', palette: SICHT, maxBloecke: 6, welt: { b: 5, h: 5, figur: { x: 2, y: 1, r: 'oben' } }, loesung: [0, 0, 2, 0, 0] },
  { name: 'Stufe 4: beliebige Blickrichtung', palette: SICHT, maxBloecke: 10, welt: { b: 6, h: 6, figur: { x: 5, y: 2, r: 'links' } }, loesung: [2, 0, 0, 1, 0, 0, 0, 1, 0] },
  { name: 'Sammle alles ein', palette: PFEILE, maxBloecke: 8, welt: { b: 5, h: 5, figur: { x: 1, y: 3, r: 'oben' }, dinge: [{ x: 2, y: 3 }, { x: 3, y: 4, art: 'beere' }, { x: 4, y: 4, art: 'muenze' }] }, loesung: [1, 1, 0, 1], sammeln: true }
];

async function run(browser, name, tmp) {
  const URL0 = seite(tmp);
  const fehler = [];
  const ctxT = await newContext(browser, { hasTouch: true, viewport: { width: 1024, height: 768 } });
  const touch = await newPage(ctxT);
  touch.on('pageerror', e => fehler.push(e.message));
  await touch.goto(URL0);
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  page.on('pageerror', e => fehler.push(e.message));
  await page.goto(URL0);

  const starte = (p, programm, opts) => p.evaluate(([programm, opts]) => {
    const m = document.getElementById('m'); m.replaceChildren();
    document.querySelectorAll('.bl-overlay').forEach(o => o.remove());
    window.AEND = 0;
    window.ED = LA.Blocks.editor(m, programm, Object.assign({}, opts, { onChange: () => { window.AEND++; } }));
  }, [programm, opts || {}]);
  const prog = p => p.evaluate(() => ED.programm());
  const geloest = (p, a) => p.evaluate(([w, ziel, sammeln]) => {
    const s = LA.Grid.simulate(Object.assign({}, w, ziel ? { ziele: [ziel] } : {}), ED.programm());
    return sammeln ? s.alleDinge : s.amZiel;
  }, [a.welt, a.ziel, a.sammeln]);
  const letzteStelle = '.bl-skript[data-skript="0"] > .bl-liste > .bl-stelle:last-child';
  const mitte = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  /** Ziehen mit der Maus (Pointer Events): erst anheben, dann das Ziel neu messen (die Einfügestellen gehen auf), dann ablegen. */
  const ziehe = async (p, von, nach) => {
    const [x, y] = await mitte(p, von);
    await p.mouse.move(x, y); await p.mouse.down();
    await p.mouse.move(x + 12, y + 12, { steps: 3 });
    const [zx, zy] = typeof nach === 'string' ? await mitte(p, nach) : nach;
    await p.mouse.move(zx, zy, { steps: 6 });
    const vorschau = await p.evaluate(() => { const v = document.querySelector('.is-vorschau'); return v ? (v.dataset.stelle || v.className) : null; });
    await p.mouse.up();
    return vorschau;
  };

  for (const a of AUFGABEN) {
    a.ziel = await page.evaluate(([w, l, pal]) => {
      const s = LA.Grid.simulate(w, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: l.map(i => pal[i]) }] });
      return [s.zustand.figur.x, s.zustand.figur.y];
    }, [a.welt, a.loesung, a.palette]);
  }

  section('Aufgaben nur durch Antippen lösen (Touch)');
  for (const a of AUFGABEN) {
    await starte(touch, null, { layout: 'streifen', palette: a.palette, maxBloecke: a.maxBloecke });
    for (const i of a.loesung) {
      await touch.tap(`.bl-vorlage[data-v="${i}"]`);
      await touch.tap(letzteStelle);
    }
    ok(await geloest(touch, a), a.name + ': gelöst durch Antippen');
    eq((await prog(touch)).skripte[0].tue, a.loesung.map(i => a.palette[i]), a.name + ': Programm wie gelegt');
  }

  section('Aufgaben nur durch Ziehen lösen (Maus, Pointer Events)');
  for (const a of AUFGABEN) {
    await starte(page, null, { layout: 'streifen', palette: a.palette, maxBloecke: a.maxBloecke });
    let vs = 0;
    for (const i of a.loesung) if (await ziehe(page, `.bl-vorlage[data-v="${i}"]`, letzteStelle)) vs++;
    ok(await geloest(page, a), a.name + ': gelöst durch Ziehen');
    eq(vs, a.loesung.length, a.name + ': Einrast-Vorschau bei jedem Ablegen');
  }

  section('Ziehen mit dem Finger (Touch-Ereignisse, nur Chromium: Tablet)');
  if (name === 'Chromium') {
    const cdp = await ctxT.newCDPSession(touch);
    const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    /** Finger auf „von“, kurz anziehen, dann zum (neu gemessenen) Ziel und loslassen – wie auf dem iPad. */
    const finger = async (von, nach, quer) => {
      const [x0, y0] = await mitte(touch, von);
      await tp('touchStart', x0, y0);
      for (let i = 1; i <= 4; i++) await tp('touchMove', x0 + (quer ? i * 4 : i), y0 + (quer ? 0 : i * 4));     // quer: waagerecht anziehen
      const [x1, y1] = await mitte(touch, nach);
      const xa = x0 + (quer ? 16 : 4), ya = y0 + (quer ? 0 : 16);
      for (let i = 1; i <= 8; i++) await tp('touchMove', xa + (x1 - xa) * i / 8, ya + (y1 - ya) * i / 8);
      await tp('touchEnd');
    };
    await touch.evaluate(() => { document.body.style.minHeight = '3000px'; });       // die Seite könnte rollen: der Finger soll trotzdem ziehen
    for (const karten of [false, true]) {
      await starte(touch, null, { layout: 'streifen', palette: SICHT, karten });
      for (const i of [1, 0, 0]) await finger(`.bl-vorlage[data-v="${i}"]`, letzteStelle);
      eq((await prog(touch)).skripte[0].tue, [SICHT[1], SICHT[0], SICHT[0]], (karten ? 'Karten' : 'Blöcke') + ': mit dem Finger aus der Palette gezogen');
      eq(await touch.evaluate(() => scrollY), 0, (karten ? 'Karten' : 'Blöcke') + ': die Seite ist dabei nicht gerollt');
      await finger('.bl-block[data-pfad="0.tue.0"]', '.bl-liste > .bl-stelle:last-child', true);           // waagerecht ans Ende ziehen
      eq((await prog(touch)).skripte[0].tue, [SICHT[0], SICHT[0], SICHT[1]], (karten ? 'Karten' : 'Blöcke') + ': gelegte Karte mit dem Finger waagerecht umgestellt');
      await finger('.bl-block[data-pfad="0.tue.2"]', '.bl-palette');
      eq((await prog(touch)).skripte[0].tue.length, 2, (karten ? 'Karten' : 'Blöcke') + ': mit dem Finger in die Palette gezogen = weggeworfen');
    }
    await touch.evaluate(() => { document.body.style.minHeight = ''; scrollTo(0, 0); });
    await cdp.detach();
  }

  section('Stapel: Klammerblock, Umstellen und Felder, beide Wege');
  {
    // Ziel: wiederhole 4-mal [gehe 2, drehe rechts] – Quadrat mit Malspur
    const soll = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'wiederhole', n: 4, tue: [{ b: 'gehe', n: 2 }, { b: 'drehe', r: 'rechts' }] }] }] };
    const pal = ['gehe', 'drehe', 'wiederhole'];
    // Antippen
    await starte(touch, null, { layout: 'stapel', palette: pal });
    await touch.tap('.bl-vorlage[data-v="2"]'); await touch.tap(letzteStelle);
    await touch.tap('.bl-vorlage[data-v="0"]'); await touch.tap('.bl-innen .bl-stelle');
    await touch.tap('.bl-vorlage[data-v="1"]'); await touch.tap('.bl-innen .bl-stelle >> nth=1');
    await touch.tap('[data-key="f:0.tue.0:n"]');
    for (const z of ['4', 'OK']) await touch.tap(`.bl-overlay .np-key >> text="${z}"`);
    await touch.tap('[data-key="f:0.tue.0.tue.0:n"]');
    for (const z of ['2', 'OK']) await touch.tap(`.bl-overlay .np-key >> text="${z}"`);
    await touch.tap('[data-key="f:0.tue.0.tue.1:r"]');
    await touch.tap('.bl-overlay .bl-w[data-wert=\'"rechts"\']');
    eq(await prog(touch), soll, 'Antippen: Klammerblock gefüllt, Zahl über den Ziffernblock, Richtung über Auswahlknöpfe');
    // Umstellen durch Antippen: Block antippen, dann Stelle
    await touch.tap('.bl-block[data-pfad="0.tue.0.tue.1"] .bl-sym');
    await touch.tap('.bl-innen .bl-stelle >> nth=0');
    eq((await prog(touch)).skripte[0].tue[0].tue.map(b => b.b), ['drehe', 'gehe'], 'Antippen: Block umstellen');
    // Ziehen
    await starte(page, null, { layout: 'stapel', palette: pal });
    await ziehe(page, '.bl-vorlage[data-v="2"]', letzteStelle);
    await ziehe(page, '.bl-vorlage[data-v="0"]', '.bl-innen .bl-stelle');
    await ziehe(page, '.bl-vorlage[data-v="1"]', '.bl-innen .bl-stelle >> nth=1');
    await page.click('[data-key="f:0.tue.0:n"]'); await page.click('.bl-overlay .np-key >> text="4"'); await page.click('.bl-overlay .np-key >> text="OK"');
    await page.click('[data-key="f:0.tue.0.tue.0:n"]'); await page.click('.bl-overlay .np-key >> text="2"'); await page.click('.bl-overlay .np-key >> text="OK"');
    await page.click('[data-key="f:0.tue.0.tue.1:r"]'); await page.click('.bl-overlay .bl-w[data-wert=\'"rechts"\']');
    eq(await prog(page), soll, 'Ziehen: Klammerblock gefüllt');
    await ziehe(page, '.bl-block[data-pfad="0.tue.0.tue.1"] .bl-sym', '.bl-innen .bl-stelle >> nth=0');
    eq((await prog(page)).skripte[0].tue[0].tue.map(b => b.b), ['drehe', 'gehe'], 'Ziehen: Block umstellen');
    await ziehe(page, '.bl-block[data-pfad="0.tue.0.tue.0"] .bl-sym', letzteStelle);
    eq((await prog(page)).skripte[0].tue.map(b => b.b), ['wiederhole', 'drehe'], 'Ziehen: aus der Klammer heraus');
    await ziehe(page, '.bl-block[data-pfad="0.tue.1"] .bl-sym', '.bl-palette');
    eq((await prog(page)).skripte[0].tue.map(b => b.b), ['wiederhole'], 'Ziehen auf die Palette wirft weg');
    await ziehe(page, '.bl-block[data-pfad="0.tue.0.tue.0"] .bl-sym', [5, 5]);
    eq((await prog(page)).skripte[0].tue[0].tue.length, 1, 'Ablegen ins Leere: nichts ändert sich');
    // Text über die Gerätetastatur, höchstens 40 Zeichen
    await starte(page, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'sage', text: 'Hallo!' }] }] }, { layout: 'stapel', palette: ['sage'] });
    await page.click('[data-key="f:0.tue.0:text"]');
    await page.fill('.bl-eingabe', 'Ich bin Pixel und gehe jetzt ganz schnell nach Hause!');
    await page.keyboard.press('Enter');
    eq((await prog(page)).skripte[0].tue[0].text, 'Ich bin Pixel und gehe jetzt ganz schnel', 'Text über die Tastatur, höchstens 40 Zeichen');
    // Bedingung als Auswahl
    await starte(page, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [], sonst: [] }] }] }, { layout: 'stapel', palette: ['falls_sonst', 'gehe'] });
    await page.click('[data-key="f:0.tue.0:bed"]');
    eq(await page.locator('.bl-overlay .bl-w').allTextContents(), ['das Feld vorn frei ist', 'das Feld links frei ist', 'das Feld rechts frei ist', 'ich den Rand berühre', 'die Münze Kopf zeigt'], 'Bedingungen als große Auswahlknöpfe');
    await page.click('.bl-overlay .bl-w >> nth=3');
    eq((await prog(page)).skripte[0].tue[0].bed, { t: 'beruehrt', was: 'rand' }, 'Bedingung gewählt');
    eq(await page.locator('.bl-sonst').count(), 1, 'falls … sonst zeigt den Sonst-Teil');
  }

  section('Programmteile, Namen, Wert-Chips, Bedingungsfelder (Auftrag 15, Studio ab Stufe 3)');
  {
    const wahl = [{ typ: 'start' }, { typ: 'angetippt' }, { typ: 'knopf', name: 'Los' }, { typ: 'taste', richtung: 'oben' }];
    const opts = { layout: 'stapel', stufe: 6, kategorien: true, ereignisWahl: wahl, skriptNeu: true, bedFelder: ['n', 'text'],
      bedingungen: [{ t: 'zaehler', z: 'Punkte', op: '=', n: 0 }, { t: 'zaehler', z: 'Punkte', op: '>', n: 0 }, { t: 'antwort', text: '' }, { t: 'beruehrt', was: 'figur' }] };
    await touch.evaluate(() => LA.Blocks.figurNamen({ f2: 'Katze' }));
    await starte(touch, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'setze', z: 'Punkte', n: 0 }] }] }, opts);
    await touch.evaluate(() => {   // Namen und Werte wie im Studio
      ED.o.namen = feld => (feld === 'z' ? ['Punkte', 'Leben'] : feld === 'feld' ? ['Anzeige'] : []);
      ED.o.werte = (feld, b, art) => [{ z: 'Punkte' }, { z: 'Leben' }].concat(art === 'wert' ? [{ zufall: [1, 6] }] : []);
    });
    eq(await touch.locator('.bl-skript-weg').count(), 0, 'ein Programmteil: kein Papierkorb am Teil');
    await touch.tap('.bl-skript-neu');
    eq(await touch.locator('.bl-overlay .bl-w').allTextContents(), ['Wenn Start gedrückt', 'Wenn ich angetippt werde', 'Wenn Knopf Los gedrückt', 'Wenn Pfeiltaste oben gedrückt'], 'neuer Teil: Ereignisse zur Wahl');
    await touch.tap('.bl-overlay .bl-w >> nth=2');
    eq((await prog(touch)).skripte.map(s => s.wenn), [{ typ: 'start' }, { typ: 'knopf', name: 'Los' }], 'neuer Programmteil „Wenn Knopf Los gedrückt“');
    eq(await touch.locator('.bl-skript-weg').count(), 2, 'Papierkorb an jedem Teil');
    // Block in den neuen Teil: ändere Punkte um Zufall
    await touch.tap('.bl-reiter-k[data-kat="zaehler"]');
    await touch.tap('.bl-vorlage[data-b="aendere"]');
    await touch.tap('.bl-skript[data-skript="1"] .bl-stelle');
    await touch.tap('[data-key="f:1.tue.0:n"]');
    eq(await touch.locator('.bl-overlay .bl-chip').allTextContents(), ['Punkte', 'Leben', 'Zufall 1 bis 6'], 'Zahlenfeld: Chips Zähler und Zufall');
    await touch.tap('.bl-overlay .bl-chip >> nth=2');
    eq((await prog(touch)).skripte[1].tue[0], { b: 'aendere', z: 'Punkte', n: { zufall: [1, 6] } }, 'Zufall gewählt');
    await touch.tap('[data-key="f:1.tue.0:z"]');
    eq(await touch.locator('.bl-overlay .bl-chip').allTextContents(), ['Punkte', 'Leben'], 'Namensfeld: bekannte Zähler');
    await touch.tap('.bl-overlay .bl-chip >> text="Leben"');
    eq((await prog(touch)).skripte[1].tue[0].z, 'Leben', 'Zähler gewählt');
    await touch.tap('[data-key="f:1.tue.0:z"]');
    await touch.fill('.bl-overlay .bl-eingabe', 'Sterne');
    await touch.tap('.bl-overlay .bl-ja');
    eq((await prog(touch)).skripte[1].tue[0].z, 'Sterne', 'neuer Name über die Tastatur');
    // setze Text von … auf Zähler
    await touch.tap('.bl-reiter-k[data-kat="app"]');
    await touch.tap('.bl-vorlage[data-b="setzetext"]');
    await touch.tap('.bl-skript[data-skript="1"] .bl-stelle >> nth=1');
    await touch.tap('[data-key="f:1.tue.1:text"]');
    eq(await touch.locator('.bl-overlay .bl-chip').allTextContents(), ['Punkte', 'Leben'], 'Textfeld: nur Zähler als Chips');
    await touch.tap('.bl-overlay .bl-chip >> nth=0');
    eq((await prog(touch)).skripte[1].tue[1], { b: 'setzetext', feld: 'Anzeige', text: { z: 'Punkte' } }, 'Text auf Zähler gesetzt');
    eq(await touch.locator('[data-key="f:1.tue.1:text"]').textContent(), 'Punkte', 'Anzeige des Zählers');
    // Bedingung mit Feld: Punkte > n, Antwort ist „…“
    await touch.tap('.bl-reiter-k[data-kat="entscheidung"]');
    await touch.tap('.bl-vorlage[data-b="falls"]');
    await touch.tap('.bl-skript[data-skript="0"] .bl-stelle >> nth=1');
    await touch.tap('[data-key="f:0.tue.1:bed"]');
    eq(await touch.locator('.bl-overlay .bl-w').allTextContents(), ['Punkte gleich 0 ist', 'Punkte größer als 0 ist', 'die Antwort „“ ist', 'ich eine Figur berühre'], 'Bedingungen aus der Liste der App');
    await touch.tap('.bl-overlay .bl-w >> nth=1');
    for (const z of ['5', 'OK']) await touch.tap(`.bl-overlay .np-key >> text="${z}"`);
    eq((await prog(touch)).skripte[0].tue[1].bed, { t: 'zaehler', z: 'Punkte', op: '>', n: 5 }, 'nach der Bedingung die Zahl');
    await touch.tap('[data-key="f:0.tue.1:bed"]');
    eq(await touch.locator('.bl-overlay .bl-w[aria-pressed="true"]').textContent(), 'Punkte größer als 0 ist', 'gleiche Art ist gewählt');
    await touch.tap('.bl-overlay .bl-w >> nth=2');
    await touch.fill('.bl-overlay .bl-eingabe', 'Pixel');
    await touch.keyboard.press('Enter');
    eq((await prog(touch)).skripte[0].tue[1].bed, { t: 'antwort', text: 'Pixel' }, 'Antwort-Bedingung mit Text');
    // Teil wegwerfen: mit Blöcken nach Rückfrage
    await touch.tap('.bl-skript[data-skript="1"] .bl-skript-weg');
    ok(await touch.locator('.bl-overlay .bl-ja').isVisible(), 'Rückfrage vor dem Wegwerfen');
    await touch.tap('.bl-overlay .bl-ja');
    eq((await prog(touch)).skripte.length, 1, 'Programmteil weg');
    eq(await touch.locator('.bl-skript-weg').count(), 0, 'letzter Teil bleibt');
    await touch.tap('.bl-rueck');
    eq((await prog(touch)).skripte.length, 2, 'Rückgängig holt den Teil zurück');
    // Mindestgrößen der neuen Ziele
    const kl = await touch.evaluate(() => [...document.querySelectorAll('.bl-skript-neu, .bl-skript-weg')].map(e => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)));
    ok(kl.every(x => x >= 44), 'Knöpfe der Programmteile ≥ 44 px: ' + kl.join(', '));
    await touch.evaluate(() => LA.Blocks.figurNamen({}));
  }

  section('Lückenprogramm');
  {
    const loesung = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehenach', r: 'oben' }, { b: 'gehenach', r: 'rechts' }, { b: 'gehenach', r: 'rechts' }, { b: 'gehenach', r: 'oben' }] }] };
    const opts = { layout: 'streifen', palette: PFEILE, luecken: [[0, 'tue', 1], [0, 'tue', 3]] };
    for (const [p, weg] of [[touch, 'Antippen'], [page, 'Ziehen']]) {
      await starte(p, loesung, opts);
      eq([await p.locator('.bl-luecke').count(), await p.locator('.bl-stelle').count(), await p.locator('.bl-programm button.bl-feld').count()], [2, 0, 0], weg + ': zwei Lücken, keine freien Stellen, vorgegebene Werte fest');
      if (p === touch) {
        await p.tap('.bl-vorlage[data-v="1"]'); await p.tap('.bl-luecke >> nth=0');
        await p.tap('.bl-vorlage[data-v="0"]'); await p.tap('.bl-luecke >> nth=0');
      } else {
        await ziehe(p, '.bl-vorlage[data-v="1"]', '.bl-luecke >> nth=0');
        await ziehe(p, '.bl-vorlage[data-v="0"]', '.bl-luecke >> nth=0');
      }
      eq([await prog(p), await p.evaluate(() => ED.offen())], [loesung, 0], weg + ': Lücken gefüllt, Programm vollständig');
      // vorgegebene Blöcke lassen sich nicht bewegen
      if (p === touch) { await p.tap('.bl-block[data-pfad="0.tue.0"]'); ok(!(await p.locator('.bl.is-hand').count()), 'Antippen: vorgegebener Block bleibt liegen'); }
      else { await ziehe(p, '.bl-block[data-pfad="0.tue.0"]', '.bl-palette'); eq(await prog(p), loesung, 'Ziehen: vorgegebener Block bleibt liegen'); }
    }
    // Lücke tauschen: gefüllte Lücke mit anderem Block antippen
    await touch.tap('.bl-vorlage[data-v="3"]'); await touch.tap('.bl-luecke-voll >> nth=0');
    eq((await prog(touch)).skripte[0].tue[1], { b: 'gehenach', r: 'links' }, 'gefüllte Lücke: anderer Block tauscht');
  }

  section('Tastatur');
  {
    const a = AUFGABEN[2];
    await starte(page, null, { layout: 'streifen', palette: a.palette, maxBloecke: a.maxBloecke });
    await page.focus('.bl-vorlage[tabindex="0"]');
    for (const i of a.loesung) {
      await page.keyboard.press('Home');
      for (let k = 0; k < i; k++) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');                    // aufnehmen: Marke springt ans Ende des Programms
      await page.keyboard.press('Enter');                    // absetzen
    }
    ok(await geloest(page, a), 'Aufgabe nur mit der Tastatur gelöst');
    eq(await page.evaluate(() => document.activeElement.dataset.key), 'b:0.tue.' + (a.loesung.length - 1), 'Marke steht auf dem zuletzt abgesetzten Block');
    // Feld: Pfeil zum Zahlenfeld, Eingabetaste öffnet den Ziffernblock, Ziffer tippen, Eingabetaste
    await page.focus('[data-key="b:0.tue.0"]');
    await page.keyboard.press('ArrowRight');
    eq(await page.evaluate(() => document.activeElement.dataset.key), 'f:0.tue.0:n', 'Pfeiltaste führt zum Zahlenfeld');
    await page.keyboard.press('Enter'); await page.keyboard.press('3'); await page.keyboard.press('Enter');
    eq((await prog(page)).skripte[0].tue[0], { b: 'gehe', n: 3 }, 'Zahl über die Tastatur');
    eq(await page.evaluate(() => document.activeElement.dataset.key), 'f:0.tue.0:n', 'Fokus kehrt zum Feld zurück');
    // Verschieben: Block aufnehmen, mit Pfeilen zur Stelle, absetzen
    await page.focus('[data-key="b:0.tue.2"]');
    await page.keyboard.press('Enter');
    ok(await page.locator('.bl-block.is-gehalten').count() === 1, 'Eingabetaste nimmt den Block auf');
    await page.focus('[data-key="s:0.tue.0"]');
    await page.keyboard.press('Enter');
    eq((await prog(page)).skripte[0].tue[0], { b: 'drehe', r: 'rechts' }, 'Eingabetaste setzt an der Marke ab');
    const n0 = (await prog(page)).skripte[0].tue.length;
    await page.focus('[data-key="b:0.tue.0"]');
    await page.keyboard.press('Delete');
    eq((await prog(page)).skripte[0].tue.length, n0 - 1, 'Entf wirft den Block weg');
    await page.keyboard.press('Control+z');
    eq((await prog(page)).skripte[0].tue.length, n0, 'Strg+Z holt ihn zurück');
    await page.keyboard.press('Control+y');
    eq((await prog(page)).skripte[0].tue.length, n0 - 1, 'Strg+Y wiederholt');
    // Escape legt zurück
    await page.focus('.bl-vorlage[data-v="0"]'); await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
    eq(await page.locator('.bl.is-hand').count(), 0, 'Escape: nichts mehr in der Hand');
    // Lücke mit der Tastatur
    await starte(page, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }] }] }, { layout: 'streifen', palette: SICHT, luecken: [[0, 'tue', 1]] });
    await page.focus('.bl-vorlage[tabindex="0"]'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    eq(await page.evaluate(() => document.activeElement.dataset.key), 'l:0.tue.1', 'Marke springt zur Lücke');
    await page.keyboard.press('Enter');
    eq((await prog(page)).skripte[0].tue[1], { b: 'drehe', r: 'rechts' }, 'Lücke mit der Tastatur gefüllt');
  }

  section('Rückgängig, Wiederholen, Papierkorb');
  {
    await starte(touch, null, { layout: 'stapel', palette: SICHT });
    for (const i of [0, 1]) { await touch.tap(`.bl-vorlage[data-v="${i}"]`); await touch.tap(letzteStelle); }
    eq(await touch.locator('.bl-rueck').isDisabled(), false, 'Rückgängig ist an');
    await touch.tap('.bl-rueck');
    eq((await prog(touch)).skripte[0].tue.length, 1, 'Rückgängig nimmt den letzten Schritt zurück');
    await touch.tap('.bl-wieder');
    eq((await prog(touch)).skripte[0].tue.length, 2, 'Wiederholen');
    eq(await touch.locator('.bl-wieder').isDisabled(), true, 'danach ist Wiederholen aus');
    await touch.tap('.bl-weg');
    eq([(await prog(touch)).skripte[0].tue.length, await touch.locator('.bl-overlay').count()], [0, 0], 'zwei Blöcke: Papierkorb ohne Rückfrage');
    await touch.tap('.bl-rueck');
    await touch.tap('.bl-vorlage[data-v="2"]'); await touch.tap(letzteStelle);
    await touch.tap('.bl-weg');
    eq(await touch.locator('.bl-overlay .bl-frage').textContent(), '3 Blöcke wegwerfen?', 'ab drei Blöcken: Rückfrage');
    await touch.tap('.bl-overlay .bl-nein');
    eq((await prog(touch)).skripte[0].tue.length, 3, 'Nein: alles bleibt');
    await touch.tap('.bl-weg'); await touch.tap('.bl-overlay .bl-ja');
    eq((await prog(touch)).skripte[0].tue.length, 0, 'Ja: Programm leer');
    await touch.tap('.bl-rueck');
    eq((await prog(touch)).skripte[0].tue.length, 3, 'auch das lässt sich rückgängig machen');
    // einzelner Block in der Hand → Papierkorb wirft nur ihn weg
    await touch.tap('.bl-block[data-pfad="0.tue.1"] .bl-sym'); await touch.tap('.bl-weg');
    eq((await prog(touch)).skripte[0].tue.map(b => b.b), ['gehe', 'drehe'], 'Block in der Hand: Papierkorb nimmt nur ihn');
    // Ziehen auf den Papierkorb, Klammer mit Inhalt → Rückfrage
    await starte(page, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'wiederhole', n: 2, tue: [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }] }] }] }, { layout: 'stapel', palette: ['gehe', 'drehe', 'wiederhole'] });
    const vs = await ziehe(page, '.bl-block[data-pfad="0.tue.0"] > .bl-kopf .bl-sym', '.bl-weg');
    ok(/bl-weg/.test(vs || ''), 'Papierkorb zeigt beim Darüberziehen die Vorschau');
    eq(await page.locator('.bl-overlay .bl-frage').textContent(), '3 Blöcke wegwerfen?', 'Klammer mit zwei Blöcken: Rückfrage');
    await page.keyboard.press('Escape');
    eq((await prog(page)).skripte[0].tue.length, 1, 'Escape: bleibt');
    eq(await page.evaluate(() => AEND), 0, 'ohne Änderung keine Meldung an die App');
  }

  section('Palette, Höchstzahl, feste Blöcke, unbekannte Blöcke, nur lesen, Vorlesen');
  {
    await starte(touch, null, { layout: 'streifen', palette: PFEILE, maxBloecke: 2 });
    for (const i of [0, 1]) { await touch.tap(`.bl-vorlage[data-v="${i}"]`); await touch.tap(letzteStelle); }
    eq(await touch.locator('.bl-info').textContent(), '2 von 2 Blöcken', 'Anzeige „2 von 2 Blöcken“');
    eq(await touch.locator('.bl-vorlage[aria-disabled="true"]').count(), 4, 'Palette aus, wenn voll');
    await touch.tap('.bl-vorlage[data-v="2"]', { force: true });
    eq([await touch.locator('.bl.is-hand').count(), await touch.locator('.bl-info').textContent()], [0, 'Mehr Blöcke passen nicht. 2 von 2 Blöcken'], 'voll: freundlicher Hinweis');
    await starte(page, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 1 }, { b: 'fliege', hoch: 2 }] }] }, { layout: 'stapel', palette: SICHT, fest: [[0, 'tue', 0]] });
    eq([await page.locator('.bl-block.is-fest .bl-schloss').count(), await page.locator('.bl-block[data-kat="unbekannt"]').textContent()], [1, 'unbekannter Block'], 'fester Block mit Schloss, unbekannter Block grau');
    await ziehe(page, '.bl-block.is-fest', '.bl-palette');
    eq((await prog(page)).skripte[0].tue.length, 2, 'fester Block lässt sich nicht wegziehen');
    await page.click('.bl-vorlesen');
    eq(await page.evaluate(() => ED.gelesen), 'Wenn Start gedrückt: gehe 1 Schritt. unbekannter Block.', 'Vorlesen: ganzes Programm');
    await page.click('.bl-vorlage[data-v="2"]'); await page.click('.bl-vorlesen');
    eq(await page.evaluate(() => ED.gelesen), 'drehe dich nach rechts', 'Vorlesen: Block aus der Palette in der Hand');
    await page.click('.bl-block[data-pfad="0.tue.1"]'); await page.click('.bl-vorlesen');
    eq(await page.evaluate(() => ED.gelesen), 'unbekannter Block', 'Vorlesen: Block aus dem Programm in der Hand');
    await starte(page, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 1 }] }] }, { layout: 'stapel', readonly: true });
    eq([await page.locator('.bl-palette').count(), await page.locator('.bl-programm button').count(), await page.locator('.bl-leiste button').count()], [0, 0, 1], 'nur lesen: keine Palette, keine Felder, nur Vorlesen');
  }

  section('Kartenansicht (Befehlskarten wie im Heft)');
  {
    await starte(touch, null, { layout: 'streifen', palette: SICHT, karten: true });
    await touch.tap('.bl-vorlage[data-v="1"]'); await touch.tap(letzteStelle);
    await touch.tap('.bl-vorlage[data-v="0"]'); await touch.tap(letzteStelle);
    eq((await prog(touch)).skripte[0].tue, [{ b: 'drehe', r: 'links' }, { b: 'gehe', n: 1 }], 'Karten legen wie Blöcke');
    eq(await touch.evaluate(() => [...document.querySelectorAll('.bl-t')].filter(e => e.offsetParent).length), 0, 'keine Wörter sichtbar');
    eq(await touch.locator('.bl-programm button.bl-feld').count(), 0, 'Werte gelegter Karten sind fest');
    eq(await touch.locator('.bl-programm .bl-block').evaluateAll(els => els.map(e => [e.getAttribute('aria-label'), e.title])),
      [['drehe dich nach links', 'drehe dich nach links'], ['gehe 1 Schritt', 'gehe 1 Schritt']], 'Wortlaut in aria-label und title');
    eq(await touch.locator('.bl-ereignis').getAttribute('aria-label'), 'Wenn Start gedrückt', 'Startkarte benannt');
    const g = await touch.locator('.bl-programm .bl-block').first().boundingBox();
    ok(g.width >= 48 && g.height >= 48, 'Karte groß genug zum Tippen');
    // Klammer als Karte: die Stelle am Ende des Schleifeninhalts liegt ganz in der Klammer (nicht unter der Stelle hinter der Klammer)
    await starte(touch, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'wiederhole', n: 3, tue: [{ b: 'gehe', n: 1 }] }] }] }, { layout: 'streifen', palette: SICHT.concat(['wiederhole']), karten: true });
    await touch.tap('.bl-vorlage[data-v="1"]');
    const frei = await touch.evaluate(() => [...document.querySelectorAll('.bl-programm .bl-stelle')].every(st => {
      const r = st.getBoundingClientRect();
      return [.15, .5, .85].every(f => document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2) === st);
    }));
    ok(frei, 'jede Einfügestelle ganz antippbar (auch am Ende des Schleifeninhalts)');
    await touch.tap('.bl-innen .bl-stelle >> nth=1');
    eq((await prog(touch)).skripte[0].tue, [{ b: 'wiederhole', n: 3, tue: [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'links' }] }], 'am Ende des Schleifeninhalts eingefügt');
    await starte(touch, null, { layout: 'streifen', palette: SICHT, karten: true });
    await touch.tap('.bl-vorlage[data-v="1"]'); await touch.tap(letzteStelle);
    await touch.tap('.bl-vorlage[data-v="0"]'); await touch.tap(letzteStelle);
    await touch.click('.bl-vorlesen');
    eq(await touch.evaluate(() => ED.gelesen), 'Wenn Start gedrückt: drehe dich nach links. gehe 1 Schritt.', 'Vorlesen liest den Wortlaut');
    // langes Programm in schmalem Streifen: eine Zeile, die seitlich rollt; Leuchten und Markierung rollen ins Bild
    const lang = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: Array.from({ length: 14 }, (_, i) => i % 2 ? { b: 'gehe', n: 1 } : { b: 'drehe', r: 'links' }) }] };
    await touch.evaluate(() => { document.getElementById('m').style.width = '420px'; });
    await starte(touch, lang, { layout: 'streifen', palette: SICHT, karten: true });
    const lage = i => touch.evaluate(i => { const p = document.querySelector('.bl-programm'), a = p.getBoundingClientRect(), b = document.querySelector(`.bl-block[data-pfad="0.tue.${i}"]`).getBoundingClientRect();
      return { zeilen: new Set([...p.querySelectorAll('.bl-block')].map(e => Math.round(e.getBoundingClientRect().top))).size, rollt: p.scrollWidth > p.clientWidth, sicht: b.left >= a.left - 1 && b.right <= a.right + 1 }; }, i);
    eq(await lage(0), { zeilen: 1, rollt: true, sicht: true }, 'langes Programm: eine Zeile, rollt seitlich');
    await touch.evaluate(() => ED.aktiv([0, 'tue', 12]));
    eq((await lage(12)).sicht, true, 'leuchtender Block rollt ins Bild');
    await touch.evaluate(() => ED.markiere([0, 'tue', 1]));
    eq((await lage(1)).sicht, true, 'markierte Stelle (Hilfe 1) rollt ins Bild');
    await touch.evaluate(() => { ED.markiere(null); ED.aktiv(null); });
    await touch.tap('.bl-vorlage[data-v="0"]');
    await touch.evaluate(() => { document.activeElement.blur(); document.querySelector('.bl-programm').scrollLeft = 0; ED.ablegen([0, 'tue', 14]); });   // ohne Fokus (z. B. nach Ziehen mit der Maus)
    eq((await lage(14)).sicht, true, 'neu gelegte Karte am Ende ist zu sehen');
    // automatisch verkleinern: breiter Streifen, 10 Karten passen in eine Zeile (nur Symbol); 2 Karten bleiben groß
    await touch.evaluate(() => { document.getElementById('m').style.width = '900px'; });
    const zehn = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: lang.skripte[0].tue.slice(0, 10) }] };
    await starte(touch, zehn, { layout: 'streifen', palette: SICHT, karten: true });
    const form = () => touch.evaluate(() => { const p = document.querySelector('.bl-programm'), b = document.querySelector('.bl-programm .bl-block');
      return { rollt: p.scrollWidth > p.clientWidth + 1, schmal: document.querySelector('.bl').classList.contains('is-schmal'), b: Math.round(b.getBoundingClientRect().width), wert: !!b.querySelector('.bl-feld').offsetParent }; });
    const f10 = await form();
    eq([f10.rollt, f10.schmal, f10.b >= 48, f10.wert], [false, true, true, false], '10 Karten: schmaler, nur Symbol, passen in eine Zeile');
    await starte(touch, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: lang.skripte[0].tue.slice(0, 2) }] }, { layout: 'streifen', palette: SICHT, karten: true });
    const f2 = await form();
    eq([f2.rollt, f2.schmal, f2.wert], [false, false, true], '2 Karten: groß, mit Wert');
    await touch.evaluate(() => { document.getElementById('m').style.width = '600px'; });
    await touch.waitForTimeout(100);
    await starte(touch, zehn, { layout: 'streifen', palette: SICHT, karten: true });
    await touch.evaluate(() => { document.getElementById('m').style.width = '900px'; });
    await touch.waitForTimeout(150);
    eq((await form()).rollt, false, 'nach Vergrößern des Fensters neu eingepasst');
    await starte(touch, lang, { layout: 'streifen', karten: true, readonly: true });
    eq((await lage(13)).rollt, false, 'nur lesen: umbrochen wie Textzeilen, nichts zu rollen');
    await touch.evaluate(() => { document.getElementById('m').style.width = ''; });
  }

  section('Aufleuchten im Takt des Interpreters (D4)');
  {
    await page.setViewportSize({ width: 1024, height: 768 });
    const r = await page.evaluate(async () => {
      const m = document.getElementById('m'); m.replaceChildren();
      const p = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 1 }, { b: 'wiederhole', n: 2, tue: [{ b: 'drehe', r: 'rechts' }, { b: 'gehe', n: 1 }] }, { b: 'drehe', r: 'links' }] }] };
      const welt = { b: 5, h: 5, figur: { x: 2, y: 2, r: 'oben' } };
      const ed = LA.Blocks.editor(m, p, { layout: 'stapel', palette: ['gehe', 'drehe', 'wiederhole'] });
      const host = document.createElement('div'); m.append(host);
      const a = LA.Grid.ansicht(host, welt, { tempo: 40 });
      const log = [];
      await new Promise(res => LA.Grid.lauf(a, p, {
        onSchritt: s => {
          ed.aktiv(s.aktiv.map(x => x.pfad));
          const an = [...m.querySelectorAll('.bl-block.is-aktiv')];
          log.push({ soll: s.aktiv.map(x => x.pfad.join('.')).join('|'), ist: an.map(e => e.dataset.pfad).join('|'), b: an.map(e => e.dataset.b).join('|'), sb: s.aktiv.map(x => x.b).join('|'), fig: a.daten().figur });
        },
        onEnde: res
      }));
      ed.aktiv(null);
      return { log, rest: m.querySelectorAll('.is-aktiv').length, sim: LA.Grid.simulate(welt, p).verlauf.filter(e => e.t === 'schritt' || e.t === 'drehe').length };
    });
    ok(r.log.length >= 8, 'ein Eintrag je Takt (' + r.log.length + ')');
    ok(r.log.every(x => x.soll && x.ist === x.soll), 'in jedem Takt leuchtet genau der Block, den der Interpreter ausführt');
    ok(r.log.every(x => x.b === x.sb), 'leuchtender Block passt zum Befehl');
    eq(r.log.map(x => x.ist), ['0.tue.0', '0.tue.1', '0.tue.1.tue.0', '0.tue.1.tue.1', '0.tue.1', '0.tue.1.tue.0', '0.tue.1.tue.1', '0.tue.2'], 'Reihenfolge: auch der Kopf der Wiederholung leuchtet bei jedem Durchlauf');
    eq(r.rest, 0, 'aktiv(null) löscht das Leuchten');
    await page.evaluate(() => { ED.markiere([0, 'tue', 0]); });
  }

  section('Layout in vier Formaten (dazu Handy): Ziele ≥ 44 px, Schrift ≥ 20 px, nicht breiter als der Bildschirm');
  const LAYOUTS = [
    ['streifen', { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [0, 0, 2, 0, 1, 0, 0, 2].map(i => SICHT[i]) }] }, { palette: SICHT, maxBloecke: 10 }],
    ['stapel', { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 2 }, { b: 'wiederhole', n: 4, tue: [{ b: 'gehe', n: 1 }, { b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [{ b: 'gehe', n: 1 }], sonst: [{ b: 'drehe', r: 'rechts' }] }] }, { b: 'sage', text: 'Fertig!' }] }] }, { stufe: 4 }]
  ];
  for (const [fmt, [w, hh]] of Object.entries(FORMATE)) {
    await page.setViewportSize({ width: w, height: hh });
    for (const [lay, p, o] of LAYOUTS) {
      await starte(page, p, Object.assign({ layout: lay }, o));
      await page.click('.bl-vorlage[data-v="0"]');                  // Einfügestellen offen: auch sie messen
      const r = await page.evaluate(() => {
        const klein = [];
        for (const e of document.querySelectorAll('.bl button, .bl-vorlage, .bl-programm .bl-block > .bl-kopf, .bl-stelle, .bl-luecke')) {
          const b = e.getBoundingClientRect();
          if (b.width && (b.height < 43.5 || b.width < 43.5)) klein.push(e.className + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
        }
        const schrift = Math.min(...[...document.querySelectorAll('.bl-t, .bl-feld, .bl-info, .bl-stelle span')].filter(e => e.textContent.trim()).map(e => parseFloat(getComputedStyle(e).fontSize)));
        return { breit: document.scrollingElement.scrollWidth <= innerWidth + 1, klein, schrift };
      });
      ok(r.breit, `${fmt} ${lay}: nicht breiter als der Bildschirm`);
      eq(r.klein, [], `${fmt} ${lay}: alle Bedienziele mindestens 44 px`);
      ok(r.schrift >= 20, `${fmt} ${lay}: Schrift mindestens 20 px (${r.schrift} px)`);
      if (SHOTS && name === 'Chromium') {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'blocks'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'blocks', `${fmt}_${lay}.png`), fullPage: true });
      }
    }
  }
  if (SHOTS && name === 'Chromium') {
    await page.setViewportSize({ width: 1024, height: 768 });
    await starte(page, LAYOUTS[1][1], { layout: 'stapel', stufe: 4 });
    await page.click('[data-key="f:0.tue.1:n"]');
    await page.screenshot({ path: path.join(__dirname, 'screenshots', 'blocks', 'ziffernblock.png') });
    await page.keyboard.press('Escape');
    await page.click('[data-key="f:0.tue.1.tue.1:bed"]');
    await page.screenshot({ path: path.join(__dirname, 'screenshots', 'blocks', 'bedingung.png') });
    await page.keyboard.press('Escape');
    await starte(page, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehenach', r: 'oben' }, { b: 'gehenach', r: 'rechts' }, { b: 'gehenach', r: 'rechts' }, { b: 'gehenach', r: 'oben' }] }] }, { layout: 'streifen', palette: PFEILE, luecken: [[0, 'tue', 1], [0, 'tue', 3]] });
    const [x, y] = await mitte(page, '.bl-vorlage[data-v="1"]');
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 20, y + 20, { steps: 3 });
    const [zx, zy] = await mitte(page, '.bl-luecke');
    await page.mouse.move(zx + 10, zy + 10, { steps: 5 });
    await page.screenshot({ path: path.join(__dirname, 'screenshots', 'blocks', 'ziehen_luecke.png') });
    await page.mouse.up();
  }

  eq(ctx.network.concat(ctxT.network), [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close(); await ctxT.close();
  await browser.close();
}

main('blocks', run).catch(e => { console.error(e); process.exit(1); });
