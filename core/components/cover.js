/* cover.js – Abdecktuch („Augen zu“, Phase 3) für alle Arbeitsmittel-Komponenten.
   const c = new LA.Cover(wrapperElement); c.set(true) deckt zu, c.set(false) deckt auf. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  class Cover {
    constructor(host, label) {
      this.host = host;
      this.on = false;
      host.classList.add('cover-host');
      this.el = LA.h('div', { class: 'cover', hidden: true, role: 'img', 'aria-label': label || LA.t('cover.label') });
      this.el.append(LA.h('span', { text: LA.t('cover.text') }));
      host.append(this.el);
    }
    /** Zudecken/Aufdecken. Liefert den Zeitpunkt (performance.now), zu dem die Änderung gesetzt wurde. */
    set(on, opts) {
      this.on = !!on;
      this.el.classList.toggle('no-anim', !!(opts && opts.instant));
      this.el.hidden = !this.on;
      this.host.classList.toggle('is-covered', this.on);
      return g.performance ? g.performance.now() : Date.now();
    }
    toggle() { return this.set(!this.on); }
    destroy() { this.el.remove(); this.host.classList.remove('cover-host', 'is-covered'); }
  }
  /** Blitzblick: Arbeitsmittel comp für ms Millisekunden zeigen, dann zudecken. done({ms, actual}) meldet die gemessene Dauer.
      onLeave(fn) registriert das Abbrechen beim Verlassen der Aufgabe (ctx.onLeave). */
  Cover.flash = function (comp, ms, onLeave, done) {
    let stop = false, timer = null;
    const cancel = () => { stop = true; clearTimeout(timer); };
    if (onLeave) onLeave(cancel);
    if (comp.cancelFlash) comp.cancelFlash();
    comp.cancelFlash = cancel;
    const t0 = comp.cover(false, { instant: true });
    const tick = () => {
      if (stop) return;
      const left = ms - (g.performance.now() - t0);
      if (left <= 3) { const t1 = comp.cover(true, { instant: true }); if (done) done({ ms, actual: t1 - t0 }); return; }
      if (left > 30) timer = setTimeout(tick, left - 22); else g.requestAnimationFrame(tick);
    };
    g.requestAnimationFrame(tick);
    return cancel;
  };
  LA.Cover = Cover;
})(typeof globalThis !== 'undefined' ? globalThis : this);
