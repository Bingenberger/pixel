/* E2E-Test der gebauten App a1_alltag (Auftrag 6): node tests/e2e_a1_alltag.js [--shots] [--webkit]
   Jede Übungsform über die Oberfläche gelöst (Antippen, Finger); Rückmeldestufen: nochmal schauen → Hilfe 1 (Stelle markiert) →
   Hilfe 2 (Lösung gezeigt bzw. vorgeführt); Fehlercodes im Protokoll; Pixel führt eine Anleitung wörtlich aus und bleibt bei
   „daneben“ stehen; freigegebene Bilder eingebettet, Bildnachweis; Layout in vier Formaten (dazu Handy); kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'a1_alltag.html');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { tablet_quer: [1024, 768], tablet_hoch: [768, 1024], laptop: [1366, 768], tafel: [1920, 1080], handy: [390, 844] };
const url = (modus, stufe, profil, seed) => 'file://' + FILE + `?embed=1&lock=1&profil=${profil || 'S'}&modus=${modus}&stufe=${stufe}&runde=3&seed=${seed || 11}`;

const daten = page => page.evaluate(() => JSON.parse(JSON.stringify(LA.shell.task.data)));
const fehlerListe = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const weiter = page => page.locator('.confirm-box .btn').click();
const wartenAufWeiter = page => page.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
const fertig = page => page.click('.a1-fertig');

async function ordne(page, folge) { for (const id of folge) await page.click(`.a1-vorrat .a1-karte[data-id="${id}"]`); }
/** Brett belegen: Teil antippen, dann Feld. */
async function lege(page, brett) { for (const f of Object.keys(brett)) { await page.click(`.a1-teile .a1-teil[data-form="${brett[f]}"]`); await page.click(`.a1-brett.is-aktiv .a1-feld[data-f="${f}"]`); } }
/** Anleitung schreiben: Teil, dann Ortsangabe. */
async function schreibe(page, zeilen) { for (const z of zeilen) { await page.click(`.a1-teile .a1-teil[data-form="${z.t}"]`); await page.click(`.a1-ort[data-p="${z.p}"]`); } }

