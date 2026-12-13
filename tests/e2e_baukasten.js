/* E2E-Test des Kursbaukastens baukasten.html: Auswahl, Sperren, HTML, SCORM (mit nachgebauter Moodle-API), Link, file://.
   Läuft gegen das Test-Regal (tests/regal_fixture.js): x3 mit Pflicht-Einstellung, x2 mit zwei Übungen (eine nur für Forscher).
   Aufruf: node tests/e2e_baukasten.js [--webkit] */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const pw = require(process.env.PW_PATH || 'playwright');
const FX = require('./regal_fixture.js').build();
const ROOT = path.join(__dirname, '..'), DIST = FX.dist;
const TYPES = { '.html': 'text/html; charset=utf-8', '.zip': 'application/zip', '.jpg': 'image/jpeg' };
const serve = () => new Promise(res => { const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); srv.listen(0, '127.0.0.1', () => res(srv)); });
const WEBKIT = process.argv.includes('--webkit');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('  ✘ ' + msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + ' (erhalten: ' + JSON.stringify(a) + ', erwartet: ' + JSON.stringify(b) + ')');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-e2e-'));
const unzip = f => JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,zipfile,json;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps({n:z.read(n).decode()for n in z.namelist()}))', f], { maxBuffer: 64 << 20 }).toString());

/** Runde lösen: Lösung eintragen, dann den sichtbaren Weiter-/Fertig-Knopf drücken, bis das Ergebnis kommt */
async function playRound(frame) {
  for (let i = 0; i < 80; i++) {
    const st = await frame.evaluate(() => ({ screen: LA.shell.screen, task: !!LA.shell.task }));
    if (st.screen === 'result') return true;
    await frame.evaluate(() => { const s = LA.shell; if (s.task && !s.task.done && s.mode.solve) s.onAnswer(s.mode.solve(s.task)); });
    await frame.waitForTimeout(150);
    const b = frame.locator('.bubble-actions .btn:visible, .confirm-box .btn:visible, .np-ok:visible').last();
    if (await b.count()) await b.click({ timeout: 2000 }).catch(() => {});
    await frame.waitForTimeout(150);
  }
  return false;
}

