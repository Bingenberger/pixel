/* Tests der Hefte (Auftrag 9, Heft 2: Auftrag 18).   node tests/heft.test.js
   Lösungen nachgerechnet (heft/aufgaben.json), Seiten ohne Layoutprobleme, Bilder vorhanden und aktuell (aus der App gezeichnet),
   QR-Ziele vorhanden, core/hefte.json und Heftverweise in den Manifesten in beiden Richtungen gleich, Standards bekannt,
   Kindertexte (verbotene Wörter, kein er/sie für Pixel), .ablatt-Dateien aktuell und von abgen angenommen (falls abgen da ist),
   Unplugged-Material vollständig. Den Satz mit abgen (Druckmeldungen) prüft build.py --hefte. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const H = require('../tools/heft/heft.js');
const { pruefe } = require('../tools/heft/pruefen.js');
const HEFTE = { heft1: { seiten: 30, qr: 16 }, heft2: { seiten: 32, qr: 14 } };
const ABGEN = process.env.ABGEN_PATH || path.join(require('os').homedir(), 'abgen');
const WEB = /^WEB = "([^"]+)"/m.exec(fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8'))[1];

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const bilder = json('heft/bilder/bilder.json');
const manifest = app => json('apps/' + app + '/manifest.json');

/** Dateien aus einer .ablatt (ZIP, gespeichert ohne Kompression) */
function entpacke(buf) {
  const aus = {};
  for (let o = 0; buf.readUInt32LE(o) === 0x04034b50;) {
    const n = buf.readUInt16LE(o + 26), x = buf.readUInt16LE(o + 28), size = buf.readUInt32LE(o + 18);
    assert.strictEqual(buf.readUInt16LE(o + 8), 0, 'ZIP ohne Kompression');
    const name = buf.toString('utf8', o + 30, o + 30 + n), start = o + 30 + n + x;
    aus[name] = buf.subarray(start, start + size); o = start + size;
  }
  return aus;
}

test('Alle Heftaufgaben nachgerechnet (LA.Grid.simulate, LA.Buehne.simulate, Zähler, Abläufe wie in a1_alltag)', () => {
  const r = pruefe(H.AUFGABEN());
  assert.deepStrictEqual(r.fehler, []);
  assert.ok(Object.keys(H.AUFGABEN()).length >= 55);
});

test('Heft 2: falsche Lösungen fallen auf (Bühne, Bedingung, Sortiermaschine, Zähler)', () => {
  const auf = H.AUFGABEN();
  const aendern = [
    ['m4.wo.F', t => { t.erwartet.f1 = [t.erwartet.f1[0] + 1, t.erwartet.f1[1]]; }],                 // Pixel stünde woanders
    ['m4.wer', t => { t.fragen[1].wer = ['f2']; }],                                                       // Katze antippen: Katze hat keinen Programmteil
    ['m4.welches', t => { t.loesung = 'knopf:B'; }],                                                      // andere Wirkung
    ['m5.bedingung', t => { t.loesung = 1; }],                                                            // falsche Bedingung
    ['m5.sortier.2', t => { t.loesung[0] = 'A'; }],                                                       // kleines rotes Quadrat nicht in A
    ['m6.tabelle', t => { t.erwartet[3] = 6; }],                                                          // setze statt ändere gerechnet
    ['m6.setzen.1', t => { t.ziel = 3; }],                                                                // mit „setze“ käme 3 heraus
    ['m6.einsammeln', t => { t.erwartet = [1, 2, 3, 4]; }]
  ];
  for (const [id, fn] of aendern) {
    const kaputt = JSON.parse(JSON.stringify(auf)); fn(kaputt[id]);
    assert.ok(pruefe(kaputt).fehler.some(f => f.startsWith(id + ':')), 'nicht erkannt: ' + id);
  }
});

test('Eine falsche Lösung fällt auf', () => {
  const auf = H.AUFGABEN(), t = auf['m2.laeuft.1'] || Object.values(auf).find(a => a.art === 'laeuft');
  const id = Object.keys(auf).find(k => auf[k] === t);
  const kaputt = JSON.parse(JSON.stringify(auf));
  kaputt[id].erwartet = Object.assign({}, kaputt[id].erwartet, { amZiel: !(kaputt[id].erwartet || {}).amZiel });
  assert.ok(pruefe(kaputt).fehler.length > 0, 'geänderte Erwartung bei ' + id + ' nicht erkannt');
});

