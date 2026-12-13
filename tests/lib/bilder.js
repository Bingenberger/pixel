/* Gemeinsamer Teil der Bildwerkzeuge (Auftrag 19): Apps des Regals, Seite öffnen, als JPEG speichern.
   Die Bilder entstehen aus dist/ (vorher bauen). Ohne Netz, deutsches Gebietsschema, keine Animationen. */
'use strict';
const fs = require('fs');
const path = require('path');
const pw = require(process.env.PW_PATH || 'playwright');
const ROOT = path.join(__dirname, '..', '..');

/** Apps des Regals (index !== false), mit Manifest */
function regalApps() {
  return fs.readdirSync(path.join(ROOT, 'apps')).sort()
    .map(a => path.join(ROOT, 'apps', a, 'manifest.json')).filter(f => fs.existsSync(f))
    .map(f => JSON.parse(fs.readFileSync(f, 'utf8'))).filter(m => m.index !== false);
}

async function browser() { return pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}); }

/** Seite einer App öffnen und warten, bis sie ruhig ist; Fehler der Seite brechen ab */
async function oeffne(b, m, query, opts = {}) {
  const ctx = await b.newContext({ viewport: opts.viewport || { width: 1024, height: 768 }, deviceScaleFactor: opts.scale || 1, locale: 'de-DE', reducedMotion: 'reduce' });
  await ctx.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const page = await ctx.newPage(), fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  await page.goto('file://' + path.join(ROOT, 'dist', m.file) + '?' + query);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(opts.warte || 900);
  if (fehler.length) throw new Error(m.id + ': ' + fehler.join('; '));
  return { page, ctx };
}

async function speichere(page, datei, qualitaet = 72) {
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  await page.screenshot({ path: datei, type: 'jpeg', quality: qualitaet });
  return fs.statSync(datei).size;
}

/** Studio: statt der leeren Projektliste das Beispiel der ersten Auftragskarte im Editor zeigen */
async function studioBeispiel(page) {
  await page.locator('.st-karten-k').click();
  await page.locator('.st-karte[data-karte="s1a"]').click();
  await page.waitForTimeout(900);
}

module.exports = { ROOT, regalApps, browser, oeffne, speichere, studioBeispiel };
