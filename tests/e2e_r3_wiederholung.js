/* E2E-Test der gebauten App r3_wiederholung (Auftrag 8): node tests/e2e_r3_wiederholung.js [--shots] [--webkit]
   Jede Übungsform über die Oberfläche gelöst: Bild antippen, kurzes Programm antippen, langes Programm mit Wiederholung kürzer machen,
   Programm mit Wiederholung (auch in der Wiederholung) durch Antippen legen, Zahl der Wiederholung über den Ziffernblock;
   Malspur und Vorlage; Rückmeldestufen mit Hilfe 1 und 2; Fehlercodes im Protokoll; Lernweg F mit Beispiel;
   Layout in vier Formaten (dazu Handy); kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'r3_wiederholung.html');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { tablet_quer: [1024, 768], tablet_hoch: [768, 1024], laptop: [1366, 768], tafel: [1920, 1080], handy: [390, 844] };
const url = (modus, stufe, profil, seed) => 'file://' + FILE + `?embed=1&lock=1&profil=${profil || 'S'}&modus=${modus}&stufe=${stufe}&runde=3&seed=${seed || 11}`;

/* ---------- Helfer ---------- */
const aufgabe = page => page.evaluate(() => { const t = LA.shell.task, d = t.data;
  return { key: t.key, art: d.art, solution: t.solution, loesung: d.loesung.skripte[0].tue, programm: d.programm ? d.programm.skripte[0].tue : null,
    optionen: d.optionen, striche: d.striche, welt: d.welt, max: t.max, ziel: d.ziel, struktur: d.struktur }; });
const weiter = page => page.locator('.confirm-box .btn').click();
const wartenAufWeiter = page => page.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
const versuche = n => page => page.waitForFunction(k => LA.shell.round.st && LA.shell.round.st.tries === k, n);
const laufFertig = page => page.waitForFunction(() => !LA.shell.task || !LA.shell.task._ui.ip);
const spur = page => page.locator('.r3 .gr-spur-linie').count();
const R = ['oben', 'rechts', 'unten', 'links'];
/** Platz in der Palette: Pfeile oben, rechts, unten, links, dann wiederhole; aus Sicht von Pixel gehe, links, rechts, dann wiederhole. */
const platz = (b, abs) => (b.b === 'wiederhole' ? (abs ? 4 : 3) : b.b === 'gehenach' ? R.indexOf(b.r) : b.b === 'gehe' ? 0 : b.r === 'links' ? 1 : 2);
const grundwert = b => (b.b === 'wiederhole' ? 2 : b.n !== undefined ? 1 : undefined);
/** Programm nur durch Antippen legen: Block in der Palette antippen, dann die Einfügestelle; Zahlen über den Ziffernblock. */
async function lege(page, bl, abs, liste) {
  liste = liste || '0.tue';
  for (let i = 0; i < bl.length; i++) {
    const b = bl[i], pf = liste + '.' + i;
    await page.click(`.r3 .bl-vorlage[data-v="${platz(b, abs)}"]`);
    await page.click(`.r3 .bl-stelle[data-stelle="${pf}"]`);
    if (b.n !== undefined && b.n !== grundwert(b)) {
      await page.click(`[data-key="f:${pf}:n"]`);
      await page.click(`.bl-overlay .np-key >> text="${b.n}"`);
      await page.click('.bl-overlay .np-key >> text="OK"');
    }
    if (b.b === 'wiederhole') await lege(page, b.tue, abs, pf + '.tue');
  }
}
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