for (const [HEFT, soll] of Object.entries(HEFTE)) {
  const { plan } = H.heftLaden(HEFT);
  test(`${HEFT}: Heft und Lösungsheft: ${soll.seiten} Seiten, ohne Layoutprobleme, alle Texte und Bilder vorhanden`, () => {
    assert.deepStrictEqual(plan.seiten.map(s => s.nr), Array.from({ length: soll.seiten }, (_, i) => i + 1));
    assert.deepStrictEqual(plan.dateien.flatMap(d => d[1]).sort((a, b) => a - b), plan.seiten.map(s => s.nr));
    for (const loes of [false, true]) {
      const { ctx } = H.bauen(HEFT, loes, bilder);
      assert.deepStrictEqual(ctx.probleme, [], loes ? 'Lösungsheft' : 'Heft');
    }
  });
}

test('Heftbilder vorhanden, Prüfsummen stimmen, keine übrigen Dateien', () => {
  const dateien = fs.readdirSync(H.BILDER).filter(f => f !== 'bilder.json').sort();
  assert.deepStrictEqual(dateien, Object.values(bilder).map(b => b.datei).sort());
  for (const [name, b] of Object.entries(bilder)) {
    const d = fs.readFileSync(path.join(H.BILDER, b.datei));
    assert.strictEqual(crypto.createHash('sha256').update(d).digest('hex'), b.sha256, name);
  }
});

test('Blockbilder und Rasterwelten sehen aus wie in der App (neu gezeichnet aus dist/ = gespeichertes Bild)', async () => {
  let r; try { r = await H.bildRenderer(); } catch (e) { console.log('    (übersprungen: kein Browser – ' + e.message.split('\n')[0] + ')'); return; }
  try {
    const auf = H.AUFGABEN();
    const proben = [['prog_m1.schreiben.S_loesung', 'm1.schreiben.S', 'loesung'], ['prog_m3.doppelt.malt_programm', 'm3.doppelt.malt', 'programm'], ['prog_m2.fehler.F_programm', 'm2.fehler.F', 'programm']]
      .filter(([n]) => bilder[n.replace(/[^a-zA-Z0-9_-]+/g, '-')] || bilder[n]);
    assert.ok(proben.length >= 2, 'Probebilder fehlen');
    for (const [name, id, key] of proben) {
      const b = bilder[name] || bilder[name.replace(/[^a-zA-Z0-9_-]+/g, '-')];
      const png = await r.karte(auf[id][key], false);
      assert.ok(png.equals(fs.readFileSync(path.join(H.BILDER, b.datei))), name + ' ist nicht mehr wie in der App – build.py --heftbilder');
    }
    const w = 'welt_m1.ankommen.1', bw = bilder[w.replace(/[^a-zA-Z0-9_-]+/g, '-')];
    const svg = await r.welt(auf['m1.ankommen.1'].welt);
    assert.strictEqual(svg, fs.readFileSync(path.join(H.BILDER, bw.datei), 'utf8'), w);
  } finally { await r.close(); }
  // Heft 2: Karten aus der App des Moduls (in deren Wurzel, z. B. Wörter auf den Zählerkarten), Bühnen aus r4_ereignisse
  const proben2 = [{ typ: 'prog', aufgabe: 'm6.tabelle', key: 'programm', app: 'r6_zaehler' }, { typ: 'prog', aufgabe: 'm5.weg.S', key: 'programm', app: 'r5_bedingungen' },
    { typ: 'prog', aufgabe: 'm4.wer', key: 'programm', figur: 'f1', variante: 's0', app: 'r4_ereignisse', opts: { skript: 0 } }];
  const auf = H.AUFGABEN();
  for (const app of ['r4_ereignisse', 'r5_bedingungen', 'r6_zaehler']) {
    const r2 = await H.bildRenderer(app);
    try {
      for (const sp of proben2.filter(x => x.app === app)) {
        const b = bilder[H.bildName(sp)]; assert.ok(b, 'Probebild fehlt: ' + H.bildName(sp));
        const png = await r2.karte(H.bildProgramm(sp, auf), false, Object.assign({ wurzel: app.split('_')[0] }, sp.opts));
        assert.ok(png.equals(fs.readFileSync(path.join(H.BILDER, b.datei))), H.bildName(sp) + ' ist nicht mehr wie in der App – build.py --heftbilder');
      }
      if (app === 'r4_ereignisse') {
        const sp = { typ: 'buehne', aufgabe: 'm4.wo.Fuchs', loesung: true }, b = bilder[H.bildName(sp)];
        const { laden } = require('../tools/heft/kern.js');
        const svg = await r2.buehne(H.loesungsBuehne(laden().LA, auf['m4.wo.Fuchs']), { b: 8, h: 6 });
        assert.strictEqual(svg, fs.readFileSync(path.join(H.BILDER, b.datei), 'utf8'), H.bildName(sp));
      }
    } finally { await r2.close(); }
  }
});

