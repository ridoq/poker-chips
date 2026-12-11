import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ isOpen, initialTab = 'login', onClose }) {
  const { signIn, signUp, isSupabaseConfigured } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await signIn(username, password);
      } else {
        await signUp(username, password);
      }
      setUsername('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err?.message || 'Terjadi kesalahan saat autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '420px' }}>
        <div className="modal-header-bar">
          <h3 className="modal-header-title">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>{tab === 'login' ? 'Masuk Akun PokerChips' : 'Daftar Akun Baru'}</span>
          </h3>
          <button type="button" onClick={onClose} className="btn-close-modal" aria-label="Tutup">
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
            onClick={() => {
              setTab('login');
              setError('');
            }}
          >
            Masuk
          </button>
          <button
            type="button"
            className={`auth-tab ${tab === 'register' ? 'active' : ''}`}
            onClick={() => {
              setTab('register');
              setError('');
            }}
          >
            Daftar
          </button>
        </div>

        {!isSupabaseConfigured && (
          <div className="auth-banner-note">
            <strong>Mode Demo Lokal:</strong> File <code>.env</code> Supabase belum diisi, sehingga akun sementara disimpan di browser lokal. Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di <code>.env</code> untuk sinkronisasi online.
          </div>
        )}

        {error && <div className="auth-error-box">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="authUsername">Username</label>
            <input
              id="authUsername"
              type="text"
              required
              minLength={3}
              maxLength={20}
              autoComplete="username"
              placeholder="Contoh: ridoo_poker"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="authPassword">Password</label>
            <input
              id="authPassword"
              type="password"
              required
              minLength={6}
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              placeholder="Minimal 6 karakter"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-submit btn-emerald" style={{ marginTop: '8px' }}>
            {submitting ? 'Memproses...' : tab === 'login' ? 'Masuk Sekarang' : 'Buat Akun'}
          </button>
        </form>
      </div>
    </div>
  );
}
