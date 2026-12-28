/* Mind Palace: keeping the family copy in step with the device copy. No DOM.
   The device copy is always saved first (model.js); the database holds a second copy.
   Rules: one save in flight at a time; never overwrite a copy without asking; keep a backup of the copy not chosen;
   only your own palace is ever written.

   The page gives a "host": { ask(info) -> Promise 'device'|'family'|null,  apply(localId, data),  merge(localId, rows),
   read(localId) -> data|null,  newSlot(member, hasFamilyCopy) -> localId,  status(state, message) } */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var MP = root.MP = root.MP || {};
  var LINKS = 'mindpalace.sync', ME = 'mindpalace.me', BACKUPS = 'mindpalace.backups.', KEEP = 5;

  function links() { return MP.store.get(LINKS, {}) || {}; }
  function link(id) { return links()[id] || null; }
  function setLink(id, v) { var all = links(); if (v) all[id] = v; else delete all[id]; MP.store.set(LINKS, all); }
  function me() { return MP.store.get(ME, null); }
  function setMe(m) { MP.store.set(ME, m ? { id: m.id, name: m.name } : null); }
  function same(a, b) { return String(a) === String(b); }
  function slotOf(member) { var all = links(), list = MP.palaces.list(); for (var i = 0; i < list.length; i++) { var l = all[list[i].id]; if (l && l.member != null && same(l.member, member)) return list[i].id; } return null; }

  /* Sorted keys, because the database does not keep their order. */
  function canonical(v) {
    if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canonical(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }
  /* What travels: the palace without practice answers (they have their own table) and without its time stamp. */
  function payload(data) {
    var d = MP.Model.validate(MP.Model.clone(data)).data;
    d.recall = []; return d;
  }
  function hash(data) {
    var d = payload(data); delete d.updated_at;
    var s = canonical(d), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return s.length + ':' + (h >>> 0).toString(36);
  }

  function backups(id) { return MP.store.get(BACKUPS + id, []) || []; }
  /* Returns false when the device will not keep it; then nothing may be replaced. */
  function backup(id, why, data) {
    var list = backups(id); list.unshift({ at: new Date().toISOString(), why: why, data: data });
    for (var n = Math.min(list.length, KEEP); n > 0; n--) if (MP.store.set(BACKUPS + id, list.slice(0, n))) return true;
    return false;
  }

  var host = null, running = null, again = false, held = false, generation = 0, pulled = {};
  var timer = null, firstChange = 0, retry = 0;

  function status(state, message) { if (host) host.status(state, message || ''); }
  function stale(gen) { return gen !== generation || !MP.Cloud.signedIn(); }

  function sendRecall(lid, palaceId, member, gen) {
    var data = host.read(lid), l = link(lid); if (!data || !l) return Promise.resolve();
    var sent = {}; (l.sent || []).forEach(function (id) { sent[id] = true; });
    var fresh = (data.recall || []).filter(function (r) { return !sent[r.id] && /^(knew|almost|forgot)$/.test(r.result) && !isNaN(Date.parse(r.at)); });
    function mark(ids) { var now = link(lid); if (!now) return; var have = {}; (now.sent || []).forEach(function (i) { have[i] = true; }); ids.forEach(function (i) { have[i] = true; }); now.sent = Object.keys(have); setLink(lid, now); }
    var up = fresh.length ? MP.Cloud.addRecall(fresh.map(function (r) { return { palace_id: palaceId, id: r.id, member_id: member, node_id: r.node_id, kind: r.kind, result: r.result, at: r.at }; }))
      .then(function () { mark(fresh.map(function (r) { return r.id; })); }) : Promise.resolve();
    return up.then(function () {
      if (pulled[lid] || stale(gen)) return;
      return MP.Cloud.recall(palaceId, member).then(function (rows) {
        if (stale(gen)) return;
        pulled[lid] = true; mark(rows.map(function (r) { return r.id; })); host.merge(lid, rows);
      });
    });
  }

  /* One pass for my own palace. Resolves to true when another pass is needed. */
  function pass(gen) {
    var who = me(); if (!who) { status('nobody'); return Promise.resolve(false); }
    var member = who.id, lid = slotOf(member);
    function synced(l, extra) { Object.keys(extra).forEach(function (k) { l[k] = extra[k]; }); delete l.pending; setLink(lid, l); }
    function done(palaceId) {
      return sendRecall(lid, palaceId, member, gen).then(function () {
        if (stale(gen)) return false;
        var data = host.read(lid);
        if (data && hash(data) !== link(lid).hash) return true;
        retry = 0; status('saved'); return false;
      });
    }
    function push(l, version, data) {
      var h = hash(data), name = who.name;
      status('saving');
      l.pending = { version: version + 1, hash: h }; setLink(lid, l);       // in case the answer never arrives
      var call = version ? MP.Cloud.update(member, version, name, payload(data)) : MP.Cloud.insert(member, name, payload(data));
      return call.then(function (row) {
        if (stale(gen)) return false;
        if (!row) return true;                       // the row moved on: look again, and ask
        var now = link(lid) || l; synced(now, { version: row.version, hash: h, palaceId: row.id });
        return done(row.id);
      }, function (e) { if (e.kind === 'conflict') return true; throw e; });
    }

    return MP.Cloud.head(member).then(function (head) {
      if (stale(gen)) return false;
      if (!lid) {                                   // first time on this device
        lid = host.newSlot(who, !!head); setLink(lid, { member: member });
        if (!lid) return false;
      }
      var l = link(lid), local = host.read(lid);
      if (!local && !head) return false;
      if (!head) return push(l, 0, local);
      var take = !local;                       // only an empty slot is filled without asking
      if (!take && l.version === head.version) {
        if (hash(local) !== l.hash) return push(l, head.version, local);
        l.palaceId = head.id; setLink(lid, l);
        return done(head.id);
      }
      return MP.Cloud.palace(member).then(function (row) {
        if (stale(gen) || !row) return !row;
        local = host.read(lid);
        var theirs = hash(row.data);
        if (take) { synced(l, { version: row.version, hash: theirs, palaceId: row.id }); host.apply(lid, row.data); return done(row.id); }
        var mine = hash(local);
        if (mine === theirs) { synced(l, { version: row.version, hash: theirs, palaceId: row.id }); return done(row.id); }
        if (l.pending && l.pending.version === row.version && l.pending.hash === theirs) { synced(l, { version: row.version, hash: theirs, palaceId: row.id }); return true; }
        if (held) { status('conflict'); return false; }
        status('conflict');
        return host.ask({ device: local, family: row.data, when: row.updated_at }).then(function (choice) {
          if (stale(gen)) return false;
          if (!choice) { held = true; return false; }
          l = link(lid); local = host.read(lid);          // it may have changed while the question was open
          if (choice === 'family') {
            if (!backup(lid, 'this device, before taking the family copy', local)) { held = true; status('failed', 'No room to keep a backup, so nothing was replaced.'); return false; }
            var next = MP.Model.clone(row.data); next.recall = local.recall || [];
            synced(l, { version: row.version, hash: theirs, palaceId: row.id }); host.apply(lid, next);
            return done(row.id);
          }
          if (!backup(lid, 'the family copy, before this device replaced it', row.data)) { held = true; status('failed', 'No room to keep a backup, so nothing was replaced.'); return false; }
          l.palaceId = row.id;
          return push(l, row.version, local);
        });
      });
    });
  }

  function run() {
    if (!MP.Cloud.signedIn()) { status('out'); return Promise.resolve(); }
    if (running) { again = true; return running; }
    var gen = generation, rounds = 0;
    clearTimeout(timer); timer = null; firstChange = 0;
    function step() {
      again = false;
      return pass(gen).then(function (more) {
        if (stale(gen)) return;
        if ((more || again) && ++rounds < 6) return step();
        if (more || again) later(5000);
      });
    }
    running = step().catch(function (e) {
      if (gen !== generation) return;
      if (e.kind === 'auth') { status('out', e.message); return; }
      MP.logError && MP.logError('family save: ' + e.message);
      if (e.kind === 'offline') { status('offline', e.message); retry = Math.min(60000, retry ? retry * 2 : 5000); later(retry); }
      else status('failed', e.message || 'The family copy was not saved.');
    }).then(function () {
      running = null;
      if (again && gen !== generation) { again = false; run(); }
    });
    return running;
  }
  function later(ms) { clearTimeout(timer); timer = setTimeout(run, ms); if (timer && timer.unref) timer.unref(); }
  /* Something changed: save soon, but not on every keystroke, and never put it off for more than ten seconds. */
  function changed() {
    if (!MP.Cloud.signedIn() || !me()) return;
    if (running) { again = true; return; }
    var now = Date.now(); if (!firstChange) firstChange = now;
    later(Math.max(0, Math.min(MP.Sync.delay, firstChange + 10000 - now)));
  }
  /* A new person, a sign-out: whatever was in flight no longer counts. */
  function reset() { generation++; held = false; pulled = {}; retry = 0; again = false; clearTimeout(timer); timer = null; firstChange = 0; }

  MP.Sync = {
    delay: 1500,
    start: function (h) { host = h; },
    run: run, changed: changed, reset: reset,
    choose: function () { held = false; return run(); },
    me: me, setMe: setMe, link: link, setLink: setLink, links: links, slotOf: slotOf, backups: backups, backup: backup, hash: hash, payload: payload
  };
})();
