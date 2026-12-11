/* E2E-Test des Regals (index.html): Kinderansicht, Zugang zur Lehrkraftansicht, Tabelle, Suche,
   Link-Generator mit QR-Code (nur gültige Parameter laut Manifest), ausgegraute fehlende Apps.
   Läuft gegen das Test-Regal (tests/regal_fixture.js: Abwandlungen von k0_demo in einem temporären Ordner).
   Die Suche nach Heftnummern kommt mit den Heften (Auftrag 9). Die Karten, Filter, Downloads und das Handbuch prüft e2e_index.js.
   Aufruf: node tests/e2e_regal.js [--webkit] [--shots] */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const pw = require(process.env.PW_PATH || 'playwright');
const FX = require('./regal_fixture.js').build();
const ROOT = path.join(__dirname, '..'), DIST = FX.dist;
const FILE0 = 'file://' + path.join(DIST, 'index.html');
const args = process.argv.slice(2), WEBKIT = args.includes('--webkit'), SHOTS = args.includes('--shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.zip': 'application/zip', '.jpg': 'image/jpeg', '.png': 'image/png' };
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('  ✘ ' + msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + ' (erhalten: ' + JSON.stringify(a) + ', erwartet: ' + JSON.stringify(b) + ')');
const section = s => console.log('• ' + s);

