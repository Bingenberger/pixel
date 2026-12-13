/* E2E-Test der gebauten App s1_studio (Auftrag 11): node tests/e2e_s1_studio.js [--shots] [--webkit]
   Abnahme: Ein Kind baut mit zwei Figuren eine kleine Geschichte (nur durch Antippen), das Projekt übersteht Neuladen
   (Einzeldatei hier, SCORM nach K4 hier, LearningView in tests/e2e_learningview.js); Export als .codingprojekt und Import;
   kaputte und zu große Dateien werden freundlich abgewiesen; Auftragskarten (Vorhersage, automatische Haken, Freischaltung
   der Stufe 2); „gehe zu“ durch Antippen der Bühne; Ansehen-Modus im Lehrkraftbereich; Layout; kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, tab, shotAll, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 's1_studio.html');
const URL0 = 'file://' + FILE + '?profil=S&modus=studio';
let TMP = '';

/* ---------- Helfer ---------- */
const KEY = 'ggs-coding:v1:s1:';
const stored = (page, s) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY + (s || 'gast'));
const gast = async page => { await page.locator('.profile-tile', { hasText: 'Gast' }).click(); await page.locator('.st').waitFor(); };
const figur = (page, name) => page.locator('.st-figuren .st-fig', { hasText: name });
/** Block aus der Palette antippen, dann die Einfügestelle (nur Antippen, D14). */
const KAT = { gehe: 'bewegung', gehenach: 'bewegung', drehe: 'bewegung', gehezu: 'bewegung', sage: 'aussehen', ton: 'aussehen', warte: 'aussehen', zeige: 'aussehen', verstecke: 'aussehen', wiederhole: 'wiederholung', immer: 'wiederholung',
  sende: 'ereignis', szene: 'buehne', falls: 'entscheidung', bis: 'entscheidung', setze: 'zaehler', aendere: 'zaehler', frage: 'app', setzetext: 'app' };
async function lege(page, b, stelle) {
  await page.locator(`.st-editor .bl-reiter-k[data-kat="${KAT[b]}"]`).click();
  await page.locator(`.st-editor .bl-palette .bl-vorlage[data-b="${b}"]`).click();
  await page.locator(`.st-editor .bl-stelle[data-stelle="${stelle}"]`).click();
}
async function text(page, pfad, wert) {
  await page.locator(`.st-editor [data-key="f:${pfad}:text"]`).click();
  await page.locator('.bl-overlay .bl-eingabe').fill(wert);
  await page.keyboard.press('Enter');
}
async function zahl(page, pfad, feld, n) {
  await page.locator(`.st-editor [data-key="f:${pfad}:${feld}"]`).click();
  for (const z of String(n)) await page.locator(`.bl-overlay .np-key >> text="${z}"`).click();
  await page.locator('.bl-overlay .np-key >> text="OK"').click();
}
/** Mitte eines Bühnenfelds (Spalte x, Reihe y ab 1 von links unten) antippen */
async function feld(page, x, y) {
  const b = await page.locator('.st-buehne-feld .bu').boundingBox();
  await page.mouse.click(b.x + (x - 0.5) * b.width / 16, b.y + (12 - y + 0.5) * b.height / 12);
}
const laufEnde = page => page.waitForFunction(() => { const s = document.querySelector('.st-stopp'); return s && s.disabled; }, null, { timeout: 30000 });
const blasen = page => page.$$eval('.bu-blase[visibility="visible"] text', l => l.map(x => x.textContent));
const datei = (name, inhalt) => { const f = path.join(TMP, name); fs.writeFileSync(f, inhalt); return f; };
async function importiere(page, f) {
  await page.locator('.st-datei').setInputFiles(f);
  await page.locator('.st-import-dlg').waitFor();
  const t = await page.locator('.st-import-dlg').textContent();
  await page.locator('.st-import-dlg .btn').click();
  return t;
}

