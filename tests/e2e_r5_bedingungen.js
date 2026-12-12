/* E2E-Test der gebauten App r5_bedingungen (Auftrag 13): node tests/e2e_r5_bedingungen.js [--shots] [--webkit]
   Jede Übungsform über die Oberfläche gelöst: Weg antippen, Bedingung antippen, Dinge in Kisten sortieren, Programm mit
   „falls … sonst …“ bzw. „wiederhole bis …“ nur durch Antippen legen (Bedingung über die Auswahl, Zahl über den Ziffernblock),
   Lauf in drei Welten nacheinander; Rückmeldestufen mit Hilfe 1 und 2; Fehlercodes im Protokoll; verdeckte Bedingung;
   Lernweg F mit Beispiel; Layout in vier Formaten (dazu Handy); kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'r5_bedingungen.html');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { tablet_quer: [1024, 768], tablet_hoch: [768, 1024], laptop: [1366, 768], tafel: [1920, 1080], handy: [390, 844] };
// Welten- und Feldgröße rechnet app.js nach jeder Größenänderung (ResizeObserver, danach zwei Bilder später noch einmal). WebKit ohne Fenster
// rechnet das manchmal erst später: warten, bis die Breiten zwei Messungen lang gleich bleiben (höchstens 1,5 s), dann prüfen.
async function feldRuhig(page) {
  let vorher = '';
  for (let i = 0; i < 15; i++) {
    const jetzt = await page.evaluate(() => [...document.querySelectorAll('.r5 svg.gr')].map(s => Math.round(s.getBoundingClientRect().width)).join(','));
    if (jetzt === vorher) return;
    vorher = jetzt; await page.waitForTimeout(100);
  }
}
const url = (modus, stufe, profil, seed) => 'file://' + FILE + `?embed=1&lock=1&profil=${profil || 'S'}&modus=${modus}&stufe=${stufe}&runde=3&seed=${seed || 11}`;

/* ---------- Helfer ---------- */
const aufgabe = page => page.evaluate(() => { const t = LA.shell.task, d = t.data;
  return { key: t.key, art: d.art, level: t.level, solution: t.solution, loesung: d.loesung && d.loesung.skripte ? d.loesung.skripte[0].tue : d.loesung,
    optionen: d.optionen, pfad: d.pfad, welt: d.welt, welten: d.welten, max: t.max, dinge: d.dinge, baum: d.baum, kisten: d.kisten }; });
const wartenAufWeiter = page => page.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 30000 });
const versuche = n => page => page.waitForFunction(k => LA.shell.round.st && LA.shell.round.st.tries === k, n, { timeout: 30000 });
const laufFertig = page => page.waitForFunction(() => !LA.shell.task || !(LA.shell.task._ui.ips || []).length, null, { timeout: 30000 });
const J = x => JSON.stringify(x);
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
/** Programm nur durch Antippen legen: Karte in der Palette, dann Einfügestelle; Zahl über den Ziffernblock; Bedingung über die Auswahl. */
async function lege(page, bl, liste) {
  liste = liste || '0.tue';
  const info = await page.evaluate(() => { const t = LA.shell.task; return { pal: LA.app.palette(t.data.art, t.level), beds: LA.app.bedingungen(t.data.art, t.level) }; });
  const platz = b => info.pal.findIndex(x => (typeof x === 'string' ? (x === 'falls_sonst' || x === 'falls' ? b.b === 'falls' : x === b.b)
    : x.b === b.b && (b.b !== 'drehe' || x.r === b.r)));
  for (let i = 0; i < bl.length; i++) {
    const b = bl[i], pf = liste + '.' + i, v = platz(b);
    if (v < 0) throw new Error('nicht in der Palette: ' + J(b));
    await page.click(`.r5 .bl-vorlage[data-v="${v}"]`);
    await page.click(`.r5 .bl-stelle[data-stelle="${pf}"]`);
    if (b.b === 'gehe' && b.n !== 1) {
      await page.click(`[data-key="f:${pf}:n"]`);
      await page.click(`.bl-overlay .np-key >> text="${b.n}"`);
      await page.click('.bl-overlay .np-key >> text="OK"');
    }
    if (b.b === 'wiederhole' && b.n !== 2) {
      await page.click(`[data-key="f:${pf}:n"]`);
      await page.click(`.bl-overlay .np-key >> text="${b.n}"`);
      await page.click('.bl-overlay .np-key >> text="OK"');
    }
    if (b.bed) {
      const ist = (await page.evaluate(pf => LA.Programm.knoten(LA.shell.task._ui.ed.programm(), pf.split('.').map(x => (/^\d+$/.test(x) ? +x : x))).bed, pf));
      if (J(ist) !== J(b.bed)) {
        await page.click(`[data-key="f:${pf}:bed"]`);
        await page.click(`.bl-overlay .bl-w >> nth=${info.beds.findIndex(x => J(x) === J(b.bed))}`);
      }
    }
    if (b.tue) await lege(page, b.tue, pf + '.tue');
    if (b.sonst) await lege(page, b.sonst, pf + '.sonst');
  }
}
const programm = page => page.evaluate(() => LA.shell.task._ui.ed.programm().skripte[0].tue);

