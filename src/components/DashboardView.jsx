import React from 'react';
import { useAuth } from '../context/AuthContext';
import { enterLobby, openSettingsModal } from '../engine/pokerEngine';

export default function DashboardView() {
  const { profile } = useAuth();

  return (
    <section id="viewDashboard" className="dashboard-wrapper">
      <div className="card-box dashboard-card">
        <div className="dashboard-emblem" aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C9 7 4 10.5 4 14.5C4 17.5 6.5 19.5 9 19.5C10.4 19.5 11.4 18.8 12 18C12.6 18.8 13.6 19.5 15 19.5C17.5 19.5 20 17.5 20 14.5C20 10.5 15 7 12 2ZM10.5 19.5L9 22H15L13.5 19.5H10.5Z" />
          </svg>
        </div>

        <span className="badge-tag" style={{ marginBottom: '10px' }}>
          Offline &amp; Online Companion
        </span>

        <h1 className="hero-title dashboard-title">
          PokerChips <span className="hero-gold">Companion</span>
        </h1>
        <p className="hero-desc dashboard-subtitle">
          {profile
            ? `Selamat datang kembali, ${profile.username}. Siap bermain di meja tongkrongan atau online?`
            : 'Kelola chip poker di meja tongkrongan atau main bareng teman secara online dengan bot bandar otomatis.'}
        </p>

        <div className="dashboard-actions">
          <button
            id="btnDashboardStart"
            type="button"
            onClick={enterLobby}
            className="btn-submit btn-emerald dashboard-btn"
          >
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <polygon points="6 3 20 12 6 21 6 3" />
            </svg>
            <span>Mulai</span>
          </button>

          <button
            id="btnDashboardSettings"
            type="button"
            onClick={openSettingsModal}
            className="btn-submit btn-apple-secondary dashboard-btn"
          >
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Setting</span>
          </button>
        </div>

        <div id="dashboardPrefSummary" className="dashboard-pref-pill">
          SFX: 100%
        </div>

        {profile && (
          <div className="dashboard-user-stats dashboard-user-stats-4">
            <div className="dashboard-stat-mini">
              <strong className="mono" style={{ color: 'var(--poker-green)' }}>
                {Number(profile.chips ?? 0).toLocaleString('id-ID')}
              </strong>
              <span>Chips Akun</span>
            </div>
            <div className="dashboard-stat-mini">
              <strong className="mono">{profile.total_champion ?? 0}</strong>
              <span>Juara 1</span>
            </div>
            <div className="dashboard-stat-mini">
              <strong className="mono">{profile.total_games ?? 0}</strong>
              <span>Total Games</span>
            </div>
            <div className="dashboard-stat-mini">
              <strong className="mono">{Number(profile.winrate ?? 0).toFixed(1)}%</strong>
              <span>Winrate (Top 1-3)</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
