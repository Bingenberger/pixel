/* E2E-Test der gebauten App r4_ereignisse (Auftrag 12): node tests/e2e_r4_ereignisse.js [--shots] [--webkit]
   Jede Übungsform über die Oberfläche gelöst: Wirkung wählen, Ereignis ausprobieren (Figur auf der Bühne antippen, Knopf A/B),
   Feld wählen, wenn zwei Figuren gleichzeitig laufen, Karten in Eingabe/Verarbeitung/Ausgabe legen, Programm mit mehreren
   Ereignissen bauen (Ereignis wählen, Blöcke durch Antippen legen, Zahl über den Ziffernblock); Rückmeldestufen mit Hilfe 1 und 2;
   Fehlercodes im Protokoll; Lernweg F mit Beispiel; Layout in vier Formaten (dazu Handy); kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'r4_ereignisse.html');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { tablet_quer: [1024, 768], tablet_hoch: [768, 1024], laptop: [1366, 768], tafel: [1920, 1080], handy: [390, 844] };
const url = (modus, stufe, profil, seed) => 'file://' + FILE + `?embed=1&lock=1&profil=${profil || 'S'}&modus=${modus}&stufe=${stufe}&runde=3&seed=${seed || 11}`;

/* ---------- Helfer ---------- */
const aufgabe = page => page.evaluate(() => { const t = LA.shell.task, d = t.data;
  return { key: t.key, art: d.art, solution: t.solution, optionen: d.optionen, frage: d.frage, ziel: d.ziel, karten: d.karten, figuren: d.figuren,
    loesung: d.loesung, anfang: d.anfang, auftraege: d.auftraege, wahl: d.wahl, saetze: d.saetze, max: t.max, knoepfe: d.knoepfe, takt: d.takt }; });
const wartenAufWeiter = page => page.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
const versuche = n => page => page.waitForFunction(k => LA.shell.round.st && LA.shell.round.st.tries === k, n);
const fehlercodes = page => page.evaluate(() => LA.shell.round.st.err);
/** Wirkung einer Eingabe nach der Lösung (wie die App sie prüft) */
const wirkung = (page, k) => page.evaluate(k => LA.app.wirkung(LA.shell.task.data, k), k);
/** Warten, bis die Figur auf der Bühne (Ansicht) dort steht */
const stehtBei = (page, fid, x, y) => page.waitForFunction(([fid, x, y]) => { const z = LA.shell.task._ui.ansicht.z.figuren[fid]; return z && z.x === x && z.y === y; }, [fid, x, y], { timeout: 15000 });
/** Figur auf der Bühne antippen: Bildschirmpunkt der Feldmitte */
async function tippeFigur(page, fid, versatz) {
  const p = await page.evaluate(([fid, v]) => {
    const a = LA.shell.task._ui.ansicht, z = a.z.figuren[fid], m = a.svg.getScreenCTM(), pt = a.svg.createSVGPoint();
    pt.x = a.cx(z.x) + (v || 0); pt.y = a.cy(z.y); const q = pt.matrixTransform(m);
    return { x: q.x, y: q.y };
  }, [fid, versatz || 0]);
  await page.mouse.click(p.x, p.y);
}
async function suche(page, modus, stufe, profil, passt) {
  for (let s = 1; s < 120; s++) {
    await page.goto(url(modus, stufe, profil, s));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    const t = await aufgabe(page);
    if (passt(t)) return t;
  }
  throw new Error('keine passende Aufgabe: ' + modus);
}
const R = ['oben', 'rechts', 'unten', 'links'];
/** Platz in der Palette: Pfeile oben, rechts, unten, links, dann die Sätze, dann der Ton */
const platz = (t, b) => (b.b === 'gehenach' ? R.indexOf(b.r) : b.b === 'sage' ? 4 + t.saetze.indexOf(b.text) : 4 + t.saetze.length);
/** Programm bauen nur durch Antippen: Ereignis wählen (wenn verlangt), Blöcke aus der Palette, Zahlen über den Ziffernblock */
async function baue(page, t, skripte) {
  for (let i = 0; i < skripte.length; i++) {
    const s = skripte[i];
    if (t.wahl) {
      await page.click(`.r4 .bl-ereignis.is-wahl-ereignis[data-key="e:${i}"]`);
      await page.click(`.bl-wahl.is-ereignisse .bl-w[data-wert='${JSON.stringify(s.wenn)}']`);
    }
    for (let j = 0; j < s.tue.length; j++) {
      const b = s.tue[j], pf = i + '.tue.' + j;
      await page.click(`.r4 .bl-vorlage[data-v="${platz(t, b)}"]`);
      await page.click(`.r4 .bl-stelle[data-stelle="${pf}"]`);
      if (b.b === 'gehenach' && b.n !== 1) {
        await page.click(`[data-key="f:${pf}:n"]`);
        await page.click(`.bl-overlay .np-key >> text="${b.n}"`);
        await page.click('.bl-overlay .np-key >> text="OK"');
      }
    }
  }
}
/** Vergleich ohne Tonhöhe (die Palette bietet einen Ton; geprüft wird, dass ein Ton erklingt) */
const ohneTon = p => JSON.parse(JSON.stringify(p.skripte).replace(/"ton":"[a-h]'?"/g, '"ton":"c"'));

