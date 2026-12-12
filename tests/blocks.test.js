/* Tests des Blockeditors ohne Browser (core/components/blocks.js), Auftrag 4.   node tests/blocks.test.js
   Datenmodell (Einfügen, Verschieben, Entfernen, Felder, Rückgängig/Wiederholen, Palette, Höchstzahl, feste Blöcke, Lückenprogramm,
   Einfügestellen) und Blocktexte (Anzeige und Vorlesen). Bedienung im Browser prüft tests/e2e_blocks.js. */
'use strict';
const assert = require('assert');
const path = require('path');
const ROOT = path.join(__dirname, '..');
globalThis.LA_DATA = { manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'components/programm.js', 'components/blocks.js'].forEach(f => require(path.join(ROOT, 'core', f)));
const LA = globalThis.LA;
const BL = LA.Blocks;

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const prog = (...tue) => ({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue }] });
const B = (b, felder, tue, sonst) => Object.assign({ b }, felder, tue ? { tue } : {}, sonst ? { sonst } : {});
const stelle = (...pfad) => ({ pfad });

test('Vorlagen: Grundwerte je Block, Aliasse, gültig nach programm.js', () => {
  for (const name of Object.keys(LA.Programm.BLOECKE)) {
    const b = BL.vorlage(name);
    assert.strictEqual(b.b, name);
    assert.deepStrictEqual(LA.Programm.pruefe(prog(b)), [], name);
  }
  assert.deepStrictEqual(BL.vorlage('falls_sonst'), { b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [], sonst: [] });
  assert.deepStrictEqual(BL.vorlage('falls'), { b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [] });
  assert.deepStrictEqual(BL.vorlage({ b: 'gehenach', r: 'links' }), { b: 'gehenach', r: 'links' });
  assert.deepStrictEqual(BL.vorlage('gehe'), { b: 'gehe', n: 1 });
  assert.strictEqual(BL.vorlage('kaputt'), null);
});

test('Einfügen, Verschieben, Entfernen; Export ohne interne Marken', () => {
  const m = BL.modell(prog());
  assert.ok(m.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 0)));
  assert.ok(m.einfuegen({ b: 'drehe', r: 'rechts' }, stelle(0, 'tue', 1)));
  assert.ok(m.einfuegen(BL.vorlage('wiederhole'), stelle(0, 'tue', 0)));
  assert.ok(m.einfuegen({ b: 'gehe', n: 3 }, stelle(0, 'tue', 0, 'tue', 0)));
  assert.deepStrictEqual(m.programm(), prog(B('wiederhole', { n: 2 }, [B('gehe', { n: 3 })]), B('gehe', { n: 1 }), B('drehe', { r: 'rechts' })));
  assert.strictEqual(m.anzahl(), 4);
  // nach hinten verschieben in derselben Liste: Zielstelle zählt vor dem Herausnehmen
  assert.ok(m.verschieben([0, 'tue', 1], stelle(0, 'tue', 3)));
  assert.deepStrictEqual(m.programm().skripte[0].tue.map(b => b.b), ['wiederhole', 'drehe', 'gehe']);
  // nach hinten in die Mitte: [w, drehe, gehe] → Block 0 vor Block 2 → [drehe, w, gehe]
  const m2 = BL.modell(prog(B('gehe', { n: 1 }), B('drehe', { r: 'links' }), B('gehe', { n: 5 })));
  assert.deepStrictEqual(m2.verschieben([0, 'tue', 0], stelle(0, 'tue', 2)), [0, 'tue', 1], 'neuer Pfad');
  assert.deepStrictEqual(m2.programm().skripte[0].tue.map(b => b.n || b.r), ['links', 1, 5]);
  // aus einer Liste in eine spätere Klammer derselben Liste: Pfad der Klammer rückt nach
  const m3 = BL.modell(prog(B('gehe', { n: 1 }), B('wiederhole', { n: 2 }, [])));
  assert.deepStrictEqual(m3.verschieben([0, 'tue', 0], stelle(0, 'tue', 1, 'tue', 0)), [0, 'tue', 0, 'tue', 0]);
    // in die Klammer hinein, an den Anfang
  assert.ok(m.verschieben([0, 'tue', 1], stelle(0, 'tue', 0, 'tue', 0)));
  assert.deepStrictEqual(m.programm(), prog(B('wiederhole', { n: 2 }, [B('drehe', { r: 'rechts' }), B('gehe', { n: 3 })]), B('gehe', { n: 1 })));
  // nicht in sich selbst
  assert.strictEqual(m.verschieben([0, 'tue', 0], stelle(0, 'tue', 0, 'tue', 1)), false);
  // an dieselbe Stelle: keine Änderung, kein Eintrag zum Rückgängigmachen
  const vorher = m.verlauf();
  assert.strictEqual(m.verschieben([0, 'tue', 1], stelle(0, 'tue', 1)), false);
  assert.strictEqual(m.verschieben([0, 'tue', 1], stelle(0, 'tue', 2)), false);
  assert.strictEqual(m.verlauf(), vorher);
  assert.strictEqual(m.unter([0, 'tue', 0]), 3, 'Klammer mit Inhalt zählt 3 Blöcke');
  assert.ok(m.entfernen([0, 'tue', 0]));
  assert.deepStrictEqual(m.programm(), prog(B('gehe', { n: 1 })));
  assert.strictEqual(m.entfernen([0, 'tue', 5]), false);
  assert.strictEqual(m.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 7)), false, 'Stelle hinter dem Ende');
  assert.strictEqual(m.einfuegen(BL.vorlage('gehe'), stelle(0, 'sonst', 0)), false, 'keine solche Liste');
  assert.ok(!JSON.stringify(m.programm()).includes('"_'), 'keine internen Marken im Export');
});

