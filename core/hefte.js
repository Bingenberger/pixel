/* hefte.js – Heftverweise (Q4). Manifeste nennen stabile Themen-IDs, z. B. „K1.zahlen_zerlegen S. 4“ oder „P1.m1 S. 11“ (Pixel-Heft 1, Modul 1);
   die aktuellen Heftnummern stehen in core/hefte.json (vom Build eingebettet: LA.data.hefte, nur die genutzten Themen).
   Eine Umnummerierung der Hefte ist damit eine Änderung in hefte.json und ein Neubau. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const hefte = {
    /** 'K1.zahlen_zerlegen S. 4' → 'K1-13 „Zahlen zerlegen und ergänzen“ S. 4'; f=true: F-Heft ('K1-13F …'). */
    label(ref, f) {
      const m = /^(\S+)(?:\s+(.*))?$/.exec(String(ref).trim());
      const t = m && ((LA.data && LA.data.hefte) || {})[m[1]];
      if (!t) return String(ref);                               // Klartext (alte Manifeste) unverändert
      const page = m[2] && !/^S\.\s*\?$/.test(m[2]) ? ' ' + m[2] : '';
      const nr = t.nr ? t.nr : t.reihe === 'Fuchs' ? 'Fuchs K' + t.klasse + '-' + t.heft : 'K' + t.klasse + '-' + t.heft + (f ? 'F' : '');   // nr: eigene Heftnummer (Pixel: „Heft 1“)
      return nr + ' „' + t.titel + '“' + page;
    },
    list(refs, f) { return (refs || []).map(r => hefte.label(r, f)); }
  };
  LA.hefte = hefte;
})(typeof globalThis !== 'undefined' ? globalThis : this);