for (const [HEFT, soll] of Object.entries(HEFTE)) {
  const { plan } = H.heftLaden(HEFT);
  test(`${HEFT}: QR-Ziele: App gebaut, Modus im Manifest, Adresse auf der veröffentlichten Fassung`, () => {
  let n = 0;
  for (const s of plan.seiten) for (const a of s.apps) {
    const m = manifest(a.app);
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', m.file)), 'dist/' + m.file);
    assert.ok(m.modes.some(x => x.id === a.modus), `S. ${s.nr}: ${a.app} kennt ${a.modus} nicht`);
    const url = H.qrAdresse(m, a, WEB);
    assert.ok(url.startsWith(WEB + m.file + '?') && url.includes('modus=' + a.modus), url);
    if (s.typ === 'tablet') { assert.ok(Object.keys(bilder).some(k => k === H.bildName({ typ: 'qr', ...a }) || k.startsWith(H.bildName({ typ: 'qr', ...a }) + '_')), 'QR-Bild ' + a.app + '/' + a.modus); n++; }
  }
  assert.ok(n >= soll.qr, n + ' QR-Codes');
});

  test(`${HEFT}: core/hefte.json passt zu seiten.js, Verweise in beiden Richtungen gleich`, () => {
  const hefte = json('core/hefte.json'), STD = json('core/standards.json');
  const themen = Object.keys(hefte).filter(k => k.startsWith('P' + plan.heft + '.'));
  assert.deepStrictEqual(themen.sort(), [...new Set(plan.seiten.filter(s => s.modul != null).map(s => H.thema(plan.heft, s.modul)))].sort());
  for (const s of plan.seiten.filter(x => x.modul != null)) {
    const e = hefte[H.thema(plan.heft, s.modul)].seiten[s.nr];
    assert.ok(e, 'Seite ' + s.nr);
    assert.deepStrictEqual(e.apps, s.apps.map(a => a.app + '/' + a.modus));
    for (const st of e.standards) assert.ok(STD.standards ? STD.standards[st] || STD.standards.find?.(x => x.id === st) : JSON.stringify(STD).includes('"' + st + '"'), 'Standard ' + st);
  }
  // Heft → App: jede verlinkte Seite steht im Manifest; App → Heft: jeder P-Verweis zeigt auf eine Seite, die diese App verlinkt
  const soll = H.sollVerweise(HEFT);
  for (const app of fs.readdirSync(path.join(ROOT, 'apps')).filter(a => fs.existsSync(path.join(ROOT, 'apps', a, 'manifest.json')))) {
    const m = manifest(app);
    for (const c of m.competences) {
      const ist = Object.values(c.hefte || {}).flat().filter(r => r.startsWith('P' + plan.heft + '.'));
      assert.deepStrictEqual(ist, ((soll[app] || {})[c.id]) || [], `${app}/${c.id}`);
      for (const r of ist) {
        const [t, , nr] = r.split(/\s+/), seite = hefte[t].seiten[nr];
        assert.ok(seite && seite.apps.some(x => x.startsWith(app + '/') && c.modes.includes(x.split('/')[1])), r + ' in ' + app);
      }
    }
  }
});
}

