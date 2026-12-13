/* link.js – Direktlink und QR-Code zu einer Übungsform (Knopf in der Kopfzeile).
   Der Link führt zur Online-Fassung: läuft die App selbst im Netz, auf deren Adresse; sonst (Datei, SCORM) auf LA.data.build.web.
   Parameter wie in embed.js: modus, stufe, profil, lock. Einstellungen der App, die von der Voreinstellung abweichen,
   gehen als Vorgabe mit (?vorgabe=, Format von core/preset.js, wie beim Kursbaukasten). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const h = (...a) => LA.h(...a);
  const LP = [['F', 'Kleine Schritte (lila Eule)'], ['S', 'Standard (graue Eule)'], ['Fuchs', 'Forscher (Fuchs)']];
  const LP_SHORT = { F: 'Kleine Schritte', S: 'Standard', Fuchs: 'Forscher' };

  const link = {
    base() {
      const loc = g.location;
      if (!LA.data.build.scorm && loc && /^https?:$/.test(loc.protocol)) return loc.origin + loc.pathname;
      return (LA.data.build.web || '') + LA.data.manifest.file;
    },
    online() { return /^https?:\/\//.test(link.base()); },
    address(o) {
      const q = new URLSearchParams();
      if (o.modeId) q.set('modus', o.modeId);
      if (o.level != null) q.set('stufe', String(o.level));
      if (o.lp) q.set('profil', o.lp);
      if (o.lock) q.set('lock', '1');
      if (o.settings && Object.keys(o.settings).length) q.set('vorgabe', LA.preset.encode({ v: 1, app: LA.data.manifest.id, app_settings: o.settings }));
      return link.base() + '?' + q.toString();
    },
    /** Lesbare Beschreibung, z. B. für die Beschriftung unter dem QR-Code */
    caption(o) {
      const m = LA.data.manifest, mode = m.modes.find(x => x.id === o.modeId) || {};
      const lv = LA.engine.levels(m, o.modeId).find(l => l.id === o.level);
      return [m.title, mode.title, lv ? 'Stufe „' + lv.title + '“' : null, o.lp ? LP_SHORT[o.lp] : 'Lernweg frei wählbar', o.settings && Object.keys(o.settings).length ? 'mit eigenen Einstellungen' : null].filter(Boolean);
    },
    /** Einstellungen, die der Link mitnimmt: alles, was von der Voreinstellung abweicht, und Pflicht-Einstellungen */
    changed(vals) {
      const m = LA.data.manifest, def = m.settings || {}, need = m.requiredSettings || [], out = {};
      for (const k of Object.keys(vals)) if (vals[k] !== def[k] || (need.includes(k) && vals[k] !== '' && vals[k] != null)) out[k] = vals[k];
      return out;
    },
    /** Bedienelemente für die Einstellungen der App (gleiche Arten wie im Lehrkraftbereich und im Kursbaukasten) */
    settingsForm(vals, onchange) {
      const m = LA.data.manifest, info = m.settingsInfo || {}, def = m.settings || {}, need = m.requiredSettings || [];
      return Object.keys(def).filter(k => info[k]).map(k => {
        const i = info[k], d = def[k];
        if (i.options) {
          const s = h('select', { 'data-set': k, 'aria-label': i.label }, (need.includes(k) || d === '') ? h('option', { value: '', text: '– bitte wählen –' }) : null,
            i.options.map(o => h('option', { value: String(o[0]), text: o[1] })));
          s.value = String(vals[k]);
          s.addEventListener('change', () => { const o = i.options.find(x => String(x[0]) === s.value); vals[k] = o ? o[0] : s.value; onchange(); });
          return h('label', { class: 'link-row link-set' }, h('span', { text: i.label }), s);
        }
        if (typeof d === 'boolean') {
          const cb = h('input', { type: 'checkbox', 'data-set': k }); cb.checked = vals[k] === true;
          cb.addEventListener('change', () => { vals[k] = cb.checked; onchange(); });
          return h('label', { class: 'link-scheck' }, cb, ' ' + i.label);
        }
        if (typeof d === 'number') {
          const n = h('input', { type: 'number', 'data-set': k, min: i.min, max: i.max, value: vals[k], 'aria-label': i.label });
          n.addEventListener('input', () => { const v = Number(n.value); vals[k] = n.value !== '' && Number.isFinite(v) ? Math.max(i.min != null ? i.min : v, Math.min(i.max != null ? i.max : v, v)) : d; onchange(); });
          return h('label', { class: 'link-row link-set' }, h('span', { text: i.label }), n);
        }
        if (i.text) {                                           // Text (z. B. Auftrag); Dateien (Startprojekt) passen nicht in Link und QR-Code
          const x = h('input', { type: 'text', 'data-set': k, maxlength: i.max || 200, value: vals[k] || '', 'aria-label': i.label });
          x.addEventListener('input', () => { vals[k] = x.value.trim(); onchange(); });
          return h('label', { class: 'link-row link-set' }, h('span', { text: i.label }), x);
        }
        return null;
      }).filter(Boolean);
    },

    open() {
      const m = LA.data.manifest, shell = LA.shell;
      const pre = shell.linkSel || {};
      const st = { modeId: (m.modes.find(x => x.id === pre.modeId) || m.modes[0]).id, level: pre.level, lp: shell.session ? shell.lp : 'S', lock: false };

      const sel = (label, cls) => { const s = h('select', { 'aria-label': label, class: cls }); return s; };
      const modeSel = sel('Übung'), levelSel = sel('Stufe'), lpSel = sel('Lernweg');
      modeSel.append(...m.modes.map(x => h('option', { value: x.id, text: x.title })));
      const lock = h('input', { type: 'checkbox' });
      const qrBox = h('div', { class: 'link-qr' }), cap = h('p', { class: 'link-cap' });
      const urlIn = h('input', { type: 'text', readonly: true, class: 'link-url', 'aria-label': 'Link' });
      urlIn.addEventListener('focus', () => urlIn.select());
      const levelRow = h('label', { class: 'link-row' }, h('span', { text: 'Stufe' }), levelSel);
      const warn = h('p', { class: 'link-note', hidden: link.online(), text: 'Ohne Webadresse funktioniert der Link nur auf diesem Gerät.' });
      // Einstellungen der App: Start mit den Einstellungen dieses Geräts
      const cur = (LA.profiles && LA.profiles.settings && LA.profiles.settings.app) || {}, vals = {};
      for (const k of Object.keys(m.settings || {})) if (!((m.settingsInfo || {})[k] || {}).datei) vals[k] = k in cur ? cur[k] : m.settings[k];   // Dateien nicht in Link und QR-Code
      const setRows = link.settingsForm(vals, () => draw());
      const setBox = setRows.length ? h('fieldset', { class: 'link-sets' }, h('legend', { text: 'Einstellungen der App' }), ...setRows,
        h('p', { class: 'link-hint', text: 'Abweichungen von der Voreinstellung nimmt der Link mit. Der Lernstand wird dann getrennt von der normalen App gespeichert.' })) : null;

      function fill() {
        const mode = m.modes.find(x => x.id === st.modeId);
        const ls = LA.engine.levels(m, st.modeId);
        levelSel.replaceChildren(...ls.map(l => h('option', { value: String(l.id), text: l.title })));
        if (!ls.some(l => l.id === st.level)) st.level = ls.length ? ls[0].id : null;
        if (st.level != null) levelSel.value = String(st.level);
        levelRow.hidden = ls.length < 2;
        const prof = mode.profiles || ['F', 'S', 'Fuchs'];
        const opts = LP.filter(([id]) => prof.includes(id));
        if (prof.length === 3) opts.push(['', 'Nicht festlegen (Kind oder Gast wählt)']);
        lpSel.replaceChildren(...opts.map(([id, t]) => h('option', { value: id, text: t })));
        if (!opts.some(([id]) => id === st.lp)) st.lp = opts[0][0];
        lpSel.value = st.lp;
        modeSel.value = st.modeId;
        draw();
      }
      function draw() {
        const o = { modeId: st.modeId, level: levelRow.hidden ? null : st.level, lp: st.lp, lock: st.lock, settings: link.changed(vals) };
        const url = link.address(o);
        urlIn.value = url;
        qrBox.innerHTML = LA.qr.svg(url, { label: 'QR-Code: ' + link.caption(o).join(', ') });
        cap.textContent = link.caption(o).join(' · ');
        link.current = { url, o };
      }
      modeSel.addEventListener('change', () => { st.modeId = modeSel.value; st.level = null; fill(); });
      levelSel.addEventListener('change', () => { st.level = +levelSel.value; draw(); });
      lpSel.addEventListener('change', () => { st.lp = lpSel.value; draw(); });
      lock.addEventListener('change', () => { st.lock = lock.checked; draw(); });

      const body = h('div', { class: 'link-box' },
        h('div', { class: 'link-form' },
          h('label', { class: 'link-row' }, h('span', { text: 'Übung' }), modeSel),
          levelRow,
          h('label', { class: 'link-row' }, h('span', { text: 'Lernweg' }), lpSel),
          h('label', { class: 'link-check' }, lock, ' Nur diese Übung anbieten (kein Wechsel zu anderen Übungen)'),
          setBox, urlIn, warn),
        h('figure', { class: 'link-fig' }, qrBox, cap));
      fill();
      shell.dialog({ title: 'Link und QR-Code zu einer Übung', text: 'Wer den Link öffnet oder den Code scannt, startet direkt diese Übung.', body, cls: 'adult link-dlg',
        actions: [
          { label: 'Link kopieren', onclick: () => { link.copy(); return false; } },
          { label: 'QR-Code speichern', onclick: () => { link.savePng(); return false; } },
          { label: 'Schließen', primary: true, esc: true }] });
    },

    copy() {
      const url = link.current.url, done = () => LA.shell.toast('Link kopiert.');
      const fallback = () => {
        const i = document.querySelector('.link-url');
        if (i) { i.focus(); i.select(); try { document.execCommand('copy'); done(); } catch (e) { LA.shell.toast('Bitte den Link markieren und kopieren.'); } }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    },

    /** PNG mit QR-Code und Beschriftung, zum Ausdrucken oder Einfügen in Arbeitsblätter */
    savePng() {
      const { url, o } = link.current;
      const q = LA.qr.encode(url, 'M'), cell = 10, z = 4, w = Math.max((q.size + 2 * z) * cell, 560);
      const lines = link.caption(o);
      const c = document.createElement('canvas'), x0 = Math.round((w - (q.size + 2 * z) * cell) / 2);
      c.width = w; c.height = (q.size + 2 * z) * cell + 34 * lines.length + 24;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#000';
      for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) ctx.fillRect(x0 + (x + z) * cell, (y + z) * cell, cell, cell);
      ctx.textAlign = 'center'; ctx.fillStyle = '#2a3033';
      lines.forEach((t, i) => { ctx.font = (i === 0 ? '700 ' : '') + '24px "Lernapps Schrift", sans-serif'; ctx.fillText(t, w / 2, (q.size + 2 * z) * cell + 30 + 34 * i, w - 20); });
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = ['qr', LA.data.manifest.id, o.modeId, o.level != null ? 'stufe' + o.level : null, o.lp || null, o.settings && Object.keys(o.settings).length ? 'einstellungen' : null].filter(Boolean).join('_') + '.png';
      document.body.append(a); a.click(); a.remove();
    }
  };
  LA.link = link;
})(typeof globalThis !== 'undefined' ? globalThis : this);
