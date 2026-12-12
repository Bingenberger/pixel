/* learningview.js – Anbindung an LearningView (Embed API, Beschreibung: learningview.org, Seite embed-api.php).
   Aktiv nur, wenn LearningView vor dem ersten Skript window.learningView setzt und die App eingebettet läuft.
   Nachrichten gehen nur an die feste Origin; Antworten zählen nur von window.parent mit dieser Origin.
   Modi: student (üben, Stand laden/speichern, Ergebnis melden) · studentReview (Auswertung eines Kindes, nur lesen)
         class (Klassenübersicht) · preview (üben ohne Speichern) · settings (Lehrkraft legt die Vorgabe der Aufgabe fest).
   Speicherstand je Kind und Aufgabe: { version:1, app, lp, pdata } als JSON, höchstens 1 MiB (sonst Protokoll gekürzt).
   Vorlage der Aufgabe (appTemplate): { version:1, preset:{…} } im Format des Kursbaukastens (core/preset.js), ohne Personendaten. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const ORIGIN = 'https://learningview.org';
  const MODES = ['class', 'student', 'studentReview', 'preview', 'settings'];
  const LPS = ['F', 'S', 'Fuchs'];

  const lv = {
    ORIGIN, MAX_BYTES: 1048576, TARGET_BYTES: 1000000, GAP_MS: 2000, DEBOUNCE_MS: 400, RETRY_MS: 5000,
    active: false, mode: '', template: '', win: null,
    handlers: {}, canSave: false,
    pending: null, inflight: false, lastSend: 0, status: 'idle', lastError: null, onStatus: null, timer: null,

    /** LearningView erkennen. win: Fenster (Tests), sonst globalThis. */
    detect(win) {
      win = win || g;
      const o = win.learningView;
      lv.win = win;
      lv.active = !!(o && typeof o === 'object' && win.parent && win.parent !== win);
      lv.mode = lv.active ? (MODES.includes(o.mode) ? o.mode : 'student') : '';
      lv.template = lv.active && typeof o.appTemplate === 'string' ? o.appTemplate : '';
      lv.handlers = {}; lv.tpl = { pending: null, inflight: false }; lv.pending = null; lv.inflight = false; lv.status = 'idle'; lv.lastError = null; lv.canSave = false;
      if (lv.active && win.addEventListener && win.__lvListen !== true) {
        win.__lvListen = true;
        win.addEventListener('message', e => lv.receive(e, win));
      }
      return lv.active;
    },
    send(msg) {
      if (!lv.active) return;
      try { lv.win.parent.postMessage(msg, ORIGIN); } catch (e) { /* Elternfenster weg */ }
    },
    receive(e, win) {
      if (!lv.active || win !== lv.win || e.source !== win.parent || e.origin !== ORIGIN) return;
      const d = e.data, key = typeof d === 'string' ? d : (d && (d.type || d.action));
      const fn = key && lv.handlers[key];
      if (fn) fn(d);
    },
    on(type, fn) { lv.handlers[type] = fn; },
    off(type) { delete lv.handlers[type]; },

    /* ---------- Vorlage der Aufgabe ---------- */
    templateConfig() {
      if (!lv.template) return null;
      try { const o = JSON.parse(lv.template); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
    },
    templatePreset() { const c = lv.templateConfig(); return c && c.preset && typeof c.preset === 'object' ? c.preset : null; },
    /** Vorlage aus einer Vorgabe: nur die geprüften Felder (preset.parse), keine Namen, IDs oder Ergebnisse. */
    templateFor(m, raw) {
      const p = LA.preset.parse(Object.assign({}, raw, { v: 1, app: m.id }), m) || { v: 1, app: m.id };
      delete p.titel;
      return JSON.stringify({ version: 1, preset: p });
    },

    /* ---------- Speicherstand ---------- */
    bytes: s => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).byteLength : unescape(encodeURIComponent(s)).length),
    pack(session, appId) {
      const lp = LPS.includes(session.lp) ? session.lp : null;
      let s = JSON.stringify({ version: 1, app: appId, lp, pdata: session.pdata });
      if (lv.bytes(s) <= lv.TARGET_BYTES) return s;
      const pd = JSON.parse(JSON.stringify(session.pdata));          // Kopie: der Stand im Arbeitsspeicher bleibt vollständig
      let keep = pd.log.length;
      while (lv.bytes(s) > lv.TARGET_BYTES && keep > 0) {
        keep = Math.floor(keep * 0.7);
        LA.log.compact(pd, keep);
        s = JSON.stringify({ version: 1, app: appId, lp, pdata: pd });
      }
      return s;
    },
    unpack(str, appId) {
      if (!str) return null;
      let o;
      try { o = JSON.parse(str); } catch (e) { return null; }
      if (!o || o.version !== 1 || o.app !== appId || !o.pdata || typeof o.pdata !== 'object') return null;
      const pd = Object.assign(LA.profiles.freshData(), o.pdata);
      if (!Array.isArray(pd.log)) pd.log = [];
      for (const k of ['cur', 'agg', 'upReady', 'app']) if (!pd[k] || typeof pd[k] !== 'object') pd[k] = {};
      return { lp: LPS.includes(o.lp) ? o.lp : null, pdata: pd };
    },
    load(cb, timeoutMs) {
      let done = false;
      const timer = setTimeout(() => { if (done) return; done = true; lv.off('sendAnswerData'); cb(null, 'timeout'); }, timeoutMs || 8000);
      lv.on('sendAnswerData', d => {
        if (done) return;
        done = true; clearTimeout(timer); lv.off('sendAnswerData');
        cb(typeof d.data === 'string' ? d.data : '', null);
      });
      lv.send({ type: 'getAnswerData' });
    },

    /* Speichern: nie parallel, erst nach "SAVED" der nächste (neueste) Stand; Fehler werden gemeldet und später wiederholt. */
    setStatus(st, err) { lv.status = st; lv.lastError = err || null; if (lv.onStatus) lv.onStatus(st, err); },
    saveNow(str) {
      lv.pending = str;
      if (!lv.inflight) lv.flush();
    },
    flush() {
      if (lv.inflight || lv.pending == null) return;
      const data = lv.pending;
      lv.pending = null;
      lv.inflight = true;
      lv.lastSend = Date.now();
      lv.setStatus('saving');
      lv.on('SAVED', () => lv.answered(null));
      lv.on('saveAnswerDataError', d => lv.answered(d.error || 'SAVE_FAILED', data));
      lv.send({ type: 'saveAnswerData', data });
    },
    answered(err, data) {
      lv.inflight = false;
      if (err) {
        lv.setStatus('error', err);
        if (err === 'SAVE_FAILED' && lv.pending == null) setTimeout(() => { if (lv.pending == null && !lv.inflight) { lv.pending = data; lv.flush(); } }, lv.RETRY_MS);
      } else lv.setStatus(lv.pending != null ? 'saving' : 'saved');
      if (lv.pending != null) setTimeout(lv.flush, Math.max(0, lv.GAP_MS - (Date.now() - lv.lastSend)));
    },
    /** Nach jeder Änderung des Arbeitsstands (shell.save): gebündelt speichern. */
    queue(session) {
      if (!lv.active || lv.mode !== 'student' || !lv.canSave || !session) return;
      clearTimeout(lv.timer);
      const p = session.profile || {};
      lv.timer = setTimeout(() => lv.saveNow(lv.pack({ lp: p.lpChosen ? p.lp : null, pdata: session.pdata }, LA.data.manifest.id)), lv.DEBOUNCE_MS);
    },

    /* Vorlage speichern (nur im Modus settings): ebenfalls nacheinander, der neueste Stand gewinnt. */
    tpl: { pending: null, inflight: false },
    onTemplateStatus: null,
    saveTemplate(str) {
      lv.tpl.pending = str;
      lv.flushTemplate();
    },
    flushTemplate() {
      const q = lv.tpl;
      if (q.inflight || q.pending == null) return;
      const data = q.pending;
      q.pending = null; q.inflight = true;
      const done = err => {
        q.inflight = false;
        if (lv.onTemplateStatus) lv.onTemplateStatus(err ? 'error' : (q.pending != null ? 'saving' : 'saved'), err);
        if (q.pending != null) setTimeout(lv.flushTemplate, 0);
      };
      lv.on('APP_TEMPLATE_SAVED', () => done(null));
      lv.on('saveAppTemplateError', d => done(d.error || 'SAVE_FAILED'));
      if (lv.onTemplateStatus) lv.onTemplateStatus('saving');
      lv.send({ type: 'saveAppTemplate', data });
    },

    /* ---------- Ergebnis, Dialog, Klasse ---------- */
    score(pct) {
      if (!lv.active || lv.mode !== 'student') return;
      const x = Math.max(0, Math.min(1, Number(pct) || 0));
      lv.send({ result: { score: { scaled: Math.round(x * 1000) / 1000 } } });
    },
    dialogMax() { lv.send({ type: 'setDialogSize', size: 'max' }); },
    /** Klassenübersicht: cb({pending}) während der Zustimmung, dann cb({data, error}). */
    classData(cb, timeoutMs) {
      let waiting = true;
      const timer = setTimeout(() => { if (waiting) { waiting = false; lv.off('sendClassAnswerData'); lv.off('classDataConsentPending'); cb({ data: [], error: 'TIMEOUT' }); } }, timeoutMs || 10000);
      lv.on('classDataConsentPending', () => { clearTimeout(timer); cb({ pending: true }); });
      lv.on('sendClassAnswerData', d => {
        waiting = false; clearTimeout(timer); lv.off('sendClassAnswerData'); lv.off('classDataConsentPending');
        cb({ data: Array.isArray(d.data) ? d.data : [], error: d.error || null });
      });
      lv.send({ type: 'getClassAnswerData' });
    },

    /* ---------- Einstellungen: gleiche Regeln wie der Kursbaukasten (core/baukasten/lib.js) ---------- */
    modesOf: (m, modi) => (m.modes || []).filter(x => (modi || []).includes(x.id)),
    commonLevels(m, modi) {
      const ms = lv.modesOf(m, modi);
      if (!ms.length) return [];
      const lists = ms.map(x => LA.engine.levels(m, x.id));
      return lists[0].filter(l => lists.every(ls => ls.some(y => y.id === l.id)));
    },
    commonProfiles(m, modi, appSettings) {
      const ms = lv.modesOf(m, modi), as = appSettings || {};
      if (!ms.length) return [];
      return LPS.filter(p => ms.every(x => (x.unlock && as[x.unlock] === true) || (x.profiles || LPS).includes(p)));
    },
    /** allowAll (LearningView): ohne Auswahl stehen alle Übungen offen, das ist kein Fehler. */
    problems(m, p, allowAll) {
      const out = [], as = p.app_settings || {};
      if (!(p.modi || []).length && !allowAll) out.push('Bitte mindestens eine Übung wählen.');
      for (const k of m.requiredSettings || []) {
        if (as[k] == null || as[k] === '') out.push('Bitte die Einstellung „' + ((m.settingsInfo || {})[k] || {}).label + '“ wählen – ohne sie kann kein Kind üben.');
      }
      if ((p.modi || []).length && !lv.commonProfiles(m, p.modi, as).length) out.push('Für diese Übungen gibt es keinen gemeinsamen Lernweg. Bitte weniger Übungen zusammen wählen.');
      return out;
    }
  };
  LA.lv = lv;
})(typeof globalThis !== 'undefined' ? globalThis : this);
