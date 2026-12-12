/* profiles.js – Kinderprofile auf dem Gerät (Vorname/Spitzname + Tiersymbol + Lernprofil),
   Einstellungen der Lehrkraft und der Arbeitsstand je Kind. Datensparsam: keine Nachnamen, keine Geburtsdaten. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const ANIMALS = [
    { id: 'katze', name: 'Katze' }, { id: 'hund', name: 'Hund' }, { id: 'hase', name: 'Hase' }, { id: 'baer', name: 'Bär' },
    { id: 'maus', name: 'Maus' }, { id: 'frosch', name: 'Frosch' }, { id: 'pinguin', name: 'Pinguin' }, { id: 'loewe', name: 'Löwe' }
  ];
  const LP = { F: 'Kleine Schritte (lila Eule)', S: 'Standard (graue Eule)', Fuchs: 'Forscher (Fuchs)' };

  /* Schlichte Tiergesichter aus Grundformen (eigene Gestaltung). */
  function animalSvg(id) {
    const o = '#3b4043', eyes = (y, dx) => `<circle cx="${24 - (dx || 7)}" cy="${y}" r="2.4" fill="${o}"/><circle cx="${24 + (dx || 7)}" cy="${y}" r="2.4" fill="${o}"/>`;
    const face = (c, r) => `<circle cx="24" cy="27" r="${r || 16}" fill="${c}" stroke="${o}" stroke-width="1.6"/>`;
    const nose = (c, y) => `<path d="M21.500 ${y}h5l-2.500 3z" fill="${c || o}"/>`;
    const A = {
      katze: `<path d="M9 22 10 6l12 9zM39 22 38 6 26 15z" fill="#f2b25c" stroke="${o}" stroke-width="1.600" stroke-linejoin="round"/>${face('#f2b25c')}${eyes(25)}${nose('#d9617a', 30)}<path d="M5 29h9M5 33l9-2M43 29h-9M43 33l-9-2" stroke="${o}" stroke-width="1.200" stroke-linecap="round"/>`,
      hund: `${face('#c99b6d')}<ellipse cx="8.500" cy="24" rx="5" ry="10" fill="#7a5233" stroke="${o}" stroke-width="1.600"/><ellipse cx="39.500" cy="24" rx="5" ry="10" fill="#7a5233" stroke="${o}" stroke-width="1.600"/>${eyes(24)}<ellipse cx="24" cy="33" rx="7" ry="5.500" fill="#f4efe6"/><ellipse cx="24" cy="31" rx="2.800" ry="2" fill="${o}"/>`,
      hase: `<ellipse cx="17" cy="9" rx="4.500" ry="10" fill="#ece7df" stroke="${o}" stroke-width="1.600"/><ellipse cx="31" cy="9" rx="4.500" ry="10" fill="#ece7df" stroke="${o}" stroke-width="1.600"/><ellipse cx="17" cy="10" rx="1.800" ry="6" fill="#f0b6c2"/><ellipse cx="31" cy="10" rx="1.800" ry="6" fill="#f0b6c2"/>${face('#ece7df', 15)}${eyes(26)}${nose('#d9617a', 31)}`,
      baer: `<circle cx="10.500" cy="13.500" r="6" fill="#96623f" stroke="${o}" stroke-width="1.600"/><circle cx="37.500" cy="13.500" r="6" fill="#96623f" stroke="${o}" stroke-width="1.600"/>${face('#96623f')}${eyes(24)}<ellipse cx="24" cy="33" rx="7" ry="5.500" fill="#e8d3b8"/><ellipse cx="24" cy="31" rx="2.800" ry="2" fill="${o}"/>`,
      maus: `<circle cx="9.500" cy="14" r="8" fill="#b9bec4" stroke="${o}" stroke-width="1.600"/><circle cx="38.500" cy="14" r="8" fill="#b9bec4" stroke="${o}" stroke-width="1.600"/><circle cx="9.500" cy="14" r="4" fill="#f0b6c2"/><circle cx="38.500" cy="14" r="4" fill="#f0b6c2"/>${face('#b9bec4', 15)}${eyes(26)}<circle cx="24" cy="33" r="2.400" fill="#d9617a"/>`,
      frosch: `${face('#7fbf5a')}<circle cx="14" cy="13" r="6.500" fill="#7fbf5a" stroke="${o}" stroke-width="1.600"/><circle cx="34" cy="13" r="6.500" fill="#7fbf5a" stroke="${o}" stroke-width="1.600"/><circle cx="14" cy="13" r="2.600" fill="${o}"/><circle cx="34" cy="13" r="2.600" fill="${o}"/><path d="M14 31q10 8 20 0" fill="none" stroke="${o}" stroke-width="1.800" stroke-linecap="round"/>`,
      pinguin: `${face('#44536a')}<path d="M24 17c-9 0-13 6-13 12 0 7 6 13 13 13s13-6 13-13c0-6-4-12-13-12z" fill="#fff"/>${eyes(26)}<path d="M20 30h8l-4 5.500z" fill="#e39a2d" stroke="${o}" stroke-width="1"/>`,
      loewe: `<circle cx="24" cy="26" r="21" fill="#c9822b" stroke="${o}" stroke-width="1.600" stroke-dasharray="5 2.500"/>${face('#f0c453', 14)}${eyes(25, 6)}${nose(o, 30)}`,
      gast: `${face('#dfe3e6')}${eyes(25)}<path d="M17 32q7 6 14 0" fill="none" stroke="${o}" stroke-width="1.800" stroke-linecap="round"/>`
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true">${(A[id] || A.gast).replace(/(\.\d)00/g, '$1')}</svg>`;
  }

  const profiles = {
    ANIMALS, LP, animalSvg,
    root: null,

    defaults() {
      const m = LA.data.manifest || {};
      return {
        roundF: 5, roundS: 8, roundFuchs: 6,
        speech: true, autoSpeakF: true, sound: false, numpadSide: 'right',
        timedModes: true, fConfirmLevelUp: false, modesOff: [],
        noreadK1: true,          // Q2/X6: Profile der Klasse 1 automatisch im Nichtleser-Modus, bis die Lehrkraft es abschaltet
        recordings: false,       // Q8/X6: Sprachaufnahmen für Begründungen (aus)
        guestKlasse: null, guestNoread: null,
        app: Object.assign({}, m.settings || {})
      };
    },
    load() {
      const r = LA.storage.load('profiles') || {};
      const d = profiles.defaults();
      r.profiles = Array.isArray(r.profiles) ? r.profiles : [];
      r.settings = Object.assign(d, r.settings || {}, { app: Object.assign(d.app, (r.settings || {}).app || {}) });
      r.guestLp = r.guestLp || 'S';
      profiles.root = r;
      return r;
    },
    save() { return LA.storage.save('profiles', profiles.root); },
    get settings() { return profiles.root.settings; },
    list() { return profiles.root.profiles; },
    get(id) { return id === 'gast' ? profiles.guest() : profiles.root.profiles.find(p => p.id === id) || null; },
    guest() { const s = profiles.root.settings; return { id: 'gast', name: 'Gast', animal: 'gast', lp: profiles.root.guestLp, locked: [], guest: true, klasse: s.guestKlasse || null, noread: s.guestNoread }; },
    /** Q2: Nichtleser-Modus – ausdrücklich gesetzt (true/false) oder automatisch für Klasse 1 (Einstellung noreadK1). */
    noread(p) { if (!p) return false; if (p.noread === true || p.noread === false) return p.noread; return p.klasse === 1 && profiles.settings.noreadK1 !== false; },
    cleanKlasse: k => { k = parseInt(k, 10); return k >= 1 && k <= 4 ? k : null; },

    cleanName: s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 20),
    add({ name, animal, lp, id, klasse, noread }) {
      name = profiles.cleanName(name);
      if (!name) return null;
      const p = {
        id: id || 'p' + Date.now().toString(36) + Math.floor(LA.rng.fair.next() * 1296).toString(36),
        name, animal: ANIMALS.some(a => a.id === animal) ? animal : ANIMALS[profiles.root.profiles.length % ANIMALS.length].id,
        lp: LP[lp] ? lp : 'S', locked: []
      };
      const k = profiles.cleanKlasse(klasse);
      if (k) p.klasse = k;
      if (noread === true || noread === false) p.noread = noread;
      profiles.root.profiles.push(p);
      profiles.save();
      return p;
    },
    update(id, patch) {
      if (id === 'gast') {
        if (patch.lp) profiles.root.guestLp = patch.lp;
        if ('klasse' in patch) profiles.root.settings.guestKlasse = profiles.cleanKlasse(patch.klasse);
        if ('noread' in patch) profiles.root.settings.guestNoread = patch.noread === true || patch.noread === false ? patch.noread : null;
        profiles.save(); return profiles.guest();
      }
      const p = profiles.get(id);
      if (!p) return null;
      if (patch.name != null) { const n = profiles.cleanName(patch.name); if (n) p.name = n; }
      if (patch.animal) p.animal = patch.animal;
      if (patch.lp && LP[patch.lp]) p.lp = patch.lp;
      if (patch.locked) p.locked = patch.locked;
      if ('klasse' in patch) { const k = profiles.cleanKlasse(patch.klasse); if (k) p.klasse = k; else delete p.klasse; }
      if ('noread' in patch) { if (patch.noread === true || patch.noread === false) p.noread = patch.noread; else delete p.noread; }
      profiles.save();
      return p;
    },
    remove(id) {
      profiles.root.profiles = profiles.root.profiles.filter(p => p.id !== id);
      if (profiles.root.last === id) profiles.root.last = null;
      LA.storage.remove(id);
      profiles.save();
    },
    roundSize(lp) { const s = profiles.settings; return lp === 'F' ? s.roundF : lp === 'Fuchs' ? s.roundFuchs : s.roundS; },

    /* Arbeitsstand eines Kindes */
    freshData: () => ({ cur: {}, stars: 0, rounds: 0, log: [], agg: {}, upReady: {}, app: {} }),      // app: Projektspeicher (K1, core/store.js)
    loadData(pid) { return Object.assign(profiles.freshData(), LA.storage.load(pid) || {}); },
    saveData(pid, data) { return LA.storage.save(pid, data); },
    resetData(pid) { LA.storage.remove(pid); },

    /* Export / Import (JSON-Datei). mode 'profiles': nur Klassenliste übernehmen, 'all': mit Arbeitsständen. */
    exportAll(withData) {
      const out = { type: 'ggs-coding-export', v: LA.FORMAT_VERSION, app: LA.storage.appId, date: new Date().toISOString().slice(0, 10),
        profiles: profiles.root.profiles, settings: profiles.root.settings };
      if (withData) {
        out.data = {};
        for (const p of profiles.root.profiles.concat([profiles.guest()])) {
          const d = LA.storage.load(p.id);
          if (d) out.data[p.id] = d;
        }
      }
      return out;
    },
    importAll(obj) {
      if (!obj || obj.type !== 'ggs-coding-export' || !Array.isArray(obj.profiles)) return { ok: false, added: 0, data: 0 };
      const sameApp = obj.app === LA.storage.appId;
      let added = 0, data = 0;
      for (const p of obj.profiles) {
        const name = profiles.cleanName(p.name);
        if (!name) continue;
        let mine = profiles.root.profiles.find(q => q.id === p.id) || profiles.root.profiles.find(q => q.name === name);
        const extra = {};
        if (p.klasse != null) extra.klasse = p.klasse;
        if (p.noread === true || p.noread === false) extra.noread = p.noread;
        if (!mine) { mine = profiles.add(Object.assign({ name, animal: p.animal, lp: p.lp, id: /^p[a-z0-9]+$/.test(p.id || '') ? p.id : null }, extra)); added++; }
        else profiles.update(mine.id, Object.assign({ animal: p.animal, lp: p.lp }, extra));
        if (sameApp && obj.data && obj.data[p.id] && mine) { LA.storage.save(mine.id, LA.storage.migrate(obj.data[p.id])); data++; }
      }
      if (sameApp && obj.settings) {
        const d = profiles.defaults();
        profiles.root.settings = Object.assign(d, obj.settings, { app: Object.assign(d.app, obj.settings.app || {}) });
      }
      profiles.save();
      return { ok: true, added, data, sameApp };
    }
  };
  LA.profiles = profiles;
})(typeof globalThis !== 'undefined' ? globalThis : this);
