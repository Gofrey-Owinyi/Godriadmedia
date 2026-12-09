UPLOAD ORDER (back up your current files first)
1) RENDER: replace your backend entry file with 2-RENDER-backend/godriadmedia-backend-final.js (keep the same file name Render already runs, e.g. index.js). Keep all environment variables. Make sure PUSH_ENABLED=1 is set. Wait until it says Live.
2) VERCEL: upload everything in 1-VERCEL-website to the site root. index.html replaces your current one; sw.js replaces your old sw.js (keep a copy of the old one); manifest.json stays as it is.
3) FIREBASE: Firestore > Rules > paste 3-FIREBASE-rules/firestore.rules > Publish. Do this last.

CHECK PUSH NOTIFICATIONS (needs 2 phones, 2 accounts)
a) Phone A: open the app in Chrome, Settings > Notifications > turn on, allow when Android asks.
b) Close the app on phone A completely. On phone B send A a message, then call A, then like A's post.
c) Phone A should show 3 alerts with the sender's name. If none: Render logs "[FCM ERROR]" tells why. Usual causes: PUSH_ENABLED not 1, notifications blocked in Android settings, or VAPID key mismatch in Firebase > Project settings > Cloud Messaging.
