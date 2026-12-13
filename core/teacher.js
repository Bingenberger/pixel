/* teacher.js – Lehrkraftbereich (T10).
   Zugang: Zahnrad 3 Sekunden gedrückt halten → kleine Rechenaufgabe (Kindersicherung, kein Passwortschutz).
   Reiter: Kinder · Auswertung · Klasse · Einstellungen · Daten */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const h = (...a) => LA.h(...a), t = (...a) => LA.t(...a);
  const HOLD_MS = 3000;

  const teacher = {
    tab: 'kinder',
    child: null,

    /** Zahnrad: 3 s halten (Finger, Maus oder Enter/Leertaste). Kurzes Tippen zeigt nur einen Hinweis. */
    attach(btn) {
      let timer = null;
      const start = () => {
        if (timer) return;
        btn.classList.add('holding');
        timer = setTimeout(() => { timer = null; btn.classList.remove('holding'); teacher.gate(); }, HOLD_MS);
      };
      const cancel = () => {
        if (!timer) return;
        clearTimeout(timer); timer = null;
        btn.classList.remove('holding');
        LA.shell.toast(LA.t('top.gear.tip'));
      };
      btn.addEventListener('pointerdown', e => { if (e.button === 0 || e.pointerType !== 'mouse') start(); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, cancel);
      btn.addEventListener('contextmenu', e => e.preventDefault());
      btn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(); if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); });
      btn.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') cancel(); });
    },

    gate() {
      const a = LA.rng.fair.int(6, 9), b = LA.rng.fair.int(6, 9);
      const input = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', class: 'gate-input', 'aria-label': 'Ergebnis' });
      const body = h('div', { class: 'gate' }, h('span', { class: 'gate-q', text: a + ' · ' + b + ' =' }), input);
      const check = () => {
        if (parseInt(input.value, 10) === a * b) { setTimeout(teacher.open, 0); return true; }
        return true;      // falsch: Dialog schließt kommentarlos
      };
      const dlg = LA.shell.dialog({ title: 'Bereich für Lehrkräfte', text: 'Bitte die Aufgabe lösen:', body, cls: 'adult',
        actions: [{ label: 'Abbrechen', esc: true }, { label: 'Öffnen', primary: true, onclick: check }] });
      teacher.gateAnswer = a * b;      // für automatische Tests
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { check(); dlg.close(); } });
      input.focus();
    },

    open() {
      LA.speech.stop();
      if (teacher.el) teacher.el.remove();
      const tabs = [['kinder', 'Kinder'], ['auswertung', 'Auswertung'], ['klasse', 'Klasse'], ['einstellungen', 'Einstellungen'], ['daten', 'Daten']];
      teacher.body = h('div', { class: 't-body' });
      teacher.nav = h('nav', { class: 't-tabs', role: 'tablist' }, tabs.map(([id, label]) =>
        h('button', { type: 'button', role: 'tab', class: 't-tab', 'data-tab': id, text: label, onclick: () => teacher.show(id) })));
      teacher.el = h('div', { class: 'overlay teacher adult' },
        h('div', { class: 't-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Bereich für Lehrkräfte' },
          h('div', { class: 't-head' }, h('h2', { text: LA.data.manifest.title + ' – Bereich für Lehrkräfte' }),
            h('button', { type: 'button', class: 'btn btn-primary', text: 'Schließen', 'data-esc': '', onclick: teacher.close })),
          teacher.nav, teacher.body));
      document.body.append(teacher.el);
      teacher.show(teacher.tab);
    },
    close() {
      if (teacher.el) { teacher.el.remove(); teacher.el = null; }
      LA.shell.refresh();
    },
    show(tab) {
      teacher.tab = tab;
      for (const b of teacher.nav.children) { const on = b.dataset.tab === tab; b.classList.toggle('is-sel', on); b.setAttribute('aria-selected', String(on)); }
      const box = teacher.body;
      box.replaceChildren();
      if (!LA.storage.persistent) box.append(h('p', { class: 't-warn', role: 'alert',
        text: 'Hinweis: Dieser Browser kann hier nichts dauerhaft speichern (z. B. privater Modus oder Start per Doppelklick in Safari). Die App läuft weiter, aber Profile und Ergebnisse gehen beim Schließen verloren. Bitte unter „Daten“ exportieren.' }));
      teacher['tab_' + tab](box);
    },
    children() { return LA.profiles.list().concat([LA.profiles.guest()]); },
    select(options, value, onchange, label) {
      const s = h('select', { 'aria-label': label, onchange: e => onchange(e.target.value) }, options.map(([v, text]) => h('option', { value: v, text })));
      s.value = value;
      return s;
    },
    /** Text- und Datei-Einstellungen einer App (settingsInfo mit text: true oder datei: '.endung', max = Zeichen), für Lehrkraftbereich
        und LearningView. Den Wert trägt ein Eingabefeld mit data-set (Datei: verstecktes Feld); onval(wert) bei jeder Änderung.
        Datei: Inhalt muss JSON sein und höchstens max Zeichen haben; ihre Prüfung im Einzelnen macht die App. */
    textSetting(k, i, val, onval) {
      const max = i.max || 200;
      if (!i.datei) {
        const inp = h('input', { type: 'text', 'data-set': k, maxlength: max, 'aria-label': i.label, class: 't-text', onchange: e => onval(e.target.value.trim()) });
        inp.value = val || '';
        return h('label', { class: 't-num t-textset' }, i.label + ' ', inp);
      }
      const wert = h('input', { type: 'hidden', 'data-set': k });
      const info = h('span', { class: 't-mute t-datei-info', role: 'status' });
      const weg = h('button', { type: 'button', class: 'btn btn-small t-datei-weg', text: 'Entfernen', onclick: () => setze('') });
      const zeige = msg => {
        let titel = '';
        try { const o = JSON.parse(wert.value); titel = o && typeof o.titel === 'string' ? ' „' + o.titel + '“' : ''; } catch (e) { /* leer */ }
        info.textContent = msg || (wert.value ? 'Gesetzt:' + titel + ' (' + wert.value.length + ' Zeichen).' : 'Keine Datei gesetzt.');
        weg.hidden = !wert.value;
      };
      const setze = v => { wert.value = v; zeige(); onval(v); };
      const file = h('input', { type: 'file', accept: i.datei + ',.json,application/json', 'aria-label': i.label, class: 't-datei', onchange: () => {
        const f = file.files && file.files[0];
        file.value = '';
        if (!f) return;
        if (f.size > max * 4) return zeige('Die Datei ist zu groß (höchstens ' + max + ' Zeichen).');
        const rd = new FileReader();
        rd.onload = () => {
          const s = String(rd.result || '');
          let ok = s.length <= max;
          try { JSON.parse(s); } catch (e) { ok = false; }
          if (!ok) return zeige(s.length > max ? 'Die Datei ist zu groß (höchstens ' + max + ' Zeichen).' : 'Die Datei konnte nicht gelesen werden.');
          setze(JSON.stringify(JSON.parse(s)));              // ohne Einrückung: spart Platz in Vorgabe und Link
        };
        rd.readAsText(f);
      } });
      wert.value = val || '';
      zeige();
      return h('div', { class: 't-row t-dateiset' }, h('span', { text: i.label + ':' }), file, weg, info, wert);
    },
    /** Q2: deutlicher Hinweis, wenn keine deutsche Vorlesestimme da ist (wichtig für Kinder, die noch nicht lesen). */
    voiceWarning(box, important) {
      if (LA.speech.available || !important) return;
      box.append(h('div', { class: 't-warn t-voice', role: 'alert' },
        h('strong', { text: 'Auf diesem Gerät ist keine deutsche Vorlesestimme installiert.' }),
        h('p', { text: 'Kinder, die noch nicht lesen, brauchen die Vorlesestimme. So wird sie installiert:' }),
        h('ul', {},
          h('li', { text: 'iPad: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch, eine Stimme laden.' }),
          h('li', { text: 'Android: Einstellungen → System → Sprache → Sprachausgabe → bevorzugte Engine → Sprachdaten installieren → Deutsch.' }),
          h('li', { text: 'Windows: Einstellungen → Zeit und Sprache → Sprache → Deutsch → Optionen → Sprachausgabe hinzufügen.' })),
        h('p', { class: 't-mute', text: 'Danach den Browser neu starten. Chrome und Edge bringen unter Windows meist schon eine Stimme mit.' })));
    },
    confirm(title, text, yes, fn) {
      LA.shell.dialog({ title, text, cls: 'adult', actions: [{ label: 'Abbrechen', esc: true }, { label: yes, primary: true, onclick: fn }] });
    },

    /* ---------- Kinder ---------- */
    tab_kinder(box) {
      const P = LA.profiles, m = LA.data.manifest, levels = m.levels || [];
      const lpOpts = Object.entries(P.LP);
      box.append(h('p', { class: 't-note', text: 'Nur Vorname oder Spitzname eintragen – keine Nachnamen. Das Lernprofil bestimmt, welche Inhalte ein Kind sieht.' }));
      teacher.voiceWarning(box, P.list().concat([P.guest()]).some(p => P.noread(p)));
      const kOpts = [['', '–'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']];
      const klasseSel = (p, label) => teacher.select(kOpts, String(p.klasse || ''), v => { P.update(p.id, { klasse: v }); teacher.show('kinder'); }, label);
      const noreadBox = (p, label) => {
        const cb = h('input', { type: 'checkbox', 'aria-label': label, onchange: e => { P.update(p.id, { noread: e.target.checked }); } });
        cb.checked = P.noread(p);
        return h('label', { class: 't-check t-noread', title: 'Alles wird vorgelesen, Knöpfe zeigen Symbole.' }, cb, ' liest noch nicht');
      };
      const table = h('table', { class: 't-table' }, h('thead', {}, h('tr', {}, ['Symbol', 'Name', 'Lernprofil', 'Klasse', 'Freigegebene Stufen', ''].map(x => h('th', { text: x })))));
      const tb = h('tbody');
      for (const p of P.list()) {
        const pd = P.loadData(p.id);
        const animal = h('span', { class: 't-animal', html: P.animalSvg(p.animal) });
        const lv = h('div', { class: 't-levels' }, levels.map((l, i) => {
          const cb = h('input', { type: 'checkbox', onchange: e => {
            const locked = new Set(p.locked || []);
            if (e.target.checked) locked.delete(l.id); else locked.add(l.id);
            P.update(p.id, { locked: [...locked] });
          } });
          cb.checked = !(p.locked || []).includes(l.id);
          return h('label', { title: l.title }, cb, ' ' + (i + 1));
        }));
        const ready = Object.keys(pd.upReady || {}).length ? h('div', { class: 't-ready', text: 'Bereit für die nächste Stufe – bitte freigeben.' }) : null;
        tb.append(h('tr', {},
          h('td', {}, animal, teacher.select(P.ANIMALS.map(a => [a.id, a.name]), p.animal, v => { P.update(p.id, { animal: v }); animal.innerHTML = P.animalSvg(v); }, 'Tiersymbol')),
          h('td', {}, h('input', { type: 'text', value: p.name, maxlength: 20, 'aria-label': 'Name', onchange: e => { P.update(p.id, { name: e.target.value }); e.target.value = p.name; } })),
          h('td', {}, teacher.select(lpOpts, p.lp, v => P.update(p.id, { lp: v }), 'Lernprofil')),
          h('td', {}, klasseSel(p, 'Klasse'), noreadBox(p, 'Liest noch nicht')),
          h('td', {}, lv, ready),
          h('td', {}, h('button', { type: 'button', class: 'btn btn-small', text: 'Löschen', onclick: () =>
            teacher.confirm('Kind löschen?', '„' + p.name + '“ und alle Ergebnisse dieses Kindes werden auf diesem Gerät gelöscht.', 'Löschen', () => { P.remove(p.id); if (LA.recorder.supported) LA.recorder.removeAll(m.id, p.id).catch(() => {}); teacher.show('kinder'); }) }))));
      }
      tb.append(h('tr', { class: 't-guest' }, h('td', { html: P.animalSvg('gast'), class: 't-animal' }), h('td', { text: 'Gast (ohne Namen)' }),
        h('td', {}, teacher.select(lpOpts, P.root.guestLp, v => P.update('gast', { lp: v }), 'Lernprofil Gast')),
        h('td', {}, klasseSel(P.guest(), 'Klasse Gast'), noreadBox(P.guest(), 'Gast liest noch nicht')), h('td', { text: 'alle' }), h('td')));
      table.append(tb);
      box.append(h('div', { class: 't-scroll' }, table));

      const name = h('input', { type: 'text', maxlength: 20, placeholder: 'Vorname', 'aria-label': 'Name des neuen Kindes', class: 't-newname' });
      let lp = 'S', klasse = '';
      const add = () => { if (P.add({ name: name.value, lp, klasse })) teacher.show('kinder'); else name.focus(); };
      name.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
      box.append(h('div', { class: 't-row t-add' }, h('strong', { text: 'Neues Kind:' }), name, teacher.select(lpOpts, lp, v => { lp = v; }, 'Lernprofil des neuen Kindes'),
        teacher.select(kOpts.map(([v, x]) => [v, v ? 'Klasse ' + x : 'Klasse –']), klasse, v => { klasse = v; }, 'Klasse des neuen Kindes'),
        h('button', { type: 'button', class: 'btn btn-primary', text: 'Kind anlegen', onclick: add })));
    },

    /* ---------- Auswertung je Kind ---------- */
    tab_auswertung(box) {
      const P = LA.profiles, m = LA.data.manifest, kids = teacher.children();
      if (!kids.some(k => k.id === teacher.child)) teacher.child = (LA.shell.session && LA.shell.session.profile.id) || kids[0].id;
      const p = P.get(teacher.child), pd = P.loadData(p.id);
      box.append(h('div', { class: 't-row' }, h('strong', { text: 'Kind:' }),
        teacher.select(kids.map(k => [k.id, k.name]), p.id, v => { teacher.child = v; teacher.show('auswertung'); }, 'Kind'),
        teacher.childSummary(p, pd)));
      const oeffne = teacher.oeffne; teacher.oeffne = null;
      teacher.childReport(box, p, pd, false, oeffne ? { projekt: oeffne } : null);
      box.append(h('div', { class: 't-row' }, h('button', { type: 'button', class: 'btn btn-small', text: 'Ergebnisse dieses Kindes zurücksetzen', onclick: () =>
        teacher.confirm('Ergebnisse zurücksetzen?', 'Alle Ergebnisse von „' + p.name + '“ in dieser App werden gelöscht. Das Profil bleibt.', 'Zurücksetzen', () => { P.resetData(p.id); if (LA.recorder.supported) LA.recorder.removeAll(m.id, p.id).catch(() => {}); teacher.show('auswertung'); }) })));
    },
    childSummary(p, pd) {
      const fertig = Object.entries(pd.fertig || {}).map(([id, f]) => (((LA.data.manifest.modes || []).find(x => x.id === id) || {}).title || id) + ' (' + Math.round(f.anteil * 100) + ' %)');
      return h('span', { class: 't-mute', text: (LA.profiles.LP[p.lp] || p.lp) + ' · ' + pd.rounds + (pd.rounds === 1 ? ' Runde · ' : ' Runden · ') + pd.stars + (pd.stars === 1 ? ' Stern · ' : ' Sterne · ') + pd.log.length + (pd.log.length === 1 ? ' protokollierte Aufgabe' : ' protokollierte Aufgaben') +
        (fertig.length ? ' · fertig gemeldet: ' + fertig.join(', ') : '') });
    },
    /** K3: Ansehen-Modus der freien Modi (mode.review(box, daten, ctx)): Projekte des Kindes, nichts ist änderbar. */
    reviews(box, pd, opts) {
      const m = LA.data.manifest, app = LA.app || { modes: {} };
      for (const meta of (m.modes || []).filter(x => x.free && app.modes[x.id] && app.modes[x.id].review)) {
        const f = (pd.fertig || {})[meta.id], rb = h('div', { class: 't-review', 'data-mode': meta.id });
        box.append(h('h3', { text: meta.title }), h('p', { class: 't-mute', text: f ? 'Fertig gemeldet am ' + new Date(f.t * 1000).toLocaleDateString('de-DE') + ' (' + Math.round(f.anteil * 100) + ' %).' : 'Noch nicht fertig gemeldet.' }), rb);
        const kopie = JSON.parse(JSON.stringify(pd));
        try {
          app.modes[meta.id].review(rb, kopie.app || {}, { t, settings: LA.profiles.settings.app, mode: meta, readonly: true, fertig: f || null, oeffne: (opts && opts.projekt) || null,
            store: LA.store.make(kopie, { readonly: true }), onLeave: () => {} });
        } catch (e) { rb.append(h('p', { class: 't-warn', text: 'Die Ansicht konnte nicht aufgebaut werden.' })); }
      }
    },
    /** Kompetenzen, Fehlertypen und Abschnitt der App für ein Kind (auch für LearningView, dort nur lesend). */
    childReport(box, p, pd, readonly, opts) {
      const m = LA.data.manifest;
      box.append(h('h3', { text: 'Kompetenzen' }));
      for (const c of LA.log.competenceStats(pd, m)) {
        const cl = LA.log.CLASSES[c.cls];
        const refs = [];
        if ((c.hefte.standard || []).length) refs.push('Wiederholen: ' + LA.hefte.list(c.hefte.standard).join(', '));
        if ((c.hefte.F || []).length) refs.push('F-Heft ' + LA.hefte.list(c.hefte.F, true).join(', '));
        box.append(h('div', { class: 't-comp' },
          h('div', { class: 't-comp-head' }, h('span', { class: 'amp amp-' + c.cls, text: cl.symbol }), h('strong', { text: c.title }), h('span', { class: 'amp-label amp-' + c.cls, text: cl.label })),
          h('p', { text: c.n ? 'Letzte ' + c.recentN + ' Aufgaben: ' + c.recentPct + ' % ohne Hilfe richtig · gesamt ' + c.ok0 + ' von ' + c.n + ' (' + c.pct + ' %) · ' + String(c.avgSec).replace('.', ',') + ' s je Aufgabe' : 'Noch keine Aufgaben bearbeitet.' }),
          c.trend.length > 1 ? h('p', { class: 't-mute', text: 'Verlauf (je 10 Aufgaben): ' + c.trend.map(x => x + ' %').join(' → ') }) : null,
          refs.length ? h('p', { class: 't-refs', text: refs.join(' · ') }) : null));
      }
      box.append(h('p', { class: 't-mute', text: 'Einstufung wie in den Diagnosetests: sicher ab 80 % ohne Hilfe (mindestens 10 Aufgaben), teilweise sicher 50–79 %, Förderbedarf unter 50 %. Grundlage sind die letzten 20 Aufgaben je Kompetenz.' }));

      teacher.reviews(box, pd, opts);
      box.append(h('h3', { text: 'Fehlertypen' }));
      const errs = LA.log.errorStats(pd, m);
      if (!errs.length) box.append(h('p', { text: 'Bisher keine Fehler protokolliert.' }));
      else box.append(h('div', { class: 't-scroll' }, h('table', { class: 't-table' },
        h('thead', {}, h('tr', {}, ['Fehlertyp', 'Code', 'Anzahl', 'Beispiele (Aufgabe → Antwort)'].map(x => h('th', { text: x })))),
        h('tbody', {}, errs.map(e => h('tr', {}, h('td', { text: e.title }), h('td', {}, h('code', { text: e.code })), h('td', { text: String(e.n) }), h('td', { text: e.examples.join(' · ') })))))));

      // eigener Abschnitt der App (z. B. Stand der Leitner-Kartei)
      if (LA.app && LA.app.teacherView) { const sec = h('div', { class: 't-app' }); LA.app.teacherView(sec, pd, p); box.append(sec); }
    },

    /* ---------- Klassenübersicht ---------- */
    tab_klasse(box) {
      const P = LA.profiles, m = LA.data.manifest;
      if (LA.app && typeof LA.app.classView === 'function') {           // eigene Klassenansicht der App (Studio: Projekte mit Bausteine-Nachweis)
        return LA.app.classView(box, teacher.children().map(p => ({ name: p.name, pdata: P.loadData(p.id),
          open: projekt => { teacher.child = p.id; teacher.oeffne = projekt; teacher.show('auswertung'); } })));
      }
      teacher.classTable(box, teacher.children().map(p => ({ name: p.name, lp: p.lp, stats: LA.log.competenceStats(P.loadData(p.id), m) })));
    },
    /** rows: [{ name, lp, stats, pick? }] – mit pick wird der Name zum Knopf (LearningView: Auswertung des Kindes öffnen). */
    classTable(box, rows) {
      const comps = LA.data.manifest.competences || [];
      box.append(h('div', { class: 't-scroll' }, h('table', { class: 't-table t-class' },
        h('thead', {}, h('tr', {}, h('th', { text: 'Kind' }), h('th', { text: 'Profil' }), comps.map(c => h('th', { text: c.title })))),
        h('tbody', {}, rows.map(r => h('tr', {}, h('td', {}, r.pick ? h('button', { type: 'button', class: 'btn btn-small t-pick', text: r.name, onclick: r.pick }) : r.name), h('td', { text: r.lp || '–' }),
          r.stats ? r.stats.map(c => h('td', {}, h('span', { class: 'amp amp-' + c.cls, text: LA.log.CLASSES[c.cls].symbol }), ' ' + LA.log.CLASSES[c.cls].label + (c.recentN ? ' (' + c.recentPct + ' %)' : '')))
            : h('td', { colspan: String(comps.length || 1), class: 't-mute', text: r.note || '' })))))));
      box.append(h('p', { class: 't-legend' }, Object.entries(LA.log.CLASSES).map(([k, c]) => h('span', {}, h('span', { class: 'amp amp-' + k, text: c.symbol }), ' ' + c.label))));
    },

    /* ---------- Einstellungen ---------- */
    tab_einstellungen(box) {
      const P = LA.profiles, s = P.settings, m = LA.data.manifest;
      const save = () => P.save();
      const check = (label, get, set) => { const cb = h('input', { type: 'checkbox', onchange: e => { set(e.target.checked); save(); } }); cb.checked = !!get(); return h('label', { class: 't-check' }, cb, ' ' + label); };
      const num = (label, key, min, max) => h('label', { class: 't-num' }, label + ' ', h('input', { type: 'number', min, max, value: s[key],
        onchange: e => { s[key] = LA.clamp(parseInt(e.target.value, 10) || s[key], min, max); e.target.value = s[key]; save(); } }));

      const fixed = (kind, key) => LA.preset && LA.preset.fixed(kind, key);
      const lockIf = (el, on) => { if (on) { el.querySelectorAll('input, select, button').forEach(x => { x.disabled = true; }); el.classList.add('is-fixed'); el.title = 'vom Kursbaukasten festgelegt'; } return el; };
      if (LA.preset && LA.preset.active) box.append(h('p', { class: 't-note t-preset', text: 'Diese Datei wurde mit dem Kursbaukasten erstellt. Grau dargestellte Einstellungen sind festgelegt.' }));
      box.append(h('h3', { text: 'Runde' }), lockIf(h('div', { class: 't-row' }, num('Aufgaben je Runde – kleine Schritte (F):', 'roundF', 3, 20), num('Standard:', 'roundS', 3, 20), num('Forscher (Fuchs):', 'roundFuchs', 3, 20)), fixed('round')));
      box.append(h('h3', { text: 'Vorlesen und Ton' }),
        check('Vorlesen anbieten (Knopf mit Lautsprecher)', () => s.speech, v => { s.speech = v; }),
        check('Im F-Profil jede Aufgabe automatisch vorlesen', () => s.autoSpeakF, v => { s.autoSpeakF = v; }),
        check('Kinder der Klasse 1 automatisch im Nichtleser-Modus (alles wird vorgelesen, Knöpfe mit Symbolen; je Kind im Reiter „Kinder“ änderbar)', () => s.noreadK1, v => { s.noreadK1 = v; }),
        check('Sprachaufnahmen für Begründungen erlauben (bleiben auf diesem Gerät, werden nicht exportiert)', () => s.recordings, v => { s.recordings = v; }),
        check('Töne an (im Klassenraum besser aus; kein Ton bei falschen Antworten)', () => s.sound, v => { s.sound = v; }),
        ...(LA.speech.available ? [] : [h('p', { class: 't-mute', text: 'Die Vorlese-Knöpfe sind ausgeblendet, solange keine deutsche Stimme da ist.' })]));
      teacher.voiceWarning(box, true);
      box.append(h('h3', { text: 'Bedienung' }), h('div', { class: 't-row' }, h('span', { text: 'Ziffernblock:' }),
        teacher.select([['right', 'rechts'], ['left', 'links (für Linkshänder)']], s.numpadSide, v => { s.numpadSide = v; save(); }, 'Seite des Ziffernblocks')));
      box.append(h('h3', { text: 'Übungen und Stufen' }),
        check('Übungen mit Zeit erlauben (im F-Profil immer aus)', () => s.timedModes, v => { s.timedModes = v; }),
        check('F-Profil: Aufstieg in die nächste Stufe nur nach Freigabe durch die Lehrkraft', () => s.fConfirmLevelUp, v => { s.fConfirmLevelUp = v; }),
        h('p', { class: 't-mute', text: 'Stufen je Kind sperren oder freigeben: Reiter „Kinder“.' }),
        lockIf(h('div', { class: 't-modes' }, (m.modes || []).map(mo => check(mo.title, () => !s.modesOff.includes(mo.id), v => { s.modesOff = s.modesOff.filter(x => x !== mo.id); if (!v) s.modesOff.push(mo.id); }))), fixed('modes')));

      const info = m.settingsInfo || {};
      const keys = Object.keys(m.settings || {}).filter(k => info[k]);
      if (keys.length) {
        box.append(h('h3', { text: 'Einstellungen dieser App' }));
        for (const k of keys) {
          const i = info[k];
          if (i.options) box.append(lockIf(h('div', { class: 't-row' }, h('span', { text: i.label + ':' }), teacher.select(i.options.map(o => [String(o[0]), o[1]]), String(s.app[k]), v => {
            const o = i.options.find(x => String(x[0]) === v); s.app[k] = o ? o[0] : v; save(); }, i.label)), fixed('app', k)));
          else if (typeof m.settings[k] === 'boolean') box.append(lockIf(check(i.label, () => s.app[k], v => { s.app[k] = v; }), fixed('app', k)));
          else if (typeof m.settings[k] === 'number') box.append(lockIf(h('label', { class: 't-num' }, i.label + ' ', h('input', { type: 'number', min: i.min, max: i.max, value: s.app[k],
            onchange: e => { s.app[k] = LA.clamp(Number(e.target.value), i.min != null ? i.min : -1e9, i.max != null ? i.max : 1e9); e.target.value = s.app[k]; save(); } })), fixed('app', k)));
          else if (i.text || i.datei) box.append(lockIf(teacher.textSetting(k, i, s.app[k], v => { s.app[k] = v; save(); }), fixed('app', k)));
        }
      }
    },

    /* ---------- Daten: Export, Import, Zurücksetzen ---------- */
    /** Echt-Test (Auftrag 10, docs/echttest.md): Wie viel Zwischenstand nimmt die Lernplattform an? Schreibt eine Probe in cmi.suspend_data.
        Danach den Kurs schließen, wieder öffnen und hier die gespeicherte Länge ablesen. Die nächste Runde schreibt wieder den normalen Stand. */
    scormTest(box) {
      const out = h('p', { class: 't-mute', role: 'status', text: 'Zurzeit in der Lernplattform gespeichert: ' + LA.scorm.storedLength() + ' Zeichen.' });
      const probe = n => () => { const r = LA.scorm.probe(n); out.textContent = (r.ok ? 'Geschrieben: ' + n + ' Zeichen. Zurückgelesen: ' + r.back + ' Zeichen.' : 'Die Lernplattform hat ' + n + ' Zeichen abgelehnt (' + r.error + '). Zurückgelesen: ' + r.back + ' Zeichen.') + ' Jetzt den Kurs schließen, wieder öffnen und die Länge hier ablesen.'; };
      box.append(h('h3', { text: 'Speichertest für die Lernplattform' }),
        h('p', { text: 'Nur für den Test der Lernplattform (Prüfprotokoll): Schreibt einen Probe-Zwischenstand. Der Lernstand dieses Kindes in der Lernplattform wird dabei überschrieben, die Daten auf dem Gerät bleiben.' }),
        h('div', { class: 't-row' }, h('button', { type: 'button', class: 'btn', text: '3 000 Zeichen schreiben', onclick: probe(3000) }), h('button', { type: 'button', class: 'btn', text: '20 000 Zeichen schreiben', onclick: probe(20000) })), out);
    },
    tab_daten(box) {
      const P = LA.profiles, m = LA.data.manifest, id = m.id, day = new Date().toISOString().slice(0, 10);
      box.append(h('p', { class: 't-privacy', text: 'Alle Daten bleiben auf diesem Gerät. Die App überträgt nichts ins Netz. Gespeichert werden nur Vorname oder Spitzname, Tiersymbol und Arbeitsergebnisse.' }));
      box.append(h('h3', { text: 'Export' }), h('div', { class: 't-row' },
        h('button', { type: 'button', class: 'btn', text: 'Auswertung als CSV', onclick: () =>
          LA.storage.download('lernapp_' + id + '_auswertung_' + day + '.csv', LA.log.toCSV(teacher.children().map(p => ({ profile: p, pdata: P.loadData(p.id) })), m), 'text/csv') }),
        h('button', { type: 'button', class: 'btn', text: 'Alles sichern (JSON)', onclick: () =>
          LA.storage.download('lernapp_' + id + '_sicherung_' + day + '.json', JSON.stringify(P.exportAll(true), null, 1)) }),
        h('button', { type: 'button', class: 'btn', text: 'Nur Klassenliste (JSON)', onclick: () =>
          LA.storage.download('lernapps_klassenliste_' + day + '.json', JSON.stringify(P.exportAll(false), null, 1)) })));
      const file = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'JSON-Datei wählen' });
      const msg = h('p', { class: 't-mute', role: 'status' });
      file.addEventListener('change', () => {
        const f = file.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          let res = { ok: false };
          try { res = P.importAll(JSON.parse(String(rd.result))); } catch (e) { /* ungültige Datei */ }
          msg.textContent = !res.ok ? 'Die Datei konnte nicht gelesen werden. Bitte eine JSON-Datei aus einer Lernapp wählen.'
            : res.added + ' Kinder neu angelegt' + (res.sameApp ? ', ' + res.data + ' Arbeitsstände übernommen.' : '. Die Datei stammt aus einer anderen App: Es wurde nur die Klassenliste übernommen.');
        };
        rd.readAsText(f);
      });
      box.append(h('h3', { text: 'Import' }), h('p', { text: 'Klassenliste aus einer anderen Lernapp übernehmen oder eine Sicherung dieser App einspielen:' }), h('div', { class: 't-row' }, file), msg);
      box.append(h('h3', { text: 'Zurücksetzen' }), h('div', { class: 't-row' },
        h('button', { type: 'button', class: 'btn', text: 'Alle Ergebnisse löschen (Profile bleiben)', onclick: () =>
          teacher.confirm('Alle Ergebnisse löschen?', 'Die Ergebnisse aller Kinder in dieser App werden auf diesem Gerät gelöscht.', 'Löschen', () => { teacher.children().forEach(p => P.resetData(p.id)); teacher.show('daten'); }) }),
        h('button', { type: 'button', class: 'btn', text: 'Alles löschen (Profile, Ergebnisse, Einstellungen)', onclick: () =>
          teacher.confirm('Wirklich alles löschen?', 'Alle Profile, Ergebnisse und Einstellungen dieser App werden auf diesem Gerät gelöscht.', 'Alles löschen', () => {
            teacher.children().forEach(p => P.resetData(p.id)); LA.storage.remove('profiles'); P.load(); teacher.show('daten'); }) })));
      if (LA.scorm.active) teacher.scormTest(box);
      const cr = LA.shell.creditsNode();
      if (cr) box.append(h('h3', { text: 'Bildnachweis' }), cr);
      box.append(h('p', { class: 't-mute', text: 'Version: ' + (LA.data.build.version || '') + ' · gebaut am ' + (LA.data.build.date || '') + (LA.data.build.scorm ? ' · SCORM-Paket' + (LA.scorm.active ? ' (mit Lernplattform verbunden)' : ' (keine Lernplattform gefunden, Speicherung lokal)') : '') }));
    }
  };
  LA.teacher = teacher;
})(typeof globalThis !== 'undefined' ? globalThis : this);
