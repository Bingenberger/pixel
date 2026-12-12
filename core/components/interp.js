/* interp.js – Ausführung von Programmen (CODING_LERNAPPS.md 5.6). Reine Logik ohne DOM, in Node testbar. Braucht programm.js und LA.rng.

   const ip = LA.Interp.create(programm, welt, { maxSchritte, takteProSekunde, taktMs, seed, automatisch, onSchritt, onEnde, onFehler });
   ip.start(ereignis)   Skripte starten, deren „wenn“ passt ({ typ: "start" } beendet vorher alles, was läuft)
   ip.schritt()         genau einen Takt ausführen (Schritt-Lauf, auch pausiert)
   ip.pause(), ip.weiter(), ip.stopp(), ip.zustand(), ip.bisZumEnde() (ohne Zeitgeber, für Prüfung und Tests)
   ip.antwort(text)     Antwort auf „frage“: wartende Skripte laufen weiter (Stufe 6). Solange nur gefragt wird, läuft kein Takt
                        (zählt nicht gegen maxSchritte); zustand().fragt sagt, ob ein Skript wartet.

   programm: ein Programm ({ v, skripte }) oder für mehrere Figuren [{ figur, programm }, …].
   welt:     tue(name, args, ctx) → nichts oder { takte, stopp }   Befehle: gehe, gehenach, drehe, gehezu, sage, ton, zeige, verstecke, szene,
                                                                    setzetext ({ feld, text }), frage ({ text } → { antwort } sofort oder
                                                                    { frage: true }: das Skript wartet, bis ip.antwort(text) kommt)
             frage(t, args, ctx) → true/false                      Abfragen: frei, beruehrt
             zaehler(name, wert, ctx)                              optional: Anzeige der Zähler
             ctx = { figur, skript }. „stopp“ (z. B. "wand") beendet den Lauf: Laufzeitfehler sind Ereignisse der Welt, kein Absturz.

   Takt (D4, sichtbare Ausführung): Jedes laufende Skript führt je Takt genau einen Block aus, die Skripte reihum in fester Reihenfolge.
   - Ein Befehl dauert so viele Takte, wie die Welt sagt (z. B. gehe 3 → 3 Takte); warte n Sekunden = n · takteProSekunde Takte.
   - Klammerblöcke (wiederhole, immer, bis, falls) brauchen einen Takt für ihren Kopf: zu Beginn jedes Durchlaufs bzw. beim Prüfen.
     Das Ende einer Wiederholung mit Anzahl kostet keinen Takt. So gibt auch eine leere Endlosschleife jeden Durchlauf den Takt ab.
   - Unbekannte Blöcke werden ohne Takt übersprungen, unbekannte Ereignisse starten nie, unbekannte Bedingungen gelten als „nein“.
   - Nachrichten und Szenenwechsel starten ihre Empfänger im nächsten Takt; ein laufender Empfänger beginnt von vorn.
   - maxSchritte (Voreinstellung 2000) begrenzt die Takte eines Laufs; danach endet er mit freundlichem Hinweis.
   onSchritt({ takt, aktiv: [{ skript, figur, pfad, b, wartet, zweig }], zaehler }) nach jedem Takt; Pfade wie in programm.js.
   onEnde({ grund: "fertig" | "stopp" | "grenze" | "welt" | "fehler", takt, pfad, info, hinweis }).
   Kein eval, keine Funktionen aus Text. Zufall (Münze, Zufallswerte) nur aus LA.rng mit festem Startwert: Läufe sind wiederholbar. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const STEUER = { wiederhole: 1, immer: 1, bis: 1, falls: 1 };
  const ZAEHLER_MAX = 9999;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function create(programm, welt, optionen) {
    const P = LA.Programm;
    if (!P) throw new Error('interp.js braucht programm.js (Manifest: "components": ["programm", "interp"])');
    const o = Object.assign({ maxSchritte: 2000, takteProSekunde: 4, taktMs: 250, seed: 1,
      automatisch: typeof setTimeout === 'function' }, optionen);
    const rng = LA.rng.mulberry32(o.seed >>> 0);
    const akteure = Array.isArray(programm) ? programm : [{ figur: null, programm }];
    const skripte = [];
    for (const a of akteure) {
      const p = P.laden(a && a.programm).programm;
      p.skripte.forEach((s, i) => skripte.push({ figur: a && a.figur != null ? a.figur : null, index: i, wenn: s.wenn, tue: s.tue }));
    }

    let status = 'bereit', takt = 0, laufTakte = 0, timer = null;
    let threads = [], warteschlange = [];
    const zaehler = {};

    /* ---------- Werte und Bedingungen ---------- */
    function wert(v) {
      if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
      if (v && typeof v === 'object') {
        if (typeof v.z === 'string') return zaehler[v.z] || 0;
        if (Array.isArray(v.zufall) && v.zufall.length === 2 && v.zufall.every(x => typeof x === 'number' && Number.isFinite(x))) {
          const a = Math.round(v.zufall[0]), b = Math.round(v.zufall[1]);
          return rng.int(Math.min(a, b), Math.max(a, b));
        }
      }
      return 0;
    }
    const ganz = (v, a, b) => clamp(Math.round(wert(v)), a, b);
    let antwort = '';
    const norm = x => String(x == null ? '' : x).trim().replace(/\s+/g, ' ').toLowerCase();
    const ctx = th => ({ figur: th.sk.figur, skript: th.sk.index });

    function bedingung(bed, th) {
      if (P.bedingungUnbekannt(bed)) return false;
      switch (bed.t) {
        case 'muenze': return rng.chance(0.5);
        case 'zaehler': {
          const a = typeof bed.z === 'string' ? zaehler[bed.z] || 0 : 0, b = Math.round(wert(bed.n));
          return bed.op === '=' ? a === b : bed.op === '<' ? a < b : a > b;
        }
        case 'frei': return !!welt.frage('frei', { wo: bed.wo }, ctx(th));
        case 'beruehrt': return typeof bed.was === 'string' && !!welt.frage('beruehrt', { was: bed.was }, ctx(th));
        case 'antwort': return norm(antwort) === norm(bed.text);
      }
      return false;
    }

    /* ---------- Skripte (Threads) ---------- */
    const seq = (liste, basis) => ({ art: 'seq', liste: Array.isArray(liste) ? liste : [], basis, i: 0 });

    /** Nächsten Block bestimmen, der einen Takt kostet. Überspringt Unbekanntes, schließt fertige Listen und Wiederholungen. */
    function naechster(th) {
      for (let guard = 0; guard < 1e6; guard++) {
        const top = th.stack[th.stack.length - 1];
        if (!top) return null;
        if (top.i >= top.liste.length) {
          th.stack.pop();
          const rahmen = th.stack[th.stack.length - 1];
          if (rahmen && rahmen.art !== 'seq') {
            if (rahmen.art === 'wiederhole' && rahmen.rest <= 0) { th.stack.pop(); continue; }
            return { block: rahmen.block, pfad: rahmen.pfad, kopf: rahmen };          // nächster Durchlauf: Kopf leuchtet
          }
          continue;
        }
        const block = top.liste[top.i], pfad = top.basis.concat(top.i);
        if (P.unbekannt(block)) { top.i++; continue; }
        return { block, pfad };
      }
      return null;
    }

    function neuerThread(sk) { const th = { sk, stack: [seq(sk.tue, [sk.index, 'tue'])], schlaf: 0, akt: null }; th.naechst = naechster(th); return th; }

    function passt(sk, ev) {
      if (P.ereignisUnbekannt(sk.wenn) || sk.wenn.typ !== ev.typ) return false;
      if (ev.figur != null && sk.figur !== ev.figur) return false;
      return Object.keys(P.EREIGNISSE[ev.typ].felder).every(k => sk.wenn[k] === ev[k]);
    }

    function armiere(ev) {
      let n = 0;
      for (const sk of skripte) {
        if (!passt(sk, ev)) continue;
        n++;
        const neu = neuerThread(sk), alt = threads.findIndex(t => t.sk === sk);
        if (alt >= 0) threads[alt] = neu; else threads.push(neu);
      }
      threads = threads.filter(t => t.naechst || t.schlaf > 0 || t.fragt);
      return n;
    }

    /* ---------- einen Block ausführen ---------- */
    function ausfuehren(th, nx) {
      const { block, pfad, kopf } = nx, top = th.stack[th.stack.length - 1], b = block.b;
      const r = { takte: 1 };
      if (!kopf && top) top.i++;                                   // Liste zeigt schon auf den Block danach
      switch (b) {
        case 'wiederhole':
          if (kopf) { kopf.rest--; th.stack.push(seq(block.tue, pfad.concat('tue'))); break; }
          { const n = ganz(block.n, 0, 999); if (n > 0) th.stack.push({ art: 'wiederhole', rest: n - 1, block, pfad }, seq(block.tue, pfad.concat('tue'))); }
          break;
        case 'immer':
          if (!kopf) th.stack.push({ art: 'immer', block, pfad });
          th.stack.push(seq(block.tue, pfad.concat('tue')));
          break;
        case 'bis': {
          const fertig = bedingung(block.bed, th);
          r.zweig = fertig ? null : 'tue';
          if (fertig) { if (kopf) th.stack.pop(); break; }
          if (!kopf) th.stack.push({ art: 'bis', block, pfad });
          th.stack.push(seq(block.tue, pfad.concat('tue')));
          break;
        }
        case 'falls': {
          const ja = bedingung(block.bed, th), k = ja ? 'tue' : 'sonst';
          r.zweig = Array.isArray(block[k]) ? k : null;
          if (r.zweig) th.stack.push(seq(block[k], pfad.concat(k)));
          break;
        }
        case 'warte': r.takte = Math.max(1, Math.round(ganz(block.n, 0, 60) * o.takteProSekunde)); break;
        case 'sende': warteschlange.push({ typ: 'nachricht', name: typeof block.name === 'string' ? block.name : '' }); break;
        case 'setze': case 'aendere': {
          if (typeof block.z !== 'string' || !block.z) break;
          const n = Math.round(wert(block.n)), v = clamp(b === 'setze' ? n : (zaehler[block.z] || 0) + n, -ZAEHLER_MAX, ZAEHLER_MAX);
          zaehler[block.z] = v;
          if (typeof welt.zaehler === 'function') welt.zaehler(block.z, v, ctx(th));
          break;
        }
        default: {
          let args;
          switch (b) {
            case 'gehe': args = { n: ganz(block.n, 0, 99) }; break;
            case 'gehenach': args = { r: block.r, n: block.n === undefined ? 1 : ganz(block.n, 0, 99) }; break;
            case 'drehe': args = { r: block.r }; break;
            case 'gehezu': args = { x: ganz(block.x, 1, 999), y: ganz(block.y, 1, 999) }; break;
            case 'sage': args = { text: String(block.text == null ? '' : block.text).slice(0, P.GRENZEN.text) }; break;
            case 'ton': args = { ton: block.ton }; break;
            case 'szene': args = { name: typeof block.name === 'string' ? block.name : '' }; break;
            case 'frage': args = { text: String(block.text == null ? '' : block.text).slice(0, P.GRENZEN.text) }; break;
            case 'setzetext': args = { feld: typeof block.feld === 'string' ? block.feld : '',
              text: typeof block.text === 'string' ? block.text.slice(0, P.GRENZEN.text) : String(block.text && typeof block.text.z === 'string' ? zaehler[block.text.z] || 0 : '') }; break;
            default: args = {};
          }
          const res = welt.tue(b, args, ctx(th));
          if (b === 'szene') warteschlange.push({ typ: 'szene', name: args.name });
          if (res && Number.isFinite(res.takte)) r.takte = Math.max(1, Math.round(res.takte));
          if (res && res.stopp) r.stopp = res.stopp;
          if (b === 'frage') { if (res && typeof res.antwort === 'string') antwort = res.antwort; else th.fragt = true; }
        }
      }
      return r;
    }

    /* ---------- Takt ---------- */
    function beende(neu, info) {
      status = neu;
      threads = []; warteschlange = [];
      if (timer) { clearTimeout(timer); timer = null; }
      if (typeof o.onEnde === 'function') o.onEnde(Object.assign({ takt }, info));
    }

    const nurFragen = () => threads.length > 0 && threads.every(t => t.fragt);
    function takt1() {
      if (nurFragen()) return;                                   // alle warten auf eine Antwort: kein Takt
      takt++; laufTakte++;
      const aktiv = [];
      let ende = null, fehler = null;
      for (const th of threads.slice()) {
        if (th.fragt) { aktiv.push(Object.assign({}, th.akt, { wartet: true })); continue; }
        if (th.schlaf > 0) { th.schlaf--; aktiv.push(Object.assign({}, th.akt, { wartet: true })); continue; }
        const nx = th.naechst;
        if (!nx) continue;
        let r;
        try { r = ausfuehren(th, nx); } catch (e) {
          fehler = { fehler: e && e.message ? e.message : String(e), pfad: nx.pfad, skript: th.sk.index, figur: th.sk.figur };
          break;
        }
        th.akt = { skript: th.sk.index, figur: th.sk.figur, pfad: nx.pfad, b: nx.block.b, wartet: false };
        aktiv.push(Object.assign({}, th.akt, r.zweig !== undefined ? { zweig: r.zweig } : {}));
        th.schlaf = r.takte - 1;
        if (r.stopp) { ende = { grund: 'welt', info: r.stopp, pfad: nx.pfad, skript: th.sk.index, figur: th.sk.figur }; break; }
        th.naechst = naechster(th);
      }
      if (!ende && !fehler) {
        threads = threads.filter(t => t.naechst || t.schlaf > 0 || t.fragt);
        const evs = warteschlange; warteschlange = [];
        for (const ev of evs) armiere(ev);
      }
      if (typeof o.onSchritt === 'function') o.onSchritt({ takt, aktiv, zaehler: Object.assign({}, zaehler) });
      if (fehler) {
        if (typeof o.onFehler === 'function') o.onFehler(fehler);
        return beende('fehler', { grund: 'fehler', pfad: fehler.pfad, info: fehler.fehler });
      }
      if (ende) return beende('gestoppt', ende);
      if (!threads.length) return beende('fertig', { grund: 'fertig' });
      if (laufTakte >= o.maxSchritte) {
        const hinweis = LA.t ? LA.t('ip.grenze') : 'ip.grenze';
        return beende('gestoppt', { grund: 'grenze', hinweis });
      }
    }

    function plane() {
      if (!o.automatisch || timer || status !== 'laeuft' || nurFragen()) return;   // wartet auf eine Antwort: ip.antwort plant weiter
      const ms = typeof o.taktMs === 'function' ? o.taktMs() : o.taktMs;
      timer = setTimeout(() => { timer = null; if (status !== 'laeuft') return; takt1(); plane(); }, Math.max(0, +ms || 0));
    }

    const api = {
      start(ev) {
        if (!ev || typeof ev.typ !== 'string') return 0;
        const war = status;
        if (ev.typ === 'start') { threads = []; warteschlange = []; }
        if (war !== 'laeuft' && war !== 'pausiert') laufTakte = 0;
        const n = armiere(ev);
        if (threads.length) {
          if (war !== 'pausiert') status = 'laeuft';
          plane();
        } else if (war !== 'laeuft' && war !== 'pausiert') {
          status = 'fertig';
          if (typeof o.onEnde === 'function') o.onEnde({ grund: 'fertig', takt });
        }
        return n;
      },
      schritt() { if (status === 'laeuft' || status === 'pausiert') takt1(); return api.zustand(); },
      pause() { if (status === 'laeuft') { status = 'pausiert'; if (timer) { clearTimeout(timer); timer = null; } } },
      weiter() { if (status === 'pausiert') { status = 'laeuft'; plane(); } },
      stopp() { if (status === 'laeuft' || status === 'pausiert') beende('gestoppt', { grund: 'stopp' }); },
      antwort(text) {
        antwort = String(text == null ? '' : text).slice(0, P.GRENZEN.text);
        for (const th of threads) th.fragt = false;
        plane();
      },
      bisZumEnde() {
        for (let i = 0; i < 1e6 && status === 'laeuft' && !nurFragen(); i++) takt1();
        return api.zustand();
      },
      zustand() {
        const aktiv = [];
        for (const th of threads) {
          if (th.schlaf > 0) aktiv.push(Object.assign({}, th.akt, { wartet: true }));
          else if (th.naechst) aktiv.push({ skript: th.sk.index, figur: th.sk.figur, pfad: th.naechst.pfad, b: th.naechst.block.b, wartet: false });
        }
        return { status, takt, aktiv, zaehler: Object.assign({}, zaehler), antwort, fragt: threads.some(t => t.fragt) };
      }
    };
    return api;
  }

  LA.Interp = { create, STEUER };
})(typeof window !== 'undefined' ? window : globalThis);
