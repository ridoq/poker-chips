import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getTodayDateString } from '../lib/supabase';
import TrophyShowcase from './TrophyShowcase';

export default function ProfileModal({ isOpen, onClose, onOpenAdmin, targetProfile = null }) {
  const { profile, signOut, claimDailyChips, isSupabaseConfigured } = useAuth();
  const [claiming, setClaiming] = useState(false);

  const viewProfile = targetProfile || profile;
  const isOwnProfile = Boolean(profile && viewProfile && viewProfile.id === profile.id);

  if (!isOpen || !viewProfile) return null;

  const today = getTodayDateString();
  const alreadyClaimedToday = Boolean(viewProfile.last_daily_claim && viewProfile.last_daily_claim >= today);

  const handleClaim = async () => {
    setClaiming(true);
    try {
      await claimDailyChips();
    } finally {
      setClaiming(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content profile-modal-wide">
        <div className="modal-header-bar">
          <h3 className="modal-header-title">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
            </svg>
            <span>{isOwnProfile ? 'Profil & Trophy Saya' : `Profil ${viewProfile.username}`}</span>
          </h3>
          <button type="button" onClick={onClose} className="btn-close-modal" aria-label="Tutup">
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="profile-two-col-layout">
          <div className="profile-col-left">
            <div style={{ textAlign: 'center', marginBottom: '12px' }}>
              <div
                className="nav-avatar-dot"
                style={{ width: '54px', height: '54px', fontSize: '22px', margin: '0 auto 10px' }}
              >
                {(viewProfile.username || 'P')[0]}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>
                {viewProfile.username} {viewProfile.is_admin && <span className="admin-role-tag">ADMIN</span>}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                {isOwnProfile ? (isSupabaseConfigured ? 'Terhubung ke Supabase' : 'Mode Demo Lokal') : 'Profil Pemain'}
              </div>
            </div>

            <div className="profile-chips-banner">
              <div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Saldo Chips Akun</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--poker-green)' }}>
                  {Number(viewProfile.chips ?? 0).toLocaleString('id-ID')} <span style={{ fontSize: '11px', fontWeight: 600 }}>CHIPS</span>
                </div>
              </div>
              {isOwnProfile && (
                alreadyClaimedToday ? (
                  <span className="daily-claimed-pill">Bonus Diklaim</span>
                ) : (
                  <button
                    type="button"
                    disabled={claiming}
                    onClick={handleClaim}
                    className="btn-submit btn-emerald"
                    style={{ width: 'auto', margin: 0, padding: '8px 12px', fontSize: '12px' }}
                  >
                    {claiming ? '...' : '+2.000 Harian'}
                  </button>
                )
              )}
            </div>

            <div className="stats-grid-3">
              <div className="stat-card">
                <div className="stat-card-value mono">{viewProfile.total_champion ?? 0}</div>
                <div className="stat-card-label">Juara 1</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-value mono">{viewProfile.total_games ?? 0}</div>
                <div className="stat-card-label">Total Game</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-value mono">{Number(viewProfile.winrate ?? 0).toFixed(1)}%</div>
                <div className="stat-card-label">Winrate</div>
              </div>
            </div>

            {isOwnProfile && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
                {profile.is_admin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin?.();
                    }}
                    className="btn-submit btn-apple-secondary"
                    style={{ margin: 0 }}
                  >
                    Admin Panel
                  </button>
                )}
                <button type="button" onClick={handleLogout} className="btn-submit btn-emerald" style={{ margin: 0 }}>
                  Logout
                </button>
              </div>
            )}
          </div>

          <div className="profile-col-right">
            <TrophyShowcase achievements={viewProfile.achievements || {}} />
          </div>
        </div>
      </div>
    </div>
  );
}