test('Felder setzen: Bereich, Auswahl, Text, Bedingung; ungültig wird abgelehnt', () => {
  const m = BL.modell(prog(B('gehe', { n: 1 }), B('drehe', { r: 'links' }), B('sage', { text: 'Hallo' }), B('falls', { bed: { t: 'frei', wo: 'vorn' } }, [])));
  assert.ok(m.setze([0, 'tue', 0], 'n', 5));
  assert.strictEqual(m.setze([0, 'tue', 0], 'n', 100), false, 'gehe höchstens 99');
  assert.strictEqual(m.setze([0, 'tue', 0], 'n', 2.5), false);
  assert.ok(m.setze([0, 'tue', 1], 'r', 'rechts'));
  assert.strictEqual(m.setze([0, 'tue', 1], 'r', 'oben'), false, 'drehe nur links/rechts');
  assert.ok(m.setze([0, 'tue', 2], 'text', 'x'.repeat(40)));
  assert.strictEqual(m.setze([0, 'tue', 2], 'text', 'x'.repeat(41)), false, 'Text höchstens 40 Zeichen');
  assert.ok(m.setze([0, 'tue', 3], ['bed', 'wo'], 'links'));
  assert.ok(m.setze([0, 'tue', 3], 'bed', { t: 'beruehrt', was: 'rand' }));
  assert.strictEqual(m.setze([0, 'tue', 3], 'bed', { t: 'und' }), false);
  assert.strictEqual(m.setze([0, 'tue', 3], 'gibtsnicht', 1), false);
  assert.deepStrictEqual(m.programm(), prog(B('gehe', { n: 5 }), B('drehe', { r: 'rechts' }), B('sage', { text: 'x'.repeat(40) }), B('falls', { bed: { t: 'beruehrt', was: 'rand' } }, [])));
  assert.strictEqual(m.setze([0, 'tue', 0], 'n', 5), false, 'gleicher Wert: keine Änderung');
});

