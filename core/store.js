/* store.js – Projektspeicher (K1) und Fertig-Meldung (K2), CODING_LERNAPPS.md 5.10.
   ctx.store.get(key) · ctx.store.set(key, wert) · ctx.store.size() · ctx.store.keys(): Daten einer App je Profil in pdata.app
   (Einzeldatei und SCORM-Paket: Gerätespeicher; LearningView: im Speicherstand { version, app, lp, pdata }; Datei-Export: mit).
   Werte sind JSON und werden kopiert. Die Grenze lässt im LearningView-Stand (1 MiB) Platz für den übrigen Stand;
   das Protokoll kürzt learningview.js, Projekte nie. Ab 800 KB meldet set eine Warnung, über der Grenze lehnt es ab.
   ctx.done({ anteil }): LearningView-Ergebnis (jede Meldung schließt die Aufgabe ab, nur 1 = 100 % gilt als erledigt),
   SCORM completed mit Punkten, Nachricht „ggs-lernapp-done“ ans Elternfenster, pdata.fertig[modus] = { anteil, t }. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const bytes = s => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).byteLength : unescape(encodeURIComponent(s)).length);
  /** JSON-Kopie; null, wenn der Wert kein reines JSON ist (Funktionen, NaN, Zyklen …). */
  function kopie(v) {
    if (v === undefined) return { v: undefined };
    let s;
    try { s = JSON.stringify(v, (k, x) => { if (typeof x === 'function' || typeof x === 'symbol' || (typeof x === 'number' && !isFinite(x))) throw new Error('kein JSON'); return x; }); } catch (e) { return null; }
    return { v: JSON.parse(s) };
  }

  const store = {
    WARN_BYTES: 800000,
    MAX_BYTES: 1048576 - 65536,          // 960 KiB: Rest des LearningView-Stands (Stufen, Zähler, gekürztes Protokoll) passt dazu
    bytes,

    /** Speicher über pdata.app. opts: { save(), readonly, onWarn(size), onFull() } */
    make(pdata, opts) {
      opts = opts || {};
      if (!pdata.app || typeof pdata.app !== 'object') pdata.app = {};
      const size = () => bytes(JSON.stringify(pdata.app));
      return {
        readonly: !!opts.readonly,
        get(key) { const c = kopie(pdata.app[key]); return c ? c.v : undefined; },
        keys: () => Object.keys(pdata.app),
        size,
        set(key, wert) {
          if (opts.readonly) return { ok: false, grund: 'nurLesen' };
          if (typeof key !== 'string' || !key) return { ok: false, grund: 'schluessel' };
          const c = kopie(wert);
          if (!c) return { ok: false, grund: 'wert' };
          const neu = Object.assign({}, pdata.app);
          if (c.v === undefined) delete neu[key]; else neu[key] = c.v;
          const n = bytes(JSON.stringify(neu));
          if (n > store.MAX_BYTES) { if (opts.onFull) opts.onFull(n); return { ok: false, grund: 'voll', size: n }; }
          pdata.app = neu;
          if (opts.save) opts.save();
          const warn = n >= store.WARN_BYTES;
          if (warn && opts.onWarn) opts.onWarn(n);
          return { ok: true, size: n, warn };
        }
      };
    },

    /** Fertig-Meldung eines (freien) Modus. Gibt { anteil } zurück. */
    done({ pdata, modeId, lp, manifest, anteil, now }) {
      const a = Math.max(0, Math.min(1, anteil == null || !isFinite(Number(anteil)) ? 1 : Number(anteil)));
      pdata.fertig = Object.assign({}, pdata.fertig, { [modeId]: { anteil: a, t: Math.floor((now != null ? now : Date.now()) / 1000) } });
      if (LA.lv) LA.lv.score(a);
      if (LA.scorm) LA.scorm.done(a, pdata, lp, manifest);
      if (LA.embed) LA.embed.postDone(manifest.id, modeId, a);
      return { anteil: a };
    }
  };
  LA.store = store;
})(typeof globalThis !== 'undefined' ? globalThis : this);
