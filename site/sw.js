// Gradulo in the browser: opens without the network, takes a new version on the next start, and shows the reminders' notifications.
// Only the page and its icons are kept here; the server (grades, sign-in) and pdf.js always go to the network.
const VERSION = '2.11.11-d40fb43d43', CACHE = 'gradulo-' + VERSION;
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
      .then(res => { if (res.ok && /\/(index\.html)?$/.test(u.pathname)) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./', cp)); } return res; })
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
