/* Math Mansion scene. No DOM, no 3-D library (runs in Node too).
   Two outputs:
   - shapes: the hall, the districts and the stubs, as splats (js/gauss.js). Everything stands on the terrain.
   - mesh: the ground and the paths, as solid triangles (js/terrainview.js draws it before the splats).
   The terrain height comes from js/terrain.js (the one place to change the ground). Layout distances are on the map plane.
   Coordinates: x and z on the map, y up; 1 unit is about a metre. */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};
  var S = MM.shapes, D = MM.districts, T = MM.terrain;
  var CREAM = '#fff3d6', STONE = '#e9e4d8', ROOF = '#d9423a', BLUE = '#3a86ff';
  var GRASS = [0.74, 0.86, 0.62], GRASS_HI = [0.80, 0.90, 0.68], WATER = [0.56, 0.76, 0.88], PATH = [0.95, 0.93, 0.86];
  var MARGIN = 22, CELL = 2.0;
  var DISTRICT_SCALE = 1.5;                                                 // size of every district (the hall stays the largest)

  function hall(list, L) {
    S.box(list, L, 0, 5.0, 0, 20, 10, 12, CREAM);                                        // main block
    S.prism(list, L, [[-10.6, 0], [10.6, 0], [0, 5.2]], 12.6, 0, 10, 0, ROOF);          // main roof (gable)
    [-14.5, 14.5].forEach(function (x) {                                                 // two wings
      S.box(list, L, x, 3.4, 0, 8, 6.8, 10, CREAM);
      S.prism(list, L, [[-4.8, 0], [4.8, 0], [0, 3.4]], 10.6, x, 6.8, 0, ROOF);
    });
    S.box(list, L, 0, 12.5, 0, 6, 5, 6, CREAM);                                          // central tower
    S.cyl(list, L, 0, 16.0, 0, 0, 3.6, 3.6, BLUE);
    [[-10.5, -6.5], [10.5, -6.5], [-10.5, 6.5], [10.5, 6.5]].forEach(function (c) {      // corner towers
      S.cyl(list, L, c[0], 7.5, c[1], 2.0, 2.0, 15, CREAM);
      S.cyl(list, L, c[0], 15.6, c[1], 0, 2.6, 3.0, BLUE);
    });
    S.box(list, L, 0, 2.0, 6.1, 2.8, 4.0, 0.3, BLUE);                                    // front door
    [-7, -3.5, 3.5, 7].forEach(function (x) { S.box(list, L, x, 6.8, 6.1, 1.4, 2.0, 0.2, '#33415c'); });   // windows
    [-2.2, 2.2].forEach(function (x) { S.cyl(list, L, x, 2.8, 7.4, 0.4, 0.4, 5.6, STONE); });               // columns
  }

  // bounding box of the topics, always including the hall at the centre
  function bounds(data, lay) {
    var b = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
    data.topics.forEach(function (t) { var p = lay.positions[t.id]; b.minX = Math.min(b.minX, p.x); b.maxX = Math.max(b.maxX, p.x); b.minZ = Math.min(b.minZ, p.z); b.maxZ = Math.max(b.maxZ, p.z); });
    b.cx = (b.minX + b.maxX) / 2; b.cz = (b.minZ + b.maxZ) / 2;
    b.radius = Math.hypot(b.maxX - b.minX, b.maxZ - b.minZ) / 2;
    return b;
  }

  // the ground mesh: a grid over the bounding box plus a margin, coloured by height (a moat reads as water)
  function groundMesh(height, b, m) {
    var x0 = b.minX - MARGIN, x1 = b.maxX + MARGIN, z0 = b.minZ - MARGIN, z1 = b.maxZ + MARGIN;
    var nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), i, j, k;
    var H = new Float32Array((nx + 1) * (nz + 1));
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) H[j * (nx + 1) + i] = height(x0 + i * CELL, z0 + j * CELL);
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) {
      var x = x0 + i * CELL, z = z0 + j * CELL, h = H[j * (nx + 1) + i];
      var hl = H[j * (nx + 1) + Math.max(0, i - 1)], hr = H[j * (nx + 1) + Math.min(nx, i + 1)];
      var hd = H[Math.max(0, j - 1) * (nx + 1) + i], hu = H[Math.min(nz, j + 1) * (nx + 1) + i];
      var dx = (hr - hl) / (2 * CELL), dz = (hu - hd) / (2 * CELL), nl = Math.hypot(dx, 1, dz);
      m.pos.push(x, h, z); m.nrm.push(-dx / nl, 1 / nl, -dz / nl);
      var c = h < -0.3 ? WATER : GRASS;
      var hi = Math.min(1, Math.max(0, (h - 0.6) / 1.6));
      m.col.push(c[0] + (GRASS_HI[0] - c[0]) * hi, c[1] + (GRASS_HI[1] - c[1]) * hi, c[2] + (GRASS_HI[2] - c[2]) * hi);
    }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var a = j * (nx + 1) + i, bq = a + 1, c2 = a + nx + 1, d = c2 + 1;
      m.idx.push(a, c2, bq, bq, c2, d);
    }
  }

  // a path: a smooth ribbon that lies on the terrain, one quad per sample
  function pathRibbon(height, m, a, b, width) {
    var dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, px = -uz, pz = ux;
    var from = 6, to = len - 6; if (to <= from) return;
    var n = Math.max(2, Math.ceil((to - from) / 2)), base = m.pos.length / 3;
    for (var k = 0; k <= n; k++) {
      var t = from + (to - from) * k / n, mx = a.x + ux * t, mz = a.z + uz * t;
      var lx = mx + px * width / 2, lz = mz + pz * width / 2, rx = mx - px * width / 2, rz = mz - pz * width / 2;
      m.pos.push(lx, height(lx, lz) + 0.08, lz, rx, height(rx, rz) + 0.08, rz);
      m.nrm.push(0, 1, 0, 0, 1, 0);
      m.col.push(PATH[0], PATH[1], PATH[2], PATH[0], PATH[1], PATH[2]);
      if (k > 0) { var p0 = base + (k - 1) * 2; m.idx.push(p0, p0 + 2, p0 + 1, p0 + 1, p0 + 2, p0 + 3); }
    }
  }

  /* data: the topics file (positions per topic); lay: output of MM.layout.layout(data). */
  function build(data, lay) {
    var shapes = [], labels = {}, reach = 0;
    data.topics.forEach(function (t) { var p = lay.positions[t.id]; reach = Math.max(reach, Math.hypot(p.x, p.z)); });
    var b = bounds(data, lay);
    var rowboat = lay.positions.rowboat;
    var hollows = rowboat ? [[rowboat.x, rowboat.z, 9, 1.3]] : [];
    var height = T.make({ hollows: hollows });

    var m = { pos: [], nrm: [], col: [], idx: [] };
    groundMesh(height, b, m);
    data.adjacency.forEach(function (r) { if (r[2] >= 3) pathRibbon(height, m, lay.positions[r[0]], lay.positions[r[1]], 1.4); });
    m.pos = new Float32Array(m.pos); m.nrm = new Float32Array(m.nrm); m.col = new Float32Array(m.col); m.idx = new Uint32Array(m.idx);

    hall(shapes, S.frame(0, 0, 0, height(0, 0)));
    data.topics.forEach(function (t, k) {
      var p = lay.positions[t.id];
      var L = S.frame(p.x, p.z, Math.atan2(-p.z, p.x), height(p.x, p.z));          // the district faces outward
      var fn = D[t.district] || D.ring;
      var from = shapes.length;
      S.scale(DISTRICT_SCALE);                                               // districts are read at the far view: built larger than the 1-unit kit
      var top = fn(shapes, L, { colour: t.colour, seed: 1000 + k * 37, group: t.status === 'stub' ? 1 : 0 });
      S.scale(1);
      labels[t.id] = { x: p.x, y: height(p.x, p.z) + top * DISTRICT_SCALE + 4, z: p.z, icon: t.icon || 'stone', stub: t.status === 'stub' };
      for (var q = from; q < shapes.length; q++) shapes[q].group = t.status === 'stub' ? 1 : 0;
    });

    return { shapes: shapes, labels: labels, reach: reach, bounds: b, height: height, mesh: m };
  }

  MM.mansion = { build: build, bounds: bounds };
  if (typeof module !== 'undefined' && module.exports) module.exports = MM.mansion;
})(typeof window !== 'undefined' ? window : globalThis);
