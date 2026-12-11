/* E2E-Test der gebauten App r2_fehlersuche (Auftrag 7): node tests/e2e_r2_fehlersuche.js [--shots] [--webkit]
   Jede Übungsform über die Oberfläche gelöst: Antwort antippen, Befehl antippen (auch Tastatur), Programm reparieren
   (Befehl wegwerfen, Zahl ändern, neu legen); Rückmeldestufen mit Hilfe 1 und 2; Fehlercodes im Protokoll; Lernweg F mit Beispiel;
   Layout in vier Formaten (dazu Handy); kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'r2_fehlersuche.html');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { tablet_quer: [1024, 768], tablet_hoch: [768, 1024], laptop: [1366, 768], tafel: [1920, 1080], handy: [390, 844] };
const url = (modus, stufe, profil, seed) => 'file://' + FILE + `?embed=1&lock=1&profil=${profil || 'S'}&modus=${modus}&stufe=${stufe}&runde=3&seed=${seed || 11}`;

/* ---------- Helfer ---------- */
const aufgabe = page => page.evaluate(() => { const t = LA.shell.task, d = t.data;
  return { key: t.key, art: d.art, solution: t.solution, loesung: d.loesung.skripte[0].tue, programm: d.programm.skripte[0].tue, fehler: d.fehler, wahr: d.wahr, stellen: d.stellen, welt: d.welt, ziel: d.welt.ziele[0] }; });
const weiter = page => page.locator('.confirm-box .btn').click();
const wartenAufWeiter = page => page.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
const versuche = n => page => page.waitForFunction(k => LA.shell.round.st && LA.shell.round.st.tries === k, n);
const figur = page => page.evaluate(() => { const f = document.querySelector('.r2 .gr-figur'); return [+f.dataset.x, +f.dataset.y]; });
const laufFertig = page => page.waitForFunction(() => !LA.shell.task || !LA.shell.task._ui.ip);
const platz = b => (b.b === 'gehenach' ? ['oben', 'rechts', 'unten', 'links'].indexOf(b.r) : b.b === 'gehe' ? 0 : b.r === 'links' ? 1 : 2);
const ende = '.bl-skript[data-skript="0"] > .bl-liste > .bl-stelle:last-child';
/** Block in der Hand auf eine freie Stelle der Palette fallen lassen (wegwerfen). */
async function wegwerfen(page) {
  const b = await page.locator('.r2 .bl-palette').boundingBox();
  await page.mouse.click(b.x + b.width - 12, b.y + b.height / 2);
}
/** Seite mit einer Aufgabe öffnen, die passt (Fehlerart o. Ä.): Startwerte durchprobieren. */
async function suche(page, modus, stufe, profil, passt) {
  for (let s = 1; s < 80; s++) {
    await page.goto(url(modus, stufe, profil, s));
    const t = await aufgabe(page);
    if (passt(t)) return t;
  }
  throw new Error('keine passende Aufgabe: ' + modus);
}

