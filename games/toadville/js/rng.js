'use strict';
/*
 * Seeded PRNG (mulberry32). TN.rng drives gameplay rolls (dumpsters) so a
 * fixed seed (?seed=123 or CONFIG.SEED) reproduces a run. Cosmetic randomness
 * (crowd colours, feed text) uses separate streams from TN.rng.create() so it
 * never shifts the gameplay sequence.
 */
window.TN = window.TN || {};

TN.rng = (function () {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wrap(next) {
    return {
      next,
      range(lo, hi) { return lo + (hi - lo) * next(); },
      int(lo, hi) { return lo + Math.floor((hi - lo + 1) * next()); },  // inclusive
      pick(arr) { return arr[Math.floor(next() * arr.length)]; },
      chance(p) { return next() < p; },
    };
  }

  const api = wrap(Math.random);
  api.seedValue = 0;
  api.seed = function (s) {
    if (s === null || s === undefined || !Number.isFinite(Number(s))) {
      s = Math.floor(Math.random() * 0xFFFFFFFF);
    }
    s = Number(s) >>> 0;
    api.seedValue = s;
    const g = wrap(mulberry32(s));
    api.next = g.next; api.range = g.range; api.int = g.int; api.pick = g.pick; api.chance = g.chance;
    api.cosmetic = api.create(s ^ 0x9E3779B9);
    return s;
  };
  api.create = function (s) { return wrap(mulberry32(s >>> 0)); };
  api.cosmetic = api.create(12345);
  return api;
})();
