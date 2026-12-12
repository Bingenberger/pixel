/* messen.js – Hilfe beim Seitenbau: öffnet .ablatt-Dateien in abgen (HTML-Fassung) und nennt Felder, deren Inhalt nicht hineinpasst,
   mit der Höhe, die sie bräuchten. Aufruf: node tools/heft/messen.js <abgen> <datei.ablatt> … */
'use strict';
const path = require('path');
(async () => {
  const [abgen, ...dateien] = process.argv.slice(2);
  const { chromium } = require(process.env.PW_PATH || 'playwright');
  const b = await chromium.launch();
  for (const d of dateien) {
    const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
    await p.goto('file://' + path.join(abgen, 'apps', 'web', 'dist-html', 'abgen.html'));
    await p.getByLabel('Arbeitsblatt einlesen').setInputFiles(path.resolve(d));
    await p.getByTestId('zoom').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1500);
    // alle Seiten anzeigen lassen und messen
    const r = await p.evaluate(() => [...document.querySelectorAll('[data-item-id]')].map(it => {
      const f = [...it.querySelectorAll('.ab-field')].find(x => x.scrollHeight > x.clientHeight + 2 || x.scrollWidth > x.clientWidth + 2);
      if (!f) return null;
      const mmProPx = it.getBoundingClientRect().height ? null : null;
      return { id: it.dataset.itemId, hoch: f.clientHeight, braucht: f.scrollHeight, breit: f.clientWidth, brauchtB: f.scrollWidth };
    }).filter(Boolean));
    console.log(path.basename(path.dirname(d)) + '/' + path.basename(d), JSON.stringify(r));
    await p.close();
  }
  await b.close();
})();
