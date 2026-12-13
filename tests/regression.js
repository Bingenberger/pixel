/* Regressionstest über alle Apps (Auftrag 19).
   Teil 1 „Alle Übungen“: Jede Übungsform jeder App im Regal wird in jeder Stufe einmal ganz durchgespielt, im Browser
     wie ein Kind (Antwort = Lösung der Aufgabe, dann „Weiter“). Die Lernwege wechseln reihum (nur solche, die die
     Übungsform hat). Erwartet: jede Antwort richtig, die Runde endet mit dem Ergebnis, der Stand ist gespeichert,
     keine Fehler der Seite, kein Netzzugriff. Freie Modi (Studio) öffnen das Beispiel der ersten Auftragskarte.
   Teil 2 „Lernstände aus Version 1.0“: tests/fixtures/v1_0/<app>.json hält den Gerätespeicher, den Version 1.0
     nach zwei Kindern (Ada: Standard, Ben: Kleine Schritte) und je einer Runde in jeder Übungsform (Studio: ein Projekt)
     geschrieben hat. Jede neue Version muss ihn laden: Profile, Sterne, Runden, Stufen, Protokoll und Projekte bleiben,
     Startseite, Übungsauswahl und Lehrkraftbereich öffnen ohne Fehler.
   Aufruf: node tests/regression.js [--webkit] [app …]
           node tests/regression.js --neu     nimmt die Lernstände neu auf (nur bewusst, bei einem Versionssprung des Speicherformats) */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, main } = require('./e2e_lib.js');
const { regalApps, studioBeispiel } = require('./lib/bilder.js');

const FIX = path.join(ROOT, 'tests', 'fixtures', 'v1_0');
const NEU = process.argv.includes('--neu');
const NUR = process.argv.slice(2).filter(a => !a.startsWith('--'));
const APPS = regalApps().filter(m => !NUR.length || NUR.includes(m.id) || NUR.includes(path.basename(m.file, '.html')));
const LPS = ['F', 'S', 'Fuchs'];
const datei = m => 'file://' + path.join(ROOT, 'dist', m.file);
const stem = m => path.basename(m.file, '.html');

/** Eine Runde im Browser durchspielen: Lösung geben, „Weiter“ tippen, bis das Ergebnis kommt. */
const spiele = page => page.evaluate(async () => {
  const S = LA.shell, out = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 40 && S.screen === 'round'; i++) {
    if (S.stage && S.stage.classList.contains('is-example') && S.round && !S.round.task) { S.nextTask(); await sleep(120); continue; }     // Kleine Schritte: gelöstes Beispiel zuerst
    if (!S.round || !S.round.task || S.busy) { await sleep(60); const b = document.querySelector('.confirm-box .btn'); if (b) b.click(); await sleep(120); continue; }
    const res = S.round.submit(S.round.task.solution);
    out.push(res && res.result);
    S.react(res);
    for (let k = 0; k < 30 && !document.querySelector('.confirm-box .btn'); k++) await sleep(30);
    const b = document.querySelector('.confirm-box .btn');
    if (b) b.click();
    await sleep(80);
  }
  return { out, screen: S.screen };
});

async function alleUebungen(browser) {
  section('Teil 1: alle Übungsformen in allen Stufen');
  let runden = 0;
  await Promise.all(APPS.map(async m => {
    const ctx = await newContext(browser);
    let n = 0;
    for (const mo of m.modes) {
      const lps = LPS.filter(l => (mo.profiles || LPS).includes(l));
      const stufen = mo.levels && mo.levels.length ? mo.levels : (m.levels || []).map(l => l.id).filter(Boolean).length ? m.levels.map(l => l.id) : [1];
      for (const lv of stufen) {
        const lp = lps[n++ % lps.length];
        const page = await newPage(ctx);
        await page.goto(datei(m) + `?embed=1&lock=1&profil=${lp}&modus=${mo.id}&stufe=${lv}&runde=3&seed=${19 + n}`);
        await page.evaluate(() => document.fonts.ready);
        const was = `${m.id} ${mo.id} Stufe ${lv} ${lp}`;
        if (mo.free) {
          if (m.id === 's1') { await studioBeispiel(page); ok(await page.locator('.st-auftrag').count() === 1, was + ': Auftragskarte offen'); }
        } else {
          const r = await spiele(page);
          ok(r.out.length >= 1 && r.out.every(x => x === 'ok'), was + ': alle Antworten richtig ' + JSON.stringify(r.out));
          eq(r.screen, 'result', was + ': Runde endet mit dem Ergebnis');
          ok(await page.evaluate(() => LA.profiles.loadData('gast').rounds >= 1), was + ': Stand gespeichert');
        }
        eq(page.errors, [], was + ': keine Fehler');
        runden++;
        await page.close();
      }
    }
    eq(ctx.network, [], m.id + ': kein Netzzugriff');
    await ctx.close();
  }));
  console.log(`  ${runden} Runden in ${APPS.length} Apps`);
}