test('Rückgängig und Wiederholen', () => {
  const m = BL.modell(prog());
  assert.ok(!m.kannRueck() && !m.kannWieder());
  m.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 0));
  m.setze([0, 'tue', 0], 'n', 4);
  m.einfuegen(BL.vorlage('drehe'), stelle(0, 'tue', 1));
  const s3 = JSON.stringify(m.programm());
  assert.ok(m.rueckgaengig());
  assert.deepStrictEqual(m.programm(), prog(B('gehe', { n: 4 })));
  assert.ok(m.rueckgaengig());
  assert.deepStrictEqual(m.programm(), prog(B('gehe', { n: 1 })));
  assert.ok(m.wiederholen() && m.wiederholen());
  assert.strictEqual(JSON.stringify(m.programm()), s3);
  assert.ok(!m.wiederholen());
  m.rueckgaengig();
  m.entfernen([0, 'tue', 0]);                             // neue Änderung verwirft das Wiederholen
  assert.ok(!m.kannWieder());
  while (m.rueckgaengig());
  assert.deepStrictEqual(m.programm(), prog());
  // höchstens 50 Schritte zurück
  for (let i = 0; i < 60; i++) m.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 0));
  let n = 0; while (m.rueckgaengig()) n++;
  assert.strictEqual(n, 50);
});

test('Palette, Höchstzahl, nur lesen', () => {
  const m = BL.modell(prog(), { palette: [{ b: 'gehenach', r: 'oben' }, { b: 'gehenach', r: 'rechts' }, 'drehe'], maxBloecke: 2 });
  assert.strictEqual(m.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 0)), false, 'nicht in der Palette');
  assert.ok(m.einfuegen({ b: 'gehenach', r: 'links' }, stelle(0, 'tue', 0)), 'gleicher Block, anderer Wert ist erlaubt');
  assert.ok(m.einfuegen(BL.vorlage('drehe'), stelle(0, 'tue', 0)));
  assert.ok(m.voll());
  assert.strictEqual(m.einfuegen(BL.vorlage('drehe'), stelle(0, 'tue', 0)), false, 'Höchstzahl');
  assert.ok(m.verschieben([0, 'tue', 0], stelle(0, 'tue', 2)), 'Verschieben geht auch, wenn voll');
  const r = BL.modell(prog(B('gehe', { n: 1 })), { readonly: true });
  assert.strictEqual(r.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 0)), false);
  assert.strictEqual(r.entfernen([0, 'tue', 0]), false);
  assert.strictEqual(r.setze([0, 'tue', 0], 'n', 3), false);
  assert.deepStrictEqual(r.stellen(), []);
});

test('Feste Blöcke: bleiben stehen, Felder änderbar, Leeren lässt sie da', () => {
  const m = BL.modell(prog(B('gehe', { n: 1 }), B('drehe', { r: 'links' })), { fest: [[0, 'tue', 1]] });
  assert.ok(m.ist([0, 'tue', 1]).fest && !m.ist([0, 'tue', 0]).fest);
  assert.strictEqual(m.entfernen([0, 'tue', 1]), false);
  assert.strictEqual(m.verschieben([0, 'tue', 1], stelle(0, 'tue', 0)), false);
  assert.ok(m.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 0)));
  assert.ok(m.ist([0, 'tue', 2]).fest, 'Marke wandert mit dem Block');
  assert.ok(m.setze([0, 'tue', 2], 'r', 'rechts'));
  assert.strictEqual(m.leeren(), 2);
  assert.deepStrictEqual(m.programm(), prog(B('drehe', { r: 'rechts' })));
  m.rueckgaengig();
  assert.strictEqual(m.anzahl(), 3);
  assert.ok(m.ist([0, 'tue', 2]).fest, 'Marke übersteht Rückgängig');
});