async function run(browser, name, tmp) {
  TMP = tmp;
  const full = name === 'Chromium';
  let ctx = await newContext(browser, { reducedMotion: 'reduce' });
  let page = await newPage(ctx);

  section('Geschichte mit zwei Figuren, nur durch Antippen gebaut');
  await page.goto(URL0);
  await gast(page);
  ok((await page.locator('.st-liste').textContent()).includes('0 von 12 Projekten'), 'leere Projektliste');
  await page.locator('.st-neu').click();
  await page.locator('.st-werk').waitFor();
  eq(await page.locator('.st-figuren .st-fig').count(), 1, 'neues Projekt beginnt mit Pixel');
  eq(await page.$$eval('.st-werk h2, .st-werk h3', l => l.map(x => x.textContent.split(':')[0])).then(l => ['Programm', 'Ausgabe', 'Eingabe'].every(w => l.includes(w))), true, 'D13: Bereiche Programm, Ausgabe: Bühne, Eingabe');
  eq(await page.locator('.st-editor .bl-palette .bl-vorlage').count(), 9, 'Stufe 1: neun Blöcke in der Palette');
  eq(await page.locator('.st-editor .bl-reiter-k').count(), 2, 'Palette nach Kategorie: Bewegung, Aussehen und Klang');
  eq(await page.locator('.st-editor .bl-vorlage:visible').count(), 4, 'sichtbar sind nur die Blöcke einer Kategorie');
  eq(await page.locator('.st-editor .bl-vorlage[data-b="wiederhole"]').count(), 0, 'Stufe 1: keine Wiederholung');
  // Pixel: sage, gehe 3, sage
  await lege(page, 'sage', '0.tue.0');
  await text(page, '0.tue.0', 'Hallo, Katze!');
  await lege(page, 'gehe', '0.tue.1');
  await zahl(page, '0.tue.1', 'n', 3);
  await lege(page, 'sage', '0.tue.2');
  await text(page, '0.tue.2', 'Komm mit!');
  // zweite Figur: Katze
  await page.locator('.st-fig-neu').click();
  await page.locator('.st-bild[data-bild="katze"]').click();
  eq(await page.locator('.st-figuren .st-fig').count(), 2, 'zweite Figur auf der Bühne');
  eq(await figur(page, 'Katze').getAttribute('aria-pressed'), 'true', 'die neue Figur ist gewählt');
  await feld(page, 12, 6);
  ok((await page.locator('.st-info').textContent()).includes('Spalte 12, Reihe 6'), 'Startplatz durch Antippen der Bühne');
  await page.locator('.st-drehen').click(); await page.locator('.st-drehen').click();
  await lege(page, 'warte', '0.tue.0');
  await lege(page, 'sage', '0.tue.1');
  await text(page, '0.tue.1', 'Gern!');
  await lege(page, 'gehe', '0.tue.2');
  let st = await stored(page);
  const p1 = st.app['p:1'];
  eq([p1.figuren.length, p1.figuren[1].bild, p1.figuren[1].start], [2, 'katze', { x: 12, y: 6, r: 'links' }], 'Projekt gespeichert: Katze in Spalte 12, Reihe 6, Blick nach links');
  eq(p1.figuren[0].programm.skripte[0].tue.map(b => b.b + (b.text || b.n || '')), ['sageHallo, Katze!', 'gehe3', 'sageKomm mit!'], 'Programm von Pixel');
  // Lauf
  await page.locator('.st-start').click();
  await page.waitForFunction(() => document.querySelector('.st-editor .is-aktiv'), null, { timeout: 5000 });
  ok(true, 'D4: aktiver Block leuchtet beim Lauf');
  ok((await blasen(page)).includes('Hallo, Katze!'), 'Pixel spricht zuerst');
  await laufEnde(page);
  eq((await blasen(page)).sort(), ['Gern!', 'Komm mit!'], 'am Ende sprechen beide Figuren');
  const pos = await page.$$eval('.bu-figur', l => l.map(g => g.getAttribute('transform')));
  eq(pos, ['translate(450 650)', 'translate(1050 650)'], 'Pixel steht in Spalte 5, die Katze in Spalte 11 (beide liefen gleichzeitig)');
  await page.locator('.st-anfang').click();
  eq(await page.$$eval('.bu-figur', l => l.map(g => g.getAttribute('transform'))), ['translate(150 650)', 'translate(1150 650)'], 'Zurück auf Anfang');
  if (full) await shotAll(page, 'geschichte');

  section('„gehe zu“: Zielfeld auf der Bühne antippen');
  await figur(page, 'Pixel').click();
  await lege(page, 'gehezu', '0.tue.3');
  await page.locator('.st-editor [data-key="f:0.tue.3:x"]').click();
  ok(await page.locator('.bu-wrap.is-wahl').count() === 1 && (await page.locator('.st-info').textContent()).includes('Tippe auf das Feld'), 'Bühne wartet auf das Zielfeld');
  await feld(page, 15, 11);
  st = await stored(page);
  eq(st.app['p:1'].figuren[0].programm.skripte[0].tue[3], { b: 'gehezu', x: 15, y: 11 }, 'gehe zu Spalte 15, Reihe 11');
  eq(await page.locator('.bu-wrap.is-wahl').count(), 0, 'Auswahl beendet');

  section('Projekt übersteht Neuladen (Einzeldatei)');
  await page.locator('.st-titel-k').click();
  await page.locator('.st-titel-in').fill('Im Park');
  await page.keyboard.press('Enter');
  await page.reload();
  await gast(page);
  ok((await page.locator('.st-projekt').first().textContent()).includes('Im Park'), 'Projekt in der Liste, mit neuem Titel');
  eq(await page.locator('.st-projekt .st-vorschau svg').count(), 1, 'Vorschaubild aus dem Ausgangszustand');
  await page.locator('.st-oeffnen').first().click();
  eq(await page.locator('.st-figuren .st-fig').count(), 2, 'beide Figuren wieder da');
  eq(await page.locator('.st-editor .bl-programm .bl-block').count(), 4, 'Programm von Pixel wieder da');

  section('Export und Import');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.st-kopf .st-export').click()]);
  ok(['Im Park.codingprojekt', 'Im_Park.codingprojekt'].includes(dl.suggestedFilename()), 'Dateiname <Titel>.codingprojekt (WebKit schlägt Unterstriche statt Leerzeichen vor): ' + dl.suggestedFilename());
  const exp = path.join(TMP, 'export.codingprojekt');
  await dl.saveAs(exp);
  const ex = JSON.parse(fs.readFileSync(exp, 'utf8'));
  eq([ex.v, ex.titel, ex.figuren.length], [1, 'Im Park', 2], 'Export ist das Projekt im Format Version 1');
  await page.locator('.st-kopf .st-zurueck').click();
  ok((await importiere(page, exp)).includes('Im Park'), 'Import meldet das geladene Projekt');
  eq(await page.locator('.st-projekt').count(), 2, 'zweites Projekt in der Liste');
  ok((await importiere(page, datei('kaputt.codingprojekt', '{kaputt'))).includes('kann ich nicht öffnen'), 'kaputte Datei: freundlicher Hinweis');
  ok((await importiere(page, datei('fremd.json', JSON.stringify({ hallo: 1 })))).includes('kann ich nicht öffnen'), 'fremde JSON-Datei: freundlicher Hinweis');
  ok((await importiere(page, datei('gross.codingprojekt', JSON.stringify(Object.assign({}, ex, { titel: 'x'.repeat(220 * 1024) }))))).includes('zu groß'), 'zu große Datei: freundlicher Hinweis');
  const viele = Object.assign({}, ex, { figuren: [Object.assign({}, ex.figuren[0], { programm: { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: Array.from({ length: 201 }, () => ({ b: 'gehe', n: 1 })) }] } })] });
  ok((await importiere(page, datei('viele.codingprojekt', JSON.stringify(viele)))).includes('zu viele Blöcke'), 'mehr als 200 Blöcke: freundlicher Hinweis');
  const fremd = Object.assign({}, ex, { titel: 'Fremd', geheim: '<img src=x onerror=alert(1)>', figuren: ex.figuren.concat([{ id: 'f9', bild: 'drache' }]) });
  ok((await importiere(page, datei('fremd.codingprojekt', JSON.stringify(fremd)))).includes('Fremd'), 'Datei mit Unbekanntem wird geladen');
  st = await stored(page);
  const imp = st.app['p:' + st.app.studio.liste[0]];
  eq([imp.titel, imp.figuren.length, imp.geheim], ['Fremd', 2, undefined], 'Unbekanntes verworfen (Feld und Figur mit unbekanntem Bild)');
  eq(st.app.studio.liste.length, 3, 'drei Projekte im Inhaltsverzeichnis');
  await page.locator('.st-projekt').first().locator('.st-loeschen').click();
  await page.locator('.dialog .btn-primary').click();
  eq(await page.locator('.st-projekt').count(), 2, 'Löschen mit Rückfrage');
  eq(Object.keys((await stored(page)).app).filter(k => k.startsWith('p:')).length, 2, 'gelöschtes Projekt ist auch aus dem Speicher weg');

  section('Auftragskarten: Ausprobieren mit Vorhersage');
  await page.locator('.st-karten-k').click();
  eq(await page.locator('.st-stufe-r').count(), 6, 'Reiter für sechs Stufen');
  eq(await page.locator('.st-karte').count(), 6, 'sechs Karten der Stufe 1');
  eq(await page.locator('.st-stufe-r.is-gesperrt').count(), 5, 'Stufen 2 bis 6 noch gesperrt');
  await page.locator('.st-stufe-r[data-stufe="2"]').click();
  eq(await page.locator('.st-karte:disabled').count(), 6, 'Stufe 2: Karten gesperrt');
  ok((await page.locator('.st-gesperrt').textContent()).includes('Schaffe zuerst alle Karten von Stufe 1'), 'Hinweis zur Freischaltung');
  await page.locator('.st-stufe-r[data-stufe="1"]').click();
  if (full) await shotAll(page, 'karten');
  await page.locator('.st-karte[data-karte="s1a"]').click();
  ok((await page.locator('.st-auftrag').textContent()).includes('Hallo, Pixel!'), 'Karte über dem Programm');
  await page.locator('.st-start').click();
  await page.locator('.st-frage-dlg').waitFor();
  eq(await page.locator('.st-frage-dlg h2').textContent(), 'Wohin geht Pixel?', 'vor dem Start: Vorhersage-Frage');
  await page.locator('.st-antwort', { hasText: 'nach oben' }).click();
  await laufEnde(page);
  ok((await page.locator('.st-auftrag').textContent()).includes('Schau noch einmal genau hin: nach rechts'), 'Rückmeldung ohne „falsch“ (D5)');
  eq((await stored(page)).app.studio.karten, { s1a: 1 }, 'Karte geschafft');
  eq(await page.evaluate(() => LA.embed.lastMessage), { type: 'ggs-lernapp-done', version: 1, app: 's1', mode: 'studio', anteil: 1 / 36 }, 'K2: Fertig-Meldung mit Anteil der Karten');

  section('Auftragskarten: Verändern prüft das Ergebnis');
  await page.locator('.st-kopf .st-zurueck').click();
  await page.locator('.st-karten-k').click();
  await page.locator('.st-karte[data-karte="s1c"]').click();
  eq(await page.locator('.st-a.is-ok').count(), 0, 'am Anfang nichts abgehakt');
  await zahl(page, '0.tue.0', 'n', 6);
  eq(await page.locator('.st-a.is-ok').count(), 1, '„doppelt so weit“ abgehakt, ohne Start');
  await text(page, '0.tue.1', 'Juhu!');
  await lege(page, 'ton', '0.tue.2');
  eq((await stored(page)).app['p:' + (await stored(page)).app.studio.liste[0]].karte.erledigt.sort(), [0, 1, 2], 'alle Aufträge abgehakt');
  ok(await page.locator('.st-auftrag.is-zu').count() === 1 && (await page.locator('.st-auftrag').textContent()).includes('Karte geschafft'), 'Karte geschafft, Auftrag klappt sich ein');
  await page.locator('.st-auf-k').click();
  ok((await page.locator('.st-auftrag').textContent()).includes('Diese Karte hast du geschafft'), 'aufgeklappt: Karte geschafft');
  await page.locator('.st-auf-k').click();
  if (full) await shotAll(page, 'karte_veraendern');

  section('Freischaltung der Stufe 2');
  await page.evaluate(() => { const a = LA.shell.session.pdata.app; ['s1b', 's1d', 's1e'].forEach(k => { a.studio.karten[k] = 1; }); LA.shell.save(); });
  await page.reload(); await gast(page);
  await page.locator('.st-karten-k').click();
  await page.locator('.st-karte[data-karte="s1f"]').click();
  await page.locator('.st-fig-neu').click();
  await page.locator('.st-bild[data-bild="maus"]').click();
  for (const [i, b] of ['verstecke', 'gehezu', 'zeige', 'sage'].entries()) {
    await lege(page, b, '0.tue.' + i);
  }
  await page.locator('.st-selbst').click();
  await page.waitForFunction(() => /Stufe 2/.test((document.querySelector('.toast') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  eq(Object.keys((await stored(page)).app.studio.karten).length, 6, 'alle sechs Karten der Stufe 1 geschafft');
  await page.locator('.st-kopf .st-zurueck').click();
  await page.locator('.st-karten-k').click();
  eq(await page.locator('.st-stufe-r[aria-pressed="true"]').getAttribute('data-stufe'), '2', 'Karten zeigen die neue Stufe 2');
  eq(await page.locator('.st-karte:disabled').count(), 0, 'Stufe 2 freigeschaltet');
  await page.locator('.st-karte[data-karte="s2a"]').click();
  eq(await page.locator('.st-editor .bl-vorlage[data-b="wiederhole"]').count(), 1, 'Stufe 2: Wiederholung in der Palette');
  await page.locator('.st-stufe-wahl').click();
  eq(await page.locator('.st-stufe-k').count(), 2, 'Stufe lässt sich wählen');
  await page.locator('.dialog .btn', { hasText: 'Abbrechen' }).click();
  await page.locator('.st-kopf .st-zurueck').click();
  await page.locator('.st-neu').click();
  eq(await page.locator('.st-stufe-w').count(), 2, 'neues Projekt: Wahl aus den freigeschalteten Stufen');
  await page.locator('.st-stufe-w[data-stufe="2"]').click();
  eq(await page.locator('.st-editor .bl-palette .bl-vorlage').count(), 11, 'Stufe 2: elf Blöcke');
  eq(await page.locator('.st-editor .bl-reiter-k').count(), 3, 'Stufe 2: drei Kategorien');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');

  section('Ansehen-Modus im Lehrkraftbereich (K3)');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  await page.locator('.t-body select').first().selectOption({ label: 'Gast' });
  const rv = page.locator('.t-review[data-mode="studio"]');
  await rv.waitFor();
  ok((await rv.textContent()).includes('6 von 36 Auftragskarten geschafft'), 'Zahl der geschafften Karten');
  ok((await rv.locator('.st-r-p').count()) >= 5, 'alle Projekte mit Vorschaubild');
  await rv.locator('.st-r-p', { hasText: 'Im Park' }).first().click();
  eq(await rv.locator('.bl-palette').count(), 0, 'keine Palette: nichts zum Ändern');
  ok(await rv.locator('.bl.is-readonly').count() === 1 && await rv.locator('.bl-programm .bl-block').count() === 4, 'Blöcke der Figur sind sichtbar');
  await rv.locator('.st-start').click();
  await page.waitForFunction(() => document.querySelector('.t-review .bu-blase[visibility="visible"]'), null, { timeout: 5000 });
  ok(true, 'Projekt läuft im Ansehen-Modus');
  await rv.locator('.st-fig', { hasText: 'Katze' }).click();
  ok((await rv.locator('.bl-programm').textContent()).includes('Gern!'), 'Blöcke der zweiten Figur');
  await page.evaluate(() => { for (const e of document.querySelectorAll('*')) if (e.scrollTop) e.scrollTop = 0; });
  if (full) await shotAll(page, 'lehrkraft_ansehen');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Version 2 (Auftrag 15): Stufen 3 bis 6, Beispielprojekte laufen');
  ctx = await newContext(browser, { reducedMotion: 'reduce' }); page = await newPage(ctx);
  await page.goto(URL0);
  await gast(page);
  await page.evaluate(() => { const a = LA.shell.session.pdata.app; a.studio = a.studio || { liste: [], karten: {}, n: 1 }; a.studio.karten = a.studio.karten || {};
    for (const k of LA.app.KARTEN) if (k.stufe <= 5) a.studio.karten[k.id] = 1; LA.shell.save(); });
  await page.reload(); await gast(page);
  const bu = (sel, fn) => page.$eval(sel, fn);
  const figurPos = id => page.$eval(`.st-buehne-feld .bu-figur[data-id="${id}"]`, g => g.getAttribute('transform'));
  const karteAuf = async id => {
    if (await page.locator('.st-kopf .st-zurueck').count()) await page.locator('.st-kopf .st-zurueck').click();
    if (!(await page.locator('.st-kartenliste').count())) await page.locator('.st-karten-k').click();
    await page.locator(`.st-stufe-r[data-stufe="${id[1]}"]`).click();
    await page.locator(`.st-karte[data-karte="${id}"]`).click();
    await page.locator('.st-werk').waitFor();
  };
  const warteText = (sel, re) => page.waitForFunction(([s, r]) => { const e = document.querySelector(s); return e && new RegExp(r).test(e.textContent); }, [sel, re], { timeout: 10000 });
  await page.locator('.st-karten-k').click();
  eq(await page.locator('.st-stufe-r.is-gesperrt').count(), 0, 'alle sechs Stufen freigeschaltet');
  eq(await page.locator('.st-stufe-r[aria-pressed="true"]').getAttribute('data-stufe'), '6', 'zuerst die Stufe mit offenen Karten');

  // Klick-Spiel (Stufe 3): Programmteil „Wenn ich angetippt werde“, Antippen während des Laufs
  await karteAuf('s3c');
  ok(await page.locator('.st-editor .bl-skript-neu').isVisible(), 'Stufe 3: Knopf „Neuer Programmteil“');
  eq(await page.locator('.st-editor .bl-skript .bl-ereignis').allTextContents().then(l => l.map(x => x.replace(/Wenn [^:]*$/, '').trim() || x)).then(l => l.length), 2, 'Katze: zwei Programmteile');
  await lege(page, 'sage', '0.tue.1');
  await text(page, '0.tue.1', 'Miau!');
  await page.locator('.st-start').click();
  await warteText('.st-info', 'wartet');
  ok(await page.locator('.st-stopp').isEnabled(), 'Klick-Spiel wartet auf Eingaben (Stopp bleibt an)');
  await feld(page, 4, 6);
  await page.waitForFunction(() => [...document.querySelectorAll('.bu-blase[visibility="visible"] text')].some(t => t.textContent === 'Miau!'), null, { timeout: 10000 });
  ok(true, 'Katze antippen: „Miau!“');
  const s3c = await stored(page);
  ok(Object.values(s3c.app).some(x => x && x.karte && x.karte.id === 's3c' && x.karte.erledigt.includes(0)), 'Auftrag „Miau“ abgehakt (gespeichert)');
  await feld(page, 7, 2);                                                                     // Knopf „Alle“ (6 bis 8)
  ok(true, 'Knopf „Alle“ gedrückt');
  await page.locator('.st-stopp').click();
  ok(await page.locator('.st-start').isEnabled(), 'Stopp beendet das Klick-Spiel');

  // Fang-Spiel (Stufe 4): Steuerkreuz und Pfeiltasten bewegen Pixel
  await karteAuf('s4c');
  ok(await page.locator('.st-steuer').isHidden(), 'Steuerkreuz erst beim Lauf');
  const vorher = await figurPos('f1');
  await page.locator('.st-start').click();
  ok(await page.locator('.st-steuer').isVisible(), 'Steuerkreuz sichtbar, solange das Spiel läuft');
  await page.locator('.st-pfeil[data-r="oben"]').click();
  await page.waitForFunction(v => document.querySelector('.st-buehne-feld .bu-figur[data-id="f1"]').getAttribute('transform') !== v, vorher, { timeout: 10000 });
  ok(true, 'Pfeil auf dem Bildschirm: Pixel geht');
  const mitte = await figurPos('f1');
  await page.locator('.st-buehne-feld').click({ position: { x: 2, y: 2 } }).catch(() => {});
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(v => document.querySelector('.st-buehne-feld .bu-figur[data-id="f1"]').getAttribute('transform') !== v, mitte, { timeout: 10000 });
  ok(true, 'Pfeiltaste der Tastatur: Pixel geht');
  if (full) await shotAll(page, 'fang_spiel');
  await page.locator('.st-stopp').click();

  // Zähl-App (Stufe 5): Knöpfe ändern den Zähler, die Anzeige zeigt ihn
  await karteAuf('s5c');
  ok((await page.locator('.st-zaehler').textContent()).includes('Anzahl'), 'Zähleranzeige mit „Anzahl“');
  await page.locator('.st-start').click();
  await warteText('.st-info', 'wartet');
  for (let i = 0; i < 3; i++) { await feld(page, 3, 3); await warteText('.st-z[data-z="Anzahl"] .st-z-wert', '^' + (i + 1) + '$'); }
  ok(true, '„+1“ dreimal: Zähler 3');
  await feld(page, 7, 3);
  await warteText('.st-z[data-z="Anzahl"] .st-z-wert', '^0$');
  ok(true, '„0“: Zähler wieder 0');
  await page.locator('.st-stopp').click();

  // Würfel-App (Stufe 6): Knopf, Zufall, Textfeld
  await karteAuf('s6d');
  await page.locator('.st-fig-neu').click();
  ok(await page.locator('.st-textfeld-neu').isVisible() && await page.locator('.st-knopf-neu').isVisible(), 'Stufe 6: Knopf und Textfeld im Figurendialog');
  await page.locator('.dialog .btn', { hasText: 'Abbrechen' }).click();
  await page.locator('.st-start').click();
  await warteText('.st-info', 'wartet');
  await feld(page, 3, 3);
  await page.waitForFunction(() => /^[1-6]$/.test((document.querySelector('.st-buehne-feld .bu-tf-text') || {}).textContent || ''), null, { timeout: 10000 });
  ok(true, 'Würfeln: das Textfeld zeigt 1 bis 6');
  await page.locator('.st-stopp').click();

  // Quiz (Stufe 6): Frage, Antwort, Punkte im Textfeld
  await karteAuf('s6c');
  await page.locator('.st-start').click();
  await page.locator('.st-frage-box').waitFor({ state: 'visible', timeout: 10000 });
  ok((await page.locator('.st-frage-t').textContent()).includes('3 + 4'), 'Quiz: die Frage steht unter der Bühne');
  if (full) await shotAll(page, 'quiz_frage');
  await page.locator('.st-antwort-in').fill(' 7 ');
  await page.locator('.st-antwort-ok').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.bu-blase[visibility="visible"] text')].some(t => t.textContent === 'Richtig!'), null, { timeout: 10000 });
  await laufEnde(page);
  eq(await page.locator('.st-buehne-feld .bu-tf-text').textContent(), '1', 'Quiz: Textfeld zeigt 1 Punkt');
  ok(await page.locator('.st-frage-box').isHidden(), 'Antwortfeld wieder zu');

  // Selbst bauen (Stufe 3): Knopf anlegen, neuer Programmteil „Wenn Knopf … gedrückt“, Szene anlegen
  await page.locator('.st-kopf .st-zurueck').click();
  await page.locator('.st-neu').click();
  await page.locator('.st-stufe-w[data-stufe="3"]').click();
  await page.locator('.st-fig-neu').click();
  await page.locator('.st-knopf-neu').click();
  await page.locator('.st-name-in').fill('Los');
  await page.keyboard.press('Enter');
  eq(await page.locator('.st-fig.is-knopf').count(), 1, 'Knopf „Los“ angelegt');
  await feld(page, 2, 2);
  await figur(page, 'Pixel').click();
  await page.locator('.st-editor .bl-skript-neu').click();
  await page.locator('.bl-overlay .bl-w', { hasText: 'Wenn Knopf Los gedrückt' }).click();
  await lege(page, 'gehe', '1.tue.0');
  const st15 = await stored(page);
  const pNeu = st15.app['p:' + st15.app.studio.liste[0]];
  eq(pNeu.figuren[0].programm.skripte[1], { wenn: { typ: 'knopf', name: 'Los' }, tue: [{ b: 'gehe', n: 1 }] }, 'Programmteil gespeichert');
  eq(pNeu.figuren[1].start, { x: 2, y: 2, r: 'rechts' }, 'Knopf versetzt');
  const vorP = await figurPos(pNeu.figuren[0].id);
  await page.locator('.st-start').click();
  await warteText('.st-info', 'wartet');
  await feld(page, 3, 2);
  await page.waitForFunction(([id, v]) => document.querySelector(`.st-buehne-feld .bu-figur[data-id="${id}"]`).getAttribute('transform') !== v, [pNeu.figuren[0].id, vorP], { timeout: 10000 });
  ok(true, 'eigener Knopf bewegt Pixel');
  await page.locator('.st-stopp').click();
  await page.locator('.st-szenen-k').click();
  await page.locator('.st-szene-neu').click();
  eq(await page.locator('.st-szene').count(), 2, 'zweite Szene');
  await page.locator('.st-szene[data-i="1"] .st-szene-name').click();
  await page.locator('.st-name-in').fill('Wald');
  await page.keyboard.press('Enter');
  await page.locator('.st-szene[data-i="1"] .st-szene-hg').click();
  await page.locator('.st-hgbild[data-hg="wald"]').click();
  eq((await stored(page)).app['p:' + st15.app.studio.liste[0]].szenen, [{ name: 'Szene 1', hintergrund: 'wiese' }, { name: 'Wald', hintergrund: 'wald' }], 'Szene „Wald“ mit Hintergrund');
  await page.locator('.st-szenen-dlg .btn-primary').click();
  await lege(page, 'szene', '0.tue.0').catch(async () => { await page.locator('.st-editor .bl-reiter-k[data-kat="buehne"]').click(); await page.locator('.st-editor .bl-vorlage[data-b="szene"]').click(); await page.locator('.st-editor .bl-stelle[data-stelle="0.tue.0"]').click(); });
  await page.locator('.st-editor [data-key="f:0.tue.0:name"]').click();
  ok((await page.locator('.bl-overlay .bl-chip').allTextContents()).includes('Wald'), 'Name der Szene zur Wahl');
  await page.locator('.bl-overlay .bl-chip', { hasText: 'Wald' }).click();
  eq((await stored(page)).app['p:' + st15.app.studio.liste[0]].figuren[0].programm.skripte[0].tue[0], { b: 'szene', name: 'Wald' }, '„wechsle zu Szene Wald“');
  if (full) await shotAll(page, 'stufe3_eigenes');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ohne reduzierte Bewegung: Figuren laufen Schritt für Schritt');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await gast(page);
  await page.locator('.st-karten-k').click();
  await page.locator('.st-karte[data-karte="s1b"]').click();
  await page.locator('.st-schritt').click();
  await page.locator('.st-antwort').first().click();
  for (let i = 0; i < 3; i++) await page.locator('.st-schritt').click();
  eq(await page.locator('.st-editor .is-aktiv').count(), 1, 'Schritt: ein Block leuchtet');
  await page.locator('.st-stopp').click();
  ok(await page.locator('.st-start').isEnabled(), 'Stopp beendet den Lauf');
  if (full) {
    await page.setViewportSize({ width: 768, height: 1024 });
    const [b, e] = await Promise.all([page.locator('.st-ausgabe').boundingBox(), page.locator('.st-prog').boundingBox()]);
    ok(b.y < e.y, 'Hochformat: Bühne oben');
  }
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Vorgabe der Lehrkraft (Auftrag 16): Karte, Auftrag, Stufe festhalten, Höchstzahl der Figuren');
  ctx = await newContext(browser, { reducedMotion: 'reduce' }); page = await newPage(ctx);
  const vg = o => Buffer.from(JSON.stringify(Object.assign({ v: 1, app: 's1' }, o)), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const URLV = URL0 + '&vorgabe=' + vg({ app_settings: { karte: 's3c', auftrag: 'Baut zu zweit weiter!', blockStufe: 3, maxFiguren: 3 } });
  await page.goto(URLV);
  await gast(page);
  await page.locator('.st-werk').waitFor();
  eq(await page.locator('.st-titel-k').textContent(), 'Klick-Spiel', 'Karte der Vorgabe öffnet sich gleich');
  ok((await page.locator('.st-auftrag .st-lk-in').textContent()).includes('Baut zu zweit weiter!'), 'Auftrag der Lehrkraft vorn in der Karte');
  eq(await page.locator('.st-auftrag .st-auftrag-zeile').count() > 0, true, 'Karte bleibt sichtbar');
  ok(await page.locator('.st-fig-neu').isDisabled(), 'Höchstzahl der Figuren (3) erreicht');
  eq(await page.locator('.st-stufe-wahl').count(), 0, 'Stufe festgehalten: keine Wahl');
  if (full) await shotAll(page, 'vorgabe_editor');
  await page.locator('.st-kopf .st-zurueck').click();
  await page.locator('.st-liste').waitFor();
  eq(await page.locator('.st-liste .st-lk').count(), 0, 'Auftrag gilt nur im Projekt der Vorgabe');
  await page.locator('.st-karten-k').click();
  eq(await page.locator('.st-stufe-r[data-stufe="3"]').getAttribute('aria-pressed'), 'true', 'Karten der festgehaltenen Stufe');
  await page.locator('.st-stufe-r[data-stufe="2"]').click();
  ok((await page.locator('.st-gesperrt').textContent()).includes('Für dich ist Stufe 3 eingestellt'), 'andere Stufen gesperrt, mit Grund');
  await page.locator('.st-kartenliste .st-zurueck').click();
  await page.locator('.st-neu').click();
  await page.locator('.st-werk').waitFor();
  eq(await page.evaluate(() => LA.shell.session.pdata.app['p:2'].stufe), 3, 'neues Projekt gleich in Stufe 3 (ohne Wahl)');
  await page.goto(URLV);
  await gast(page);
  await page.locator('.st-werk').waitFor();
  eq([await page.locator('.st-titel-k').textContent(), await page.evaluate(() => LA.shell.session.pdata.app.studio.liste.length)], ['Klick-Spiel', 2], 'beim nächsten Öffnen dasselbe Projekt, keine Kopie');
  await page.locator('.st-kopf .st-zurueck').click();
  await page.locator('.st-projekt', { hasText: 'Klick-Spiel' }).locator('.st-loeschen').click();
  await page.locator('.dialog .btn-primary').click();
  await page.goto(URLV);
  await gast(page);
  await page.locator('.st-werk').waitFor();
  eq([await page.locator('.st-titel-k').textContent(), await page.evaluate(() => LA.shell.session.pdata.app.studio.liste.length)], ['Klick-Spiel', 2], 'gelöscht: beim nächsten Öffnen wieder neu');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Lehrkraft (Auftrag 16): Vorgaben einstellen, Klassenansicht mit Bausteine-Nachweis');
  ctx = await newContext(browser, { reducedMotion: 'reduce' }); page = await newPage(ctx);
  await page.goto(URL0);
  await gast(page);
  await openTeacher(page);
  await tab(page, 'Einstellungen');
  await page.locator('select[aria-label="Stufen vorab freigeben"]').selectOption('6');
  await page.locator('.t-textset input').fill('Probiert alles aus!');
  await page.locator('.t-textset input').dispatchEvent('change');
  const start = { v: 1, titel: 'Unser Tanz', stufe: 2, szenen: [{ name: 'Szene 1', hintergrund: 'wiese' }], zaehler: [],
    figuren: [{ id: 'f1', art: 'bild', bild: 'pixel', start: { x: 4, y: 4, r: 'rechts' }, programm: { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'wiederhole', n: 2, tue: [{ b: 'drehe', r: 'links' }] }] }] } }] };
  await page.locator('.t-dateiset .t-datei').setInputFiles(datei('tanz.codingprojekt', JSON.stringify(start, null, 2)));
  await page.waitForFunction(() => /Unser Tanz/.test(document.querySelector('.t-datei-info').textContent));
  const app = await page.evaluate(() => LA.profiles.settings.app);
  eq([app.freigabe, app.auftrag, JSON.parse(app.startprojekt).titel], [6, 'Probiert alles aus!', 'Unser Tanz'], 'Einstellungen gespeichert (Startprojekt als Text)');
  if (full) await shotAll(page, 'lehrkraft_vorgaben');
  await page.locator('.t-dateiset .t-datei').setInputFiles(datei('kaputt.codingprojekt', '{kaputt'));
  await page.waitForFunction(() => /nicht gelesen/.test(document.querySelector('.t-datei-info').textContent));
  eq(await page.evaluate(() => JSON.parse(LA.profiles.settings.app.startprojekt).titel), 'Unser Tanz', 'kaputte Datei ändert nichts');
  await page.goto(URL0);
  await gast(page);
  await page.locator('.st-werk').waitFor();
  eq(await page.locator('.st-titel-k').textContent(), 'Unser Tanz', 'Startprojekt öffnet sich');
  ok((await page.locator('.st-auftrag .st-lk-in').textContent()).includes('Probiert alles aus!'), 'mit Auftrag');
  await page.locator('.st-kopf .st-zurueck').click();
  await page.locator('.st-karten-k').click();
  eq(await page.locator('.st-stufe-r.is-gesperrt').count(), 0, 'alle Stufen vorab freigegeben');
  await page.locator('.st-stufe-r[data-stufe="5"]').click();
  await page.locator('.st-karte[data-karte="s5c"]').click();
  await page.locator('.st-start').click();
  await page.waitForFunction(() => document.querySelector('.st-info').textContent.length > 0);
  await page.locator('.st-stopp').click();
  await page.locator('.st-kopf .st-zurueck').click();
  await openTeacher(page);
  await tab(page, 'Klasse');
  const kl = page.locator('.st-klasse');
  await kl.waitFor();
  const zeile = titel => kl.locator('tbody tr', { has: page.locator('.st-k-p', { hasText: titel }) });
  const zellen = async titel => (await zeile(titel).locator('td').allTextContents()).slice(2).map(x => x.trim());
  eq(await zellen('Zähl-App'), ['5', '✓', '–', '✓', '–', '✓', 'ja'], 'Zähl-App: Reihenfolge, Ereignisse, Zähler, gelaufen');
  eq(await zellen('Unser Tanz'), ['2', '–', '✓', '–', '–', '–', 'nein'], 'Startprojekt: Wiederholung, noch nicht gelaufen');
  ok((await page.locator('.st-k-hinweis').textContent()).includes('keine Bewertung'), 'Hinweis: Beobachtungshilfe');
  if (full) await shotAll(page, 'lehrkraft_klasse');
  await kl.locator('.st-k-p', { hasText: 'Zähl-App' }).click();
  const rv2 = page.locator('.t-review[data-mode="studio"]');
  await rv2.waitFor();
  eq(await rv2.locator('.st-r-p[aria-pressed="true"] .st-titel').textContent(), 'Zähl-App', 'Antippen öffnet das Projekt im Ansehen-Modus');
  ok((await rv2.locator('.st-r-p[aria-pressed="true"] .st-r-nachweis').textContent()).includes('Zähler · gelaufen'), 'Nachweis in der Auswertung des Kindes');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Als App speichern (Auftrag 17): Datei läuft offline per Doppelklick, ohne Editor, unter 800 KB');
  ctx = await newContext(browser, { reducedMotion: 'reduce', acceptDownloads: true }); page = await newPage(ctx);
  await page.goto(URL0);
  await gast(page);
  await page.evaluate(() => { const a = LA.shell.session.pdata.app; a.studio = { liste: [], karten: {}, n: 1 }; for (const k of LA.app.KARTEN) if (k.stufe <= 5) a.studio.karten[k.id] = 1; LA.shell.save(); });
  await page.reload(); await gast(page);
  for (const [st, id] of [['6', 's6c'], ['4', 's4c']]) {
    await page.locator('.st-karten-k').click();
    await page.locator(`.st-stufe-r[data-stufe="${st}"]`).click();
    await page.locator(`.st-karte[data-karte="${id}"]`).click();
    await page.locator('.st-werk').waitFor();
    await page.locator('.st-kopf .st-zurueck').click();
  }
  if (full) await shotAll(page, 'projektliste');
  const alsApp = async titel => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.st-projekt', { hasText: titel }).locator('.st-app').click()]);
    const f = path.join(TMP, 'app_' + titel.replace(/\W/g, '') + '.html');
    await dl.saveAs(f);
    return { f, name: dl.suggestedFilename(), html: fs.readFileSync(f, 'utf8') };
  };
  const quiz = await alsApp('Quiz');
  eq(quiz.name, 'Quiz.html', 'Dateiname aus dem Titel');
  const kb = Buffer.byteLength(quiz.html) / 1024;
  ok(kb < 800, 'App-Datei unter 800 KB (' + Math.round(kb) + ' KB)');
  ok(!/LA\.Blocks|bl-palette|blocks\.js|core\/shell\.js|LA\.shell =|apps\/s1_studio/.test(quiz.html), 'kein Editor, kein Studio in der Datei');
  eq(page.errors, [], 'keine Fehler beim Speichern');
  const fang = await alsApp('Fang-Spiel');
  await ctx.close();
  // „Doppelklick“: Datei per file:// in einem frischen Browser ohne Netz öffnen
  ctx = await newContext(browser, { reducedMotion: 'reduce' }); page = await newPage(ctx);
  await page.goto('file://' + quiz.f);
  await page.locator('.sp-app .st-buehne-feld .bu').waitFor();
  eq(await page.locator('.sp-titel').textContent(), 'Quiz', 'App zeigt den Titel');
  eq([await page.locator('.bl').count(), await page.locator('.st-editor').count()], [0, 0], 'nur der Spieler, keine Blöcke');
  if (full) await shotAll(page, 'app_quiz');
  await page.locator('.st-start').click();
  await page.locator('.st-frage-box').waitFor({ state: 'visible', timeout: 10000 });
  ok((await page.locator('.st-frage-t').textContent()).includes('3 + 4'), 'Quiz fragt in der App');
  if (full) await shotAll(page, 'app_quiz_frage');
  await page.locator('.st-antwort-in').fill('7');
  await page.locator('.st-antwort-ok').click();
  await page.waitForFunction(() => { const e = document.querySelector('.st-z[data-z="Punkte"] .st-z-wert'); return e && e.textContent === '1'; }, null, { timeout: 10000 });
  ok(true, 'richtige Antwort: Punkte 1 in der Zähleranzeige');
  await page.waitForFunction(() => [...document.querySelectorAll('.bu-blase[visibility="visible"] text')].some(t => t.textContent === 'Richtig!'), null, { timeout: 10000 });
  ok(true, 'Pixel sagt „Richtig!“');
  eq(page.errors, [], 'keine Fehler in der App');
  eq(ctx.network, [], 'keine Netzwerkanfragen (läuft offline)');
  await page.goto('file://' + fang.f);
  await page.locator('.sp-app .bu').waitFor();
  ok(await page.locator('.st-steuer').isVisible(), 'Fang-Spiel: Steuerkreuz');
  const appPos = () => page.$eval('.bu-figur[data-id="f1"]', g => g.getAttribute('transform'));
  await page.locator('.st-start').click();
  await page.waitForTimeout(300);
  const appVorher = await appPos();
  await page.locator('.st-pfeil[data-r="oben"]').click();
  await page.waitForFunction(v => document.querySelector('.bu-figur[data-id="f1"]').getAttribute('transform') !== v, appVorher, { timeout: 5000 });
  ok(true, 'Pfeil bewegt Pixel');
  const nachPfeil = await appPos();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(v => document.querySelector('.bu-figur[data-id="f1"]').getAttribute('transform') !== v, nachPfeil, { timeout: 5000 });
  ok(true, 'Pfeiltaste der Tastatur bewegt Pixel');
  await page.locator('.st-stopp').click();
  ok(await page.locator('.st-start').isEnabled(), 'Stopp beendet das Spiel');
  if (full) await shotAll(page, 'app_fang');
  eq(page.errors, [], 'keine Fehler im Fang-Spiel');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('SCORM-Paket: Projekte bleiben auf dem Gerät (K4)');
  const sdir = path.join(TMP, 'scorm');
  fs.rmSync(sdir, { recursive: true, force: true });
  fs.mkdirSync(sdir);
  execFileSync('unzip', ['-q', path.join(ROOT, 'dist', 'scorm', 's1_studio_scorm.zip'), '-d', sdir]);
  const lmsMock = () => {
    const K = '__lms', d = JSON.parse(localStorage.getItem(K) || '{}');
    const data = Object.assign({ 'cmi.core.student_name': 'Muster, Mia', 'cmi.core.student_id': '42', 'cmi.core.lesson_status': 'not attempted', 'cmi.interactions._count': '0' }, d);
    const persist = () => localStorage.setItem(K, JSON.stringify(data));
    window.lmsData = data;
    window.API = { LMSInitialize: () => 'true', LMSFinish: () => { persist(); return 'true'; }, LMSCommit: () => { persist(); return 'true'; },
      LMSGetValue: k => data[k] ?? '', LMSGetLastError: () => '0', LMSGetErrorString: () => '', LMSGetDiagnostic: () => '',
      LMSSetValue: (k, v) => { if (k === 'cmi.suspend_data' && v.length > 4000) return 'false'; data[k] = String(v); return 'true'; } };
  };
  ctx = await newContext(browser, { reducedMotion: 'reduce' }); page = await newPage(ctx);
  await page.addInitScript(lmsMock);
  await page.goto('file://' + path.join(sdir, 'index.html') + '?modus=studio');
  await page.locator('.dialog').waitFor();
  ok((await page.locator('.dialog').textContent()).includes('Deine Projekte bleiben auf diesem Gerät'), 'Hinweis beim ersten Öffnen');
  await page.locator('.dialog .btn').click();
  await page.locator('.st-karten-k').click();
  await page.locator('.st-karte[data-karte="s1a"]').click();
  await lege(page, 'ton', '0.tue.3');
  await page.locator('.st-start').click();
  await page.locator('.st-antwort', { hasText: 'nach rechts' }).click();
  await laufEnde(page);
  ok((await page.locator('.st-auftrag').textContent()).includes('Genau so war es'), 'Vorhersage stimmt');
  const lms = await page.evaluate(() => lmsData);
  ok(lms['cmi.suspend_data'].length <= 4000 && !lms['cmi.suspend_data'].includes('skripte'), 'suspend_data ohne Projekt, höchstens 4000 Zeichen (' + lms['cmi.suspend_data'].length + ')');
  eq([lms['cmi.core.score.raw'], lms['cmi.core.lesson_status']], ['3', 'completed'], 'K2: Punkte = Anteil der geschafften Karten (1 von 36)');
  const sus = JSON.parse(lms['cmi.suspend_data']);
  eq([sus.a.karten, sus.a.projekte.map(x => [x.t, x.s, x.g])], [1, [['Hallo, Pixel!', 1, 1]]], 'K4: Bausteine-Nachweis im Arbeitsstand der Lernplattform');
  await page.reload();
  await page.locator('.st').waitFor();
  eq(await page.locator('.dialog').count(), 0, 'Hinweis nur einmal');
  eq(await page.locator('.st-projekt').count(), 1, 'Projekt nach Neuladen wieder da (auf dem Gerät)');
  await page.locator('.st-oeffnen').click();
  eq(await page.locator('.st-editor .bl-programm .bl-block').count(), 4, 'mit seinem Programm (drei Blöcke der Karte und der neue Ton)');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
}

main('s1_studio', run);
