// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAfMV5PGYwsV979A8Vp1rXEiXvWyPnrcxs",
  authDomain: "mindful-campus-381dc.firebaseapp.com",
  projectId: "mindful-campus-381dc",
  storageBucket: "mindful-campus-381dc.firebasestorage.app",
  messagingSenderId: "32514078963",
  appId: "1:32514078963:web:e42f798de23e950b199f86"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

console.log('🔥 Firebase connected');