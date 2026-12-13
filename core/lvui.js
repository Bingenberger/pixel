/* lvui.js – Ansichten für LearningView (Protokoll und Speicherstand: core/learningview.js).
   student: Stand laden, dann normal üben (ein Kind je Aufgabe, ohne Profilwahl) · preview: üben ohne Speichern
   studentReview: Auswertung des gewählten Kindes, nur lesen · class: Klassenübersicht aus den Speicherständen
   settings: Vorgabe der Aufgabe festlegen (Übungen, Stufe, Lernweg, Rundenlänge, Nichtleser, App-Einstellungen). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const h = (...a) => LA.h(...a), t = (...a) => LA.t(...a);

  const lvui = {
    start() {
      const lv = LA.lv, shell = LA.shell, m = LA.data.manifest;
      lv.dialogMax();
      shell.screen = 'lv-' + lv.mode;
      if (lv.mode === 'settings') return lvui.showSettings();
      if (lv.mode === 'class') return lvui.showClass();
      if (lv.mode === 'studentReview') { lvui.loading(); return lv.load((data, err) => lvui.showReview(data, err)); }
      if (lv.mode === 'preview') { lvui.kid(null); return shell.toast(t('lv.preview')); }
      lvui.loading();
      lv.onStatus = (st, err) => { if (st === 'error') shell.toast(t('lv.savefail')); else if (err) shell.toast(err); };
      lv.load((data, err) => {
        if (err) { lvui.kid(null); return shell.toast(t('lv.loadfail')); }
        lv.canSave = true;
        lvui.kid(lv.unpack(data, m.id));
      });
    },
    loading() {
      LA.shell.setScreen('lvload', h('section', { class: 'screen lv-load' }, h('p', { class: 'prompt', text: t('lv.loading') })));
    },

    /** Das eine Kind dieser Aufgabe. Den Lernweg wählt es beim ersten Start selbst, wenn die Aufgabe keinen festlegt. */
    kid(state) {
      const shell = LA.shell, P = LA.profiles;
      const pd = state ? state.pdata : P.freshData();
      const p = { id: 'lv', name: t('prof.me'), animal: 'gast', lp: (state && state.lp) || 'S', lpChosen: !!(state && state.lp), locked: [], anon: true };
      P.root.profiles = [p];
      P.saveData('lv', pd);
      const go = () => { shell.selectProfile(p); shell.save(); };
      if (!shell.params.profil && !p.lpChosen) return shell.showGuestLevels(lp => { p.lp = lp; p.lpChosen = true; go(); });
      go();
    },

    /* ---------- Rahmen wie der Lehrkraftbereich ---------- */
    panel(title, extra) {
      if (lvui.el) lvui.el.remove();
      const body = h('div', { class: 't-body' });
      lvui.el = h('div', { class: 'overlay teacher adult lv-view' },
        h('div', { class: 't-panel', role: 'region', 'aria-label': title },
          h('div', { class: 't-head' }, h('h2', { text: title }), extra || null), body));
      document.body.append(lvui.el);
      LA.shell.screen = 'lv-' + LA.lv.mode;
      return body;
    },
    note: (text, cls) => h('p', { class: cls || 't-note', role: cls === 't-warn' ? 'alert' : null, text }),

    /* ---------- Einzelne Schülerlösung (nur lesen) ---------- */
    showReview(data, err) {
      const m = LA.data.manifest, box = lvui.panel(m.title + ' – Auswertung');
      if (err) return box.append(lvui.note('LearningView hat den Lernstand nicht geliefert. Bitte die Ansicht schließen und erneut öffnen.', 't-warn'));
      const st = LA.lv.unpack(data, m.id);
      if (!st) return box.append(lvui.note(data ? 'Der gespeicherte Stand stammt aus einer anderen App oder Version und kann hier nicht angezeigt werden.' : 'Dieses Kind hat die Übung noch nicht bearbeitet.'));
      lvui.report(box, st);
    },
    report(box, st, opts) {
      const p = { id: 'lv', name: '', lp: st.lp || 'S' };
      box.append(h('div', { class: 't-row' }, h('strong', { text: 'Lernweg und Umfang:' }), LA.teacher.childSummary(p, st.pdata)));
      LA.teacher.childReport(box, p, st.pdata, true, opts);
      box.append(h('p', { class: 't-mute', text: 'Nur zur Ansicht. Ergebnisse ändern oder löschen ist in LearningView nicht möglich.' }));
    },

    /* ---------- Klassenübersicht ---------- */
    showClass() {
      const m = LA.data.manifest, lv = LA.lv;
      const again = h('button', { type: 'button', class: 'btn', text: 'Aktualisieren', onclick: () => load() });
      const box = lvui.panel(m.title + ' – Klassenübersicht', again);
      const load = () => {
        box.replaceChildren(lvui.note('Die Klassenübersicht wird geladen …', 't-mute'));
        lv.classData(res => {
          if (res.pending) return box.replaceChildren(lvui.note('LearningView fragt nach, ob die Lernstände der Klasse an diese Übung übergeben werden dürfen. Bitte im Dialog von LearningView entscheiden.'));
          box.replaceChildren();
          if (res.error) {
            const msg = { CLASS_DATA_CONSENT_DENIED: 'Die Lernstände wurden nicht freigegeben. Ohne Freigabe zeigt die Übung keine Namen und keine Ergebnisse.',
              TIMEOUT: 'LearningView hat nicht geantwortet. Bitte „Aktualisieren“ wählen.' }[res.error] ||
              'Die Klassenübersicht ist hier nicht verfügbar. Sie funktioniert in der Kursansicht für Lehrpersonen, wenn die Aufgabe die Abgabeform „keine“ hat.';
            return box.append(lvui.note(msg, 't-warn'));
          }
          if (!res.data.length) return box.append(lvui.note('Im Kurs sind noch keine Lernenden.'));
          let withData = 0;
          if (LA.app && typeof LA.app.classView === 'function') {        // eigene Klassenansicht der App; Antippen öffnet den Ansehen-Modus
            const kids = res.data.map(s => {
              const name = [s.name, s.surname].filter(x => typeof x === 'string' && x.trim()).join(' ') || 'ohne Namen';
              const st = lv.unpack(typeof s.data === 'string' ? s.data : '', m.id);
              if (st) withData++;
              return { name, pdata: st ? st.pdata : null, note: st ? '' : s.data ? 'Stand nicht lesbar (andere App oder ältere Version)' : 'noch nicht bearbeitet',
                open: st ? projekt => lvui.showChild(box, name, st, load, { projekt }) : null };
            });
            box.append(h('p', { class: 't-mute', text: res.data.length + (res.data.length === 1 ? ' Kind im Kurs, ' : ' Kinder im Kurs, ') + withData + ' mit Lernstand.' }));
            return LA.app.classView(box, kids);
          }
          const rows = res.data.map(s => {
            const name = [s.name, s.surname].filter(x => typeof x === 'string' && x.trim()).join(' ') || 'ohne Namen';
            const st = lv.unpack(typeof s.data === 'string' ? s.data : '', m.id);
            if (!st) return { name, note: s.data ? 'Stand nicht lesbar (andere App oder ältere Version)' : 'noch nicht geübt' };
            withData++;
            return { name, lp: st.lp, stats: LA.log.competenceStats(st.pdata, m), pick: () => lvui.showChild(box, name, st, load) };
          });
          box.append(h('p', { class: 't-mute', text: res.data.length + (res.data.length === 1 ? ' Kind im Kurs, ' : ' Kinder im Kurs, ') + withData + ' mit Lernstand. Auf einen Namen tippen: Auswertung des Kindes.' }));
          LA.teacher.classTable(box, rows);
        });
      };
      load();
    },
    showChild(box, name, st, back, opts) {
      box.replaceChildren(h('div', { class: 't-row' }, h('button', { type: 'button', class: 'btn btn-small t-back', text: '← Zur Klassenübersicht', onclick: back }), h('h3', { text: name })));
      lvui.report(box, st, opts);
    },

    /* ---------- Einstellungen der Aufgabe ---------- */
    showSettings() {
      const m = LA.data.manifest, lv = LA.lv, box = lvui.panel(m.title + ' – Einstellungen für diese Aufgabe');
      if (g.LA_PRESET) {
        return box.append(lvui.note('Diese Datei wurde mit dem Kursbaukasten erstellt. Ihre Vorgaben gelten fest, hier ist nichts einzustellen. Für eine Aufgabe, die sich in LearningView einstellen lässt, die normale App-Datei hochladen.'));
      }
      const cur = LA.preset.parse(lv.templatePreset() || { v: 1, app: m.id }, m) || { v: 1, app: m.id };
      const status = h('p', { class: 't-mute lv-status', role: 'status', 'aria-live': 'polite' });
      const probs = h('ul', { class: 't-warn lv-problems', hidden: true });
      const modeBox = h('div', { class: 't-modes' }, (m.modes || []).map(mo => {
        const cb = h('input', { type: 'checkbox', name: 'modus', value: mo.id, onchange: () => update() });
        cb.checked = (cur.modi || []).includes(mo.id);
        return h('label', { class: 't-check' }, cb, ' ' + mo.title, (mo.profiles || []).length === 1 && mo.profiles[0] === 'Fuchs' ? h('small', { text: ' (Forscher)' }) : null);
      }));
      const stufe = h('select', { id: 'lv-stufe', 'aria-label': 'Stufe', onchange: () => update() });
      const fest = h('input', { type: 'checkbox', id: 'lv-fest', onchange: () => update() });
      const profil = h('select', { id: 'lv-profil', 'aria-label': 'Lernweg', onchange: () => update() });
      const runde = h('input', { type: 'number', id: 'lv-runde', min: 3, max: 30, placeholder: 'Standard', value: cur.runde || '', onchange: () => update() });
      const nl = h('input', { type: 'checkbox', id: 'lv-nichtleser', onchange: () => update() });
      fest.checked = !!cur.stufeFest; nl.checked = !!cur.nichtleser;
      const info = m.settingsInfo || {}, sets = Object.keys(m.settings || {}).filter(k => info[k]);
      const setEls = sets.map(k => {
        const i = info[k], def = m.settings[k], need = (m.requiredSettings || []).includes(k);
        const val = cur.app_settings && k in cur.app_settings ? cur.app_settings[k] : def;
        let el;
        if (i.options) {
          el = h('select', { 'data-set': k, 'aria-label': i.label, onchange: () => update() }, (need || def === '') ? h('option', { value: '', text: '– bitte wählen –' }) : null,
            i.options.map(o => h('option', { value: String(o[0]), text: o[1] })));
          el.value = String(val);
          return h('div', { class: 't-row' }, h('span', { text: i.label + ':' }), el);
        }
        if (typeof def === 'boolean') { el = h('input', { type: 'checkbox', 'data-set': k, onchange: () => update() }); el.checked = !!val; return h('label', { class: 't-check' }, el, ' ' + i.label); }
        if (typeof def === 'number') return h('label', { class: 't-num' }, i.label + ' ', h('input', { type: 'number', 'data-set': k, min: i.min, max: i.max, value: val, onchange: () => update() }));
        if (i.text || i.datei) return LA.teacher.textSetting(k, i, val, () => update());
        return null;
      }).filter(Boolean);
      const fill = (sel, items, want) => {
        sel.replaceChildren(...items.map(([v, text]) => h('option', { value: v, text })));
        sel.value = items.some(([v]) => v === want) ? want : items[0][0];
      };
      const appSettings = () => {
        const out = {};
        for (const el of box.querySelectorAll('[data-set]')) {
          const k = el.dataset.set, def = m.settings[k];
          let v;
          if (el.type === 'checkbox') v = el.checked;
          else if (el.type === 'number') { if (el.value === '') continue; v = Number(el.value); }
          else { const o = (info[k].options || []).find(x => String(x[0]) === el.value); v = o ? o[0] : el.value; }
          if (v !== def || (m.requiredSettings || []).includes(k)) out[k] = v;
        }
        return out;
      };
      let first = true;
      const update = () => {
        const modi = [...modeBox.querySelectorAll('input:checked')].map(x => x.value), as = appSettings();
        const basis = modi.length ? modi : (m.modes || []).map(x => x.id);
        fill(stufe, [['', 'frei (wie das Kind steht)']].concat(lv.commonLevels(m, basis).map(l => [String(l.id), 'Stufe ' + l.id + ': ' + l.title])), first ? String(cur.stufe != null ? cur.stufe : '') : stufe.value);
        fest.disabled = stufe.value === '';
        if (fest.disabled) fest.checked = false;
        const lps = lv.commonProfiles(m, basis, as), all = lps.length === 3;
        fill(profil, (all ? [['', 'Kind wählt beim ersten Start']] : []).concat(lps.map(p => [p, LA.profiles.LP[p]])), first ? (cur.profil || '') : profil.value);
        const raw = { v: 1, app: m.id };
        if (modi.length) raw.modi = modi;
        if (stufe.value !== '') { raw.stufe = Number(stufe.value); if (fest.checked) raw.stufeFest = true; }
        if (profil.value) raw.profil = profil.value;
        const r = parseInt(runde.value, 10); if (r >= 3 && r <= 30) raw.runde = r;
        if (nl.checked) raw.nichtleser = true;
        if (Object.keys(as).length) raw.app_settings = as;
        const pr = lv.problems(m, raw, true);
        probs.replaceChildren(...pr.map(x => h('li', { text: x })));
        probs.hidden = !pr.length;
        if (!first) lv.saveTemplate(lv.templateFor(m, raw));
        first = false;
      };
      lv.onTemplateStatus = (st, err) => {
        status.textContent = st === 'saving' ? 'Wird gespeichert …' : st === 'saved' ? 'Gespeichert. LearningView übernimmt die Einstellung beim Speichern der Aufgabe.' : 'Speichern fehlgeschlagen (' + err + '). Bitte eine Einstellung erneut ändern.';
        status.classList.toggle('t-warn', st === 'error');
      };
      box.append(
        lvui.note('Hier wird festgelegt, wie die Kinder diese Aufgabe üben. Ohne Auswahl stehen alle Übungen offen. Bei Aufgaben mit Niveaustufen gilt die Einstellung je Niveau.'),
        h('h3', { text: 'Übungen' }), modeBox,
        h('h3', { text: 'Stufe und Lernweg' }),
        h('div', { class: 't-row' }, h('span', { text: 'Stufe:' }), stufe, h('label', { class: 't-check' }, fest, ' Stufe festhalten (kein Auf- und Absteigen)')),
        h('div', { class: 't-row' }, h('span', { text: 'Lernweg:' }), profil),
        h('h3', { text: 'Runde und Vorlesen' }),
        h('label', { class: 't-num' }, 'Aufgaben je Runde (3–30, leer = Standard des Lernwegs) ', runde),
        h('label', { class: 't-check' }, nl, ' Für Kinder, die noch nicht lesen: alles vorlesen, Symbole statt Wörter'),
        setEls.length ? h('h3', { text: 'Einstellungen dieser App' }) : null, ...setEls,
        probs, status);
      update();
    }
  };
  LA.lvui = lvui;
})(typeof globalThis !== 'undefined' ? globalThis : this);
