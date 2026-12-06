// Receives push notifications while GodriadMedia is closed or in the background.
// FCM shows the notification (title = the person's name, text written by the server) and opens the link when it is tapped.
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: "AIzaSyCgarrQ8qhlSzEv9z3CcaUrqW2JAsjbZv0",
  authDomain: "godriadmedia-35ecd.firebaseapp.com",
  databaseURL: "https://godriadmedia-35ecd-default-rtdb.firebaseio.com",
  projectId: "godriadmedia-35ecd",
  storageBucket: "godriadmedia-35ecd.firebasestorage.app",
  messagingSenderId: "142375602394",
  appId: "1:142375602394:web:a20922e5bd6eb38b2e3de3"
});
firebase.messaging();
