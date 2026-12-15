/* GodriadMedia Firebase Cloud Messaging background worker.
   Deploy this file at the site root as /firebase-messaging-sw.js.
   It intentionally does not cache pages, API responses, or user data.
   The server sends DATA-ONLY pushes (title/body/type/url in `data`), so this worker is the only place
   that shows the alert. That gives full control of vibration, call ringing pattern and the app badge. */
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
const ORIGIN = self.location.origin;
const API = 'https://godriad-verify-server.onrender.com'; // same Render backend as index.html
const VIBRATE_MESSAGE = [250, 120, 250];
const VIBRATE_CALL = [800, 400, 800, 400, 800, 400, 800, 400, 800, 400, 800]; // long repeating "ring" buzz

// Show the badge number = how many GodriadMedia alerts are still sitting in the notification tray.
async function updateBadge(serverCount) {
  try {
    // The server sends the true unread total (notifications + chats + missed calls); fall back to the tray count only if it is missing.
    const n = (typeof serverCount === 'number' && serverCount >= 0) ? serverCount : (await self.registration.getNotifications()).length;
    if (self.navigator && self.navigator.setAppBadge) {
      if (n > 0) await self.navigator.setAppBadge(n); else await self.navigator.clearAppBadge();
    }
  } catch (e) { /* badge not supported on this device */ }
}

messaging.onBackgroundMessage((payload) => {
  // FCM/browser automatically displays messages that contain a notification payload.
  // Do not call showNotification again or Android would show duplicate alerts.
  if (payload.notification) return;
  const data = payload.data || {};
  const n = payload.notification || {};
  const isCall = data.type === 'call';
  const title = data.title || n.title || 'GodriadMedia';
  const options = {
    body: data.body || n.body || 'You have a new notification',
    icon: ORIGIN + '/icon-192.png',
    badge: ORIGIN + '/badge-96.png',
    tag: data.tag || ('godriad-' + (data.type || 'notification')),
    data: { url: data.url || '/', callId: data.callId || '', dtoken: data.dtoken || '', uid: data.uid || '', isCall },
    ...(isCall ? { actions: [{ action: 'answer', title: 'Answer' }, { action: 'decline', title: 'Decline' }] } : {}),
    renotify: true,            // buzz/ring again even if the same chat already has an alert
    silent: false,             // use the phone's notification sound
    vibrate: isCall ? VIBRATE_CALL : VIBRATE_MESSAGE,
    requireInteraction: isCall // a call alert stays on screen until answered or dismissed
  };
  // A "Missed call" alert replaces the still-ringing call alert.
  const closeRinging = data.type === 'missed'
    ? self.registration.getNotifications().then(l => l.filter(x => x.data && x.data.isCall).forEach(x => x.close())).catch(() => {})
    : Promise.resolve();
  const count = data.badge !== undefined && data.badge !== '' ? parseInt(data.badge, 10) : undefined;
  // Incoming call: keep ringing (re-alert with sound + long vibration every 4 s for ~28 s) until answered, declined or cancelled.
  const keepRinging = async () => {
    if (!isCall) return;
    for (let i = 0; i < 7; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      const still = await self.registration.getNotifications({ tag: options.tag });
      if (!still.length) return;
      await self.registration.showNotification(title, options);
    }
  };
  return closeRinging.then(() => self.registration.showNotification(title, options)).then(() => updateBadge(Number.isNaN(count) ? undefined : count)).then(keepRinging);
});

self.addEventListener('notificationclose', () => { /* badge stays = real unread count; the app refreshes it when opened */ });

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const nd = event.notification.data || {};
  // Decline: hang up on the caller from the notification itself. The app does not open.
  if (event.action === 'decline' && nd.callId) {
    event.waitUntil(fetch(API + '/push/call-decline', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ callId: nd.callId, uid: nd.uid, token: nd.dtoken }) }).catch(() => {}));
    return;
  }
  let dest = nd.url || '/';
  if (event.action === 'answer' && nd.callId) dest = ORIGIN + '/?go=answer'; // opens the app and picks up the ringing call
  const target = new URL(dest, ORIGIN).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    let opened = false;
    for (const client of windows) {
      if (client.url.startsWith(ORIGIN) && 'focus' in client) {
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        opened = true;
        break;
      }
    }
    if (!opened && clients.openWindow) await clients.openWindow(target);
  })());
});
