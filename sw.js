/* GodriadMedia app service worker.
   Keeps only the public offline shell cached. Firebase Cloud Messaging is
   handled here as well, so there is one root-scope worker for the PWA. */
const VERSION = 'gm-shell-v3-push';
const OFFLINE = '/offline.html';
const APP_SHELL = '/index.html';
const ORIGIN = self.location.origin;
const API = 'https://godriad-verify-server.onrender.com';
const VIBRATE_MESSAGE = [250, 120, 250];
const VIBRATE_CALL = [800, 400, 800, 400, 800, 400, 800, 400, 800, 400, 800];

/* Register the custom click handler BEFORE importing Firebase Messaging.
   Firebase documents that this order preserves custom notification clicks. */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const nd = event.notification.data || {};
  if (event.action === 'decline' && nd.callId) {
    event.waitUntil(fetch(API + '/push/call-decline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callId: nd.callId, uid: nd.uid, token: nd.dtoken })
    }).catch(() => {}));
    return;
  }
  let dest = nd.url || '/';
  if (event.action === 'answer' && nd.callId) dest = ORIGIN + '/?go=answer';
  const target = new URL(dest, ORIGIN).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(ORIGIN) && 'focus' in client) {
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCgarrQ8qhlSzEv9z3CcaUrqW2JAsjbZv0",
  authDomain: "godriadmedia-35ecd.firebaseapp.com",
  projectId: "godriadmedia-35ecd",
  storageBucket: "godriadmedia-35ecd.firebasestorage.app",
  messagingSenderId: "142375602394",
  appId: "1:142375602394:web:a20922e5bd6eb38b2e3de3"
});

const messaging = firebase.messaging();

async function updateBadge(serverCount) {
  try {
    const n = (typeof serverCount === 'number' && serverCount >= 0)
      ? serverCount
      : (await self.registration.getNotifications()).length;
    // Supported browsers may update an installed app icon. Android Chrome
    // instead derives its PWA icon dot from notifications still in the tray.
    if (self.navigator && self.navigator.setAppBadge) {
      if (n > 0) await self.navigator.setAppBadge(n);
      else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
    }
  } catch (_) {}
}

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const note = payload.notification || {};
  const isCall = data.type === 'call';
  const title = data.title || note.title || 'GodriadMedia';
  const options = {
    body: data.body || note.body || 'You have a new notification',
    icon: ORIGIN + '/icon-192.png',
    badge: ORIGIN + '/badge-96.png',
    tag: data.tag || ('godriad-' + (data.type || 'notification')),
    data: {
      url: data.url || '/',
      callId: data.callId || '',
      dtoken: data.dtoken || '',
      uid: data.uid || '',
      isCall
    },
    ...(isCall ? { actions: [{ action: 'answer', title: 'Answer' }, { action: 'decline', title: 'Decline' }] } : {}),
    renotify: true,
    silent: false,
    vibrate: isCall ? VIBRATE_CALL : VIBRATE_MESSAGE,
    requireInteraction: isCall
  };

  const closeRinging = data.type === 'missed'
    ? self.registration.getNotifications()
        .then(items => items.filter(item => item.data && item.data.isCall).forEach(item => item.close()))
        .catch(() => {})
    : Promise.resolve();

  const parsed = data.badge !== undefined && data.badge !== '' ? parseInt(data.badge, 10) : NaN;
  const keepRinging = async () => {
    if (!isCall) return;
    for (let i = 0; i < 7; i++) {
      await new Promise(resolve => setTimeout(resolve, 4000));
      const still = await self.registration.getNotifications({ tag: options.tag });
      if (!still.length) return;
      await self.registration.showNotification(title, options);
    }
  };

  return closeRinging
    .then(() => self.registration.showNotification(title, options))
    .then(() => updateBadge(Number.isNaN(parsed) ? undefined : parsed))
    .then(keepRinging);
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then(async cache => {
        await cache.add(new Request(OFFLINE, { cache: 'reload' }));
        try { await cache.add(new Request(APP_SHELL, { cache: 'reload' })); } catch (_) {}
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(async () =>
      (await caches.match(APP_SHELL)) || (await caches.match(OFFLINE)) || Response.error()
    )
  );
});
