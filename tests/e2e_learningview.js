/* E2E-Test der LearningView-Anbindung mit nachgebautem LearningView-Fenster (Embed API).
   Das Elternfenster läuft unter https://learningview.org (über Playwright bedient, kein Netz), die App in einem
   iframe mit sandbox="allow-scripts" – wie hochgeladene Inhalte: kein localStorage, Origin "null".
   Geprüft: student (Lernweg wählen, üben, speichern, Ergebnis, wieder laden), preview, studentReview, class (Freigabe,
   Ablehnung, Namen als Text), settings (Vorlage speichern, danach gilt sie beim Üben), Pflicht-Einstellung (x3 aus dem Test-Regal, tests/regal_fixture.js).
   Aufruf: node tests/e2e_learningview.js [--webkit] */
'use strict';
const fs = require('fs');
const path = require('path');
const pw = require(process.env.PW_PATH || 'playwright');
const DIST = path.join(__dirname, '..', 'dist');
const LV = 'https://learningview.org/';
const WEBKIT = process.argv.includes('--webkit');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('  ✘ ' + msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + ' (erhalten: ' + JSON.stringify(a) + ', erwartet: ' + JSON.stringify(b) + ')');
const FX = require('./regal_fixture.js').build();
const FILES = { k0_demo: path.join(DIST, 'k0_demo.html'), s1_studio: path.join(DIST, 's1_studio.html'), x3: path.join(FX.dist, 'x3_pflicht.html') };

const HOST = `<!doctype html><html><head><meta charset="utf-8"><title>LV</title></head><body style="margin:0">
<iframe id="f" sandbox="allow-scripts" style="width:1180px;height:760px;border:0"></iframe>
<script>
const q = new URLSearchParams(location.search), app = q.get('app'), sid = q.get('sid') || '1', key = 'ans:' + app;
const get = k => JSON.parse(localStorage.getItem(k) || 'null'), set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const log = e => { const l = get('log') || []; l.push(e); set('log', l); };
const f = document.getElementById('f');
f.src = 'app.html?' + new URLSearchParams({ app, mode: q.get('mode'), tpl: get('tpl:' + app) || '' });
const reply = m => f.contentWindow.postMessage(m, '*');
addEventListener('message', e => {
  if (e.source !== f.contentWindow) return;
  const d = e.data, type = typeof d === 'string' ? d : (d && (d.type || d.action || (d.result ? 'result' : '?')));
  log({ type, d, sid });
  if (type === 'getAnswerData') { const a = get(key) || {}; setTimeout(() => reply({ type: 'sendAnswerData', data: a[sid] || '' }), 50); }
  else if (type === 'saveAnswerData') { const a = get(key) || {}; a[sid] = d.data; set(key, a); setTimeout(() => reply('SAVED'), 30); }
  else if (type === 'getClassAnswerData') {
    reply({ type: 'classDataConsentPending', request: 'getClassAnswerData' });
    setTimeout(() => {
      if (q.get('consent') === 'deny') return reply({ type: 'sendClassAnswerData', data: [], error: 'CLASS_DATA_CONSENT_DENIED' });
      const a = get(key) || {};
      reply({ type: 'sendClassAnswerData', data: [{ studentId: '1', name: 'Ada', surname: 'Müller', data: a['1'] || '' },
        { studentId: '2', name: '<b>Lin</b>', surname: '', data: a['2'] || '' }, { studentId: '3', name: 'Tom', surname: 'K.', data: '{kaputt' }] });
    }, 400);
  }
  else if (type === 'saveAppTemplate') { set('tpl:' + app, d.data); setTimeout(() => reply('APP_TEMPLATE_SAVED'), 30); }
});
</script></body></html>`;

function appHtml(url) {
  const q = new URL(url).searchParams, file = FILES[q.get('app')];
  const lvObj = JSON.stringify({ mode: q.get('mode'), appTemplate: q.get('tpl') || '' }).replace(/</g, '\\u003c');
  return fs.readFileSync(file, 'utf8').replace('<head>', '<head><script>window.learningView = ' + lvObj + ';</script>');
}