test('Kindertexte: keine verbotenen Wörter, Pixel nie „er“ oder „sie“', () => {
  const alle = Object.keys(HEFTE).flatMap(h => Object.entries(H.heftLaden(h).texte).map(([k, t]) => [h + ':' + k, t])).concat(Object.entries(json('heft/material/texts.json')));
  for (const [k, t] of alle) {
    assert.ok(!/\b(Code|Bug|Sprite|Loop|Script)s?\b/i.test(t), k + ': ' + t);
    for (const satz of t.split(/(?<=[.!?:])\s+|\n/)) {
      if (/\bPixel\b/.test(satz)) assert.ok(!/\b(er|sie|ihn|ihm|ihr|sein|seine|seinen|seinem)\b/i.test(satz.replace(/\b(Kreise|Male|Schreibe|Lege|Klebt) sie\b/g, '')), k + ': ' + satz);
    }
    assert.ok(!/\b[Ee]r\b/.test(t), k + ': „er“ in ' + t);
  }
});

for (const HEFT of Object.keys(HEFTE)) test(`${HEFT}: .ablatt-Dateien aktuell (wie aus seiten.js gebaut) und von abgen angenommen`, async () => {
  const { plan } = H.heftLaden(HEFT);
  const liste = json('heft/' + HEFT + '/dateien.json');
  assert.deepStrictEqual(liste.dateien.filter(d => d.art === 'heft').flatMap(d => d.seiten).sort((a, b) => a - b), plan.seiten.map(s => s.nr));
  let parse = null;
  try { parse = await H.abgenPruefer(ABGEN); } catch (e) { console.log('    (abgen nicht gefunden, nur Aktualität geprüft: ' + ABGEN + ')'); }
  const fassungen = { heft: H.bauen(HEFT, false, bilder), loesung: H.bauen(HEFT, true, bilder) };
  for (const d of liste.dateien) {
    const z = entpacke(fs.readFileSync(path.join(ROOT, d.pfad)));
    const doc = JSON.parse(z['document.json'].toString('utf8'));
    const seiten = fassungen[d.art].seiten.filter(s => d.seiten.includes(s.def.nr));
    const neu = JSON.parse(JSON.stringify(H.dokument(fassungen[d.art].ctx, seiten, d.datei, d.art === 'loesung', bilder)));
    assert.deepStrictEqual(doc, neu, d.pfad + ' ist nicht aktuell – build.py --hefte');
    for (const a of Object.values(doc.assets)) assert.ok(z['assets/' + a.hash], d.pfad + ': Bild ' + a.id);
    if (parse) { const r = parse(doc); assert.ok(r.ok, d.pfad + ': ' + JSON.stringify(r).slice(0, 400)); }
  }
});

test('Gesetzte Hefte und Unplugged-Material liegen in dist/', () => {
  for (const f of ['hefte/heft1.pdf', 'hefte/loesungsheft1.pdf', 'hefte/heft2.pdf', 'hefte/loesungsheft2.pdf', 'material/befehlskarten.pdf', 'material/bodenraster.pdf', 'material/rollenkarten.pdf', 'material/tafelkarten.pdf', 'material/wortspeicher_plakat.pdf']) {
    const p = path.join(ROOT, 'dist', f);
    assert.ok(fs.existsSync(p), f);
    assert.strictEqual(fs.readFileSync(p).subarray(0, 5).toString(), '%PDF-', f);
  }
  for (const [h, soll] of Object.entries(HEFTE)) {
    const heft = fs.readFileSync(path.join(ROOT, 'dist', 'hefte', h + '.pdf'), 'latin1');
    assert.strictEqual((heft.match(/\/Type\s*\/Page[^s]/g) || []).length, soll.seiten, h + '.pdf hat ' + soll.seiten + ' Seiten');
  }
});

(async () => {
  let n = 0;
  for (const [name, fn] of tests) {
    try { await fn(); n++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n' + (e.stack || e)); process.exitCode = 1; }
  }
  console.log(process.exitCode ? `${tests.length - n} von ${tests.length} Tests fehlgeschlagen (Hefte).` : `${n} Tests bestanden (Hefte).`);
})();