const serve = () => new Promise(res => {
  const srv = http.createServer((q, r) => {
    const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html', f = path.join(DIST, rel);
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  srv.listen(0, '127.0.0.1', () => res(srv));
});

const manifests = FX.manifests;
const KID = { a1: 'alltag', r1: 'wege', r2: 'fehler', r3: 'wiederholen', r4: 'ereignisse', r5: 'entscheiden', r6: 'zaehlen', s1: 'studio' };
const kidArea = m => m.regal || KID[m.id];
const KID_AREAS = ['alltag', 'wege', 'fehler', 'wiederholen', 'ereignisse', 'entscheiden', 'zaehlen', 'studio'];

(async () => {
  const srv = await serve(), ORIGIN = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = WEBKIT ? await pw.webkit.launch(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {})
    : await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const network = [], errors = [];
  const open = async (vp) => {
    const ctx = await browser.newContext({ viewport: vp || { width: 1366, height: 768 }, locale: 'de-DE', acceptDownloads: true });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith(ORIGIN)) return r.continue(); network.push(u); return r.abort(); });
    await ctx.addInitScript(() => { try { if (window.speechSynthesis) { speechSynthesis.speak = () => {}; speechSynthesis.cancel = () => {}; } } catch (e) { /* */ } });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
    return { ctx, page };
  };
  const tiles = page => page.$$eval('.k-tile:not([hidden])', els => els.map(e => e.dataset.code).sort());
  const want = pred => manifests.filter(pred).map(m => m.id).sort();
  const said = page => page.evaluate(() => REGAL.said[REGAL.said.length - 1]);
  let { ctx, page } = await open();

  section('Kinderansicht: Startseite');
  await page.goto(FILE0);
  eq(await page.evaluate(() => REGAL.view), 'kids', 'ohne Angaben startet die Kinderansicht');
  ok(await page.locator('#teacher').isHidden(), 'Lehrkraftansicht ist verborgen');
  ok(await page.locator('#k-pick').isVisible(), 'erst wird die Klasse gewählt');
  eq(await page.locator('.k-num').allTextContents(), ['1', '2', '3', '4'], 'vier Klassenknöpfe');
  await page.locator('#k-say-pick').click();
  ok(/Klasse/.test(await said(page)), 'Frage wird vorgelesen');
  if (SHOTS) { fs.mkdirSync(path.join(__dirname, 'screenshots', 'regal'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, 'screenshots', 'regal', 'kinder_klasse.png') }); }

  for (const k of [1, 2, 3, 4]) {
    await page.goto(FILE0); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.locator(`.k-num[data-k="${k}"]`).click();
    eq(await tiles(page), want(m => m.klassen.includes(k)), 'Klasse ' + k + ': genau die passenden Apps');
    const hrefs = await page.$$eval('.k-tile:not([hidden]) a.k-open', as => as.map(a => a.getAttribute('href')));
    if (!want(m => m.klassen.includes(k)).length) ok(await page.locator('#k-none').isVisible(), 'Klasse ' + k + ': noch keine App – Hinweis statt leerer Seite');
    else ok(hrefs.every(h => /^[a-z0-9_]+\.html\?klasse=\d$/.test(h) && h.endsWith('=' + k)), 'Klasse ' + k + ': relative Links mit ?klasse=' + k);
    ok(hrefs.every(h => fs.existsSync(path.join(DIST, h.split('?')[0]))), 'Klasse ' + k + ': alle verlinkten Dateien liegen im Ordner');
    const areas = await page.$$eval('.k-area:not([hidden])', bs => bs.map(b => b.dataset.area).filter(Boolean));
    eq(areas.sort(), [...new Set(manifests.filter(m => m.klassen.includes(k)).map(kidArea))].sort(), 'Klasse ' + k + ': nur Bereiche mit Apps');
  }
  await page.reload();
  eq(await page.locator('#k-klasse-n').textContent(), '4', 'die Klasse bleibt gemerkt');
  ok(await page.locator('#k-pick').isHidden(), 'nach dem Neuladen keine erneute Klassenwahl');

  section('Kinderansicht: Bereiche, Vorlesen');
  await page.locator('#k-klasse').click();
  await page.locator('.k-num[data-k="2"]').click();
  for (const a of KID_AREAS) {
    const b = page.locator(`.k-area[data-area="${a}"]`);
    if (await b.isHidden()) continue;
    await b.click();
    eq(await tiles(page), want(m => m.klassen.includes(2) && kidArea(m) === a), 'Bereich ' + a);
    eq(await b.getAttribute('aria-pressed'), 'true', 'Bereich ' + a + ' gedrückt');
  }
  ok(/Alltag|Wege|Ereignisse|Studio/.test(await said(page)), 'Bereichsname wird vorgelesen');
  await page.locator('.k-area[data-area=""]').click();
  eq(await tiles(page), want(m => m.klassen.includes(2)), '„Alle“ zeigt wieder alle');
  await page.locator('.k-tile[data-code="x1"] .k-say').click();
  eq(await said(page), manifests.find(m => m.id === 'x1').title, 'Lautsprecher liest den App-Namen');
  ok(await page.$$eval('.k-tile:not([hidden])', els => els.every(e => e.querySelector('.k-say') && e.querySelector('.k-name').textContent.trim())), 'jede Kachel mit Namen und Lautsprecher');
  ok(await page.$$eval('.k-tile:not([hidden]) .k-pic', ps => ps.length > 0 && ps.every(p => p.querySelector('img, .none'))), 'Kacheln mit Bild oder Kürzel (Vorschaubilder kommen mit Auftrag 19)');

  section('Kinderansicht: Klasse 1 (Nichtleser) und Start');
  await page.locator('#k-klasse').click();
  ok(await page.locator('#k-pick').isVisible(), 'Klassenknopf führt zur Klassenwahl');
  await page.locator('.k-num[data-k="1"]').click();
  const first = page.locator('.k-tile[data-code="x3"] a.k-open');
  await first.click();
  ok(page.url().endsWith('index.html') || page.url().includes('index.html#'), 'Klasse 1: erstes Tippen startet nicht');
  ok(/Richtung|tippe noch einmal/i.test(await said(page)), 'Klasse 1: erstes Tippen liest den Namen vor');
  ok(await page.locator('.k-tile[data-code="x3"]').evaluate(e => e.classList.contains('is-armed')), 'Kachel ist markiert');
  await first.click();
  await page.waitForURL(/x3_pflicht\.html\?klasse=1/);
  await page.waitForSelector('#app .top');
  ok(await page.evaluate(() => LA.shell.params.klasse === 1), 'die App bekommt die Klasse');
  await page.goBack(); await page.waitForSelector('#k-grid');
  await page.locator('#k-klasse').click(); await page.locator('.k-num[data-k="3"]').click();
  await page.locator('.k-tile[data-code="x2"] a.k-open').click();
  await page.waitForURL(/x2_forscher\.html\?klasse=3/);
  ok(true, 'ab Klasse 2: ein Tippen startet die App');
  await page.goto(FILE0 + '#kinder=2'); await page.reload();
  eq([await page.evaluate(() => REGAL.view), await page.locator('#k-klasse-n').textContent()], ['kids', '2'], 'Link #kinder=2 (z. B. QR-Code an der Tafel)');

  section('Zugang zur Lehrkraftansicht (wie T10)');
  await page.goto(FILE0); await page.reload();
  await page.locator('#k-teacher').click();
  ok(await page.locator('#k-hint').isVisible() && /3 Sekunden/.test(await page.locator('#k-hint').textContent()), 'kurzes Tippen: Hinweis auf 3 Sekunden');
  ok(!(await page.locator('#gate').evaluate(d => d.open)), 'kurzes Tippen öffnet nichts');
  const holdGear = async ms => { const b = await page.locator('#k-teacher').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
  await holdGear(1200);
  ok(!(await page.locator('#gate').evaluate(d => d.open)), '1 Sekunde halten reicht nicht');
  await holdGear(3300);
  ok(await page.locator('#gate').evaluate(d => d.open), '3 Sekunden halten: Rechenaufgabe');
  await page.locator('#gate-in').fill('1'); await page.locator('#gate-ok').click();
  ok(await page.locator('#gate').evaluate(d => d.open) && /stimmt nicht/.test(await page.locator('#gate-msg').textContent()), 'falsche Antwort: neue Aufgabe');
  eq(await page.evaluate(() => REGAL.view), 'kids', 'falsche Antwort: weiter Kinderansicht');
  await page.locator('#gate-in').fill(String(await page.evaluate(() => REGAL.gateAnswer))); await page.locator('#gate-in').press('Enter');
  eq(await page.evaluate(() => REGAL.view), 'teacher', 'richtige Antwort: Lehrkraftansicht');
  await page.reload();
  eq(await page.evaluate(() => REGAL.view), 'teacher', 'Lehrkraftansicht bleibt im Tab');
  await page.locator('#to-kids').click();
  eq(await page.evaluate(() => REGAL.view), 'kids', '„Zur Kinderansicht“');
  await page.reload();
  eq(await page.evaluate(() => REGAL.view), 'kids', 'danach wieder Kinderansicht');
  await page.locator('#k-teacher').focus(); await page.keyboard.down('Enter'); await page.waitForTimeout(3300); await page.keyboard.up('Enter');
  ok(await page.locator('#gate').evaluate(d => d.open), 'auch mit der Tastatur (Enter 3 Sekunden halten)');
  await page.locator('#gate-cancel').click();

  section('Tabelle und Suche');
  await page.goto(FILE0 + '#ansicht=tabelle'); await page.reload();
  ok(await page.locator('#tbl').isVisible() && await page.locator('#list').isHidden(), 'Tabellenansicht über die Adresse');
  eq(await page.locator('#tbl-body tr').count(), manifests.length, 'eine Zeile je App');
  const rowsShown = () => page.$$eval('#tbl-body tr:not([hidden])', t => t.map(r => r.dataset.code).sort());
  for (const m of manifests) ok((await page.locator(`#tbl-body tr[data-code="${m.id}"]`).textContent()).includes(m.title), m.id + ': Zeile mit Titel');
  await page.locator('#q').fill('stern');
  eq(await rowsShown(), ['x1'], 'Suche nach Stichwort „Stern“');
  ok(/suche=/.test(page.url()), 'Suche steht in der Adresse');
  await page.locator('#v-cards').click();
  eq(await page.$$eval('.app:not([hidden])', e => e.map(x => x.id)), ['x1'], 'dieselbe Suche gilt für die Karten');
  await page.locator('#reset').click();
  ok(await page.locator('#tbl-body tr .row-acts').count() === manifests.length, 'jede Zeile mit Starten und Link');

  section('Standards: Tabelle und Suche nach Kürzel (K5)');
  {
    const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'core', 'standards.json'), 'utf8'));
    const stdRows = () => page.$$eval('#std-body tr[data-std]:not([hidden])', t => t.map(r => r.dataset.std));
    const cardsShown = () => page.$$eval('.app:not([hidden])', e => e.map(x => x.id).sort());
    const appsIn = code => page.$$eval(`#std-body tr[data-std="${code}"] .std-app:not([hidden])`, e => e.map(x => x.dataset.code).sort());
    await page.goto(FILE0 + '#ansicht=standards'); await page.reload();
    ok(await page.locator('#std-tbl').isVisible() && await page.locator('#list').isHidden() && await page.locator('#tbl-view').isHidden(), 'Standards-Tabelle über die Adresse');
    eq(await page.locator('#v-std').getAttribute('aria-pressed'), 'true', 'Knopf „Standards“ gedrückt');
    eq(await page.$$eval('#std-body tr[data-std]', t => t.map(r => r.dataset.std)), CAT.standards.map(s => s.id), 'eine Zeile je Standard aus core/standards.json, in dieser Reihenfolge');
    eq(await page.locator('#std-body tr.std-rahmen').count(), CAT.rahmen.length, 'Zwischenüberschrift je Bezugsrahmen');
    eq(await appsIn('GI-I2-K2'), ['x1', 'x3'], 'GI-I2-K2: die Apps mit diesem Standard');
    eq(await appsIn('GI-I3-K4'), ['x2'], 'GI-I3-K4: nur x2');
    eq(await appsIn('MKR-6.4'), ['x4'], 'MKR-6.4: nur x4');
    ok(/–/.test(await page.locator('#std-body tr[data-std="GI-P2"]').textContent()) && !(await appsIn('GI-P2')).length, 'Standard ohne App: Strich');
    ok((await page.locator('#std-body tr[data-std="MKR-6.3"]').textContent()).includes('Modellieren und Programmieren'), 'Zeile nennt den Standard');
    await page.locator('#q').fill('MKR-6.3');
    eq(await stdRows(), ['MKR-6.3'], 'Suche nach Kürzel: genau diese Zeile');
    ok(/ansicht=standards/.test(page.url()) && /suche=MKR-6.3/.test(page.url()), 'Ansicht und Suche in der Adresse');
    await page.locator('#v-cards').click();
    eq(await cardsShown(), ['x4'], 'dieselbe Suche bei den Karten: x4');
    ok((await page.locator('#x4 .std-meta').textContent()).includes('MKR-6.3'), 'Karte nennt die Standards');
    await page.locator('#q').fill('mkr-6');
    eq(await cardsShown(), ['x1', 'x2', 'x3', 'x4'], '„mkr-6“ findet alle Apps mit einem Standard aus MKR 6');
    await page.locator('#q').fill('GI-I2');
    eq(await cardsShown(), ['x1', 'x3'], '„GI-I2“ findet GI-I2-K2, nicht GI-I3-K4');
    await page.locator('#q').fill('gi-i2-k4');
    eq(await cardsShown(), [], 'Kürzel ohne App: keine Karte');
    ok(await page.locator('.empty').isVisible(), 'Hinweis „keine App“');
    await page.locator('#v-table').click();
    await page.locator('#q').fill('LP-SU-EVA');
    eq(await rowsShown(), ['x2'], 'Suche nach Kürzel in der App-Tabelle');
    ok((await page.locator('#tbl-body tr[data-code="x2"] td.std').textContent()).includes('LP-SU-EVA'), 'App-Tabelle: Spalte Standards');
    await page.locator('#reset').click();
    await page.locator('#v-std').click();
    await page.locator('#f-klasse [data-k="4"]').click();
    eq(await appsIn('GI-I2-K2'), ['x1'], 'Klasse 4: nur passende Apps in der Zeile');
    eq(await appsIn('MKR-6.3'), ['x4'], 'Klasse 4: x4 bleibt');
    eq((await stdRows()).length, CAT.standards.length, 'Filter Klasse blendet keine Standards aus');
    await page.locator('#reset').click();
    eq(await appsIn('GI-I2-K2'), ['x1', 'x3'], 'Filter zurück: alle Apps');
    await page.locator('#std-body tr[data-std="GI-I3-K4"] .std-app[data-code="x2"]').click();
    eq(await cardsShown(), ['x2'], 'Klick auf eine App in der Tabelle zeigt ihre Karte');
    ok(await page.locator('#list').isVisible(), 'dafür Kartenansicht');
    await page.locator('#reset').click();
    await page.goto(FILE0 + '#ansicht=standards'); await page.reload();
    for (const [w, hh] of [[390, 800], [1366, 768]]) {
      await page.setViewportSize({ width: w, height: hh });
      ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), w + ' px: Seite nicht breiter als der Bildschirm');
    }
    if (SHOTS) await page.screenshot({ path: path.join(__dirname, 'screenshots', 'regal', 'standards_tabelle.png'), fullPage: true });
    await page.setViewportSize({ width: 1366, height: 768 });
  }

  section('Link-Generator: nur gültige Parameter');
  await page.locator('#v-table').click();
  let combos = 0, bad = [];
  for (const m of manifests) {
    await page.evaluate(id => REGAL.openLink(id), m.id);
    const modes = await page.$$eval('#lg-mode option', os => os.map(o => o.value));
    eq(modes, m.modes.map(x => x.id), m.id + ': alle Übungen zur Wahl');
    for (const mo of m.modes) {
      await page.selectOption('#lg-mode', mo.id);
      const lvls = await page.$$eval('#lg-level option', os => os.map(o => o.value));
      const lps = await page.$$eval('#lg-lp option', os => os.map(o => o.value));
      const expLps = mo.profiles || ['F', 'S', 'Fuchs'];
      if (JSON.stringify(lps.filter(Boolean)) !== JSON.stringify(['F', 'S', 'Fuchs'].filter(p => expLps.includes(p)))) bad.push(m.id + '/' + mo.id + ' Lernwege ' + lps);
      for (const lv of lvls.length > 1 ? [lvls[0], lvls[lvls.length - 1]] : [null]) {
        if (lv) await page.selectOption('#lg-level', lv);
        for (const lp of lps) {
          await page.selectOption('#lg-lp', lp);
          if (!mo.free) await page.selectOption('#lg-runde', '10');
          await page.evaluate(() => { for (const id of ['lg-embed', 'lg-lock', 'lg-noread']) { const c = document.getElementById(id); c.checked = !c.checked; c.dispatchEvent(new Event('change')); } });
          const r = await page.evaluate(() => ({ url: document.getElementById('lg-url').value, bad: REGAL.validate(document.getElementById('lg-url').value), qr: !!document.querySelector('#lg-qr svg') }));
          combos++;
          if (r.bad.length || !r.qr) bad.push(r.url + ' ' + r.bad.join(', '));
          const u = new URL(r.url);
          if (u.searchParams.get('modus') !== mo.id || (lv && u.searchParams.get('stufe') !== lv) || (lp && u.searchParams.get('profil') !== lp)) bad.push(r.url + ' passt nicht zur Wahl');
        }
      }
    }
    await page.locator('#lg-close').click();
  }
  ok(!bad.length, combos + ' Kombinationen ergeben gültige Links mit QR-Code' + (bad.length ? ': ' + bad.slice(0, 5).join(' | ') : ''));
  const neg = await page.evaluate(() => [
    REGAL.validate('x1_wege.html?modus=gibtsnicht'), REGAL.validate('x1_wege.html?modus=befehl&stufe=99'),
    REGAL.validate('x1_wege.html?modus=befehl&runde=0'), REGAL.validate('x1_wege.html?modus=befehl&embed=ja'),
    REGAL.validate('x1_wege.html?farbe=rot'), REGAL.validate('gibtsnicht.html')].map(x => x.length > 0));
  eq(neg, [true, true, true, true, true, true], 'Prüfung erkennt ungültige Parameter');
  // Einstellungen der App im Link (Vorgabe wie beim Kursbaukasten)
  const vOf = () => page.evaluate(() => { const u = document.getElementById('lg-url').value, v = new URL(u).searchParams.get('vorgabe'); return { bad: REGAL.validate(u), v: v && JSON.parse(decodeURIComponent(escape(atob(v.replace(/-/g, '+').replace(/_/g, '/'))))), cap: document.getElementById('lg-cap').textContent }; });
  await page.evaluate(() => REGAL.openLink('x1'));
  eq(await page.$$eval('#lg-sets [data-set]', e => e.map(x => x.dataset.set)), ['richtungen'], 'X1: Einstellung der App im Link-Generator');
  ok(!(await page.locator('#lg-url').inputValue()).includes('vorgabe='), 'Voreinstellungen: Link ohne Vorgabe');
  await page.locator('#lg-sets input[data-set="richtungen"]').check();
  {
    const r = await vOf();
    eq([r.bad, r.v], [[], { v: 1, app: 'x1', app_settings: { richtungen: true } }], 'geänderte Einstellung: gültiger Link mit Vorgabe');
    ok(r.cap.endsWith('mit eigenen Einstellungen'), 'Beschriftung nennt eigene Einstellungen');
  }
  ok(await page.locator('#lg-sets').isHidden() === false, 'Abschnitt sichtbar');
  await page.locator('#lg-close').click();
  await page.evaluate(() => REGAL.openLink('x3'));
  eq(await page.$$eval('#lg-sets [data-set]', e => e.map(x => x.dataset.set)), ['richtungen', 'start'], 'X3: beide Einstellungen');
  await page.selectOption('#lg-sets select[data-set="start"]', 'u');
  eq((await vOf()).v, { v: 1, app: 'x3', app_settings: { start: 'u' } }, 'Pflicht-Einstellung geht immer mit');
  await page.locator('#lg-close').click();
  await page.evaluate(() => REGAL.openLink('x2'));
  ok(await page.locator('#lg-sets').isHidden(), 'App ohne Einstellungen: kein Abschnitt');
  await page.locator('#lg-close').click();
  const vneg = await page.evaluate(() => { const V = o => 'x1_wege.html?modus=befehl&vorgabe=' + btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return [V({ v: 1, app: 'x4', app_settings: { richtungen: true } }), V({ v: 1, app: 'x1', app_settings: { farbe: 'rot' } }), V({ v: 1, app: 'x1', app_settings: { richtungen: 'vielleicht' } }), 'x1_wege.html?vorgabe=%%%'].map(u => REGAL.validate(u).length > 0); });
  eq(vneg, [true, true, true, true], 'Prüfung erkennt falsche Vorgaben (andere App, unbekannte Einstellung, ungültiger Wert, unlesbar)');
  const fuchsOnly = manifests.flatMap(m => m.modes.filter(mo => mo.profiles && !mo.profiles.includes('S')).map(mo => [m.file, mo.id]))[0];
  if (fuchsOnly) ok((await page.evaluate(([f, mo]) => REGAL.validate(f + '?modus=' + mo + '&profil=S'), fuchsOnly)).length > 0, 'Lernweg, den die Übung nicht hat, wird erkannt');
  await page.evaluate(() => REGAL.openLink('x1'));
  ok(/^https:\/\/bingenberger\.github\.io\/pixel\/x1_wege\.html/.test(await page.locator('#lg-url').inputValue()) && await page.locator('#lg-off').isVisible(), 'als Datei geöffnet: Link auf die Online-Fassung, mit Hinweis');
  if (!WEBKIT) {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.locator('#lg-png').click()]);
    ok(dl && /^qr_x1_.*\.png$/.test(dl.suggestedFilename()), 'QR-Code als Bild speichern' + (dl ? ' (' + dl.suggestedFilename() + ')' : ''));
  }
  await page.locator('#lg-close').click();
  if (SHOTS) { await page.evaluate(() => REGAL.openLink('x3')); await page.screenshot({ path: path.join(__dirname, 'screenshots', 'regal', 'linkgenerator.png') }); await page.locator('#lg-close').click(); }

  section('Erzeugte Links starten Übung und Stufe (im Netz)');
  ({ ctx, page } = await open());
  await page.goto(ORIGIN + 'index.html#lehrkraft');
  let started = 0; bad = [];
  for (const m of manifests) {
    const mo = m.modes.find(x => !x.free && !x.partner && (x.profiles || ['S']).includes('S'));
    if (!mo) continue;
    await page.goto(ORIGIN + 'index.html#lehrkraft');
    const url = await page.evaluate(([id, modus]) => {
      const app = DATA.apps.find(a => a.code.toLowerCase() === id), mode = app.link.find(x => x.id === modus);
      const lv = mode.levels.length > 1 ? mode.levels[mode.levels.length - 1].id : null;
      return REGAL.linkFor(id, { modus, stufe: lv, profil: 'S', runde: 3 });
    }, [m.id, mo.id]);
    ok(url.startsWith(ORIGIN), m.id + ': im Netz zeigt der Link auf diese Adresse');
    const app = page;                                   // derselbe Tab (WebKit hängt in der Testumgebung beim Schließen von Tabs)
    await app.goto(ORIGIN + m.file); await app.evaluate(() => { const mm = LA.data.manifest, s = LA.profiles.settings.app; for (const k of mm.requiredSettings || []) if (!s[k]) s[k] = mm.settingsInfo[k].options[0][0]; LA.profiles.save(); });
    await app.goto(url);
    if (await app.locator('.profile-tile').count()) await app.locator('.profile-tile').last().click();
    const st = await app.evaluate(() => ({ screen: LA.shell.screen, mode: LA.shell.round && LA.shell.round.modeId, level: LA.shell.round && LA.shell.round.level }));
    const want = new URL(url).searchParams;
    if (st.screen !== 'round' || st.mode !== mo.id || (want.get('stufe') && String(st.level) !== want.get('stufe'))) bad.push(m.id + ' ' + url.split('/').pop() + ' → ' + JSON.stringify(st)); else started++;
  }
  ok(!bad.length, started + ' Links starten genau die gewählte Übung und Stufe' + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : ''));
  {
    await page.goto(ORIGIN + 'index.html#lehrkraft');
    const url = await page.evaluate(() => REGAL.linkFor('x1', { modus: 'befehl', stufe: 2, profil: 'S', settings: { richtungen: true } }));
    await page.goto(url);
    if (await page.locator('.profile-tile').count()) await page.locator('.profile-tile').last().click();
    eq(await page.evaluate(() => [LA.profiles.settings.app.richtungen, LA.shell.round.modeId, LA.shell.round.level, !!document.querySelector('.board-wrap.show-sides')]), [true, 'befehl', 2, true], 'Link mit Einstellung startet X1 mit Richtungswörtern am Spielfeld');
  }

  section('Fehlende Datei im Ordner: Kachel ausgegraut (beim Bauen)');
  await page.goto(ORIGIN + 'index.html#kinder=2');
  eq(await page.evaluate(() => DATA.apps.filter(a => !a.present).map(a => a.code)), [], 'beim Bauen fehlt keine App-Datei');
  {
    const f = path.join(DIST, 'x4_studio.html'), tmp = f + '.weg';
    fs.renameSync(f, tmp);
    try {
      FX.rebuild(['--index']);
      await page.goto(ORIGIN + 'index.html#kinder=4'); await page.reload();
      ok(await page.locator('.k-tile[data-code="x4"]').evaluate(e => e.classList.contains('is-missing')), 'x4 fehlt: Kachel ausgegraut');
      ok(!(await page.locator('.k-tile[data-code="x1"]').evaluate(e => e.classList.contains('is-missing'))), 'vorhandene Apps bleiben normal');
      await page.locator('.k-tile[data-code="x4"] .k-open').click({ force: true });
      await page.waitForTimeout(300);
      ok(/index\.html/.test(page.url()) && /kommt bald/.test(await said(page)), 'ausgegraute Kachel startet nichts und sagt „kommt bald“');
      await page.goto(ORIGIN + 'index.html#ansicht=tabelle'); await page.reload();
      ok(await page.locator('#tbl-body tr[data-code="x4"]').evaluate(e => e.classList.contains('is-missing') && /fehlt/.test(e.textContent)), 'Tabelle: Zeile ausgegraut, „Datei fehlt im Ordner“');
      ok(await page.locator('#x4').count() === 0, 'keine Karte zum Herunterladen einer fehlenden Datei');
    } finally {
      fs.renameSync(tmp, f);
      FX.rebuild(['--index']);
    }
  }

  section('Layout der Kinderansicht');
  for (const [name, w, hh] of [['handy', 390, 800], ['tablet_hoch', 768, 1024], ['tablet_quer', 1024, 768], ['tafel', 1920, 1080]]) {
    await page.setViewportSize({ width: w, height: hh });
    await page.goto(ORIGIN + 'index.html#kinder=3'); await page.reload(); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), name + ': nicht breiter als der Bildschirm');
    eq(await page.$$eval('.k-say, .k-area, .k-klasse, .k-teacher, .k-open', els => els.filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.className)), [], name + ': Tippflächen mindestens 44 px');
    if (SHOTS) await page.screenshot({ path: path.join(__dirname, 'screenshots', 'regal', 'kinder_' + name + '.png') });
  }

  eq(network, [], 'keine Zugriffe ins Internet');
  eq(errors, [], 'keine Fehler in der Konsole');
  await browser.close(); srv.close(); FX.cleanup();
  console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen (E2E regal).` : `${checks} Prüfungen bestanden (E2E regal).`);
  process.exit(fails ? 1 : 0);
})();
