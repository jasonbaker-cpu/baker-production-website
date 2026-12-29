/* Auto-save for Baker's browser tools (29 Dec 2026).
   Keeps unfinished work on this device (IndexedDB) and gives it back when the page is reopened.
   Nothing is uploaded or sent. The same file lives in baker-stager; keep the two in step.

   var D = BakerDraft('lots');
   D.save(function(){ return { title:'..', data:{..} }; });   // call on every change; writes are batched. Return null to skip.
   D.blob('photo', file);                                     // big things, stored once per key
   D.clear();                                                 // finished or thrown away
   D.last().then(function(d){ d.data; d.blob('photo'); D.adopt(d); })
   A draft that is open in another tab is never offered. */
(function () {
  'use strict';
  var KEEP = 14 * 864e5, dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var q = indexedDB.open('baker-drafts', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('d'); };
      q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); dbp = null; }; res(q.result); };
      q.onerror = function () { rej(q.error); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction('d', mode), r = fn(t.objectStore('d'));
        t.oncomplete = function () { res(r && r.result); };
        t.onerror = t.onabort = function () { rej(t.error || new Error('storage')); };
      });
    });
  }
  function range(p) { return IDBKeyRange.bound(p, p + '\uffff'); }
  function wipe(p) { return tx('readwrite', function (s) { return s.delete(range(p)); }); }
  function hold(name) {   // held while this page is using the draft, so other tabs leave it alone. Returns the release.
    var free = function () {}, p = new Promise(function (r) { free = r; });
    try { navigator.locks.request(name, function () { return p; }).catch(function () {}); } catch (e) {}
    return free;
  }
  function heldNames() {
    try { return navigator.locks.query().then(function (q) { return q.held.map(function (l) { return l.name; }); }, function () { return []; }); }
    catch (e) { return Promise.resolve([]); }
  }

  window.BakerDraft = function (tool, onState) {
    var root = 'draft/' + tool + '/', id = null, gen = 0, timer = null, make = null, chain = Promise.resolve(), blobs = {}, free = null;
    function use(i) { if (free) free(); id = i; blobs = {}; free = hold(root + id); }
    function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
    use(newId());
    function state(s) { D.state = s; if (onState) try { onState(s); } catch (e) {} }
    function queue(fn) {
      var g = gen;
      chain = chain.then(function () { if (g === gen) return fn(g); }).catch(function (e) { console.warn('autosave', e); state('failed'); });
      return chain;
    }
    function write() {
      clearTimeout(timer); timer = null;
      var fn = make, at = id; make = null; if (!fn) return chain;
      return queue(function (g) {
        return Promise.resolve(fn()).then(function (v) {
          if (!v || g !== gen) return;
          return tx('readwrite', function (s) { return s.put({ id: at, at: Date.now(), title: v.title || '', data: v.data }, root + at + '/main'); }).then(function () { state('saved'); });
        });
      });
    }
    addEventListener('pagehide', write);
    document.addEventListener('visibilitychange', function () { if (document.hidden) write(); });
    var D = {
      state: '',
      save: function (fn) { make = fn; if (!timer) timer = setTimeout(write, 700); },
      flush: write,
      fresh: function () { write(); use(newId()); state(''); return chain; },   // leave the current draft where it is and start a new one
      blob: function (key, blob) {
        if (blobs[key] === blob) return chain;
        blobs[key] = blob; var at = id;
        return queue(function () { return tx('readwrite', function (s) { return s.put(blob, root + at + '/b/' + key); }); });
      },
      dropBlob: function (key) { delete blobs[key]; var at = id; return queue(function () { return tx('readwrite', function (s) { return s.delete(root + at + '/b/' + key); }); }); },
      clear: function () {
        gen++; clearTimeout(timer); timer = null; make = null; blobs = {}; state('');
        var at = id; chain = chain.then(function () { return wipe(root + at + '/'); }).catch(function () {});
        return chain;
      },
      list: function () {
        return Promise.all([heldNames(), tx('readonly', function (s) { return s.getAllKeys(range(root)); })]).then(function (r) {
          var mains = r[1].filter(function (k) { return /\/main$/.test(k); });
          return Promise.all(mains.map(function (k) { return tx('readonly', function (s) { return s.get(k); }); })).then(function (recs) {
            var out = [];
            recs.forEach(function (d) {
              if (!d || d.id === id || r[0].indexOf(root + d.id) >= 0) return;
              if (Date.now() - d.at > KEEP) { wipe(root + d.id + '/').catch(function () {}); return; }
              d.blob = function (key) { return tx('readonly', function (s) { return s.get(root + d.id + '/b/' + key); }); };
              d.remove = function () { return wipe(root + d.id + '/').catch(function () {}); };
              out.push(d);
            });
            // big files whose draft never got written (page closed in between)
            var live = {}; recs.forEach(function (d) { if (d) live[d.id] = 1; });
            r[1].forEach(function (k) { var i = k.slice(root.length).split('/')[0]; if (!live[i] && i !== id && r[0].indexOf(root + i) < 0) { live[i] = 1; wipe(root + i + '/').catch(function () {}); } });
            return out.sort(function (a, b) { return b.at - a.at; });
          });
        }).catch(function (e) { console.warn('autosave', e); return []; });
      },
      last: function () { return D.list().then(function (l) { return l[0] || null; }); },
      adopt: function (d) { gen++; clearTimeout(timer); timer = null; make = null; use(d.id); }
    };
    return D;
  };

  BakerDraft.when = function (t) { return new Date(t).toLocaleString('en-AU', { weekday: 'short', hour: 'numeric', minute: '2-digit' }); };

  /* Small notice at the bottom of the page. buttons: [[label, fn], ...] */
  BakerDraft.bar = function (text, buttons, ms) {
    var old = document.getElementById('bakerDraftBar'); if (old) old.remove();
    var b = document.createElement('div'); b.id = 'bakerDraftBar'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;max-width:calc(100vw - 24px);box-sizing:border-box;padding:10px 14px;border-radius:12px;background:#1c1c1e;color:#fff;font:14px/1.4 system-ui,-apple-system,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
    var t = document.createElement('span'); t.textContent = text; b.appendChild(t);
    (buttons || []).concat([['OK', null]]).forEach(function (x) {
      if (x[0] === 'OK' && buttons && buttons.keepOpen) return;
      var k = document.createElement('button'); k.type = 'button'; k.textContent = x[0];
      k.style.cssText = 'font:600 14px system-ui,-apple-system,sans-serif;min-height:36px;padding:6px 12px;border-radius:999px;border:1px solid #5a5a5e;background:' + (x[1] ? '#fff' : 'transparent') + ';color:' + (x[1] ? '#111' : '#fff') + ';cursor:pointer;width:auto;margin:0';
      k.onclick = function () { b.remove(); if (x[1]) x[1](); };
      b.appendChild(k);
    });
    document.body.appendChild(b);
    if (ms) setTimeout(function () { b.remove(); }, ms);
    return b;
  };
})();
