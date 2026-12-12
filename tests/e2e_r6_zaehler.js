/* E2E-Test der gebauten App r6_zaehler (Auftrag 14): node tests/e2e_r6_zaehler.js [--shots] [--webkit]
   Jede Übungsform über die Oberfläche: Zahl antippen (dazu Zettel mit Ziffernblock), Zähler-Block für die Lücke antippen,
   Zähler-Blöcke zum festen Weg legen, Zählprogramm nur durch Antippen legen (Zahl über den Ziffernblock), Lauf in drei Welten mit
   Zähler unter jeder Welt; Rückmeldestufen mit Hilfe 1 und 2; Fehlercodes im Protokoll; Lernweg F mit Beispiel; Layout in vier
   Formaten (dazu Handy); kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'r6_zaehler.html');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { tablet_quer: [1024, 768], tablet_hoch: [768, 1024], laptop: [1366, 768], tafel: [1920, 1080], handy: [390, 844] };
// Feldgröße rechnet app.js nach jeder Größenänderung; WebKit ohne Fenster manchmal erst später (wie r5_bedingungen)
async function feldRuhig(page) {
  let vorher = '';
  for (let i = 0; i < 15; i++) {
    const jetzt = await page.evaluate(() => [...document.querySelectorAll('.r6 svg.gr')].map(s => Math.round(s.getBoundingClientRect().width)).join(','));
    if (jetzt === vorher) return;
    vorher = jetzt; await page.waitForTimeout(100);
  }
}
const url = (modus, stufe, profil, seed) => 'file://' + FILE + `?embed=1&lock=1&profil=${profil || 'S'}&modus=${modus}&stufe=${stufe}&runde=3&seed=${seed || 11}`;

/* ---------- Helfer ---------- */
const aufgabe = page => page.evaluate(() => { const t = LA.shell.task, d = t.data;
  return { key: t.key, art: d.art, level: t.level, solution: t.solution, loesung: d.loesung.skripte[0].tue, weg: d.weg && d.weg.skripte[0].tue,
    optionen: d.optionen, pfad: d.pfad, ziel: d.ziel, vor: d.vor, zeilen: d.zeilen, z: d.z || (d.soll && d.soll.z), welt: d.welt, welten: d.welten, max: t.max, fest: d.fest }; });
const wartenAufWeiter = page => page.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 30000 });
const versuche = n => page => page.waitForFunction(k => LA.shell.round.st && LA.shell.round.st.tries === k, n, { timeout: 30000 });
const laufFertig = page => page.waitForFunction(() => !LA.shell.task || !(LA.shell.task._ui.ips || []).length, null, { timeout: 30000 });
const J = x => JSON.stringify(x);
const zaehlerWerte = page => page.evaluate(() => [...document.querySelectorAll('.r6 .r6-anzeige .r6-wert')].map(e => +e.textContent));
async function suche(page, modus, stufe, profil, passt) {
  for (let s = 1; s < 80; s++) {
    await page.goto(url(modus, stufe, profil, s));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    const t = await aufgabe(page);
    if (passt(t)) return t;
  }
  throw new Error('keine passende Aufgabe: ' + modus);
}
const setze = (page, bl) => page.evaluate(bl => { const ui = LA.shell.task._ui; ui.ed.set({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bl }] }); ui.zustand(); }, bl);
async function zahl(page, key, n) {
  await page.click(`[data-key="${key}"]`);
  for (const ch of String(n)) await page.click(`.bl-overlay .np-key >> text="${ch}"`);
  await page.click('.bl-overlay .np-key >> text="OK"');
}
/** Programm nur durch Antippen legen: Karte in der Palette, dann Einfügestelle; Zahl über den Ziffernblock.
    fest: die Bewegungen liegen schon (Einsammeln) – sie werden übersprungen, die Zähler-Blöcke dazwischen gelegt. */
async function lege(page, bl, liste, fest) {
  liste = liste || '0.tue';
  const pal = await page.evaluate(() => { const t = LA.shell.task; return LA.app.palette(t.data, t.level); });
  const platz = b => pal.findIndex(x => (typeof x === 'string' ? x === b.b : x.b === b.b && (b.b !== 'drehe' || x.r === b.r)));
  for (let i = 0; i < bl.length; i++) {
    const b = bl[i], pf = liste + '.' + i, v = platz(b);
    if (fest && b.b !== 'setze' && b.b !== 'aendere') { if (b.tue) await lege(page, b.tue, pf + '.tue', fest); continue; }
    if (v < 0) throw new Error('nicht in der Palette: ' + J(b));
    await page.click(`.r6 .bl-vorlage[data-v="${v}"]`);
    await page.click(`.r6 .bl-stelle[data-stelle="${pf}"]`);
    if (b.b === 'wiederhole' && b.n !== 2) await zahl(page, `f:${pf}:n`, b.n);
    if ((b.b === 'setze' && b.n !== 0) || (b.b === 'aendere' && b.n !== 1)) await zahl(page, `f:${pf}:n`, b.n);
    if (b.tue) await lege(page, b.tue, pf + '.tue', fest);
  }
}
const programm = page => page.evaluate(() => LA.shell.task._ui.ed.programm().skripte[0].tue);

