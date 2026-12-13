/* E2E-Test einer gebauten Pixel-App mit Playwright, hier für die Demo-App k0_demo (übernommen aus dem Kern-Test der Mathe-Apps,
   angepasst an Befehlskarten statt Ziffernblock).
   Aufruf:  node tests/e2e_k0_demo.js [--shots] [--webkit]
   Umgebung: PW_PATH = Pfad zum playwright-Modul (sonst "playwright"), CHROME_PATH = Chromium (optional),
             WEBKIT_PATH = WebKit-Startskript pw_run.sh (optional, für --webkit).
   Geprüft wird: file://-Aufruf, keine Netzwerkanfragen, Rundenablauf mit richtigen und falschen Antworten, Rückmeldestufen,
   Speichern/Neuladen (Präfix ggs-coding), Lehrkraftbereich, Export/Import, URL-Parameter, Einbettung (postMessage), SCORM,
   Speicher-Fallback, Vorlesen, Tastatur, Layout in vier Bildschirmformaten (Bildschirmfotos in tests/screenshots/). */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, addChild, shotAll, main } = require('./e2e_lib.js');

const FILE = path.join(ROOT, 'dist', 'k0_demo.html');
const URL0 = 'file://' + FILE;
let TMP = '';

/* ---------- Bedien-Helfer: Befehlskarten ---------- */
const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, solution: t.solution, rep: !!t.rep, prompt: t.prompt, level: t.level, n: t.choices.length }; });
const card = (page, v) => page.locator('.entry .cmd[data-value="' + v + '"]');
const wrongCard = (page, sol) => page.locator('.entry .cmd:not([data-value="' + sol + '"])').first();
const confirmBtn = page => page.locator('.confirm-box .btn');
async function solve(page) { const t = await task(page); await card(page, t.solution).click(); await confirmBtn(page).click(); return t; }
async function failTask(page) {                    // dreimal falsch → Lösung mit Weg → „Verstanden“
  const t = await task(page);
  for (let i = 0; i < 3; i++) await wrongCard(page, t.solution).click();
  await confirmBtn(page).click();
  return t;
}
async function playRound(page, plan) {              // plan(i) → 'ok' | 'fail'; spielt bis zum Ergebnisbildschirm
  let i = 0;
  while (await page.locator('.round').count()) {
    if (await page.locator('.bubble-actions .btn').count() && !(await page.evaluate(() => !!LA.shell.round.task))) { await page.locator('.bubble-actions .btn').last().click(); continue; }
    const t = await task(page);
    if (!t.rep && plan && plan(i) === 'fail') await failTask(page); else await solve(page);
    if (!t.rep) i++;
  }
}
const stored = (page, suffix) => page.evaluate(s => JSON.parse(localStorage.getItem('ggs-coding:v1:k0:' + s)), suffix);

