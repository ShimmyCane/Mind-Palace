/* Math Mansion layout: topics + adjacency -> a map. No DOM, no 3-D library; runs in Node and in the page.

   Positions are STORED in data/topics.json (x, z per topic; wing centre per strand). The page only reads them, so
   adding a topic never moves an existing one.

   solve(data): builds the first map from scratch. Each adjacency score (0 far .. 3 very close) becomes a target
     distance; SMACOF (stress majorisation, unweighted Guttman transform) fits the map to those targets; each strand is
     pulled toward its own point on a ring round the hall (its wing); then a minimum gap and the hall exclusion are
     enforced. Deterministic: fixed seed, fixed step counts.
   placeNew(data): for a topic with no position yet, the free spot nearest its wing that best matches its adjacency to the
     topics already placed. Existing positions are not touched.
   layout(data): uses stored positions; any topic without one is placed with placeNew (or solve, if none are stored).

   Output: { positions: {id:{x,z}}, wings: {strandId:{x,z,members}}, hall:{x:0,z:0}, stress, minDist, pairs }. */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};

  // Target map distance for each adjacency score 0..3 (design choice; see research/layout_options.md).
  var TARGET = [130, 100, 76, 56];
  var DEFAULTS = { minGap: 24, hallR: 34, wingR: 80, steps: 600, wingPull: 0.0, seed: 20261221 };

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function round(v) { return Math.round(v * 1000) / 1000; }
  function dist(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }
  function options(opts) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in (opts || {})) o[k] = opts[k];
    return o;
  }

  // Adjacency as a lookup: S[a][b] = score (or -1 if unknown), by topic index.
  function adjacencyIndex(data) {
    var idx = {}, n = data.topics.length, S = [], i;
    data.topics.forEach(function (t, k) { idx[t.id] = k; });
    for (i = 0; i < n; i++) S.push(new Array(n).fill(-1));
    data.adjacency.forEach(function (r) {
      var a = idx[r[0]], b = idx[r[1]];
      if (a === undefined || b === undefined) throw new Error('adjacency names an unknown topic: ' + r[0] + ' ' + r[1]);
      S[a][b] = S[b][a] = r[2];
    });
    return { idx: idx, S: S };
  }

  /* Full solve from scratch. Returns { X: [[x,z]...] in topic order, wings: {strand: [x,z]} }. */
  function solve(data, opts) {
    var o = options(opts), n = data.topics.length, A = adjacencyIndex(data), S = A.S, i, j;
    var D = [];
    for (i = 0; i < n; i++) {
      D.push(new Array(n).fill(0));
      for (j = 0; j < n; j++) {
        if (i === j) continue;
        if (S[i][j] < 0) throw new Error('no adjacency score for ' + data.topics[i].id + ' ' + data.topics[j].id);
        D[i][j] = TARGET[S[i][j]];
      }
    }
    var rnd = rng(o.seed), X = [];
    for (i = 0; i < n; i++) { var ang = rnd() * 2 * Math.PI, r = 8 * Math.sqrt(rnd()); X.push([r * Math.cos(ang), r * Math.sin(ang)]); }

    function smacofStep() {
      var Y = [];
      for (var a = 0; a < n; a++) {
        var sx = 0, sy = 0;
        for (var b = 0; b < n; b++) {
          if (a === b) continue;
          var d = dist(X[a], X[b]), w = d > 1e-9 ? D[a][b] / d : 0;
          sx += X[b][0] + w * (X[a][0] - X[b][0]);
          sy += X[b][1] + w * (X[a][1] - X[b][1]);
        }
        Y.push([sx / (n - 1), sy / (n - 1)]);
      }
      X = Y;
    }
    var strands = [], byStrand = {};
    data.topics.forEach(function (t, k) { if (!byStrand[t.strand]) { byStrand[t.strand] = []; strands.push(t.strand); } byStrand[t.strand].push(k); });
    function centroid(list) { var cx = 0, cy = 0; list.forEach(function (k) { cx += X[k][0]; cy += X[k][1]; }); return [cx / list.length, cy / list.length]; }

    for (var s1 = 0; s1 < Math.floor(o.steps / 2); s1++) smacofStep();
    var order = strands.map(function (sid) { var c = centroid(byStrand[sid]); return { sid: sid, ang: Math.atan2(c[1], c[0]) }; });
    order.sort(function (p, q) { return p.ang - q.ang; });
    var wings = {};
    order.forEach(function (ob, k) {
      var a = order[0].ang + 2 * Math.PI * k / order.length;
      wings[ob.sid] = [round(o.wingR * Math.cos(a)), round(o.wingR * Math.sin(a))];
    });
    for (var s2 = Math.floor(o.steps / 2); s2 < o.steps; s2++) {
      smacofStep();
      strands.forEach(function (sid) {
        var c = centroid(byStrand[sid]), W = wings[sid];
        byStrand[sid].forEach(function (k) { X[k][0] += o.wingPull * (W[0] - c[0]); X[k][1] += o.wingPull * (W[1] - c[1]); });
      });
    }
    pushApart(X, o);
    return { X: X.map(function (p) { return [round(p[0]), round(p[1])]; }), wings: wings };
  }

  // Minimum gap between landmarks, and the hall exclusion. Several passes so the pushes settle.
  function pushApart(X, o) {
    var n = X.length, i, j;
    for (var pass = 0; pass < 300; pass++) {
      var moved = false;
      for (i = 0; i < n; i++) {
        var h = Math.hypot(X[i][0], X[i][1]);
        if (h < o.hallR) { if (h < 1e-9) X[i][0] = o.hallR; else { var f = o.hallR / h; X[i][0] *= f; X[i][1] *= f; } moved = true; }
        for (j = i + 1; j < n; j++) {
          var d = dist(X[i], X[j]);
          if (d < o.minGap) {
            var ux = d > 1e-9 ? (X[j][0] - X[i][0]) / d : 1, uy = d > 1e-9 ? (X[j][1] - X[i][1]) / d : 0, push = (o.minGap - d) / 2 + 1e-4;
            X[i][0] -= ux * push; X[i][1] -= uy * push; X[j][0] += ux * push; X[j][1] += uy * push; moved = true;
          }
        }
      }
      if (!moved) break;
    }
  }

  /* Places ONE topic (index k) into free space: the candidate nearest its wing that matches its adjacency to the placed topics
     and keeps the minimum gap and the hall clear. Deterministic (fixed scan order). Returns [x, z]. */
  function placeOne(data, k, pos, centres, o, A) {
    var t = data.topics[k], W = centres[t.strand];
    if (!W) throw new Error('no wing for strand ' + t.strand);
    var best = null, bestCost = Infinity, placed = [];
    data.topics.forEach(function (u, m) { if (m !== k && pos[u.id]) placed.push({ m: m, p: [pos[u.id].x, pos[u.id].z] }); });
    // the whole grounds are searched; the wing centre only biases the choice, so a full wing spills into free land
    for (var gx = -60; gx <= 60; gx += 1.2) for (var gz = -60; gz <= 60; gz += 1.2) {
      var p = [gx, gz], ok = Math.hypot(p[0], p[1]) >= o.hallR;
      for (var q = 0; ok && q < placed.length; q++) if (dist(p, placed[q].p) < o.minGap) ok = false;
      if (!ok) continue;
      var cost = 0.02 * dist(p, W) * dist(p, W);
      placed.forEach(function (u) {
        var s = A.S[k][u.m];
        if (s >= 0) { var e = dist(p, u.p) - TARGET[s]; cost += e * e; }
      });
      if (cost < bestCost - 1e-9) { bestCost = cost; best = p; }
    }
    if (!best) throw new Error('no free space near the wing of ' + t.id);
    return [round(best[0]), round(best[1])];
  }

  function summarise(data, pos, wings) {
    var topics = data.topics, n = topics.length, minD = Infinity, num = 0, den = 0, pairs = {}, i, j;
    var A = adjacencyIndex(data);
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var a = pos[topics[i].id], b = pos[topics[j].id], d = dist([a.x, a.z], [b.x, b.z]);
      pairs[topics[i].id + '|' + topics[j].id] = round(d); minD = Math.min(minD, d);
      var s = A.S[i][j]; if (s >= 0) { num += Math.pow(d - TARGET[s], 2); den += TARGET[s] * TARGET[s]; }
    }
    var wingOut = {};
    data.strands.forEach(function (sg) {
      var W = wings[sg.id];
      wingOut[sg.id] = { x: W[0], z: W[1], members: topics.filter(function (t) { return t.strand === sg.id; }).map(function (t) { return t.id; }) };
    });
    return { positions: pos, wings: wingOut, hall: { x: 0, z: 0 }, stress: den ? Math.sqrt(num / den) : 0, minDist: round(minD), pairs: pairs };
  }

  /* layout(data, opts): stored positions are used as they are. Topics without a stored position are placed in free space
     (or, if nothing is stored yet, the whole map is solved). */
  function layout(data, opts) {
    var o = options(opts), topics = data.topics, pos = {}, missing = [], i;
    topics.forEach(function (t) { if (typeof t.x === 'number' && typeof t.z === 'number') pos[t.id] = { x: t.x, z: t.z }; else missing.push(t); });
    var wings;
    if (missing.length === topics.length) {
      var s = solve(data, o);
      topics.forEach(function (t, k) { pos[t.id] = { x: s.X[k][0], z: s.X[k][1] }; });
      wings = s.wings;
    } else {
      wings = {};
      data.strands.forEach(function (sg) { if (!sg.wing) throw new Error('strand has no wing position: ' + sg.id); wings[sg.id] = [sg.wing.x, sg.wing.z]; });
      var A = adjacencyIndex(data);
      topics.forEach(function (t, k) {
        if (pos[t.id]) return;
        var p = placeOne(data, k, pos, wings, o, A);
        pos[t.id] = { x: p[0], z: p[1] };
      });
    }
    return summarise(data, pos, wings);
  }

  MM.layout = { layout: layout, solve: solve, placeOne: placeOne, TARGET: TARGET, DEFAULTS: DEFAULTS, adjacencyIndex: adjacencyIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = MM.layout;
})(typeof window !== 'undefined' ? window : globalThis);