async function run(browser, name) {
  const ctx = await newContext(browser, { reducedMotion: 'reduce' });
  const page = await newPage(ctx);
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

  section('Bilder ordnen: Antippen legt auf den nächsten Platz, Zurücklegen, Fertig');
  await page.goto(url('ordnen', 2));
  eq(await page.title(), 'Abläufe im Alltag', 'Titel');
  {
    const d = await daten(page);
    ok(await page.locator('.a1-fertig').isDisabled(), 'Fertig ist aus, solange Plätze leer sind');
    eq(await page.locator('.a1-vorrat .a1-karte').count(), d.karten.length, 'alle Karten im Vorrat');
    eq(await page.locator('.a1-vorrat .a1-karte:not(.ohne-bild) img.sym-img').count(), d.karten.length, 'Bildkarten mit freigegebenen Bildern');
    ok(await page.$$eval('.a1-vorrat img.sym-img', im => im.every(i => i.complete && i.naturalWidth > 0)), 'Bilder sind geladen (eingebettet)');
    const nachweis = await page.evaluate(() => { const n = LA.shell.creditsNode(); return n ? n.textContent : ''; });
    ok(/symbole\.urff\.app/.test(nachweis) && /CC BY 4\.0/.test(nachweis), 'Bildnachweis: symbole.urff.app, CC BY 4.0');
    eq(await page.evaluate(() => Object.keys(LA.data.symbole).length), 45, 'alle 45 Bilder der App eingebettet');
    await page.click(`.a1-vorrat .a1-karte[data-id="${d.loesung[1]}"]`);
    eq(await page.locator('.a1-platz[data-i="0"] .a1-karte').getAttribute('data-id'), d.loesung[1], 'auf Platz 1 gelegt');
    await page.click('.a1-platz[data-i="0"] .a1-karte');
    eq(await page.locator('.a1-plaetze .a1-karte').count(), 0, 'Antippen auf dem Platz legt zurück');
    await ordne(page, d.loesung);
    await fertig(page);
    await wartenAufWeiter(page);
    ok(await page.locator('.stage.fb-ok').count() === 1, 'richtig');
    eq(await fehlerListe(page), [], 'kein Fehlercode');
    await weiter(page);
  }

  section('Bilder ordnen: Rückmeldestufen, REIHENFOLGE, Hilfe 1 markiert die Stelle, Hilfe 2 zeigt die Reihenfolge');
  await page.goto(url('ordnen', 1, 'S', 4));
  {
    const d = await daten(page);
    const falsch = [d.loesung[0]].concat(d.loesung.slice(1).reverse());          // Anfang richtig, dann falsch
    await ordne(page, falsch); await fertig(page);
    ok(/genau/.test(await bubble(page)), '1. Fehler: „Schau noch einmal genau hin.“');
    eq(await fehlerListe(page), ['REIHENFOLGE'], 'Fehlercode REIHENFOLGE im Protokoll');
    await fertig(page);                                                            // dieselbe Reihenfolge noch einmal
    ok(/Bis hierher/.test(await bubble(page)), 'Hilfe 1: „Bis hierher stimmt es …“');
    eq(await page.locator('.a1-platz.is-stelle').getAttribute('data-i'), '1', 'Hilfe 1: Platz 2 markiert (erste falsche Stelle)');
    eq(await page.locator('.a1-platz.is-ok').count(), 1, 'Hilfe 1: Platz 1 als richtig markiert');
    await fertig(page);
    await wartenAufWeiter(page);
    const gezeigt = await page.$$eval('.a1-plaetze .a1-karte', els => els.map(e => e.dataset.id));
    eq(gezeigt, d.loesung, 'Hilfe 2: richtige Reihenfolge liegt auf den Plätzen');
    ok(await page.locator('.a1-vorrat .a1-karte').count() === 0 && await page.locator('.a1-fertig').isDisabled(), 'gesperrt');
    eq(await fehlerListe(page), ['REIHENFOLGE', 'REIHENFOLGE', 'REIHENFOLGE'], 'drei Fehlercodes');
    await weiter(page);
  }

  section('Was fehlt? Mit Lücke: Karte antippen');
  await page.goto(url('fehlt', 1, 'Fuchs'));
  {
    const d = await daten(page);
    eq(await page.locator('.a1-luecke').count(), 1, 'eine Lücke');
    eq(await page.locator('.a1-wahlen .a1-karte').count(), 4, 'Fuchs: vier Karten');
    const doppelt = d.wahl.find(k => d.gezeigt.includes(k));
    await page.click(`.a1-wahlen .a1-karte[data-id="${doppelt}"]`);
    eq(await fehlerListe(page), ['BEFEHL_FEHLT'], 'Schritt, der schon da ist: BEFEHL_FEHLT');
    await page.click(`.a1-wahlen .a1-karte[data-id="${d.fehlend}"]`);
    await wartenAufWeiter(page);
    ok(await page.locator('.a1-reihe .a1-karte.is-solution').count() === 1, 'fehlender Schritt steht in der Reihe');
    await weiter(page);
  }

  section('Was fehlt? Ohne Lücke: Karte und Stelle; richtige Karte an falscher Stelle = REIHENFOLGE; Hilfe 1 und 2');
  await page.goto(url('fehlt', 3, 'S', 5));
  {
    const d = await daten(page);
    eq(await page.locator('.a1-stelle').count(), d.gezeigt.length + 1, 'Einfügestellen zwischen den Karten');
    const ist = s => { const f = d.gezeigt.slice(0, s).concat([d.fehlend], d.gezeigt.slice(s)); return f; };
    const okStellen = await page.evaluate(([g, f]) => [...Array(g.length + 1).keys()].filter(s => LA.app.gueltig(g.slice(0, s).concat([f], g.slice(s)))), [d.gezeigt, d.fehlend]);
    const falschS = [...Array(d.gezeigt.length + 1).keys()].find(s => !okStellen.includes(s));
    ok(falschS != null && ist(falschS).length === d.loesung.length, 'es gibt eine falsche Stelle');
    await page.click(`.a1-wahlen .a1-karte[data-id="${d.fehlend}"]`);
    ok(await page.locator('.a1-wahlen .a1-karte.is-hand').count() === 1, 'Karte ist gewählt');
    await page.click(`.a1-stelle[data-s="${falschS}"]`);
    eq(await fehlerListe(page), ['REIHENFOLGE'], 'falsche Stelle: REIHENFOLGE');
    eq(await page.locator('.a1-wahlen .a1-karte.is-hand').count(), 0, 'nach dem Fehler: neu wählen');
    const fremd = d.wahl.find(k => k !== d.fehlend);
    await page.click(`.a1-wahlen .a1-karte[data-id="${fremd}"]`); await page.click(`.a1-stelle[data-s="${d.m}"]`);
    eq((await fehlerListe(page))[1], 'BEFEHL_FEHLT', 'falsche Karte: BEFEHL_FEHLT');
    ok(/Zwischen welchen/.test(await bubble(page)), 'Hilfe 1: Text');
    eq(await page.locator('.a1-stelle.is-stelle').getAttribute('data-s'), String(d.m), 'Hilfe 1: Stelle markiert');
    await page.click(`.a1-wahlen .a1-karte[data-id="${fremd}"]`); await page.click(`.a1-stelle[data-s="${d.m}"]`);
    await wartenAufWeiter(page);
    ok(await page.locator('.a1-reihe .a1-karte.is-solution').count() === 1 && await page.locator('.a1-wahlen .a1-karte.is-solution').getAttribute('data-id') === d.fehlend, 'Hilfe 2: fehlender Schritt gezeigt');
    await weiter(page);
  }

  section('Anleitung befolgen: Teil antippen, Feld antippen, umlegen, Fertig');
  await page.goto(url('befolgen', 3));
  {
    const d = await daten(page);
    eq(await page.locator('.a1-saetze .a1-satz').count(), d.schritte.length, 'Anleitung mit allen Sätzen');
    ok(await page.locator('.a1-fertig').isDisabled(), 'Fertig ist aus, solange nichts liegt');
    const [f0] = Object.keys(d.brett), frei = [...Array(9).keys()].find(f => d.brett[f] == null);
    await page.click(`.a1-teile .a1-teil[data-form="${d.brett[f0]}"]`);
    eq(await page.locator('.a1-teil.is-hand').count(), 1, 'Teil ist in der Hand');
    await page.click(`.a1-feld[data-f="${frei}"]`);
    eq(await page.locator(`.a1-feld[data-f="${frei}"]`).getAttribute('data-form'), d.brett[f0], 'Teil liegt');
    await page.click(`.a1-feld[data-f="${frei}"]`);                                // aufnehmen
    await page.click(`.a1-feld[data-f="${f0}"]`);                                  // umlegen
    eq(await page.locator(`.a1-feld[data-f="${frei}"]`).getAttribute('data-form'), '', 'umgelegt: altes Feld leer');
    await lege(page, Object.fromEntries(Object.entries(d.brett).filter(([f]) => f !== f0)));
    await fertig(page);
    await wartenAufWeiter(page);
    eq(await fehlerListe(page), [], 'richtig, kein Fehlercode');
    await weiter(page);
  }

  section('Anleitung befolgen: BEFEHL_FEHLT, COMPUTER_VERSTEHT; Hilfe 1 markiert den Satz; Hilfe 2 legt Schritt für Schritt');
  await page.goto(url('befolgen', 2, 'S', 6));
  {
    const d = await daten(page);
    const ks = Object.keys(d.brett), extra = d.teile.find(f => !d.schritte.some(s => s.t === f));
    ok(!!extra, 'ein Teil, das nicht in der Anleitung steht');
    await lege(page, { [ks[0]]: d.brett[ks[0]] });
    await fertig(page);
    eq(await fehlerListe(page), ['BEFEHL_FEHLT'], 'nur ein Teil gelegt: BEFEHL_FEHLT');
    const frei = [...Array(9).keys()].find(f => d.brett[f] == null);
    await lege(page, { [frei]: extra });
    await fertig(page);
    eq((await fehlerListe(page))[1], 'COMPUTER_VERSTEHT', 'Zusatzteil: COMPUTER_VERSTEHT');
    eq(await page.locator('.a1-feld.is-stelle').getAttribute('data-f'), String(frei), 'Hilfe 1: Zusatzteil markiert');
    await page.click(`.a1-feld[data-f="${frei}"]`);                                // Zusatzteil aufnehmen …
    await page.click(`.a1-teile .a1-teil[data-form="${extra}"]`);                  // … und durch Antippen zurücklegen
    eq(await page.locator('.a1-teil.is-hand').count(), 0, 'Teil zurückgelegt');
    await fertig(page);                                                            // immer noch unvollständig → Hilfe 2
    await wartenAufWeiter(page);
    await page.waitForFunction(() => !LA.shell.task._ui.lauf);
    const liegt = await page.$$eval('.a1-brett .a1-feld', els => Object.fromEntries(els.filter(e => e.dataset.form).map(e => [e.dataset.f, e.dataset.form])));
    eq(liegt, d.brett, 'Hilfe 2: alle Teile liegen wie in der Anleitung');
    await weiter(page);
  }

  section('Anleitung schreiben: Bausteine, Ausprobieren (Pixel legt), richtig auch anders formuliert (D7)');
  await page.goto(url('anleitung', 3, 'S'));
  {
    const d = await daten(page);
    ok(/Kind 1 schreibt/.test(await page.locator('.a1-rolle').textContent()), 'Rollen: Kind 1 schreibt');
    ok(await page.locator('.a1-ort').first().isDisabled(), 'Ortsangaben erst nach dem Teil');
    const abs = d.schritte.map(s => ({ t: s.t, p: 'a' + Object.keys(d.brett).find(k => d.brett[k] === s.t) })).reverse();   // andere Reihenfolge, nur feste Orte
    await schreibe(page, abs);
    eq(await page.locator('.a1-saetze .a1-satz').count(), abs.length, 'Sätze geschrieben');
    ok(/^Lege /.test(await page.locator('.a1-saetze .a1-kurz').first().getAttribute('aria-label')), 'ganzer Satz für Vorlesen und Bildschirmleser');
    ok(await page.locator(`.a1-teil[data-form="${abs[0].t}"]`).isDisabled(), 'benutztes Teil ist aus');
    await page.click('.a1-weg');
    eq(await page.locator('.a1-saetze .a1-satz').count(), abs.length - 1, 'Letzten Satz löschen');
    await schreibe(page, abs.slice(-1));
    await page.click('.a1-fertig');
    await wartenAufWeiter(page);
    const liegt = await page.$$eval('.a1-brett.is-ergebnis .a1-feld', els => Object.fromEntries(els.filter(e => e.dataset.form).map(e => [e.dataset.f, e.dataset.form])));
    eq(liegt, d.brett, 'Pixel hat genau das Bild gelegt');
    eq(await fehlerListe(page), [], 'richtig');
    await weiter(page);
  }

  section('Anleitung schreiben: „daneben“ – Pixel bleibt stehen (COMPUTER_VERSTEHT); Reihenfolge; Rollen wechseln; Hilfen');
  await page.goto(url('anleitung', 2, 'S', 3));
  {
    const d = await daten(page);
    ok(/Kind 1 schreibt/.test(await page.locator('.a1-rolle').textContent()), 'erste Aufgabe: Kind 1 schreibt');
    const abs = d.schritte.map(s => ({ t: s.t, p: 'a' + Object.keys(d.brett).find(k => d.brett[k] === s.t) }));
    const unklar = [abs[0], { t: abs[1].t, p: 'x:daneben' }].concat(abs.slice(2));
    await schreibe(page, unklar);
    await page.click('.a1-fertig');
    await page.waitForFunction(() => LA.shell.round.st.err.length === 1);
    eq(await fehlerListe(page), ['COMPUTER_VERSTEHT'], '„daneben“: COMPUTER_VERSTEHT');
    ok(/Wohin genau/.test(await page.locator('.is-pixel figcaption').textContent()), 'Pixel sagt unter dem eigenen Brett, warum');
    eq(await page.locator('.a1-saetze .a1-satz.is-stelle').getAttribute('data-i'), '1', 'Satz 2 markiert');
    eq(await page.locator('.a1-brett.is-ergebnis .a1-feld[data-form]:not([data-form=""])').count(), 1, 'Pixel hat nur das erste Teil gelegt');
    await page.click('.a1-weg');
    ok(!/Wohin/.test(await page.locator('.is-pixel figcaption').textContent()), 'nach einer Änderung: Meldung weg');
    for (let i = 0; i < unklar.length - 1; i++) await page.click('.a1-weg');
    await schreibe(page, abs.slice(0, -1));                                          // ein Teil fehlt
    await page.click('.a1-fertig');
    await page.waitForFunction(() => LA.shell.round.st.err.length === 2);
    eq((await fehlerListe(page))[1], 'BEFEHL_FEHLT', 'Teil fehlt: BEFEHL_FEHLT');
    ok(/fehlt noch/.test(await bubble(page)), 'Hilfe 1: „… ein Teil fehlt noch.“');
    await page.click('.a1-fertig');
    await wartenAufWeiter(page);
    await page.waitForFunction(() => !LA.shell.task._ui.lauf);
    eq(await page.locator('.a1-saetze .a1-satz').count(), d.schritte.length, 'Hilfe 2: Anleitung steht da');
    const liegt = await page.$$eval('.a1-brett.is-ergebnis .a1-feld', els => Object.fromEntries(els.filter(e => e.dataset.form).map(e => [e.dataset.f, e.dataset.form])));
    eq(liegt, d.brett, 'Hilfe 2: Pixel legt das Bild vor');
    await weiter(page);
    ok(/Kind 2 schreibt/.test(await page.locator('.a1-rolle').textContent()), 'nächste Aufgabe: Rollen getauscht');
  }

  section('Lernweg F: erst ein Beispiel, dann die Aufgabe');
  await page.goto(url('befolgen', 1, 'F'));
  {
    ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel wird gezeigt');
    await page.waitForFunction(() => !document.querySelector('.a1 .a1-satz.is-aktiv'));
    ok(await page.locator('.a1-brett .a1-feld[data-form]:not([data-form=""])').count() >= 2, 'Beispiel: Teile liegen');
    await page.locator('.bubble-actions .btn').click();
    ok(await page.locator('.stage.is-example').count() === 0 && await page.locator('.a1-teile .a1-teil').count() >= 2, 'danach die Aufgabe');
  }

  section('Finger: Antippen auf dem Tablet');
  {
    const tctx = await newContext(browser, { hasTouch: true, viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
    const tp = await newPage(tctx);
    await tp.goto(url('ordnen', 1));
    const d = await daten(tp);
    for (const id of d.loesung) await tp.tap(`.a1-vorrat .a1-karte[data-id="${id}"]`);
    await tp.tap('.a1-fertig');
    await tp.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
    ok(true, 'ordnen mit dem Finger gelöst');
    await tp.goto(url('anleitung', 1));
    const e = await daten(tp);
    for (const s of e.schritte) { await tp.tap(`.a1-teil[data-form="${s.t}"]`); await tp.tap(`.a1-ort[data-p="${s.p}"]`); }
    await tp.tap('.a1-fertig');
    await tp.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
    eq(await tp.evaluate(() => LA.shell.round.st.err), [], 'Anleitung mit dem Finger geschrieben');
    eq(tctx.network, [], 'Tablet: keine Zugriffe ins Internet');
    await tctx.close();
  }

  section('Drehen (Hochformat → Querformat): Brett so groß wie nach frischem Laden');
  {
    const feld = () => page.evaluate(() => Math.round(document.querySelector('.a1-brett .a1-feld').getBoundingClientRect().width));
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(url('befolgen', 4, 'Fuchs', 8));
    const frisch = await feld();
    await page.setViewportSize({ width: 768, height: 1024 }); await page.waitForTimeout(300);
    const hoch = await feld();
    await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(300);
    eq(await feld(), frisch, `nach dem Drehen wieder ${frisch} px (hoch: ${hoch} px)`);
    ok(!(await layoutIssues(page)).length, 'nach dem Drehen passt alles');
  }

  section('Layout in vier Formaten (dazu Handy), volle Anleitung');
  for (const [modus, stufe, profil] of [['ordnen', 4, 'Fuchs'], ['fehlt', 3, 'Fuchs'], ['fehlt', 1, 'S'], ['befolgen', 4, 'Fuchs'], ['befolgen', 1, 'S'], ['anleitung', 4, 'Fuchs'], ['anleitung', 1, 'F']]) {
    await page.goto(url(modus, stufe, profil, 8));
    if (profil === 'F') await page.locator('.bubble-actions .btn').click();
    if (modus === 'anleitung') {
      const d = await daten(page);
      const n = await page.evaluate(() => LA.shell.task._ui.maxZeilen);
      const z = d.schritte.slice(); while (z.length < n) z.push({ t: z[0].t, p: 'a0' });
      await page.evaluate(zz => { const ui = LA.shell.task._ui; ui.zeilen = zz; ui.zeichne(); }, z);   // längste Anleitung (Teile sind nach dem Benutzen aus)
    }
    for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(300);
      const issues = await layoutIssues(page);
      if (fmt !== 'handy') ok(!issues.length, `${modus} ${stufe} ${fmt}: ${issues.join('; ')}`);
      ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), `${modus} ${fmt}: nicht breiter als der Bildschirm`);
      if (modus === 'befolgen' || modus === 'anleitung') {
        const f = await page.evaluate(() => Math.round(document.querySelector('.a1-brett .a1-feld').getBoundingClientRect().width));
        ok(f >= (modus === 'befolgen' ? 48 : 30), `${modus} ${fmt}: Felder groß genug (${f} px)`);
      }
      if (SHOTS && name === 'Chromium') {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'a1_alltag'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'a1_alltag', `${modus}${stufe}_${fmt}.png`), fullPage: fmt === 'handy' });
      }
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('a1_alltag', run).catch(e => { console.error(e); process.exit(1); });