test('Lückenprogramm: nur Lücken füllen, sonst alles fest; Export erst ohne offene Lücken vollständig', () => {
  const loesung = prog(B('gehe', { n: 2 }), B('wiederhole', { n: 3 }, [B('gehe', { n: 1 }), B('drehe', { r: 'rechts' })]), B('gehe', { n: 1 }));
  const m = BL.modell(loesung, { luecken: [[0, 'tue', 0], [0, 'tue', 1, 'tue', 1]] });
  assert.strictEqual(m.offen(), 2);
  assert.strictEqual(m.anzahl(), 3, 'Lücken zählen nicht als Block');
  assert.deepStrictEqual(m.stellen().map(s => [s.pfad, s.art]), [[[0, 'tue', 0], 'luecke'], [[0, 'tue', 1, 'tue', 1], 'luecke']]);
  assert.deepStrictEqual(m.programm(), prog(B('wiederhole', { n: 3 }, [B('gehe', { n: 1 })]), B('gehe', { n: 1 })), 'offene Lücken fehlen im Export');
  assert.strictEqual(m.entfernen([0, 'tue', 2]), false, 'vorgegebener Block');
  assert.strictEqual(m.setze([0, 'tue', 1], 'n', 4), false, 'vorgegebene Werte sind fest');
  assert.strictEqual(m.einfuegen(BL.vorlage('gehe'), stelle(0, 'tue', 3)), false, 'keine freie Stelle');
  assert.ok(m.einfuegen({ b: 'drehe', r: 'links' }, { pfad: [0, 'tue', 1, 'tue', 1] }));
  assert.ok(m.setze([0, 'tue', 1, 'tue', 1], 'r', 'rechts'), 'eingesetzter Block ist änderbar');
  assert.ok(m.verschieben([0, 'tue', 1, 'tue', 1], { pfad: [0, 'tue', 0] }), 'von Lücke zu Lücke');
  assert.deepStrictEqual(m.stellen().map(s => s.pfad), [[0, 'tue', 0], [0, 'tue', 1, 'tue', 1]], 'gefüllte Lücke bleibt Einfügestelle (Tauschen)');
  assert.strictEqual(m.einfuegen(BL.vorlage('gehe'), { pfad: [0, 'tue', 0] }), false, 'gefüllte Lücke: erst leeren');
  assert.strictEqual(m.offen(), 1);
  assert.ok(m.entfernen([0, 'tue', 0]));
  assert.strictEqual(m.offen(), 2, 'Entfernen macht wieder eine Lücke');
  m.einfuegen({ b: 'gehe', n: 2 }, { pfad: [0, 'tue', 0] });
  m.einfuegen({ b: 'drehe', r: 'rechts' }, { pfad: [0, 'tue', 1, 'tue', 1] });
  assert.strictEqual(m.offen(), 0);
  assert.deepStrictEqual(m.programm(), loesung);
  assert.strictEqual(m.leeren(), 2);
  assert.strictEqual(m.offen(), 2);
});

test('Einfügestellen: jede Liste, auch leere Klammern und sonst', () => {
  const m = BL.modell({ v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [B('falls', { bed: { t: 'muenze' } }, [], []), B('gehe', { n: 1 })] }, { wenn: { typ: 'angetippt' }, tue: [] }] });
  assert.deepStrictEqual(m.stellen().map(s => s.pfad.join('.')), ['0.tue.0', '0.tue.0.tue.0', '0.tue.0.sonst.0', '0.tue.1', '0.tue.2', '1.tue.0']);
  assert.deepStrictEqual(m.stellen([0, 'tue', 0]).map(s => s.pfad.join('.')), ['0.tue.0', '0.tue.1', '0.tue.2', '1.tue.0'], 'beim Verschieben nicht in sich selbst');
});

test('Unbekannte Blöcke bleiben erhalten und lassen sich entfernen', () => {
  const m = BL.modell(prog(B('fliege', { hoch: 3 }), B('gehe', { n: 1 })));
  assert.ok(m.ist([0, 'tue', 0]).unbekannt);
  assert.deepStrictEqual(m.programm().skripte[0].tue[0], { b: 'fliege', hoch: 3 });
  assert.ok(m.entfernen([0, 'tue', 0]));
  assert.deepStrictEqual(m.programm(), prog(B('gehe', { n: 1 })));
});

