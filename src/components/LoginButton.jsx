// ============================================================
// LoginButton Component — Premium Google Auth
// ============================================================

import { useState } from 'react';
import { signInWithGoogle, signOutUser } from '../services/firebase';

const GoogleIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61a5.66 5.66 0 0 1-2.45 3.71v3.08h3.97c2.32-2.14 3.615-5.29 3.615-8.64z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.97-3.08c-1.1.74-2.51 1.18-3.96 1.18-3.05 0-5.63-2.06-6.55-4.83H1.38v3.18C3.37 21.48 7.39 24 12 24z"/>
    <path fill="#FBBC05" d="M5.45 14.36A7.16 7.16 0 0 1 5 12c0-.82.14-1.62.4-2.36V6.46H1.38A11.97 11.97 0 0 0 0 12c0 2.02.5 3.93 1.38 5.64l4.07-3.28z"/>
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43A11.93 11.93 0 0 0 12 0C7.39 0 3.37 2.52 1.38 6.46l4.07 3.18c.92-2.77 3.5-4.89 6.55-4.89z"/>
  </svg>
);

const LoginButton = ({ user, onUserChange }) => {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (loading) return;
    setLoading(true);
    const { user: newUser, error } = await signInWithGoogle();
    if (error) {
      alert(`Đăng nhập thất bại:\n${error}`);
    } else if (newUser) {
      onUserChange(newUser);
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    if (loading) return;
    setLoading(true);
    await signOutUser();
    onUserChange(null);
    setLoading(false);
  };

  if (user) {
    return (
      <button
        className="login-btn-google sign-out"
        onClick={handleLogout}
        disabled={loading}
        title="Đăng xuất khỏi tài khoản"
        id="logout-btn"
      >
        {loading ? 'Đang đăng xuất...' : 'Đăng xuất'}
      </button>
    );
  }

  return (
    <button
      className="login-btn-google sign-in"
      onClick={handleLogin}
      disabled={loading}
      title="Đăng nhập bằng Google"
      id="login-google-btn"
    >
      <GoogleIcon />
      {loading ? 'Đang kết nối...' : 'Đăng nhập Google'}
    </button>
  );
};

export default LoginButton;
