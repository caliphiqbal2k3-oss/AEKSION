/* AEKSION service worker: reminder notifications and offline copies of the app files.
   App files are fetched from the network first, so new versions still arrive. The saved copy is only used when there is no internet (or it is very slow). */
var CACHE = 'fcc-files-v4';
var CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
/* the page checks this file's fingerprint, so it must be saved readable (cors), never as a closed copy */
var FILES = ['./', 'index.html', 'icon-192.png', 'icon-180.png', 'aeksion-logo.png', 'vault-bg.jpg', 'manifest.webmanifest', 'fonts/inter.woff2', 'fonts/newsreader.woff2', 'fonts/manrope.woff2', 'fonts/montserrat.woff2', 'fonts/playfair-display.woff2', 'wallet-tray.webp', 'wallet-pocket.webp'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    var jobs = FILES.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); });
    jobs.push(c.add(new Request(CDN, { mode: 'cors', credentials: 'omit' })).catch(function () {}));
    return Promise.all(jobs);
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf('fcc-files') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function timeout(ms) { return new Promise(function (res) { setTimeout(function () { res(null); }, ms); }); }
function handle(r) {
  var u = new URL(r.url), key = u.href === CDN ? new Request(CDN) : (u.origin === location.origin ? new Request(u.origin + u.pathname) : new Request(u.href));
  return caches.open(CACHE).then(function (cache) {
    var net = fetch(r).then(function (res) {
      if (res && (res.ok || (res.type === 'opaque' && u.href !== CDN))) cache.put(key, res.clone());
      return res;
    });
    return cache.match(key).then(function (cached) {
      if (!cached && r.mode === 'navigate') return cache.match('index.html').then(function (idx) { return race(net, idx); });
      return race(net, cached);
    });
  });
}
function race(net, cached) {
  if (!cached) return net;
  return Promise.race([net.catch(function () { return null; }), timeout(3500)]).then(function (res) {
    return (res && (res.ok || res.type === 'opaque')) ? res : cached;
  });
}
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin && u.href !== CDN && u.hostname !== 'fonts.googleapis.com' && u.hostname !== 'fonts.gstatic.com') return;
  if (/\/sw\.js$/.test(u.pathname)) return;
  e.respondWith(handle(r));
});

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'AEKSION', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil((async function () {
    var list = await self.clients.matchAll({ type: 'window', includeUncached: true });
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) return list[i].focus(); }
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  })());
});
