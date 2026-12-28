/* Mind Palace: the mind map reader, opened from ⚙️ on both pages. It shows the palace as a mind map (mirrored: it is
   drawn from the palace each time), or any .xmind file as a draft that can be rearranged (js/mindedit.js). All on the device. */
(function () {
  'use strict';
  var MP = window.MP, M = MP.Model, X = MP.XMind;
  var DRAFT = 'mindpalace.mindmap.draft';
  var box = null, sheets = [], fromFile = '', at = 0;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function button(label, cls, fn) { var b = el('button', 'btn small ' + (cls || ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function toast(msg, ms) { if (MP.page) MP.page.toast(msg, ms); }

  /* A map three levels deep or more: each first branch is a world and the next level its rooms. A shallower one is one world. */
  function worldsIn(branch) {
    var deep = branch.children.some(function (c) { return c.children.some(function (g) { return g.children.length; }); });
    return (deep ? branch.children : [branch]).map(X.asWorld);
  }
  function add(branch, whole) {
    var made = M.importTree(whole ? worldsIn(branch) : [X.asWorld(branch)]);
    if (!made) return toast(M.visiting ? 'This is someone else’s palace: it cannot be changed.' : 'Nothing there to add.', 4000);
    toast(made.added ? made.added + ' added, in ' + made.worlds + (made.worlds > 1 ? ' worlds' : ' world') + '. Undo in Build takes them out.' : 'All of those are in your palace already.', 5000);
  }
  function draft() { var s = MP.store.get(DRAFT, null); return s && s.sheets && s.sheets.length ? s : null; }
  function keep() { if (fromFile && !MP.store.set(DRAFT, { name: fromFile, sheets: sheets })) toast('This device could not keep the draft. Save it as .xmind.', 5000); }
  function draw() {
    var body = box.querySelector('.mmBody'), tabs = box.querySelector('.mmTabs');
    body.textContent = ''; tabs.textContent = '';
    box.querySelector('.mmWhat').textContent = fromFile ? 'Draft: ' + fromFile + '. Your changes are kept on this device; the palace changes only when you add.' : 'Mirrored from this palace';
    var sheet = sheets[at]; if (!sheet) return;
    if (sheets.length > 1) sheets.forEach(function (s, i) { tabs.appendChild(button(s.title, i === at ? 'sun' : '', function () { at = i; draw(); })); });
    var tools = el('div', 'rowBtns'), host = el('div'), map;
    tools.appendChild(button('Open all', '', function () { map.openAll(true); }));
    tools.appendChild(button('Close all', '', function () { map.openAll(false); }));
    if (fromFile) tools.appendChild(button('➕ Add this whole map', 'mint', function () { add(sheet.root, true); }));
    else tools.appendChild(button('✏️ Rearrange a copy', 'mint', function () { fromFile = 'copy of ' + sheet.title; sheets = JSON.parse(JSON.stringify(sheets)); at = 0; keep(); draw(); }));
    var saved = draft();
    if (saved && !fromFile) tools.appendChild(button('📝 Continue my draft', 'sun', function () { sheets = saved.sheets; fromFile = saved.name; at = 0; draw(); }));
    body.appendChild(tools); body.appendChild(host);
    map = MP.MindEdit.view(host, sheet, { edit: !!fromFile, changed: keep,
      actions: function (t, depth) { return fromFile && depth === 1 ? [['➕ Add this to my palace', function () { add(t); }]] : []; } });
    if (!sheet.links.length) return;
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
    sheets = X.fromPalace(M.data, MP.palaces.current().name); draw();
  }
  function save() {
    var a = el('a'), name = (fromFile || MP.palaces.current().name).replace(/\.xmind$/i, '').replace(/[^\w -]+/g, '').trim() || 'mind map';
    a.href = URL.createObjectURL(X.write(sheets)); a.download = name + '.xmind';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function openFile(file) {
    file.arrayBuffer().then(X.read).then(function (s) {
      if (!s.length) throw new Error('There is no map in that file.');
      sheets = s; fromFile = file.name; at = 0; keep(); draw();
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