(async () => {
  const srv = await serve(), ORIGIN = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = WEBKIT ? await pw.webkit.launch(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}) : await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const network = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, locale: 'de-DE' });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith(ORIGIN) || u.startsWith('blob:')) return r.continue(); network.push(u); return r.abort(); });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(ORIGIN + 'baukasten.html');

  console.log('• Auswahl und Sperren');
  eq(await page.locator('#apps button').count(), FX.manifests.length, 'alle Apps in der Liste');
  await page.fill('#q', 'X3');
  await page.locator('#apps button[data-app="x3"]').click();
  ok(await page.locator('#form').isVisible(), 'Formular nach der Wahl sichtbar');
  ok(await page.locator('#b-scorm').isDisabled(), 'ohne Übung gesperrt');
  await page.locator('#modes input[value="befehl"]').check();
  ok(await page.locator('#b-scorm').isDisabled(), 'ohne Pflicht-Einstellung gesperrt');
  ok(/Startrichtung/.test(await page.locator('#problems').textContent()), 'Hinweis nennt die Pflicht-Einstellung');
  await page.selectOption('#appset select[data-set="start"]', 'u');
  ok(await page.locator('#b-scorm').isEnabled(), 'mit Pflicht-Einstellung frei');
  eq(await page.$$eval('#stufe option', os => os.map(o => o.value)), ['', '1', '2', '3'], 'Stufen der Übung');
  await page.selectOption('#stufe', '2');
  await page.selectOption('#profil', 'S');
  await page.fill('#runde', '3'); await page.locator('#runde').dispatchEvent('change');
  const title = await page.inputValue('#titel');
  ok(/^X3 .+ – .+ \(ab Stufe 2\)$/.test(title), 'Titel vorbelegt: ' + title);

  console.log('• HTML-Datei');
  let [dl] = await Promise.all([page.waitForEvent('download'), page.click('#b-html')]);
  eq(dl.suggestedFilename(), 'x3_pflicht_befehl_s2.html', 'Dateiname HTML');
  const htmlFile = path.join(TMP, 'set.html'); await dl.saveAs(htmlFile);
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('HTML: ' + e.message));
  await p2.goto('file://' + htmlFile);
  await p2.waitForFunction(() => window.LA && LA.shell && (LA.shell.screen === 'profiles' || LA.shell.screen === 'round'));
  if (await p2.evaluate(() => LA.shell.screen) === 'profiles') await p2.evaluate(() => LA.shell.selectProfile(LA.profiles.guest()));
  await p2.waitForFunction(() => LA.shell.screen === 'round');
  eq(await p2.evaluate(() => [LA.shell.round.modeId, LA.shell.round.level, LA.shell.round.size, LA.shell.lp]), ['befehl', 2, 3, 'S'], 'Datei startet direkt in Übung, Stufe, Rundenlänge, Lernweg');
  eq(await p2.title(), title, 'Fenstertitel aus der Vorgabe');
  eq(await p2.evaluate(() => LA.profiles.settings.app.start), 'u', 'Pflicht-Einstellung aus der Vorgabe');
  eq(await p2.evaluate(() => localStorage.getItem('ggs-coding:v1:x3:profiles')), null, 'normaler Speicherbereich der App unberührt');
  {
    const fixedInfo = await p2.evaluate(() => { const box = document.createElement('div'); LA.teacher.tab_einstellungen(box); return { note: !!box.querySelector('.t-preset'), modesLocked: [...box.querySelectorAll('.t-modes input')].every(i => i.disabled), start: !!box.querySelector('.is-fixed select') }; });
    eq(fixedInfo, { note: true, modesLocked: true, start: true }, 'Lehrkraftbereich zeigt Festgelegtes gesperrt');
  }
  const weiter = await p2.evaluate(() => { const l = LA.shell.levels('befehl').map(x => x.id).find(id => id > 2); if (l) { LA.shell.session.pdata.cur.befehl = l; LA.shell.save(); } return l; });
  ok(weiter > 2, 'höhere Stufe verfügbar: ' + weiter);
  await p2.reload();
  await p2.waitForFunction(() => window.LA && LA.shell && (LA.shell.screen === 'profiles' || LA.shell.screen === 'round'));
  if (await p2.evaluate(() => LA.shell.screen) === 'profiles') await p2.evaluate(() => LA.shell.selectProfile(LA.profiles.guest()));
  await p2.waitForFunction(() => LA.shell.screen === 'round');
  eq(await p2.evaluate(() => LA.shell.round.level), weiter, 'Startstufe der Vorgabe gilt nur beim ersten Mal – erreichte Stufe bleibt');
  await p2.goto("about:blank");      /* WebKit hängt beim Schließen einer App-Seite – Seite nur verlassen */

  console.log('• SCORM-Paket mit Moodle-Attrappe');
  await page.fill('#abschluss', '1');
  [dl] = await Promise.all([page.waitForEvent('download'), page.click('#b-scorm')]);
  eq(dl.suggestedFilename(), 'x3_pflicht_befehl_s2_scorm.zip', 'Dateiname SCORM');
  const zipFile = path.join(TMP, 'set.zip'); await dl.saveAs(zipFile);
  const z = unzip(zipFile);
  eq(Object.keys(z).sort(), ['imsmanifest.xml', 'index.html'], 'Paket enthält genau zwei Dateien');
  ok(z['imsmanifest.xml'].includes('<title>' + title + '</title>'), 'Titel im imsmanifest.xml');
  ok(/identifier="GGS-PIXEL-X3-[0-9a-f]{8}"/.test(z['imsmanifest.xml']), 'eigene Kennung je Vorgabe');
  ok(z['index.html'].includes('LA_DATA.build.scorm = true;'), 'SCORM-Schalter gesetzt');
  const HOST = ORIGIN + '__lms/';
  await ctx.route(HOST + '**', r => {
    const u = r.request().url();
    if (u.endsWith('/index.html')) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: z['index.html'] });
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!DOCTYPE html><meta charset="utf-8"><script>window.LOG={};window.API={LMSInitialize:()=>"true",LMSFinish:()=>"true",LMSCommit:()=>"true",LMSGetLastError:()=>"0",LMSGetErrorString:()=>"",LMSGetDiagnostic:()=>"",LMSGetValue:k=>k==="cmi.core.student_name"?"Muster, Mia":k==="cmi.core.student_id"?"42":(window.LOG[k]||""),LMSSetValue:(k,v)=>{window.LOG[k]=String(v);return "true";}};</script><iframe id="sco" src="index.html" style="width:1200px;height:760px;border:0"></iframe>' });
  });
  const p3 = await ctx.newPage(); p3.on('pageerror', e => errors.push('SCORM: ' + e.message));
  await p3.goto(HOST + 'host.html');
  const fr = p3.frameLocator('#sco'); await fr.locator('body').waitFor();
  const frame = p3.frames().find(f => f.url().endsWith('/index.html'));
  await frame.waitForFunction(() => window.LA && LA.shell && LA.shell.screen === 'round');
  eq(await frame.evaluate(() => [LA.scorm.active, LA.shell.session.profile.name, LA.shell.round.modeId, LA.shell.round.level]), [true, 'Mia', 'befehl', 2], 'SCORM aktiv, Name aus Moodle, Vorgabe wirkt');
  ok(await playRound(frame), 'Runde bis zum Ergebnis gespielt');
  const log = await p3.evaluate(() => window.LOG);
  eq(log['cmi.core.lesson_status'], 'completed', 'Status abgeschlossen');
  ok(Number(log['cmi.core.score.raw']) >= 0 && Number(log['cmi.core.score.raw']) <= 100, 'Punkte übertragen: ' + log['cmi.core.score.raw']);
  ok((log['cmi.suspend_data'] || '').length > 0, 'Lernstand in suspend_data');
  ok(await frame.locator('.result-actions').count() === 1 && !(await frame.locator('.result-actions').textContent()).includes('andere'), 'bei einer Übung kein Weg zu anderen Übungen');
  await p3.goto("about:blank");      /* WebKit hängt beim Schließen einer App-Seite – Seite nur verlassen */

  console.log('• Link und Ausprobieren');
  await page.click('#b-link');
  const link = await page.inputValue('#link');
  ok(link.startsWith(ORIGIN + 'x3_pflicht.html?vorgabe='), 'Link zeigt auf die App mit Vorgabe');
  const [p4] = await Promise.all([ctx.waitForEvent('page'), page.click('#b-try')]);
  p4.on('pageerror', e => errors.push('Link: ' + e.message));
  await p4.waitForLoadState();
  await p4.waitForFunction(() => window.LA && LA.shell && (LA.shell.screen === 'profiles' || LA.shell.screen === 'round'));
  if (await p4.evaluate(() => LA.shell.screen) === 'profiles') await p4.evaluate(() => LA.shell.selectProfile(LA.profiles.guest()));
  await p4.waitForFunction(() => LA.shell.screen === 'round');
  eq(await p4.evaluate(() => [LA.shell.round.modeId, LA.shell.round.level, document.title]), ['befehl', 2, title], 'Ausprobieren wirkt wie die Datei');
  await p4.goto("about:blank");      /* WebKit hängt beim Schließen einer App-Seite – Seite nur verlassen */

  console.log('• Mehrere Übungen, Forscher-Übung');
  await page.evaluate(() => BK_UI.pick('x2'));
  await page.locator('#modes input[value="befehl"]').check();
  await page.locator('#modes input[value="forscher"]').check();
  eq(await page.$$eval('#profil option', os => os.map(o => o.value)), ['Fuchs'], 'mit Forscher-Übung nur Fuchs als Lernweg, kein „Kind wählt“');
  await page.selectOption('#stufe', '2'); await page.locator('#stufeFest').check();
  [dl] = await Promise.all([page.waitForEvent('download'), page.click('#b-html')]);
  const multi = path.join(TMP, 'multi.html'); await dl.saveAs(multi);
  const p5 = await ctx.newPage(); p5.on('pageerror', e => errors.push('Multi: ' + e.message));
  await p5.goto('file://' + multi);
  await p5.waitForFunction(() => window.LA && LA.shell && LA.shell.screen);
  await p5.evaluate(() => LA.shell.selectProfile(LA.profiles.guest()));
  await p5.waitForFunction(() => LA.shell.screen === 'home');
  eq((await p5.evaluate(() => LA.shell.modes().map(m => m.id))).sort(), ['befehl', 'forscher'], 'nur die gewählten Übungen auf dem Startbildschirm');
  eq(await p5.evaluate(() => [LA.shell.levels('befehl').map(l => l.id), LA.shell.levels('forscher').map(l => l.id)]), [[2], [2]], 'Stufe festgehalten');
  eq(await p5.evaluate(() => LA.shell.lp), 'Fuchs', 'Lernweg Forscher aus der Vorgabe');
  await p5.goto("about:blank");      /* WebKit hängt beim Schließen einer App-Seite – Seite nur verlassen */

  console.log('• Text- und Datei-Einstellungen (Auftrag 16)');
  await page.evaluate(() => BK_UI.pick('x4'));
  await page.locator('#modes input[value="befehl"]').check();
  await page.fill('#appset input[data-set="auftrag"]', 'Baut zu zweit!');
  await page.locator('#appset input[type="file"]').setInputFiles({ name: 'tanz.codingprojekt', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ v: 1, titel: 'Tanz', x: 'y'.repeat(9000) }, null, 2)) });
  await page.waitForFunction(() => /Tanz/.test(document.querySelector('#appset .datei-info').textContent));
  await page.click('#b-link');
  const vg = JSON.parse(Buffer.from(new URL(await page.inputValue('#link')).searchParams.get('vorgabe').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  eq([vg.app_settings.auftrag, JSON.parse(vg.app_settings.startprojekt).titel], ['Baut zu zweit!', 'Tanz'], 'Text und Datei in der Vorgabe (Datei ohne Einrückung)');
  ok(await page.waitForFunction(() => /sehr lang/.test(document.querySelector('#msg').textContent), null, { timeout: 5000 }).then(() => true, () => false), 'Hinweis bei sehr langem Link');
  await page.locator('#appset .datei-weg').click();
  await page.click('#b-link');
  ok(!('startprojekt' in (JSON.parse(Buffer.from(new URL(await page.inputValue('#link')).searchParams.get('vorgabe').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).app_settings || {})), 'Datei entfernt');
  await page.locator('#appset input[type="file"]').setInputFiles({ name: 'k.codingprojekt', mimeType: 'application/json', buffer: Buffer.from('{kaputt') });
  await page.waitForFunction(() => /nicht gelesen/.test(document.querySelector('#appset .datei-info').textContent));
  ok(true, 'kaputte Datei wird gemeldet');

  console.log('• Ohne Netz und schmal');
  const p6 = page;      /* Hauptseite wiederverwenden (WebKit: neue Seiten nach App-Seiten sehr langsam) */
  await p6.goto('file://' + path.join(DIST, 'baukasten.html'));
  ok(await p6.locator('#offline').isVisible(), 'Hinweis bei lokal geöffneter Seite');
  await p6.evaluate(() => BK_UI.pick('x3'));
  ok(await p6.locator('#b-html').isDisabled(), 'lokal keine Downloads');

  const p7 = page;      /* Hauptseite wiederverwenden (WebKit: neue Seiten nach App-Seiten sehr langsam) */
  await p7.setViewportSize({ width: 390, height: 844 });
  await p7.goto(ORIGIN + 'baukasten.html?app=x3');
  ok(await p7.locator('#form').isVisible(), '?app= wählt die App direkt');
  eq(await p7.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'kein waagerechtes Scrollen bei 390 px');
  const small = await p7.$$eval('button, select, input[type=checkbox]', els => els.filter(e => e.offsetParent && e.type !== 'checkbox' && e.getBoundingClientRect().height < 44).map(e => e.id || e.textContent.trim()));
  eq(small, [], 'Bedienelemente hoch genug');


  console.log('• Übersicht verlinkt den Baukasten nur für Lehrkräfte');
  const p8 = page;      /* Hauptseite wiederverwenden (WebKit: neue Seiten nach App-Seiten sehr langsam) */
  await p8.goto(ORIGIN + 'index.html#lehrkraft=1');
  ok(await p8.locator('#to-baukasten').isVisible(), 'Knopf in der Lehrkraftansicht');
  await p8.goto(ORIGIN + 'index.html#kinder=2');
  ok(!(await p8.locator('#to-baukasten').isVisible()), 'nicht in der Kinderansicht');


  eq(network, [], 'keine Zugriffe ins Netz');
  eq(errors, [], 'keine Skriptfehler');
  await browser.close(); srv.close(); FX.cleanup();
  if (fails) { console.log(fails + ' von ' + checks + ' Prüfungen fehlgeschlagen (E2E baukasten).'); process.exit(1); }
  console.log(checks + ' Prüfungen bestanden (E2E baukasten).');
})().catch(e => { console.error(e); process.exit(1); });