/** Lernstand aufnehmen: zwei Kinder, je eine Runde in jeder Übungsform (Ada) bzw. in der ersten (Ben), im Studio ein Projekt. */
async function aufnehmen(browser, m) {
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  await page.goto(datei(m));
  await page.evaluate(() => document.fonts.ready);
  const ids = await page.evaluate(() => [LA.profiles.add({ name: 'Ada', lp: 'S', klasse: 3 }).id, LA.profiles.add({ name: 'Ben', lp: 'F', klasse: 2 }).id]);
  for (const [pid, modes] of [[ids[0], m.modes], [ids[1], m.modes.slice(0, 1)]]) {
    for (const mo of modes) {
      await page.goto(datei(m) + `?seed=5`);
      await page.evaluate(pid => LA.shell.selectProfile(LA.profiles.get(pid)), pid);
      const lv = mo.levels && mo.levels.length ? mo.levels[0] : 1;
      await page.evaluate(([id, lv]) => LA.shell.startRound(id, lv), [mo.id, lv]);
      if (mo.free) { if (m.id === 's1') await studioBeispiel(page); }
      else await spiele(page);
    }
  }
  const speicher = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('ggs-coding:')).sort().map(k => [k, localStorage.getItem(k)])));
  eq(page.errors, [], m.id + ': Aufnahme ohne Fehler');
  await ctx.close();
  fs.mkdirSync(FIX, { recursive: true });
  const f = path.join(FIX, stem(m) + '.json');
  fs.writeFileSync(f, JSON.stringify({ app: m.id, version: fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8').match(/^VERSION = "(.+)"/m)[1], kinder: ids, speicher }, null, 1) + '\n');
  console.log('  ' + path.relative(ROOT, f) + '  ' + Object.keys(speicher).length + ' Einträge');
}

async function lernstaende(browser) {
  section('Teil 2: Lernstände aus Version 1.0 laden');
  for (const m of APPS) {
    const f = path.join(FIX, stem(m) + '.json');
    if (!fs.existsSync(f)) { ok(false, m.id + ': Lernstand fehlt (node tests/regression.js --neu)'); continue; }
    const fx = JSON.parse(fs.readFileSync(f, 'utf8'));
    const ctx = await newContext(browser);
    await ctx.addInitScript(sp => { if (!sessionStorage.getItem('rg')) { sessionStorage.setItem('rg', '1'); localStorage.clear(); for (const [k, v] of Object.entries(sp)) localStorage.setItem(k, v); } }, fx.speicher);
    const page = await newPage(ctx);
    await page.goto(datei(m));
    await page.evaluate(() => document.fonts.ready);
    eq(await page.locator('.profile-tile span').allTextContents(), ['Ada', 'Ben', 'Gast'], m.id + ': Profile aus Version 1.0');
    for (const pid of fx.kinder) {
      const alt = JSON.parse(fx.speicher[`ggs-coding:v1:${m.id}:${pid}`]);
      const neu = await page.evaluate(pid => LA.profiles.loadData(pid), pid);
      for (const k of ['stars', 'rounds', 'cur', 'agg']) eq(neu[k], alt[k], `${m.id} ${pid}: ${k} unverändert`);
      eq(neu.log.length, alt.log.length, `${m.id} ${pid}: Protokoll vollständig`);
      eq(Object.keys(neu.app || {}).sort(), Object.keys(alt.app || {}).sort(), `${m.id} ${pid}: Projektspeicher vollständig`);
    }
    await page.locator('.profile-tile', { hasText: 'Ada' }).click();
    await page.waitForTimeout(400);
    if (m.id === 's1') {
      if (!await page.locator('.st-projekt').count()) await page.evaluate(() => LA.shell.startRound('studio', 1));
      await page.waitForTimeout(300);
      ok(await page.locator('.st-projekt').count() >= 1, m.id + ': Projekt aus Version 1.0 in der Liste');
    }
    else ok(await page.locator('.mode-tile, .mode, [data-mode]').count() >= 1 || await page.locator('input[type=radio]').count() >= 1, m.id + ': Übungsauswahl');
    await openTeacher(page);
    await page.waitForTimeout(300);
    await closeTeacher(page);
    eq(page.errors, [], m.id + ': keine Fehler mit dem alten Lernstand');
    await ctx.close();
  }
}

async function regal(browser) {
  section('Teil 3: Regal mit allen Apps');
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  await page.goto('file://' + path.join(ROOT, 'dist', 'index.html'));
  const b = await page.locator('#k-teacher').boundingBox();                    // Lehrkraftansicht: Zahnrad 3 Sekunden halten, Rechenaufgabe
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(3300); await page.mouse.up();
  await page.locator('#gate-in').fill(String(await page.evaluate(() => REGAL.gateAnswer))); await page.locator('#gate-in').press('Enter');
  eq(await page.evaluate(() => REGAL.view), 'teacher', 'Lehrkraftansicht');
  const alle = regalApps().map(m => m.id.toUpperCase());
  for (const href of await page.$$eval('#bulk a', as => as.map(a => a.getAttribute('href')))) ok(fs.existsSync(path.join(ROOT, 'dist', href)), 'Download vorhanden: ' + href);
  eq(await page.locator('#bulk a').count(), 9, 'Downloads: zwei Sammel-ZIPs, vier Hefte, Material, Handbuch PDF und DOCX');
  const sichtbar = () => page.$$eval('.app:not([hidden])', els => els.map(e => e.id.toUpperCase()));
  eq((await sichtbar()).sort(), alle.slice().sort(), 'alle Apps im Regal');
  for (const [q, erwartet] of [['Heft 1', ['A1', 'R1', 'R2', 'R3']], ['heft 2', ['R4', 'R5', 'R6', 'S1']], ['Heft 2 Zähler', ['R6']]]) {
    await page.locator('#q').fill(q);
    await page.waitForTimeout(100);
    eq((await sichtbar()).sort(), erwartet, 'Suche „' + q + '“');
  }
  await page.locator('#q').fill('');
  for (const m of regalApps()) ok(await page.locator('#' + m.id + ' .shot img').count() === 1, m.id + ': Vorschaubild');
  eq(page.errors, [], 'Regal ohne Fehler');
  await ctx.close();
}

main('Regression', async browser => {
  if (NEU) { for (const m of APPS) await aufnehmen(browser, m); return; }
  await alleUebungen(browser);
  await lernstaende(browser);
  if (!NUR.length) await regal(browser);
});
