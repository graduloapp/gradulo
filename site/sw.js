// Gradulo in the browser: opens without the network, takes a new version on the next start, shows the reminders' notifications
// and (2.14.0) the group's push notifications while Gradulo is closed (sent by supabase/functions/push).
// Only the page and its icons are kept here; the server (grades, sign-in) and pdf.js always go to the network.
const VERSION = '2.17.10-05ffac57e7', CACHE = 'gradulo-' + VERSION;
const SHELL = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('gradulo-') || k.startsWith('polya-')) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {   // the page: the newest from the network, the kept copy when offline
    e.respondWith(fetch(u.pathname + u.search, { cache: 'no-cache', credentials: 'same-origin' })
      .then(res => { if (res.ok && /\/(index\.html)?$/.test(u.pathname)) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./', cp)); } return res; })   // only the app's own page is the offline copy, not e.g. prywatnosc.html
      .catch(() => caches.match('./').then(m => m || Response.error())));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
// a click on a reminder opens Gradulo where it belongs (#pulpit, #kalendarz)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = String(e.notification.data?.go || '').replace(/[^a-z0-9-]/gi, '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.visibilityState === 'visible') || cs[0];
    if (c) { c.postMessage({ polyaGo: go }); return c.focus(); }
    return self.clients.openWindow('./' + (go ? '#' + go : ''));
  }));
});
// 2.14.0: a push from the group (encrypted for this browser; the push service cannot read it). Always shown — Safari stops
// delivering to sites that receive pushes without showing them — and an open Gradulo fetches the change at once.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  const go = String(d.go || '').replace(/[^a-z0-9-]/gi, '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    cs.forEach(c => c.postMessage({ polyaPush: true }));
    return self.registration.showNotification(String(d.title || 'Gradulo').slice(0, 120), { body: String(d.body || '').slice(0, 300), tag: String(d.tag || 'gradulo').slice(0, 32),
      data: { go }, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', renotify: true });
  }));
});
