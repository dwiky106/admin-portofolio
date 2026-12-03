// cms/js/auth-guard.js
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { auth } from './firebase-config.js';

// Menjalankan callback hanya jika user sudah login.
// Jika belum login, user akan diarahkan ke halaman login.
export function requireAuth(onReady) {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.replace('index.html');
      return;
    }
    onReady(user);
  });
}