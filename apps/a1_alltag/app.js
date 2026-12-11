/* a1_alltag – Abläufe im Alltag (Modul 0, CODING_LERNAPPS.md 5.8).
   Übungsformen (D2): ordnen (Bilder eines Ablaufs ordnen, Phase 1) · befolgen (Anleitung für ein Legebild befolgen, 1) ·
   fehlt (fehlenden Schritt finden, 2) · anleitung (eindeutige Anleitung aus Satzbausteinen, 4, zu zweit).
   Abläufe: Schritte mit Bild (symbole.urff.app, nur freigegebene; sonst Textkarte) und Bedingungen „a vor b“.
   Jede Reihenfolge, die alle Bedingungen erfüllt, ist richtig (D7). Legebild: Teile auf einem Brett 3 × 1 bzw. 3 × 3,
   Ortsangaben absolut („oben links“), relativ zum zuletzt gelegten Teil („rechts daneben“) oder zu einem genannten Teil
   („unter das blaue Quadrat“). Eine Anleitung wird wörtlich ausgeführt (ausfuehren); ungenaue Angaben („daneben“) kann Pixel
   nicht ausführen (COMPUTER_VERSTEHT). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const t = (k, p) => LA.t(k, p);
  const h = (...a) => LA.h(...a);

  /* ---------- Abläufe ---------- */
  // [Schritt, Bild]; vor: [a, b] = a kommt vor b. Ohne „vor“: Kette in der angegebenen Reihenfolge.
  const ABLAEUFE = {
    zaehne: { s: [['pasta', 'zahnpasta'], ['putzen', 'zahnbuerste'], ['spuelen', 'becher'], ['abspuelen', 'wasserhahn'], ['trocknen', 'handtuch']],
      vor: [['pasta', 'putzen'], ['putzen', 'spuelen'], ['putzen', 'abspuelen'], ['spuelen', 'trocknen']] },
    kakao: { s: [['becher', 'becher'], ['milch', 'milch'], ['ruehren', 'loeffel'], ['trinken', 'kakao-getraenk']] },
    brot: { s: [['teller', 'teller'], ['brot', 'brot'], ['butter', 'butter'], ['kaese', 'kaese']] },
    blume: { s: [['graben', 'schaufel'], ['samen', 'samen'], ['giessen', 'giesskanne'], ['warten', 'blume']] },
    brief: { s: [['schreiben', 'stift'], ['stecken', 'brief'], ['marke', 'briefmarke'], ['einwerfen', 'briefkasten']],
      vor: [['schreiben', 'stecken'], ['stecken', 'einwerfen'], ['marke', 'einwerfen']] },
    anziehen: { s: [['unterhose', 'unterhose'], ['hose', 'hose'], ['socken', 'socke'], ['schuhe', 'schuh'], ['pulli', 'pullover'], ['jacke', 'jacke']],
      vor: [['unterhose', 'hose'], ['hose', 'schuhe'], ['socken', 'schuhe'], ['pulli', 'jacke']] },
    kuchen: { s: [['mehl', 'mehl'], ['eier', 'ei'], ['ruehren', 'schuessel'], ['backen', 'backofen'], ['essen', 'kuchen']],
      vor: [['mehl', 'ruehren'], ['eier', 'ruehren'], ['ruehren', 'backen'], ['backen', 'essen']] },
    pizza: { s: [['sosse', 'tomate'], ['kaese', 'kaese'], ['ofen', 'backofen'], ['teller', 'teller'], ['essen', 'pizza']] },
    schlafen: { s: [['anzug', 'pyjama'], ['zaehne', 'zahnbuerste'], ['lesen', 'buch'], ['bett', 'bett']],
      vor: [['anzug', 'lesen'], ['zaehne', 'lesen'], ['lesen', 'bett']] },
    rad: { s: [['helm', 'schutzhelm'], ['los', 'fahrrad'], ['ampel', 'ampel']] },
    geschenk: { s: [['schneiden', 'bastelschere'], ['kleben', 'klebeband'], ['schleife', 'schleife'], ['schenken', 'geschenk']] },
    obst: { s: [['waschen', 'apfel'], ['schneiden', 'messer'], ['schuessel', 'schuessel'], ['ruehren', 'loeffel'], ['teller', 'teller']] }
  };
  const HUELLE = {};          // Ablauf → Set "a>b" (transitive Hülle der Bedingungen)
  for (const ab in ABLAEUFE) {
    const A = ABLAEUFE[ab], ids = A.s.map(x => x[0]);
    const vor = A.vor || ids.slice(1).map((id, i) => [ids[i], id]);
    const s = new Set(vor.map(([a, b]) => a + '>' + b));
    for (let w = true; w;) {
      w = false;
      for (const x of [...s]) for (const y of [...s]) {
        const [a, b] = x.split('>'), [c, d] = y.split('>');
        if (b === c && !s.has(a + '>' + d)) { s.add(a + '>' + d); w = true; }
      }
    }
    HUELLE[ab] = s;
  }
  const schritt = id => { const [ab, s] = id.split('.'); const e = ABLAEUFE[ab].s.find(x => x[0] === s); return { id, ab, sym: e[1], text: t('ab.' + ab + '.' + s) }; };
  const muss = (a, b) => { const [ab] = a.split('.'); return ab === b.split('.')[0] && HUELLE[ab].has(a.split('.')[1] + '>' + b.split('.')[1]); };
  /** Erste Stelle, an der die Reihenfolge nicht stimmt (ein späterer Schritt muss davor), sonst -1. */
  function ersterFehler(folge) {
    for (let i = 0; i < folge.length; i++) for (let j = i + 1; j < folge.length; j++) if (muss(folge[j], folge[i])) return i;
    return -1;
  }
  const gueltig = folge => ersterFehler(folge) < 0;
  /** Zahl der richtigen Reihenfolgen einer Auswahl von Schritten (höchstens 6: 720 Möglichkeiten). */
  function erweiterungen(ids) {
    let n = 0;
    const per = (rest, bisher) => {
      if (!rest.length) { n++; return; }
      rest.forEach((x, i) => { if (!bisher.some(y => muss(x, y))) per(rest.slice(0, i).concat(rest.slice(i + 1)), bisher.concat([x])); });
    };
    per(ids, []);
    return n;
  }
  /** Eine richtige Reihenfolge: stabil nach der Reihenfolge im Ablauf. */
  const sortiert = ids => { const ab = ids[0].split('.')[0], ord = ABLAEUFE[ab].s.map(x => ab + '.' + x[0]); return ids.slice().sort((a, b) => ord.indexOf(a) - ord.indexOf(b)); };

  /* ---------- Legebild ---------- */
  const FORMEN = ['kreis', 'quadrat', 'dreieck', 'stern', 'herz', 'raute'];
  const FARBE = { kreis: '#d94b3d', quadrat: '#2f6fcf', dreieck: '#f2c230', stern: '#3a9d4a', herz: '#8a56c2', raute: '#ee8a2a' };
  const RICHT = { rechts: [1, 0], links: [-1, 0], oben: [0, -1], unten: [0, 1] };
  const dimVon = level => (level === 1 ? { w: 3, h: 1 } : { w: 3, h: 3 });
  /** Anleitung wörtlich ausführen: Schritte { t: Form, p: "a4" | "r:rechts" | "n:unten:kreis" | "x:daneben" }.
      → { brett: { feld: Form }, fehler: null | { i, grund: unklar|bezug|rand|besetzt|doppelt }, felder: [Feld je ausgeführtem Schritt] } */
  function ausfuehren(dim, schritte) {
    const brett = {}, felder = [];
    let letzte = null;
    for (let i = 0; i < schritte.length; i++) {
      const s = schritte[i], p = String(s.p);
      if (Object.values(brett).includes(s.t)) return { brett, fehler: { i, grund: 'doppelt' }, felder };
      let f;
      if (/^a\d+$/.test(p)) f = +p.slice(1);
      else if (p.startsWith('x:')) return { brett, fehler: { i, grund: 'unklar' }, felder };
      else {
        const [art, r, bez] = p.split(':');
        const von = art === 'r' ? letzte : (Object.keys(brett).find(k => brett[k] === bez));
        if (von == null || !RICHT[r]) return { brett, fehler: { i, grund: 'bezug' }, felder };
        const x = von % dim.w + RICHT[r][0], y = Math.floor(von / dim.w) + RICHT[r][1];
        if (x < 0 || y < 0 || x >= dim.w || y >= dim.h) return { brett, fehler: { i, grund: 'rand' }, felder };
        f = y * dim.w + x;
      }
      if (!(f >= 0 && f < dim.w * dim.h)) return { brett, fehler: { i, grund: 'rand' }, felder };
      if (brett[f] != null) return { brett, fehler: { i, grund: 'besetzt' }, felder };
      brett[f] = s.t; letzte = f; felder.push(f);
    }
    return { brett, fehler: null, felder };
  }
  const brettKey = b => JSON.stringify(Object.keys(b).map(Number).sort((x, y) => x - y).map(k => [k, b[k]]));
  const gleich = (a, b) => brettKey(a) === brettKey(b);
  const ortText = (dim, p) => {
    p = String(p);
    if (/^a\d+$/.test(p)) return t('a.' + dim.w + 'x' + dim.h + '.' + p.slice(1));
    const [art, r, bez] = p.split(':');
    if (art === 'x') return t('x.' + r);
    if (art === 'r') return t('r.' + r);
    return t('n.' + r, { t: t('t.' + bez) });
  };
  const satz = (dim, s) => t('satz', { t: t('t.' + s.t), p: ortText(dim, s.p) });
  const feldName = (dim, f) => t('a.' + dim.w + 'x' + dim.h + '.' + f).replace(/^in die /, '').replace(/ in die Mitte$/, ' in der Mitte').replace(/^Mitte$/, 'Mitte');

  /** Anleitung zu einem Legebild erzeugen: erst absolut, ab Stufe 3 relativ zum letzten (Stufe 4 auch zu einem genannten) Teil. */
  function anleitungErzeugen(level, n, rng, mitBezug) {
    const dim = dimVon(level);
    for (let versuch = 0; ; versuch++) {
      const formen = rng.shuffle(FORMEN.slice()).slice(0, n), schritte = [], brett = {};
      let letzte = null, relativ = 0;
      for (const f of formen) {
        const frei = [...Array(dim.w * dim.h).keys()].filter(k => brett[k] == null);
        let s = null;
        if (level >= 3 && letzte != null && rng.chance(0.85)) {
          const bezug = mitBezug !== false && level === 4 && Object.keys(brett).length >= 2 && rng.chance(0.5) ? +rng.pick(Object.keys(brett).filter(k => +k !== letzte)) : letzte;
          const moegl = Object.keys(RICHT).filter(r => {
            const x = bezug % dim.w + RICHT[r][0], y = Math.floor(bezug / dim.w) + RICHT[r][1];
            return x >= 0 && y >= 0 && x < dim.w && y < dim.h && brett[y * dim.w + x] == null;
          });
          if (moegl.length) {
            const r = rng.pick(moegl);
            s = { t: f, p: bezug === letzte ? 'r:' + r : 'n:' + r + ':' + brett[bezug] };
            relativ++;
          }
        }
        if (!s) s = { t: f, p: 'a' + rng.pick(frei) };
        schritte.push(s);
        const e = ausfuehren(dim, schritte);
        Object.assign(brett, e.brett); letzte = e.felder[e.felder.length - 1];
      }
      if (level >= 3 && n >= 2 && !relativ && versuch < 50) continue;
      return { dim, schritte, brett: ausfuehren(dim, schritte).brett };
    }
  }

  /* ---------- Aufgaben ---------- */
  const KARTEN = { F: 2, S: 3, Fuchs: 4 };
  const LAENGE = {
    ordnen: { 1: { F: 3, S: 3, Fuchs: 4 }, 2: { F: 3, S: 4, Fuchs: 4 }, 3: { F: 4, S: 4, Fuchs: 5 }, 4: { F: 4, S: 5, Fuchs: 5 } },
    fehlt: { 1: { F: 4, S: 4, Fuchs: 4 }, 2: { F: 4, S: 4, Fuchs: 5 }, 3: { F: 4, S: 5, Fuchs: 5 }, 4: { F: 5, S: 5, Fuchs: 5 } },
    befolgen: { 1: { F: [2, 2], S: [3, 3], Fuchs: [3, 3] }, 2: { F: [2, 2], S: [3, 3], Fuchs: [4, 4] }, 3: { F: [3, 3], S: [3, 4], Fuchs: [4, 4] }, 4: { F: [3, 3], S: [4, 4], Fuchs: [5, 5] } },
    anleitung: { 1: { F: [2, 2], S: [2, 3], Fuchs: [3, 3] }, 2: { F: [2, 2], S: [3, 3], Fuchs: [3, 3] }, 3: { F: [3, 3], S: [3, 3], Fuchs: [4, 4] }, 4: { F: [4, 4], S: [4, 4], Fuchs: [5, 5] } }
  };
  let partnerZug = 0;

  /** Auswahl von n Schritten eines Ablaufs mit höchstens maxE richtigen Reihenfolgen. */
  function auswahlSchritte(n, maxE, rng) {
    const passend = Object.keys(ABLAEUFE).filter(ab => ABLAEUFE[ab].s.length >= n);
    for (;;) {
      const ab = rng.pick(passend);
      const ids = rng.shuffle(ABLAEUFE[ab].s.map(x => ab + '.' + x[0])).slice(0, n);
      const e = erweiterungen(ids);
      if (e >= 1 && e <= maxE) return { ab, loesung: sortiert(ids) };
    }
  }

  function makeTask(art, level, lp, rng) {
    const base = { level, answerType: 'a1', wide: true, meta: { ab: art === 'anleitung' ? 'III' : art === 'fehlt' ? 'II' : 'I', competence: art === 'ordnen' || art === 'fehlt' ? 'ablauf' : 'anleitung' } };
    let task;
    if (art === 'ordnen') {
      const n = LAENGE.ordnen[level][lp];
      const { ab, loesung } = auswahlSchritte(n, level <= 2 ? 1 : 2, rng);
      let karten;
      do karten = rng.shuffle(loesung.slice()); while (gueltig(karten));
      task = Object.assign(base, { key: 'ordnen-' + karten.join(','), data: { art, ab, karten, loesung }, solution: JSON.stringify(loesung), prompt: t('p.ordnen') });
      task.say = t('ab.' + ab) + '. ' + task.prompt;
    } else if (art === 'fehlt') {
      const n = LAENGE.fehlt[level][lp], luecke = level <= 2;
      // Mit Lücke ist die Stelle vorgegeben: nur die Karte zählt. Ohne Lücke: jede passende Stelle ist richtig (D7), aber mindestens eine nicht.
      let ab, loesung, m, fehlend, gezeigt;
      do {
        ({ ab, loesung } = auswahlSchritte(n, luecke ? 720 : 6, rng));
        m = rng.int(0, n - 1); fehlend = loesung[m]; gezeigt = loesung.filter((_, i) => i !== m);
      } while (!luecke && gezeigt.every((_, s) => gueltig(gezeigt.slice(0, s).concat([fehlend], gezeigt.slice(s)))) && gueltig(gezeigt.concat([fehlend])));
      const syms = new Set(loesung.map(id => schritt(id).sym));
      const fremd = rng.shuffle(Object.keys(ABLAEUFE).filter(x => x !== ab).flatMap(x => ABLAEUFE[x].s.map(s => x + '.' + s[0]))
        .filter(id => !syms.has(schritt(id).sym)));
      const ablenker = [];
      if (lp === 'Fuchs') ablenker.push(rng.pick(gezeigt));                      // schon da: doppelt
      for (const id of fremd) { if (ablenker.length >= KARTEN[lp] - 1) break; if (!ablenker.some(x => schritt(x).sym === schritt(id).sym)) ablenker.push(id); }
      const wahl = rng.shuffle([fehlend].concat(ablenker));
      task = Object.assign(base, { key: 'fehlt-' + gezeigt.join(',') + '-' + (luecke ? m : 'x'), data: { art, ab, gezeigt, fehlend, m, luecke, loesung, wahl },
        solution: JSON.stringify({ k: fehlend, s: m }), prompt: t(luecke ? 'p.fehlt.luecke' : 'p.fehlt.ohne') });
      task.say = t('ab.' + ab) + '. ' + task.prompt;
    } else {
      const [a, z] = LAENGE[art][level][lp], n = rng.int(a, z);
      const L = anleitungErzeugen(level, n, rng, art === 'befolgen');
      const data = Object.assign({ art }, L);
      if (art === 'befolgen') {
        const extra = Math.min(FORMEN.length - n, level >= 2 && lp !== 'F' ? (level === 4 && lp === 'Fuchs' ? 2 : 1) : 0);
        const rest = FORMEN.filter(f => !L.schritte.some(s => s.t === f));
        data.teile = rng.shuffle(L.schritte.map(s => s.t).concat(rng.shuffle(rest).slice(0, extra)));
        task = Object.assign(base, { key: 'befolgen-' + level + '-' + L.schritte.map(s => s.t + '@' + s.p).join(','), data, solution: JSON.stringify(L.brett), prompt: t('p.befolgen') });
      } else {
        data.teile = rng.shuffle(L.schritte.map(s => s.t));
        data.orte = orteFuer(level, L.dim);
        data.zug = partnerZug++ % 2;
        task = Object.assign(base, { key: 'anleitung-' + level + '-' + brettKey(L.brett), data, solution: JSON.stringify(L.schritte), prompt: t('p.anleitung') });
      }
      task.say = task.prompt;
    }
    task.hints = hinweise(task);
    return task;
  }

  /** Satzbausteine für Ortsangaben: alle Felder, ungenaue Angaben, ab Stufe 3 relativ zum letzten Teil. */
  function orteFuer(level, dim) {
    const a = [...Array(dim.w * dim.h).keys()].map(k => 'a' + k);
    const x = dim.h > 1 ? ['x:daneben', 'x:oben'] : ['x:daneben'];
    const r = level >= 3 ? ['r:rechts', 'r:links', 'r:oben', 'r:unten'] : [];
    return a.concat(r, x);
  }

  function hinweise(task) {
    const d = task.data, art = d.art;
    const h1 = { ordnen: 'h1.ordnen', fehlt: d.luecke ? 'h1.fehlt.luecke' : 'h1.fehlt.ohne', befolgen: 'h1.befolgen', anleitung: 'h1.anleitung' }[art];
    return [{ stage: 1, text: t(h1), action: { show: 'abweichung' } }, { stage: 2, text: t('h2.' + art), action: { show: 'loesung' } }];
  }

  /* ---------- Prüfen ---------- */
  const lies = s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch (e) { return null; } };
  function pruefe(task, antwort) {
    const d = task.data, a = lies(antwort);
    if (a == null) return { ok: false };
    if (d.art === 'ordnen') {
      if (!Array.isArray(a) || a.length !== d.loesung.length || [...a].sort().join() !== [...d.loesung].sort().join()) return { ok: false };
      return gueltig(a) ? { ok: true } : { ok: false, errorCode: 'REIHENFOLGE' };
    }
    if (d.art === 'fehlt') {
      if (!a || typeof a !== 'object') return { ok: false };
      if (a.k !== d.fehlend) return { ok: false, errorCode: 'BEFEHL_FEHLT' };
      const s = +a.s;
      if (!(s >= 0 && s <= d.gezeigt.length)) return { ok: false };
      const folge = d.gezeigt.slice(0, s).concat([a.k], d.gezeigt.slice(s));
      return gueltig(folge) ? { ok: true } : { ok: false, errorCode: 'REIHENFOLGE' };
    }
    if (d.art === 'befolgen') return pruefeBrett(task, a);
    return pruefeAnleitung(task, a);
  }
  const tausch = (xs, i) => { const y = xs.slice(); [y[i], y[i + 1]] = [y[i + 1], y[i]]; return y; };
  /** Brett des Kindes mit dem Ziel vergleichen; Fehlercodes aus abgewandelten Anleitungen (Schritt weggelassen, zwei vertauscht). */
  function pruefeBrett(task, brett) {
    const d = task.data;
    if (!brett || typeof brett !== 'object' || Array.isArray(brett)) return { ok: false };
    if (gleich(brett, d.brett)) return { ok: true };
    const formen = d.schritte.map(s => s.t);
    if (Object.values(brett).some(f => !formen.includes(f))) return { ok: false, errorCode: 'COMPUTER_VERSTEHT' };
    const teil = Object.keys(brett).every(k => d.brett[k] === brett[k]);
    if (teil || d.schritte.some((_, i) => { const e = ausfuehren(d.dim, d.schritte.filter((_, j) => j !== i)); return !e.fehler && gleich(e.brett, brett); })) return { ok: false, errorCode: 'BEFEHL_FEHLT' };
    for (let i = 0; i + 1 < d.schritte.length; i++) { const e = ausfuehren(d.dim, tausch(d.schritte, i)); if (!e.fehler && gleich(e.brett, brett)) return { ok: false, errorCode: 'REIHENFOLGE' }; }
    return { ok: false };
  }
  /** Anleitung des Kindes wörtlich ausführen (D7: jede Anleitung, die genau das Bild legt, ist richtig). */
  function pruefeAnleitung(task, zeilen) {
    const d = task.data;
    if (!Array.isArray(zeilen) || !zeilen.length || zeilen.some(z => !z || !FORMEN.includes(z.t) || z.p == null)) return { ok: false };
    const e = ausfuehren(d.dim, zeilen);
    if (!e.fehler && gleich(e.brett, d.brett)) return { ok: true };
    for (let i = 0; i + 1 < zeilen.length; i++) { const f = ausfuehren(d.dim, tausch(zeilen, i)); if (!f.fehler && gleich(f.brett, d.brett)) return { ok: false, errorCode: 'REIHENFOLGE' }; }
    if (e.fehler && (e.fehler.grund === 'unklar' || e.fehler.grund === 'bezug')) return { ok: false, errorCode: 'COMPUTER_VERSTEHT' };
    if (!e.fehler && Object.keys(e.brett).every(k => d.brett[k] === e.brett[k])) return { ok: false, errorCode: 'BEFEHL_FEHLT' };
    return { ok: false };
  }
  /** Hilfe 1 beim Schreiben: erste Zeile, nach der Pixels Bild vom Ziel abweicht. → { index, grund: unklar|bezug|rand|besetzt|doppelt|falsch|fehlt|leer|null } */
  function abweichungAnleitung(task, zeilen) {
    const d = task.data;
    if (!zeilen || !zeilen.length) return { index: -1, grund: 'leer' };
    const e = ausfuehren(d.dim, zeilen);
    for (let i = 0; i < e.felder.length; i++) if (d.brett[e.felder[i]] !== zeilen[i].t) return { index: i, grund: 'falsch' };
    if (e.fehler) return { index: e.fehler.i, grund: e.fehler.grund };
    return gleich(e.brett, d.brett) ? { index: zeilen.length - 1, grund: null } : { index: zeilen.length - 1, grund: 'fehlt' };
  }
  /** Hilfe 1 beim Befolgen: Teil, das nicht in der Anleitung steht, oder erster Schritt, dessen Teil nicht am richtigen Platz liegt. */
  function abweichungBrett(task, brett) {
    const d = task.data, formen = d.schritte.map(s => s.t);
    const extra = Object.keys(brett || {}).find(k => !formen.includes(brett[k]));
    if (extra != null) return { extra: +extra };
    const ziel = ausfuehren(d.dim, d.schritte).felder;
    for (let i = 0; i < d.schritte.length; i++) if ((brett || {})[ziel[i]] !== d.schritte[i].t) return { index: i };
    return { index: -1 };
  }

  /* ---------- Darstellung ---------- */
  const SVG = {
    kreis: '<circle cx="50" cy="50" r="38"/>',
    quadrat: '<rect x="14" y="14" width="72" height="72" rx="6"/>',
    dreieck: '<path d="M50 10 L90 86 L10 86 Z"/>',
    stern: '<path d="M50 6 L61 38 L95 38 L68 58 L78 92 L50 72 L22 92 L32 58 L5 38 L39 38 Z"/>',
    herz: '<path d="M50 88 C 18 66 6 48 10 30 C 14 12 38 8 50 28 C 62 8 86 12 90 30 C 94 48 82 66 50 88 Z"/>',
    raute: '<path d="M50 6 L90 50 L50 94 L10 50 Z"/>'
  };
  const formSvg = f => `<svg class="a1-form" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="${FARBE[f]}" stroke="#2b2f33" stroke-width="4" stroke-linejoin="round">${SVG[f]}</g></svg>`;
  const sprich = text => { if (LA.speech && LA.speech.speak) LA.speech.speak(text); };

  function karteEl(id, tag, attrs) {
    const s = schritt(id), bild = LA.symbol(s.sym, '');
    const el = h(tag || 'div', Object.assign({ class: 'a1-karte' + (bild ? '' : ' ohne-bild'), 'data-id': id, 'aria-label': s.text }, attrs || {}),
      bild ? h('span', { class: 'a1-bild' }, bild) : null, h('span', { class: 'a1-text', text: s.text }));
    if (tag === 'button') el.type = 'button';
    return el;
  }

  function render(stage, task, ctx) {
    const d = task.data, ui = task._ui = { ctx, gesperrt: false };
    const wrap = h('div', { class: 'a1 a1-' + d.art });
    stage.append(wrap);
    ui.wrap = wrap;
    if (d.art === 'ordnen') wrap.style.setProperty('--n', d.karten.length);
    if (d.schritte) wrap.style.setProperty('--s', d.schritte.length);
    if (d.art === 'fehlt') wrap.style.setProperty('--n', d.gezeigt.length + 1 + (d.luecke ? 0 : 1.6));   // Einfügestellen brauchen Platz
    if (d.art === 'ordnen' || d.art === 'fehlt') wrap.append(h('h3', { class: 'a1-titel', text: t('ab.' + d.ab) }));
    if (d.art === 'ordnen') renderOrdnen(ui, d);
    else if (d.art === 'fehlt') renderFehlt(ui, d);
    else renderLegen(ui, task);
    ui.stopp = () => { if (ui.timer) { clearTimeout(ui.timer); ui.timer = null; } ui.lauf = null; };
    // WebKit (iPad beim Drehen) rechnet Größen mit Container-Einheiten in verschachtelten Elementen nach einer Größenänderung
    // nicht neu: dann den Arbeitsbereich einmal aus- und wieder einhängen.
    let gr = null;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      const neu = stage.clientWidth + 'x' + stage.clientHeight;
      if (gr && gr !== neu && wrap.parentNode) { const p = wrap.parentNode, n = wrap.nextSibling; p.removeChild(wrap); p.insertBefore(wrap, n); }
      gr = neu;
    }) : null;
    if (ro) ro.observe(stage);
    if (ctx && ctx.onLeave) ctx.onLeave(() => { ui.stopp(); if (ro) ro.disconnect(); });
  }

  /* ordnen: Plätze 1…n oben, Karten unten; Antippen legt auf den nächsten freien Platz bzw. zurück */
  function renderOrdnen(ui, d) {
    ui.folge = d.karten.map(() => null);
    ui.plaetze = h('ol', { class: 'a1-plaetze', 'aria-label': t('ab.' + d.ab) });
    ui.vorrat = h('div', { class: 'a1-vorrat', role: 'group' });
    ui.wrap.append(ui.plaetze, ui.vorrat);
    ui.zeichne = () => {
      ui.plaetze.replaceChildren(...ui.folge.map((id, i) => {
        const li = h('li', { class: 'a1-platz' + (id ? '' : ' is-leer'), 'data-i': i });
        li.append(h('span', { class: 'a1-nr', text: String(i + 1) }));
        if (id) li.append(karteEl(id, 'button', { onclick: () => { if (ui.gesperrt) return; ui.folge[i] = null; ui.markiere(); ui.zeichne(); } }));
        else li.append(h('span', { class: 'a1-leer', 'aria-label': t('k.platz', { n: i + 1 }) + ', ' + t('k.leer') }));
        return li;
      }));
      ui.vorrat.replaceChildren(...d.karten.filter(id => !ui.folge.includes(id)).map(id => karteEl(id, 'button', {
        onclick: () => { if (ui.gesperrt) return; const i = ui.folge.indexOf(null); if (i < 0) return; ui.folge[i] = id; if (LA.shell && LA.shell.noread) sprich(schritt(id).text); ui.markiere(); ui.zeichne(); }
      })));
      if (ui.zustand) ui.zustand();
    };
    ui.markiere = (stelle, ok) => { ui.stelle = stelle; ui.okBis = ok; };
    ui.zeichneMarken = () => {
      ui.plaetze.querySelectorAll('.a1-platz').forEach((li, i) => { li.classList.toggle('is-stelle', i === ui.stelle); li.classList.toggle('is-ok', ui.okBis != null && i < ui.okBis); });
    };
    const alt = ui.zeichne; ui.zeichne = () => { alt(); ui.zeichneMarken(); };
    ui.zeichne();
  }

  /* fehlt: Schritte in Reihenfolge; mit Lücke („?“) oder mit Einfügestellen zwischen den Karten */
  function renderFehlt(ui, d) {
    ui.reihe = h('div', { class: 'a1-reihe' });
    ui.wrap.append(ui.reihe);
    ui.wahl = { k: null, s: d.luecke ? d.m : null };
    ui.zeichne = () => {
      const kids = [];
      const stelleEl = i => {
        if (ui.loesungGezeigt && i === d.m) return karteEl(d.fehlend, 'div', { class: 'a1-karte is-solution' });
        if (d.luecke) return i === d.m ? h('div', { class: 'a1-luecke' + (ui.hinweis ? ' is-stelle' : ''), 'aria-label': t('k.luecke'), text: '?' }) : null;
        return h('button', { type: 'button', class: 'a1-stelle' + (ui.wahl.s === i ? ' is-wahl' : '') + (ui.hinweis && i === d.m ? ' is-stelle' : ''), 'data-s': i, 'aria-label': t('k.stelle'),
          onclick: () => { if (ui.gesperrt) return; ui.wahl.s = i; ui.zeichne(); ui.weiter(); } }, h('span', { text: '+' }));
      };
      d.gezeigt.forEach((id, i) => {
        const st = stelleEl(i); if (st) kids.push(st);
        const k = karteEl(id);
        if (ui.hinweis && d.luecke && (i === d.m - 1 || i === d.m)) k.classList.add('is-nachbar');
        kids.push(k);
      });
      const st = stelleEl(d.gezeigt.length); if (st) kids.push(st);
      ui.reihe.replaceChildren(...kids);
      if (ui.zeichneWahl) ui.zeichneWahl();
    };
    ui.zeichne();
  }

  /* befolgen / anleitung: Brett mit Feldern; Teile; Anleitung als nummerierte Sätze */
  function brettEl(dim, cls, beiTipp) {
    const el = h('div', { class: 'a1-brett ' + (cls || ''), style: `--w:${dim.w};--h:${dim.h}`, role: beiTipp ? 'group' : 'img' });
    el.felder = [...Array(dim.w * dim.h).keys()].map(f => {
      const z = h(beiTipp ? 'button' : 'div', { class: 'a1-feld', 'data-f': f, type: beiTipp ? 'button' : null, onclick: beiTipp ? () => beiTipp(f) : null });
      el.append(z);
      return z;
    });
    el.zeige = (brett, dimm) => el.felder.forEach((z, f) => {
      const form = brett[f];
      z.innerHTML = form ? formSvg(form) : '';
      z.dataset.form = form || '';
      z.setAttribute('aria-label', feldName(dimm || dim, f) + ': ' + (form ? t('n.' + form) : t('k.leer')));
    });
    return el;
  }
  function renderLegen(ui, task) {
    const d = task.data, dim = d.dim;
    const links = h('div', { class: 'a1-links' }), rechts = h('div', { class: 'a1-rechts' });
    ui.wrap.append(links, rechts);
    if (d.art === 'befolgen') {
      ui.brett = {}; ui.hand = null;
      ui.brettEl = brettEl(dim, 'is-aktiv', f => {
        if (ui.gesperrt) return;
        const da = ui.brett[f];
        if (ui.hand) { if (da) delete ui.brett[f]; for (const k in ui.brett) if (ui.brett[k] === ui.hand) delete ui.brett[k]; ui.brett[f] = ui.hand; ui.hand = null; }
        else if (da) { delete ui.brett[f]; ui.hand = da; }
        ui.marke = null; ui.zeichne();
      });
      ui.teileEl = h('div', { class: 'a1-teile', role: 'group', 'aria-label': t('k.teile') });
      links.append(ui.brettEl, ui.teileEl);
      ui.liste = h('ol', { class: 'a1-saetze', 'aria-label': t('k.anleitung') });
      rechts.append(ui.liste);
      d.schritte.forEach((s, i) => ui.liste.append(h('li', { class: 'a1-satz', 'data-i': i, onclick: () => sprich(satz(dim, s)) }, h('span', { text: satz(dim, s) }))));
      ui.zeichne = () => {
        ui.brettEl.zeige(ui.brett);
        ui.brettEl.felder.forEach((z, f) => z.classList.toggle('is-stelle', ui.marke === f));
        const liegt = new Set(Object.values(ui.brett));
        ui.teileEl.replaceChildren(...d.teile.filter(f => !liegt.has(f)).map(f => h('button', { type: 'button', class: 'a1-teil' + (ui.hand === f ? ' is-hand' : ''), 'data-form': f, 'aria-label': t('n.' + f), 'aria-pressed': ui.hand === f ? 'true' : 'false',
          html: formSvg(f), onclick: () => { if (ui.gesperrt) return; ui.hand = ui.hand === f ? null : f; ui.zeichne(); } })));
        if (ui.zustand) ui.zustand();
      };
      ui.zeichne();
      return;
    }
    // anleitung
    ui.zeilen = []; ui.hand = null;
    ui.vorlage = brettEl(dim, 'is-vorlage');
    ui.vorlage.zeige(d.brett);
    ui.ergebnis = brettEl(dim, 'is-ergebnis');
    ui.ergebnis.zeige({});
    links.append(h('figure', { class: 'a1-bild-box is-vorlage' }, ui.vorlage, h('figcaption', { text: t('k.vorlage') })),
      h('figure', { class: 'a1-bild-box is-pixel' }, ui.ergebnis, ui.pixelText = h('figcaption', { text: t('k.pixel'), 'aria-live': 'polite' })));
    ui.meldung = text => { ui.pixelText.textContent = text || t('k.pixel'); ui.pixelText.classList.toggle('is-meldung', !!text); };
    const a = t('partner.' + (d.zug ? 'b' : 'a')), b = t('partner.' + (d.zug ? 'a' : 'b'));
    rechts.append(h('p', { class: 'a1-rolle', text: t('partner.rolle', { a, b }) }));
    ui.liste = h('ol', { class: 'a1-saetze is-schreiben', 'aria-label': t('k.anleitung') });
    ui.teileEl = h('div', { class: 'a1-teile', role: 'group', 'aria-label': t('k.teile') });
    ui.orteEl = h('div', { class: 'a1-orte', role: 'group', 'aria-label': t('k.wo') });
    ui.werkzeug = h('div', { class: 'a1-werkzeug' }, ui.teileEl, ui.orteEl);
    rechts.append(ui.liste, ui.werkzeug);
    ui.maxZeilen = d.schritte.length + 1;
    // Satz kurz: „Lege [Form] oben links.“ – vorgelesen und für Bildschirmleser der ganze Satz
    const kurz = z => h('span', { class: 'a1-kurz', 'aria-label': satz(dim, z), onclick: () => sprich(satz(dim, z)) },
      t('k.lege') + ' ', h('span', { class: 'a1-mini', html: formSvg(z.t) }), ' ' + ortText(dim, z.p) + '.');
    const weg = LA.symLabel(h('button', { type: 'button', class: 'btn a1-weg', onclick: () => {
      if (ui.gesperrt || ui.lauf || !ui.zeilen.length) return; ui.zeilen.pop(); ui.marke = null; ui.meldung(null); ui.ergebnis.zeige({}); ui.zeichne(); } }), t('k.weg'), 'delete');
    ui.wegKnopf = weg;
    ui.zeichne = () => {
      ui.liste.replaceChildren(...ui.zeilen.map((z, i) => h('li', { class: 'a1-satz' + (ui.marke === i ? ' is-stelle' : '') + (ui.aktiv === i ? ' is-aktiv' : ''), 'data-i': i }, kurz(z))));
      const benutzt = new Set(ui.zeilen.map(z => z.t)), voll = ui.zeilen.length >= ui.maxZeilen;
      ui.teileEl.replaceChildren(...d.teile.map(f => h('button', { type: 'button', class: 'a1-teil' + (ui.hand === f ? ' is-hand' : ''), 'data-form': f, 'aria-label': t('n.' + f),
        'aria-pressed': ui.hand === f ? 'true' : 'false', disabled: benutzt.has(f) || voll || ui.gesperrt ? true : null, html: formSvg(f),
        onclick: () => { if (ui.lauf) return; ui.hand = ui.hand === f ? null : f; ui.zeichne(); } })));
      const ort = p => h('button', { type: 'button', class: 'btn a1-ort' + (p[0] === 'a' ? '' : ' is-wort'), 'data-p': p, disabled: !ui.hand || ui.gesperrt ? true : null,
        text: ortText(dim, p), onclick: () => { if (!ui.hand || ui.lauf) return; ui.zeilen.push({ t: ui.hand, p }); ui.hand = null; ui.marke = null; ui.meldung(null); ui.ergebnis.zeige({}); ui.zeichne(); } });
      // feste Ortsangaben wie das Brett angeordnet („oben links“ steht oben links), darunter die Wörter
      ui.orteEl.replaceChildren(h('div', { class: 'a1-ortraster', style: `--w:${dim.w};--h:${dim.h}` }, d.orte.filter(p => p[0] === 'a').map(ort)),
        h('div', { class: 'a1-woerter' }, d.orte.filter(p => p[0] !== 'a').map(ort)));
      if (ui.zustand) ui.zustand();
    };
    ui.zeichne();
  }

  /** Anleitung sichtbar ausführen (D4): Satz für Satz leuchtet, das Teil erscheint auf Pixels Brett. → Promise mit Ergebnis von ausfuehren */
  function zeigeLauf(ui, task, zeilen, bis) {
    const d = task.data, ende = bis == null ? zeilen.length - 1 : bis;
    ui.stopp();
    const e = ausfuehren(d.dim, zeilen), brett = {};
    const brettEl = d.art === 'anleitung' ? ui.ergebnis : ui.brettEl;
    brettEl.zeige({});
    const takt = LA.reducedMotion && LA.reducedMotion() ? 250 : 550;
    return new Promise(res => {
      const lauf = ui.lauf = {};
      let i = 0;
      const tick = () => {
        if (ui.lauf !== lauf) return res(null);
        const lis = ui.liste.querySelectorAll('.a1-satz');
        lis.forEach((li, j) => li.classList.toggle('is-aktiv', j === i));
        ui.aktiv = i;
        if (i > ende || i >= zeilen.length) { lis.forEach(li => li.classList.remove('is-aktiv')); ui.aktiv = null; ui.lauf = null; return res(e); }
        if (e.fehler && e.fehler.i === i) {          // Pixel bleibt stehen und sagt unter dem eigenen Brett, warum
          ui.lauf = null; ui.aktiv = null; ui.marke = i;
          lis.forEach((li, j) => { li.classList.remove('is-aktiv'); li.classList.toggle('is-stelle', j === i); });
          if (ui.meldung && e.fehler.grund !== 'doppelt') ui.meldung(t('pixel.' + e.fehler.grund, { p: ortText(d.dim, zeilen[i].p) }));
          return res(e);
        }
        brett[e.felder[i]] = zeilen[i].t;
        brettEl.zeige(brett);
        i++;
        ui.timer = setTimeout(tick, takt);
      };
      tick();
    });
  }

  function applyHint(hint, task, ctx) {
    const ui = task._ui, d = task.data, a = hint.action || {};
    if (!ui) return;
    if (d.art === 'ordnen') {
      if (a.show === 'abweichung') {
        const folge = ui.letzte || ui.folge, i = ersterFehler(folge.filter(Boolean));
        if (i === 0) hint.text = t('h1.ordnen.0');
        ui.markiere(Math.max(i, 0), Math.max(i, 0)); ui.zeichne();
      } else { ui.folge = d.loesung.slice(); ui.markiere(null, d.loesung.length); ui.zeichne(); }
    } else if (d.art === 'fehlt') {
      if (a.show === 'abweichung') { ui.hinweis = true; ui.zeichne(); }
      else { ui.hinweis = false; ui.loesungGezeigt = true; ui.zeichne(); }
    } else if (d.art === 'befolgen') {
      if (a.show === 'abweichung') {
        const ab = abweichungBrett(task, ui.brett);
        ui.liste.querySelectorAll('.a1-satz').forEach(li => li.classList.remove('is-stelle', 'is-ok'));
        if (ab.extra != null) { hint.text = t('h1.befolgen.extra'); ui.marke = ab.extra; ui.zeichne(); return; }
        ui.liste.querySelectorAll('.a1-satz').forEach((li, j) => { li.classList.toggle('is-ok', j < ab.index); li.classList.toggle('is-stelle', j === ab.index); });
        ui.stelle = ab.index;
      } else {
        ui.gesperrt = true; ui.hand = null;
        ui.liste.querySelectorAll('.a1-satz').forEach(li => li.classList.remove('is-stelle', 'is-ok'));
        ui.brett = {}; ui.zeichne();
        zeigeLauf(ui, task, d.schritte).then(e => { if (e) { ui.brett = Object.assign({}, e.brett); ui.zeichne(); } });
      }
    } else {
      if (a.show === 'abweichung') {
        const ab = abweichungAnleitung(task, ui.zeilen);
        hint.text = t({ leer: 'h1.anleitung.leer', fehlt: 'h1.anleitung.fehlt', unklar: 'h1.anleitung.unklar', bezug: 'h1.anleitung.unklar' }[ab.grund] || 'h1.anleitung');
        if (ab.index >= 0 && ab.grund !== 'fehlt') { ui.marke = ab.index; ui.zeichne(); zeigeLauf(ui, task, ui.zeilen, ab.index); }
      } else {
        ui.gesperrt = true; ui.hand = null; ui.marke = null;
        ui.zeilen = d.schritte.slice(); ui.zeichne();
        zeigeLauf(ui, task, d.schritte);
      }
    }
  }

  function input(el, task, submit) {
    const ui = task._ui, d = task.data;
    const fertigKnopf = (label, fn) => LA.symLabel(h('button', { type: 'button', class: 'btn btn-primary a1-fertig', onclick: fn }), label, 'check');
    if (d.art === 'ordnen') {
      const b = fertigKnopf(t('k.fertig'), () => { if (ui.gesperrt || ui.folge.includes(null)) return; ui.letzte = ui.folge.slice(); submit(JSON.stringify(ui.folge)); });
      el.append(b);
      ui.zustand = () => { b.disabled = ui.gesperrt || ui.folge.includes(null); };
      ui.zustand();
      return {
        mark: k => { if (k === 'ok') { ui.gesperrt = true; ui.markiere(null, d.loesung.length); ui.zeichne(); } },
        retry: () => { ui.markiere(null, null); ui.zeichneMarken(); ui.zustand(); },
        solution: () => { ui.gesperrt = true; ui.zustand(); },
        lock: () => { ui.gesperrt = true; ui.zustand(); }
      };
    }
    if (d.art === 'fehlt') {
      const btns = d.wahl.map(id => karteEl(id, 'button', { class: 'a1-karte a1-wahl', onclick: () => {
        if (ui.gesperrt) return;
        ui.wahl.k = id; if (LA.shell && LA.shell.noread) sprich(schritt(id).text);
        ui.zeichneWahl(); ui.weiter();
      } }));
      el.append(h('div', { class: 'a1-wahlen' }, btns));
      ui.zeichneWahl = () => btns.forEach(b => b.classList.toggle('is-hand', b.dataset.id === ui.wahl.k));
      ui.weiter = () => { if (ui.wahl.k && ui.wahl.s != null) { const a = JSON.stringify(ui.wahl); ui.letzte = a; submit(a); } };
      const leeren = () => { ui.wahl.k = null; if (!d.luecke) ui.wahl.s = null; ui.zeichne(); ui.zeichneWahl(); };
      return {
        mark: k => { if (k === 'ok') { ui.gesperrt = true; ui.loesungGezeigt = true; ui.zeichne(); } },
        retry: leeren,
        solution: () => { ui.gesperrt = true; btns.forEach(b => { b.disabled = true; b.classList.toggle('is-solution', b.dataset.id === d.fehlend); }); },
        lock: () => { ui.gesperrt = true; btns.forEach(b => { b.disabled = true; }); }
      };
    }
    if (d.art === 'befolgen') {
      const b = fertigKnopf(t('k.fertig'), () => { if (ui.gesperrt || !Object.keys(ui.brett).length) return; submit(JSON.stringify(ui.brett)); });
      el.append(b);
      ui.zustand = () => { b.disabled = ui.gesperrt || !Object.keys(ui.brett).length; };
      ui.zustand();
      return {
        mark: k => { if (k === 'ok') { ui.gesperrt = true; ui.zustand(); } },
        retry: () => { ui.marke = null; ui.zeichne(); },
        solution: () => { ui.gesperrt = true; ui.zustand(); },
        lock: () => { ui.gesperrt = true; ui.zustand(); }
      };
    }
    // anleitung: Ausprobieren = Pixel führt die Anleitung wörtlich aus, dann wird geprüft
    const b = fertigKnopf(t('k.ausprobieren'), async () => {
      if (ui.gesperrt || ui.lauf || !ui.zeilen.length) return;
      ui.marke = null; ui.hand = null; ui.meldung(null); ui.zeichne();
      const zeilen = ui.zeilen.slice();
      const e = await zeigeLauf(ui, task, zeilen);
      ui.zeichne();
      if (e) submit(JSON.stringify(zeilen));
    });
    el.append(h('div', { class: 'a1-knoepfe' }, ui.wegKnopf, b));
    ui.zustand = () => { b.disabled = ui.gesperrt || !!ui.lauf || !ui.zeilen.length; ui.wegKnopf.disabled = ui.gesperrt || !!ui.lauf || !ui.zeilen.length; };
    ui.zustand();
    return {
      mark: () => {},
      retry: () => { ui.zustand(); },
      solution: () => { ui.gesperrt = true; ui.zustand(); },
      lock: () => { ui.gesperrt = true; ui.zustand(); }
    };
  }

  /* ---------- Texte für die Lehrkraft ---------- */
  function brief(antwort, task) {
    const d = task.data, a = lies(antwort);
    if (a == null) return '';
    if (d.art === 'ordnen') return (Array.isArray(a) ? a : []).map(id => schritt(id).text).join(' → ');
    if (d.art === 'fehlt') return a.k ? schritt(a.k).text + (d.luecke ? '' : ' (Stelle ' + (+a.s + 1) + ')') : '';
    if (d.art === 'befolgen') return Object.keys(a).map(k => t('n.' + a[k]) + ': ' + feldName(d.dim, +k)).join(', ');
    return (Array.isArray(a) ? a : []).map(z => satz(d.dim, z)).join(' ');
  }
  function label(task) {
    const d = task.data;
    if (d.art === 'ordnen' || d.art === 'fehlt') return t('ab.' + d.ab) + ': ' + d.loesung.map(id => schritt(id).text).join(' → ');
    return d.schritte.map(s => satz(d.dim, s)).join(' ');
  }

  function modus(art) {
    return {
      generate: (level, lp, rng) => makeTask(art, level, lp, rng),
      check: pruefe, render, applyHint, input,
      solve: task => task.solution,
      praise: () => t('ok.' + art),
      variant: (task, rng, lp) => makeTask(art, task.level, lp, rng),
      example: (level, lp, rng) => makeTask(art, level, lp, rng),
      label, brief,
      resultText: sum => t('res.' + sum.stars)
    };
  }

  LA.app = {
    ABLAEUFE, FORMEN, ausfuehren, ersterFehler, gueltig, erweiterungen, anleitungErzeugen, abweichungAnleitung, abweichungBrett, satz, ortText, brettKey, schritt,   // für Tests
    modes: { ordnen: modus('ordnen'), befolgen: modus('befolgen'), fehlt: modus('fehlt'), anleitung: modus('anleitung') }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
