/* E2E-Test der gebauten App r1_wege (Auftrag 5): node tests/e2e_r1_wege.js [--shots] [--webkit]
   Jede Übungsform über die Oberfläche gelöst (Antippen, Ziehen, Tastatur); Lauf mit Aufleuchten im Takt; Schritt-Knopf;
   Abbruch zählt nicht; Rückmeldestufen: nochmal schauen → Hilfe 1 (Schritt-Lauf bis zur Abweichungsstelle, Befehl markiert) →
   Hilfe 2 (Lösung vorgeführt); Fehlercodes im Protokoll; Layout in vier Formaten (dazu Handy); kein Netz, keine Fehler. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'r1_wege.html');
const SHOTS = process.argv.includes('--shots');
const FORMATE = { tablet_quer: [1024, 768], tablet_hoch: [768, 1024], laptop: [1366, 768], tafel: [1920, 1080], handy: [390, 844] };
const url = (modus, stufe, profil, extra) => 'file://' + FILE + `?embed=1&lock=1&profil=${profil || 'S'}&modus=${modus}&stufe=${stufe}&runde=${(extra && extra.runde) || 3}&seed=${(extra && extra.seed) || 11}`;

/* ---------- Helfer ---------- */
const aufgabe = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, art: t.data.art, solution: t.solution, loesung: t.data.loesung.skripte[0].tue, ende: t.data.ende, welt: t.data.welt, opt: t.data.opt }; });
const versuche = page => page.evaluate(() => LA.shell.round.st ? LA.shell.round.st.tries : -1);
const weiter = async page => { await page.locator('.confirm-box .btn').click(); };
const wartenAufWeiter = page => page.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
/** Palettenplatz eines Blocks (Pfeile bzw. vor/drehen). */
const platz = b => (b.b === 'gehenach' ? ['oben', 'rechts', 'unten', 'links'].indexOf(b.r) : b.b === 'gehe' ? 0 : b.r === 'links' ? 1 : 2);
const ende = '.bl-skript[data-skript="0"] > .bl-liste > .bl-stelle:last-child';
async function legeAntippen(page, bloecke) {
  for (const b of bloecke) { await page.click(`.r1 .bl-vorlage[data-v="${platz(b)}"]`); await page.click(ende); }
}
async function legeZiehen(page, bloecke) {
  for (const b of bloecke) {
    const v = await page.locator(`.r1 .bl-vorlage[data-v="${platz(b)}"]`).boundingBox();
    await page.mouse.move(v.x + v.width / 2, v.y + v.height / 2); await page.mouse.down();
    await page.mouse.move(v.x + v.width / 2 + 15, v.y + v.height / 2 + 15, { steps: 3 });
    const z = await page.locator(ende).boundingBox();
    await page.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 5 });
    await page.mouse.up();
  }
}
const feldMitte = (page, x, y) => page.evaluate(([x, y]) => {
  const s = document.querySelector('.r1-feld svg.gr'), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal, k = r.width / vb.width;
  const t = LA.shell.task.data.welt;
  return [r.left + (8 + (x - 0.5) * 100) * k, r.top + (8 + (t.h - y + 0.5) * 100) * k];
}, [x, y]);
const tippeFeld = async (page, x, y) => { const [px, py] = await feldMitte(page, x, y); await page.mouse.click(px, py); };
const start = page => page.click('.r1-start');