/* ---------- Testablauf ---------- */
async function run(browser, name, tmp) {
  TMP = tmp;
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);

  section('Start per file://, Schrift, Profilwahl');
  await page.goto(URL0);
  ok(await page.locator('.profile-tile').count() === 1, 'Profilwahl zeigt zu Beginn nur „Gast“');
  ok(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('20px "Lernapps Schrift"'))), 'Schrift (Andika-Teilmenge) ist eingebettet und geladen');
  eq(await page.evaluate(() => getComputedStyle(document.body).fontFamily.split(',')[0].replace(/"/g, '')), 'Lernapps Schrift', 'Grundschrift');
  ok(parseFloat(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)) >= 20, 'Grundgröße ≥ 20 px');
  eq(await page.title(), 'Befehle', 'Titel der App');
  if (full) await shotAll(page, 'profilwahl_leer');

  section('Lehrkraftbereich: Zugang, Kinder anlegen');
  await page.locator('.gear').click();
  ok(await page.locator('.toast:visible').count() === 1 && !(await page.locator('.gate-input').count()), 'kurzes Tippen auf das Zahnrad öffnet nichts, zeigt nur den Hinweis');
  const box = await page.locator('.gear').boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down(); await page.waitForSelector('.gate-input', { timeout: 6000 }); await page.mouse.up();
  await page.locator('.gate-input').fill('1'); await page.locator('.dialog .btn-primary').click();
  ok(!(await page.locator('.t-panel').count()), 'falsche Antwort auf die Rechenaufgabe öffnet den Bereich nicht');
  await openTeacher(page);
  await addChild(page, 'Mia', 'F'); await addChild(page, 'Ben', 'Fuchs'); await addChild(page, 'Lina', 'S');
  eq(await page.locator('.t-table tbody tr:not(.t-guest)').count(), 3, 'drei Kinder angelegt');
  if (full) await shotAll(page, 'lehrkraft_kinder');
  await closeTeacher(page);
  eq(await page.locator('.profile-tile span').allTextContents(), ['Mia', 'Ben', 'Lina', 'Gast'], 'Profilkacheln');

  section('F-Profil: gelöstes Beispiel, Runde mit 5 Aufgaben, Rückmeldestufen');
  await page.locator('.profile-tile', { hasText: 'Mia' }).click();
  eq(await page.evaluate(() => document.body.dataset.lp), 'F', 'Profilfarbe F (lila)');
  eq(await page.evaluate(() => getComputedStyle(document.querySelector('.top')).backgroundColor), 'rgb(122, 94, 168)', 'Kopfzeile lila');
  if (full) await shotAll(page, 'start_F');
  await page.locator('.btn-go').click();
  ok(await page.locator('.stage.is-example').count() === 1, 'F-Profil beginnt mit einem gelösten Beispiel');
  ok(await page.locator('.stage.is-example .help .path').count() >= 1, 'Beispiel zeigt den Weg mit Pfeilen');
  if (full) await shotAll(page, 'beispiel_F');
  await page.locator('.bubble-actions .btn').click();
  eq(await page.locator('.progress .dot').count(), 5, 'F-Runde hat 5 Aufgaben');
  ok(await page.locator('.board .pixel').count() === 1 && await page.locator('.board .star').count() === 1, 'Spielfeld mit Pixel und Stern');
  eq((await task(page)).n, 2, 'F-Profil: zwei Karten zur Wahl');
  eq(await page.locator('.entry .cmd').count(), 2, 'zwei Befehlskarten');
  ok(await page.locator('.entry .cmd .cmd-arrow').count() >= 2 && await page.locator('.entry .cmd .cmd-word').count() >= 2, 'Stufe 1: Karten mit Pfeil und Wort');
  if (full) await shotAll(page, 'aufgabe');

  // Aufgabe 1: sofort richtig → grün
  let t = await task(page);
  await card(page, t.solution).click();
  ok(await card(page, t.solution).evaluate(b => b.classList.contains('fb-ok')), 'richtig: Karte grün markiert');
  eq(await page.locator('.bubble').getAttribute('data-kind'), 'ok', 'richtig: Sprechblase grün');
  eq(await page.locator('.mascot').getAttribute('data-state'), 'ok', 'richtig: Maskottchen nickt');
  ok((await page.locator('.bubble-text').textContent()).startsWith('Richtig.'), 'richtig: sachbezogenes Lob');
  eq(await confirmBtn(page).textContent(), 'Weiter', 'Knopf heißt jetzt „Weiter“');
  ok(await page.locator('.entry .cmd:not(:disabled)').count() === 0, 'nach der Antwort sind die Karten gesperrt');
  if (full) await shotAll(page, 'rueckmeldung_richtig');
  await confirmBtn(page).click();

  // Aufgabe 2: falsch → orange, falsch → Hilfe 1, falsch → Hilfe 2 (Lösung mit Weg)
  t = await task(page);
  const t2 = t;
  await wrongCard(page, t.solution).click();
  eq(await page.locator('.bubble-text').textContent(), 'Schau noch einmal genau hin.', '1. Fehler: Text');
  eq(await page.locator('.bubble').getAttribute('data-kind'), 'again', '1. Fehler: orange Sprechblase');
  ok(await page.locator('.entry .cmd.fb-again').count() === 1, '1. Fehler: Karte orange gestrichelt');
  eq(await page.evaluate(() => [getComputedStyle(document.querySelector('.cmd.fb-again')).borderTopColor, getComputedStyle(document.querySelector('.cmd.fb-again')).borderTopStyle]), ['rgb(217, 130, 43)', 'dashed'], '1. Fehler: Orange und gestrichelt, nicht Rot');
  eq(await page.locator('.mascot').getAttribute('data-state'), 'think', '1. Fehler: Maskottchen nachdenklich');
  ok(!(await page.locator('.stage.has-hint').count()), '1. Fehler: noch keine Hilfe');
  if (full) await shotAll(page, 'rueckmeldung_nochmal');
  await wrongCard(page, t.solution).click();
  ok(await page.locator('.stage.has-hint').count() === 1 && !(await page.locator('.stage.has-solution').count()), '2. Fehler: Hilfestufe 1');
  eq(await page.locator('.bubble').getAttribute('data-kind'), 'hint', '2. Fehler: Hilfe-Sprechblase');
  eq(await page.locator('.mascot').getAttribute('data-state'), 'point', '2. Fehler: Maskottchen zeigt');
  ok(await page.locator('.board-wrap.show-sides').count() === 1 && await page.locator('.board .help .cross').count() === 2, '2. Fehler: Richtungswörter und Kreuz durch Pixel');
  if (full) await shotAll(page, 'hilfe1');
  await wrongCard(page, t.solution).click();
  ok(await page.locator('.stage.has-solution').count() === 1, '3. Fehler: Hilfestufe 2 (Lösung mit Weg)');
  ok(await card(page, t.solution).evaluate(b => b.classList.contains('is-solution')), '3. Fehler: richtige Karte wird gezeigt');
  eq(await page.locator('.board .help .path').count(), t.level, '3. Fehler: Weg mit Pfeilen eingezeichnet');
  eq(await confirmBtn(page).textContent(), 'Verstanden', '3. Fehler: Kind bestätigt mit „Verstanden“');
  ok(await page.locator('.entry .cmd:not(:disabled)').count() === 0, 'Karten sind gesperrt, bis „Verstanden“ getippt ist');
  if (full) await shotAll(page, 'hilfe2_loesung');
  await confirmBtn(page).click();

  // Aufgabe 3: einmal falsch, dann richtig (ohne Hilfe) · Aufgabe 4: Hilfe-Knopf · Aufgabe 5: richtig
  t = await task(page);
  await wrongCard(page, t.solution).click();
  await card(page, t.solution).click();
  ok(await page.locator('.entry .cmd.fb-again').count() === 0 && await page.locator('.entry .cmd.fb-ok').count() === 1, 'nach dem zweiten Versuch nur noch die richtige Karte markiert');
  await confirmBtn(page).click();
  await page.locator('.top .help').click();
  ok(await page.locator('.stage.has-hint').count() === 1, 'Hilfe-Knopf zeigt Hilfestufe 1');
  await solve(page);
  await solve(page);
  // Wiederholungen: Aufgabe 2 und 4 (mit Hilfe) kommen in veränderter Form erneut
  t = await task(page);
  ok(t.rep && t.key !== t2.key, 'Aufgabe mit Hilfe kommt am Rundenende in veränderter Form erneut');
  eq(await page.locator('.progress .dot').count(), 7, 'Fortschritt zeigt 5 + 2 Wiederholungen');
  await solve(page); await solve(page);
  await page.waitForSelector('.result');
  eq(await page.locator('.star.is-on').count(), 1, 'Sterne: 3 von 5 ohne Hilfe → 1 Stern');
  eq(await page.locator('.result-count').textContent(), '3 von 5 Aufgaben ohne Hilfe richtig.', 'Ergebniszeile');
  eq(await page.locator('.result-actions .btn').allTextContents(), ['Noch eine Runde', 'Andere Übung'], 'Knöpfe am Rundenende');
  if (full) await shotAll(page, 'ergebnis_F');

  section('Speichern und Wiederherstellen nach Neuladen (Präfix ggs-coding)');
  const miaId = await page.evaluate(() => LA.shell.session.profile.id);
  let pd = await stored(page, miaId);
  eq([pd.v, pd.log.length, pd.rounds, pd.stars, pd.cur.befehl], [1, 7, 1, 1, 1], 'Arbeitsstand gespeichert (Version, 7 Protokollsätze, Runde, Stern, Stufe)');
  ok(await page.evaluate(() => Object.keys(localStorage).every(k => k.startsWith('ggs-coding:'))), 'alle Schlüssel mit dem Präfix ggs-coding:');
  const e2 = pd.log[1];
  eq([e2.app, e2.mode, e2.level, e2.ok, e2.tries, e2.hint, e2.err.length, e2.c, typeof e2.ms, typeof e2.t], ['k0', 'befehl', 1, false, 3, 2, 3, 'befehl', 'number', 'number'], 'Protokollsatz');
  eq([pd.log[2].ok, pd.log[2].tries, pd.log[2].hint], [true, 2, 0], 'einmal „nochmal schauen“ zählt als ohne Hilfe richtig');
  eq([pd.log[3].hint, pd.log[5].rep, pd.log[6].rep], [1, 1, 1], 'Hilfe-Knopf und Wiederholungen protokolliert');
  await page.reload();
  eq(await page.locator('.profile-tile span').allTextContents(), ['Mia', 'Ben', 'Lina', 'Gast'], 'Profile nach Neuladen vorhanden');
  ok(await page.locator('.profile-tile.is-last', { hasText: 'Mia' }).count() === 1, 'zuletzt genutztes Profil ist markiert');
  await page.locator('.profile-tile', { hasText: 'Mia' }).click();
  ok((await page.locator('.chip').textContent()).includes('1'), 'Sterne nach Neuladen sichtbar');

  section('Standard-Profil: 8 Aufgaben, Stufenaufstieg nach 8 von 10');
  await page.locator('.top-btn[aria-label="Zurück"]').click();
  await page.locator('.profile-tile', { hasText: 'Lina' }).click();
  eq(await page.evaluate(() => getComputedStyle(document.querySelector('.top')).backgroundColor), 'rgb(93, 97, 101)', 'Kopfzeile grau');
  await page.locator('.btn-go').click();
  ok(!(await page.locator('.stage.is-example').count()), 'Standard-Profil: kein gelöstes Beispiel');
  eq(await page.locator('.progress .dot').count(), 8, 'Standard-Runde hat 8 Aufgaben');
  eq(await page.locator('.entry .cmd').count(), 4, 'Standard, Stufe 1: vier Befehlskarten');
  await playRound(page);
  eq(await page.locator('.star.is-on').count(), 3, 'alles richtig → 3 Sterne');
  ok(!(await page.locator('.advice').count()), 'nach 8 Aufgaben noch kein Aufstiegsvorschlag (erst ab 10)');
  await page.locator('.result-actions .btn', { hasText: 'Noch eine Runde' }).click();
  // Tastatur: Karte mit dem Fokus, Enter wählt, Enter auf „Weiter“
  t = await task(page);
  await card(page, t.solution).focus(); await page.keyboard.press('Enter');
  ok(await page.locator('.entry .cmd.fb-ok').count() === 1, 'Tastatur: Enter auf der Karte wählt sie');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.matches('.confirm-box .btn')), 'Tastatur: Fokus springt auf „Weiter“');
  await page.keyboard.press('Enter');
  ok((await task(page)).key !== t.key, 'Tastatur: Enter = Weiter');
  await playRound(page);
  ok((await page.locator('.advice p').textContent()).includes('Stufe 2'), 'Aufstiegsvorschlag (kein Zwang) nach ≥ 8 von 10');
  if (full) await shotAll(page, 'ergebnis_aufstieg');
  await page.locator('.advice .btn').click();
  eq(await page.evaluate(() => LA.shell.round.level), 2, 'Runde auf Stufe 2 gestartet');
  eq(await page.locator('.entry .cmd').count(), 3, 'Standard, Stufe 2: drei Programme zur Wahl');
  ok(await page.locator('.entry .cmd-word').count() === 0 && await page.locator('.entry .cmd').first().locator('.cmd-card').count() >= 1, 'ab Stufe 2: Programme aus Pfeilkarten');
  if (full) await shotAll(page, 'aufgabe_stufe2');

  section('Stufenabstieg: 3 Fehler in Folge, unter 50 %');
  await failTask(page); await failTask(page); await failTask(page);
  ok((await page.locator('.bubble-text').textContent()).includes('leichter'), 'nach 3 Fehlern in Folge wird freundlich eine leichtere Stufe angeboten');
  eq(await page.locator('.bubble-actions .btn').count(), 2, 'zwei Antworten: Ja, leichter / Nein, weiter');
  if (full) await shotAll(page, 'angebot_leichter');
  await page.locator('.bubble-actions .btn', { hasText: 'Nein' }).click();
  await playRound(page, i => (i < 2 ? 'fail' : 'ok'));          // 3 von 8 ohne Hilfe → unter 50 %
  ok((await page.locator('.advice p').textContent()).includes('leichter'), 'unter 50 %: vorherige Stufe wird angeboten');
  await page.locator('.advice .btn').click();
  eq(await page.evaluate(() => LA.shell.round.level), 1, 'Runde auf Stufe 1 gestartet');
  await page.locator('.top-btn[aria-label="Zurück"]').click();
  eq(await page.locator('.level-btn.is-sel b').textContent(), '1', 'Startbildschirm merkt sich die Stufe');

  section('Fuchs-Profil: 6 Aufgaben, vier Karten');
  await page.locator('.top-btn[aria-label="Zurück"]').click();
  await page.locator('.profile-tile', { hasText: 'Ben' }).click();
  eq(await page.evaluate(() => getComputedStyle(document.querySelector('.top')).backgroundColor), 'rgb(232, 113, 26)', 'Kopfzeile orange');
  await page.locator('.level-btn', { hasText: 'Drei Befehle' }).click();
  if (full) await shotAll(page, 'start_Fuchs');
  await page.locator('.btn-go').click();
  eq(await page.locator('.progress .dot').count(), 6, 'Fuchs-Runde hat 6 Aufgaben');
  eq([await page.locator('.entry .cmd').count(), await page.locator('.entry .cmd').first().locator('.cmd-card').count() >= 2], [4, true], 'Forscher, Stufe 3: vier Programme zur Wahl');
  for (let i = 0; i < 6; i++) {
    if (i === 1) { const s = (await task(page)).solution; await wrongCard(page, s).click(); await wrongCard(page, s).click(); if (full) await shotAll(page, 'hilfe1_Fuchs'); await wrongCard(page, s).click(); if (full) await shotAll(page, 'hilfe2_Fuchs'); await confirmBtn(page).click(); }
    else await solve(page);
  }
  await playRound(page);

  section('Lehrkraftbereich: Auswertung, Klasse, Einstellungen, Export, Import');
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  await page.locator('.t-body select').first().selectOption({ label: 'Mia' });
  ok((await page.locator('.t-comp').first().textContent()).includes('noch zu wenig Daten'), 'Mia: 7 Aufgaben → noch zu wenig Daten');
  ok(await page.locator('.t-table tbody tr').count() >= 1, 'Fehlertypen werden aufgelistet');
  ok(/→ (oben|unten|links|rechts)/.test(await page.locator('.t-table tbody').textContent()), 'Fehlertypen mit Beispiel (Aufgabe → Antwort)');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await page.locator('.t-body select').first().selectOption({ label: 'Lina' });
  ok(/sicher|Förderbedarf/.test(await page.locator('.t-comp .amp-label').first().textContent()), 'Lina: Einstufung vorhanden (≥ 10 Aufgaben)');
  await tab(page, 'Klasse');
  eq(await page.locator('.t-class tbody tr').count(), 4, 'Klassenübersicht: 3 Kinder + Gast');
  eq(await page.locator('.t-class .amp').count(), 4, 'Klassenübersicht: Symbol je Kind und Kompetenz');
  if (full) await shotAll(page, 'lehrkraft_klasse');
  await tab(page, 'Einstellungen');
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await page.locator('.t-check', { hasText: 'Richtungswörter' }).locator('input').check();
  await page.locator('.t-num input').nth(1).fill('4'); await page.locator('.t-num input').nth(1).dispatchEvent('change');
  await tab(page, 'Daten');
  ok((await page.locator('.t-privacy').textContent()).startsWith('Alle Daten bleiben auf diesem Gerät.'), 'Datenschutzhinweis');
  ok(!(await page.locator('.t-warn').count()), 'kein Speicher-Warnhinweis, wenn Speichern funktioniert');
  let csv = '', jsonPath = path.join(TMP, 'sicherung.json');
  if (name !== 'WebKit') {
    let dl = await Promise.all([page.waitForEvent('download'), page.locator('.t-body .btn', { hasText: 'CSV' }).click()]);
    csv = fs.readFileSync(await dl[0].path(), 'utf8');
    ok(dl[0].suggestedFilename().endsWith('.csv'), 'CSV-Dateiname');
    dl = await Promise.all([page.waitForEvent('download'), page.locator('.t-body .btn', { hasText: 'Alles sichern' }).click()]);
    await dl[0].saveAs(jsonPath);
  } else {                                        // WebKit (Linux) meldet Blob-Downloads nicht zuverlässig: Inhalt direkt prüfen
    await page.locator('.t-body .btn', { hasText: 'CSV' }).click(); csv = await page.evaluate(() => LA.storage.lastDownload.text);
    await page.locator('.t-body .btn', { hasText: 'Alles sichern' }).click(); fs.writeFileSync(jsonPath, await page.evaluate(() => LA.storage.lastDownload.text));
  }
  const rows = csv.replace(/^﻿/, '').trim().split('\r\n').map(l => l.split(';'));
  eq(rows[0].slice(0, 3), ['Kind', 'Lernprofil', 'Kompetenz'], 'CSV-Kopfzeile');
  eq(rows.length, 1 + 4, 'CSV: je Kind und Kompetenz eine Zeile');
  ok(rows.some(r => r[0] === 'Lina' && r[7] !== 'noch zu wenig Daten'), 'CSV enthält Einstufung');
  const backup = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  eq([backup.type, backup.v, backup.app, backup.profiles.length, Object.keys(backup.data).length], ['ggs-coding-export', 1, 'k0', 3, 3], 'JSON-Sicherung im eigenen Format');
  ok(!JSON.stringify(backup).match(/nachname|geburt/i), 'Sicherung enthält nur Vornamen, Tiersymbol und Arbeitsergebnisse');
  // eine Sicherung der Mathe-Apps wird nicht übernommen
  const mathe = path.join(TMP, 'mathe.json');
  fs.writeFileSync(mathe, JSON.stringify(Object.assign({}, backup, { type: 'ggs-lernapps-export' })));
  await page.locator('.t-body input[type=file]').setInputFiles(mathe);
  await page.waitForTimeout(400);
  ok(!/Kinder neu angelegt/.test(await page.locator('.t-body [role=status]').textContent()), 'Sicherung im Format der Mathe-Apps wird abgelehnt');
  // alles löschen, dann Sicherung einspielen
  await page.locator('.t-body .btn', { hasText: 'Alles löschen' }).click();
  await page.locator('.dialog .btn-primary').click();
  await tab(page, 'Kinder');
  eq(await page.locator('.t-table tbody tr:not(.t-guest)').count(), 0, 'nach „Alles löschen“ sind keine Kinder mehr da');
  ok(await page.evaluate(id => localStorage.getItem('ggs-coding:v1:k0:' + id) === null, miaId), 'Arbeitsstände gelöscht');
  await tab(page, 'Daten');
  await page.locator('.t-body input[type=file]').setInputFiles(jsonPath);
  await page.waitForFunction(() => /Kinder neu angelegt/.test(document.querySelector('.t-body [role=status]').textContent));
  ok((await page.locator('.t-body [role=status]').textContent()).includes('3 Kinder neu angelegt, 3 Arbeitsstände'), 'Import meldet Ergebnis');
  await closeTeacher(page);
  await page.locator('.top-btn[aria-label="Zurück"]').click();
  eq(await page.locator('.profile-tile span').allTextContents(), ['Mia', 'Ben', 'Lina', 'Gast'], 'Profile nach Import wieder da');
  pd = await stored(page, miaId);
  eq([pd.log.length, pd.stars], [7, 1], 'Arbeitsstand nach Import wiederhergestellt');
  await page.locator('.profile-tile', { hasText: 'Lina' }).click();
  await page.locator('.btn-go').click();
  ok(await page.locator('.board-wrap.show-sides').count() === 1, 'Einstellung aus der Sicherung: Richtungswörter am Spielfeld');
  eq(await page.locator('.progress .dot').count(), 4, 'Rundenlänge aus den Einstellungen (4)');
  if (full) await shotAll(page, 'aufgabe_richtungen');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();
  if (!full) { await browser.close(); return; }

  section('Stufen sperren, F-Aufstieg nur mit Freigabe');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0 + '?seed=7');
  await openTeacher(page);
  await addChild(page, 'Ali', 'F');
  await page.locator('.t-levels input').nth(2).uncheck();
  await tab(page, 'Einstellungen');
  await page.locator('.t-check', { hasText: 'nur nach Freigabe' }).locator('input').check();
  await closeTeacher(page);
  await page.locator('.profile-tile', { hasText: 'Ali' }).click();
  eq(await page.locator('.level-btn').count(), 2, 'gesperrte Stufen werden dem Kind nicht angezeigt');
  await page.locator('.btn-go').click(); await page.locator('.bubble-actions .btn').click();
  await playRound(page); await page.locator('.result-actions .btn').first().click(); await playRound(page);
  ok(!(await page.locator('.advice').count()), 'F-Profil mit Freigabe: kein Aufstiegsvorschlag für das Kind');
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Kinder');
  ok(await page.locator('.t-ready').count() === 1, 'Lehrkraft sieht: bereit für die nächste Stufe');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Einstellungen mit deutscher Stimme (wie auf Schulgeräten)');
  ctx = await newContext(browser); page = await newPage(ctx);
  await ctx.addInitScript(() => {
    if (!window.speechSynthesis) return;
    const v = { lang: 'de-DE', name: 'Deutsch', localService: true, default: true, voiceURI: 'de-DE' };
    speechSynthesis.getVoices = () => [v];
    speechSynthesis.speak = () => {};
  });
  await page.goto(URL0);
  await openTeacher(page);
  await tab(page, 'Einstellungen');
  const leer = await page.evaluate(() => {
    const w = document.createTreeWalker(document.querySelector('.t-panel'), NodeFilter.SHOW_TEXT);
    const f = []; for (let n; (n = w.nextNode());) if (/^\s*(null|undefined)\s*$/.test(n.data)) f.push(n.parentElement.className || n.parentElement.tagName);
    return f;
  });
  eq(leer, [], 'Einstellungen zeigen kein „null“ oder „undefined“');
  ok(!(await page.locator('.t-voice').count()), 'mit deutscher Stimme kein Stimmen-Hinweis');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('URL-Parameter: profil, modus, stufe, runde, embed, lock, seed');
  ctx = await newContext(browser); page = await newPage(ctx);
  const q = '?profil=F&modus=befehl&stufe=3&runde=3&embed=1&lock=1&seed=klasse2a';
  await page.goto(URL0 + q);
  ok(await page.locator('.round').count() === 1 && !(await page.locator('.profiles').count()), 'startet ohne Profilwahl direkt im Modus');
  ok(!(await page.locator('.gear').count()) && !(await page.locator('.chip').count()), 'Einbettung: kein Lehrkraftbereich, keine Profilanzeige');
  eq(await page.evaluate(() => [document.body.dataset.lp, LA.shell.round.level, LA.shell.round.size]), ['F', 3, 3], 'Profil F, Stufe 3, 3 Aufgaben');
  ok(!(await page.locator('.top-btn[aria-label="Zurück"]').count()), 'lock=1: Modus und Stufe nicht änderbar');
  if (full) await shotAll(page, 'einbettung');
  await page.locator('.bubble-actions .btn').click();
  const seqA = []; while (await page.locator('.round').count()) seqA.push((await solve(page)).key);
  eq(await page.locator('.result-actions .btn').allTextContents(), ['Noch eine Runde'], 'lock=1: keine „Andere Übung“');
  await page.goto(URL0 + q);
  await page.locator('.bubble-actions .btn').click();
  const seqB = []; while (await page.locator('.round').count()) seqB.push((await solve(page)).key);
  eq(seqA.slice(0, 3), seqB.slice(0, 3), 'seed: gleiche Aufgabenfolge');
  await page.goto(URL0 + '?modus=befehl&stufe=2&profil=Fuchs');
  ok(await page.locator('.profiles').count() === 1, 'ohne embed: erst Profilwahl');
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  eq(await page.evaluate(() => [document.body.dataset.lp, LA.shell.round.level, LA.shell.round.size]), ['Fuchs', 2, 6], 'modus/stufe/profil ohne embed');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Gast wählt die Stufe');
  { const gctx = await newContext(browser), page = await newPage(gctx);     // eigenes Fenster: die Abschnitte danach nutzen das bisherige weiter
  const lpNow = () => page.evaluate(() => [LA.shell.lp, document.body.dataset.lp]);
  await page.goto(URL0);
  await page.locator('.profile-tile').click();
  eq(await page.locator('.lp-tile span').allTextContents(), ['Kleine Schritte', 'Standard', 'Forscher'], 'Gast: drei Stufen zur Wahl');
  eq(await page.locator('.big-q').textContent(), 'Wie möchtest du üben?', 'Gast: Frage zur Stufe');
  eq(await page.locator('.lp-tile.is-last').getAttribute('data-lp'), 'S', 'Gast: Standard ist vorgemerkt');
  eq(await page.locator('.lp-tile .mascot svg').count(), 3, 'Gast: jede Stufe zeigt ihre Figur');
  await shotAll(page, 'gast_stufe');
  await page.locator('.top-btn[aria-label="Zurück"]').click();
  ok(await page.locator('.profile-tile').count() === 1, 'Gast: Zurück führt zur Profilwahl');
  await page.locator('.profile-tile').click();
  await page.locator('.lp-tile[data-lp="Fuchs"]').click();
  await page.locator('.home').waitFor();
  eq(await lpNow(), ['Fuchs', 'Fuchs'], 'Gast: Forscher gewählt');
  await openTeacher(page); await closeTeacher(page);
  eq(await lpNow(), ['Fuchs', 'Fuchs'], 'Gast: Stufe bleibt nach dem Bereich für Lehrkräfte');
  await page.locator('.chip').click();
  await page.locator('.profile-tile').click();
  await page.locator('.lp-tile[data-lp="F"]').click();
  eq(await lpNow(), ['F', 'F'], 'Gast: kleine Schritte gewählt');
  ok(await page.evaluate(() => LA.profiles.root.guestLp) === 'S', 'Gast: Voreinstellung der Lehrkraft bleibt unverändert');
  await page.goto(URL0 + '?profil=Fuchs');
  await page.locator('.profile-tile').click();
  await page.locator('.home').waitFor();
  eq(await lpNow(), ['Fuchs', 'Fuchs'], 'Gast: mit profil= in der Adresse entfällt die Wahl');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await gctx.close(); }

  section('Einbettung im iframe: postMessage am Rundenende');
  const host = path.join(TMP, 'heft.html');
  fs.writeFileSync(host, '<!doctype html><meta charset="utf-8"><title>Heft</title><script>window.msgs=[];addEventListener("message",e=>msgs.push(e.data));<\/script><iframe id="f" style="width:1000px;height:740px;border:0" src="file://' + FILE + '?embed=1&modus=befehl&stufe=2&runde=3&profil=S&lock=1"></iframe>');
  await page.goto('file://' + host);
  const frame = page.frameLocator('#f');
  const fr = page.frames().find(f => f.url().includes('k0_demo.html'));
  await frame.locator('.entry .cmd').first().waitFor();
  const expect = {};
  const fclick = async v => { const code = await fr.evaluate(v => { const r = LA.app.modes.befehl.check(LA.shell.task, v); return r.ok ? null : (r.errorCode || 'SONST'); }, v); if (code) expect[code] = (expect[code] || 0) + 1; await frame.locator('.entry .cmd[data-value="' + v + '"]').click(); };
  const fwrong = () => fr.evaluate(() => LA.shell.task.choices.find(c => c.value !== LA.shell.task.solution).value);
  const fsol = () => fr.evaluate(() => LA.shell.task.solution);
  const fnext = () => frame.locator('.confirm-box .btn').click();
  await fclick(await fsol()); await fnext();                                                    // richtig
  await fclick(await fwrong()); await fclick(await fsol()); await fnext();                      // einmal falsch, dann richtig
  for (let i = 0; i < 3; i++) await fclick(await fwrong()); await fnext();                      // Lösung mit Weg
  await fclick(await fsol()); await fnext();                                                    // Wiederholung
  await frame.locator('.result').waitFor();
  await page.waitForFunction(() => window.msgs.length > 0, null, { timeout: 3000 }).catch(() => {});     // postMessage kommt asynchron an
  await page.waitForTimeout(200);
  const msgs = await page.evaluate(() => window.msgs);
  eq(msgs.length, 1, 'genau eine Nachricht am Rundenende');
  const m = msgs[0] || {};
  eq([m.type, m.version, m.app, m.mode, m.level, m.correct, m.total, m.withHelp], ['ggs-lernapp-result', 1, 'k0', 'befehl', 2, 2, 3, 1], 'Nachricht nach T11.2');
  eq([m.errors, typeof m.durationMs], [expect, 'number'], 'Nachricht: Fehlertypen und Dauer');
  eq(Object.keys(m).sort(), ['app', 'correct', 'durationMs', 'errors', 'level', 'mode', 'total', 'type', 'version', 'withHelp'], 'Nachricht: Felder');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Freier Modus „Mein Weg“: Projektspeicher (K1), Fertig-Meldung (K2), Ansehen-Modus (K3)');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0 + '?profil=S&modus=weg');
  await page.locator('.profile-tile', { hasText: 'Gast' }).click();
  await page.locator('.weg-stage').waitFor();
  const pfeil = d => page.locator('.weg-pfeil[data-dir="' + d + '"]');
  eq([await pfeil('l').isDisabled(), await pfeil('u').isDisabled(), await pfeil('o').isDisabled(), await page.locator('.weg-fertig').isDisabled()], [true, true, false, true], 'Start unten links: links und unten gesperrt, „Ich bin fertig“ erst mit einem Befehl');
  for (const d of ['o', 'o', 'r', 'r', 'r']) await pfeil(d).click();
  eq(await page.locator('.weg-stage .path').count(), 5, 'Weg mit 5 Pfeilen gezeichnet');
  eq((await stored(page, 'gast')).app, { weg: { prog: ['o', 'o', 'r', 'r', 'r'] } }, 'K1: Weg liegt im Projektspeicher (pdata.app) des Profils');
  await page.locator('.weg-zurueck').click();
  await page.reload();
  await page.locator('.profile-tile', { hasText: 'Gast' }).click();
  await page.locator('.weg-stage').waitFor();
  eq(await page.locator('.weg-stage .path').count(), 4, 'K1: nach Neuladen ist der Weg wieder da (ohne den gelöschten Befehl)');
  ok((await page.locator('.weg-info').textContent()).includes('4 Befehle'), 'Hinweis nennt die Zahl der Befehle');
  await page.locator('.weg-fertig').click();
  ok((await page.locator('.weg-info').textContent()).includes('fertig gemeldet'), 'K2: „Ich bin fertig“ bestätigt');
  eq(await page.evaluate(() => LA.embed.lastMessage), { type: 'ggs-lernapp-done', version: 1, app: 'k0', mode: 'weg', anteil: 1 }, 'K2: Nachricht ggs-lernapp-done');
  eq((await stored(page, 'gast')).fertig.weg.anteil, 1, 'K2: Fertig-Meldung im Arbeitsstand');
  if (full) await shotAll(page, 'mein_weg');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  await page.locator('.t-body select').first().selectOption({ label: 'Gast' });
  const rv = page.locator('.t-review[data-mode="weg"]');
  eq(await rv.locator('.path').count(), 4, 'K3: Ansehen-Modus zeigt den Weg des Kindes');
  ok((await rv.textContent()).includes('Weg mit 4 Befehlen: nach oben, nach oben, nach rechts, nach rechts'), 'K3: Weg in Worten');
  eq(await rv.locator('button').count(), 0, 'K3: nichts zum Ändern');
  ok((await page.locator('.t-body').textContent()).includes('fertig gemeldet: Mein Weg (100 %)'), 'Auswertung nennt die Fertig-Meldung');
  if (full) await shotAll(page, 'lehrkraft_ansehen');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Fallback ohne Speicher (localStorage gesperrt)');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.addInitScript(() => { const fail = () => { throw new DOMException('gesperrt', 'SecurityError'); }; Storage.prototype.setItem = fail; Storage.prototype.getItem = fail; });
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click(); await page.locator('.btn-go').click();
  await playRound(page);
  ok(await page.locator('.result').count() === 1, 'App läuft ohne Speicher im Arbeitsspeicher weiter');
  ok(!(await page.locator('.t-warn').count()) && !/speicher/i.test(await page.locator('#app').textContent()), 'das Kind sieht keinen Speicher-Hinweis');
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  ok((await page.locator('.chip').textContent()).includes('3'), 'Sterne bleiben in der Sitzung erhalten');
  await openTeacher(page);
  ok(await page.locator('.t-warn').count() === 1, 'die Lehrkraft sieht den Speicher-Hinweis');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Vorlesen (Sprachausgabe nachgebildet), Ton, reduzierte Bewegung');
  ctx = await newContext(browser, { reducedMotion: 'reduce' }); page = await newPage(ctx);
  await page.addInitScript(() => {
    window.spoken = [];
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'en-US', localService: true }, { lang: 'de-DE', localService: true, name: 'Deutsch' }], speak: u => window.spoken.push(u.lang + ': ' + u.text), cancel() {}, addEventListener() {} } });
  });
  await page.goto(URL0 + '?profil=F&seed=3');
  ok(await page.evaluate(() => !document.body.classList.contains('no-speech')), 'mit deutscher Stimme sind die Vorlese-Knöpfe sichtbar');
  await page.locator('.top .speak').click();
  eq(await page.evaluate(() => window.spoken.pop()), 'de-DE: Wer bist du?', 'Vorlesen in der Kopfzeile (de-DE)');
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click(); await page.locator('.btn-go').click(); await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  eq(await page.evaluate(() => window.spoken.pop()), 'de-DE: ' + t.prompt, 'F-Profil: Aufgabe wird automatisch vorgelesen');
  ok(await page.locator('.prompt-row .speak:visible').count() === 1, 'Vorlese-Knopf an der Aufgabe');
  await wrongCard(page, t.solution).click(); await wrongCard(page, t.solution).click(); await wrongCard(page, t.solution).click();
  ok(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.board .fig')).transitionDuration) < 0.01), 'reduzierte Bewegung: Pixel springt ohne Animation');
  eq(await page.locator('.top .sound').getAttribute('aria-pressed'), 'false', 'Ton ist standardmäßig aus (Klassenraum)');
  await page.locator('.top .sound').click();
  eq(await page.locator('.top .sound').getAttribute('aria-pressed'), 'true', 'Ton lässt sich in der Kopfzeile einschalten');
  ok(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.bubble')).animationDuration) < 0.01), 'prefers-reduced-motion wird berücksichtigt');
  await ctx.close();
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  ok(await page.evaluate(() => document.body.classList.contains('no-speech')) && await page.locator('.speak:visible').count() === 0, 'ohne deutsche Stimme sind die Vorlese-Knöpfe ausgeblendet');
  await ctx.close();

  section('SCORM-Paket');
  const zip = path.join(ROOT, 'dist', 'scorm', 'k0_demo_scorm.zip');
  const sdir = path.join(TMP, 'scorm');
  fs.rmSync(sdir, { recursive: true, force: true });
  fs.mkdirSync(sdir);
  execFileSync('unzip', ['-q', zip, '-d', sdir]);
  eq(fs.readdirSync(sdir).sort(), ['imsmanifest.xml', 'index.html'], 'Paket enthält imsmanifest.xml und index.html');
  const ims = fs.readFileSync(path.join(sdir, 'imsmanifest.xml'), 'utf8');
  ok(/<schemaversion>1\.2<\/schemaversion>/.test(ims) && /adlcp:scormtype="sco" href="index\.html"/.test(ims) && (ims.match(/<resource /g) || []).length === 1, 'imsmanifest: SCORM 1.2, eine SCO');
  ok(/identifier="GGS-PIXEL-K0"/.test(ims), 'imsmanifest: eigene Kennung GGS-PIXEL-… (keine Verwechslung mit den Mathe-Paketen)');
  /* Lernplattform nachbilden: window.API im Fenster der App (bei file:// darf ein iframe nicht auf das Elternfenster zugreifen).
     Die Werte liegen in localStorage („__lms“), damit ein Neuladen wie ein neuer Start aus Moodle wirkt. */
  const lmsMock = () => {
    const K = '__lms', d = JSON.parse(localStorage.getItem(K) || '{}');
    const data = Object.assign({ 'cmi.core.student_name': 'Muster, Mia', 'cmi.core.student_id': '42', 'cmi.core.lesson_status': 'not attempted', 'cmi.interactions._count': '0' }, d);
    const persist = () => localStorage.setItem(K, JSON.stringify(data));
    window.lmsLog = []; window.lmsData = data;
    window.API = { LMSInitialize: () => 'true', LMSFinish: () => { persist(); return 'true'; }, LMSCommit: () => { persist(); return 'true'; },
      LMSGetValue: k => data[k] ?? '', LMSGetLastError: () => '0', LMSGetErrorString: () => '', LMSGetDiagnostic: () => '',
      LMSSetValue: (k, v) => {
        if (k === 'cmi.suspend_data' && v.length > 4000) { window.lmsLog.push('ZU LANG ' + v.length); return 'false'; }
        if (k.endsWith('.id') && !/^[A-Za-z0-9_-]{1,255}$/.test(v)) window.lmsLog.push('ID UNGUELTIG ' + v);
        const m = k.match(/^cmi\.interactions\.(\d+)\./); if (m) data['cmi.interactions._count'] = String(Math.max(+data['cmi.interactions._count'], +m[1] + 1));
        data[k] = String(v); return 'true';
      } };
  };
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.addInitScript(lmsMock);
  await page.goto('file://' + path.join(sdir, 'index.html') + '?runde=3');
  await page.locator('.home').waitFor();
  ok(!(await page.locator('.profiles').count()), 'SCORM: keine Profilwahl');
  ok((await page.locator('.chip').textContent()).includes('Mia'), 'SCORM: Name aus cmi.core.student_name („Muster, Mia“ → Mia)');
  ok(await page.locator('.chip').isDisabled(), 'SCORM: Profil ist fest');
  eq(await page.evaluate(() => lmsData['cmi.core.lesson_status']), 'incomplete', 'SCORM: lesson_status incomplete beim Start');
  await page.locator('.level-btn').nth(2).click();
  await page.locator('.btn-go').click();
  for (let i = 0; i < 3; i++) { const sol = (await task(page)).solution; if (i === 1) await wrongCard(page, sol).click(); await card(page, sol).click(); await confirmBtn(page).click(); }
  await page.locator('.result').waitFor();
  const lms = await page.evaluate(() => lmsData);
  eq([lms['cmi.core.score.raw'], lms['cmi.core.score.min'], lms['cmi.core.score.max'], lms['cmi.core.lesson_status']], ['100', '0', '100', 'completed'], 'SCORM: Punktzahl und Status');
  eq(lms['cmi.interactions._count'], '3', 'SCORM: je Aufgabe eine Interaktion');
  ok(/^K0_befehl_S3_[A-Za-z0-9_-]+$/.test(lms['cmi.interactions.0.id']), 'SCORM: Interaktions-ID im Muster K0_befehl_S3_… (' + lms['cmi.interactions.0.id'] + ')');
  eq([lms['cmi.interactions.0.result'], lms['cmi.interactions.1.result']], ['correct', 'correct'], 'SCORM: result');
  ok(/^(oben|unten|links|rechts)( (oben|unten|links|rechts))*\|(oben|unten|links|rechts)( (oben|unten|links|rechts))*$/.test(lms['cmi.interactions.1.student_response']), 'SCORM: student_response enthält alle Antworten in Kurzform (' + lms['cmi.interactions.1.student_response'] + ')');
  const sus = JSON.parse(lms['cmi.suspend_data']);
  ok(lms['cmi.suspend_data'].length < 4000 && sus.cur.befehl === 3 && sus.r === 1 && !('log' in sus), 'SCORM: suspend_data kompakt (' + lms['cmi.suspend_data'].length + ' Zeichen), ohne Rohprotokoll');
  eq(await page.evaluate(() => lmsLog), [], 'SCORM: keine ungültigen Werte');
  // anderes Gerät: lokaler Speicher der App leer, Stand kommt aus dem LMS
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('ggs-coding')) localStorage.removeItem(k); });
  await page.reload();
  await page.locator('.home').waitFor();
  eq(await page.locator('.level-btn.is-sel b').textContent(), '3', 'SCORM: Stufe aus suspend_data wiederhergestellt');
  ok((await page.locator('.chip').textContent()).includes('3'), 'SCORM: Sterne aus suspend_data wiederhergestellt');
  eq(await page.evaluate(() => lmsData['cmi.interactions._count']), '3', 'SCORM: Interaktionen werden nach Neustart fortgezählt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  // K4: freier Modus im SCORM-Paket – Projekt im Gerätespeicher, Hinweis einmal, Fertig-Meldung schließt ab
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.addInitScript(lmsMock);
  await page.goto('file://' + path.join(sdir, 'index.html') + '?modus=weg');
  await page.locator('.weg-stage').waitFor();
  ok((await page.locator('.dialog').textContent()).includes('bleiben auf diesem Gerät'), 'K4: Hinweis „Projekte bleiben auf diesem Gerät“');
  await page.locator('.dialog .btn').click();
  for (const d of ['r', 'o']) await page.locator('.weg-pfeil[data-dir="' + d + '"]').click();
  await page.locator('.weg-fertig').click();
  const lk = await page.evaluate(() => lmsData);
  eq([lk['cmi.core.lesson_status'], lk['cmi.core.score.raw']], ['completed', '100'], 'K2/K4: SCORM completed mit 100 Punkten nach „Ich bin fertig“');
  ok(lk['cmi.suspend_data'].length < 4000 && !lk['cmi.suspend_data'].includes('prog'), 'K4: suspend_data ohne Projekt');
  ok(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('ggs-coding') && (localStorage.getItem(k) || '').includes('"prog":["r","o"]'))), 'K4: Projekt im Gerätespeicher');
  await page.reload();
  await page.locator('.weg-stage').waitFor();
  eq(await page.locator('.dialog').count(), 0, 'K4: Hinweis nur einmal');
  eq(await page.locator('.weg-stage .path').count(), 2, 'K4: Projekt nach Neustart wieder da');
  await openTeacher(page);
  await tab(page, 'Daten');
  await page.locator('.t-body .btn', { hasText: '3 000 Zeichen schreiben' }).click();
  ok((await page.locator('.t-body [role=status]').last().textContent()).includes('Zurückgelesen: 3000 Zeichen'), 'Speichertest: 3 000 Zeichen geschrieben und zurückgelesen');
  await page.locator('.t-body .btn', { hasText: '20 000 Zeichen schreiben' }).click();
  ok((await page.locator('.t-body [role=status]').last().textContent()).includes('abgelehnt'), 'Speichertest: Ablehnung der Lernplattform wird gemeldet (Attrappe nimmt höchstens 4000)');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();
  // SCORM-Datei ohne Lernplattform: arbeitet normal mit localStorage
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto('file://' + path.join(sdir, 'index.html'));
  ok(await page.locator('.profiles').count() === 1, 'SCORM-Datei ohne API: normale Profilwahl');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();
  await browser.close();
}

main('k0_demo', run).catch(e => { console.error(e); process.exit(1); });