async function run(browser, name) {
  const ctx = await newContext(browser, { reducedMotion: 'reduce' });
  const page = await newPage(ctx);
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

  section('Was zeigt der Zähler am Ende? Zettel zum Mitschreiben, Zahl antippen, danach läuft das Programm');
  await page.goto(url('ende', 1));
  eq(await page.title(), 'Zähler', 'Titel');
  {
    const t = await aufgabe(page);
    eq(await page.locator('.r6-wahl').count(), 3, 'drei Zahlen');
    eq(await page.locator('.r6 .bl-programm .bl-block[data-b="setze"]').count(), 1, 'Programm mit „setze“');
    ok(/setze/.test(await page.locator('.r6 .bl-programm .bl-block[data-b="setze"] .bl-t').first().innerText()), '„setze … auf“ steht als Wort auf der Karte');
    ok(await page.locator('.r6 .bl-programm .bl-block[data-b="aendere"] .bl-t').first().isVisible(), '„ändere … um“ steht als Wort auf der Karte');
    eq(await zaehlerWerte(page), [0], 'Zähler zeigt 0');
    // Zettel: zwei Werte aufschreiben, einen ändern, einen wegwerfen
    await page.click('.r6-zeile-du .r6-plus');
    await page.click('.bl-overlay .np-key >> text="5"');
    await page.click('.bl-overlay .np-key >> text="OK"');
    await page.click('.r6-zeile-du .r6-plus');
    await page.click('.bl-overlay .np-key >> text="7"');
    await page.click('.bl-overlay .np-key >> text="OK"');
    eq(await page.locator('.r6-zeile-du .r6-du').allInnerTexts(), ['5', '7'], 'Zettel: zwei Werte aufgeschrieben');
    await page.click('.r6-zeile-du .r6-du >> nth=0');
    await page.click('.bl-overlay .np-key >> text="3"');
    await page.click('.bl-overlay .np-key >> text="OK"');
    await page.click('.r6-zeile-du .r6-du >> nth=1');
    await page.click('.bl-overlay .r6-weg');
    eq(await page.locator('.r6-zeile-du .r6-du').allInnerTexts(), ['3'], 'Zettel: geändert und weggeworfen');
    await page.keyboard.press('Escape');
    await page.click(`.r6-wahl[data-value="${t.solution}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'richtige Zahl angenommen');
    await laufFertig(page);
    const richtig = t.optionen.find(o => o.code === null).wert;
    eq(await zaehlerWerte(page), [richtig], 'nach dem Lauf zeigt der Zähler ' + richtig);
    eq((await page.locator('.r6-zeile-pixel .r6-zelle').allInnerTexts()).map(Number), t.zeilen, 'Zeile „Pixel“: jeder Wert des Zählers');
    ok(await page.locator('.r6-zeile-du .r6-plus').count() === 0, 'danach nichts mehr aufschreiben');
  }
  section('Was zeigt der Zähler? Fehlercodes, Hilfe 1 zeigt den Anfang, Hilfe 2 die Lösung');
  for (const [stufe, code] of [[2, 'ZAEHLER_SETZEN_AENDERN'], [3, 'SCHLEIFE_ANZAHL±1'], [3, 'ZAEHLER_ALT']]) {
    const t = await suche(page, 'ende', stufe, 'S', t => t.optionen.some(o => o.code === code));
    const falsch = t.optionen.find(o => o.code === code);
    await page.click(`.r6-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), [code], 'Fehlercode ' + code);
    if (code !== 'ZAEHLER_ALT') continue;
    await page.click(`.r6-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    await laufFertig(page);
    await page.waitForFunction(() => document.querySelectorAll('.r6-zeile-pixel .r6-zelle').length >= 1, null, { timeout: 20000 });
    await page.waitForTimeout(400);
    const n = Math.min(2, t.zeilen.length);
    eq((await page.locator('.r6-zeile-pixel .r6-zelle').allInnerTexts()).map(Number), t.zeilen.slice(0, n), 'Hilfe 1: die ersten Werte stehen auf dem Zettel');
    eq(await zaehlerWerte(page), [t.zeilen[n - 1]], 'Hilfe 1: Zähler hält dort an');
    ok(/Zähler-Block/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text');
    await page.click(`.r6-wahl[data-value="${falsch.id}"]`);
    await wartenAufWeiter(page);
    eq(await page.locator('.r6-wahl.is-solution').getAttribute('data-value'), t.solution, 'Hilfe 2: richtige Zahl gezeigt');
  }

  section('Setzen oder ändern? Block für die Lücke antippen');
  {
    const t = await suche(page, 'setzen', 3, 'S', () => true);
    eq(await page.locator('.r6 .bl-programm .bl-luecke, .r6 .bl-programm .is-luecke').count() >= 1, true, 'Lücke im Programm');
    eq(await page.locator('.r6-wahl .r6-karte').count(), 3, 'drei Zähler-Karten zur Wahl');
    ok(new RegExp(' ' + t.ziel + ' zeigen').test(await page.evaluate(() => LA.shell.task.prompt)), 'Ziel im Auftrag');
    const sa = t.optionen.find(o => o.code === 'ZAEHLER_SETZEN_AENDERN');
    await page.click(`.r6-wahl[data-value="${sa.id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['ZAEHLER_SETZEN_AENDERN'], 'Fehlercode: setze statt ändere (oder umgekehrt)');
    await page.click(`.r6-wahl[data-value="${sa.id}"]`);
    await versuche(2)(page);
    await laufFertig(page);
    await page.waitForTimeout(400);
    eq(await zaehlerWerte(page), [t.vor], 'Hilfe 1: Pixel hält vor der Lücke, der Zähler zeigt ' + t.vor);
    ok(new RegExp('zeigt der Zähler „' + t.z + '“ ' + t.vor).test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text mit dem Wert');
    await page.click(`.r6-wahl[data-value="${t.solution}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok && LA.shell.round.last.hint === 1), 'richtig nach Hilfe 1');
    await laufFertig(page);
    eq(await zaehlerWerte(page), [t.ziel], 'nach dem Lauf zeigt der Zähler das Ziel');
  }
  section('Setzen oder ändern? alter Wert → ZAEHLER_ALT');
  {
    const t = await suche(page, 'setzen', 2, 'S', t => t.optionen.some(o => o.code === 'ZAEHLER_ALT'));
    await page.click(`.r6-wahl[data-value="${t.optionen.find(o => o.code === 'ZAEHLER_ALT').id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['ZAEHLER_ALT'], 'Fehlercode');
  }

  section('Punkte zählen beim Einsammeln: Weg liegt fest, Zähler-Blöcke nur durch Antippen dazu');
  {
    const t = await suche(page, 'sammeln', 2, 'S', () => true);
    eq(await page.locator('.r6 .bl-programm .bl-block.is-fest').count(), t.fest.length, 'Bewegungen fest');
    ok(await page.locator('.r6 .gr-ding, .r6 [class*="ding"]').count() >= 2, 'Dinge im Feld');
    // erst am Ende zählen: nicht angenommen, Hilfe 1 hält an, wo Pixel etwas hat, der Zähler aber nicht mitzählt
    const amEnde = t.weg.concat([{ b: 'aendere', z: t.z, n: 1 }]);
    await setze(page, amEnde);
    await page.click('.r6-start');
    await versuche(1)(page);
    await laufFertig(page);
    await page.click('.r6-start');
    await versuche(2)(page);
    const h = await page.evaluate(bl => LA.app.taktFehlerSammeln(LA.shell.task.data, bl), amEnde);
    await laufFertig(page);
    await page.waitForTimeout(400);
    ok(new RegExp(`hat jetzt ${h.punkte} Punkte, der Zähler zeigt ${h.zeigt}`).test(await page.locator('.bubble-text').textContent()), 'Hilfe 1 nennt Punkte und Zähler');
    eq(await zaehlerWerte(page), [h.zeigt], 'Hilfe 1: Zähler hält dort an');
    // richtig legen
    await setze(page, t.weg);
    await lege(page, t.loesung, '0.tue', true);
    eq(await programm(page), t.loesung, 'Zähler-Blöcke an der richtigen Stelle gelegt');
    await page.click('.r6-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
  }
  section('Einsammeln: setze statt ändere → ZAEHLER_SETZEN_AENDERN; Hilfe 2 legt die Lösung');
  {
    const t = await suche(page, 'sammeln', 1, 'S', t => t.loesung.filter(b => b.b === 'aendere').length === 2);
    const falsch = JSON.parse(J(t.loesung).replace(/"b":"aendere"/g, '"b":"setze"'));
    await setze(page, falsch);
    await page.click('.r6-start');
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['ZAEHLER_SETZEN_AENDERN'], 'Fehlercode');
    await laufFertig(page);
    await page.click('.r6-start'); await versuche(2)(page); await laufFertig(page);
    await page.click('.r6-start');
    await wartenAufWeiter(page);
    eq(await programm(page), t.loesung, 'Hilfe 2: Lösung gelegt');
  }

  section('Baue ein Zählprogramm: eine Welt, Zähler unter der Welt');
  {
    const t = await suche(page, 'baue', 1, 'S', () => true);
    eq(await page.locator('.r6-welt').count(), 1, 'eine Welt');
    ok(/von \d+ Blöcken/.test(await page.locator('.r6-leiste .bl-info').textContent()), 'Höchstzahl der Blöcke angezeigt');
    await lege(page, t.loesung);
    eq(await programm(page), t.loesung, 'Programm gelegt');
    await page.click('.r6-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
    await laufFertig(page);
    const schritte = t.loesung.reduce((s, b) => s + (b.b === 'wiederhole' ? b.n : b.b === 'gehe' ? 1 : 0), 0);
    eq(await zaehlerWerte(page), [schritte], 'Zähler zeigt die Schritte');
  }
  section('Baue: drei Welten, „wiederhole bis Rand“, gleiche Feldgröße; eine Runde zu viel → SCHLEIFE_ANZAHL±1');
  {
    const t = await suche(page, 'baue', 3, 'S', () => true);
    eq(await page.locator('.r6-welt').count(), 3, 'drei Welten');
    eq(await page.locator('.r6-welt .r6-anzeige').count(), 3, 'unter jeder Welt ein Zähler');
    await feldRuhig(page);
    const bw = await page.evaluate(() => [...document.querySelectorAll('.r6-welt svg.gr')].map(s => s.getBoundingClientRect().width));
    const f = bw.map((w, i) => w / t.welten[i].b);
    ok(Math.max(...f) / Math.min(...f) < 1.06, 'gleiche Feldgröße in allen Welten (' + f.map(x => x.toFixed(1)).join(', ') + ' px)');
    const r = await page.evaluate(() => { const t = LA.shell.task; return LA.app.modes.baue.check(t, JSON.stringify({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [{ b: 'bis', bed: { t: 'beruehrt', was: 'rand' }, tue: [{ b: 'gehe', n: 1 }, { b: 'setze', z: t.data.soll.z, n: 1 }] }] }] })); });
    eq([r.ok, r.errorCode], [false, 'ZAEHLER_SETZEN_AENDERN'], 'setze in der Schleife: Fehlercode');
    await lege(page, t.loesung);
    eq(await programm(page), t.loesung, 'Programm mit „wiederhole bis“ gelegt');
    await page.click('.r6-start');
    await page.waitForFunction(() => document.querySelectorAll('.r6-welt.is-aktiv').length === 1, null, { timeout: 10000 });
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
    eq(await page.locator('.r6-welt.is-ok').count(), 3, 'alle drei Welten grün');
  }
  section('Baue Stufe 2: eine Runde mehr → SCHLEIFE_ANZAHL±1, Hilfe 1 nennt Soll und Ist');
  {
    const t = await suche(page, 'baue', 2, 'S', t => t.loesung.some(b => b.b === 'wiederhole'));
    const i = t.loesung.findIndex(b => b.b === 'wiederhole');
    const mehr = JSON.parse(J(t.loesung)); mehr[i].n++;
    const r = await page.evaluate(bl => LA.app.modes.baue.check(LA.shell.task, JSON.stringify({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bl }] })), mehr);
    eq(r.ok, false, 'eine Runde mehr: nicht angenommen');
    // Zähler eins zu wenig: Lösung ohne das letzte Zählen
    const weniger = JSON.parse(J(t.loesung));
    weniger.push({ b: 'gehe', n: 0 });
    const zuWenig = t.loesung.map(b => (b.b === 'wiederhole' ? Object.assign({}, b, { tue: [b.tue[0]] }) : b)).concat([{ b: 'setze', z: t.z, n: 1 }]);
    await setze(page, zuWenig);
    await page.click('.r6-start');
    await versuche(1)(page);
    await laufFertig(page);
    await page.click('.r6-start');
    await versuche(2)(page);
    ok(/Der Zähler soll am Ende \d+ zeigen\. Er zeigt 1\./.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1 nennt Soll und Ist');
  }

  section('Lernweg F: erst ein gelöstes Beispiel');
  await page.goto(url('baue', 1, 'F'));
  ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel wird gezeigt');
  await page.locator('.bubble-actions .btn').click();
  ok(await page.evaluate(() => !!LA.shell.task && LA.shell.task.data.art === 'baue'), 'danach die erste Aufgabe');
  await page.goto(url('ende', 1, 'F'));
  ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel (Lesen) wird gezeigt');
  await page.locator('.bubble-actions .btn').click();

  section('Layout in vier Formaten (dazu Handy)');
  for (const [modus, stufe, profil, seed] of [['ende', 3, 'Fuchs', 8], ['ende', 4, 'S', 5], ['setzen', 4, 'Fuchs', 8], ['setzen', 2, 'S', 11],
    ['sammeln', 4, 'Fuchs', 8], ['sammeln', 3, 'S', 3], ['baue', 4, 'Fuchs', 8], ['baue', 2, 'S', 8], ['baue', 3, 'F', 8]]) {
    await page.goto(url(modus, stufe, profil, seed));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    const t = await aufgabe(page);
    if (modus === 'sammeln' || modus === 'baue') {                       // volles Programm: Lösung und so viele Blöcke, wie passen
      const n = await page.evaluate(() => LA.Programm.zaehle(LA.shell.task.data.loesung));
      await setze(page, t.loesung.concat(Array.from({ length: t.max - n }, () => ({ b: 'aendere', z: t.z, n: 1 }))));
    }
    if (modus === 'ende') {                                               // voller Zettel
      for (let k = 0; k < 4; k++) { await page.click('.r6-zeile-du .r6-plus'); await page.click('.bl-overlay .np-key >> text="9"'); await page.click('.bl-overlay .np-key >> text="9"'); await page.click('.bl-overlay .np-key >> text="OK"'); }
      await page.evaluate(() => { const z = LA.shell.task._ui.zettel; for (const v of LA.shell.task.data.zeilen) z.pixel(v); });
    }
    for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(350);
      await feldRuhig(page);
      const issues = await layoutIssues(page);
      if (fmt !== 'handy') ok(!issues.length, `${modus} ${stufe} ${fmt}: ${issues.join('; ')}`);
      const m = await page.evaluate(() => {
        const p = document.querySelector('.r6 .bl-programm'), a = p && p.getBoundingClientRect(), d = LA.shell.task.data;
        const felder = [...document.querySelectorAll('.r6 svg.gr')].map((s, i) => s.getBoundingClientRect().width / (d.welten ? d.welten[i].b : d.welt.b));
        const innen = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 2; };
        return { breit: document.scrollingElement.scrollWidth <= innerWidth + 1, felder,
          unten: Math.max(0, ...[...document.querySelectorAll('.r6 svg.gr, .r6-zettel, .r6-anzeige')].map(s => s.getBoundingClientRect().bottom)),
          wahl: [...document.querySelectorAll('.r6-wahl')].every(innen),
          prog: !p || (p.scrollWidth <= p.clientWidth + 1 && [...p.querySelectorAll('.bl-block')].every(b => { const r = b.getBoundingClientRect(); return r.left >= a.left - 1 && r.right <= a.right + 1 && r.bottom <= a.bottom + 1; })) };
      });
      ok(m.breit, `${modus} ${fmt}: nicht breiter als der Bildschirm`);
      ok(m.wahl, `${modus} ${fmt}: Antworten passen in ihre Knöpfe`);
      if (fmt !== 'handy') ok(m.prog, `${modus} ${fmt}: ganzes Programm ohne Rollen zu sehen`);
      if (m.felder.length) ok(Math.min(...m.felder) >= (modus === 'baue' ? 22 : 30), `${modus} ${fmt}: Felder groß genug (${m.felder.map(Math.round).join(', ')} px)`);
      if (fmt !== 'handy') ok(m.unten <= h + 1, `${modus} ${fmt}: Spielfeld, Zähler und Zettel ganz zu sehen`);
      if (SHOTS && (name === 'Chromium' || process.env.SHOTS_WK)) {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'r6_zaehler'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'r6_zaehler', `${name === 'Chromium' ? '' : 'wk_'}${modus}${stufe}_${fmt}.png`), fullPage: fmt === 'handy' });
      }
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('r6_zaehler', run).catch(e => { console.error(e); process.exit(1); });
