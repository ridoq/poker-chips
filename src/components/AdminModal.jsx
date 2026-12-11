import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AdminModal({ isOpen, onClose }) {
  const { profile, adminListUsers, adminSetUserChips, isSupabaseConfigured } = useAuth();
  const [users, setUsers] = useState([]);
  const [draftChips, setDraftChips] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadUsers = async () => {
    setLoading(true);
    setFeedback({ type: '', text: '' });
    try {
      const list = await adminListUsers();
      setUsers(list);
      const map = {};
      list.forEach((u) => {
        map[u.id] = String(u.chips ?? 0);
      });
      setDraftChips(map);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal memuat daftar akun.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && profile?.is_admin) {
      loadUsers();
    }
  }, [isOpen, profile?.is_admin]);

  if (!isOpen || !profile?.is_admin) return null;

  const filtered = users.filter((u) =>
    String(u.username || '').toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleAdjust = (userId, deltaOrExact, isExact = false) => {
    setDraftChips((prev) => {
      const current = Number(prev[userId] || 0);
      const next = isExact ? deltaOrExact : Math.max(0, current + deltaOrExact);
      return { ...prev, [userId]: String(next) };
    });
  };

  const handleSave = async (u) => {
    setSavingId(u.id);
    setFeedback({ type: '', text: '' });
    try {
      const targetVal = Number(draftChips[u.id]);
      const updated = await adminSetUserChips(u.id, targetVal);
      setUsers((prev) => prev.map((item) => (item.id === u.id ? updated : item)));
      setDraftChips((prev) => ({ ...prev, [u.id]: String(updated.chips) }));
      setFeedback({
        type: 'success',
        text: `Chips ${u.username} berhasil diubah ke ${Number(updated.chips).toLocaleString('id-ID')}.`
      });
      if (typeof window.showToast === 'function') {
        window.showToast(`Chips ${u.username} diperbarui!`, 'success');
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal memperbarui chips.' });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '580px' }}>
        <div className="modal-header-bar">
          <h3 className="modal-header-title">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>Admin Panel &mdash; Kelola Chips Akun</span>
          </h3>
          <button type="button" onClick={onClose} className="btn-close-modal" aria-label="Tutup">
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {!isSupabaseConfigured && (
          <div className="auth-banner-note">
            <strong>Mode Demo Lokal:</strong> Menampilkan akun yang tersimpan di browser ini. Di Supabase produksi, hanya user dengan <code>is_admin = true</code> yang bisa mengakses panel ini.
          </div>
        )}

        {feedback.text && (
          <div className={feedback.type === 'error' ? 'auth-error-box' : 'admin-success-box'}>
            {feedback.text}
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Cari username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" onClick={loadUsers} className="btn-icon-nav" style={{ whiteSpace: 'nowrap', padding: '0 14px' }}>
            Refresh
          </button>
        </div>

        <div className="admin-users-list">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '13px' }}>
              Memuat daftar akun...
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '13px' }}>
              Tidak ada akun ditemukan.
            </div>
          ) : (
            filtered.map((u) => (
              <div key={u.id} className="admin-user-row">
                <div className="admin-user-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="nav-avatar-dot">{(u.username || 'P')[0]}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>
                        {u.username}{' '}
                        {u.is_admin && <span className="admin-role-tag">ADMIN</span>}
                        {u.id === profile.id && <span className="admin-self-tag">Anda</span>}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        Saat ini: <strong className="mono">{Number(u.chips ?? 0).toLocaleString('id-ID')}</strong> chips &middot; {u.total_games ?? 0} games
                      </div>
                    </div>
                  </div>
                </div>

                <div className="admin-user-controls">
                  <input
                    type="number"
                    min="0"
                    step="500"
                    className="form-input mono admin-chips-input"
                    value={draftChips[u.id] ?? String(u.chips ?? 0)}
                    onChange={(e) =>
                      setDraftChips((prev) => ({ ...prev, [u.id]: e.target.value }))
                    }
                  />
                  <button type="button" onClick={() => handleAdjust(u.id, 1000)} className="btn-preset">+1K</button>
                  <button type="button" onClick={() => handleAdjust(u.id, 5000)} className="btn-preset">+5K</button>
                  <button type="button" onClick={() => handleAdjust(u.id, 20000, true)} className="btn-preset">20K</button>
                  <button
                    type="button"
                    disabled={savingId === u.id}
                    onClick={() => handleSave(u)}
                    className="btn-submit btn-emerald admin-save-btn"
                  >
                    {savingId === u.id ? '...' : 'Simpan'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
