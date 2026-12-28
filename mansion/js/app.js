/* Math Mansion page: camera, input, icon badges, the topic icon row, the topic card (names only here), search, the settings kit.
   Reads window.MM_DATA (js/topics_data.js, with the stored positions), builds the scene (js/mansion.js with js/districts.js and
   js/shapes.js) and renders it with the splat renderer (js/splatview.js; shapes via js/gauss.js). No student data is stored or uploaded. */
(function () {
  'use strict';
  var MM = window.MM, MP = window.MP, data = window.MM_DATA;
  var VERSION = '0.2.1', DATE = '2026-12-28';
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $('view'), stage = $('stage'), badgeBox = $('badges'), card = $('card');
  var lay = MM.layout.layout(data, {});
  var scene = MM.mansion.build(data, lay);
  var topicById = {}; data.topics.forEach(function (t) { topicById[t.id] = t; });
  var strandName = {}; data.strands.forEach(function (s) { strandName[s.id] = s.name; });

  /* ---------- icons: one glyph per landmark kind (no words on the map) ---------- */
  var GLYPH = {
    column: '<rect x="8" y="3" width="8" height="2.5"/><rect x="10" y="5.5" width="4" height="13"/><rect x="7" y="18.5" width="10" height="2.5"/><rect x="8" y="9" width="2" height="4"/><rect x="11" y="8" width="2" height="5"/><rect x="14" y="9" width="2" height="3"/>',
    stack: '<ellipse cx="12" cy="6" rx="7" ry="2.2"/><ellipse cx="12" cy="11" rx="7" ry="2.2"/><ellipse cx="12" cy="16" rx="7" ry="2.2"/><rect x="5" y="6" width="14" height="10"/>',
    tower: '<polygon points="12,2 15,7 9,7"/><rect x="9" y="7" width="6" height="12"/><rect x="4" y="19" width="16" height="2"/>',
    grid: '<circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    lighthouse: '<circle cx="12" cy="5" r="2.6"/><polygon points="9,8 15,8 16.5,20 7.5,20"/><rect x="5" y="20" width="14" height="2"/>',
    boat: '<polygon points="12,3 12,15 5,15"/><path d="M3 17 L21 17 L18 21 L6 21 Z"/>',
    stone: '<path d="M4 17 C3 11 7 7 11 7 C15 6 19 9 20 14 C21 18 18 20 12 20 C7 20 4 19 4 17 Z"/>',
    pie: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12 L12 3 A9 9 0 0 1 20 16 Z"/>',
    blocks: '<rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/><rect x="8.5" y="4" width="7" height="7"/>',
    triangle: '<polygon points="12,4 21,20 3,20"/>',
    ruler: '<rect x="2" y="9" width="20" height="6"/><rect x="5" y="9" width="1.5" height="3"/><rect x="9" y="9" width="1.5" height="4"/><rect x="13" y="9" width="1.5" height="3"/><rect x="17" y="9" width="1.5" height="4"/>',
    clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7 L12 12 L16 14" stroke="currentColor" stroke-width="2.4" fill="none"/>',
    wave: '<path d="M1 12 Q4.5 5 8 12 T15 12 T22 12" stroke="currentColor" stroke-width="2.4" fill="none"/>',
    bars: '<rect x="3" y="12" width="4" height="9"/><rect x="10" y="7" width="4" height="14"/><rect x="17" y="3" width="4" height="18"/>',
    tally: '<rect x="4" y="5" width="2.4" height="14"/><rect x="8" y="5" width="2.4" height="14"/><rect x="12" y="5" width="2.4" height="14"/><rect x="16" y="5" width="2.4" height="14"/><path d="M2.5 15 L20 8" stroke="currentColor" stroke-width="2.4"/>',
    plus: '<rect x="10" y="4" width="4" height="16"/><rect x="4" y="10" width="16" height="4"/>',
    minus: '<rect x="4" y="10" width="16" height="4"/>',
    divide: '<rect x="4" y="10.5" width="16" height="3"/><circle cx="12" cy="5.5" r="2"/><circle cx="12" cy="18.5" r="2"/>',
    tree: '<circle cx="12" cy="5" r="3"/><circle cx="7" cy="14" r="3"/><circle cx="17" cy="14" r="3"/><rect x="11" y="8" width="2" height="5"/>',
    neg: '<rect x="3" y="11" width="18" height="2"/><circle cx="8" cy="12" r="2.5"/><circle cx="16" cy="12" r="2.5" opacity="0.4"/>',
    percent: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/><path d="M19 4 L5 20" stroke="currentColor" stroke-width="2.4"/>',
    mirror: '<polygon points="4,6 10,18 4,18"/><polygon points="20,6 14,18 20,18" opacity=".5"/><path d="M12 3 V21" stroke="currentColor" stroke-width="1.6"/>',
    axes: '<path d="M4 4 V20 H20" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="14" cy="10" r="2.6"/>',
    square: '<rect x="4" y="4" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="8" y="8" width="8" height="8"/>',
    cube: '<polygon points="12,3 20,7 12,11 4,7"/><polygon points="4,7 12,11 12,21 4,17" opacity=".7"/><polygon points="12,11 20,7 20,17 12,21" opacity=".45"/>',
    die: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="8" cy="8" r="1.8"/><circle cx="16" cy="16" r="1.8"/><circle cx="12" cy="12" r="1.8"/>'
  };
  function glyph(kind) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + (GLYPH[kind] || GLYPH.stone) + '</svg>'; }

  /* ---------- camera ---------- */
  // HOME: the whole grounds, with margin
  // HOME fits the topics' bounding box (the grounds fill the screen)
  var HOME = { tx: scene.bounds.cx, tz: scene.bounds.cz, yaw: 0.5, pitch: 1.2, dist: scene.bounds.radius * 2.3 };
  var cam = { tx: HOME.tx, tz: HOME.tz, yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist };
  var fly = null, dirty = true, showStubs = true, selected = null;
  var CAM_MIN = 6, CAM_MAX = scene.bounds.radius * 5, PITCH_MIN = 0.15, PITCH_MAX = 1.45;

  function eye() {
    var cp = Math.cos(cam.pitch);
    var ty = scene.height(cam.tx, cam.tz);
    return [cam.tx + cam.dist * cp * Math.sin(cam.yaw), ty + cam.dist * Math.sin(cam.pitch), cam.tz + cam.dist * cp * Math.cos(cam.yaw)];
  }
  function clampCam() {
    cam.dist = Math.min(CAM_MAX, Math.max(CAM_MIN, cam.dist));
    cam.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, cam.pitch));
    var lim = scene.bounds.radius * 1.5 + 40; cam.tx = Math.max(-lim, Math.min(lim, cam.tx)); cam.tz = Math.max(-lim, Math.min(lim, cam.tz));
  }
  function stopFly() { fly = null; }
  function flyTo(to, ms) {
    fly = { from: { tx: cam.tx, tz: cam.tz, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }, to: to, t0: performance.now(), dur: ms == null ? 900 : ms };
    if (fly.dur <= 0) { applyFly(1); fly = null; }
    dirty = true;
  }
  function applyFly(k) {
    var a = fly.from, b = fly.to, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    var dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    cam.tx = a.tx + (b.tx - a.tx) * e; cam.tz = a.tz + (b.tz - a.tz) * e;
    cam.yaw = a.yaw + dy * e; cam.pitch = a.pitch + (b.pitch - a.pitch) * e;
    cam.dist = a.dist + (b.dist - a.dist) * e;
  }

  /* ---------- scene and splats ---------- */
  var ready = false, glOK = false;
  function hideStubsBlock() {
    var list = [];
    list[1] = showStubs ? null : { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], P: [0, -500, 0] };   // block 1 = the stubs; moved far below to hide
    MP.Splat.setBlocks(list);
  }
  function setup() {
    glOK = MP.Splat.init(canvas);
    if (!glOK) { $('nogl').hidden = false; return; }
    var t0 = performance.now();
    MM.terrainView.init(MP.Splat.gl());
    MM.terrainView.set(scene.mesh);
    var g = MP.Gauss.build(scene.shapes, {
      budget: 180000, density: 70, seed: 20261221,
      fuzzOf: function (s) { return s.fuzz || 0; },
      detailOf: function (s) { return s.detail || 1; }
    });
    MP.Splat.setData(g);
    window.__mmSplats = g.n; window.__mmBuildMs = Math.round(performance.now() - t0);
    hideStubsBlock();
    buildBadges();
    buildTopicRow();
    resize();
    requestAnimationFrame(frame);
  }
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = stage.clientWidth, h = stage.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    dirty = true;
  }
  function frame(now) {
    if (fly) { var k = Math.min(1, (now - fly.t0) / fly.dur); applyFly(k); if (k >= 1) fly = null; dirty = true; }
    if (dirty && glOK) {
      clampCam();
      MP.Splat.perspective(0.9, canvas.width / canvas.height, 0.5, 1200);
      MP.Splat.lookAt(eye(), [cam.tx, scene.height(cam.tx, cam.tz), cam.tz]);
      var mx = MP.Splat.matrices();
      MM.terrainView.draw(mx.view, mx.proj, canvas.width, canvas.height);   // ground first, with depth
      MP.Splat.draw(true);                                                  // splats over it, depth-tested
      updateBadges(stage.clientWidth, stage.clientHeight);
      dirty = false;
      if (!ready) { ready = true; window.__mmReady = true; }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- icon badges on the districts (no names on the far view) ---------- */
  var BADGE = 34, badgeEls = {};
  function buildBadges() {
    data.topics.forEach(function (t) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'badge ' + (t.status === 'stub' ? 'stub' : 'live');
      if (t.status !== 'stub') el.style.background = t.colour;
      el.setAttribute('aria-label', t.name); el.title = t.name;
      el.innerHTML = glyph(scene.labels[t.id].icon);
      el.addEventListener('click', function (ev) { ev.stopPropagation(); openCard(t.id); flyTo(focusFor(t.id), 900); });
      badgeBox.appendChild(el);
      badgeEls[t.id] = el;
    });
  }
  function badgeSize(t) { return t.status === 'stub' ? 22 : 28; }
  function updateBadges(cssW, cssH) {
    var cand = [];
    data.topics.forEach(function (t) {
      var a = scene.labels[t.id];
      var p = MP.Splat.toScreen([a.x, a.y, a.z], cssW, cssH);
      if (p && !(t.status === 'stub' && !showStubs)) cand.push({ t: t, p: p, live: t.status === 'live' ? 0 : 1, s: badgeSize(t) });
    });
    cand.sort(function (a, b) { return a.live - b.live || a.p.d - b.p.d; });
    var boxes = [], shown = {};
    data.topics.forEach(function (t) { badgeEls[t.id].hidden = true; });
    cand.forEach(function (c) {
      var h = c.s / 2, x0 = c.p.x - h, y0 = c.p.y - h;
      if (x0 < 2 || x0 + c.s > cssW - 2 || y0 < 2 || y0 + c.s > cssH - 2) return;
      for (var k = 0; k < boxes.length; k++) {
        var b = boxes[k];
        if (x0 < b.x + b.s && b.x < x0 + c.s && y0 < b.y + b.s && b.y < y0 + c.s) return;
      }
      boxes.push({ x: x0, y: y0, s: c.s });
      shown[c.t.id] = c;
    });
    data.topics.forEach(function (t) {
      var el = badgeEls[t.id], c = shown[t.id];
      el.hidden = !c;
      if (c) {
        var h = c.s / 2;
        el.style.width = el.style.height = c.s + 'px';
        el.style.transform = 'translate(' + (c.p.x - h).toFixed(1) + 'px,' + (c.p.y - h).toFixed(1) + 'px)';
      }
    });
  }

  /* ---------- the topic icon row: compact, icons only (a name shows as the tooltip) ---------- */
  function buildTopicRow() {
    var row = $('topicRow'); row.textContent = '';
    data.topics.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip ' + (t.status === 'stub' ? 'stub' : 'live');
      if (t.status !== 'stub') b.style.background = t.colour;
      b.title = t.name; b.setAttribute('aria-label', t.name);
      b.innerHTML = glyph(scene.labels[t.id].icon);
      b.addEventListener('click', function () { openCard(t.id); flyTo(focusFor(t.id), 900); });
      row.appendChild(b);
    });
  }
  function findTopic(q) {
    q = q.trim().toLowerCase();
    if (!q) return null;
    var hit = null;
    data.topics.forEach(function (t) {
      if (!hit && (t.name.toLowerCase().indexOf(q) >= 0 || strandName[t.strand].toLowerCase().indexOf(q) >= 0)) hit = t;
    });
    return hit;
  }

  /* ---------- the card: the name shows here only ---------- */
  function focusFor(id) {
    var p = lay.positions[id];
    return { tx: p.x, tz: p.z, yaw: cam.yaw, pitch: 0.85, dist: 30 };
  }
  function openCard(id) {
    var t = topicById[id]; selected = id;
    $('cardName').textContent = t.name;
    // `link` in the topic list is written from the repo's root (the palace reads it too); this page is one folder deeper.
    var go = $('cardVisit'), none = $('cardNone'), href = t.link ? '../' + t.link : t.page;
    if (href) { go.href = href; go.hidden = false; none.hidden = true; }
    else { go.hidden = true; go.removeAttribute('href'); none.hidden = false; none.textContent = 'NOT MADE YET'; }
    card.hidden = false;
    if (window.Kit && Kit.setContext) Kit.setContext(t.name);
    dirty = true;
  }
  function closeCard() { card.hidden = true; selected = null; dirty = true; }

  /* ---------- input: drag = pan; shift-drag or right-drag = turn; wheel or pinch = zoom; tap = pick ---------- */
  var pts = new Map(), pinch = null, moved = 0;
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('pointerdown', function (e) {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, btn: e.button });
    if (pts.size === 1) moved = 0;
    pinch = null; stopFly();
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = pts.get(e.pointerId); if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) {
      if (e.shiftKey || p.btn === 2) { cam.yaw -= dx * 0.008; cam.pitch += dy * 0.005; }
      else {
        var k = cam.dist * 0.0016, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
        var rx = cy, rz = -sy, fx = -sy, fz = -cy;
        cam.tx += (-rx * dx + fx * dy) * k; cam.tz += (-rz * dx + fz * dy) * k;
      }
    } else if (pts.size >= 2) {
      var arr = Array.from(pts.values()), a = arr[0], b = arr[1];
      var d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(a.y - b.y, a.x - b.x);
      if (pinch) { cam.dist *= pinch.d / Math.max(1, d); cam.yaw -= (ang - pinch.ang); }
      pinch = { d: d, ang: ang };
    }
    dirty = true;
  });
  function endPointer(e) {
    var wasTap = pts.size === 1 && moved < 8 && e.type === 'pointerup';
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (wasTap) pick(e.clientX, e.clientY);
    dirty = true;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.0015); stopFly(); dirty = true; }, { passive: false });

  function pick(x, y) {
    var rect = canvas.getBoundingClientRect(), cssW = stage.clientWidth, cssH = stage.clientHeight;
    var lx = x - rect.left, ly = y - rect.top, best = null, bd = 44;
    data.topics.forEach(function (t) {
      if (t.status === 'stub' && !showStubs) return;
      var a = scene.labels[t.id], p = MP.Splat.toScreen([a.x, a.y, a.z], cssW, cssH);
      if (!p) return;
      var q = Math.hypot(p.x - lx, p.y - ly);
      if (q < bd) { bd = q; best = t; }
    });
    if (best) openCard(best.id); else closeCard();
  }

  /* ---------- buttons ---------- */
  $('start').addEventListener('click', function () { closeCard(); flyTo(HOME, 1000); });
  $('stubsBtn').addEventListener('click', function () {
    showStubs = !showStubs; this.setAttribute('aria-pressed', String(showStubs)); this.textContent = showStubs ? 'HIDE STUBS' : 'SHOW STUBS';
    hideStubsBlock(); dirty = true;
  });
  $('turnL').addEventListener('click', function () { flyTo({ tx: cam.tx, tz: cam.tz, yaw: cam.yaw - Math.PI / 8, pitch: cam.pitch, dist: cam.dist }, 400); });
  $('turnR').addEventListener('click', function () { flyTo({ tx: cam.tx, tz: cam.tz, yaw: cam.yaw + Math.PI / 8, pitch: cam.pitch, dist: cam.dist }, 400); });
  $('zoomIn').addEventListener('click', function () { flyTo({ tx: cam.tx, tz: cam.tz, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist * 0.7 }, 300); });
  $('zoomOut').addEventListener('click', function () { flyTo({ tx: cam.tx, tz: cam.tz, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist * 1.4 }, 300); });
  $('cardClose').addEventListener('click', closeCard);
  $('search').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var t = findTopic(this.value);
    if (t) { openCard(t.id); flyTo(focusFor(t.id), 900); }
  });
  window.addEventListener('resize', resize);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) closeCard(); });

  /* ---------- settings (shared kit) ---------- */
  if (window.Kit) {
    Kit.init({
      site: 'Math Mansion', version: VERSION, date: DATE, key: 'mathmansion',
      log: [
        { version: '0.2.1', date: DATE, changes: ['The buttons to the live topics open their sites again (the map moved one folder deeper).'] },
        {
          version: '0.2.0', date: '2026-12-21', changes: [
            'Twenty-five topics on the grounds; positions are stored, so a new topic goes into free space and no existing one moves.',
            'Each active topic is its own district, built from its maths (roman groups, coin stacks, powers, a times-table matrix, a prime path, a moat).',
            'Stubs are petrified stone districts, one motif each.',
            'Far view shows icons only; names appear when a topic is tapped or searched.',
            'Bigger mansion hall with two wings and towers.'
          ]
        },
        { version: '0.1.0', date: '2026-12-21', changes: ['First map: 6 live topics and 7 stubs, layout from adjacency scores, settings and version log.'] }
      ]
    });
  }

  window.MM_app = {
    bounds: function () { return scene.bounds; },
    view: function (v) { stopFly(); flyTo(v, 0); },
    focus: function (id) { openCard(id); flyTo(focusFor(id), 0); },
    debug: function () {
      var cssW = stage.clientWidth, cssH = stage.clientHeight, screen = {};
      data.topics.forEach(function (t) { var a = scene.labels[t.id], p = MP.Splat.toScreen([a.x, a.y, a.z], cssW, cssH); screen[t.id] = p ? { x: Math.round(p.x), y: Math.round(p.y) } : null; });
      return { cam: cam, traveling: !!fly, showStubs: showStubs, ready: ready, glOK: glOK, count: MP.Splat.count(), selected: selected, screen: screen, size: [cssW, cssH], splats: window.__mmSplats, buildMs: window.__mmBuildMs };
    }
  };
  setup();
})();
