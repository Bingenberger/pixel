/* E2E-Test der Übersichtsseite index.html (Lehrkraftansicht): Karten, Filter, Start, Downloads, Handbuch.
   Läuft gegen das Test-Regal (tests/regal_fixture.js). Vorschaubilder, Handbuch-Bilder und Handbuch-PDF/DOCX kommen mit Auftrag 19.
   Aufruf: node tests/e2e_index.js [--shots] [--webkit] */
'use strict';
const fs = require('fs');
const path = require('path');
const pw = require(process.env.PW_PATH || 'playwright');
const FX = require('./regal_fixture.js').build();
const ROOT = path.join(__dirname, '..'), DIST = FX.dist;
const http = require('http');
const FILE0 = 'file://' + path.join(DIST, 'index.html');
let URL0 = FILE0;
const TYPES = { '.html': 'text/html; charset=utf-8', '.zip': 'application/zip', '.jpg': 'image/jpeg' };
/** kleiner Webserver nur auf diesem Rechner: so läuft die Seite wie später im Netz (Downloads brauchen eine Web-Adresse) */
const serve = () => new Promise(res => { const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); srv.listen(0, '127.0.0.1', () => res(srv)); });
const args = process.argv.slice(2), WEBKIT = args.includes('--webkit'), SHOTS = args.includes('--shots');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('  ✘ ' + msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + ' (erhalten: ' + JSON.stringify(a) + ', erwartet: ' + JSON.stringify(b) + ')');

const manifests = FX.manifests;
const shown = page => page.$$eval('.app:not([hidden])', els => els.map(e => e.id).sort());
const want = pred => manifests.filter(pred).map(m => m.id).sort();

