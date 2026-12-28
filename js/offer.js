/* Mind Palace: offer the Math Mansion, once, to a palace that was on this device before the mansion existed.
   Never added without a yes. The page gives MP.page = { toast(msg), show(id) }. */
(function () {
  'use strict';
  var MP = window.MP, M = MP.Model;
  var box = null;
  function key() { return 'mindpalace.mansion.' + MP.palaces.current().id; }
  function answer(v) { MP.store.set(key(), v); }
  function close() { if (box) box.hidden = true; }
  function show(text, buttons) {
    if (!box) { box = document.createElement('div'); box.id = 'offer'; box.className = 'offer'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Math Mansion'); document.body.appendChild(box); }
    box.textContent = '';
    var p = document.createElement('p'); p.textContent = text; box.appendChild(p);
    var row = document.createElement('div'); row.className = 'rowBtns';
    buttons.forEach(function (b) {
      var el = document.createElement('button'); el.type = 'button'; el.className = 'btn small ' + (b[2] || ''); el.dataset.offer = b[0]; el.textContent = b[0];
      el.addEventListener('click', b[1]); row.appendChild(el);
    });
    box.appendChild(row); box.hidden = false;
  }
  function add() {
    var w = M.addMansion(); if (!w) return close();
    answer('added');
    show('The Math Mansion is in your palace. Undo takes all of it away again.', [
      ['Show me', function () { close(); MP.page.show(w.id); }, 'sun'],
      ['Undo', function () { close(); if (M.lastStep() === 'add the Math Mansion') { M.undo(); answer('no'); MP.page.toast('Taken away. Nothing else changed.'); } else MP.page.toast('Other changes came after it. Use Undo in Build.'); }],
      ['Close', close]
    ]);
  }
  /* existed: was this palace already saved on the device before this load? */
  function check(existed) {
    close();
    if (M.visiting || !window.MM_DATA) return;
    if (MP.Mansion.has(M.data)) { if (!MP.store.get(key(), null)) answer('added'); return; }
    if (!existed || MP.store.get(key(), null)) return;
    show('New: a Math Mansion can stand in your palace, as one more world over a bridge, with a room for each kind of maths. Nothing you have is changed.', [
      ['Add it', add, 'sun'], ['No thanks', function () { answer('no'); close(); }]
    ]);
  }
  MP.Offer = { check: check, close: close, decline: function () { answer('no'); close(); } };
})();
