/* log.js – Protokoll je Aufgabe (T5.3) und Auswertung für den Lehrkraftbereich (T10).
   Eintrag (Kurzschlüssel): { t, app, mode, level, task, q, answer:[…], ok, tries, hint, ms, err:[…], c, rep, gesture }
     ok   = vom Kind selbst gelöst (bevor die Lösung gezeigt wurde)
     hint = höchste gezeigte Hilfestufe (0 = ohne Hilfe, 1 = Hilfe, 2 = Lösung mit Weg)
     obs  = Beobachtungen, auch bei richtiger Antwort (z. B. ZAEHLT, STRUKT_IGN)
     c    = Kompetenz-ID aus dem Manifest, q = lesbare Aufgabe für Beispiele, rep = 1 bei Wiederholungsaufgabe */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const MAX = 2000, RECENT = 20, MIN_N = 10;

  const noHelp = e => !!e.ok && !e.hint;
  const CLASSES = {
    sicher: { label: 'sicher', symbol: '●' },
    teilweise: { label: 'teilweise sicher', symbol: '◐' },
    foerder: { label: 'Förderbedarf', symbol: '○' },
    wenig: { label: 'noch zu wenig Daten', symbol: '–' }
  };

  const log = {
    MAX, RECENT, MIN_N, CLASSES, noHelp,

    /** Eintrag anhängen; über 2000 Einträge werden die ältesten in pdata.agg zusammengefasst. */
    add(pdata, entry) {
      pdata.log.push(entry);
      if (pdata.log.length > MAX) log.compact(pdata, MAX);
    },
    compact(pdata, keep) {
      const old = pdata.log.splice(0, pdata.log.length - keep);
      for (const e of old) {
        const a = pdata.agg[e.c || '?'] = pdata.agg[e.c || '?'] || { n: 0, ok0: 0, ms: 0, err: {} };
        a.n++; if (noHelp(e)) a.ok0++; a.ms += e.ms || 0;
        for (const code of (e.err || []).concat(e.obs || [])) a.err[code] = (a.err[code] || 0) + 1;
      }
    },

    /** sicher ≥ 80 % ohne Hilfe (mind. 10 Aufgaben) · teilweise sicher 50–79 % · Förderbedarf < 50 % */
    classify(n, ok0) {
      if (n < MIN_N) return 'wenig';
      const p = ok0 / n;
      return p >= 0.8 ? 'sicher' : p >= 0.5 ? 'teilweise' : 'foerder';
    },

    /** Letzte n Einträge zu Modus + Stufe (für Stufenaufstieg); Wiederholungsaufgaben zählen dabei nicht. */
    lastOf(pdata, mode, level, n) {
      const out = [];
      for (let i = pdata.log.length - 1; i >= 0 && out.length < n; i--) {
        const e = pdata.log[i];
        if (e.mode === mode && e.level === level && !e.rep) out.push(e);
      }
      return out;
    },

    /** Je Kompetenz: Einstufung aus den letzten 20 Aufgaben, Gesamtzahlen, mittlere Zeit, Verlauf, Heftverweise. */
    competenceStats(pdata, manifest) {
      return (manifest.competences || []).map(c => {
        const es = pdata.log.filter(e => e.c === c.id);
        const recent = es.slice(-RECENT);
        const a = (pdata.agg || {})[c.id] || { n: 0, ok0: 0, ms: 0 };
        const n = es.length + a.n, ok0 = es.filter(noHelp).length + a.ok0;
        const ms = es.reduce((s, e) => s + (e.ms || 0), 0) + a.ms;
        const rn = recent.length, rok = recent.filter(noHelp).length;
        const trend = [];
        for (let i = 0; i < es.length; i += 10) { const part = es.slice(i, i + 10); if (part.length >= 5) trend.push(Math.round(100 * part.filter(noHelp).length / part.length)); }
        return {
          id: c.id, title: c.title, hefte: c.hefte || {}, n, ok0,
          pct: n ? Math.round(100 * ok0 / n) : null,
          recentN: rn, recentPct: rn ? Math.round(100 * rok / rn) : null,
          cls: log.classify(rn, rok), avgSec: n ? Math.round(ms / n / 100) / 10 : null, trend: trend.slice(-8)
        };
      });
    },

    /** Häufigkeit der Fehlertypen mit Beispielen („siebenundvierzig → 74“). */
    errorStats(pdata, manifest) {
      const map = {};
      for (const [c, a] of Object.entries(pdata.agg || {})) for (const [code, n] of Object.entries(a.err || {})) (map[code] = map[code] || { code, n: 0, examples: [] }).n += n;
      for (const e of pdata.log) {
        (e.err || []).forEach((code, i) => {
          const m = map[code] = map[code] || { code, n: 0, examples: [] };
          m.n++;
          const wrong = (e.answer || [])[i];
          const ex = (e.q || e.task) + ' → ' + (wrong != null ? wrong : '?');
          if (!m.examples.includes(ex)) { m.examples.push(ex); if (m.examples.length > 3) m.examples.shift(); }
        });
        for (const code of e.obs || []) {                       // Beobachtungen (Aufgabe war richtig, Vorgehen auffällig)
          const m = map[code] = map[code] || { code, n: 0, examples: [] };
          m.n++;
          const ex = e.q || e.task;
          if (!m.examples.includes(ex)) { m.examples.push(ex); if (m.examples.length > 3) m.examples.shift(); }
        }
      }
      const names = manifest.errorCodes || {};
      return Object.values(map).map(m => Object.assign(m, { title: names[m.code] || (m.code === 'SONST' ? 'sonstiger Fehler' : m.code) })).sort((a, b) => b.n - a.n);
    },

    /** CSV der Auswertung (Semikolon, für Tabellenprogramme mit deutscher Einstellung). */
    toCSV(rows, manifest) {
      const cell = v => { const s = v == null ? '' : String(v); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const lines = [['Kind', 'Lernprofil', 'Kompetenz', 'Aufgaben gesamt', 'ohne Hilfe richtig', 'Prozent gesamt', 'Prozent letzte 20', 'Einstufung', 'Zeit je Aufgabe (s)', 'Häufige Fehler', 'Wiederholen Standardheft', 'Wiederholen F-Heft']];
      for (const { profile, pdata } of rows) {
        const errs = log.errorStats(pdata, manifest).slice(0, 3).map(e => e.title + ' (' + e.n + '×)').join(', ');
        for (const c of log.competenceStats(pdata, manifest)) {
          lines.push([profile.name, profile.lp, c.title, c.n, c.ok0, c.pct, c.recentPct, CLASSES[c.cls].label, c.avgSec == null ? '' : String(c.avgSec).replace('.', ','), errs,
            LA.hefte.list(c.hefte.standard).join(', '), LA.hefte.list(c.hefte.F, true).join(', ')]);
        }
      }
      return '﻿' + lines.map(l => l.map(cell).join(';')).join('\r\n') + '\r\n';
    }
  };
  LA.log = log;
})(typeof globalThis !== 'undefined' ? globalThis : this);
