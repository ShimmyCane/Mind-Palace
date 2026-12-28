/* Mind Palace: the mind map reader, opened from ⚙️ on both pages. It shows the palace as a mind map (mirrored: it is
   drawn from the palace each time), or any .xmind file. Every branch folds. A file stays on the device. */
(function () {
  'use strict';
  var MP = window.MP, M = MP.Model, X = MP.XMind;
  var box = null, sheets = [], fromFile = '', at = 0;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function button(label, cls, fn) { var b = el('button', 'btn small ' + (cls || ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function toast(msg, ms) { if (MP.page) MP.page.toast(msg, ms); }

  function add(branch) {
    var w = X.asWorld(branch), made = M.importTree(w.name, w.rooms);
    if (!made) return toast(M.visiting ? 'This is someone else’s palace: it cannot be changed.' : 'Nothing there to add.', 4000);
    toast(made.added ? made.added + ' added to “' + w.name + '” in your palace. Undo in Build takes them out.' : 'All of those are in your palace already.', 5000);
  }
  function label(t) {
    var s = el('span', 'mmName', t.title || '(no name)');
    if (!t.href) return s;
    var wrap = el('span', 'mmName'), a = el('a', 'mmLink', 'Open ↗'); a.href = t.href; a.target = '_blank'; a.rel = 'noopener';
    wrap.appendChild(s); wrap.appendChild(a); return wrap;
  }
  function branch(t, depth) {
    var li = el('li');
    if (!t.children.length) { li.appendChild(label(t)); return li; }
    var d = el('details'), sum = el('summary');
    d.open = depth < 1;
    sum.appendChild(label(t)); sum.appendChild(el('span', 'mmCount', String(t.children.length)));
    d.appendChild(sum);
    var ul = el('ul');
    t.children.forEach(function (c) { ul.appendChild(branch(c, depth + 1)); });
    d.appendChild(ul);
    if (fromFile && depth === 1) d.appendChild(button('➕ Add this to my palace', 'mint', function () { add(t); }));
    li.appendChild(d); return li;
  }
  function draw() {
    var body = box.querySelector('.mmBody'), tabs = box.querySelector('.mmTabs');
    body.textContent = ''; tabs.textContent = '';
    box.querySelector('.mmWhat').textContent = fromFile ? 'File: ' + fromFile : 'Mirrored from this palace';
    var sheet = sheets[at]; if (!sheet) return;
    if (sheets.length > 1) sheets.forEach(function (s, i) { var b = button(s.title, i === at ? 'sun' : '', function () { at = i; draw(); }); tabs.appendChild(b); });
    var tools = el('div', 'rowBtns');
    tools.appendChild(button('Open all', '', function () { body.querySelectorAll('details').forEach(function (d) { d.open = true; }); }));
    tools.appendChild(button('Close all', '', function () { body.querySelectorAll('details').forEach(function (d) { d.open = false; }); }));
    if (fromFile) tools.appendChild(button('➕ Add this whole map', 'mint', function () { add(sheet.root); }));
    body.appendChild(tools);
    var top = el('ul', 'mmTree'); top.appendChild(branch(sheet.root, 0)); body.appendChild(top);
    var names = {};
    (function walk(t) { names[t.id] = t.title; t.children.forEach(walk); })(sheet.root);
    var links = sheet.links.filter(function (l) { return names[l.from] != null && names[l.to] != null; });
    if (!links.length) return;
    var d = el('details', 'fold'); d.appendChild(el('summary', '', 'Connections (' + links.length + ')'));
    var ul = el('ul', 'mmLinks');
    links.forEach(function (l) { ul.appendChild(el('li', '', names[l.from] + '  →  ' + (l.title ? l.title + '  →  ' : '') + names[l.to])); });
    d.appendChild(ul); body.appendChild(d);
  }
  function showPalace() {
    fromFile = ''; at = 0;
    var name = MP.palaces.current().name;
    sheets = X.fromPalace(M.data, name); draw();
  }
  function save() {
    var a = el('a'), name = MP.palaces.current().name.replace(/[^\w -]+/g, '').trim() || 'mind palace';
    a.href = URL.createObjectURL(X.write(X.fromPalace(M.data, MP.palaces.current().name))); a.download = name + '.xmind';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function openFile(file) {
    file.arrayBuffer().then(X.read).then(function (s) {
      if (!s.length) throw new Error('There is no map in that file.');
      sheets = s; fromFile = file.name; at = 0; draw();
    }).catch(function (e) { MP.logError('mind map: ' + e.message); toast(e.message || 'That file could not be opened.', 5000); });
  }
  function build() {
    box = el('div', 'mindMap'); box.id = 'mindMap'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Mind map');
    var head = el('div', 'drawerHead'); head.appendChild(el('h2', '', 'Mind map'));
    var x = el('button', 'iconBtn', '✖'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close); head.appendChild(x);
    var row = el('div', 'rowBtns'), file = el('label', 'btn sun fileBtn', '📂 Open an XMind file'), input = el('input');
    input.type = 'file'; input.id = 'xmindFile'; input.setAttribute('aria-label', 'Open an XMind file');     // no accept filter: iPad greys out .xmind
    input.addEventListener('change', function () { if (input.files[0]) openFile(input.files[0]); input.value = ''; });
    file.appendChild(input);
    row.appendChild(file); row.appendChild(button('🏰 This palace', '', showPalace)); row.appendChild(button('⬇ Save as .xmind', '', save));
    box.appendChild(head); box.appendChild(row); box.appendChild(el('p', 'info mmWhat')); box.appendChild(el('div', 'rowBtns mmTabs')); box.appendChild(el('div', 'mmBody'));
    document.body.appendChild(box);
  }
  function open() { if (!box) build(); box.hidden = false; showPalace(); }
  function close() { if (box) box.hidden = true; }

  var go = document.getElementById('mindMapBtn');
  if (go) go.addEventListener('click', open);
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  MP.MindView = { open: open, close: close };
})();
