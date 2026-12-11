/* E2E-Test für Link und QR-Code zu einer Übung (core/link.js, core/qr.js): node tests/e2e_link.js [--shots] [--webkit]
   Beispiel aus dem Auftrag: Kombinier-Werkstatt · Ordne und ergänze · Stufe „Tabelle und Baum“ · Kleine Schritte (lila Eule).
   Prüft Knopf in der Kopfzeile, Vorauswahl, Link, QR-Code, Speichern als Bild, Kopieren, Start über den Link und das Layout. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, layoutIssues, shotAll, main } = require('./e2e_lib.js');
const FILE = path.join(ROOT, 'dist', 'g3_kombinieren.html');
const URL0 = 'file://' + FILE;
const WEB = 'https://bingenberger.github.io/mathe_lernapps/';

async function run(browser, name) {
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  const dlg = page.locator('.link-dlg');
  const pick = async (label, value) => page.locator('.link-dlg select[aria-label="' + label + '"]').selectOption(value);
  const url = () => page.locator('.link-url').inputValue();

  section('Knopf in der Kopfzeile');
  await page.goto(URL0 + '?profil=S');
  await page.locator('.profile-tile').click();
  const btn = page.locator('.top-btn.link');
  eq(await btn.count(), 1, 'Knopf „Link und QR-Code“ in der Kopfzeile');
  eq(await btn.getAttribute('aria-label'), 'Link und QR-Code zu einer Übung', 'Beschriftung des Knopfs');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.top-btn.link').count(), 0, 'eingebettet (embed=1) ohne Knopf');

  section('Vorauswahl: die gewählte Übung');
  await page.goto(URL0 + '?profil=F');
  await page.locator('.profile-tile').click();
  await page.locator('.mode-tile', { hasText: 'Ordne und ergänze' }).click();
  await page.locator('.top-btn.link').click();
  ok(await dlg.isVisible(), 'Fenster öffnet sich');
  eq(await page.locator('.link-dlg select[aria-label="Übung"]').inputValue(), 'ordne', 'gewählte Übung ist vorausgewählt');
  eq(await page.locator('.link-dlg select[aria-label="Lernweg"]').inputValue(), 'F', 'aktueller Lernweg ist vorausgewählt');

  section('Beispiel: Ordne und ergänze, Tabelle und Baum, Kleine Schritte');
  await pick('Stufe', '2');
  eq(await url(), WEB + 'g3_kombinieren.html?modus=ordne&stufe=2&profil=F', 'Link (als Datei geöffnet: Ziel ist die veröffentlichte Fassung)');
  eq(await page.locator('.link-cap').textContent(), 'Kombinier-Werkstatt · Ordne und ergänze · Stufe „Tabelle und Baum“ · Kleine Schritte', 'Beschriftung unter dem QR-Code');
  const qrOk = await page.evaluate(() => {
    const u = document.querySelector('.link-url').value, q = LA.qr.encode(u, 'M');
    const svg = document.querySelector('.link-qr svg'), d = svg.querySelector('path').getAttribute('d');
    let dark = 0; for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) dark++;
    return { modules: (d.match(/M/g) || []).length === dark, box: svg.getAttribute('viewBox') === '0 0 ' + (q.size + 8) + ' ' + (q.size + 8), version: q.version };
  });
  ok(qrOk.modules && qrOk.box, 'QR-Code zeigt genau den Link (Version ' + qrOk.version + ', mit Ruhezone)');
  await page.locator('.link-check input').check();
  eq(await url(), WEB + 'g3_kombinieren.html?modus=ordne&stufe=2&profil=F&lock=1', '„Nur diese Übung“ ergänzt lock=1');
  await page.locator('.link-check input').uncheck();
  await pick('Lernweg', '');
  eq(await url(), WEB + 'g3_kombinieren.html?modus=ordne&stufe=2', 'Lernweg „nicht festlegen“ lässt profil weg');
  await pick('Lernweg', 'F');
  if (name === 'Chromium') await shotAll(page, 'link_dialog');
  else { const issues = await layoutIssues(page); ok(!issues.length, 'Layout Fenster: ' + issues.join('; ')); }

  section('Übungen mit Einschränkungen');
  await pick('Übung', 'forscher');
  eq(await page.locator('.link-dlg select[aria-label="Lernweg"] option').evaluateAll(o => o.map(x => x.value)), ['Fuchs'], 'Forscheraufgabe: nur Lernweg Forscher');
  ok((await url()).includes('modus=forscher') && (await url()).includes('profil=Fuchs'), 'Link der Forscheraufgabe mit profil=Fuchs');
  await pick('Übung', 'duell');
  ok(await page.locator('.link-dlg .link-row:has(select[aria-label="Stufe"])').isHidden(), 'Übung ohne Stufen: keine Stufenauswahl');
  ok(!(await url()).includes('stufe='), 'Übung ohne Stufen: Link ohne stufe');
  await pick('Übung', 'ordne'); await pick('Stufe', '2'); await pick('Lernweg', 'F');

  section('Speichern und Kopieren');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.locator('.link-dlg .btn', { hasText: 'QR-Code speichern' }).click()]);
  ok(dl && dl.suggestedFilename() === 'qr_g3_ordne_stufe2_F.png', 'QR-Code als Bild gespeichert' + (dl ? ' (' + dl.suggestedFilename() + ')' : ''));
  if (dl) { const buf = fs.readFileSync(await dl.path()); ok(buf.slice(1, 4).toString() === 'PNG' && buf.length > 2000, 'gespeicherte Datei ist ein PNG'); }
  ok(await dlg.isVisible(), 'Fenster bleibt nach dem Speichern offen');
  await page.locator('.link-dlg .btn', { hasText: 'Link kopieren' }).click();
  await page.waitForTimeout(200);
  ok((await page.locator('.toast').textContent()).length > 0, 'Rückmeldung nach dem Kopieren');
  await page.locator('.link-dlg .btn', { hasText: 'Schließen' }).click();
  ok(!(await dlg.count()), 'Schließen schließt das Fenster');

  section('Der Link startet die Übung');
  const link = (await page.evaluate(() => LA.link.current.url)).replace(WEB, 'file://' + path.dirname(FILE) + '/');
  const p2 = await newPage(ctx);
  await p2.goto(link);
  await p2.locator('.profile-tile').click();                  // Gast: mit profil= entfällt die Stufenwahl
  await p2.waitForSelector('.screen.round');
  eq(await p2.evaluate(() => [LA.shell.round.modeId, LA.shell.round.level, LA.shell.lp]), ['ordne', 2, 'F'], 'Übung, Stufe und Lernweg wie im Link');
  ok(await p2.locator('.top-btn.link').count() === 1, 'auch während der Runde in der Kopfzeile');
  await p2.locator('.top-btn.link').click();
  eq(await p2.locator('.link-dlg select[aria-label="Übung"]').inputValue(), 'ordne', 'während der Runde: laufende Übung vorausgewählt');
  eq(await p2.locator('.link-dlg select[aria-label="Stufe"]').inputValue(), '2', 'während der Runde: laufende Stufe vorausgewählt');

  section('Einstellungen der App im Link (B3 Rechenart, A5 Figur)');
  {
    const B3 = 'file://' + path.join(ROOT, 'dist', 'b3_rechenstrich.html');
    await page.goto(B3 + '?profil=S');
    await page.locator('.profile-tile').click();
    await page.locator('.top-btn.link').click();
    eq(await page.locator('.link-sets legend').textContent(), 'Einstellungen der App', 'Abschnitt „Einstellungen der App“');
    eq(await page.locator('.link-sets [data-set]').evaluateAll(e => e.map(x => x.dataset.set)), ['material', 'rechenart'], 'alle Einstellungen der App wählbar');
    ok(!(await url()).includes('vorgabe='), 'Voreinstellungen: Link ohne Vorgabe (wie bisher)');
    await page.locator('.link-sets select[data-set="rechenart"]').selectOption('minus');
    const u = await url(), vg = new URL(u).searchParams.get('vorgabe');
    ok(u.includes('modus=') && vg, 'geänderte Einstellung: Link mit Vorgabe');
    eq(await page.evaluate(v => { const b = v.replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(b)))); }, vg), { v: 1, app: 'b3', app_settings: { rechenart: 'minus' } }, 'Vorgabe enthält nur die geänderte Einstellung');
    ok((await page.locator('.link-cap').textContent()).endsWith('mit eigenen Einstellungen'), 'Beschriftung unter dem QR-Code nennt eigene Einstellungen');
    await pick('Übung', 'schritt'); await pick('Stufe', '3');
    const q = (await url()).replace(WEB, 'file://' + path.join(ROOT, 'dist') + '/');
    const c4 = await newContext(browser), p4 = await newPage(c4);   // eigener Kontext: p4.close() im selben Kontext lässt WebKit hängen
    await p4.goto(q);
    if (await p4.locator('.profile-tile').count()) await p4.locator('.profile-tile').click();
    await p4.waitForSelector('.screen.round');
    if (await p4.locator('.stage.is-example').count()) await p4.locator('.bubble-actions .btn').click();
    eq(await p4.evaluate(() => [LA.profiles.settings.app.rechenart, LA.shell.round.modeId, LA.shell.task.data.t.op]), ['minus', 'schritt', '−'], 'der Link startet mit „nur Minus“');
    await c4.close();
    await page.locator('.link-dlg .btn', { hasText: 'Schließen' }).click();
    const A5 = 'file://' + path.join(ROOT, 'dist', 'a5_zahlenstrahl.html');
    await page.goto(A5 + '?profil=S');
    await page.locator('.profile-tile').click();
    await page.locator('.top-btn.link').click();
    await page.locator('.link-sets input[data-set="figur"]').uncheck();
    const vg2 = new URL(await url()).searchParams.get('vorgabe');
    eq((await page.evaluate(v => JSON.parse(decodeURIComponent(escape(atob(v.replace(/-/g, '+').replace(/_/g, '/'))))), vg2)).app_settings, { figur: false }, 'Ankreuzfeld: Figur aus');
    if (name === 'Chromium') await shotAll(page, 'link_einstellungen');
    else { const issues = await layoutIssues(page); ok(!issues.length, 'Layout mit Einstellungen: ' + issues.join('; ')); }
    await page.locator('.link-dlg .btn', { hasText: 'Schließen' }).click();
    await page.goto(URL0 + '?profil=S');
  }

  section('Online-Fassung: Link auf die eigene Adresse');
  {
    const http = require('http');
    const srv = http.createServer((req, res) => {
      const f = path.join(ROOT, 'dist', decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(path.join(ROOT, 'dist')) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(res);
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const origin = 'http://127.0.0.1:' + srv.address().port;
    const c3 = await browser.newContext({ viewport: { width: 1024, height: 768 }, locale: 'de-DE' });
    const p3 = await c3.newPage();
    await p3.goto(origin + '/g3_kombinieren.html?profil=S');
    await p3.locator('.profile-tile').click();
    await p3.locator('.top-btn.link').click();
    ok((await p3.locator('.link-url').inputValue()).startsWith(origin + '/g3_kombinieren.html?modus='), 'im Netz: Link auf die eigene Adresse');
    ok(await p3.locator('.link-note').isHidden(), 'im Netz: kein Hinweis zur Webadresse');
    await c3.close();
    srv.close();
  }

  section('Kleiner Bildschirm');
  await page.setViewportSize({ width: 390, height: 800 });
  await page.reload(); await page.locator('.profile-tile').click();
  const head = await page.evaluate(() => { const r = document.querySelector('.top-btn.link').getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= 0; });
  ok(head, 'Handy hochkant: Knopf in der Kopfzeile sichtbar');
  await page.locator('.top-btn.link').click();
  ok(await page.$eval('.link-dlg', d => d.scrollWidth <= d.clientWidth + 1), 'Handy hochkant: Fenster nicht breiter als der Bildschirm');
  await ctx.close();
  await browser.close();
}

main('link', run).catch(e => { console.error(e); process.exit(1); });
