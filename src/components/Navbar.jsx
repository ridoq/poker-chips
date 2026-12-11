import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  backToDashboard,
  copyRoomLink,
  leaveRoom,
  openCardRankModal,
  openChatModal,
  openSettingsModal,
  render as renderPoker,
  showQRModal
} from '../engine/pokerEngine';

export default function Navbar({
  inRoom,
  mode,
  roundStage,
  unreadChats = 0,
  onOpenAuth,
  onOpenProfile,
  onOpenFriends,
  onOpenAdmin
}) {
  const { profile, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isOnlineGameStarted =
    Boolean(inRoom) && mode === 'online' && Boolean(roundStage) && roundStage !== 'waiting';

  const handleBrandClick = () => {
    if (!inRoom) backToDashboard();
    else renderPoker();
  };

  const runDrawerAction = (fn) => {
    setDrawerOpen(false);
    fn?.();
  };

  if (isOnlineGameStarted) {
    return (
      <>
        <button
          id="btnGameHamburger"
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="floating-menu-btn"
          title="Menu Meja"
          aria-label="Buka Menu"
        >
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
            <line x1="4" x2="20" y1="6" y2="6" />
            <line x1="4" x2="20" y1="12" y2="12" />
            <line x1="4" x2="20" y1="18" y2="18" />
          </svg>
        </button>

        <div className="floating-top-actions">
          <button
            id="btnGameCardRank"
            type="button"
            onClick={openCardRankModal}
            className="floating-action-btn"
            title="Panduan Card Rank"
            aria-label="Panduan Card Rank"
          >
            <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
            </svg>
          </button>

          <button
            id="btnGameChat"
            type="button"
            onClick={openChatModal}
            className="floating-action-btn"
            title="Chat Room"
            aria-label="Chat Room"
          >
            <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            {unreadChats > 0 && (
              <span className="floating-unread-dot">{unreadChats > 9 ? '9+' : unreadChats}</span>
            )}
          </button>
        </div>

        {drawerOpen && (
          <div className="game-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
            <aside className="game-drawer-panel" onClick={(e) => e.stopPropagation()}>
              <div className="game-drawer-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="brand-icon" style={{ width: '32px', height: '32px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C9 7 4 10.5 4 14.5C4 17.5 6.5 19.5 9 19.5C10.4 19.5 11.4 18.8 12 18C12.6 18.8 13.6 19.5 15 19.5C17.5 19.5 20 17.5 20 14.5C20 10.5 15 7 12 2ZM10.5 19.5L9 22H15L13.5 19.5H10.5Z" />
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>Menu Meja</div>
                    {profile && (
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {profile.username} &middot;{' '}
                        <span className="mono" style={{ color: 'var(--poker-green)', fontWeight: 700 }}>
                          {Number(profile.chips ?? 0).toLocaleString('id-ID')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <button type="button" onClick={() => setDrawerOpen(false)} className="btn-close-modal" aria-label="Tutup">
                  <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>

              <div className="game-drawer-list">
                {profile && (
                  <button type="button" onClick={() => runDrawerAction(onOpenProfile)} className="game-drawer-item">
                    <span>Profil &amp; Trophy</span>
                  </button>
                )}

                {profile && (
                  <button type="button" onClick={() => runDrawerAction(onOpenFriends)} className="game-drawer-item">
                    <span>Teman &amp; Cari Pemain</span>
                  </button>
                )}

                <button type="button" onClick={() => runDrawerAction(copyRoomLink)} className="game-drawer-item">
                  <span>Salin Link Room</span>
                </button>

                <button type="button" onClick={() => runDrawerAction(showQRModal)} className="game-drawer-item">
                  <span>QR Code Meja</span>
                </button>

                <button type="button" onClick={() => runDrawerAction(openSettingsModal)} className="game-drawer-item">
                  <span>Setting (SFX)</span>
                </button>

                <button type="button" onClick={() => runDrawerAction(leaveRoom)} className="game-drawer-item is-danger">
                  <span>Keluar Room</span>
                </button>
              </div>
            </aside>
          </div>
        )}
      </>
    );
  }

  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand-wrapper" onClick={handleBrandClick}>
          <div className="brand-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C9 7 4 10.5 4 14.5C4 17.5 6.5 19.5 9 19.5C10.4 19.5 11.4 18.8 12 18C12.6 18.8 13.6 19.5 15 19.5C17.5 19.5 20 17.5 20 14.5C20 10.5 15 7 12 2ZM10.5 19.5L9 22H15L13.5 19.5H10.5Z" />
            </svg>
          </div>
          <div>
            <div className="brand-title">
              <span>PokerChips</span>
              <span className="badge-tag">Offline &amp; Online</span>
            </div>
            <div className="brand-desc">Virtual chip stack &amp; bot bandar otomatis</div>
          </div>
        </div>

        <div className="header-actions">
          {!profile ? (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="btn-icon-nav btn-auth-login"
              title="Masuk atau Daftar Akun"
            >
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" x2="3" y1="12" y2="12" />
              </svg>
              <span>Masuk / Daftar</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenProfile}
                className="nav-profile-pill"
                title="Lihat Profil, Trophy & Saldo Chips"
              >
                <span className="nav-avatar-dot">{(profile.username || 'P')[0]}</span>
                <span>{profile.username}</span>
                <span className="nav-chips-tag mono">{Number(profile.chips ?? 0).toLocaleString('id-ID')}</span>
              </button>

              <button
                id="btnFriendsNav"
                type="button"
                onClick={onOpenFriends}
                className="btn-icon-nav"
                title="Daftar Teman & Cari Username"
              >
                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span className="hide-xs">Teman</span>
              </button>

              {profile.is_admin && !inRoom && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="btn-icon-nav"
                  title="Admin Panel Chips"
                >
                  <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <span className="hide-xs">Admin</span>
                </button>
              )}

              <button
                type="button"
                onClick={openSettingsModal}
                className="btn-icon-nav"
                title="Pengaturan SFX"
              >
                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>

              {!inRoom && (
                <button
                  type="button"
                  onClick={signOut}
                  className="btn-icon-nav btn-danger-nav"
                  title="Logout"
                >
                  <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" x2="9" y1="12" y2="12" />
                  </svg>
                  <span className="hide-xs">Logout</span>
                </button>
              )}
            </>
          )}

          {inRoom && (
            <>
              <button
                id="btnChatNav"
                type="button"
                onClick={openChatModal}
                className="btn-icon-nav hidden"
                title="Chat Dalam Room"
                style={{ position: 'relative' }}
              >
                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span className="hide-xs">Chat</span>
                <span id="chatUnreadBadge" className="chat-unread-badge hidden">0</span>
              </button>

              <button type="button" onClick={leaveRoom} className="btn-icon-nav btn-danger-nav" title="Keluar Room">
                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
