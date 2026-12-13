/* Bildschirmfotos je Übungsform für das Lehrerhandbuch (Auftrag 19): Tablet quer (1024 × 768), Lernweg Standard
   (Forscher, wenn die Übungsform nur dort vorkommt), fester Zufall, mittlere Stufe.
   node tests/handbuch_bilder.js [app …]   → dist/handbuch/bilder/<datei>_<modus>.jpg */
'use strict';
const path = require('path');
const { ROOT, regalApps, browser, oeffne, speichere, studioBeispiel } = require('./lib/bilder.js');
const nur = process.argv.slice(2);

(async () => {
  const b = await browser();
  let n = 0;
  try {
    for (const m of regalApps().filter(x => !nur.length || nur.includes(x.id) || nur.includes(path.basename(x.file, '.html')))) {
      for (const mo of m.modes) {
        const stufen = mo.levels && mo.levels.length ? mo.levels : (m.levels || []).map(l => l.id);
        const lv = stufen.length ? stufen[Math.floor((stufen.length - 1) / 2)] : null;
        const profil = mo.profiles && mo.profiles.length && !mo.profiles.includes('S') ? mo.profiles[0] : 'S';
        const q = `embed=1&lock=1&profil=${profil}&modus=${mo.id}&seed=11` + (lv != null ? '&stufe=' + lv : '');
        const { page, ctx } = await oeffne(b, m, q, { warte: 1400 });
        if (m.id === 's1') await studioBeispiel(page);
        const ziel = path.join(ROOT, 'dist', 'handbuch', 'bilder', path.basename(m.file, '.html') + '_' + mo.id + '.jpg');
        const kb = Math.round(await speichere(page, ziel, 70) / 1024);
        console.log(`  ${path.relative(ROOT, ziel)}  ${kb} KB`);
        n++;
        await ctx.close();
      }
    }
  } finally { await b.close(); }
  console.log(`${n} Bilder für das Handbuch.`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
