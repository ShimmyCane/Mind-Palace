/* Mind Palace: sign-in, who I am, the save status and visiting, in the ⚙️ drawer of both pages.
   The network is in js/cloud.js and the saving rules are in js/sync.js.
   The page gives MP.page = { toast(msg, ms), show(id), opened() }. */
(function () {
  'use strict';
  var MP = window.MP, M = MP.Model, C = MP.Cloud, Y = MP.Sync, esc = MP.esc;
  var MEMBERS = 'mindpalace.members';
  var state = 'out', message = '', box = null, visit = null, askOpen = 0, queue = Promise.resolve(), toldFailed = false;

  function members() { return MP.store.get(MEMBERS, []) || []; }
  function member(id) { return members().filter(function (m) { return String(m.id) === String(id); })[0] || null; }
  function nameOf(id) { var m = member(id); return m ? m.name : 'someone else'; }
  function slotKey(id) { return 'mindpalace.palace.' + id; }
  function isCurrent(id) { return MP.palaces.current().id === id; }
  function toast(msg, ms) { if (MP.page) MP.page.toast(msg, ms); }

  /* Is the palace chosen on this device someone else's? Then it is read only while signed in. */
  function otherOwner() {
    if (!C.signedIn() || !Y.me()) return null;
    var l = Y.link(MP.palaces.current().id);
    return l && l.member != null && String(l.member) !== String(Y.me().id) ? l.member : null;
  }

  /* Load whatever should be on screen now. Both pages use this to start and to switch. */
  function open() {
    var saved = MP.palaces.load(), existed = !!(saved && saved.worlds);
    var data = existed ? saved : (MP.palaces.list().length === 1 && !C.signedIn() ? MP.sample() : MP.Mansion.newPalace());
    visit = null;
    var owner = existed ? otherOwner() : null;
    var problems = owner != null ? M.visit(data) : M.load(data);
    if (owner != null) visit = { name: nameOf(owner), stored: true };
    problems.forEach(function (p) { MP.logError('repair: ' + p); });
    banner(); paint();
    if (MP.page && MP.page.opened) MP.page.opened();
    MP.Offer.check(existed);
  }

  /* ---------- what sync.js needs from the page ---------- */
  var host = {
    read: function (id) {
      if (isCurrent(id) && !M.visiting && !MP.store.ok) return M.clone(M.data);
      return MP.store.get(slotKey(id), null);
    },
    apply: function (id, data) {
      var d = M.validate(M.clone(data)).data;
      MP.store.set(slotKey(id), d);
      if (isCurrent(id) && !visit) { open(); toast('The family copy is now on this device.', 3600); }
    },
    merge: function (id, rows) {
      if (!rows.length) return;
      if (isCurrent(id) && !M.visiting) { M.mergeRecall(rows); return; }
      var d = MP.store.get(slotKey(id), null); if (!d) return;
      var have = {}; (d.recall || []).forEach(function (r) { have[r.id] = true; });
      d.recall = (d.recall || []).concat(rows.filter(function (r) { return !have[r.id]; }));
      MP.store.set(slotKey(id), d);
    },
    newSlot: function (who, hasFamilyCopy) {
      var before = MP.palaces.current().id, p = MP.palaces.add(who.name);
      // With no family copy yet, a new palace starts with the Math Mansion; otherwise the family copy fills it.
      if (!hasFamilyCopy) MP.store.set(slotKey(p.id), MP.Mansion.newPalace());
      MP.palaces.choose(before);
      return p.id;
    },
    ask: function (info) {
      function count(d) { var p = Y.payload(d); return p.worlds.length + ' worlds, ' + p.places.length + ' rooms, ' + p.nodes.length + ' memories'; }
      var when = info.when ? new Date(info.when).toLocaleString() : '';
      return dialog('Two different copies', 'Your palace on this device and your palace in the family database are not the same. Which one do you want to keep? The other is kept as a backup on this device.', [
        { value: 'device', label: 'This device', note: count(info.device) + (info.device.updated_at ? ', changed ' + new Date(info.device.updated_at).toLocaleString() : ''), cls: 'sun' },
        { value: 'family', label: 'Family copy', note: count(info.family) + (when ? ', saved ' + when : ''), cls: 'mint' }
      ], 'Decide later');
    },
    status: function (s, msg) {
      var was = state; state = s; message = msg;
      if ((s === 'failed' || s === 'offline') && was !== s && !toldFailed) {
        toldFailed = true;
        toast(s === 'offline' ? 'Offline. Your palace is saved on this device and will go to the family later.' : 'Not saved to the family. It is still saved on this device.', 4500);
      }
      if (s === 'saved') { toldFailed = false; afterSaved(); }
      paint(); refreshDrawer();
    }
  };
  /* The first save of a new device slot: move the screen to my own palace. */
  var wantMine = false;
  function afterSaved() {
    var who = Y.me(); if (!wantMine || !who) return;
    var mine = Y.slotOf(who.id); if (!mine || !MP.store.get(slotKey(mine), null)) return;
    wantMine = false;
    if (!isCurrent(mine) || visit) { MP.palaces.choose(mine); open(); toast('This is ' + MP.palaces.current().name + '.'); }
  }

  /* ---------- questions ---------- */
  function dialog(title, text, choices, cancel) {
    var next = queue.then(function () {
      return new Promise(function (done) {
        var wrap = document.createElement('div'); wrap.className = 'sheetWrap accountAsk';
        var sheet = document.createElement('div'); sheet.className = 'sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', title);
        sheet.innerHTML = '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div class="choices">' + choices.map(function (c, i) {
          return '<button type="button" class="btn wide ' + (c.cls || '') + '" data-choice="' + i + '"><b>' + esc(c.label) + '</b>' + (c.note ? '<small>' + esc(c.note) + '</small>' : '') + '</button>';
        }).join('') + '<button type="button" class="btn wide" data-choice="">' + esc(cancel || 'Cancel') + '</button></div>';
        sheet.addEventListener('click', function (e) {
          var b = e.target.closest('[data-choice]'); if (!b) return;
          wrap.remove(); askOpen--;
          done(b.dataset.choice === '' ? null : choices[+b.dataset.choice].value);
        });
        askOpen++; wrap.appendChild(sheet); document.body.appendChild(wrap);
      });
    });
    queue = next.catch(function () {});
    return next;
  }

  /* ---------- who I am ---------- */
  function untouchedSample(data) {
    function bare(d) { return JSON.stringify(Y.payload(d), function (k, v) { return /_at$/.test(k) ? undefined : v; }); }
    return !!data && !(data.recall || []).length && bare(data) === bare(MP.sample());
  }
  /* Palaces already on this device that have no owner yet: ask whose each one is before anything is sent. */
  function askOwners() {
    var chain = Promise.resolve();
    MP.palaces.list().forEach(function (p) {
      chain = chain.then(function () {
        if (!C.signedIn() || Y.link(p.id) || !MP.store.get(slotKey(p.id), null)) return;
        var choices = members().filter(function (m) { return !Y.slotOf(m.id); }).map(function (m) {
          return { value: m.id, label: m.name, cls: Y.me() && String(m.id) === String(Y.me().id) ? 'sun' : '' };
        });
        choices.push({ value: 'none', label: 'Keep it on this device only', cls: 'sky' });
        var sample = untouchedSample(MP.store.get(slotKey(p.id), null));
        return dialog('Whose palace is “' + p.name + '”?', (sample ? 'It is still the sample, with nothing of your own in it. ' : 'It is on this device already. ') +
          'Nothing is sent until you choose. A person’s palace is saved to the family when they are the one signed in here.', choices, 'Ask me later')
          .then(function (v) {
            if (v == null) return 'later';
            Y.setLink(p.id, v === 'none' ? { member: null } : { member: v });
          });
      });
    });
    return chain;
  }
  function chooseMe(id) {
    var m = member(id);
    Y.reset(); toldFailed = false;
    if (!m) { Y.setMe(null); state = 'nobody'; paint(); renderDrawer(); return Promise.resolve(); }
    Y.setMe(m); state = 'saving'; renderDrawer(); paint();
    return askOwners().then(function () {
      var unasked = MP.palaces.list().some(function (p) { return !Y.link(p.id) && MP.store.get(slotKey(p.id), null); });
      var mine = Y.slotOf(m.id);
      // A palace still unassigned might be this person's, so do not make them a new one yet.
      if (!mine && unasked) { state = 'local'; message = 'Say whose palace is on this device, then it can be saved.'; open(); renderDrawer(); return; }
      wantMine = true;
      if (mine && MP.store.get(slotKey(mine), null)) MP.palaces.choose(mine);
      open(); renderDrawer();
      return Y.run();
    });
  }
  function loadMembers() {
    return C.members().then(function (list) {
      MP.store.set(MEMBERS, list.map(function (m) { return { id: m.id, name: m.name, avatar: m.avatar, color: m.color }; }));
      renderDrawer(); paint();
      return list;
    });
  }
  function signedIn() {
    state = 'nobody'; message = '';
    renderDrawer(); paint();
    return loadMembers().then(function (list) {
      if (!list.length) { message = 'The family list is empty, so there is nobody to be yet.'; refreshDrawer(); return; }
      if (Y.me() && member(Y.me().id)) return chooseMe(Y.me().id);
      return dialog('Who are you?', 'You will get your own palace. You can walk through the others, but not change them.',
        list.map(function (m) { return { value: m.id, label: m.name }; }), 'Ask me later').then(function (id) { if (id != null) return chooseMe(id); });
    }).catch(problem);
  }
  function problem(e) {
    MP.logError('family: ' + e.message);
    if (e.kind === 'auth') state = 'out'; else state = e.kind === 'offline' ? 'offline' : 'failed';
    message = e.message; paint(); renderDrawer();
  }
  function signOut() {
    Y.reset(); var was = !!visit;
    return C.signOut().then(function () {
      Y.setMe(null); state = 'out'; message = ''; wantMine = false;
      if (was) open(); else { banner(); paint(); }
      renderDrawer();
    });
  }

  /* ---------- visiting ---------- */
  function visitMember(id) {
    var who = member(id); if (!who) return;
    C.palace(who.id).then(function (row) {
      if (!row) { toast(who.name + ' has no palace in the family database yet.', 3600); return; }
      var d = row.data; d.recall = [];
      M.visit(d); visit = { name: who.name };
      MP.Offer.close(); banner(); paint(); renderDrawer(); $('drawer').hidden = true; $('gear').setAttribute('aria-expanded', 'false');
      if (MP.page && MP.page.opened) MP.page.opened();
    }).catch(function (e) { toast(e.kind === 'offline' ? 'You need to be online to visit.' : e.message, 3600); MP.logError('visit: ' + e.message); });
  }
  function leave() {
    var who = Y.me(), mine = who && Y.slotOf(who.id);
    if (mine && MP.store.get(slotKey(mine), null)) MP.palaces.choose(mine);
    open(); renderDrawer();
  }
  function $(id) { return document.getElementById(id); }
  function banner() {
    var el = $('visitBar');
    document.body.classList.toggle('visiting', !!visit);
    if (!visit) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'visitBar'; el.className = 'visitBar'; document.body.appendChild(el); }
    el.innerHTML = '<span>👀 Visiting <b>' + esc(visit.name) + '</b>’s palace. Look only.</span><button type="button" class="btn small sun">Back to mine</button>';
    el.querySelector('button').addEventListener('click', leave);
  }

  /* ---------- the status sign ---------- */
  var SIGN = { nobody: '👤 who are you?', saving: '☁️ saving…', saved: '☁️ saved', offline: '📴 on device only', failed: '⚠️ not saved', conflict: '❓ two copies', local: '💾 this device' };
  function paint() {
    var pill = $('pill'); if (!pill) return;
    var usual = !MP.store.ok ? '⚠️ not saving' : document.body.classList.contains('splatPage') ? '✨ splats' : '💾 this device';
    var text = usual, bad = !MP.store.ok;
    if (visit) text = '👀 visiting';
    else if (C.signedIn()) {
      var l = Y.link(MP.palaces.current().id), who = Y.me();
      text = who && l && l.member == null ? '💾 this device' : SIGN[state] || usual;
      bad = bad || state === 'failed' || state === 'conflict' || state === 'offline';
      if (!MP.store.ok) text = usual;
    }
    pill.textContent = text; pill.classList.toggle('bad', bad);
    pill.title = message;
  }

  /* ---------- the drawer ---------- */
  var LINES = { nobody: 'Choose who you are.', saving: 'Saving to the family…', saved: 'Saved on this device and in the family database.', offline: 'Saved on this device. The family copy will be sent when you are online.',
    failed: 'Saved on this device, but NOT in the family database.', conflict: 'Two different copies. Nothing is sent until you choose.', local: 'On this device only.' };
  function refreshDrawer() {
    var line = $('accountLine'); if (!line) return;
    line.textContent = (LINES[state] || '') + (message && message !== LINES[state] ? ' ' + message : '');
    line.classList.toggle('bad', state === 'failed' || state === 'conflict' || state === 'offline');
    var ch = $('accountChoose'); if (ch) ch.hidden = state !== 'conflict';
    var old = $('accountBackups'); if (old) old.innerHTML = backupList();
  }
  function backupList() {
    var id = MP.palaces.current().id, list = Y.backups(id);
    if (!list.length || visit) return '';
    return '<details class="backups"><summary>Earlier copies kept on this device (' + list.length + ')</summary><ul>' + list.map(function (b, i) {
      return '<li><span>' + esc(new Date(b.at).toLocaleString()) + '<small>' + esc(b.why) + '</small></span><button type="button" class="btn small" data-restore="' + i + '">Bring back</button></li>';
    }).join('') + '</ul></details>';
  }
  function renderDrawer() {
    if (!box) return;
    if (!C.signedIn()) {
      box.innerHTML = '<h3>Family saving</h3><p class="info">Sign in with the family login to keep a second copy of your palace and walk through the others. Without it, everything works and stays on this device.</p>' +
        '<form id="signInForm"><label>Email<input type="text" inputmode="email" autocapitalize="off" autocomplete="username" name="email" required></label>' +
        '<label>Password<input type="password" autocomplete="current-password" name="password" required></label>' +
        '<button class="btn sun wide" type="submit">Sign in</button></form><p id="accountMsg" class="info" role="status">' + esc(message) + '</p>' + backupList();
      $('signInForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target, msg = $('accountMsg'), btn = f.querySelector('button');
        msg.textContent = 'Signing in…'; btn.disabled = true;
        C.signIn(f.email.value.trim(), f.password.value).then(function () { Y.reset(); return signedIn(); }, function (err) {
          btn.disabled = false; msg.textContent = err.message; MP.logError('sign in: ' + err.message);
        });
      });
      return;
    }
    var who = Y.me(), others = members().filter(function (m) { return !who || String(m.id) !== String(who.id); });
    var unowned = MP.palaces.list().some(function (p) { return !Y.link(p.id) && MP.store.get(slotKey(p.id), null); });
    box.innerHTML = '<h3>Family saving</h3>' +
      '<label class="fieldLabel" for="whoAmI">I am</label><select id="whoAmI"><option value="">Choose…</option>' + members().map(function (m) {
        return '<option value="' + esc(m.id) + '"' + (who && String(m.id) === String(who.id) ? ' selected' : '') + '>' + esc(m.name) + '</option>';
      }).join('') + '</select>' +
      '<p id="accountLine" class="info" role="status"></p>' +
      '<div class="rowBtns"><button class="btn small coral" type="button" id="accountChoose" hidden>Choose a copy</button>' +
      (who && unowned ? '<button class="btn small" type="button" id="accountOwners">Whose is this palace?</button>' : '') +
      (who ? '<button class="btn small" type="button" id="accountNow">Save now</button>' : '') + '</div>' +
      (who && others.length ? '<label class="fieldLabel" for="visitWho">Walk through another palace</label><select id="visitWho"><option value="">Choose…</option>' +
        others.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>'; }).join('') + '</select>' : '') +
      '<div id="accountBackups">' + backupList() + '</div>' +
      '<p class="how">The family shares one login, so it is this page, not the database, that keeps each palace to its owner.</p>' +
      '<div class="rowBtns"><button class="btn small" type="button" id="signOutBtn">Sign out on this device</button></div>';
    $('whoAmI').addEventListener('change', function (e) { chooseMe(e.target.value); });
    $('signOutBtn').addEventListener('click', signOut);
    $('accountChoose').addEventListener('click', function () { Y.choose(); });
    if ($('accountNow')) $('accountNow').addEventListener('click', function () { if (!members().length) loadMembers().catch(problem); Y.run(); });
    if ($('accountOwners')) $('accountOwners').addEventListener('click', function () { chooseMe(Y.me().id); });
    if ($('visitWho')) $('visitWho').addEventListener('change', function (e) { if (e.target.value) visitMember(e.target.value); });
    refreshDrawer();
  }
  function restore(i) {
    var id = MP.palaces.current().id, b = Y.backups(id)[i]; if (!b || M.visiting) return;
    var now = M.clone(M.data), data = M.clone(b.data);
    if (!data.recall || !data.recall.length) data.recall = now.recall;
    if (!Y.backup(id, 'before bringing an earlier copy back', now)) return toast('No room to keep a backup, so nothing was changed.', 3600);
    M.load(data, true); refreshDrawer();
    toast('Brought back. The one you had is in the list too.', 3600);
  }

  function init() {
    var drawer = $('drawer');
    box = document.createElement('section'); box.id = 'accountBox'; box.className = 'accountBox';
    var slot = $('accountSlot'); if (slot) slot.appendChild(box); else drawer.insertBefore(box, drawer.children[1]);
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-restore]'); if (b) restore(+b.dataset.restore); });
    Y.start(host);
    M.onChange(function () { if (!M.visiting) Y.changed(); });
    window.addEventListener('online', function () { Y.run(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !askOpen && C.signedIn() && Y.me()) Y.run(); });
    state = C.signedIn() ? (Y.me() ? 'saving' : 'nobody') : 'out';
    renderDrawer();
  }
  /* After the first palace is on screen. */
  function start() {
    paint();
    if (!C.signedIn()) return;
    if (!Y.me()) { loadMembers().catch(problem); return; }        // the sign says "who are you?"; the drawer asks
    wantMine = !Y.slotOf(Y.me().id);                              // signed in, but the first save never got through
    Y.run();
    loadMembers().catch(function () {});
  }

  MP.Account = { init: init, start: start, open: open, paint: paint, redraw: renderDrawer,
    debug: function () { return { state: state, message: message, visiting: visit && visit.name, me: Y.me(), links: Y.links(), current: MP.palaces.current().id, palaces: MP.palaces.list() }; } };
})();
