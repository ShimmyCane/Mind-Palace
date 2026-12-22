/* Math Mansion terrain: ONE height function, terrain(x, z) -> y. Everything on the map sits on it: the grounds, the hall,
   the districts, the paths, the labels and the camera target. Layout distances are measured on the map plane (x, z) only.

   TO CHANGE THE TERRAIN: edit the HILLS list below (soft bumps: [x, z, radius, height]), or set FLAT = true for a flat map.
   Hollows (for water, such as the moat) are passed in by the scene builder (js/mansion.js) from the topic positions.
   The hall stands on a flat pad: the height fades to zero around the centre, so the mansion never floats or sinks. */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};

  var FLAT = false;                                                   // set true for a flat map
  var HILLS = [                                                       // [x, z, radius, height] of soft hills
    [-46, -44, 22, 3.6], [34, -34, 20, 3.0], [44, 34, 24, 3.4],
    [-6, 64, 22, 2.6], [58, 60, 18, 2.2], [-62, 20, 18, 2.4], [6, -58, 20, 2.8]
  ];
  var PAD_IN = 22, PAD_OUT = 34;                                      // flat pad under the hall: no relief inside PAD_IN

  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  // hollows: [x, z, radius, depth], e.g. a moat basin under the Row-Boat district
  function make(opts) {
    opts = opts || {};
    var hollows = opts.hollows || [];
    return function height(x, z) {
      if (FLAT || opts.flat) return 0;
      var h = 0, i;
      for (i = 0; i < HILLS.length; i++) {
        var H = HILLS[i], d2 = ((x - H[0]) * (x - H[0]) + (z - H[1]) * (z - H[1])) / (H[2] * H[2]);
        h += H[3] * Math.exp(-d2 * 1.5);
      }
      for (i = 0; i < hollows.length; i++) {
        var W = hollows[i], e2 = ((x - W[0]) * (x - W[0]) + (z - W[1]) * (z - W[1])) / (W[2] * W[2]);
        h -= W[3] * Math.exp(-e2 * 1.5);
      }
      var r = Math.hypot(x, z);
      return h * smooth(PAD_IN, PAD_OUT, r);
    };
  }

  MM.terrain = { make: make, HILLS: HILLS, FLAT: FLAT };
  if (typeof module !== 'undefined' && module.exports) module.exports = MM.terrain;
})(typeof window !== 'undefined' ? window : globalThis);
