/* GodriadMedia Firebase Cloud Messaging background worker.
   Deploy this file at the site root as /firebase-messaging-sw.js.
   It intentionally does not cache pages, API responses, or user data. */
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

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const n = payload.notification || {};
  const title = n.title || data.title || 'GodriadMedia';
  const options = {
    body: n.body || data.body || 'You have a new notification',
    icon: data.icon || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
    badge: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
    tag: data.tag || ('godriad-' + (data.type || 'notification')),
    data: { url: data.url || '/' },
    renotify: true
  };
  self.registration.showNotification(title, options);
  if (self.navigator && self.navigator.setAppBadge) self.navigator.setAppBadge(1).catch(() => {});
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && 'focus' in client) {
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
