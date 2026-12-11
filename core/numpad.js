/* numpad.js – großer Ziffernblock (0–9, Löschen, OK; optional Komma) mit Anzeige der Eingabe.
   Tasten ≥ 64 px, Ziffern auch direkt über die Tastatur, Enter = OK. Seite (links/rechts) regelt das Layout der Shell. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  class Numpad {
    /** opts: { maxLen, comma, onOk(value, text), onChange(text), okLabel, placeholder } */
    constructor(container, opts) {
      this.o = Object.assign({ maxLen: 4, comma: false, okLabel: LA.t('np.ok') }, opts);
      this.text = '';
      this.mode = 'input';       // 'input' | 'confirm' (nur OK-Taste aktiv, z. B. „Weiter“/„Verstanden“) | 'off'
      const h = LA.h;
      this.display = h('output', { class: 'np-display', 'aria-live': 'polite', 'aria-label': LA.t('np.display') });
      this.keys = h('div', { class: 'np-keys' });
      const key = (label, cls, fn, aria) => {
        const b = h('button', { type: 'button', class: 'np-key ' + (cls || ''), 'aria-label': aria || label, onclick: fn });
        if (label.startsWith('<')) b.innerHTML = label; else b.textContent = label;
        this.keys.append(b);
        return b;
      };
      this.digits = [];
      for (const d of '123456789') this.digits.push(key(d, '', () => this.type(d)));
      this.del = key(LA.icon('delete'), 'np-del', () => this.backspace(), LA.t('np.del'));
      this.digits.push(key('0', '', () => this.type('0')));
      if (this.o.comma) this.digits.push(key(',', '', () => this.type(','), 'Komma'));
      else this.keys.append(h('span', { class: 'np-gap' }));
      this.ok = key(this.o.okLabel, 'np-ok', () => this.submit());
      LA.symLabel(this.ok, this.o.okLabel, 'check');
      this.el = h('div', { class: 'numpad' }, this.display, this.keys);
      container.append(this.el);
      this._key = e => this.onKey(e);
      document.addEventListener('keydown', this._key);
      this.render();
    }

    get value() {
      if (this.text === '' || this.text === ',') return null;
      return this.o.comma ? Number(this.text.replace(',', '.')) : parseInt(this.text, 10);
    }
    type(ch) {
      if (this.mode !== 'input') return;
      this.fresh();
      if (ch === ',' && (this.text.includes(',') || this.text === '')) return;
      if (this.text.length >= this.o.maxLen) return;
      if (this.text === '0' && ch !== ',') this.text = '';     // keine führenden Nullen
      this.text += ch;
      this.changed();
    }
    backspace() {
      if (this.mode !== 'input' || !this.text) return;
      if (this.stale) { this.fresh(); this.changed(); return; }
      this.text = this.text.slice(0, -1); this.changed();
    }
    /** Nach einer falschen Antwort (stale) beginnt die nächste Eingabe von vorn. */
    fresh() { if (this.stale) { this.stale = false; this.text = ''; this.mark(''); } }
    clear() { this.text = ''; this.render(); }
    changed() { this.render(); if (this.o.onChange) this.o.onChange(this.text); }
    submit() {
      if (this.mode === 'off') return;
      if (this.mode === 'confirm') { if (this.onConfirm) this.onConfirm(); return; }
      if (this.value == null) { this.display.classList.remove('np-nudge'); void this.display.offsetWidth; this.display.classList.add('np-nudge'); return; }
      if (this.o.onOk) this.o.onOk(this.value, this.text);
    }
    /** Eingabemodus: Ziffern aktiv, OK prüft. */
    input() { this.mode = 'input'; LA.symLabel(this.ok, this.o.okLabel, 'check'); this.render(); }
    /** Bestätigungsmodus: nur die große Taste ist aktiv und trägt label („Weiter“, „Verstanden“). */
    confirm(label, fn, icon) { this.mode = 'confirm'; this.onConfirm = fn; LA.symLabel(this.ok, label, icon || 'play'); this.render(); this.ok.focus({ preventScroll: true }); }
    off() { this.mode = 'off'; this.render(); }
    /** Rückmeldefarbe der Anzeige: 'ok' (grün), 'again' (orange) oder '' */
    mark(kind) { this.display.classList.remove('fb-ok', 'fb-again'); if (kind) this.display.classList.add('fb-' + kind); }
    render() {
      this.display.textContent = LA.fmt ? LA.fmt(this.text) : this.text;      // ab fünf Stellen gruppiert (Q1)
      this.display.classList.toggle('np-empty', !this.text);
      const inp = this.mode === 'input';
      for (const b of this.digits) b.disabled = !inp;
      this.del.disabled = !inp || !this.text;
      this.ok.disabled = this.mode === 'off';
      this.el.dataset.mode = this.mode;
    }
    onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (document.querySelector('.overlay')) return;            // Lehrkraftbereich/Dialog offen
      if (/^[0-9]$/.test(e.key)) { this.type(e.key); e.preventDefault(); }
      else if (e.key === ',' || e.key === '.') { if (this.o.comma) this.type(','); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { this.backspace(); e.preventDefault(); }
      else if (e.key === 'Enter') {
        if (t && t.tagName === 'BUTTON' && t !== this.ok && !t.classList.contains('np-key')) return;   // Enter auf anderem Knopf
        this.submit(); e.preventDefault();
      }
    }
    destroy() { document.removeEventListener('keydown', this._key); this.el.remove(); }
  }
  LA.Numpad = Numpad;
})(typeof globalThis !== 'undefined' ? globalThis : this);