async function run(browser, name) {
  const ctx = await newContext(browser, { reducedMotion: 'reduce' });
  const page = await newPage(ctx);
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

  section('Läuft das Programm zum Ziel? Antwort antippen, Lauf danach');
  await page.goto(url('laeuft', 1));
  eq(await page.title(), 'Fehler suchen', 'Titel');
  {
    let t = await aufgabe(page);
    eq(await page.locator('.r2-antwort').count(), 4, 'vier Antworten');
    eq(await page.locator('.r2 .bl-programm .bl-block').count(), t.programm.length, 'Programm wird gezeigt (nur lesen)');
    eq(await page.locator('.r2 .gr-ziel').count(), 1, 'Stern auf dem Spielfeld');
    await page.click(`.r2-antwort[data-value="${t.wahr[0]}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'richtige Antwort angenommen');
    await laufFertig(page);
    const f = await page.evaluate(() => { const t = LA.shell.task; const f = LA.app.fahre(t.data.welt, t.data.programm.skripte[0].tue); return [f.x, f.y]; });
    eq(await figur(page), f, 'danach läuft das Programm vor');
  }
  section('Läuft: Fehler übersehen → Fehlercode, Hilfe 1 und 2');
  {
    const t = await suche(page, 'laeuft', 2, 'S', t => t.fehler.length === 1);
    await page.click('.r2-antwort[data-value="ja"]');
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), [t.fehler[0].code], 'Fehlercode der eingebauten Art: ' + t.fehler[0].code);
    eq(await page.locator('.r2-antwort.fb-again').count(), 1, 'gewählte Antwort markiert');
    await page.click('.r2-antwort[data-value="ja"]');
    await versuche(2)(page);
    await laufFertig(page);
    const n = Math.max(1, Math.floor(t.programm.length / 2));
    const teil = await page.evaluate(n => { const t = LA.shell.task; const f = LA.app.fahre(t.data.welt, t.data.programm.skripte[0].tue.slice(0, n)); return [f.x, f.y]; }, n);
    eq(await figur(page), teil, 'Hilfe 1: Pixel geht die erste Hälfte');
    ok(/ersten|Befehl/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text');
    await page.click('.r2-antwort[data-value="ja"]');
    await wartenAufWeiter(page);
    eq(await page.locator('.r2-antwort.is-solution').count(), t.wahr.length, 'Hilfe 2: zutreffende Antworten gezeigt');
  }

  section('Zeige den Befehl: antippen, Fehlercode, Hilfe 1 (Weg), Tastatur');
  {
    let t = await suche(page, 'zeigen', 3, 'S', t => t.stellen.length < t.programm.length - 1);
    ok(await page.locator('.r2 .bl-programm .bl-block[role="button"]').count() === t.programm.length, 'Befehle sind antippbar');
    const falsch = t.programm.map((_, i) => i).filter(i => !t.stellen.includes(i));
    await page.click(`.r2 .bl-programm .bl-block[data-pfad="0.tue.${falsch[0]}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), [t.fehler[0].code], 'falscher Befehl: Fehlercode ' + t.fehler[0].code);
    await page.click(`.r2 .bl-programm .bl-block[data-pfad="0.tue.${falsch[0]}"]`);
    await versuche(2)(page);
    ok(await page.locator('.r2 .gr-pfad-linie').count() === 1, 'Hilfe 1: richtiger Weg eingezeichnet');
    eq(await page.locator('.r2 .bl-block.is-stelle').count(), 0, 'Hilfe 1: keine Markierung im Programm');
    await page.click(`.r2 .bl-programm .bl-block[data-pfad="0.tue.${t.stellen[0]}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok && LA.shell.round.last.hint === 1), 'richtiger Befehl nach Hilfe 1');
    eq(await page.locator('.r2 .bl-block.is-wahl').getAttribute('data-pfad'), '0.tue.' + t.stellen[0], 'gewählter Befehl hervorgehoben');
    await weiter(page);
    t = await aufgabe(page);
    await page.focus(`.r2 .bl-programm .bl-block[tabindex="0"]`);
    for (let i = 0; i < t.stellen[0]; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'Tastatur: Befehl mit Pfeiltasten und Eingabetaste gewählt');
  }
  section('Zeige: Hilfe 2 markiert den Befehl und nennt die Fehlerart');
  {
    const t = await suche(page, 'zeigen', 1, 'S', t => t.stellen.length < t.programm.length);
    const falsch = t.programm.map((_, i) => i).filter(i => !t.stellen.includes(i))[0];
    for (let k = 1; k <= 3; k++) { await page.click(`.r2 .bl-programm .bl-block[data-pfad="0.tue.${falsch}"]`); if (k < 3) await versuche(k)(page); }
    await wartenAufWeiter(page);
    eq(await page.locator('.r2 .bl-block.is-stelle').getAttribute('data-pfad'), '0.tue.' + t.fehler[0].index, 'Hilfe 2: eingebauter Fehler markiert');
    ok(/stimmt nicht|zu viel|falsch|vertauscht|Zahl/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 2: Fehlerart genannt');
    await laufFertig(page);
    eq(await figur(page), t.ziel, 'Hilfe 2: richtiger Weg vorgeführt, Pixel am Stern');
  }

  section('Repariere: Befehl wegwerfen, Start, Pixel am Stern');
  {
    const t = await suche(page, 'reparieren', 1, 'S', t => t.fehler[0].art === 'zuviel');
    eq(await page.locator('.r2 .bl-programm .bl-block').count(), t.programm.length, 'fehlerhaftes Programm liegt schon da');
    await page.click(`.r2 .bl-programm .bl-block[data-pfad="0.tue.${t.fehler[0].index}"]`);
    await wegwerfen(page);
    eq((await page.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'überzähliger Befehl weggeworfen');
    await page.click('.r2-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'repariert: gelöst');
    eq(await figur(page), t.ziel, 'Pixel am Stern');
  }
  section('Repariere: Zahl auf der Karte ändern');
  {
    const t = await suche(page, 'reparieren', 2, 'S', t => t.fehler[0].art === 'zahl');
    const i = t.fehler[0].index;
    ok(await page.locator('.r2 .bl-programm button.bl-feld[data-feld="n"]').count() === t.programm.length, 'Zahlen der Karten sind änderbar');
    eq(await page.locator('.r2 .bl-programm button.bl-feld[data-feld="r"]').count(), 0, 'Richtungen sind fest');
    await page.click(`[data-key="f:0.tue.${i}:n"]`);
    await page.click(`.bl-overlay .np-key >> text="${t.loesung[i].n}"`);
    await page.click('.bl-overlay .np-key >> text="OK"');
    await page.click('.r2-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'Zahl geändert: gelöst');
  }
  section('Repariere: Rückmeldestufen, Fehlercode, Hilfe 1 an der Abweichungsstelle, Hilfe 2');
  {
    const t = await suche(page, 'reparieren', 3, 'S', t => true);
    await page.click('.r2-start');
    await versuche(1)(page);
    const code = await page.evaluate(() => LA.shell.round.st.err);
    ok(code.length === 1 && /BEFEHL|REIHENFOLGE|ZAEHLEN/.test(code[0]), 'unverändert gestartet: Fehlercode ' + code);
    const ab = await page.evaluate(() => LA.app.abweichung(LA.shell.task, LA.shell.task._ui.ed.programm()));
    await page.click('.r2-start');
    await versuche(2)(page);
    await laufFertig(page);
    eq(await page.evaluate(() => [...document.querySelectorAll('.r2 .bl-block.is-stelle')].map(e => e.dataset.pfad)), ['0.tue.' + ab.index], 'Hilfe 1: Befehl an der Abweichungsstelle markiert');
    ok(/stößt|näher|Stern/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text nennt den Grund (' + ab.grund + ')');
    await page.click('.r2-start');
    await wartenAufWeiter(page);
    await laufFertig(page);
    eq((await page.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'Hilfe 2: Lösung gelegt');
    eq(await figur(page), t.ziel, 'Hilfe 2: vorgeführt, Pixel am Stern');
  }
  section('Zwei Fehler: neu legen');
  {
    const t = await suche(page, 'zwei', 1, 'Fuchs', t => true);
    await page.click('.r2-start');
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['SONST'], 'zwei Fehler: kein einzelner Fehlercode (im Protokoll „sonst“)');
    // alles wegwerfen und die Lösung neu legen
    for (let k = t.programm.length - 1; k >= 0; k--) { await page.click(`.r2 .bl-programm .bl-block[data-pfad="0.tue.${k}"]`); await wegwerfen(page); }
    for (const b of t.loesung) { await page.click(`.r2 .bl-vorlage[data-v="${platz(b)}"]`); await page.click(ende); }
    await page.click('.r2-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'neu gelegt: gelöst');
  }

  section('Lernweg F: erst ein gelöstes Beispiel');
  await page.goto(url('reparieren', 3, 'F'));
  ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel wird gezeigt');
  ok(await page.locator('.r2 .gr-sicht-vorn').count() === 1, 'Lernweg F: Pfeile aus Sicht von Pixel');
  await page.locator('.bubble-actions .btn').click();
  ok(await page.evaluate(() => !!LA.shell.task && LA.shell.task.data.art === 'reparieren'), 'danach die erste Aufgabe');

  section('Layout in vier Formaten (dazu Handy)');
  for (const [modus, stufe, profil] of [['laeuft', 4, 'Fuchs'], ['zeigen', 4, 'Fuchs'], ['reparieren', 4, 'Fuchs'], ['zwei', 2, 'Fuchs'], ['reparieren', 1, 'F']]) {
    await page.goto(url(modus, stufe, profil, 8));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    if (modus === 'reparieren' && stufe === 4) {                       // volles Programm: eine Zeile, Karten mit Zahl
      const max = await page.evaluate(() => LA.shell.task.max), t = await aufgabe(page);
      for (let k = t.programm.length; k < max; k++) { await page.click(`.r2 .bl-vorlage[data-v="1"]`); await page.click(ende); }
      eq(await page.locator('.r2 .bl-programm .bl-block').count(), max, modus + ': ' + max + ' Blöcke gelegt');
    }
    for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(300);
      const issues = await layoutIssues(page);
      if (fmt !== 'handy') ok(!issues.length, `${modus} ${stufe} ${fmt}: ${issues.join('; ')}`);
      const m = await page.evaluate(() => {
        const s = document.querySelector('.r2 svg.gr').getBoundingClientRect(), t = LA.shell.task.data.welt, p = document.querySelector('.r2 .bl-programm'), a = p.getBoundingClientRect();
        return { feld: s.width / t.b, unten: s.bottom, breit: document.scrollingElement.scrollWidth <= innerWidth + 1,
          prog: p.scrollWidth <= p.clientWidth + 1 && [...p.querySelectorAll('.bl-block')].every(b => { const r = b.getBoundingClientRect(); return r.left >= a.left - 1 && r.right <= a.right + 1 && r.bottom <= a.bottom + 1; }) };
      });
      ok(m.breit, `${modus} ${fmt}: nicht breiter als der Bildschirm`);
      if (fmt !== 'handy' || modus === 'laeuft' || modus === 'zeigen') ok(m.prog, `${modus} ${fmt}: ganzes Programm ohne Rollen zu sehen`);   // Handy: die Programmzeile beim Reparieren rollt
      ok(m.feld >= 37, `${modus} ${fmt}: Felder groß genug für Pixel (${Math.round(m.feld)} px)`);
      if (fmt !== 'handy') ok(m.unten <= h + 1, `${modus} ${fmt}: Spielfeld ganz zu sehen`);
      if (SHOTS && name === 'Chromium') {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'r2_fehlersuche'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'r2_fehlersuche', `${modus}${stufe}_${fmt}.png`), fullPage: fmt === 'handy' });
      }
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('r2_fehlersuche', run).catch(e => { console.error(e); process.exit(1); });