async function run(browser, name) {
  const ctx = await newContext(browser, { reducedMotion: 'reduce' });
  const page = await newPage(ctx);
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

  section('Was malt Pixel? Bild antippen, danach malt Pixel');
  await page.goto(url('malt', 2));
  eq(await page.title(), 'Wiederholung', 'Titel');
  {
    const t = await aufgabe(page);
    eq(await page.locator('.r3-wahl').count(), 4, 'vier Bilder');
    eq(await page.locator('.r3-wahl .r3-bild-svg').count(), 4, 'Bilder als Zeichnung');
    eq(await page.locator('.r3 .bl-programm .bl-klammer').count(), 1, 'Programm mit Wiederholung (Klammer) wird gezeigt');
    ok(await page.locator('.r3 .bl-programm .bl-klammer .bl-innen .bl-block').count() >= 2, 'Befehle stehen in der Klammer');
    const kb = await page.locator('.r3 .bl-programm .bl-klammer').boundingBox(), kk = await page.locator('.r3 .bl-programm .bl-klammer > .bl-kopf').boundingBox();
    ok(kb.width > 2 * kk.width && kb.height < 2.2 * kk.height, 'Klammer liegt waagerecht in der Kartenzeile');
    eq(await spur(page), 0, 'vorher ist nichts gemalt');
    const sol = t.optionen.find(o => o.code === null);
    eq(await page.locator(`.r3-wahl[data-value="${sol.id}"] .r3-bild-strich`).count(), t.striche.length, 'das richtige Bild hat so viele Striche wie die Lösung');
    await page.click(`.r3-wahl[data-value="${t.solution}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'richtiges Bild angenommen');
    await laufFertig(page);
    eq(await spur(page), t.striche.length, 'danach malt Pixel das Bild');
  }
  section('Was malt Pixel? Falsches Bild → Fehlercode, Hilfe 1 (eine Runde), Hilfe 2');
  {
    const t = await suche(page, 'malt', 1, 'S', () => true);
    const falsch = t.optionen.find(o => o.code !== null);
    await page.click(`.r3-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), [falsch.code], 'Fehlercode des Bildes: ' + falsch.code);
    await page.click(`.r3-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    await laufFertig(page);
    eq(await spur(page), t.struktur.pre.length + t.struktur.body.filter(b => b.b !== 'drehe').reduce((s, b) => s + (b.n || 1), 0), 'Hilfe 1: Pixel malt die Befehle in der Wiederholung einmal');
    ok(/einmal/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text');
    await page.click(`.r3-wahl[data-value="${falsch.id}"]`);
    await wartenAufWeiter(page);
    eq(await page.locator('.r3-wahl.is-solution').getAttribute('data-value'), t.solution, 'Hilfe 2: richtiges Bild gezeigt');
    await laufFertig(page);
    eq(await spur(page), t.striche.length, 'Hilfe 2: Pixel malt das ganze Bild');
  }

  section('Finde das Muster: kurzes Programm antippen, Fehlercode, Hilfe 1 hebt das Muster hervor');
  {
    const t = await suche(page, 'muster', 2, 'S', () => true);
    eq(await page.locator('.r3 .bl-programm .bl-block').count(), t.programm.length, 'langes Programm ohne Wiederholung');
    eq(await page.locator('.r3-wahl .r3-schleife').count(), 4, 'vier kurze Programme mit Wiederholung');
    const falsch = t.optionen.find(o => o.code !== null);
    await page.click(`.r3-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), [falsch.code], 'Fehlercode: ' + falsch.code);
    await page.click(`.r3-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    await laufFertig(page);
    await page.waitForFunction(() => document.querySelectorAll('.r3 .bl-block.is-aktiv').length > 0);
    const S = t.struktur;
    eq(await page.evaluate(() => [...document.querySelectorAll('.r3 .bl-block.is-aktiv')].map(e => e.dataset.pfad)),
      S.body.map((_, i) => '0.tue.' + (S.pre.length + i)), 'Hilfe 1: die Befehle des Musters leuchten');
    await page.click(`.r3-wahl[data-value="${t.solution}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok && LA.shell.round.last.hint === 1), 'richtig nach Hilfe 1');
  }

  section('Mach es kürzer: alles wegwerfen, mit Wiederholung neu legen (nur Antippen)');
  {
    const t = await suche(page, 'kuerzer', 2, 'S', t => t.loesung.length === 1);
    eq(await page.locator('.r3 .bl-programm .bl-block').count(), t.programm.length, 'langes Programm liegt schon da');
    ok(/Jetzt \d+ Blöcke, Ziel: höchstens \d/.test(await page.locator('.r3-ziel').textContent()), 'Anzeige: Blöcke und Ziel');
    await page.click('.r3 .bl-weg');
    await page.click('.bl-overlay .bl-ja');
    eq(await page.locator('.r3 .bl-programm .bl-block').count(), 0, 'Papierkorb mit Rückfrage');
    await lege(page, t.loesung, true);
    eq((await page.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'Wiederholung mit Zahl und Befehlen gelegt');
    ok(await page.locator('.r3-ziel.is-ok').count() === 1, 'Ziel erreicht');
    await page.click('.r3-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'kürzer: gelöst');
    eq(await spur(page), t.striche.length, 'Pixel malt dasselbe Bild');
  }
  section('Mach es kürzer: unverändert gestartet → „Es geht kürzer“');
  {
    await suche(page, 'kuerzer', 3, 'S', () => true);
    await page.click('.r3-start');
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['SONST'], 'Bild richtig, aber zu lang: kein Wiederholungsfehler (im Protokoll „sonst“)');
    await page.click('.r3-start');
    await versuche(2)(page);
    ok(/kürzer/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Das Bild stimmt, es geht kürzer');
  }

  section('Baue mit Wiederholung: Vorlage, Fehlercode, Hilfe 1 an der Abweichungsstelle, Hilfe 2');
  {
    const t = await suche(page, 'baue', 3, 'S', () => true);
    eq(await page.locator('.r3 .gr-vorlage-linie').count(), t.striche.length, 'Bild gestrichelt vorgezeichnet');
    ok(/von \d+ Blöcken/.test(await page.locator('.r3 .bl-info').textContent()), 'Höchstzahl der Blöcke angezeigt');
    const L = t.loesung.find(b => b.b === 'wiederhole');
    const falsch = t.loesung.map(b => (b === L ? Object.assign({}, b, { n: b.n - 1 }) : b));
    await setze(page, falsch);
    await page.click('.r3-start');
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['SCHLEIFE_ANZAHL±1'], 'einmal zu wenig: SCHLEIFE_ANZAHL±1');
    const ab = await page.evaluate(() => LA.app.abweichung(LA.shell.task, LA.shell.task._ui.ed.programm()));
    await page.click('.r3-start');
    await versuche(2)(page);
    await laufFertig(page);
    eq(await page.evaluate(() => [...document.querySelectorAll('.r3 .bl-block.is-stelle')].map(e => e.dataset.pfad)), [ab.pfad.join('.')], 'Hilfe 1: Befehl markiert (' + ab.grund + ')');
    ok(/fertig|Strich|Rand/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text nennt den Grund');
    await page.click('.r3-start');
    await wartenAufWeiter(page);
    await laufFertig(page);
    eq((await page.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'Hilfe 2: Lösung gelegt');
    eq(await spur(page), t.striche.length, 'Hilfe 2: vorgeführt, Bild gemalt');
  }
  section('Baue: falscher Strich → Hilfe 1 hält Pixel dort an');
  {
    const t = await suche(page, 'baue', 1, 'S', () => true);
    const L = t.loesung.find(b => b.b === 'wiederhole');
    const gegen = { oben: 'unten', unten: 'oben', links: 'rechts', rechts: 'links' };
    const falsch = [Object.assign({}, L, { tue: [L.tue[0], { b: 'gehenach', r: gegen[L.tue[0].r] }].concat(L.tue.slice(1)) })];
    await setze(page, falsch);
    const ab = await page.evaluate(() => LA.app.abweichung(LA.shell.task, LA.shell.task._ui.ed.programm()));
    for (let k = 1; k <= 2; k++) { await page.click('.r3-start'); await versuche(k)(page); }
    await laufFertig(page);
    eq(ab.grund === 'falsch' || ab.grund === 'wand', true, 'Abweichung erkannt: ' + ab.grund);
    eq(await page.evaluate(() => [...document.querySelectorAll('.r3 .bl-block.is-stelle')].map(e => e.dataset.pfad)), [ab.pfad.join('.')], 'Hilfe 1: Befehl in der Wiederholung markiert');
    const n = await page.evaluate(ab => LA.app.verfolge(LA.shell.task.data.welt, LA.shell.task._ui.ed.programm()).filter(x => x.takt <= ab.takt && x.e.t === 'schritt').length, ab);
    eq(await spur(page), n, 'Hilfe 1: Pixel bleibt an der Abweichungsstelle stehen');
  }
  section('Wiederholung in der Wiederholung: nur durch Antippen gelegt');
  {
    const t = await suche(page, 'doppelt', 2, 'Fuchs', () => true);
    await lege(page, t.loesung, true);
    eq((await page.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'Wiederholung in der Wiederholung gelegt');
    eq(await page.locator('.r3 .bl-programm .bl-klammer .bl-klammer').count(), 1, 'Klammer in der Klammer');
    await page.click('.r3-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
    eq(await spur(page), t.striche.length, 'Bild gemalt');
  }
  section('Sicht von Pixel: Wiederholung mit gehen und drehen durch Antippen');
  {
    const t = await suche(page, 'baue', 4, 'S', () => true);
    await lege(page, t.loesung, false);
    await page.click('.r3-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
  }

  section('Lernweg F: erst ein gelöstes Beispiel');
  await page.goto(url('baue', 3, 'F'));
  ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel wird gezeigt');
  ok(await page.locator('.r3 .gr-sicht-vorn').count() === 1, 'Lernweg F: Pfeile aus Sicht von Pixel');
  await page.locator('.bubble-actions .btn').click();
  ok(await page.evaluate(() => !!LA.shell.task && LA.shell.task.data.art === 'baue'), 'danach die erste Aufgabe');

  section('Layout in vier Formaten (dazu Handy)');
  for (const [modus, stufe, profil] of [['malt', 4, 'Fuchs'], ['muster', 4, 'Fuchs'], ['kuerzer', 4, 'Fuchs'], ['baue', 4, 'Fuchs'], ['doppelt', 2, 'Fuchs'], ['baue', 1, 'F']]) {
    await page.goto(url(modus, stufe, profil, 8));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    if (modus === 'baue' && stufe === 4) {                                // volles Programm: so viele Blöcke, wie passen
      const t = await aufgabe(page);
      const voll = t.loesung.concat(Array.from({ length: t.max - (await page.evaluate(() => LA.Programm.zaehle(LA.shell.task.data.loesung))) }, () => ({ b: 'gehe', n: 1 })));
      await setze(page, voll);
      eq(await page.locator('.r3 .bl-programm .bl-block').count(), t.max, modus + ': ' + t.max + ' Blöcke gelegt');
    }
    if (modus === 'doppelt') await setze(page, (await aufgabe(page)).loesung);
    for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(300);
      const issues = await layoutIssues(page);
      if (fmt !== 'handy') ok(!issues.length, `${modus} ${stufe} ${fmt}: ${issues.join('; ')}`);
      const m = await page.evaluate(() => {
        const s = document.querySelector('.r3 svg.gr').getBoundingClientRect(), t = LA.shell.task.data.welt, p = document.querySelector('.r3 .bl-programm'), a = p.getBoundingClientRect();
        return { feld: s.width / t.b, unten: s.bottom, breit: document.scrollingElement.scrollWidth <= innerWidth + 1,
          prog: p.scrollWidth <= p.clientWidth + 1 && [...p.querySelectorAll('.bl-block')].every(b => { const r = b.getBoundingClientRect(); return r.left >= a.left - 1 && r.right <= a.right + 1 && r.bottom <= a.bottom + 1; }) };
      });
      ok(m.breit, `${modus} ${fmt}: nicht breiter als der Bildschirm`);
      if (fmt !== 'handy') ok(m.prog, `${modus} ${fmt}: ganzes Programm ohne Rollen zu sehen`);
      ok(m.feld >= 32, `${modus} ${fmt}: Felder groß genug für Pixel (${Math.round(m.feld)} px)`);
      if (fmt !== 'handy') ok(m.unten <= h + 1, `${modus} ${fmt}: Spielfeld ganz zu sehen`);
      if (SHOTS && name === 'Chromium') {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'r3_wiederholung'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'r3_wiederholung', `${modus}${stufe}_${fmt}.png`), fullPage: fmt === 'handy' });
      }
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('r3_wiederholung', run).catch(e => { console.error(e); process.exit(1); });
