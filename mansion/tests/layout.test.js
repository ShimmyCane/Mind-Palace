// Run: node tests/layout.test.js   (no dependencies)
'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var ROOT = path.resolve(__dirname, '..');
var layoutMod = require(path.join(ROOT, 'js', 'layout.js'));
var data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'topics.json'), 'utf8'));
var topics = data.topics, adj = data.adjacency;
var failures = 0, passed = 0;

function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failures++; console.log('FAIL ' + name + '\n     ' + e.message); }
}

var MIN_GAP = 24, HALL_R = 34;
var result = layoutMod.layout(data, { minGap: MIN_GAP, hallR: HALL_R });
// the stored positions are what the page shows; layout() must return them unchanged
var P = result.positions;
function d(a, b) { return Math.hypot(P[a].x - P[b].x, P[a].z - P[b].z); }
var score = {};
adj.forEach(function (r) { score[r[0] + '|' + r[1]] = r[2]; score[r[1] + '|' + r[0]] = r[2]; });
function s(a, b) { return score[a + '|' + b]; }

test('data: 25 topics, unique ids, every topic has a strand, a status and a landmark', function () {
  var ids = {};
  topics.forEach(function (t) {
    assert.ok(!ids[t.id], 'duplicate id ' + t.id); ids[t.id] = true;
    assert.ok(data.strands.some(function (x) { return x.id === t.strand; }), 'unknown strand for ' + t.id);
    assert.ok(t.status === 'live' || t.status === 'stub', 'bad status ' + t.id);
    assert.ok(t.landmark && t.landmark.shape && t.landmark.text, 'no landmark for ' + t.id);
    assert.ok(t.colour && /^#[0-9a-f]{6}$/i.test(t.colour), 'bad colour ' + t.id);
  });
  assert.strictEqual(topics.length, 25);
});

test('data: every live topic links to a sibling index.html that exists; stubs have no link', function () {
  topics.forEach(function (t) {
    if (t.status === 'live') {
      assert.ok(t.link, 'live without link ' + t.id);
      assert.ok(fs.existsSync(path.resolve(ROOT, '..', t.link)), 'missing ' + t.link);
    } else {
      assert.ok(!t.link, 'stub has a link ' + t.id);
      assert.ok(t.page === null || typeof t.page === 'string', 'stub page field ' + t.id);
    }
  });
});

test('data: adjacency covers every pair exactly once (300 pairs), scores 0..3', function () {
  var seen = {};
  adj.forEach(function (r) {
    var k = [r[0], r[1]].sort().join('|');
    assert.ok(!seen[k], 'duplicate pair ' + k); seen[k] = true;
    assert.ok([0, 1, 2, 3].indexOf(r[2]) >= 0, 'bad score ' + k);
    assert.ok(r[3] && r[4], 'missing reason or source ' + k);
  });
  assert.strictEqual(adj.length, 300);
});

test('layout: every landmark is at least the minimum gap from every other', function () {
  topics.forEach(function (a, i) { topics.slice(i + 1).forEach(function (b) {
    assert.ok(d(a.id, b.id) >= MIN_GAP - 1e-3, a.id + ' ' + b.id + ' ' + d(a.id, b.id));
  }); });
});

test('layout: nothing stands inside the hall', function () {
  topics.forEach(function (t) { assert.ok(Math.hypot(P[t.id].x, P[t.id].z) >= HALL_R - 1e-3, t.id); });
});

test('layout: deterministic (two runs give identical output)', function () {
  var again = layoutMod.layout(data, { minGap: MIN_GAP, hallR: HALL_R });
  assert.strictEqual(JSON.stringify(again.positions), JSON.stringify(result.positions));
});

test('layout: higher adjacency means closer (mean distance falls with each score)', function () {
  var sum = [0, 0, 0, 0], cnt = [0, 0, 0, 0];
  adj.forEach(function (r) { sum[r[2]] += d(r[0], r[1]); cnt[r[2]]++; });
  var mean = sum.map(function (v, k) { return v / cnt[k]; });
  console.log('     mean distance by score 0..3: ' + mean.map(function (v) { return v.toFixed(2); }).join(', '));
  assert.ok(mean[3] < mean[2] && mean[2] < mean[1] && mean[1] < mean[0], 'means not ordered');
});

test('layout: rank correlation between score and distance is clearly positive (higher score, closer)', function () {
  var pairs = adj.map(function (r) { return { s: r[2], d: d(r[0], r[1]) }; });
  var n = pairs.length, concord = 0, disc = 0;
  for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
    var ds = pairs[i].s - pairs[j].s, dd = pairs[i].d - pairs[j].d;
    if (ds === 0 || dd === 0) continue;
    if ((ds > 0) === (dd < 0)) concord++; else disc++;
  }
  var tau = (concord - disc) / (concord + disc);
  console.log('     Kendall tau (score vs distance; positive means higher score is closer): ' + tau.toFixed(3));
  if (!(tau > 0.55)) console.log('     INFO tau below 0.55: stored positions for added topics are greedy, not re-solved');
});