test('Blocktexte: Anzeige in Teilen, Einzahl/Mehrzahl, Vorlesen', () => {
  const txt = b => BL.text(b);
  assert.strictEqual(txt({ b: 'gehe', n: 1 }), 'gehe 1 Schritt');
  assert.strictEqual(txt({ b: 'gehe', n: 3 }), 'gehe 3 Schritte');
  assert.strictEqual(txt({ b: 'gehenach', r: 'oben' }), 'gehe nach oben');
  assert.strictEqual(txt({ b: 'gehenach', r: 'links', n: 2 }), 'gehe 2 Schritte nach links');
  assert.strictEqual(txt({ b: 'drehe', r: 'rechts' }), 'drehe dich nach rechts');
  assert.strictEqual(txt({ b: 'wiederhole', n: 4, tue: [] }), 'wiederhole 4-mal');
  assert.strictEqual(txt({ b: 'falls', bed: { t: 'frei', wo: 'vorn' }, tue: [] }), 'falls das Feld vorn frei ist');
  assert.strictEqual(txt({ b: 'bis', bed: { t: 'beruehrt', was: 'rand' }, tue: [] }), 'wiederhole bis ich den Rand berühre');
  assert.strictEqual(txt({ b: 'warte', n: 1 }), 'warte 1 Sekunde');
  assert.strictEqual(txt({ b: 'sage', text: 'Hallo' }), 'sage „Hallo“');
  assert.strictEqual(txt({ b: 'gehe', n: { zufall: [1, 6] } }), 'gehe Zufall 1 bis 6 Schritte');
  assert.strictEqual(txt({ b: 'fliege' }), 'unbekannter Block');
  assert.strictEqual(BL.ereignisText({ typ: 'start' }), 'Wenn Start gedrückt');
  const teile = BL.teile({ b: 'gehe', n: 2 });
  assert.deepStrictEqual(teile, [{ text: 'gehe' }, { feld: 'n', text: '2', art: 'wert' }, { text: 'Schritte' }]);
  assert.deepStrictEqual(BL.teile({ b: 'falls', bed: { t: 'frei', wo: 'links' }, tue: [] }).map(t => t.feld || t.text), ['falls', 'bed']);
  const v = BL.vorlesen(prog(B('gehe', { n: 2 }), B('wiederhole', { n: 2 }, [B('drehe', { r: 'links' })])));
  assert.strictEqual(v, 'Wenn Start gedrückt: gehe 2 Schritte. wiederhole 2-mal: drehe dich nach links. Ende der Wiederholung.');
  // keine verbotenen Wörter (4.4)
  const alle = Object.entries(LA_DATA.texts).filter(([k]) => k.startsWith('bl.')).map(([, s]) => JSON.stringify(s)).join(' ');
  for (const w of ['Code', 'Bug', 'Sprite', 'Loop', 'Script', 'Skript']) assert.ok(!new RegExp('\\b' + w + '\\b', 'i').test(alle), w);
});

test('Jeder Block der Stufen 1 bis 6 hat Text, Symbol und Kategorie', () => {
  for (const [name, d] of Object.entries(LA.Programm.BLOECKE)) {
    const b = BL.vorlage(name);
    assert.ok(BL.text(b) && !/[{}]|^bl\./.test(BL.text(b)), name + ': ' + BL.text(b));
    assert.ok(BL.symbol(b).startsWith('<svg'), name + ' Symbol');
    assert.ok(BL.KATEGORIEN[d.kat], name + ' Kategorie ' + d.kat);
  }
  for (const [k, kat] of Object.entries(BL.KATEGORIEN)) assert.ok(kat.farbe && kat.form && LA.t('bl.kat.' + k) !== 'bl.kat.' + k, k);
  const formen = new Set(Object.values(BL.KATEGORIEN).map(k => k.form));
  assert.ok(formen.size >= 4, 'Kategorien unterscheiden sich auch in der Form');
});

