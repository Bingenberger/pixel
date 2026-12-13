/* Vorschaubilder für das Regal (Auftrag 19): je App die erste Übungsform (Studio: Beispiel der ersten Auftragskarte),
   1024 × 768, halb so groß gespeichert.
   node tests/vorschau.js   → dist/vorschau/<datei>.jpg (build.py --index nimmt sie in die Karten auf) */
'use strict';
const path = require('path');
const { ROOT, regalApps, browser, oeffne, speichere, studioBeispiel } = require('./lib/bilder.js');

(async () => {
  const b = await browser();
  try {
    for (const m of regalApps()) {
      const { page, ctx } = await oeffne(b, m, 'embed=1&lock=1&profil=S&seed=11&modus=' + m.modes[0].id, { scale: 0.5, warte: 1400 });
      if (m.id === 's1') await studioBeispiel(page);
      const ziel = path.join(ROOT, 'dist', 'vorschau', path.basename(m.file, '.html') + '.jpg');
      console.log(`  ${path.relative(ROOT, ziel)}  ${Math.round(await speichere(page, ziel) / 1024)} KB`);
      await ctx.close();
    }
  } finally { await b.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
