/* E2E-Test der Rasterwelt (core/components/grid.js, pixel.js), Auftrag 3: node tests/e2e_grid.js [--shots] [--webkit]
   Testseite mit den Komponenten (ohne App). Prüft: animierter Lauf = simulate (Verlauf, Endzustand, Darstellung),
   Tempo, „Bewegung reduzieren“, Geisterfigur, Sicht-der-Figur-Pfeile, Zustände der Figur, Beschreibung für Vorleser,
   Layout in vier Formaten (dazu Handy), Figur-Dateien. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, main } = require('./e2e_lib.js');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { handy: [390, 800], tablet_hoch: [768, 1024], tablet_quer: [1024, 768], tafel: [1920, 1080] };

function seite(tmp) {
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
@font-face{ font-family:"Lernapps Schrift"; font-weight:400; src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'assets', 'fonts', 'andika-400.woff2')).toString('base64')}) format("woff2"); }
@font-face{ font-family:"Lernapps Schrift"; font-weight:700; src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'assets', 'fonts', 'andika-700.woff2')).toString('base64')}) format("woff2"); }
body{ margin:0; font-family:"Lernapps Schrift", sans-serif; background:#fff; }
main{ padding:12px; max-width:44rem; margin:0 auto; }
${fs.readFileSync(path.join(ROOT, 'core', 'components', 'grid.css'), 'utf8')}
</style>
<script>window.LA_DATA = ${JSON.stringify({ manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} })};</script>
${['base.js', 'rng.js', 'components/programm.js', 'components/interp.js', 'components/pixel.js', 'components/grid.js'].map(f => '<script>' + fs.readFileSync(path.join(ROOT, 'core', f), 'utf8') + '</script>').join('\n')}
</head><body><main id="m"></main></body></html>`;
  const f = path.join(tmp, 'grid.html');
  fs.writeFileSync(f, html);
  return 'file://' + f;
}

const P = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const B = (b, felder, tue) => Object.assign({ b }, felder, tue ? { tue } : {});
const FAELLE = [
  ['Quadrat mit Malspur, Dingen und Ziel', { b: 5, h: 5, figur: { x: 1, y: 1, r: 'oben' }, malen: true, dinge: [{ x: 1, y: 2 }, { x: 3, y: 3, art: 'beere' }], ziele: [[3, 1]] },
    P(B('wiederhole', { n: 4 }, [B('gehe', { n: 2 }), B('drehe', { r: 'rechts' })]))],
  ['gegen die Wand', { b: 4, h: 4, figur: { x: 2, y: 1, r: 'oben' }, waende: [[2, 2, 2, 3]] }, P(B('gehe', { n: 3 }), B('drehe', { r: 'links' }))],
  ['Pfeile, Sprung, Sprechblase, Verstecken', { b: 6, h: 4, figur: { x: 1, y: 1, r: 'oben' }, dinge: [{ x: 5, y: 3, art: 'muenze' }] },
    P(B('gehenach', { r: 'rechts', n: 2 }), B('gehenach', { r: 'oben' }), B('gehezu', { x: 5, y: 3 }), B('sage', { text: 'Gefunden!' }), B('verstecke'), B('zeige'), B('gehenach', { r: 'links' }))]
];

async function run(browser, name, tmp) {
  const URL0 = seite(tmp);
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL0);

  section('animierter Lauf = simulate (Verlauf, Endzustand, Darstellung)');
  for (const [titel, daten, prog] of FAELLE) {
    const r = await page.evaluate(async ([daten, prog]) => {
      const m = document.getElementById('m'); m.replaceChildren();
      const sim = LA.Grid.simulate(daten, prog);
      const a = LA.Grid.ansicht(m, daten, { tempo: 25, ton: false });
      let takte = 0;
      const ende = await new Promise(res => { window.IP = LA.Grid.lauf(a, prog, { onSchritt: () => { takte++; }, onEnde: res }); });
      await a.fertig();
      const fig = m.querySelector('.gr-figur'), z = sim.zustand;
      const tr = fig.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/), rot = m.querySelector('.gr-dreh').getAttribute('transform');
      const ansicht = a.daten();
      return {
        verlauf: JSON.stringify(window.IP.welt.verlauf) === JSON.stringify(sim.verlauf),
        weltZustand: JSON.stringify(window.IP.welt.zustand()) === JSON.stringify(z),
        ansicht: ['figur', 'dinge', 'spur', 'gesammelt', 'sagt', 'sichtbar'].every(k => JSON.stringify(ansicht[k]) === JSON.stringify(z[k])),
        dom: [+fig.dataset.x, +fig.dataset.y, fig.dataset.r], soll: [z.figur.x, z.figur.y, z.figur.r],
        mitte: [+tr[1], +tr[2]], mitteSoll: [(z.figur.x - 0.5) * 100, (z.h - z.figur.y + 0.5) * 100],
        winkel: rot === 'rotate(' + { oben: 0, rechts: 90, unten: 180, links: 270 }[z.figur.r] + '.0)',
        dinge: m.querySelectorAll('.gr-ding').length, dingeSoll: z.dinge.length,
        spur: m.querySelectorAll('.gr-spur-linie').length, spurSoll: z.spur.length,
        erreicht: m.querySelectorAll('.gr-ziel.is-erreicht').length, zieleSoll: sim.alleZiele ? z.ziele.length : 0,
        takte, takteSoll: sim.takte, ende: ende.grund, endeSoll: sim.ende.grund,
        zustand: fig.dataset.zustand, blase: m.querySelector('.gr-blase text').textContent, sichtbar: fig.style.opacity !== '0'
      };
    }, [daten, prog]);
    ok(r.verlauf, titel + ': Verlauf wie simulate');
    ok(r.weltZustand, titel + ': Endzustand der Welt wie simulate');
    ok(r.ansicht, titel + ': Stand der Ansicht wie simulate');
    eq(r.dom, r.soll, titel + ': Figur auf dem richtigen Feld mit der richtigen Blickrichtung');
    eq(r.mitte, r.mitteSoll, titel + ': gezeichnet in der Feldmitte');
    ok(r.winkel, titel + ': gezeichnet in Blickrichtung');
    eq([r.dinge, r.spur, r.erreicht], [r.dingeSoll, r.spurSoll, r.zieleSoll], titel + ': Dinge, Malspur und erreichte Ziele');
    eq([r.takte, r.ende], [r.takteSoll, r.endeSoll], titel + ': gleiche Zahl an Takten und gleiches Ende');
    if (titel === 'gegen die Wand') eq(r.zustand, 'stutzt', 'an der Wand: Pixel stutzt');
    else eq(r.zustand, 'ruhig', titel + ': danach ruhig');
    if (titel.startsWith('Pfeile')) eq([r.blase, r.sichtbar], ['Gefunden!', true], 'Sprechblase und wieder sichtbar');
  }

  section('Tempo und Gehbewegung');
  const dauer = async (tempo) => page.evaluate(async tempo => {
    const m = document.getElementById('m'); m.replaceChildren();
    const a = LA.Grid.ansicht(m, { b: 3, h: 3, figur: { x: 1, y: 1, r: 'oben' } }, { tempo });
    const t0 = performance.now();
    a.ereignis({ t: 'schritt', von: [1, 1], nach: [1, 2], r: 'oben' });
    await new Promise(r => setTimeout(r, 30));
    const mitten = { zustand: m.querySelector('.gr-figur').dataset.zustand, beine: getComputedStyle(m.querySelector('.px-a')).animationName,
      y: +m.querySelector('.gr-figur').getAttribute('transform').match(/ ([-\d.]+)\)/)[1] };
    await a.fertig();
    return { ms: performance.now() - t0, mitten, y: +m.querySelector('.gr-figur').getAttribute('transform').match(/ ([-\d.]+)\)/)[1] };
  }, tempo);
  const langsam = await dauer(400), schnell = await dauer(40);
  ok(langsam.ms >= 300 && langsam.ms < 1500, 'Tempo 400 ms: ein Feld dauert etwa so lange (' + Math.round(langsam.ms) + ' ms)');
  ok(schnell.ms < 250, 'Tempo 40 ms: schnell (' + Math.round(schnell.ms) + ' ms)');
  eq([langsam.mitten.zustand, langsam.mitten.beine], ['laeuft', 'px-a'], 'beim Gehen: Zustand „läuft“ mit Beinanimation');
  ok(langsam.mitten.y < 250 && langsam.mitten.y > 150, 'beim Gehen: Pixel ist zwischen zwei Feldern (y = ' + langsam.mitten.y + ')');
  eq(langsam.y, 150, 'am Ende in der Mitte des Zielfelds');

  section('Bewegung reduzieren');
  {
    const c2 = await newContext(browser, { reducedMotion: 'reduce' }), p2 = await newPage(c2);
    await p2.goto(URL0);
    const r = await p2.evaluate(async () => {
      const m = document.getElementById('m');
      const a = LA.Grid.ansicht(m, { b: 3, h: 3, figur: { x: 1, y: 1, r: 'oben' } }, { tempo: 400 });
      const t0 = performance.now();
      a.ereignis({ t: 'schritt', von: [1, 1], nach: [1, 2], r: 'oben' });
      a.ereignis({ t: 'drehe', von: 'oben', nach: 'rechts' });
      const sofort = m.querySelector('.gr-figur').getAttribute('transform');
      a.figurZustand('laeuft');
      const beine = getComputedStyle(m.querySelector('.px-a')).animationName, b2 = getComputedStyle(m.querySelector('.px-b')).opacity;
      await a.fertig();
      return { ms: performance.now() - t0, sofort, beine, b2, dreh: m.querySelector('.gr-dreh').getAttribute('transform') };
    });
    eq(r.sofort, 'translate(50.0 150.0)', 'Pixel springt sofort ins nächste Feld (keine Gehbewegung)');
    eq(r.dreh, 'rotate(90.0)', 'Drehung ohne Animation');
    eq([r.beine, r.b2], ['none', '0'], 'keine Beinanimation');
    ok(r.ms < 100, 'keine Wartezeit für Animationen (' + Math.round(r.ms) + ' ms)');
    await c2.close();
  }

  section('Geisterfigur, Sicht der Figur, Zustände, Beschreibung');
  {
    const r = await page.evaluate(() => {
      const m = document.getElementById('m'); m.replaceChildren();
      const a = LA.Grid.ansicht(m, { b: 5, h: 5, figur: { x: 2, y: 2, r: 'rechts' }, ziele: [[4, 4]] }, { tempo: 10 });
      const prog = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 2 }, { b: 'drehe', r: 'links' }, { b: 'gehe', n: 2 }] }] };
      const sim = a.geist(prog);
      const weg = m.querySelector('.gr-geist-weg').getAttribute('points').split(' ').length;
      const gf = m.querySelector('.gr-geist-figur').getAttribute('transform');
      const figurDa = m.querySelector('.gr-figur').dataset.x;
      a.geist(null);
      const weg2 = m.querySelectorAll('.gr-geist *').length;
      a.sicht(true);
      const box = s => { const b = m.querySelector(s).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const f = box('.gr-dreh'), vorn = box('.gr-sicht-vorn'), links = box('.gr-sicht-links'), rechts = box('.gr-sicht-rechts');
      const texte = [...m.querySelectorAll('.gr-sicht text')].map(t => t.textContent);
      a.figurZustand('freut');
      const freut = [m.querySelector('.gr-figur').dataset.zustand, !!m.querySelector('.px-funken')];
      const label = m.querySelector('svg.gr').getAttribute('aria-label');
      return { weg, wegSoll: sim.weg.length, gf, figurDa, weg2, f, vorn, links, rechts, texte, freut, label };
    });
    eq(r.weg, r.wegSoll, 'Geisterfigur: gestrichelter Weg durch alle Felder');
    ok(/translate\(350 150\) rotate\(0\)/.test(r.gf), 'Geisterfigur steht am Ende des Wegs und schaut nach oben (' + r.gf + ')');
    eq([r.figurDa, r.weg2], ['2', 0], 'Pixel bleibt stehen; geist(null) räumt auf');
    eq(r.texte, ['vorn', 'links', 'rechts'], 'Sicht der Figur: vorn, links, rechts');
    ok(r.vorn[0] > r.f[0] + 20 && Math.abs(r.vorn[1] - r.f[1]) < 25, 'Blick nach rechts: „vorn“ steht rechts von Pixel');
    ok(r.links[1] < r.f[1] - 20, 'Blick nach rechts: „links“ steht über Pixel');
    ok(r.rechts[1] > r.f[1] + 20, 'Blick nach rechts: „rechts“ steht unter Pixel');
    eq(r.freut, ['freut', true], 'Zustand „freut sich“');
    eq(r.label, 'Spielfeld mit 5 Spalten und 5 Reihen. Pixel steht in Spalte 2, Reihe 2 und schaut nach rechts. Ein Ziel ist in Spalte 4, Reihe 4.', 'Beschreibung für Vorleseprogramme');
    const nach = await page.evaluate(async () => {
      const m = document.getElementById('m'); m.replaceChildren();
      const a = LA.Grid.ansicht(m, { b: 5, h: 5, figur: { x: 2, y: 2, r: 'oben' } }, { tempo: 10 });
      await new Promise(res => LA.Grid.lauf(a, { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'gehe', n: 1 }, { b: 'drehe', r: 'rechts' }] }] }, { onEnde: res }));
      await a.fertig();
      a.sicht(true);
      return [m.querySelector('svg.gr').getAttribute('aria-label'), m.querySelector('.gr-sicht-vorn').getAttribute('transform')];
    });
    ok(nach[0].includes('Spalte 2, Reihe 3 und schaut nach rechts'), 'Beschreibung nach dem Lauf aktuell');
    eq(nach[1], 'translate(66.0 0.0)', 'Sicht-Pfeile folgen der Drehung');
  }

  section('Layout in vier Formaten (dazu Handy)');
  for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
    await page.setViewportSize({ width: w, height: h });
    for (const [b, hh] of [[5, 5], [8, 8], [10, 6], [16, 12]]) {
      const r = await page.evaluate(([b, h]) => {
        const m = document.getElementById('m'); m.replaceChildren();
        const ans = window.ANS = LA.Grid.ansicht(m, { b, h, figur: { x: 2, y: 2, r: 'rechts' }, waende: [[3, 3, 4, 3]], ziele: [[b, h]], dinge: [{ x: 1, y: h }] });
        ans.sicht(true); ans.sage('Hallo');
        const s = m.querySelector('svg.gr').getBoundingClientRect(), vb = m.querySelector('svg.gr').viewBox.baseVal.width;
        const px = [...m.querySelectorAll('.gr-sicht text, .gr-blase text')].map(t => parseFloat(getComputedStyle(t).fontSize) * s.width / vb);
        return { breit: document.scrollingElement.scrollWidth <= innerWidth + 1, drin: s.left >= 0 && s.right <= innerWidth + 1, hoehe: s.height <= innerHeight * 0.7 + 1, schrift: Math.min(...px), feld: s.width / b, figur: s.width / (b * 100 + 16) * 110 * 0.86 };     // Figur-Feld (110 Einheiten, wie die 32-px-Vorschau in 5.3)
      }, [b, hh]);
      ok(r.breit && r.drin, `${fmt} ${b}×${hh}: nicht breiter als der Bildschirm`);
      ok(r.hoehe, `${fmt} ${b}×${hh}: höchstens 70 % der Bildschirmhöhe`);
      await page.waitForTimeout(50);
      eq(await page.evaluate(() => document.querySelector('.gr-blase').getAttribute('visibility')), 'visible', `${fmt} ${b}×${hh}: Sprechblase bleibt nach dem Anpassen sichtbar`);
      ok(r.schrift >= 20, `${fmt} ${b}×${hh}: Sicht-Pfeile und Sprechblase mit mindestens 20 px Schrift (${r.schrift.toFixed(1)} px)`);
      if (b <= 10) ok(r.figur >= 32, `${fmt} ${b}×${hh}: Pixel mindestens 32 px (${Math.round(r.figur)} px, Feld ${Math.round(r.feld)} px)`);
      if (SHOTS && name === 'Chromium' && b !== 16) {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'grid'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'grid', `${fmt}_${b}x${hh}.png`) });
      }
    }
  }

  section('Figur-Dateien (assets/svg/pixel)');
  {
    const dir = path.join(ROOT, 'assets', 'svg', 'pixel');
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
    eq(files.length, 16, '16 Dateien: 4 Zustände × 4 Richtungen');
    const bad = await page.evaluate(list => list.filter(([, s]) => new DOMParser().parseFromString(s, 'image/svg+xml').querySelector('parsererror')).map(([f]) => f),
      files.map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
    eq(bad, [], 'alle Dateien sind gültiges SVG');
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(errors, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('grid', run).catch(e => { console.error(e); process.exit(1); });
