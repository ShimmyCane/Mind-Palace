/* Mind Palace: buildings that stand as a world's landmark, as plain shape lists. No DOM and no 3-D library.
   Both web renderers (scene.js, view.js) draw these, and tools/export_godot_data.js copies them for Godot.
   Each part: { t: 'box'|'cyl'|'sph'|'prism', c: colour, p: [x, y, z], and its sizes }. The front faces +z.
   distance: how far behind the plaza it stands. clear: keep trees and the like this far from its middle. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var MP = root.MP = root.MP || {};

  function box(c, size, p) { return { t: 'box', c: c, size: size, p: p }; }
  function cyl(c, rt, rb, h, p) { return { t: 'cyl', c: c, rt: rt, rb: rb, h: h, p: p }; }
  function sph(c, r, p) { return { t: 'sph', c: c, r: r, p: p }; }
  function roof(c, half, high, depth, p) { return { t: 'prism', c: c, pts: [[-half, 0], [half, 0], [0, high]], depth: depth, p: p }; }

  var STONE = '#cbc4b4', WALL = '#ffe2a8', WING = '#fff0cf', ROOF = '#d9534f', GLASS = '#7fb8e6', WOOD = '#8b5a2b', GOLD = '#f2c14e';
  var parts = [
    box(STONE, [11.4, 0.4, 4.6], [0, 0.2, 0]), box(STONE, [3.2, 0.2, 1], [0, 0.1, 2.8]),
    box(WALL, [6, 3.4, 3], [0, 2.1, 0]), box(WING, [2.6, 2.6, 2.8], [-4.1, 1.7, 0]), box(WING, [2.6, 2.6, 2.8], [4.1, 1.7, 0]),
    roof(ROOF, 3.3, 1.7, 3.4, [0, 3.8, 0]), roof(ROOF, 1.55, 1.2, 3.2, [-4.1, 3, 0]), roof(ROOF, 1.55, 1.2, 3.2, [4.1, 3, 0]),
    box(WING, [1.9, 6.2, 1.8], [0, 3.5, 0.9]), cyl(ROOF, 0, 1.6, 2, [0, 7.6, 0.9]),
    box(GOLD, [1, 0.28, 0.12], [0, 5.4, 1.86]), box(GOLD, [0.28, 1, 0.12], [0, 5.4, 1.86]),          // a gold plus sign on the tower
    box(WOOD, [1.2, 1.8, 0.16], [0, 1.3, 1.84]), sph(GOLD, 0.1, [0.35, 1.3, 1.98]),
    cyl('#4a4860', 0.05, 0.05, 1.3, [0, 9.2, 0.9]), box(GOLD, [0.9, 0.5, 0.05], [0.47, 9.55, 0.9]),
    cyl(STONE, 0.22, 0.26, 2.2, [-1.2, 1.5, 2]), cyl(STONE, 0.22, 0.26, 2.2, [1.2, 1.5, 2]), sph(GOLD, 0.3, [-1.2, 2.85, 2]), sph(GOLD, 0.3, [1.2, 2.85, 2])
  ];
  [-2.1, 2.1].forEach(function (x) { [1.5, 2.9].forEach(function (y) { parts.push(box(GLASS, [0.8, 0.85, 0.12], [x, y, 1.53])); }); });
  [-4.7, -3.5, 3.5, 4.7].forEach(function (x) { parts.push(box(GLASS, [0.6, 0.9, 0.12], [x, 1.6, 1.43])); });

  MP.Landmarks = { mansion: { distance: 11, clear: 9, parts: parts } };
})();
