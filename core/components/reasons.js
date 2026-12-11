/* reasons.js – Begründen ohne Schreiben (Q8): Begründungsbausteine zum Antippen; bei Nichtlesern wird jeder Baustein
   beim Antippen vorgelesen. Optional mit Sprachaufnahme (core/recorder.js, nur wenn die Lehrkraft sie einschaltet).
   „Zeig es mir“-Begründungen (Beispiel am Material legen) prüft die jeweilige App selbst.

   const r = new LA.Reasons(box, { blocks: [{ id: 'tausch', text: 'Die Zahlen sind getauscht.', spoken? }, …], max: 3,
                                   record: { mode, task, q }, onChange: ids => … });
   r.getValue() → ['tausch', …] (Reihenfolge der Wahl) · r.text() → zusammengesetzter Satz · r.mark('ok'|'again'|'') */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  class Reasons {
    constructor(container, opts) {
      this.o = Object.assign({ max: 3, blocks: [] }, opts);
      this.sel = [];
      const h = LA.h;
      this.chosen = h('div', { class: 'rs-chosen', 'aria-live': 'polite' });
      this.pool = h('div', { class: 'rs-pool', role: 'group', 'aria-label': 'Bausteine für deine Begründung' });
      this.el = h('div', { class: 'reasons' }, h('p', { class: 'rs-label', text: 'Meine Begründung:' }), this.chosen, this.pool);
      if (this.o.record && LA.recorder && LA.recorder.enabled) this.el.append(h('div', { class: 'rs-rec' }, LA.recorder.button(this.o.record, rec => { this.recording = rec.id; })));
      container.append(this.el);
      this.render();
    }
    say(b) { if (LA.shell && LA.shell.noread) LA.speech.speak(b.spoken || b.text); }
    toggle(id) {
      const b = this.o.blocks.find(x => x.id === id);
      if (!b) return;
      if (this.sel.includes(id)) this.sel = this.sel.filter(x => x !== id);
      else { if (this.sel.length >= this.o.max) this.sel.shift(); this.sel.push(id); this.say(b); }
      this.mark('');
      this.render();
      if (this.o.onChange) this.o.onChange(this.getValue());
    }
    getValue() { return this.sel.slice(); }
    setValue(ids) { this.sel = (ids || []).filter(id => this.o.blocks.some(b => b.id === id)); this.render(); }
    text() { return this.sel.map(id => this.o.blocks.find(b => b.id === id).text).join(' '); }
    mark(kind) { this.el.classList.remove('fb-ok', 'fb-again'); if (kind) this.el.classList.add('fb-' + kind); }
    lock(on) { this.locked = on !== false; this.render(); }
    render() {
      const h = LA.h;
      this.chosen.replaceChildren(...(this.sel.length ? this.sel.map(id => {
        const b = this.o.blocks.find(x => x.id === id);
        return h('button', { type: 'button', class: 'rs-chip is-on', text: b.text, disabled: !!this.locked, 'aria-label': b.text + ' (antippen zum Entfernen)', onclick: () => this.toggle(id) });
      }) : [h('span', { class: 'rs-empty', text: 'Tippe Bausteine an.' })]));
      this.pool.replaceChildren(...this.o.blocks.filter(b => !this.sel.includes(b.id)).map(b =>
        h('button', { type: 'button', class: 'rs-chip', text: b.text, disabled: !!this.locked, onclick: () => this.toggle(b.id) })));
    }
    destroy() { this.el.remove(); }
  }
  LA.Reasons = Reasons;
})(typeof globalThis !== 'undefined' ? globalThis : this);
