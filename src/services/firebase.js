// ============================================================
// Firebase Authentication Service — AXIS AI (axisai-4b3c2)
// ============================================================

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { getAnalytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Kiểm tra Firebase đã được cấu hình chưa
const isFirebaseConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY'
);

let app  = null;
let auth = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  app  = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  // Analytics (chỉ chạy trên browser, không chạy trong SSR)
  if (typeof window !== 'undefined') {
    try { getAnalytics(app); } catch (_) { /* bỏ qua nếu analytics không khả dụng */ }
  }
}

/**
 * Đăng nhập bằng Google
 */
export const signInWithGoogle = async () => {
  if (!isFirebaseConfigured) {
    console.warn('[Firebase] Chưa cấu hình - chạy ở chế độ demo');
    return {
      user: {
        uid: 'demo-user-001',
        displayName: 'Demo User',
        email: 'demo@axis-ai.app',
        photoURL: null,
      },
      error: null,
    };
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, error: null };
  } catch (error) {
    console.error('[Firebase] Lỗi đăng nhập:', error);
    // Thông báo lỗi thân thiện hơn
    let msg = error.message;
    if (error.code === 'auth/unauthorized-domain') {
      msg = 'Domain chưa được xác thực trong Firebase. Vui lòng thêm domain vào Firebase Console → Authentication → Authorized domains.';
    } else if (error.code === 'auth/popup-blocked') {
      msg = 'Popup bị chặn. Vui lòng cho phép popup trong trình duyệt và thử lại.';
    } else if (error.code === 'auth/popup-closed-by-user') {
      msg = 'Bạn đã đóng cửa sổ đăng nhập. Vui lòng thử lại.';
    }
    return { user: null, error: msg };
  }
};

/**
 * Đăng xuất
 */
export const signOutUser = async () => {
  if (!isFirebaseConfigured) return { error: null };
  try {
    await signOut(auth);
    return { error: null };
  } catch (error) {
    console.error('[Firebase] Lỗi đăng xuất:', error);
    return { error: error.message };
  }
};

/**
 * Lắng nghe trạng thái Auth thay đổi
 */
export const onAuthChange = (callback) => {
  if (!isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};

export { auth, isFirebaseConfigured };
