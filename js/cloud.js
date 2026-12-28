/* Mind Palace: talking to the family database (Supabase) with plain fetch. No DOM.
   The key below is the PUBLISHABLE key, which is made to be in a web page. Row-level security (supabase/001_palaces.sql)
   gives it nothing until someone has signed in. Never put a secret or service-role key here. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var MP = root.MP = root.MP || {};
  var URL_BASE = 'https://twvqvutrcobedvuhnzxq.supabase.co';
  var KEY = 'sb_publishable_eqUo8HEdEB1hMQM4CpSVqA_9i6b0qCo';
  var SESSION = 'mindpalace.session', TIMEOUT = 20000;
  var memory = null, refreshing = null;

  /* kind: 'offline' (could not reach it), 'auth' (sign in again), 'refused' (it said no), 'conflict' (the row moved on) */
  function fail(kind, message, status) { var e = new Error(message); e.kind = kind; e.status = status || 0; return e; }
  function session() { return MP.store.get(SESSION, null) || memory; }
  function keep(s) { memory = s; if (s) MP.store.set(SESSION, s); else { MP.store.set(SESSION, null); } }

  function send(path, opts, token) {
    var headers = { apikey: KEY, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    Object.keys(opts.headers || {}).forEach(function (k) { headers[k] = opts.headers[k]; });
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctl && setTimeout(function () { ctl.abort(); }, MP.Cloud.timeout);
    return root.fetch(URL_BASE + path, { method: opts.method || 'GET', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined, signal: ctl ? ctl.signal : undefined })
      .then(function (res) {
        return res.text().then(function (text) {
          var body = null; try { body = text ? JSON.parse(text) : null; } catch (e) {}
          return { status: res.status, ok: res.ok, body: body };
        });
      })
      .catch(function () { throw fail('offline', 'The family database could not be reached.'); })
      .finally(function () { if (timer) clearTimeout(timer); });
  }
  function tokens(body) { return { access_token: body.access_token, refresh_token: body.refresh_token, expires_at: Date.now() + (Number(body.expires_in) || 3600) * 1000 }; }

  function signIn(email, password) {
    return send('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email, password: password } }).then(function (r) {
      if (r.ok && r.body && r.body.access_token) { keep(tokens(r.body)); return true; }
      if (r.status === 400 || r.status === 401 || r.status === 422) throw fail('auth', 'That email or password did not work.', r.status);
      throw fail(r.status >= 500 || r.status === 429 ? 'offline' : 'refused', 'Sign-in is not working just now (' + r.status + ').', r.status);
    });
  }
  /* Only this device is signed out: the family shares the login, so the others must stay signed in. */
  function signOut() {
    var s = session(); keep(null);
    return s ? send('/auth/v1/logout?scope=local', { method: 'POST' }, s.access_token).catch(function () {}) : Promise.resolve();
  }
  function refresh() {
    if (refreshing) return refreshing;
    var s = session(); if (!s) return Promise.reject(fail('auth', 'Please sign in again.'));
    refreshing = send('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } }).then(function (r) {
      var now = session();
      if (r.ok && r.body && r.body.access_token) { if (now) keep(tokens(r.body)); return; }
      if (r.status === 400 || r.status === 401 || r.status === 403) {
        if (now && now.refresh_token !== s.refresh_token) return;           // another tab refreshed first
        keep(null); throw fail('auth', 'Please sign in again.', r.status);
      }
      throw fail('offline', 'The family database could not be reached.', r.status);
    }).finally(function () { refreshing = null; });
    return refreshing;
  }
  function rest(path, opts, retried) {
    var s = session(); if (!s) return Promise.reject(fail('auth', 'Please sign in again.'));
    if (!retried && s.expires_at - Date.now() < 60000) return refresh().then(function () { return rest(path, opts, true); });
    return send('/rest/v1/' + path, opts, s.access_token).then(function (r) {
      if (r.ok) return r.body;
      if (r.status === 401 && !retried) return refresh().then(function () { return rest(path, opts, true); });
      if (r.status === 409) throw fail('conflict', 'The family copy has moved on.', r.status);
      if (r.status >= 500 || r.status === 429) throw fail('offline', 'The family database is busy (' + r.status + ').', r.status);
      var why = r.body && (r.body.message || r.body.hint) || '';
      throw fail('refused', 'The family database said no (' + r.status + (why ? ': ' + why : '') + ').', r.status);
    });
  }
  var q = encodeURIComponent, RETURN = { Prefer: 'return=representation' };

  MP.Cloud = {
    URL: URL_BASE, timeout: TIMEOUT,
    signedIn: function () { return !!session(); },
    signIn: signIn, signOut: signOut,
    members: function () { return rest('family_members?select=id,name,avatar,color,display_order&order=display_order.asc', {}); },
    /* The row without its data: enough to see whether it moved on. */
    head: function (member) { return rest('mp_palace?select=id,version&member_id=eq.' + q(member), {}).then(function (l) { return l[0] || null; }); },
    palace: function (member) { return rest('mp_palace?select=id,version,name,data,updated_at&member_id=eq.' + q(member), {}).then(function (l) { return l[0] || null; }); },
    insert: function (member, name, data) {
      return rest('mp_palace?select=id,version', { method: 'POST', headers: RETURN, body: { member_id: member, name: name, data: data } }).then(function (l) { return l[0]; });
    },
    /* Saves only if the row is still at `version`. Resolves to null when it has moved on. */
    update: function (member, version, name, data) {
      return rest('mp_palace?select=id,version&member_id=eq.' + q(member) + '&version=eq.' + q(version), { method: 'PATCH', headers: RETURN, body: { name: name, data: data, version: version + 1 } })
        .then(function (l) { return l[0] || null; });
    },
    recall: function (palaceId, member) {
      var all = [], size = 1000;
      function page(from) {
        return rest('mp_recall?select=id,node_id,kind,result,at&palace_id=eq.' + q(palaceId) + '&member_id=eq.' + q(member) + '&order=at.asc,id.asc&limit=' + size + '&offset=' + from, {}).then(function (l) {
          all = all.concat(l); return l.length === size ? page(from + size) : all;
        });
      }
      return page(0);
    },
    addRecall: function (rows) { return rest('mp_recall?on_conflict=palace_id,id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: rows }); }
  };
})();
