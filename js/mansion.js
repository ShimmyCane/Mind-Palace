/* Mind Palace: the Math Mansion as a place inside a palace: a world, a room for each maths strand, a memory for each topic.
   The topics are read from mansion/js/topics_data.js (made from mansion/data/topics.json), so there is one list, not two.
   No DOM and no 3-D library here. Each palace gets its own copy, which its owner can move, add to and practise. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var MP = root.MP = root.MP || {};

  // Where each strand's room stands, in degrees round the plaza from the front. The mansion building is at 180.
  var ANGLES = [26, 334, 77, 283, 129, 231], RING = 22, SIZE = 33.4;
  var ROOM_STYLE = { number: 'sand', measurement: 'sky', geometry: 'peach', algebra: 'lilac', data: 'meadow', reasoning: 'night' };
  // Which object stands for each topic. A topic not listed here is a star.
  var LOOK = { roman: 'crown', coins: 'chest', exponents: 'rocket', multiply: 'gear', primes: 'lamp', rowboat: 'boat', fractions: 'apple', placevalue: 'book',
    shapes: 'house', measurement: 'desk', time: 'clock', patterns: 'note', data: 'mountain', counting: 'drum', addition: 'tree', subtraction: 'cup',
    division: 'heart', factors: 'key', negative: 'fish', percentages: 'globe', symmetry: 'flower', coordinates: 'telescope', area: 'castle', volume: 'robot', probability: 'planet' };

  function source() { return root.MM_DATA || null; }
  function topic(id) { var s = source(); return (s && s.topics.filter(function (t) { return t.id === id; })[0]) || null; }
  function has(d) { return !!d && d.worlds.some(function (w) { return w.landmark === 'mansion'; }); }
  /* The page a topic opens, seen from the folder the palace pages are in; null when it is not built. */
  function linkOf(t) { return t.link ? t.link : t.page ? 'mansion/' + t.page : null; }

  /* A spot for a new world that does not sit on any world already there. */
  function freeGround(d) {
    var M = MP.Model, others = d.worlds.map(function (w) {
      var p = w.transform.position, r = 12;
      d.places.forEach(function (q) {
        if (q.parent_id !== w.id) return;
        var c = q.transform.position, count = d.nodes.filter(function (n) { return n.place_id === q.id; }).length;
        r = Math.max(r, Math.hypot(c[0] - p[0], c[2] - p[2]) + M.TIERS[M.tierFor(count)].half * 1.45 + 1.5);
      });
      return { p: p, r: r };
    });
    if (!others.length) return { pos: [0, 0, 0], yaw: 0 };
    for (var ring = 60; ring < 2000; ring += 8) {
      for (var i = 0; i < 24; i++) {
        var a = Math.PI + i * Math.PI / 12, x = Math.round(Math.cos(a) * ring), z = Math.round(Math.sin(a) * ring);
        if (others.every(function (o) { return Math.hypot(x - o.p[0], z - o.p[2]) >= o.r + SIZE + 5; })) {
          // The building stands on the far side from the nearest world, so the bridge does not run through it.
          var near = others.slice().sort(function (m, n) { return Math.hypot(x - m.p[0], z - m.p[2]) - Math.hypot(x - n.p[0], z - n.p[2]); })[0];
          return { pos: [x, 2, z], yaw: Math.round(Math.atan2(near.p[0] - x, near.p[2] - z) * 1000) / 1000 };
        }
      }
    }
    return { pos: [2000, 0, 0], yaw: 0 };
  }

  /* Add the mansion to a palace object. Does nothing (and returns null) when it is already there. */
  function addTo(d) {
    var M = MP.Model, s = source(); if (!s || has(d)) return null;
    var used = {}; [d.worlds, d.places, d.nodes, d.assets].forEach(function (list) { list.forEach(function (x) { used[x.id] = true; }); });
    function id(want) { if (used[want]) want = M.uid(want); used[want] = true; return want; }
    var at = freeGround(d), stamp = new Date().toISOString();
    var w = { id: id('w_mansion'), name: 'Math Mansion', style: 'candy', landmark: 'mansion', yaw: at.yaw, transform: { position: at.pos }, created_at: stamp };
    d.worlds.push(w);
    var strands = s.strands.filter(function (st) { return s.topics.some(function (t) { return t.strand === st.id; }); });
    strands.forEach(function (st, i) {
      var a = at.yaw + ANGLES[i % ANGLES.length] * Math.PI / 180, r = RING + 16 * Math.floor(i / ANGLES.length);
      var p = { id: id('p_mm_' + st.id), name: st.name, type: 'room', parent_id: w.id, style: ROOM_STYLE[st.id] || 'sand', created_at: stamp,
        transform: { position: [Math.round((at.pos[0] + Math.sin(a) * r) * 10) / 10, at.pos[1], Math.round((at.pos[2] + Math.cos(a) * r) * 10) / 10], rotation: [0, 0, 0], scale: [1, 1, 1] } };
      d.places.push(p);
      var topics = s.topics.filter(function (t) { return t.strand === st.id; }), slots = M.slotList(M.TIERS[M.tierFor(topics.length)].half);
      topics.forEach(function (t, k) {
        var asset = { id: id('a_mm_' + t.id), type: 'object', representation: 'procedural', kind: LOOK[t.id] || 'star', glyph: '',
          color: t.status === 'live' ? t.colour : '#aeb4c6', description: '' };
        d.assets.push(asset);
        d.nodes.push({ id: id('n_mm_' + t.id), type: 'concept', topic: t.id, title: t.name, description: t.blurb || '', tags: [st.name.toLowerCase()],
          question: '', answer: '', parent_id: w.id, place_id: p.id, asset_id: asset.id, transform: { position: slots[k % slots.length].slice() },
          created_at: stamp, updated_at: stamp });
      });
    });
    return w;
  }
  function newPalace() { var d = MP.Model.empty(); addTo(d); return d; }

  /* The lines a topic's card carries. Text only; the page puts it in the card. */
  function cardHTML(node) {
    var t = node && node.topic && topic(node.topic);
    if (!t) return node && node.link ? '<p><a class="btn sun wide topicLink" href="' + MP.esc(node.link) + '" target="_blank" rel="noopener">▶ Open</a></p>' : '';
    var href = linkOf(t);
    return href ? '<p><a class="btn sun wide topicLink" href="' + MP.esc(href) + '" target="_blank" rel="noopener">▶ Open ' + MP.esc(t.name) + '</a></p>'
      : '<p class="notBuilt">🚧 This topic is not built yet.</p>';
  }

  MP.Mansion = { addTo: addTo, freeGround: freeGround, has: has, topic: topic, newPalace: newPalace, cardHTML: cardHTML, linkOf: linkOf };
})();
