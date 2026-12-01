/* GodriadMedia service worker v2 - STRICT MODE
   - Does NOT cache anything (no Cache API, no stored responses).
   - Deletes every cache left behind by the old v1 worker.
   - Keeps: notifications, notification tap, app-badge messages. */

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* No fetch handler on purpose: every request goes straight to the network
   and the browser's normal HTTP rules (your Cache-Control headers) apply. */

self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'GM_SET_BADGE') {
    try {
      if (d.count > 0 && self.navigator && self.navigator.setAppBadge) {
        self.navigator.setAppBadge(d.count);
      } else if (self.navigator && self.navigator.clearAppBadge) {
        self.navigator.clearAppBadge();
      }
    } catch (err) {}
  }
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './index.html';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) return list[i].focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
