/* GodriadMedia service worker: offline screen only.
   It stores ONE static file (offline.html, no user data) so the app can open when there is no internet
   instead of the browser error "This site can't be reached". It never caches posts, chats, API answers or user data.
   Push notifications use the separate /firebase-messaging-sw.js. */
const VERSION = 'gm-shell-v2';
const OFFLINE = '/offline.html';
const APP_SHELL = '/index.html';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(async (c) => { await c.add(new Request(OFFLINE, { cache: 'reload' })); try { await c.add(new Request(APP_SHELL, { cache: 'reload' })); } catch (_) { /* offline gateway remains available */ } }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return; // only page opens; everything else goes straight to the network
  e.respondWith(fetch(e.request).catch(async () => (await caches.match(APP_SHELL)) || (await caches.match(OFFLINE)) || Response.error()));
});
