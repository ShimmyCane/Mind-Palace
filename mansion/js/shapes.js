/* Math Mansion shape helpers: small functions that write simple shapes (box, cylinder, sphere, prism, flat disc) into a
   list, in a local frame. No DOM, no 3-D library. Used by js/districts.js and js/mansion.js.

   A frame is L = {x, z, rot}: the local origin on the ground and the turn (about the vertical axis) of the local x axis.
   Local offsets (ox, oy, oz) are turned by L.rot and scaled by the current size SC, so a district can be built at one
   size and the whole district rescaled by changing SC. Shapes come out as { t, ..., xf: {b, o}, color, group, detail, fuzz }. */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};
  var SC = 1;

  // y is the ground height under the frame (from js/terrain.js); parts are lifted by it
  function frame(x, z, rot, y) { return { x: x, z: z, rot: rot || 0, y: y || 0 }; }
  function scale(k) { SC = k; }
  function place(L, ox, oy, oz, yaw) {
    var c = Math.cos(L.rot), s = Math.sin(L.rot);
    return { o: [L.x + SC * (c * ox + s * oz), (L.y || 0) + SC * oy, L.z + SC * (-s * ox + c * oz)], yaw: L.rot + (yaw || 0) };
  }
  function basis(yaw) { var c = Math.cos(yaw), s = Math.sin(yaw); return [c, 0, -s, 0, 1, 0, s, 0, c]; }
  function push(list, p, shape, color, group, detail, fuzz) {
    shape.color = color; shape.group = group || 0; shape.detail = detail || 1; shape.fuzz = fuzz || 0;
    shape.xf = { b: basis(p.yaw), o: p.o };
    list.push(shape);
    return shape;
  }
  // every helper takes (list, L, ox, oy, oz, ..., color, yaw, group, detail, fuzz); yaw turns the shape about its own centre
  function box(list, L, ox, oy, oz, w, h, d, color, yaw, group, detail, fuzz) {
    return push(list, place(L, ox, oy, oz, yaw), { t: 'box', size: [w * SC, h * SC, d * SC] }, color, group, detail, fuzz);
  }
  function cyl(list, L, ox, oy, oz, rt, rb, h, color, yaw, group, detail, fuzz) {
    return push(list, place(L, ox, oy, oz, yaw), { t: 'cyl', rt: rt * SC, rb: rb * SC, h: h * SC }, color, group, detail, fuzz);
  }
  function sph(list, L, ox, oy, oz, r, color, group, detail, fuzz) {
    return push(list, place(L, ox, oy, oz, 0), { t: 'sph', r: r * SC }, color, group, detail, fuzz);
  }
  function prism(list, L, pts, depth, ox, oy, oz, color, group, detail, fuzz) {
    return push(list, place(L, ox, oy, oz, 0), { t: 'prism', pts: pts.map(function (q) { return [q[0] * SC, q[1] * SC]; }), depth: depth * SC }, color, group, detail, fuzz);
  }
  function disc(list, L, ox, oy, oz, r, color, group, detail, fuzz) {
    return push(list, place(L, ox, oy, oz, 0), { t: 'disc', r: r * SC }, color, group, detail, fuzz);
  }
  // seeded random, so the same district always looks the same
  function rnd(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  MM.shapes = { frame: frame, scale: scale, box: box, cyl: cyl, sph: sph, prism: prism, disc: disc, rnd: rnd, place: place };
  if (typeof module !== 'undefined' && module.exports) module.exports = MM.shapes;
})(typeof window !== 'undefined' ? window : globalThis);