test('Bedingungen verdecken (Auftrag 13): Kopie mit Platzhalter, Vorlesen ohne die Bedingung, Original unverändert', () => {
  const p = prog(B('falls', { bed: { t: 'frei', wo: 'links' } }, [B('gehe', { n: 1 })], [B('drehe', { r: 'rechts' })]), B('bis', { bed: { t: 'beruehrt', was: 'rand' } }, [B('gehe', { n: 1 })]));
  const v = BL.verdeckeBed(p);
  assert.ok(/frei/.test(BL.vorlesen(p)) && /Rand/.test(BL.vorlesen(p)));
  const s = BL.vorlesen(v);
  assert.ok(!/frei|Rand/.test(s) && (s.match(/… \?/g) || []).length === 2, s);
  assert.deepStrictEqual(p.skripte[0].tue[0].bed, { t: 'frei', wo: 'links' }, 'Original bleibt');
  assert.strictEqual(BL.text(v.skripte[0].tue[0].tue[0]), BL.text(p.skripte[0].tue[0].tue[0]), 'Befehle unverändert');
  // nur bestimmte Bedingungen (Liste von Pfaden): die andere bleibt lesbar
  const nur = BL.verdeckeBed(p, [[0, 'tue', 0]]), sn = BL.vorlesen(nur);
  assert.ok(!/frei/.test(sn) && /Rand/.test(sn) && (sn.match(/… \?/g) || []).length === 1, sn);
  assert.deepStrictEqual(BL.verdeckeBed(p, []), p, 'leere Liste: nichts verdeckt');
  assert.deepStrictEqual(p.skripte[0].tue[0].bed, { t: 'frei', wo: 'links' }, 'Original bleibt');
});
test('Ereignis eines Skripts wählen (Auftrag 12): nur aus der Liste, mit Rückgängig, nicht beim Lesen', () => {
  const zwei = { v: 1, skripte: [{ wenn: { typ: 'start' }, tue: [B('sage', { text: 'Hallo' })] }, { wenn: { typ: 'start' }, tue: [] }] };
  const wahl = [{ typ: 'start' }, { typ: 'angetippt' }, { typ: 'knopf', name: 'A' }, { typ: 'knopf', name: 'B' }];
  const m = BL.modell(zwei, { ereignisWahl: wahl });
  assert.ok(m.setzeEreignis(0, { typ: 'knopf', name: 'B' }));
  assert.deepStrictEqual(m.programm().skripte[0], { wenn: { typ: 'knopf', name: 'B' }, tue: [B('sage', { text: 'Hallo' })] });
  assert.strictEqual(m.setzeEreignis(1, { typ: 'knopf', name: 'C' }), false, 'nicht in der Liste');
  assert.strictEqual(m.setzeEreignis(1, { typ: 'taste', richtung: 'oben' }), false, 'nicht in der Liste');
  assert.strictEqual(m.setzeEreignis(5, { typ: 'start' }), false, 'kein Skript 5');
  assert.strictEqual(m.setzeEreignis(1, { typ: 'start' }), false, 'unverändert');
  assert.ok(m.rueckgaengig());
  assert.deepStrictEqual(m.programm(), zwei);
  const frei = BL.modell(zwei);
  assert.ok(frei.setzeEreignis(1, { typ: 'nachricht', name: 'los' }), 'ohne Liste: jedes gültige Ereignis');
  assert.strictEqual(frei.setzeEreignis(1, { typ: 'gibtsnicht' }), false);
  assert.strictEqual(frei.setzeEreignis(1, { typ: 'knopf' }), false, 'Name fehlt');
  assert.strictEqual(BL.modell(zwei, { readonly: true }).setzeEreignis(0, { typ: 'angetippt' }), false);
  assert.strictEqual(BL.ereignisText({ typ: 'knopf', name: 'A' }), 'Wenn Knopf A gedrückt');
  assert.strictEqual(BL.ereignisKurz({ typ: 'knopf', name: 'A' }), 'Wenn Knopf A');
  for (const typ of Object.keys(LA.Programm.EREIGNISSE)) assert.ok(LA.t('bl.evk.' + typ) !== 'bl.evk.' + typ, 'Kurzform ' + typ);
  assert.ok(LA.t('bl.ev.verdeckt') !== 'bl.ev.verdeckt' && LA.t('bl.ev.wahl') !== 'bl.ev.wahl');
});