async function run(browser, name) {
  const ctx = await newContext(browser, { reducedMotion: 'reduce' });
  const page = await newPage(ctx);
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });

  section('Programm legen: Antippen, Ziehen, Start, Aufleuchten im Takt');
  await page.goto(url('legen', 1));
  eq(await page.title(), 'Wege programmieren', 'Titel');
  {
    let t = await aufgabe(page);
    ok(await page.locator('.r1-start').isDisabled(), 'Start ist aus, solange kein Block liegt');
    await legeAntippen(page, t.loesung);
    // Aufleuchten mitschreiben
    await page.evaluate(() => { window.LEUCHT = []; const ed = LA.shell.task._ui.ed, alt = ed.aktiv.bind(ed); ed.aktiv = p => { alt(p); const e = document.querySelector('.r1 .bl-block.is-aktiv'); const pr = document.querySelector('.r1 .bl-programm').getBoundingClientRect(), er = e && e.getBoundingClientRect(); window.LEUCHT.push([p ? JSON.stringify(p) : null, e ? e.dataset.pfad : null, !e || (er.left >= pr.left - 1 && er.right <= pr.right + 1), document.querySelector('.r1 .gr-figur').dataset.x + ',' + document.querySelector('.r1 .gr-figur').dataset.y]); }; });
    await start(page);
    await wartenAufWeiter(page);
    const l = await page.evaluate(() => window.LEUCHT);
    eq(l.filter(x => x[0]).map(x => x[1]), t.loesung.map((_, i) => '0.tue.' + i), 'jeder Befehl leuchtet einmal, in Reihenfolge');
    eq(l[l.length - 1][0], null, 'am Ende leuchtet nichts mehr');
    ok(l.every(x => x[2]), 'der leuchtende Befehl ist immer zu sehen');
    eq(await page.evaluate(() => { const f = document.querySelector('.r1 .gr-figur'); return [+f.dataset.x, +f.dataset.y]; }), t.ende, 'Pixel steht am Stern');
    ok(/Stern/.test(await page.locator('.bubble-text').textContent()), 'Lob: „… zum Stern“');
    await weiter(page);
    t = await aufgabe(page);
    await legeZiehen(page, t.loesung);
    eq((await page.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'Ziehen: Programm gelegt');
    await start(page); await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok && LA.shell.round.last.tries === 1), 'Ziehen: gelöst im ersten Versuch');
    await weiter(page);
  }

  section('Tablet: Programm mit dem Finger ziehen (Touch-Ereignisse, nur Chromium)');
  if (name === 'Chromium') {
    const tctx = await newContext(browser, { hasTouch: true, viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
    const tp = await newPage(tctx), cdp = await tctx.newCDPSession(tp);
    const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const mitte = async sel => { const b = await tp.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    await tp.goto(url('legen', 4, 'S', { seed: 21 }));
    const t = await aufgabe(tp);
    for (const b of t.loesung) {
      const [x0, y0] = await mitte(`.r1 .bl-vorlage[data-v="${platz(b)}"]`);
      await send('touchStart', x0, y0);
      for (let i = 1; i <= 4; i++) await send('touchMove', x0, y0 + i * 4);
      const [x1, y1] = await mitte(ende);
      for (let i = 1; i <= 8; i++) await send('touchMove', x0 + (x1 - x0) * i / 8, y0 + 16 + (y1 - y0 - 16) * i / 8);
      await send('touchEnd');
    }
    eq((await tp.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'Lösung mit dem Finger gezogen');
    await tp.tap('.r1-start');
    await tp.locator('.confirm-box .btn').waitFor({ state: 'visible', timeout: 20000 });
    ok(await tp.evaluate(() => LA.shell.round.last.ok), 'mit dem Finger gelegt: gelöst');
    eq(tctx.network, [], 'Tablet: keine Zugriffe ins Internet');
    await tctx.close();
  }

  section('Rückmeldestufen: nochmal schauen, Hilfe 1 an der Abweichungsstelle, Hilfe 2');
  await page.goto(url('legen', 2, 'S', { seed: 5 }));
  {
    const t = await aufgabe(page);
    // falsch: links und rechts vertauscht (bzw. oben/unten, wenn kein links/rechts vorkommt)
    const lr = t.loesung.some(b => b.r === 'links' || b.r === 'rechts');
    const falsch = t.loesung.map(b => Object.assign({}, b, { r: lr ? ({ links: 'rechts', rechts: 'links' }[b.r] || b.r) : ({ oben: 'unten', unten: 'oben' }[b.r]) }));
    await legeAntippen(page, falsch);
    await start(page);
    await page.waitForFunction(() => LA.shell.round.st.tries === 1);
    ok(/genau/.test(await page.locator('.bubble-text').textContent()), '1. Fehler: „Schau noch einmal genau hin.“');
    ok(lr, 'Testaufgabe enthält links oder rechts');
    eq(await page.evaluate(() => LA.shell.round.st.err), ['LINKS_RECHTS'], 'Fehlercode im Protokoll');
    const ab = await page.evaluate(() => LA.app.abweichung(LA.shell.task, LA.shell.task._ui.ed.programm()));
    await start(page);
    await page.waitForFunction(() => LA.shell.round.st.tries === 2);
    await page.waitForFunction(() => !LA.shell.task._ui.ip);
    eq(await page.evaluate(() => [...document.querySelectorAll('.r1 .bl-block.is-stelle')].map(e => e.dataset.pfad)), ['0.tue.' + ab.index], 'Hilfe 1: Befehl an der Abweichungsstelle markiert');
    const erwartet = await page.evaluate(i => { const t = LA.shell.task; const f = LA.app.fahre(t.data.welt, t._ui.ed.programm().skripte[0].tue.slice(0, i + 1)); return [f.x, f.y]; }, ab.index);
    eq(await page.evaluate(() => { const f = document.querySelector('.r1 .gr-figur'); return [+f.dataset.x, +f.dataset.y]; }), erwartet, 'Hilfe 1: Pixel ist bis zu dieser Stelle gegangen');
    ok(/Wand|näher|Ziel/.test(await page.locator('.bubble-text').textContent()), 'Hilfe 1: Text nennt den Grund (' + ab.grund + ')');
    await start(page);
    await wartenAufWeiter(page);
    await page.waitForFunction(() => !LA.shell.task || !LA.shell.task._ui.ip);
    eq((await page.evaluate(() => LA.shell.task._ui.ed.programm())).skripte[0].tue, t.loesung, 'Hilfe 2: Lösung gelegt');
    eq(await page.evaluate(() => { const f = document.querySelector('.r1 .gr-figur'); return [+f.dataset.x, +f.dataset.y]; }), t.ende, 'Hilfe 2: vorgeführt, Pixel am Stern');
    eq(await page.locator('.confirm-box .btn').textContent(), 'Verstanden', 'Knopf „Verstanden“');
  }

  section('Schritt-Knopf, Zurück auf Anfang, Abbruch zählt nicht');
  await page.goto(url('legen', 3));
  {
    const t = await aufgabe(page);
    await legeAntippen(page, t.loesung);
    await page.click('.r1-schritt');
    await page.waitForTimeout(150);
    eq(await page.evaluate(() => [...document.querySelectorAll('.r1 .bl-block.is-aktiv')].map(e => e.dataset.pfad)), ['0.tue.0'], 'Schritt: der erste Befehl leuchtet');
    await page.click('.r1-schritt');
    await page.waitForTimeout(150);
    eq(await page.evaluate(() => [...document.querySelectorAll('.r1 .bl-block.is-aktiv')].map(e => e.dataset.pfad)), ['0.tue.1'], 'Schritt: dann der zweite');
    await page.click('.r1-anfang');
    eq([await versuche(page), await page.evaluate(() => { const f = document.querySelector('.r1 .gr-figur'); return [+f.dataset.x, +f.dataset.y, f.dataset.r]; })],
      [0, [t.welt.figur.x, t.welt.figur.y, t.welt.figur.r]], 'Zurück auf Anfang: kein Versuch gezählt, Pixel am Start');
    for (let i = 0; i < t.loesung.length + 2 && !(await page.locator('.confirm-box .btn').count()); i++) { await page.click('.r1-schritt'); await page.waitForTimeout(150); }
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'Schritt für Schritt bis zum Ende: geprüft und richtig');
    await page.click('.r1-tempo');
    eq(await page.locator('.r1-tempo').textContent(), 'Tempo: schnell', 'Tempo umschalten');
  }

  section('Wo kommt Pixel an? Antippen und Tastatur; Fehlercode');
  await page.goto(url('ankommen', 3, 'S', { seed: 3 }));
  {
    let t = await aufgabe(page);
    eq(await page.locator('.r1 .bl-programm .bl-block').count(), t.loesung.length, 'Programm wird gezeigt (nur lesen)');
    eq(await page.locator('.r1 .gr-ziel').count(), 0, 'kein Stern auf dem Spielfeld');
    await tippeFeld(page, t.ende[0], t.ende[1]);
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'richtiges Feld angetippt');
    await weiter(page);
    t = await aufgabe(page);
    // Tastatur: Marke von Pixel aus mit Pfeiltasten zum Ziel, Eingabetaste
    await page.focus('.r1 svg.gr');
    const dx = t.ende[0] - t.welt.figur.x, dy = t.ende[1] - t.welt.figur.y;
    for (let i = 0; i < Math.abs(dx); i++) await page.keyboard.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    for (let i = 0; i < Math.abs(dy); i++) await page.keyboard.press(dy > 0 ? 'ArrowUp' : 'ArrowDown');
    await page.keyboard.press('Enter');
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), 'Tastatur: Feld mit Pfeiltasten und Eingabetaste gewählt');
    await weiter(page);
    t = await aufgabe(page);
    const dg = await page.evaluate(() => { const t = LA.shell.task; const f = LA.app.fahre(t.data.welt, t.data.loesung.skripte[0].tue, 'drehgeh'); return [f.x, f.y, LA.app.modes.ankommen.check(t, f.x + ',' + f.y).errorCode]; });
    if (dg[2]) {
      await tippeFeld(page, dg[0], dg[1]);
      await page.waitForFunction(() => LA.shell.round.st.tries === 1);
      eq(await page.evaluate(() => LA.shell.round.st.err), [dg[2]], 'falsches Feld: Fehlercode ' + dg[2]);
      eq(await page.locator('.r1 .gr-feldmarke.is-wahl').count(), 1, 'gewähltes Feld markiert');
    }
  }

  section('Welches Programm passt? Karte antippen');
  await page.goto(url('welches', 4, 'Fuchs'));
  {
    const t = await aufgabe(page);
    eq(await page.locator('.r1-karte').count(), 4, 'Forscher: vier Karten');
    ok(await page.locator('.r1 .gr-pfad-linie').count() === 1, 'Weg eingezeichnet');
    const falsch = page.locator('.r1-karte:not([data-value=\'' + t.solution + '\'])').first();
    await falsch.click(); await falsch.click();
    await page.waitForFunction(() => LA.shell.round.st.tries === 2);
    ok(await page.locator('.r1 .gr-pfad-nr').count() > 0, 'Hilfe 1: Schritte auf dem Weg nummeriert');
    ok(await page.locator('.r1 .gr-sicht-vorn').count() === 1, 'Hilfe 1 in Stufe 4: Pfeile aus Sicht von Pixel');
    await page.locator('.r1-karte[data-value=\'' + t.solution + '\']').click();
    await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok && LA.shell.round.last.hint === 1), 'richtige Karte nach Hilfe 1');
  }

  section('Sammle alles ein, Kürzester Weg, Zu zweit');
  for (const [modus, stufe, profil] of [['sammeln', 2, 'S'], ['kurz', 4, 'Fuchs'], ['partner', 1, 'S']]) {
    await page.goto(url(modus, stufe, profil));
    const t = await aufgabe(page);
    if (modus === 'kurz') {
      eq(await page.locator('.prompt').textContent(), `Pixel will zum Stern. Schaffst du es mit ${t.opt} Blöcken?`, 'Kürzester Weg: Zahl der Blöcke in der Aufgabe');
      eq(await page.locator('.r1 .bl-info').textContent(), `0 von ${t.opt + 2} Blöcken`, 'Kürzester Weg: höchstens zwei Blöcke mehr');
    }
    if (modus === 'partner') {
      eq(await page.locator('.r1-rolle').textContent(), 'Kind 1 sagt an. Kind 2 legt. Danach tauscht ihr.', 'Zu zweit: Rollen');
      ok(await page.locator('.r1 .gr-pfad-linie').count() === 1, 'Zu zweit: Weg zum Ansagen eingezeichnet');
    }
    await legeAntippen(page, t.loesung);
    await start(page); await wartenAufWeiter(page);
    ok(await page.evaluate(() => LA.shell.round.last.ok), modus + ': gelöst');
    if (modus === 'sammeln') eq(await page.locator('.r1 .gr-ding').count(), 0, 'Sammeln: alles eingesammelt');
    if (modus === 'partner') { await weiter(page); eq(await page.locator('.r1-rolle').textContent(), 'Kind 2 sagt an. Kind 1 legt. Danach tauscht ihr.', 'Zu zweit: Rollen getauscht'); }
  }

  section('Lernweg F: erst ein gelöstes Beispiel');
  await page.goto(url('legen', 3, 'F'));
  ok(await page.locator('.stage.is-example').count() === 1, 'Beispiel wird gezeigt');
  ok(await page.locator('.r1 .bl-programm .bl-block').count() > 0, 'Beispiel: Lösungsprogramm liegt');
  ok(await page.locator('.r1 .gr-sicht-vorn').count() === 1, 'Lernweg F: Pfeile aus Sicht von Pixel');
  await page.locator('.bubble-actions .btn').click();
  ok(await page.evaluate(() => !!LA.shell.task && LA.shell.task.data.art === 'legen'), 'danach die erste Aufgabe');
  eq(await page.locator('.r1 .bl-programm .bl-block').count(), 0, 'Aufgabe: Programm ist leer');

  section('Layout in vier Formaten (dazu Handy)');
  for (const [modus, stufe, profil] of [['legen', 4, 'Fuchs'], ['partner', 2, 'Fuchs'], ['welches', 4, 'Fuchs'], ['ankommen', 4, 'Fuchs'], ['sammeln', 1, 'S']]) {
    await page.goto(url(modus, stufe, profil, { seed: 8 }));
    if (modus === 'legen' || modus === 'partner') {               // volles Programm: der Streifen scrollt in sich, der Arbeitsbereich nicht
      const max = await page.evaluate(() => LA.shell.task._ui.ed.m.o.maxBloecke || 0);
      const t = await aufgabe(page); const bl = Array.from({ length: max }, (_, i) => t.loesung[i % t.loesung.length]);
      await legeAntippen(page, bl);
      eq(await page.locator('.r1 .bl-programm .bl-block').count(), max, modus + ': ' + max + ' Blöcke gelegt');
      const z = await page.evaluate(() => { const p = document.querySelector('.r1 .bl-programm'), a = p.getBoundingClientRect(), bl = [...p.querySelectorAll('.bl-block')];
        const l = bl[bl.length - 1].getBoundingClientRect();
        return { zeilen: new Set(bl.map(b => Math.round(b.getBoundingClientRect().top))).size, rollt: p.scrollWidth > p.clientWidth + 1, letzte: l.left >= a.left - 1 && l.right <= a.right + 1,
          schmal: document.querySelector('.r1 .bl').classList.contains('is-schmal'), breite: Math.round(bl[0].getBoundingClientRect().width) >= 48 }; });
      eq(z, { zeilen: 1, rollt: false, letzte: true, schmal: true, breite: true }, modus + ': alle Karten in einer Zeile, verkleinert (nur Symbol, ≥ 48 px), nichts zu rollen');
    }
    for (const [fmt, [w, h]] of Object.entries(FORMATE)) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(300);
      const issues = await layoutIssues(page);
      if (fmt !== 'handy') ok(!issues.length, `${modus} ${fmt}: ${issues.join('; ')}`);   // Handy: Arbeitsbereich darf scrollen
      const m = await page.evaluate(() => {
        const s = document.querySelector('.r1 svg.gr').getBoundingClientRect(), t = LA.shell.task.data.welt;
        return { feld: s.width / t.b, unten: s.bottom, breit: document.scrollingElement.scrollWidth <= innerWidth + 1 };
      });
      ok(m.breit, `${modus} ${fmt}: nicht breiter als der Bildschirm`);
      if ((modus === 'legen' || modus === 'partner') && w > h) ok(await page.evaluate(() => { const p = document.querySelector('.r1 .bl-programm'); return p.scrollWidth <= p.clientWidth + 1; }), `${modus} ${fmt}: volles Programm in einer Zeile ohne Rollen`);
      if (modus === 'ankommen') ok(await page.evaluate(() => { const p = document.querySelector('.r1 .bl-programm'), a = p.getBoundingClientRect();
        return [...p.querySelectorAll('.bl-block')].every(b => { const r = b.getBoundingClientRect(); return r.left >= a.left - 1 && r.right <= a.right + 1 && r.bottom <= a.bottom + 1; }); }), `${modus} ${fmt}: ganzes Programm ohne Rollen lesbar`);
      ok(m.feld >= 37, `${modus} ${fmt}: Felder groß genug für Pixel (${Math.round(m.feld)} px)`);
      if (fmt !== 'handy') ok(m.unten <= h + 1, `${modus} ${fmt}: Spielfeld ganz zu sehen`);
      if (SHOTS && name === 'Chromium') {
        fs.mkdirSync(path.join(__dirname, 'screenshots', 'r1_wege'), { recursive: true });
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'r1_wege', `${modus}_${fmt}.png`), fullPage: fmt === 'handy' });
      }
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }

  eq(ctx.network, [], 'keine Zugriffe ins Internet');
  eq(fehler, [], 'keine Fehler auf der Seite');
  await ctx.close();
  await browser.close();
}

main('r1_wege', run).catch(e => { console.error(e); process.exit(1); });
