/* Mind map import: reads connections typed as text and returns a plain graph. No DOM, runs in Node.
   Two kinds of line, and both can be mixed in one box:
     Outline (nesting by indentation: two spaces or a tab per level, or "- " bullets). A child line
       "is part of" the line above it with less indentation.
         Garden
           Oak tree
             Swing
     Link:  A -> B            (goes with)
            A -> B : leads to (types: goes with, leads to, is part of, is the opposite of, reminds me of;
                               the ids related_to, leads_to, part_of, opposite_of, reminds_me_of also work)
   Lines starting with # are comments. Titles match without regard to capitals or spaces at the ends.
   Returns { nodes: [{ key, title }], links: [{ from, to, type }], warnings: [text] }. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var MP = root.MP = root.MP || {};
  var MAX_NODES = 300;
  var TYPES = { 'goes with': 'related_to', 'related_to': 'related_to', 'leads to': 'leads_to', 'leads_to': 'leads_to',
    'is part of': 'part_of', 'part_of': 'part_of', 'is the opposite of': 'opposite_of', 'opposite_of': 'opposite_of',
    'opposite': 'opposite_of', 'reminds me of': 'reminds_me_of', 'reminds_me_of': 'reminds_me_of' };

  function keyOf(title) { return title.toLowerCase().replace(/\s+/g, ' ').trim(); }

  function parse(text) {
    var nodes = [], byKey = {}, links = [], warnings = [], stack = [];
    function node(title) {
      var k = keyOf(title);
      if (!byKey[k]) {
        if (nodes.length >= MAX_NODES) { warnings.push('Only the first ' + MAX_NODES + ' titles are used.'); return null; }
        byKey[k] = { key: k, title: title.trim() }; nodes.push(byKey[k]);
      }
      return byKey[k].key;
    }
    function link(a, b, typeText) {
      if (!a || !b || a === b) return;
      var t = TYPES[String(typeText || 'goes with').trim().toLowerCase()];
      if (!t) { warnings.push('Unknown connection "' + typeText + '" used as "goes with".'); t = 'related_to'; }
      links.push({ from: a, to: b, type: t });
    }
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      if (!raw.trim() || /^\s*#/.test(raw)) return;
      var arrow = raw.match(/^\s*(.+?)\s*(?:->|→)\s*(.+?)\s*(?::\s*(.+?))?\s*$/);
      if (arrow) { link(node(arrow[1]), node(arrow[2]), arrow[3]); return; }
      var indent = raw.match(/^(\s*)/)[1].replace(/\t/g, '  ').length;
      var title = raw.trim().replace(/^[-*•]\s+/, '');
      if (!title) return;
      var level = Math.floor(indent / 2);
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      var k = node(title);
      if (stack.length && k) link(k, stack[stack.length - 1].key, 'is part of');
      if (k) stack.push({ level: level, key: k });
    });
    if (!nodes.length) warnings.push('Nothing to import yet. Write one title per line, or "A -> B".');
    return { nodes: nodes, links: links, warnings: warnings };
  }

  MP.MindMap = { parse: parse, TYPES: TYPES };
  if (typeof module !== 'undefined') module.exports = MP.MindMap;
})();