async function playRound(frame) {
  for (let i = 0; i < 80; i++) {
    const st = await frame.evaluate(() => LA.shell.screen);
    if (st === 'result') return true;
    if (!(await frame.evaluate(() => !!LA.shell.task))) {      // Beispiel „So geht es“ (Kleine Schritte) oder Zwischenfrage
      const b0 = frame.locator('.round .btn-primary:visible, .bubble-actions .btn:visible').first();
      if (await b0.count()) { await b0.click({ timeout: 2000 }).catch(() => {}); await frame.waitForTimeout(150); continue; }
    }
    const sol = await frame.evaluate(() => { const s = LA.shell; if (!s.task || s.task.done) return null; if (s.mode.solve) { s.onAnswer(s.mode.solve(s.task)); return null; } return s.task.solution; });
    if (sol != null) await frame.locator('.cmd[data-value="' + sol + '"]').click();     // Demo-App: passende Befehlskarte antippen
    await frame.waitForTimeout(120);
    const b = frame.locator('.bubble-actions .btn:visible, .confirm-box .btn:visible, .np-ok:visible').last();
    if (await b.count()) await b.click({ timeout: 2000 }).catch(() => {});
    await frame.waitForTimeout(120);
  }
  return false;
}

(async () => {
  const browser = WEBKIT ? await pw.webkit.launch(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}) : await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const network = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, locale: 'de-DE' });
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith(LV + 'host.html')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HOST });
    if (u.startsWith(LV + 'app.html')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: appHtml(u) });
    if (u.startsWith('data:') || u.startsWith('blob:') || u === 'about:blank') return r.continue();
    network.push(u); return r.abort();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  const open = async q => {
    await page.goto(LV + 'host.html?' + q);
    let fr = null;
    for (let i = 0; i < 100 && !fr; i++) { fr = page.frames().find(x => x.url().includes('app.html')); if (!fr) await page.waitForTimeout(50); }
    await fr.waitForFunction(() => window.LA && LA.shell && LA.shell.screen && LA.shell.screen !== 'lvload' && LA.shell.screen !== 'lv-student');
    return fr;
  };
  const hostLog = () => page.evaluate(() => JSON.parse(localStorage.getItem('log') || '[]'));
  const clearLog = () => page.evaluate(() => localStorage.removeItem('log'));
  const stored = (app, sid) => page.evaluate(([a, s]) => { const x = JSON.parse(localStorage.getItem('ans:' + a) || '{}')[s]; return x ? JSON.parse(x) : null; }, [app, sid]);
  await page.goto(LV + 'host.html?app=k0_demo&mode=preview');       // gleiche Origin für localStorage des Elternfensters
  await page.evaluate(() => localStorage.clear());

  console.log('• Üben (student): erster Start, Lernweg, Runde, Speichern, Ergebnis');
  let fr = await open('app=k0_demo&mode=student&sid=1');
  eq(await fr.evaluate(() => LA.shell.screen), 'guestlp', 'erster Start: Lernweg wählen');
  eq(await fr.locator('.lp-tile').count(), 3, 'drei Lernwege');
  eq(await fr.locator('.top-btn.back, [aria-label="Zurück"]').count(), 0, 'kein Zurück zur Profilwahl');
  eq(await fr.evaluate(() => [LA.lv.active, LA.lv.mode, LA.storage.persistent]), [true, 'student', false], 'LearningView erkannt, nur Arbeitsspeicher');
  ok((await hostLog()).some(e => e.type === 'setDialogSize' && e.d.size === 'max'), 'großer Dialog angefordert');
  await fr.locator('.lp-tile[data-lp="F"]').click();
  await fr.waitForFunction(() => LA.shell.screen === 'home');
  eq(await fr.locator('.top-btn.gear, .top-btn.link, .top-btn.more, .top-btn.full').count(), 0, 'kein Zahnrad, kein QR-Code, keine Links zu anderen Apps');
  ok(!(await fr.locator('.screen.home').textContent()).includes('Hallo Ich'), 'Begrüßung ohne Namen');
  await fr.locator('.btn-go').click();
  ok(await playRound(fr), 'Runde durchgespielt');
  await page.waitForTimeout(800);
  let st = await stored('k0_demo', '1');
  ok(st && st.version === 1 && st.app === 'k0', 'Stand in LearningView gespeichert');
  eq(st && [st.lp, st.pdata.rounds], ['F', 1], 'Lernweg und Runde im Stand');
  ok(st && st.pdata.log.length >= 5, 'Protokoll im Stand');
  const log1 = await hostLog();
  const scores = log1.filter(e => e.type === 'result').map(e => e.d.result.score.scaled);
  ok(scores.length === 1 && scores[0] >= 0 && scores[0] <= 1, 'ein Ergebnis gemeldet: ' + JSON.stringify(scores));
  ok(log1.filter(e => e.type === 'saveAnswerData').length <= 8, 'Speichern gebündelt: ' + log1.filter(e => e.type === 'saveAnswerData').length + ' Aufträge');
  const stars = await fr.evaluate(() => LA.shell.session.pdata.stars);

  console.log('• Wieder öffnen: Stand kommt aus LearningView');
  fr = await open('app=k0_demo&mode=student&sid=1');
  eq(await fr.evaluate(() => LA.shell.screen), 'home', 'direkt der Startbildschirm');
  eq(await fr.evaluate(() => [LA.shell.session.lp, LA.shell.session.pdata.rounds, LA.shell.session.pdata.stars]), ['F', 1, stars], 'Lernweg, Runden, Sterne wieder da');
  fr = await open('app=k0_demo&mode=student&sid=2');
  eq(await fr.evaluate(() => LA.shell.screen), 'guestlp', 'anderes Kind: eigener, leerer Stand');
  await fr.locator('.lp-tile[data-lp="S"]').click();
  await fr.locator('.btn-go').click();
  ok(await playRound(fr), 'Runde des zweiten Kindes');
  await page.waitForTimeout(800);
  eq((await stored('k0_demo', '2') || {}).lp, 'S', 'Stand des zweiten Kindes');

  console.log('• Freier Modus mit Projekt (K1), Fertig-Meldung (K2), Ansehen-Modus (K3)');
  await clearLog();
  fr = await open('app=k0_demo&mode=student&sid=4');
  await fr.locator('.lp-tile[data-lp="S"]').click();
  await fr.locator('.mode-tile', { hasText: 'Mein Weg' }).click();
  await fr.locator('.btn-go').click();
  await fr.locator('.weg-stage').waitFor();
  for (const d of ['o', 'r', 'r']) await fr.locator('.weg-pfeil[data-dir="' + d + '"]').click();
  await page.waitForTimeout(900);
  eq((await stored('k0_demo', '4') || { pdata: {} }).pdata.app, { weg: { prog: ['o', 'r', 'r'] } }, 'K1: Projekt im LearningView-Stand');
  eq((await hostLog()).filter(e => e.type === 'result').length, 0, 'K2: vor „Ich bin fertig“ kein Ergebnis');
  await fr.locator('.weg-fertig').click();
  await page.waitForTimeout(900);
  eq((await hostLog()).filter(e => e.type === 'result').map(e => e.d.result.score.scaled), [1], 'K2: Ergebnis 1 (100 %) erst mit „Ich bin fertig“');
  eq(((await stored('k0_demo', '4') || { pdata: {} }).pdata.fertig || {}).weg && 1, 1, 'K2: Fertig-Meldung im Stand');
  fr = await open('app=k0_demo&mode=student&sid=4');
  await fr.locator('.mode-tile', { hasText: 'Mein Weg' }).click();
  await fr.locator('.btn-go').click();
  await fr.locator('.weg-stage').waitFor();
  eq(await fr.locator('.weg-stage .path').count(), 3, 'K1: Projekt nach erneutem Öffnen wieder da');
  fr = await open('app=k0_demo&mode=studentReview&sid=4');
  await fr.waitForSelector('.lv-view .t-review');
  eq(await fr.locator('.lv-view .t-review .path').count(), 3, 'K3: Ansehen-Modus zeigt das Projekt');
  ok(/Fertig gemeldet/.test(await fr.locator('.lv-view').textContent()), 'K3: Fertig-Meldung genannt');
  await page.waitForTimeout(500);
  eq((await hostLog()).filter(e => e.type === 'saveAnswerData' && e.sid === '4').length > 0, true, 'gespeichert wurde nur beim Üben');

  console.log('• Studio: Projekt im LearningView-Stand, nach erneutem Öffnen wieder da, Ansehen-Modus (Auftrag 11)');
  await clearLog();
  fr = await open('app=s1_studio&mode=student&sid=5');
  await fr.locator('.lp-tile[data-lp="S"]').click();
  if (await fr.locator('.btn-go').count()) await fr.locator('.btn-go').click();
  await fr.locator('.st-neu').click();
  await fr.locator('.st-editor .bl-reiter-k[data-kat="aussehen"]').click();
  await fr.locator('.st-editor .bl-vorlage[data-b="sage"]').click();
  await fr.locator('.st-editor .bl-stelle[data-stelle="0.tue.0"]').click();
  await page.waitForTimeout(900);
  const sapp = ((await stored('s1_studio', '5')) || { pdata: {} }).pdata.app || {};
  eq([(sapp.studio || {}).liste, ((sapp['p:1'] || { figuren: [{}] }).figuren[0].programm || { skripte: [{ tue: [] }] }).skripte[0].tue.map(b => b.b)], [['1'], ['sage']], 'K1: Studio-Projekt im LearningView-Stand');
  fr = await open('app=s1_studio&mode=student&sid=5');
  if (await fr.locator('.btn-go').count()) await fr.locator('.btn-go').click();
  await fr.locator('.st-projekt').waitFor();
  await fr.locator('.st-oeffnen').click();
  eq(await fr.locator('.st-editor .bl-programm .bl-block').count(), 1, 'Projekt nach erneutem Öffnen wieder da');
  fr = await open('app=s1_studio&mode=studentReview&sid=5');
  await fr.waitForSelector('.lv-view .t-review[data-mode="studio"] .st-r-p');
  eq([await fr.locator('.lv-view .st-r-p').count(), await fr.locator('.lv-view .bl-palette').count()], [1, 0], 'K3: Projekt im Ansehen-Modus, ohne Palette');
  // Klassenansicht des Studios (Auftrag 16, 5.11): Tabelle mit Projektname, Stufe, Bausteine-Nachweis, „gelaufen“; Antippen öffnet den Ansehen-Modus
  await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('ans:s1_studio')); a['1'] = a['5']; localStorage.setItem('ans:s1_studio', JSON.stringify(a)); });
  fr = await open('app=s1_studio&mode=class');
  await fr.waitForSelector('.lv-view .st-klasse');
  const kz = await fr.locator('.lv-view .st-klasse tbody tr').evaluateAll(l => l.map(r => [...r.cells].map(c => c.textContent.trim())));
  eq(kz.length, 3, 'Studio-Klassenansicht: je Projekt eine Zeile, Kinder ohne Projekt eine');
  eq(kz[0].slice(1), ['Projekt 1', '1', '–', '–', '–', '–', '–', 'nein'], 'Projekt mit Stufe, Bausteine-Nachweis und „gelaufen“');
  ok(/noch nicht bearbeitet/.test(kz[1].join(' ')) && /nicht lesbar/.test(kz[2].join(' ')), 'Kinder ohne Stand und mit kaputtem Stand');
  eq(await fr.locator('.lv-view .st-klasse b').count(), 0, 'Namen als Text');
  await fr.locator('.lv-view .st-k-p').click();
  await fr.waitForSelector('.lv-view .t-review[data-mode="studio"] .st-r-p[aria-pressed="true"]');
  ok(/Ada Müller/.test(await fr.locator('.lv-view h3').first().textContent()), 'Antippen öffnet den Ansehen-Modus des Kindes');
  await fr.locator('.t-back').click();
  await fr.waitForSelector('.lv-view .st-klasse');
  ok(true, 'zurück zur Klassenansicht');
  fr = await open('app=s1_studio&mode=class&consent=deny');
  await fr.waitForSelector('.lv-view .t-warn');
  eq(await fr.locator('.lv-view .st-klasse').count(), 0, 'Studio ohne Freigabe: Erklärung statt leerer Klasse');
  // Einstellungen der Studio-Aufgabe: Karte, Auftrag (Text), Startprojekt (Datei)
  fr = await open('app=s1_studio&mode=settings');
  await fr.waitForSelector('.lv-view [data-set="karte"]');
  await fr.selectOption('.lv-view [data-set="karte"]', 's3c');
  await fr.locator('.lv-view .t-textset input').fill('Ändert das Spiel!');
  await fr.locator('.lv-view .t-textset input').dispatchEvent('change');
  await fr.locator('.lv-view .t-dateiset .t-datei').setInputFiles({ name: 'x.codingprojekt', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ v: 1, titel: 'Start' })) });
  await fr.waitForFunction(() => /Start/.test(document.querySelector('.t-datei-info').textContent));
  await page.waitForTimeout(700);
  const stpl = await page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('tpl:s1_studio'))).preset.app_settings);
  eq(stpl, { karte: 's3c', startprojekt: '{"v":1,"titel":"Start"}', auftrag: 'Ändert das Spiel!' }, 'Studio-Vorgabe in der Vorlage der Aufgabe');
  fr = await open('app=s1_studio&mode=student&sid=6');
  await fr.locator('.lp-tile[data-lp="S"]').click();
  if (await fr.locator('.btn-go').count()) await fr.locator('.btn-go').click();
  await fr.locator('.st-werk').waitFor();
  eq([await fr.locator('.st-titel-k').textContent(), (await fr.locator('.st-lk-in').textContent()).includes('Ändert das Spiel!')], ['Klick-Spiel', true], 'Kind startet mit der Karte und dem Auftrag der Aufgabe');

  console.log('• Vorschau: üben ohne Speichern');
  await clearLog();
  fr = await open('app=k0_demo&mode=preview&sid=7');
  ok(['guestlp', 'home'].includes(await fr.evaluate(() => LA.shell.screen)), 'Vorschau startet');
  await fr.locator('.lp-tile[data-lp="S"]').click();
  await fr.locator('.btn-go').click();
  ok(await playRound(fr), 'Runde in der Vorschau');
  await page.waitForTimeout(700);
  const lp = await hostLog();
  eq(lp.filter(e => ['getAnswerData', 'saveAnswerData', 'result'].includes(e.type)).length, 0, 'Vorschau lädt und speichert nichts, kein Ergebnis');

  console.log('• Einzelne Schülerlösung (studentReview)');
  await clearLog();
  fr = await open('app=k0_demo&mode=studentReview&sid=1');
  await fr.waitForSelector('.lv-view .t-comp');
  eq(await fr.locator('.lv-view .t-comp').count(), 1, 'die Kompetenz der App');
  ok(/Kleine Schritte/.test(await fr.locator('.lv-view').textContent()), 'Lernweg genannt');
  eq(await fr.locator('.lv-view button:has-text("zurücksetzen")').count(), 0, 'nichts zum Zurücksetzen');
  await page.waitForTimeout(600);
  eq((await hostLog()).filter(e => ['saveAnswerData', 'result'].includes(e.type)).length, 0, 'nur lesen: nichts gespeichert, kein Ergebnis');
  fr = await open('app=k0_demo&mode=studentReview&sid=9');
  await fr.waitForSelector('.lv-view .t-note');
  ok(/noch nicht bearbeitet/.test(await fr.locator('.lv-view').textContent()), 'Kind ohne Stand');

  console.log('• Klassenübersicht (class)');
  fr = await open('app=k0_demo&mode=class');
  await fr.waitForFunction(() => /fragt nach/.test(document.querySelector('.lv-view').textContent));
  ok(true, 'Hinweis während der Freigabe');
  await fr.waitForSelector('.lv-view .t-class');
  eq(await fr.locator('.lv-view .t-class tbody tr').count(), 3, 'drei Kinder');
  ok(/3 Kinder im Kurs, 2 mit Lernstand/.test(await fr.locator('.lv-view').textContent()), 'Zusammenfassung');
  eq(await fr.locator('.lv-view .t-class b').count(), 0, 'Namen werden als Text gezeigt, nicht als HTML');
  ok((await fr.locator('.lv-view .t-class').textContent()).includes('<b>Lin</b>'), 'Name wörtlich');
  ok(/nicht lesbar/.test(await fr.locator('.lv-view .t-class tbody tr').nth(2).textContent()), 'kaputter Stand bricht die Übersicht nicht');
  await fr.locator('.t-pick', { hasText: 'Ada Müller' }).click();
  await fr.waitForSelector('.lv-view .t-comp');
  ok(/Ada Müller/.test(await fr.locator('.lv-view h3').first().textContent()), 'Auswertung von Ada');
  await fr.locator('.t-back').click();
  await fr.waitForSelector('.lv-view .t-class');
  ok(true, 'zurück zur Übersicht');
  fr = await open('app=k0_demo&mode=class&consent=deny');
  await fr.waitForSelector('.lv-view .t-warn');
  ok(/nicht freigegeben/.test(await fr.locator('.lv-view .t-warn').textContent()), 'Ablehnung wird erklärt');
  eq(await fr.locator('.lv-view .t-class').count(), 0, 'ohne Freigabe keine Tabelle');

  console.log('• Einstellungen (settings) und ihre Wirkung');
  fr = await open('app=k0_demo&mode=settings');
  await fr.waitForSelector('.lv-view input[name="modus"]');
  await fr.locator('.lv-view input[name="modus"][value="befehl"]').check();
  await fr.selectOption('#lv-stufe', '2');
  await fr.locator('#lv-fest').check();
  await fr.selectOption('#lv-profil', 'S');
  await fr.fill('#lv-runde', '4'); await fr.locator('#lv-runde').dispatchEvent('change');
  await fr.waitForFunction(() => /Gespeichert/.test(document.querySelector('.lv-status').textContent));
  const tpl = JSON.parse(await page.evaluate(() => JSON.parse(localStorage.getItem('tpl:k0_demo'))));
  eq(tpl, { version: 1, preset: { v: 1, app: 'k0', modi: ['befehl'], stufe: 2, stufeFest: true, profil: 'S', runde: 4 } }, 'Vorlage gespeichert');
  eq(await fr.evaluate(() => [...document.querySelectorAll('#lv-profil option')].map(o => o.value)), ['', 'F', 'S', 'Fuchs'], 'Lernweg auch offen lassbar');
  fr = await open('app=k0_demo&mode=settings');
  await fr.waitForSelector('#lv-stufe');
  eq(await fr.evaluate(() => [document.querySelector('input[value="befehl"]').checked, document.querySelector('#lv-stufe').value, document.querySelector('#lv-profil').value, document.querySelector('#lv-runde').value]),
    [true, '2', 'S', '4'], 'Einstellungen beim erneuten Öffnen wieder da');
  fr = await open('app=k0_demo&mode=student&sid=5');
  eq(await fr.evaluate(() => [LA.shell.screen, LA.shell.round && LA.shell.round.level, LA.shell.session.lp, LA.preset.active && LA.preset.active.runde]), ['round', 2, 'S', 4], 'Kind übt sofort mit der Vorgabe: Übung, Stufe 2, Standard, 4 Aufgaben');

  console.log('• Pflicht-Einstellung (x3)');
  fr = await open('app=x3&mode=student&sid=1');
  eq(await fr.evaluate(() => LA.shell.screen), 'guestlp', 'x3: Lernweg wählen');
  await fr.locator('.lp-tile[data-lp="S"]').click();
  await fr.waitForSelector('.lv-setup');
  eq(await fr.locator('.setup-open').count(), 0, 'keine Rechenfrage, kein Einstellen im Kinderbildschirm');
  ok(/Einstellungen/.test(await fr.locator('.lv-setup').textContent()), 'Hinweis auf die Einstellungen in LearningView');
  await page.waitForFunction(() => /"lp":"S"/.test(JSON.parse(localStorage.getItem('ans:x3') || '{}')['1'] || ''), null, { timeout: 5000 }).catch(() => {});   // gebündeltes Speichern abwarten
  fr = await open('app=x3&mode=settings');
  await fr.waitForSelector('.lv-view select[data-set="start"]');
  ok(await fr.locator('.lv-problems').isVisible() && /Startrichtung/.test(await fr.locator('.lv-problems').textContent()), 'Hinweis: Pflicht-Einstellung fehlt');
  await fr.selectOption('.lv-view select[data-set="start"]', 'u');
  await fr.waitForFunction(() => /Gespeichert/.test(document.querySelector('.lv-status').textContent));
  ok(await fr.locator('.lv-problems').isHidden(), 'mit Pflicht-Einstellung kein Hinweis mehr');
  eq(JSON.parse(await page.evaluate(() => JSON.parse(localStorage.getItem('tpl:x3')))).preset.app_settings, { start: 'u' }, 'Pflicht-Einstellung in der Vorlage');
  fr = await open('app=x3&mode=student&sid=1');
  await fr.waitForFunction(() => LA.shell.screen === 'home');      // Lernweg ist schon gespeichert
  ok(true, 'x3 mit Vorlage: Kind kann üben');

  console.log('• Sicherheit und Netz');
  eq(network, [], 'keine Netzzugriffe');
  eq(errors, [], 'keine Skriptfehler');
  const frames = page.frames().filter(x => x.url().includes('app.html'));
  eq(await frames[0].evaluate(() => { try { return typeof window.localStorage.getItem; } catch (e) { return 'gesperrt'; } }), 'gesperrt', 'iframe ohne localStorage wie in LearningView');

  await browser.close(); FX.cleanup();
  console.log(fails ? fails + ' von ' + checks + ' Prüfungen fehlgeschlagen (E2E learningview).' : checks + ' Prüfungen bestanden (E2E learningview).');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
