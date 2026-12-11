/* storage.js – Speichern/Laden mit Versionierung (T9).
   Schlüssel: ggs-lernapps:v1:<appId>:<profilId> und ggs-lernapps:v1:<appId>:profiles
   Schlägt localStorage fehl (privater Modus, Safari mit file://), läuft alles im Arbeitsspeicher weiter;
   storage.persistent ist dann false und der Lehrkraftbereich zeigt einen Hinweis. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const PREFIX = 'ggs-lernapps:v1:';

  /* Migrationen: Schlüssel = alte Version, Funktion liefert das Objekt in der nächsten Version. */
  const MIGRATIONS = {
    0: o => { o.v = 1; return o; }           // Stände ohne Versionsfeld (Entwicklungsstand) → v1
  };

  const storage = {
    appId: 'app',
    persistent: true,
    mem: {},
    backend: null,

    init(appId, backend) {
      storage.appId = appId;
      storage.mem = {};
      storage.backend = null;
      storage.persistent = false;
      try {
        if (backend === false) throw new Error('nur Arbeitsspeicher');      // LearningView: der Stand liegt in der Plattform
        const b = backend || g.localStorage;
        const probe = PREFIX + appId + ':__probe';
        b.setItem(probe, '1');
        if (b.getItem(probe) !== '1') throw new Error('nicht lesbar');
        b.removeItem(probe);
        storage.backend = b;
        storage.persistent = true;
      } catch (e) { /* Arbeitsspeicher-Modus */ }
      return storage.persistent;
    },
    key: suffix => PREFIX + storage.appId + ':' + suffix,

    migrate(obj) {
      if (!obj || typeof obj !== 'object') return null;
      let v = obj.v || 0, guard = 0;
      while (v < LA.FORMAT_VERSION && MIGRATIONS[v] && guard++ < 20) { obj = MIGRATIONS[v](obj); v = obj.v; }
      return obj;
    },
    load(suffix) {
      const k = storage.key(suffix);
      let raw = null;
      if (storage.backend) { try { raw = storage.backend.getItem(k); } catch (e) { storage._fail(); } }
      if (raw == null) raw = storage.mem[k] != null ? storage.mem[k] : null;
      if (raw == null) return null;
      try { return storage.migrate(JSON.parse(raw)); } catch (e) { return null; }
    },
    save(suffix, obj) {
      const k = storage.key(suffix);
      const raw = JSON.stringify(Object.assign({ v: LA.FORMAT_VERSION }, obj));
      storage.mem[k] = raw;
      if (!storage.backend) return false;
      try { storage.backend.setItem(k, raw); return true; } catch (e) { storage._fail(); return false; }
    },
    remove(suffix) {
      const k = storage.key(suffix);
      delete storage.mem[k];
      if (storage.backend) { try { storage.backend.removeItem(k); } catch (e) { storage._fail(); } }
    },
    _fail() { storage.persistent = false; storage.backend = null; },

    /** Datei zum Herunterladen anbieten (Blob + a[download]), ohne Netz. */
    download(filename, text, mime) {
      const blob = new Blob([text], { type: (mime || 'application/json') + ';charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = LA.h('a', { href: url, download: filename, style: 'display:none' });
      document.body.append(a);
      a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
      storage.lastDownload = { filename, text, mime };
    }
  };
  LA.storage = storage;
})(typeof globalThis !== 'undefined' ? globalThis : this);