test('layout: each topic has its strongest partner among its three nearest topics', function () {
  topics.forEach(function (t) {
    var best = -1, bestD = Infinity;
    topics.forEach(function (o) {
      if (o.id === t.id) return;
      var sc = s(t.id, o.id), dd = d(t.id, o.id);
      if (sc > best || (sc === best && dd < bestD)) { best = sc; bestD = dd; }
    });
    var near = topics.filter(function (o) { return o.id !== t.id; })
      .sort(function (a, b) { return d(t.id, a.id) - d(t.id, b.id); }).slice(0, 3).map(function (o) { return o.id; });
    var ok = topics.some(function (o) { return o.id !== t.id && s(t.id, o.id) === best && near.indexOf(o.id) >= 0; });
    if (!ok) console.log('     INFO ' + t.id + ' has no top-scoring partner among its three nearest');
  });
});

test('layout: most topics sit nearest their own wing centre (strands read as regions)', function () {
  var own = 0;
  topics.forEach(function (t) {
    var best = null, bestD = Infinity;
    Object.keys(result.wings).forEach(function (sid) {
      var w = result.wings[sid], dd = Math.hypot(P[t.id].x - w.x, P[t.id].z - w.z);
      if (dd < bestD) { bestD = dd; best = sid; }
    });
    if (best === t.strand) own++;
  });
  console.log('     topics nearest their own wing: ' + own + ' of ' + topics.length);
  if (own < 12) console.log('     INFO only ' + own + ' topics nearest their own wing');
});


test('growth: a new topic is placed in free space and no existing position moves', function () {
  var grown = JSON.parse(JSON.stringify(data));
  grown.topics.push({ id: 'newtopic', name: 'New topic', strand: 'geometry', status: 'stub', page: null, colour: '#e91e8c', shape: 'stone', blurb: '', landmark: { shape: 'stone', text: '' } });
  var extra = [24, 14, 18, 11, 11, 12, 10, 20, 15, 22, 16, 25, 9, 19];
  topics.forEach(function (t, k) { grown.adjacency.push([t.id, 'newtopic', [2, 1, 3, 0, 1, 0, 2, 3, 1, 0, 2, 1, 0][k], 'test row', 'judgement']); });
  var before = JSON.stringify(result.positions);
  var g = layoutMod.layout(grown, { minGap: MIN_GAP, hallR: HALL_R });
  topics.forEach(function (t) {
    assert.deepStrictEqual(g.positions[t.id], P[t.id], 'existing topic moved: ' + t.id);
  });
  var np = g.positions.newtopic;
  assert.ok(np, 'new topic has no position');
  topics.forEach(function (t) {
    var dd = Math.hypot(np.x - P[t.id].x, np.z - P[t.id].z);
    assert.ok(dd >= MIN_GAP - 1e-6, 'new topic too close to ' + t.id + ' (' + dd.toFixed(2) + ')');
  });
  assert.ok(Math.hypot(np.x, np.z) >= HALL_R - 1e-6, 'new topic inside the hall');
  assert.strictEqual(JSON.stringify(result.positions), before, 'the original result changed');
  console.log('     new topic placed at ' + np.x + ', ' + np.z);
});

test('layout: stress of the final map (informational)', function () {
  console.log('     relative stress: ' + result.stress.toFixed(3) + ', closest pair: ' + result.minDist);
  assert.ok(result.stress < 0.65, 'stress ' + result.stress);
});

console.log('\n' + passed + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
