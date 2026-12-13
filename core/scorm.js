/* scorm.js – optionale SCORM-1.2-Anbindung (T11.3). Nur im SCORM-Build aktiv (LA.data.build.scorm).
   Ohne SCORM-API im Elternfenster arbeitet dieselbe Datei normal mit localStorage. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const MAX_SUSPEND = 4000;

  function findAPI(win) {
    let n = 0;
    try {
      while (win && n++ < 12) {
        if (win.API) return win.API;
        if (win.parent && win.parent !== win) win = win.parent; else break;
      }
    } catch (e) { /* fremder Ursprung */ }
    return null;
  }

  const scorm = {
    MAX_SUSPEND,
    active: false,
    api: null,
    count: 0,

    init() {
      if (!(LA.data.build && LA.data.build.scorm)) return false;
      let api = findAPI(g);
      try { if (!api && g.opener) api = findAPI(g.opener); } catch (e) { /* egal */ }
      if (!api) return false;
      try {
        if (String(api.LMSInitialize('')) !== 'true') return false;
        scorm.api = api;
        scorm.active = true;
        scorm.count = parseInt(scorm.get('cmi.interactions._count'), 10) || 0;
        const status = scorm.get('cmi.core.lesson_status');
        if (!status || status === 'not attempted') scorm.set('cmi.core.lesson_status', 'incomplete');
        g.addEventListener('pagehide', scorm.finish);
        g.addEventListener('beforeunload', scorm.finish);
      } catch (e) { scorm.active = false; }
      return scorm.active;
    },
    get(k) { try { return String(scorm.api.LMSGetValue(k) || ''); } catch (e) { return ''; } },
    set(k, v) { try { return String(scorm.api.LMSSetValue(k, String(v))) === 'true'; } catch (e) { return false; } },
    commit() { try { scorm.api.LMSCommit(''); } catch (e) { /* egal */ } },

    /** Name und Kennung aus dem LMS; „Muster, Mia“ → Vorname „Mia“. Dann entfällt die Profilwahl. */
    student() {
      if (!scorm.active) return null;
      const raw = scorm.get('cmi.core.student_name');
      const id = scorm.get('cmi.core.student_id') || raw || 'kind';
      const first = (raw.includes(',') ? raw.split(',')[1] : raw.split(' ')[0]) || 'Kind';
      return { id: 'lms' + String(id).replace(/[^A-Za-z0-9]/g, '').slice(0, 24), name: first.trim().split(' ')[0].slice(0, 20) || 'Kind' };
    },

    /** Kompakter Arbeitsstand (< 4000 Zeichen): Stufen, Sterne, Kompetenz-Zähler der letzten 20 Aufgaben, Nachweis der App (a) – keine Rohprotokolle. */
    pack(pdata, lp, manifest) {
      const k = {};
      for (const c of LA.log.competenceStats(pdata, manifest)) k[c.id] = [c.n, c.ok0, c.recentN, Math.round((c.recentPct || 0) * c.recentN / 100)];
      const state = { v: 1, lp, cur: pdata.cur, st: pdata.stars, r: pdata.rounds, k };
      if (pdata.leitner) state.l = pdata.leitner;
      if (LA.app && typeof LA.app.scormInfo === 'function') {               // K4: kurzer Nachweis der App (Studio: Bausteine-Nachweis), ohne Projekte
        try { const a = LA.app.scormInfo(pdata); if (a && typeof a === 'object') state.a = a; } catch (e) { /* ohne Nachweis */ }
      }
      let s = JSON.stringify(state);
      if (s.length > MAX_SUSPEND && state.a) { delete state.a; s = JSON.stringify(state); }
      if (s.length > MAX_SUSPEND && state.l) { delete state.l; s = JSON.stringify(state); }
      if (s.length > MAX_SUSPEND) s = JSON.stringify({ v: 1, lp, cur: pdata.cur, st: pdata.stars, r: pdata.rounds });
      return s;
    },
    saveState(pdata, lp, manifest) {
      if (!scorm.active) return;
      scorm.set('cmi.suspend_data', scorm.pack(pdata, lp, manifest));
      scorm.commit();
    },
    /** Stand aus dem LMS in einen (leeren oder älteren) lokalen Stand übernehmen – z. B. auf einem anderen Gerät. */
    restore(pdata) {
      if (!scorm.active) return false;
      let s = null;
      try { s = JSON.parse(scorm.get('cmi.suspend_data') || 'null'); } catch (e) { s = null; }
      if (!s || s.v !== 1 || (s.r || 0) <= (pdata.rounds || 0)) return false;
      pdata.cur = Object.assign({}, pdata.cur, s.cur || {});
      pdata.stars = s.st || 0;
      pdata.rounds = s.r || 0;
      if (s.l) pdata.leitner = s.l;
      if (!pdata.log.length && s.k) for (const [c, v] of Object.entries(s.k)) pdata.agg[c] = { n: v[0], ok0: v[1], ms: 0, err: {} };
      return true;
    },

    /** Je Aufgabe eine Interaktion, ID im Muster A1_blitz_S4_10r3b */
    interaction(entry) {
      if (!scorm.active) return;
      const n = scorm.count++, p = 'cmi.interactions.' + n + '.';
      const id = [entry.app.toUpperCase(), entry.mode, 'S' + entry.level, entry.task].join('_').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 250);
      scorm.set(p + 'id', id);
      scorm.set(p + 'type', 'fill-in');
      scorm.set(p + 'student_response', String(entry.answer.join('|')).replace(/[^A-Za-z0-9|,._ -]/g, '').slice(0, 250));
      scorm.set(p + 'result', LA.log.noHelp(entry) ? 'correct' : 'wrong');
    },
    /** Rundenende: Punktzahl = Prozent „ohne Hilfe richtig“ der letzten Runde. */
    roundDone(summary, pdata, lp, manifest) {
      if (!scorm.active) return;
      scorm.set('cmi.core.score.min', 0);
      scorm.set('cmi.core.score.max', 100);
      scorm.set('cmi.core.score.raw', Math.round(summary.pct * 100));
      const need = (LA.preset && LA.preset.active && LA.preset.active.abschluss) || 1;           // Kursbaukasten: abgeschlossen nach n Runden
      scorm.set('cmi.core.lesson_status', (pdata.rounds || 0) >= need ? 'completed' : 'incomplete');
      scorm.saveState(pdata, lp, manifest);
    },
    storedLength() { return scorm.active ? scorm.get('cmi.suspend_data').length : 0; },
    /** Echt-Test (Auftrag 10): Probe genau n Zeichen lang in cmi.suspend_data; { ok, error, back } – back = Länge beim Zurücklesen. */
    probe(n) {
      if (!scorm.active) return { ok: false, error: 'keine Lernplattform', back: 0 };
      const leer = JSON.stringify({ v: 1, probe: '' }).length;
      const s = JSON.stringify({ v: 1, probe: 'x'.repeat(Math.max(0, n - leer)) });
      const ok = scorm.set('cmi.suspend_data', s);
      let error = '';
      if (!ok) { try { error = String(scorm.api.LMSGetLastError()) + ' ' + String(scorm.api.LMSGetErrorString(scorm.api.LMSGetLastError())); } catch (e) { error = '?'; } }
      scorm.commit();
      return { ok, error: error.trim(), back: scorm.get('cmi.suspend_data').length };
    },
    /** K2: Fertig-Meldung eines freien Modus – abgeschlossen, Punkte = Anteil (Projekte bleiben im Gerätespeicher, K4). */
    done(anteil, pdata, lp, manifest) {
      if (!scorm.active) return;
      scorm.set('cmi.core.score.min', 0);
      scorm.set('cmi.core.score.max', 100);
      scorm.set('cmi.core.score.raw', Math.round(anteil * 100));
      scorm.set('cmi.core.lesson_status', 'completed');
      scorm.saveState(pdata, lp, manifest);
    },
    finish() {
      if (!scorm.active) return;
      scorm.active = false;
      try { scorm.api.LMSCommit(''); scorm.api.LMSFinish(''); } catch (e) { /* egal */ }
    }
  };
  LA.scorm = scorm;
})(typeof globalThis !== 'undefined' ? globalThis : this);
