// Stores map positions in data/topics.json.
//   node tools/place_topics.js          first run: solves the whole map and stores x, z for every topic and a wing centre per strand.
//   node tools/place_topics.js --new    places only topics that have no position yet, in free space; existing positions are not touched.
// Then run: node tools/build_data.js
'use strict';
var fs = require('fs'), path = require('path');
var ROOT = path.resolve(__dirname, '..');
var file = path.join(ROOT, 'data', 'topics.json');
var L = require(path.join(ROOT, 'js', 'layout.js'));
var data = JSON.parse(fs.readFileSync(file, 'utf8'));
var onlyNew = process.argv.indexOf('--new') >= 0;
var hasPos = function (t) { return typeof t.x === 'number' && typeof t.z === 'number'; };

if (!onlyNew) {
  var s = L.solve(data, {});
  data.topics.forEach(function (t, k) { t.x = s.X[k][0]; t.z = s.X[k][1]; });
  data.strands.forEach(function (sg) { sg.wing = { x: s.wings[sg.id][0], z: s.wings[sg.id][1] }; });
} else {
  var missing = data.topics.filter(function (t) { return !hasPos(t); });
  if (!missing.length) { console.log('nothing to place'); process.exit(0); }
  var pos = {};
  data.topics.forEach(function (t) { if (hasPos(t)) pos[t.id] = { x: t.x, z: t.z }; });
  var wings = {};
  data.strands.forEach(function (sg) { wings[sg.id] = [sg.wing.x, sg.wing.z]; });
  var A = L.adjacencyIndex(data), o = L.DEFAULTS;
  data.topics.forEach(function (t, k) {
    if (hasPos(t)) return;
    var p = L.placeOne(data, k, pos, wings, o, A);
    pos[t.id] = { x: p[0], z: p[1] }; t.x = p[0]; t.z = p[1];
    console.log('placed ' + t.id + ' at ' + p[0] + ', ' + p[1]);
  });
}
fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
console.log('wrote ' + file);
