/* Math Mansion districts: each topic's district is built from its own maths. One small function per district; swap a function
   to redesign a district without touching the others (the topic names its district in data/topics.json, field "district").

   A district function is district(list, L, opts) and returns its top height. opts = { colour, seed, group }.
     group 0 = active (full colour); group 1 = stub (petrified stone, hidden as a block by the page).
   Sizes are in world units (about metres). Each district has a plinth of about 5.5 units radius; the map keeps 12 apart. */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};
  var S = MM.shapes;
  var STONES = ['#d9d3c5', '#cfc8b8', '#e2dccd', '#c6bfae', '#d4cdbd', '#bdb6a6'];
  var INK = '#1d1d1d', STONE_LIGHT = '#e9e4d8', GRASS = '#e3efc9', WATER = '#2c7fb8', SAND = '#e8d9b5', PLINTH_STONE = '#cbc4b4';
  var PRIMES = { 2: 1, 3: 1, 5: 1, 7: 1, 11: 1, 13: 1, 17: 1, 19: 1 };

  // no splat plinth: the district stands on the terrain mesh (js/terrainview.js)
  function plinth(list, L, opts) { return; }

  function pick(list, opts) { return opts.group === 1 ? 1 : 0; }

  /* ---------- active districts ---------- */

  // Roman Numerals: groups of letter blocks, ones, fives and tens, with an arch over them.
  function roman(list, L, opts) {
    var g = pick(list, opts), c = opts.colour;
    plinth(list, L, opts);
    // ones: a row of single I blocks
    for (var i = 0; i < 4; i++) S.box(list, L, -4.2 + i * 0.6, 0.9, -2.5, 0.28, 1.8, 0.28, c, 0, g);
    // fives: V-shaped pillars (a V in plan)
    S.prism(list, L, [[-0.9, 2.2], [-0.4, 2.2], [0, 0.9], [0.4, 2.2], [0.9, 2.2], [0, 0]], 0.5, -0.5, 0, 1.9, c, g);
    // tens: X in plan, two crossing blocks
    S.box(list, L, 2.3, 1.4, 2.3, 0.4, 2.8, 2.8, c, 0.78, g);
    S.box(list, L, 2.3, 1.4, 2.3, 0.4, 2.8, 2.8, c, -0.78, g);
    // an arch of two columns and a lintel, the number carried over
    S.box(list, L, -2.8, 1.8, 2.6, 0.7, 3.6, 0.7, STONE_LIGHT, 0, g);
    S.box(list, L, 0.2, 1.8, 2.6, 0.7, 3.6, 0.7, STONE_LIGHT, 0, g);
    S.box(list, L, -1.3, 3.7, 2.6, 3.4, 0.5, 0.7, STONE_LIGHT, 0, g);
    return 4.0;
  }

  // Coins: stacks of coins for each value, counting up to a total.
  function coins(list, L, opts) {
    var g = pick(list, opts);
    plinth(list, L, opts);
    var stacks = [[1, '#ffd400'], [2, '#d98b3a'], [5, '#c0c8d0'], [10, '#ffd400']], k, j;
    stacks.forEach(function (s, idx) {
      var x = -3.6 + idx * 2.4;
      for (k = 0; k < s[0]; k++) S.cyl(list, L, x, 0.2 + k * 0.22, 0, 0.8, 0.8, 0.2, s[1], 0, g);
    });
    // a tray of loose coins
    for (j = 0; j < 6; j++) S.cyl(list, L, -3 + j * 1.1, 0.12, 2.5, 0.45, 0.45, 0.14, '#ffd400', 0, g);
    return 2.2;
  }

  // Exponents: a stair of powers (2 to the power n), a rising arrow, and a number line on the ground.
  function exponents(list, L, opts) {
    var g = pick(list, opts), c = opts.colour, n;
    plinth(list, L, opts);
    for (n = 0; n <= 5; n++) S.box(list, L, -3.5 + n * 1.2, 0.1 + 0.25 * Math.pow(2, n) / 2, -1, 0.8, 0.25 * Math.pow(2, n), 0.8, c, 0, g);
    S.box(list, L, 3.8, 2.6, 0, 0.22, 4.6, 0.22, '#ffd400', 0, g);
    S.cyl(list, L, 3.8, 5.1, 0, 0, 0.45, 0.7, '#ffd400', 0, g);
    S.box(list, L, 0, 0.1, 2.7, 8.0, 0.12, 0.16, INK, 0, g);
    for (n = 0; n <= 8; n++) S.box(list, L, -4 + n, 0.3, 2.7, 0.08, 0.4, 0.16, INK, 0, g);
    return 6.0;
  }

  // Multiply: a matrix of blocks, rows and columns rising like a times table (height = row times column).
  function multiply(list, L, opts) {
    var g = pick(list, opts), r, c, h, col;
    plinth(list, L, opts);
    for (r = 1; r <= 5; r++) for (c = 1; c <= 5; c++) {
      h = 0.22 * r * c;
      col = r === c ? '#ffd400' : opts.colour;
      S.box(list, L, -3.6 + (c - 1) * 1.8, h / 2 + 0.05, -3.6 + (r - 1) * 1.8, 1.4, h, 1.4, col, 0, g);
    }
    return 0.22 * 25 + 0.2;
  }

  // Primes: a path of numbered stones 1 to 20; only the primes stand up as pillars, the rest lie flat.
  function primes(list, L, opts) {
    var g = pick(list, opts), n, a, top = 0;
    plinth(list, L, opts);
    for (n = 1; n <= 20; n++) {
      a = (n - 1) / 20 * Math.PI * 2;
      var x = Math.cos(a) * 3.9, z = Math.sin(a) * 3.9;
      if (PRIMES[n]) {
        var h = 1.2 + (n % 7) * 0.35;
        S.cyl(list, L, x, h / 2 + 0.05, z, 0.42, 0.42, h, opts.colour, 0, g);
        top = Math.max(top, h);
      } else {
        S.cyl(list, L, x, 0.12, z, 0.38, 0.38, 0.14, '#b7b0a6', 0, g);
      }
    }
    // a sieve floor: a small grid of flat tiles in the middle
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) S.box(list, L, -1.2 + i * 0.8, 0.08, -1.2 + j * 0.8, 0.6, 0.1, 0.6, (i + j) % 2 ? '#ffffff' : '#d7cde9', 0, g);
    return top + 0.5;
  }

  // Row-Boat: a moat round an island, a bridge across it and a boat on the water.
  function rowboat(list, L, opts) {
    var g = pick(list, opts), k, a;
    plinth(list, L, opts);
    for (k = 0; k < 28; k++) {                                              // the moat: water in a ring
      a = k / 28 * Math.PI * 2;
      S.box(list, L, Math.cos(a) * 4.2, 0.1, Math.sin(a) * 4.2, 1.0, 0.14, 1.2, WATER, -a, g);
    }
    S.cyl(list, L, 0, 0.5, 0, 2.6, 2.6, 0.9, '#9bcf7f', 0, g);             // the island
    S.box(list, L, 4.2, 0.9, 0, 1.6, 0.2, 1.6, WOOD(), 0, g);               // bridge deck over the moat (on the x axis)
    S.box(list, L, 2.4, 0.5, 0, 0.3, 1.0, 1.6, WOOD(), 0, g);
    S.box(list, L, 6.0, 0.5, 0, 0.3, 1.0, 1.6, WOOD(), 0, g);
    // the boat, out on the water
    var ba = Math.PI * 0.85;
    S.prism(list, L, [[-0.9, 0.5], [0.9, 0.5], [0.55, 0], [-0.55, 0]], 0.7, Math.cos(ba) * 4.2, 0.14, Math.sin(ba) * 4.2, opts.colour, g);
    S.cyl(list, L, Math.cos(ba) * 4.2, 1.2, Math.sin(ba) * 4.2, 0.04, 0.04, 1.2, INK, 0, g);
    S.box(list, L, Math.cos(ba) * 4.2 + 0.25, 1.4, Math.sin(ba) * 4.2, 0.7, 0.9, 0.04, '#fffdf6', 0, g);
    return 2.2;
  }
  function WOOD() { return '#8b5a2b'; }

  /* ---------- stub motifs: petrified stone, one motif per stub (each can be swapped later) ---------- */
  function stoneColour(i) { return STONES[i % STONES.length]; }

  function pillars(list, L, opts) {
    var g = 1, R = S.rnd(opts.seed), k, top = 0;
    plinth(list, L, opts);
    for (k = 0; k < 8; k++) {
      var a = k / 8 * Math.PI * 2, h = 1.0 + R() * 2.8;
      S.cyl(list, L, Math.cos(a) * 3.3, h / 2 + 0.1, Math.sin(a) * 3.3, 0.45, 0.5, h, stoneColour(k), 0, g, 1, 0.1);
      top = Math.max(top, h);
    }
    return top + 0.4;
  }
  function tiles(list, L, opts) {
    var g = 1, i, j;
    plinth(list, L, opts);
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) S.cyl(list, L, -2.1 + i * 1.4, 0.35, -2.1 + j * 1.4, 0.55, 0.55, 0.6, stoneColour(i + j), 0, g, 1, 0.1);
    return 0.7;
  }
  function steps(list, L, opts) {
    var g = 1, k;
    plinth(list, L, opts);
    for (k = 1; k <= 6; k++) S.box(list, L, -3.0 + (k - 1) * 1.1, 0.25 * k, 0, 1.0, 0.5 * k, 2.4, stoneColour(k), 0, g, 1, 0.1);
    return 3.1;
  }
  function bars(list, L, opts) {
    var g = 1, R = S.rnd(opts.seed + 7), k;
    plinth(list, L, opts);
    for (k = 0; k < 5; k++) { var h = 0.8 + R() * 2.4; S.box(list, L, -3.2 + k * 1.6, h / 2 + 0.1, 0, 1.1, h, 1.1, stoneColour(k + 2), 0, g, 1, 0.1); }
    return 3.4;
  }
  function ring(list, L, opts) {
    var g = 1, R = S.rnd(opts.seed + 3), k;
    plinth(list, L, opts);
    for (k = 0; k < 12; k++) { var a = k / 12 * Math.PI * 2, r = 0.5 + R() * 0.4; S.sph(list, L, Math.cos(a) * 3.2, r * 0.7, Math.sin(a) * 3.2, r, stoneColour(k), g, 1, 0.1); }
    return 1.5;
  }
  function pyramid(list, L, opts) {
    var g = 1, k;
    plinth(list, L, opts);
    for (k = 0; k < 4; k++) S.box(list, L, 0, 0.3 + k * 0.7, 0, 4.2 - k * 1.0, 0.7, 4.2 - k * 1.0, stoneColour(k), 0, g, 1, 0.1);
    return 3.0;
  }
  function numberline(list, L, opts) {
    var g = 1, k;
    plinth(list, L, opts);
    S.box(list, L, 0, 0.3, 0, 8.0, 0.3, 0.5, '#6c645a', 0, g, 1, 0.1);
    for (k = -4; k <= 4; k++) S.sph(list, L, k * 0.9, 0.7, 0, 0.3, stoneColour(k + 4), g, 1, 0.1);
    return 1.0;
  }

  MM.districts = {
    roman: roman, coins: coins, exponents: exponents, multiply: multiply, primes: primes, rowboat: rowboat,
    pillars: pillars, tiles: tiles, steps: steps, bars: bars, ring: ring, pyramid: pyramid, numberline: numberline
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = MM.districts;
})(typeof window !== 'undefined' ? window : globalThis);