async function run(browser, name) {
  const ctx = await newContext(browser, { reducedMotion: 'reduce' });
  const page = await newPage(ctx);
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

  section('Was passiert, wenn …? Wirkung wählen, danach wird es vorgeführt');
  await page.goto(url('wasPassiert', 2));
  eq(await page.title(), 'Ereignisse', 'Titel');
  {
    const t = await aufgabe(page);
    ok(await page.locator('.r4-feld .bu').count() === 1, 'Bühne (Ausgabe) zu sehen');
    ok(/Ausgabe/.test(await page.locator('.r4-feld .r4-titel').textContent()) && /Eingabe/.test(await page.locator('.r4-eingabe .r4-titel').textContent())
      && /Verarbeitung/.test(await page.locator('.r4-seite .r4-titel').first().textContent()), 'Eingabe, Verarbeitung, Ausgabe benannt');
    eq(await page.locator('.r4-figprog').count(), t.figuren.length, 'je Figur ein Programm');
    ok(await page.locator('.r4-figprog .bl-ereignis .bl-tk').first().isVisible(), 'Ereignis mit Worten (Kurzform) im Kopf');
    ok(await page.locator('.r4-start').isDisabled(), 'Eingabe gesperrt: erst lesen');
    eq(await page.locator('.r4-wahl').count(), t.optionen.length, t.optionen.length + ' Antworten');
    const w = await wirkung(page, t.frage);
    await page.click(`.r4-wahl[data-value="${t.solution}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'richtige Wirkung angenommen');
    await stehtBei(page, 'f1', w.f1.x, w.f1.y);
    ok(true, 'danach führt die Bühne die Eingabe vor');
  }
  section('Was passiert? Falsche Wirkung → EREIGNIS_FALSCH, Hilfe 1 zeigt die passenden Befehle, Hilfe 2');
  {
    const t = await suche(page, 'wasPassiert', 3, 'S', t => t.optionen.some(o => o.code === 'EREIGNIS_FALSCH') && t.optionen.some(o => o.code === 'kein'));   // es passiert etwas
    const falsch = t.optionen.find(o => o.code === 'EREIGNIS_FALSCH');
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await fehlercodes(page), ['EREIGNIS_FALSCH'], 'Fehlercode EREIGNIS_FALSCH');
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    ok(await page.locator('.r4-figprog .bl-block.is-aktiv').count() > 0, 'Hilfe 1: die Befehle unter dem passenden Ereignis leuchten');
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await wartenAufWeiter(page);
    eq(await page.locator('.r4-wahl.is-solution').getAttribute('data-value'), t.solution, 'Hilfe 2: richtige Antwort gezeigt');
  }

  section('Welches Ereignis startet das? Ereignisse verdeckt, ausprobieren: Figur antippen und Knopf drücken');
  {
    const t = await suche(page, 'welches', 3, 'S', t => t.ziel.startsWith('tipp:') && t.knoepfe);
    const fid = t.ziel.slice(5);
    eq(await page.locator('.r4-figprog .bl-ereignis.is-verdeckt').count(), t.figuren.reduce((n, f) => n + f.programm.skripte.length, 0), 'alle Ereignisse verdeckt');
    ok(!(await page.locator('.r4-start').isDisabled()), 'Eingabe frei: ausprobieren');
    const wk = await wirkung(page, 'knopf:A');
    await page.click('.r4-knopf-A');
    for (const f of t.figuren) await stehtBei(page, f.id, wk[f.id].x, wk[f.id].y);
    ok(true, 'Knopf A: die Figuren bewegen sich wie im Programm');
    await page.click('.r4-anfang');
    for (const f of t.figuren) await stehtBei(page, f.id, f.start.x, f.start.y);
    ok(true, 'Zurück auf Anfang');
    const wt = await wirkung(page, t.ziel);
    await tippeFigur(page, fid, 18);                                     // knapp neben der Mitte: Tippfläche großzügig
    for (const f of t.figuren) await stehtBei(page, f.id, wt[f.id].x, wt[f.id].y);
    ok(true, 'Figur auf der Bühne angetippt: ihr Programmteil läuft');
    const falsch = t.optionen.find(o => o.id !== t.ziel);
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await fehlercodes(page), ['EREIGNIS_FALSCH'], 'falsches Ereignis: EREIGNIS_FALSCH');
    ok(!(await page.locator('.r4-start').isDisabled()), 'nach der falschen Antwort wieder ausprobieren');
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await wartenAufWeiter(page);
    eq(await page.locator('.r4-figprog .bl-ereignis.is-verdeckt').count(), 0, 'Hilfe 2: Ereignisse aufgedeckt');
  }
  section('Welches Ereignis? Richtig nach dem Ausprobieren');
  {
    const t = await suche(page, 'welches', 2, 'S', t => t.ziel.startsWith('knopf:'));
    await page.click('.r4-knopf-' + t.ziel.slice(6));
    await page.click(`.r4-wahl[data-value="${t.ziel}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
  }

  section('Zwei Figuren, zwei Programme: Feld wählen, GLEICHZEITIG, Hilfe 1 hält nach dem Takt an');
  {
    const t = await suche(page, 'gleichzeitig', 2, 'S', t => t.optionen.some(o => o.code === 'GLEICHZEITIG'));
    eq(await page.locator('.r4 .bu-zeichen-feld').count(), t.optionen.length, 'Antwortfelder auf der Bühne mit Buchstaben');
    eq(await page.locator('.r4-figprog').count(), 2, 'zwei Programme');
    const falsch = t.optionen.find(o => o.code === 'GLEICHZEITIG');
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await fehlercodes(page), ['GLEICHZEITIG'], 'Fehlercode GLEICHZEITIG (nacheinander gedacht)');
    await page.click(`.r4-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    const sol = t.optionen.find(o => o.code === null);
    await page.waitForFunction(() => document.querySelectorAll('.r4 .bu-marke, .r4 [class*="marke"]').length > 0, null, { timeout: 15000 });
    const gefragt = await page.evaluate(() => LA.shell.task.data.gefragt);
    await stehtBei(page, gefragt, sol.x, sol.y);
    ok(true, 'Hilfe 1: Lauf hält nach dem Takt an, die Figur steht auf dem richtigen Feld');
    await page.click(`.r4-wahl[data-value="${sol.id}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok && LA.shell.round.last.hint === 1), 'richtig nach Hilfe 1');
  }

  section('Eingabe, Verarbeitung, Ausgabe: Karte antippen, dann den Kasten');
  {
    const t = await suche(page, 'eva', 3, 'S', () => true);
    eq(await page.locator('.r4-karte').count(), t.karten.length, t.karten.length + ' Karten');
    ok(await page.locator('.r4-fertig').isDisabled(), 'Fertig erst, wenn alle Karten liegen');
    const tausch = { e: 'v', v: 'e', a: 'a' };
    for (const k of t.karten) { await page.click(`.r4-karte[data-id="${k.id}"]`); await page.click(`.r4-kasten-kopf[data-art="${tausch[k.art]}"]`); }
    eq(await page.locator('.r4-kasten-a .r4-karte').count(), t.karten.filter(k => k.art === 'a').length, 'Karten liegen im Kasten');
    await page.click('.r4-fertig');
    await versuche(1)(page);
    eq(await page.locator('.r4-vorrat .r4-karte').count(), t.karten.filter(k => k.art !== 'a').length, 'falsch gelegte Karten kommen zurück');
    for (const k of t.karten.filter(k => k.art !== 'a')) { await page.click(`.r4-karte[data-id="${k.id}"]`); await page.click(`.r4-kasten-kopf[data-art="${k.art}"]`); }
    await page.click('.r4-fertig');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
  }

  section('Baue: Ereignis wählen, Blöcke antippen, live ausprobieren, Fertig');
  {
    const t = await suche(page, 'baue', 3, 'S', t => t.loesung.skripte.some(s => s.tue.some(b => b.n > 1)) && t.loesung.skripte.some(s => s.wenn.typ === 'angetippt'));
    eq(await page.locator('.r4 .bl-ereignis.is-wahl-ereignis').count(), t.anfang.skripte.length, 'Ereignisse zum Wählen');
    ok(/von \d+ Blöcken/.test(await page.locator('.r4 .bl-info').textContent()), 'Höchstzahl der Blöcke angezeigt');
    ok(await page.locator('.r4-fertig').isDisabled(), 'Fertig erst mit Blöcken');
    await baue(page, t, t.loesung.skripte);
    eq(ohneTon(await page.evaluate(() => LA.shell.task._ui.ed.f1.programm())), ohneTon(t.loesung), 'Programm mit Ereignissen gelegt');
    const i = t.loesung.skripte.findIndex(s => s.wenn.typ === 'angetippt');
    const w = await wirkung(page, 'tipp:f1');
    await tippeFigur(page, 'f1');
    await stehtBei(page, 'f1', w.f1.x, w.f1.y);
    ok(i >= 0, 'Pixel angetippt: das eigene Programm läuft live');
    await page.click('.r4-fertig');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gebaut und gelöst');
  }
  section('Baue: Ereignisse vertauscht → EREIGNIS_FALSCH; Teil fehlt → COMPUTER_VERSTEHT; Hilfe 1 und 2');
  {
    const t = await suche(page, 'baue', 2, 'S', t => t.loesung.skripte.length === 2);
    const tausch = t.loesung.skripte.map((s, i, a) => ({ wenn: s.wenn, tue: a[1 - i].tue }));
    await baue(page, t, tausch);
    await page.click('.r4-fertig');
    await versuche(1)(page);
    eq(await fehlercodes(page), ['EREIGNIS_FALSCH'], 'vertauscht: EREIGNIS_FALSCH');
    await page.evaluate(() => { const ui = LA.shell.task._ui, d = LA.shell.task.data; ui.ed.f1.set({ v: 1, skripte: [d.loesung.skripte[0], { wenn: d.loesung.skripte[1].wenn, tue: [] }] }); ui.zustand(); });
    await page.click('.r4-fertig');
    await versuche(2)(page);
    eq(await fehlercodes(page), ['EREIGNIS_FALSCH', 'COMPUTER_VERSTEHT'], 'ein Teil fehlt: COMPUTER_VERSTEHT');
    ok(/Schau, was passiert/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1 nennt die Eingabe, die nicht stimmt');
    await page.click('.r4-fertig');
    await wartenAufWeiter(page);
    eq(ohneTon(await page.evaluate(() => LA.shell.task._ui.ed.f1.programm())), ohneTon(t.loesung), 'Hilfe 2: Lösung gelegt');
  }

  section('Lernweg F: erst ein gelöstes Beispiel');
  await page.goto(url('baue', 2, 'F'));
  ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel wird gezeigt');
  await page.locator('.bubble-actions .btn').click();
  ok(await page.evaluate(() => !!LA.shell.task && LA.shell.task.data.art === 'baue'), 'danach die erste Aufgabe');

  section('Layout in vier Formaten (dazu Handy)');
  for (const [modus, stufe, profil, seed] of [['wasPassiert', 4, 'Fuchs', 1], ['wasPassiert', 3, 'Fuchs', 2], ['welches', 4, 'Fuchs', 8], ['gleichzeitig', 4, 'Fuchs', 8],
    ['eva', 4, 'S', 8], ['eva', 3, 'Fuchs', 8], ['baue', 4, 'S', 1], ['baue', 4, 'Fuchs', 8], ['baue', 1, 'F', 8]]) {
    await page.goto(url(modus, stufe, profil, seed));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    if (modus === 'baue' && stufe === 4) {                                // volles Programm: Lösung gelegt
      await page.evaluate(() => { const ui = LA.shell.task._ui; ui.ed.f1.set(LA.shell.task.data.loesung); ui.zustand(); });
    }
    for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(400);
      const issues = await layoutIssues(page);
      if (fmt !== 'handy') ok(!issues.length, `${modus} ${stufe} ${fmt}: ${issues.join('; ')}`);
      const m = await page.evaluate(() => {
        const s = document.querySelector('.r4 svg'), weg = [];
        for (const e of document.querySelectorAll('.r4-seite, .r4-kasten, .r4-vorrat')) if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) weg.push(e.className.split(' ')[0]);
        const r = s && s.getBoundingClientRect();
        return { feld: r ? r.width / 8 : 99, unten: r ? r.bottom : 0, breit: document.scrollingElement.scrollWidth <= innerWidth + 1, weg };
      });
      ok(m.breit, `${modus} ${fmt}: nicht breiter als der Bildschirm`);
      if (fmt !== 'handy') eq(m.weg, [], `${modus} ${stufe} ${fmt}: Programm und Karten ganz zu sehen, ohne Rollen`);
      if (modus !== 'eva') ok(m.feld >= 17, `${modus} ${fmt}: Bühnenfelder (${Math.round(m.feld)} px)`);
      if (fmt !== 'handy' && modus !== 'eva') ok(m.unten <= h + 1, `${modus} ${fmt}: Bühne ganz zu sehen`);
      if (SHOTS && name === 'Chromium') {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'r4_ereignisse'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'r4_ereignisse', `${modus}${stufe}${profil}_${fmt}.png`), fullPage: fmt === 'handy' });
      }
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('r4_ereignisse', run).catch(e => { console.error(e); process.exit(1); });