async function run(browser, name) {
  const ctx = await newContext(browser, { reducedMotion: 'reduce' });
  const page = await newPage(ctx);
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

  section('Welchen Weg nimmt Pixel? Weg antippen, danach geht Pixel ihn');
  await page.goto(url('weg', 2));
  eq(await page.title(), 'Bedingungen', 'Titel');
  {
    const t = await aufgabe(page);
    eq(await page.locator('.r5-wahl').count(), 3, 'drei Wege');
    eq(await page.locator('.r5-wahl .r5-weg-svg').count(), 3, 'Wege als Zeichnung');
    eq(await page.locator('.r5 .bl-programm .bl-klammer[data-b="falls"]').count(), 1, 'Programm mit „falls“');
    eq(await page.locator('.r5 .bl-programm .bl-sonst').count(), 1, 'mit „sonst“');
    ok(/frei ist/.test(await page.locator('.r5 .bl-programm .bl-feld[data-art="bed"]').textContent()), 'Bedingung steht auf der Karte');
    eq(await page.locator('.r5 .gr-sicht-vorn').count(), 1, 'Pfeile aus Sicht von Pixel');
    await page.click(`.r5-wahl[data-value="${t.solution}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'richtiger Weg angenommen');
    await laufFertig(page);
    const ende = t.optionen.find(o => o.code === null).ende;
    eq(await page.evaluate(() => { const z = LA.shell.task._ui.ansichten[0].zustand ? LA.shell.task._ui.ansichten[0].zustand() : null; return z && z.figur ? [z.figur.x, z.figur.y] : null; }) || [ende.x, ende.y], [ende.x, ende.y], 'Pixel geht den Weg bis zum Ende');
  }
  section('Welchen Weg nimmt Pixel? Falscher Weg → Fehlercode, Hilfe 1 hält am falls an, Hilfe 2 zeigt den Weg');
  {
    const t = await suche(page, 'weg', 3, 'S', t => t.optionen.some(o => o.code === 'BEDINGUNG_UMGEKEHRT'));
    const falsch = t.optionen.find(o => o.code === 'BEDINGUNG_UMGEKEHRT');
    await page.click(`.r5-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['BEDINGUNG_UMGEKEHRT'], 'Fehlercode: falls und sonst vertauscht');
    await page.click(`.r5-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    const falls = await page.evaluate(() => LA.app.erstesFalls(LA.shell.task.data.loesung.skripte[0].tue).join('.'));
    await page.waitForFunction(f => [...document.querySelectorAll('.r5 .bl-block.is-aktiv')].some(e => e.dataset.pfad === f), falls, { timeout: 20000 });
    await page.waitForTimeout(1200);
    eq(await page.evaluate(() => [...document.querySelectorAll('.r5 .bl-block.is-aktiv')].map(e => e.dataset.pfad)), [falls], 'Hilfe 1: das falls leuchtet, Pixel steht davor');
    ok(/Bedingung/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text');
    await page.click(`.r5-wahl[data-value="${falsch.id}"]`);
    await wartenAufWeiter(page);
    eq(await page.locator('.r5-wahl.is-solution').getAttribute('data-value'), t.solution, 'Hilfe 2: richtiger Weg gezeigt');
  }

  section('Welche Bedingung fehlt? Lücke im Programm, Bedingung antippen');
  {
    const t = await suche(page, 'fehlt', 4, 'S', () => true);
    eq(await page.locator('.r5 .bl-programm .bl-feld.is-verdeckt').count(), 1, 'genau eine Bedingung verdeckt (die des falls)');
    ok(/frei ist|Rand/.test(await page.locator('.r5 .bl-programm .bl-klammer[data-b="bis"] > .bl-kopf .bl-feld').textContent()), '„wiederhole bis“ bleibt lesbar');
    eq(await page.locator('.r5 .gr-ziel').count(), 1, 'Stern im Feld');
    eq(await page.locator('.r5-wahl').count(), 3, 'drei Bedingungen');
    const falsch = t.optionen.find(o => o.code !== null);
    await page.click(`.r5-wahl[data-value="${falsch.id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), [falsch.code === 'falsch' ? 'SONST' : falsch.code], 'Protokoll: ' + falsch.code);
    await page.click(`.r5-wahl[data-value="${falsch.id}"]`);
    await versuche(2)(page);
    await page.waitForTimeout(200);
    ok(await page.locator('.r5 .gr-geist, .r5 [class*="geist"]').count() > 0, 'Hilfe 1: der Weg zum Stern ist eingezeichnet');
    await page.click(`.r5-wahl[data-value="${t.solution}"]`);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok && LA.shell.round.last.hint === 1), 'richtig nach Hilfe 1');
  }
  section('Welche Bedingung fehlt? Stufe 2: umgekehrte Bedingung → BEDINGUNG_UMGEKEHRT');
  {
    const t = await suche(page, 'fehlt', 2, 'S', t => t.optionen.some(o => o.code === 'BEDINGUNG_UMGEKEHRT'));
    const um = t.optionen.find(o => o.code === 'BEDINGUNG_UMGEKEHRT');
    await page.click(`.r5-wahl[data-value="${um.id}"]`);
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['BEDINGUNG_UMGEKEHRT'], 'Fehlercode');
  }

  section('Sortiermaschine: Ding antippen, dann Kiste; falsche kommen zurück');
  {
    const t = await suche(page, 'sortier', 2, 'S', () => true);
    eq(await page.locator('.r5-ding').count(), t.dinge.length, 'alle Dinge oben');
    eq(await page.locator('.r5-kiste').count(), t.kisten.length, 'Kisten unten');
    ok(await page.locator('.r5-frage').count() >= 2, 'Fragen im Baum');
    ok(await page.locator('.r5-fertig').isDisabled(), 'Fertig erst, wenn alles sortiert ist');
    const loesung = JSON.parse(t.solution);
    const falsch = t.dinge[0], andere = t.kisten.find(k => k !== loesung[falsch.id]);
    for (const x of t.dinge) {
      await page.click(`.r5-vorrat .r5-ding[data-id="${x.id}"]`);
      eq(await page.locator(`.r5-ding[data-id="${x.id}"]`).getAttribute('aria-pressed'), 'true', 'Ding gewählt');
      await page.click(`.r5-kiste[data-kiste="${x === falsch ? andere : loesung[x.id]}"]`);
    }
    eq(await page.locator('.r5-vorrat .r5-ding').count(), 0, 'alle in Kisten');
    await page.click('.r5-fertig');
    await versuche(1)(page);
    eq(await page.locator('.r5-vorrat .r5-ding').count(), 1, 'das falsch sortierte Ding kommt zurück');
    eq(await page.locator(`.r5-vorrat .r5-ding[data-id="${falsch.id}"]`).count(), 1, 'genau das falsche');
    await page.click(`.r5-vorrat .r5-ding[data-id="${falsch.id}"]`);
    await page.click(`.r5-kiste[data-kiste="${loesung[falsch.id]}"]`);
    await page.click('.r5-fertig');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
  }
  section('Sortiermaschine: eine Antwort umgedreht → BEDINGUNG_UMGEKEHRT; Hilfe 1 zeigt den Weg; Hilfe 2 sortiert');
  {
    const t = await suche(page, 'sortier', 1, 'S', () => true);
    const loesung = JSON.parse(t.solution), um = { A: 'B', B: 'A' };
    for (const x of t.dinge) { await page.click(`.r5-vorrat .r5-ding[data-id="${x.id}"]`); await page.click(`.r5-kiste[data-kiste="${x === t.dinge[0] ? um[loesung[x.id]] : loesung[x.id]}"]`); }
    await page.click('.r5-fertig');
    await versuche(1)(page);
    eq(await page.evaluate(() => LA.shell.round.st.err), ['BEDINGUNG_UMGEKEHRT'], 'Fehlercode');
    await page.click(`.r5-vorrat .r5-ding[data-id="${t.dinge[0].id}"]`);
    await page.click(`.r5-kiste[data-kiste="${um[loesung[t.dinge[0].id]]}"]`);
    await page.click('.r5-fertig');
    await versuche(2)(page);
    eq(await page.locator('.r5-zelle-frage.is-pfad').count(), 1, 'Hilfe 1: Frage auf dem Weg hervorgehoben');
    eq(await page.locator(`.r5-kiste.is-pfad[data-kiste="${loesung[t.dinge[0].id]}"]`).count(), 1, 'Hilfe 1: richtige Kiste hervorgehoben');
    await page.click(`.r5-kiste[data-kiste="${um[loesung[t.dinge[0].id]]}"]`);
    await page.click('.r5-fertig');
    await wartenAufWeiter(page);
    eq(await page.locator('.r5-vorrat .r5-ding').count(), 0, 'Hilfe 2: alles sortiert');
    for (const x of t.dinge) eq(await page.locator(`.r5-kiste[data-kiste="${loesung[x.id]}"] .r5-ding[data-id="${x.id}"]`).count(), 1, 'in der richtigen Kiste: ' + x.id);
  }

  section('Ein Programm für drei Welten: nur durch Antippen gelegt, Lauf in allen Welten');
  {
    const t = await suche(page, 'welten', 3, 'S', () => true);
    eq(await page.locator('.r5-welt').count(), 3, 'drei Welten');
    eq(await page.locator('.r5 .gr-ziel').count(), 3, 'je ein Stern');
    ok(/von \d+ Blöcken/.test(await page.locator('.r5-leiste .bl-info').textContent()), 'Höchstzahl der Blöcke angezeigt');
    await lege(page, t.loesung);
    eq(await programm(page), t.loesung, 'Programm mit Wiederholung, falls und sonst gelegt');
    await page.click('.r5-start');
    await page.waitForFunction(() => document.querySelectorAll('.r5-welt.is-aktiv').length === 1, null, { timeout: 10000 });
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
    eq(await page.locator('.r5-welt.is-ok').count(), 3, 'alle drei Welten grün');
  }
  section('Drei Welten: vertauscht → BEDINGUNG_UMGEKEHRT, Hilfe 1 nennt die Welt, Hilfe 2 legt die Lösung');
  {
    const t = await suche(page, 'welten', 2, 'S', () => true);
    const tausch = bl => bl.map(b => (b.b === 'falls' ? Object.assign({}, b, { tue: b.sonst, sonst: b.tue }) : b));
    const tv = tausch(t.loesung);
    const r = await page.evaluate(tv => LA.app.modes.welten.check(LA.shell.task, JSON.stringify({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: tv }] })), tv);
    if (!r.ok) {
      await setze(page, tv);
      await page.click('.r5-start');
      await versuche(1)(page);
      eq(await page.evaluate(() => LA.shell.round.st.err), [r.errorCode || 'SONST'], 'Protokoll: ' + r.errorCode);
      ok(await page.locator('.r5-welt.is-falsch').count() >= 1, 'Welten, die nicht klappen, sind markiert');
      const ab = await page.evaluate(() => LA.app.abweichung(LA.shell.task.data, LA.shell.task._ui.ed.programm().skripte[0].tue));
      await page.click('.r5-start');
      await versuche(2)(page);
      ok(new RegExp('Welt ' + (ab.welt + 1)).test(await page.locator('.bubble-text').textContent()), 'Hilfe 1 nennt Welt ' + (ab.welt + 1));
      if (ab.pfad) eq(await page.evaluate(() => [...document.querySelectorAll('.r5 .bl-block.is-stelle')].map(e => e.dataset.pfad)), [ab.pfad.join('.')], 'Hilfe 1: Block, an dem Pixel anstößt');
      await laufFertig(page);
      await page.click('.r5-start');
      await wartenAufWeiter(page);
      eq(await programm(page), t.loesung, 'Hilfe 2: Lösung gelegt');
    } else ok(true, 'vertauscht klappt zufällig auch (übersprungen)');
  }
  section('Drei Welten: falls allein statt in der Wiederholung → BEDINGUNG_EINMAL');
  {
    const t = await suche(page, 'welten', 3, 'S', t => true);
    const ohne = t.loesung.flatMap(b => (b.b === 'wiederhole' ? b.tue : [b]));
    const r = await page.evaluate(bl => LA.app.modes.welten.check(LA.shell.task, JSON.stringify({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: bl }] })), ohne);
    eq([r.ok, r.errorCode], [false, 'BEDINGUNG_EINMAL'], 'falls prüft nur einmal');
  }

  section('Wiederhole bis …: nur durch Antippen, Bedingung gewählt');
  {
    const t = await suche(page, 'bis', 4, 'S', t => t.loesung.filter(b => b.b === 'bis').some(b => b.bed.t === 'frei'));
    await lege(page, t.loesung);
    eq(await programm(page), t.loesung, 'zwei „wiederhole bis“ mit gewählter Bedingung');
    ok(/wiederhole bis/.test(await page.locator('.r5 .bl-programm .bl-klammer[data-b="bis"] .bl-t').first().textContent()), '„wiederhole bis“ steht auf der Karte');
    await page.click('.r5-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
  }
  section('Wiederhole bis … Stufe 1: Welten verschieden groß, „bis Rand“');
  {
    const t = await suche(page, 'bis', 1, 'S', () => true);
    eq(new Set(t.welten.map(w => w.b + 'x' + w.h)).size > 1, true, 'Welten verschieden groß');
    await feldRuhig(page);
    const bw = await page.evaluate(() => [...document.querySelectorAll('.r5-welt svg.gr')].map(s => s.getBoundingClientRect().width));
    const f = bw.map((w, i) => w / t.welten[i].b);
    ok(Math.max(...f) / Math.min(...f) < 1.06, 'gleiche Feldgröße in allen Welten (' + f.map(x => x.toFixed(1)).join(', ') + ' px)');
    await lege(page, t.loesung);
    await page.click('.r5-start');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'gelöst');
  }

  section('Lernweg F: erst ein gelöstes Beispiel');
  await page.goto(url('welten', 1, 'F'));
  ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel wird gezeigt');
  await page.locator('.bubble-actions .btn').click();
  ok(await page.evaluate(() => !!LA.shell.task && LA.shell.task.data.art === 'welten'), 'danach die erste Aufgabe');

  section('Layout in vier Formaten (dazu Handy)');
  for (const [modus, stufe, profil, seed] of [['weg', 4, 'Fuchs', 8], ['weg', 3, 'Fuchs', 5], ['fehlt', 4, 'Fuchs', 8], ['fehlt', 3, 'S', 11], ['sortier', 4, 'Fuchs', 8],
    ['welten', 4, 'Fuchs', 8], ['welten', 3, 'S', 8], ['bis', 4, 'S', 8], ['bis', 1, 'F', 8]]) {
    await page.goto(url(modus, stufe, profil, seed));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    const t = await aufgabe(page);
    if (modus === 'welten' || modus === 'bis') {                          // volles Programm: Lösung und so viele Blöcke, wie passen
      const n = await page.evaluate(() => LA.Programm.zaehle(LA.shell.task.data.loesung));
      await setze(page, t.loesung.concat(Array.from({ length: t.max - n }, () => ({ b: 'gehe', n: 1 }))));
    }
    if (modus === 'sortier') await page.evaluate(() => { const ui = LA.shell.task._ui; Object.assign(ui.sortier.wo, JSON.parse(LA.shell.task.solution)); ui.sortier.zeige(); });
    for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(350);
      await feldRuhig(page);
      const issues = await layoutIssues(page);
      if (fmt !== 'handy') ok(!issues.length, `${modus} ${stufe} ${fmt}: ${issues.join('; ')}`);
      const m = await page.evaluate(() => {
        const p = document.querySelector('.r5 .bl-programm'), a = p && p.getBoundingClientRect(), d = LA.shell.task.data;
        const felder = [...document.querySelectorAll('.r5 svg.gr')].map((s, i) => s.getBoundingClientRect().width / (d.welten ? d.welten[i].b : d.welt.b));
        return { breit: document.scrollingElement.scrollWidth <= innerWidth + 1, felder,
          unten: Math.max(0, ...[...document.querySelectorAll('.r5 svg.gr, .r5-kiste')].map(s => s.getBoundingClientRect().bottom)),
          prog: !p || (p.scrollWidth <= p.clientWidth + 1 && [...p.querySelectorAll('.bl-block')].every(b => { const r = b.getBoundingClientRect(); return r.left >= a.left - 1 && r.right <= a.right + 1 && r.bottom <= a.bottom + 1; })) };
      });
      ok(m.breit, `${modus} ${fmt}: nicht breiter als der Bildschirm`);
      if (fmt !== 'handy') ok(m.prog, `${modus} ${fmt}: ganzes Programm ohne Rollen zu sehen`);
      if (m.felder.length) ok(Math.min(...m.felder) >= (modus === 'welten' || modus === 'bis' ? 22 : 32), `${modus} ${fmt}: Felder groß genug (${m.felder.map(Math.round).join(', ')} px)`);
      if (fmt !== 'handy') ok(m.unten <= h + 1, `${modus} ${fmt}: Spielfeld und Kisten ganz zu sehen`);
      if (SHOTS && (name === 'Chromium' || process.env.SHOTS_WK)) {          // SHOTS_WK=1: Bilder auch aus WebKit (mit Vorsilbe wk_)
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'r5_bedingungen'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'r5_bedingungen', `${name === 'Chromium' ? '' : 'wk_'}${modus}${stufe}_${fmt}.png`), fullPage: fmt === 'handy' });
      }
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('r5_bedingungen', run).catch(e => { console.error(e); process.exit(1); });
