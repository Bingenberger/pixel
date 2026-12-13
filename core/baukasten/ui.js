/* ui.js – Bedienung des Kursbaukastens. Daten: BK_DATA = { apps:[…], web }; Logik: BK (lib.js). */
(function () {
  'use strict';
  const D = BK_DATA, $ = id => document.getElementById(id);
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null) el.append(c);
    return el;
  };
  const LPNAME = { F: 'Kleine Schritte (F)', S: 'Standard', Fuchs: 'Forscher (Fuchs)' };
  const offline = location.protocol === 'file:';
  const cache = {};
  let app = null, titleTouched = false;

  /* ---------- 1. App wählen ---------- */
  const norm = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
  function listApps() {
    const q = norm($('q').value), ul = $('apps');
    const hits = D.apps.filter(a => !q || norm([a.code, a.title, a.subtitle, (a.hefte || []).join(' '), a.modes.map(m => m.title).join(' ')].join(' ')).includes(q));
    ul.replaceChildren(...hits.map(a => h('li', {}, h('button', { type: 'button', 'data-app': a.id, onclick: () => pick(a) },
      h('b', { text: a.code + ' ' + a.title }), h('small', { text: 'Klasse ' + a.klassen.join(', ') + ' · ' + a.modes.length + ' Übungen' })))));
    if (!hits.length) ul.append(h('li', { class: 'none', text: 'Keine App gefunden.' }));
  }

  function pick(a) {
    app = a; titleTouched = false;
    $('app-title').textContent = a.code + ' ' + a.title;
    $('modes').replaceChildren(...a.modes.map(m => h('label', { class: 'chk' }, h('input', { type: 'checkbox', name: 'modus', value: m.id, onchange: update }),
      ' ' + m.title, m.profiles.length === 1 && m.profiles[0] === 'Fuchs' ? h('small', { text: ' (Forscher)' }) : null)));
    const box = $('appset'), info = a.settingsInfo || {};
    const keys = Object.keys(a.settings || {}).filter(k => info[k]);
    box.replaceChildren(...keys.map(k => {
      const i = info[k], def = a.settings[k], need = (a.requiredSettings || []).includes(k);
      if (i.options) {
        const sel = h('select', { 'data-set': k, 'aria-label': i.label, onchange: update },
          (need || def === '') ? h('option', { value: '', text: '– bitte wählen –' }) : null,
          i.options.map(o => h('option', { value: String(o[0]), text: o[1] })));
        sel.value = String(def);
        return h('label', { class: 'set-row' + (need ? ' need' : '') }, h('span', { text: i.label }), sel);
      }
      if (typeof def === 'boolean') { const cb = h('input', { type: 'checkbox', 'data-set': k, onchange: update }); cb.checked = def; return h('label', { class: 'chk' }, cb, ' ' + i.label); }
      if (typeof def === 'number') return h('label', { class: 'num' }, i.label + ' ', h('input', { type: 'number', 'data-set': k, min: i.min, max: i.max, value: def, oninput: update }));
      if (i.text) return h('label', { class: 'set-row' }, h('span', { text: i.label }), h('input', { type: 'text', 'data-set': k, maxlength: i.max || 200, oninput: update }));
      if (i.datei) return dateiSetting(k, i);
      return null;
    }).filter(Boolean));
    $('grp-app').hidden = !box.childNodes.length;
    $('runde').value = ''; $('nichtleser').checked = false; $('abschluss').value = 1; $('stufeFest').checked = false;
    $('stufe').replaceChildren(); $('profil').replaceChildren();
    $('linkout').hidden = true; say('');
    $('form').hidden = false;
    $('apps').closest('.step').hidden = true;
    update();
    $('form').scrollIntoView({ block: 'start' });
  }

  /** Datei als Einstellung (z. B. eigenes Startprojekt): Inhalt muss JSON sein, höchstens i.max Zeichen; Wert im versteckten Feld. */
  function dateiSetting(k, i) {
    const max = i.max || 200, wert = h('input', { type: 'hidden', 'data-set': k });
    const info = h('span', { class: 'datei-info', role: 'status', text: 'Keine Datei gesetzt.' });
    const weg = h('button', { type: 'button', class: 'datei-weg', text: 'Entfernen', hidden: true, onclick: () => setze('', 'Keine Datei gesetzt.') });
    const setze = (v, msg) => { wert.value = v; info.textContent = msg; weg.hidden = !v; update(); };
    const file = h('input', { type: 'file', accept: i.datei + ',.json,application/json', 'aria-label': i.label, onchange: () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        let o = null;
        try { o = JSON.parse(String(rd.result || '')); } catch (e) { o = null; }
        const s = o ? JSON.stringify(o) : '';
        if (!o) return setze('', 'Die Datei konnte nicht gelesen werden.');
        if (s.length > max) return setze('', 'Die Datei ist zu groß (höchstens ' + max + ' Zeichen).');
        setze(s, 'Gesetzt' + (typeof o.titel === 'string' ? ': „' + o.titel + '“' : '') + ' (' + s.length + ' Zeichen).');
      };
      rd.readAsText(f);
    } });
    return h('div', { class: 'set-row set-datei' }, h('span', { text: i.label }), file, weg, info, wert);
  }

  /* ---------- 2. Vorgabe aus dem Formular ---------- */
  function appSettings() {
    const out = {};
    for (const el of $('appset').querySelectorAll('[data-set]')) {
      const k = el.dataset.set, def = app.settings[k];
      let v;
      if (el.type === 'checkbox') v = el.checked;
      else if (el.type === 'number') { if (el.value === '') continue; v = Number(el.value); }
      else { const o = (app.settingsInfo[k].options || []).find(x => String(x[0]) === el.value); v = o ? o[0] : el.value; }
      if (v !== def || (app.requiredSettings || []).includes(k)) out[k] = v;
    }
    return out;
  }
  function fill(sel, items, keep) {
    const old = keep ? sel.value : '';
    sel.replaceChildren(...items.map(([v, t]) => h('option', { value: v, text: t })));
    if (items.some(([v]) => v === old)) sel.value = old;
  }
  function preset() {
    const modi = [...$('modes').querySelectorAll('input:checked')].map(x => x.value);
    const p = { v: 1, app: app.id };
    if (modi.length) p.modi = modi;
    const as = appSettings();
    if (Object.keys(as).length) p.app_settings = as;
    if ($('stufe').value !== '') { p.stufe = Number($('stufe').value); if ($('stufeFest').checked) p.stufeFest = true; }
    if ($('profil').value) p.profil = $('profil').value;
    const r = parseInt($('runde').value, 10); if (r >= 3 && r <= 30) p.runde = r;
    if ($('nichtleser').checked) p.nichtleser = true;
    const ab = parseInt($('abschluss').value, 10); if (ab > 1 && ab <= 50) p.abschluss = ab;
    p.titel = $('titel').value.trim() || BK.title(app, p);
    return p;
  }

  function update() {
    if (!app) return;
    const modi = [...$('modes').querySelectorAll('input:checked')].map(x => x.value);
    fill($('stufe'), [['', modi.length ? 'frei (wie das Kind steht)' : '– erst Übung wählen –']].concat(BK.commonLevels(app, modi).map(l => [String(l.id), 'Stufe ' + l.id + ': ' + l.title])), true);
    $('stufeFest').disabled = $('stufe').value === '';
    if ($('stufeFest').disabled) $('stufeFest').checked = false;
    const lps = BK.commonProfiles(app, modi, appSettings());
    const frei = !modi.length || lps.length === 3;    // sonst sähe ein Kind mit anderem Lernweg keine Übung
    fill($('profil'), (frei ? [['', 'Kind wählt / wie im Profil']] : []).concat(lps.map(p => [p, LPNAME[p]])), true);
    const p = preset();
    if (!titleTouched) { const t = BK.title(app, p); $('titel').value = t; p.titel = t; }
    const probs = BK.problems(app, p);
    if (offline) probs.unshift('Der Kursbaukasten funktioniert nur über die Internet-Adresse.');
    $('problems').replaceChildren(...probs.map(s => h('li', { text: s })));
    for (const id of ['b-scorm', 'b-html', 'b-link', 'b-try']) $(id).disabled = probs.length > 0;
    $('linkout').hidden = true;
  }

  /* ---------- 3. Ausgabe ---------- */
  function say(text, err) { const m = $('msg'); m.textContent = text; m.classList.toggle('is-err', !!err); }
  async function appHtml() {
    if (!cache[app.file]) {
      const r = await fetch(app.file, { cache: 'no-cache' });
      if (!r.ok) throw new Error('Datei ' + app.file + ' nicht gefunden (' + r.status + ')');
      cache[app.file] = await r.text();
    }
    return cache[app.file];
  }
  function save(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function keyOf(p) { let x = 0x811c9dc5; const s = JSON.stringify(p); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16).padStart(8, '0'); }
  async function out(kind) {
    const p = preset(), stem = BK.fileStem(app, p);
    try {
      say('Wird erstellt …');
      const html = await appHtml();
      if (kind === 'html') { save(stem + '.html', BK.inject(html, p, false), 'text/html'); say('HTML-Datei „' + stem + '.html“ erstellt.'); }
      else { save(stem + '_scorm.zip', BK.scormZip(html, app, p, keyOf(p)), 'application/zip'); say('Moodle-Lernpaket „' + stem + '_scorm.zip“ erstellt. In Moodle als Aktivität „Lernpaket“ hochladen.'); }
    } catch (e) { say('Das hat nicht geklappt: ' + e.message, true); }
  }
  const base = () => new URL('.', location.href).href;
  async function copyLink() {
    const l = BK.link(base(), app, preset());
    $('link').value = l; $('linkout').hidden = false;
    const lang = l.length > 8000 ? ' Achtung: Der Link ist sehr lang (' + l.length + ' Zeichen, z. B. wegen eines Startprojekts). Manche Programme kürzen so lange Links; sicherer sind HTML-Datei oder Lernpaket.' : '';
    try { await navigator.clipboard.writeText(l); say('Link kopiert.' + lang); } catch (e) { $('link').select(); say('Link unten markiert – bitte kopieren.' + lang); }
  }

  /* ---------- Start ---------- */
  $('q').addEventListener('input', listApps);
  $('change').addEventListener('click', () => { $('form').hidden = true; $('apps').closest('.step').hidden = false; $('q').focus(); });
  $('titel').addEventListener('input', () => { titleTouched = $('titel').value.trim() !== ''; });
  for (const id of ['stufe', 'stufeFest', 'profil', 'runde', 'nichtleser', 'abschluss']) $(id).addEventListener('change', update);
  $('b-scorm').addEventListener('click', () => out('scorm'));
  $('b-html').addEventListener('click', () => out('html'));
  $('b-link').addEventListener('click', copyLink);
  $('b-try').addEventListener('click', () => window.open(BK.link(base(), app, preset()), '_blank', 'noopener'));
  if (offline) { const o = $('offline'); o.hidden = false; o.append('Diese Seite ist lokal geöffnet. Den Kursbaukasten bitte über die Internet-Adresse benutzen: ', h('a', { href: D.web + 'baukasten.html', text: D.web + 'baukasten.html' })); }
  listApps();
  const want = new URLSearchParams(location.search).get('app');
  const a0 = want && D.apps.find(a => a.id === want || a.code.toLowerCase() === want.toLowerCase());
  if (a0) pick(a0);
  window.BK_UI = { pick: id => pick(D.apps.find(a => a.id === id)), preset: () => preset() };
})();
