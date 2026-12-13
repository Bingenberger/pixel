/* preset.js – Vorgabe aus dem Kursbaukasten (dist/baukasten.html).
   Quelle: var LA_PRESET = {…} (in die Datei eingesetzt) oder ?vorgabe=<base64url-JSON> (Link).
   Format: { v:1, app, modi?, stufe?, stufeFest?, profil?, runde?, nichtleser?, app_settings?, abschluss?, titel? }
   Die Vorgabe wird gegen das Manifest geprüft (Unbekanntes fällt weg) und auf die vorhandenen Mechanismen übertragen:
   URL-Parameter (profil, stufe, runde, nichtleser, modus + lock), settings.modesOff, settings.app, Rundenlängen.
   Mit Vorgabe speichert die App in einem eigenen Bereich (<app>~<key>); die normale App auf dem Gerät bleibt unberührt. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const LPS = { f: 'F', s: 'S', standard: 'S', fuchs: 'Fuchs' };
  const isInt = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;

  function decode(s) {
    const b = String(s).replace(/-/g, '+').replace(/_/g, '/');
    const bin = typeof g.atob === 'function' ? g.atob(b) : Buffer.from(b, 'base64').toString('binary');
    return JSON.parse(decodeURIComponent(Array.from(bin, c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
  }

  const preset = {
    active: null,

    /** Vorgabe als base64url-JSON für ?vorgabe= (Gegenstück zu decode; gleiches Format wie der Kursbaukasten) */
    encode(o) {
      const s = unescape(encodeURIComponent(JSON.stringify(o)));
      const b = typeof g.btoa === 'function' ? g.btoa(s) : Buffer.from(s, 'binary').toString('base64');
      return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },

    parse(raw, m) {
      let o = raw;
      if (typeof raw === 'string') { try { o = decode(raw); } catch (e) { return null; } }
      if (!o || typeof o !== 'object' || o.app !== m.id) return null;
      const out = { v: 1, app: m.id };
      const modes = m.modes || [];
      if (Array.isArray(o.modi)) {
        const ok = o.modi.filter((id, i) => modes.some(x => x.id === id) && o.modi.indexOf(id) === i);
        if (ok.length) out.modi = ok;
      }
      const chosen = out.modi ? modes.filter(x => out.modi.includes(x.id)) : modes;
      const lv = x => (x.levels || (m.levels || []).map(l => l.id));
      if (isInt(o.stufe, 0, 99) && chosen.some(x => lv(x).includes(o.stufe))) out.stufe = o.stufe;
      if (o.stufeFest === true && 'stufe' in out) out.stufeFest = true;
      const lp = LPS[String(o.profil || '').toLowerCase()];
      if (lp) out.profil = lp;
      if (isInt(o.runde, 3, 30)) out.runde = o.runde;
      if (o.nichtleser === true) out.nichtleser = true;
      if (isInt(o.abschluss, 1, 50)) out.abschluss = o.abschluss;
      if (typeof o.titel === 'string' && o.titel.trim()) out.titel = o.titel.trim().slice(0, 200);
      if (o.app_settings && typeof o.app_settings === 'object') {
        const def = m.settings || {}, as = {};
        for (const [k, v] of Object.entries(o.app_settings)) {
          if (!(k in def)) continue;
          const t = typeof def[k];
          if (t === 'boolean' && typeof v === 'boolean') as[k] = v;
          else if (t === 'number' && Number.isFinite(Number(v)) && v !== '' && typeof v !== 'boolean') as[k] = Number(v);
          else if (t === 'string' && (typeof v === 'string' || typeof v === 'number')) {
            const i = (m.settingsInfo || {})[k] || {}, max = Number.isInteger(i.max) ? i.max : 200, str = String(v);
            if (str.length <= max) as[k] = str;
            else if (!i.datei) as[k] = str.slice(0, max);           // Dateiinhalt (z. B. Startprojekt) nie abschneiden: verwerfen
          }
        }
        if (Object.keys(as).length) out.app_settings = as;
      }
      return out;
    },

    /** fallback: Vorgabe aus der Vorlage einer LearningView-Aufgabe (gilt nur ohne Vorgabe in Datei oder Link). */
    load(m, search, fallback) {
      let p = null;
      if (g.LA_PRESET) p = preset.parse(g.LA_PRESET, m);
      else {
        const v = new URLSearchParams(search || '').get('vorgabe');
        if (v) p = preset.parse(v, m);
        else if (fallback) p = preset.parse(fallback, m);
      }
      preset.active = p;
      return p;
    },

    /** FNV-1a über die geprüfte Vorgabe → 8 Hex-Zeichen (Speicherbereich, SCORM-Kennung) */
    key(p) {
      const s = JSON.stringify(p);
      let h = 0x811c9dc5;
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      return h.toString(16).padStart(8, '0');
    },

    applyParams(params, p) {
      if (!p) return params;
      if (p.profil) params.profil = p.profil;
      if (p.runde) params.runde = p.runde;
      if (p.nichtleser) params.nichtleser = true;
      if ('stufe' in p) params.stufe = p.stufe;
      if (p.stufeFest) params.stufeFest = true;
      if (p.modi && p.modi.length === 1) { params.modus = p.modi[0]; params.lock = true; }
      params.preset = true;
      return params;
    },

    applySettings(settings, p, m) {
      if (!p) return settings;
      if (p.modi) settings.modesOff = (m.modes || []).map(x => x.id).filter(id => !p.modi.includes(id));
      if (p.app_settings) settings.app = Object.assign(settings.app || {}, p.app_settings);
      if (p.runde) { settings.roundF = p.runde; settings.roundS = p.runde; settings.roundFuchs = p.runde; }
      return settings;
    },

    /** Für den Lehrkraftbereich: ist diese Einstellung von der Vorgabe festgelegt? */
    fixed(kind, key) {
      const p = preset.active;
      if (!p) return false;
      if (kind === 'app') return !!(p.app_settings && key in p.app_settings);
      if (kind === 'modes') return !!p.modi;
      if (kind === 'round') return !!p.runde;
      return false;
    }
  };
  LA.preset = preset;
})(typeof globalThis !== 'undefined' ? globalThis : this);
