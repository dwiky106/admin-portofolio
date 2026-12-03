// cms/js/firebase-config.js
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDZn6z6uxSLP_-zI6LYD2NvhE7u7mg6geA",
  authDomain: "my-portofolioo.firebaseapp.com",
  projectId: "my-portofolioo",
  storageBucket: "my-portofolioo.firebasestorage.app",
  messagingSenderId: "958621259532",
  appId: "1:958621259532:web:f9d04b4568a4eae5091b29"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);