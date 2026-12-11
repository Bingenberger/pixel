/* rng.js – Zufall. mulberry32(seed): reproduzierbar (Aufgaben, Tests, Partnercodes).
   LA.rng.fair: crypto.getRandomValues für Zufallsexperimente (nicht vorhersagbar). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  function mulberry32(seed) {
    let a = seed >>> 0;
    const next = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return wrap(next);
  }

  /** Macht aus einer Funktion () → [0,1) einen Generator mit Hilfsmethoden. */
  function wrap(next) {
    const r = { next };
    r.int = (min, max) => min + Math.floor(next() * (max - min + 1));      // inklusive Grenzen
    r.pick = arr => arr[Math.floor(next() * arr.length)];
    r.chance = p => next() < p;
    r.shuffle = arr => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    return r;
  }

  function cryptoNext() {
    const c = g.crypto;
    if (c && c.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    return Math.random();
  }

  /** Text (z. B. URL-Parameter seed=klasse2a) in eine 32-Bit-Zahl verwandeln. */
  function seedFrom(value) {
    if (typeof value === 'number' && isFinite(value)) return value >>> 0;
    const s = String(value);
    if (/^\d+$/.test(s)) return Number(s) >>> 0;
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  LA.rng = {
    mulberry32,
    seedFrom,
    fair: wrap(cryptoNext),
    newSeed: () => Math.floor(cryptoNext() * 4294967296) >>> 0
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