(async () => {
  const srv = await serve(), ORIGIN = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = WEBKIT ? await pw.webkit.launch(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}) : await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const network = [], errors = [];
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true, locale: 'de-DE' });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith(ORIGIN)) return r.continue(); network.push(u); return r.abort(); });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ggs-coding:regal:lehrkraft', '1'); } catch (e) { /* */ } });   // Lehrkraftansicht (Z0); die Kinderansicht prüft e2e_regal.js
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    return { ctx, page };
  };
  let { ctx, page } = await open();
  await page.goto(URL0);

  console.log('• Karten und Dateien');
  eq(await shown(page), want(() => true), 'alle Apps stehen in der Übersicht');
  eq(await page.locator('#count').textContent(), manifests.length + ' Apps', 'Anzahl ohne Filter');
  const links = await page.$$eval('.app', els => els.map(e => ({ id: e.id, start: e.querySelector('.btn.go').getAttribute('href'), dl: [...e.querySelectorAll('a[download]')].map(a => a.getAttribute('href')), img: (e.querySelector('img') || {}).src || null, target: e.querySelector('.btn.go').target })));
  for (const l of links) {
    ok(fs.existsSync(path.join(DIST, l.start)), l.id + ': Startdatei vorhanden');
    eq(l.dl.length, 2, l.id + ': zwei Downloads (HTML, SCORM)');
    for (const d of l.dl) ok(fs.existsSync(path.join(DIST, d)), l.id + ': Download vorhanden ' + d);
    ok(/_scorm\.zip$/.test(l.dl[1] || ''), l.id + ': zweiter Download ist das SCORM-Paket');
    ok(l.img || await page.locator('#' + l.id + ' .shot .none').count() === 1, l.id + ': Vorschaubild oder Kürzel');
    eq(l.target, '_blank', l.id + ': Start in neuem Tab');
  }
  for (const b of await page.$$eval('#bulk a', as => as.map(a => a.getAttribute('href')))) ok(fs.existsSync(path.join(DIST, b)), 'Sammel-ZIP vorhanden ' + b);
  eq(await page.locator('#bulk a').count(), 2, 'Sammel-ZIPs oben verlinkt (Test-Regal ohne Hefte, Material und Handbuch-Dateien)');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(300);
  eq(await page.$$eval('.app img', is => is.filter(i => i.complete && !i.naturalWidth).length), 0, 'kein Vorschaubild fehlt');
  await page.evaluate(() => scrollTo(0, 0));

  console.log('• Filter');
  for (const k of [1, 2, 3]) {
    await page.locator(`#f-klasse [data-k="${k}"]`).click();
    eq(await shown(page), want(m => m.klassen.includes(k)), 'Filter Klasse ' + k);
    eq(await page.locator(`#f-klasse [data-k="${k}"]`).getAttribute('aria-pressed'), 'true', 'Knopf Klasse ' + k + ' gedrückt');
  }
  ok(/klasse=3/.test(page.url()), 'Filter steht in der Adresse');
  await page.locator('#f-bereich [data-b="sprachen"]').click();
  eq(await shown(page), want(m => m.klassen.includes(3) && m.leitidee === 'Sprachen und Automaten'), 'Klasse 3 und Sprachen und Automaten');
  eq(await page.$$eval('.area:not([hidden]) h2', hs => hs.map(h => h.textContent)), ['Sprachen und Automaten'], 'leere Bereiche sind ausgeblendet');
  await page.locator('#f-bereich [data-b="algorithmen"]').click();
  eq(await shown(page), want(m => m.klassen.includes(3) && ['Algorithmen', 'Sprachen und Automaten'].includes(m.leitidee)), 'zwei Bereiche zugleich');
  ok(/ von \d+ Apps/.test(await page.locator('#count').textContent()), 'Trefferzahl mit Filter');
  await page.locator('#reset').click();
  eq((await shown(page)).length, manifests.length, 'Zurücksetzen zeigt alle');
  ok(await page.locator('#reset').isHidden(), 'Zurücksetzen-Knopf ohne Filter ausgeblendet');
  await page.locator('#q').fill('stern');
  eq(await shown(page), ['x1'], 'Suche „stern“ findet „Wege zum Stern“');
  await page.locator('#q').fill('FORSCHERW');
  eq(await shown(page), ['x2'], 'Suche ohne Groß-/Kleinschreibung');
  await page.locator('#q').fill('kürzeste');
  eq(await shown(page), ['x2'], 'Suche findet auch Übungsformen');
  await page.locator('#q').fill('x4');
  eq(await shown(page), ['x4'], 'Suche nach dem Kürzel');
  await page.locator('#q').fill('xyzxyz');
  eq(await shown(page), [], 'Suche ohne Treffer');
  ok(await page.locator('.empty').isVisible(), 'Hinweis bei null Treffern');
  await page.locator('.empty button').click();
  eq((await shown(page)).length, manifests.length, 'Hinweis-Knopf zeigt wieder alle');
  await page.goto(URL0 + '#klasse=4&bereich=algorithmen'); await page.reload();
  eq(await shown(page), want(m => m.klassen.includes(4) && m.leitidee === 'Algorithmen'), 'Filter aus der Adresse');
  await page.goto(URL0); await page.reload();

  console.log('• Starten und Herunterladen');
  for (const [where, url] of [['als Datei', FILE0], ['im Netz', ORIGIN + 'index.html']]) {
    if (url !== FILE0) ({ ctx, page } = await open());                             // Web-Adresse in frischem Fenster
    await page.goto(url);
    const [pop] = await Promise.all([ctx.waitForEvent('page'), page.locator('#x1 .btn.go').click()]);
    await pop.waitForSelector('#app .top');
    ok(/x1_wege\.html$/.test(pop.url()), where + ': Starten öffnet die App in neuem Tab');
    eq(await pop.title(), 'Wege zum Stern', where + ': die App läuft');
    if (!WEBKIT) await pop.close();                     // WebKit hängt in der Testumgebung nach dem Schließen des Tabs: dort bleibt er offen
  }
  console.log('• Lehrerhandbuch');
  {
    const n = manifests.find(m => m.id === 'x2').modes.length, dlg = page.locator('#hb');
    for (const m of manifests) eq(await page.locator('#' + m.id + ' .hb-open').count(), 1, m.id + ': Knopf „Handbuch“ auf der Karte');
    await page.locator('#x2 .hb-open').click();
    ok(await dlg.evaluate(d => d.open), 'Handbuch öffnet sich im Fenster');
    ok((await page.locator('#hb-title').textContent()).includes('Forscherwege'), 'Fenster zeigt die richtige App');
    eq(await page.locator('#hb .hb-mode').count(), n, 'alle Spielvarianten im Handbuch');
    ok((await page.locator('#hb .hb-body').textContent()).includes('Didaktischer Kern'), 'Didaktischer Kern steht im Fenster');
    eq(await page.locator('#hb .hb-std li').allTextContents(), ['GI-I3-K4 Sprachen und Automaten, Ende Klasse 4', 'LP-SU-EVA EVA-Prinzip', 'MKR-6.1 Prinzipien der digitalen Welt'], 'Seitenleiste nennt die Standards der App (K5)');
    ok(/handbuch=x2/.test(page.url()), 'Adresse merkt das offene Handbuch');
    ok(/\?modus=/.test(await page.locator('#hb .go-mode >> nth=0').getAttribute('href')), 'Spielvariante direkt startbar');
    ok(/profil=Fuchs/.test(await page.locator('#hb .go-mode >> nth=1').getAttribute('href')), 'Forscher-Übung startet mit Lernweg Forscher');
    await page.locator('#hb-close').click();
    ok(!(await dlg.evaluate(d => d.open)), 'Schließen schließt das Fenster');
    await page.waitForFunction(() => !/handbuch=/.test(location.href), null, { timeout: 2000 }).catch(() => {});   // das close-Ereignis kommt asynchron
    ok(!/handbuch=/.test(page.url()), 'Adresse ohne Handbuch nach dem Schließen');
    ok(await page.evaluate(() => document.activeElement && document.activeElement.matches('#x2 .hb-open')), 'Fokus zurück auf dem Knopf');
    await page.locator('#hb-basics').click();
    ok((await page.locator('#hb .hb-body h3').count()) >= 4, 'Grundlagen mit allen Kapiteln');
    eq((await page.locator('#hb .hb-body h3').allTextContents()).slice(-2), ['Standards', 'Fehlercodes'], 'Grundlagen enden mit den Tabellen Standards und Fehlercodes');
    ok((await page.locator('#hb .hb-body tr#std-GI-I3-K4').textContent()).includes('X2'), 'Tabelle Standards: Zeile nennt die App');
    eq(await page.locator('#hb .hb-body tr[id^="fc-"]').count(), JSON.parse(fs.readFileSync(path.join(ROOT, 'core', 'errorcodes.json'), 'utf8')).codes.length, 'Tabelle Fehlercodes: alle Codes');
    eq(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'kein waagerechtes Scrollen');
    await page.keyboard.press('Escape');
    ok(!(await dlg.evaluate(d => d.open)), 'Esc schließt das Fenster');
    const here = page.url().split('#')[0];
    await page.goto(here + '#handbuch=x1'); await page.reload();
    ok(await dlg.evaluate(d => d.open) && (await page.locator('#hb-title').textContent()).includes('Wege zum Stern'), 'Link mit #handbuch=x1 öffnet das Handbuch der App');
    await page.locator('#hb-close').click();
  }
  {
    for (const [sel, name, dir] of [['#x1 a[download] >> nth=0', 'x1_wege.html', ''], ['#x1 a[download] >> nth=1', 'x1_wege_scorm.zip', 'scorm'], ['#bulk a >> nth=0', 'pixel_html.zip', 'pakete'], ['#bulk a >> nth=1', 'pixel_scorm.zip', 'pakete']]) {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.locator(sel).click()]);
      ok(dl && dl.suggestedFilename() === name, 'Download ' + name + (dl ? ' (erhalten: ' + dl.suggestedFilename() + ')' : ' startet nicht'));
      if (dl) { const p = await dl.path(); eq(fs.statSync(p).size, fs.statSync(path.join(DIST, dir, name)).size, 'Download ' + name + ' ist vollständig'); }
    }
  }

  console.log('• Layout');
  for (const [name, w, hh] of [['handy', 390, 800], ['tablet_hoch', 768, 1024], ['laptop', 1366, 768], ['tafel', 1920, 1080]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), name + ': Seite nicht breiter als der Bildschirm');
    const small = await page.$$eval('.btn, .chip, #q, .bulk a', els => els.filter(e => e.offsetParent && (e.getBoundingClientRect().height < 40)).length);
    eq(small, 0, name + ': Knöpfe mindestens 40 px hoch');
    const cut = await page.$$eval('.app:not([hidden]) .btn', els => els.filter(e => e.scrollWidth > e.clientWidth + 1).length);
    eq(cut, 0, name + ': keine abgeschnittene Knopfbeschriftung');
    if (SHOTS) { fs.mkdirSync(path.join(__dirname, 'screenshots', 'index'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, 'screenshots', 'index', name + '.png') }); }
    await page.locator('#x1 .hb-open').click();
    ok(await page.$eval('#hb-body', b => b.scrollWidth <= b.clientWidth + 1), name + ': Handbuch-Fenster nicht zu breit');
    ok(await page.$eval('#hb', d => { const r = d.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1; }), name + ': Handbuch-Fenster passt auf den Bildschirm');
    if (SHOTS) await page.screenshot({ path: path.join(__dirname, 'screenshots', 'index', name + '_handbuch.png') });
    await page.locator('#hb-close').click();
  }
  eq(network, [], 'keine Netzwerkzugriffe');
  eq(errors, [], 'keine Fehler in der Konsole');
  await browser.close(); srv.close(); FX.cleanup();
  console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen (E2E index).` : `${checks} Prüfungen bestanden (E2E index).`);
  process.exit(fails ? 1 : 0);
})();