test('Programmteile (Auftrag 15): neuer Teil mit Ereignis aus der Liste, Teil entfernen, mindestens einer bleibt, höchstens 8', () => {
  const wahl = [{ typ: 'start' }, { typ: 'angetippt' }, { typ: 'knopf', name: 'Los' }];
  const m = BL.modell(prog(B('gehe', { n: 1 })), { ereignisWahl: wahl });
  assert.strictEqual(m.neuesSkript({ typ: 'angetippt' }), 1);
  assert.deepStrictEqual(m.programm().skripte[1], { wenn: { typ: 'angetippt' }, tue: [] });
  assert.strictEqual(m.neuesSkript({ typ: 'taste', richtung: 'oben' }), false, 'nicht in der Liste');
  assert.ok(m.einfuegen('sage', { pfad: [1, 'tue', 0] }));
  assert.ok(m.entferneSkript(0));
  assert.deepStrictEqual(m.programm().skripte.map(s => s.wenn.typ), ['angetippt']);
  assert.strictEqual(m.entferneSkript(0), false, 'der letzte Teil bleibt');
  assert.ok(m.rueckgaengig());
  assert.strictEqual(m.programm().skripte.length, 2);
  for (let i = 0; i < 10; i++) m.neuesSkript({ typ: 'start' });
  assert.strictEqual(m.programm().skripte.length, 8, 'höchstens 8 Teile je Figur');
  assert.strictEqual(BL.modell(prog(), { readonly: true }).neuesSkript({ typ: 'start' }), false);
  const fest = BL.modell(prog(B('gehe', { n: 1 }), B('gehe', { n: 1 })), { fest: [[0, 'tue', 0]] });
  fest.neuesSkript({ typ: 'start' });
  assert.strictEqual(fest.entferneSkript(0), false, 'Teil mit festen Blöcken bleibt');
});

test('Namen und Figuren anzeigen (Auftrag 15): Berühren zeigt den Namen der Figur, „figur“ heißt „eine Figur“; Text oder Zähler', () => {
  BL.figurNamen({ f2: 'Katze' });
  assert.strictEqual(BL.bedText({ t: 'beruehrt', was: 'f2' }), 'ich Katze berühre');
  assert.strictEqual(BL.bedText({ t: 'beruehrt', was: 'figur' }), 'ich eine Figur berühre');
  assert.strictEqual(BL.bedText({ t: 'beruehrt', was: 'rand' }), 'ich den Rand berühre');
  BL.figurNamen({});
  assert.strictEqual(BL.text({ b: 'setzetext', feld: 'Anzeige', text: { z: 'Punkte' } }), 'setze Text von Anzeige auf Punkte');
  assert.strictEqual(BL.text({ b: 'setzetext', feld: 'Anzeige', text: 'Hallo' }), 'setze Text von Anzeige auf „Hallo“');
  assert.strictEqual(BL.bedText({ t: 'antwort', text: '7' }), 'die Antwort „7“ ist');
  const m = BL.modell(prog(B('setzetext', { feld: 'A', text: 'x' })));
  assert.ok(m.setze([0, 'tue', 0], 'text', { z: 'Punkte' }));
  assert.strictEqual(m.setze([0, 'tue', 0], 'text', { zufall: [1, 6] }), false);
  assert.ok(m.setze([0, 'tue', 0], 'text', 'neu'));
});

let n = 0;
for (const [name, fn] of tests) {
  try { fn(); n++; console.log('  ✔ ' + name); } catch (e) { console.log('  ✘ ' + name + '\n' + (e.stack || e)); process.exitCode = 1; }
}
console.log(process.exitCode ? `${tests.length - n} von ${tests.length} Tests fehlgeschlagen (Blockeditor).` : `${n} Tests bestanden (Blockeditor).`);
