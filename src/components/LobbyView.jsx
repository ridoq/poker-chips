import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  addOfflinePlayer,
  backToDashboard,
  handleCreateOnlineRoom,
  handleJoinOnlineRoom,
  startOfflineGame,
  switchMode
} from '../engine/pokerEngine';

export default function LobbyView({ mode, onOpenAuth }) {
  const { profile } = useAuth();
  const isOnlineBotMode = mode === 'online';
  return (
    <section id="viewLobby" className="hidden">
      <div className="hero-intro">
        <div style={{ marginBottom: '14px' }}>
          <button type="button" onClick={backToDashboard} className="btn-back-dashboard">
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span>Kembali ke Dashboard</span>
          </button>
        </div>

        <h1 className="hero-title" style={{ marginBottom: '8px' }}>
          Pilih <span className="hero-gold">Mode Permainan</span>
        </h1>
        <p className="hero-desc" style={{ marginBottom: '22px' }}>
          Pilih salah satu dari 3 mode di bawah ini untuk mulai mengatur meja permainan.
        </p>

        {/* 3 Mode Cards */}
        <div className="mode-cards-grid">
          <button id="tabOffline" type="button" onClick={() => switchMode('offline')} className="mode-card-btn">
            <div className="card-icon-badge emerald">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <rect width="18" height="18" x="3" y="3" rx="2" />
                <path d="M8 8h.01" />
                <path d="M16 8h.01" />
                <path d="M8 16h.01" />
                <path d="M16 16h.01" />
                <path d="M12 12h.01" />
              </svg>
            </div>
            <div className="mode-card-title">Offline (1 Meja)</div>
            <p className="mode-card-desc">
              Kartu remi fisik di meja tongkrongan, chip &amp; pot dikelola bareng di 1 layar.
            </p>
            <span className="mode-card-cta">Pilih Mode &rarr;</span>
          </button>

          <button id="tabIrlP2p" type="button" onClick={() => switchMode('irl_p2p')} className="mode-card-btn">
            <div className="card-icon-badge blue">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
                <path d="M12 18h.01" />
              </svg>
            </div>
            <div className="mode-card-title">Offline Multi-HP</div>
            <p className="mode-card-desc">
              Kartu tetap fisik, tapi tiap pemain pakai HP masing-masing untuk taruhan &amp; chat.
            </p>
            <span className="mode-card-cta">Pilih Mode &rarr;</span>
          </button>

          <button id="tabOnline" type="button" onClick={() => switchMode('online')} className="mode-card-btn">
            <div className="card-icon-badge gold">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                <path d="M2 12h20" />
              </svg>
            </div>
            <div className="mode-card-title">Online (Bot Bandar)</div>
            <p className="mode-card-desc">
              Main jarak jauh via WebRTC lengkap dengan pembagi kartu &amp; evaluator otomatis.
            </p>
            <span className="mode-card-cta">Pilih Mode &rarr;</span>
          </button>
        </div>
      </div>

      {/* PANEL 1: MODE OFFLINE */}
      <div id="panelOffline" className="card-box hidden" style={{ maxWidth: '620px', margin: '0 auto', width: '100%' }}>
        <div className="card-header-bar">
          <div className="card-icon-badge emerald">
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M8 8h.01" />
              <path d="M16 16h.01" />
              <path d="M12 12h.01" />
            </svg>
          </div>
          <div>
            <h2 className="card-title">Mode Offline (1 Layar Meja Tengah)</h2>
            <p className="card-subtitle">Kartu remi fisik dipegang masing-masing pemain, chip &amp; pot dikelola di sini</p>
          </div>
        </div>

        <div>
          <div className="form-group">
            <label className="form-label">Daftar Pemain di Meja (2 &ndash; 10 Orang)</label>
            <div id="offlinePlayerTags" className="player-tags-container"></div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                id="offlinePlayerInput"
                placeholder="Tambah nama pemain..."
                className="form-input"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addOfflinePlayer();
                  }
                }}
              />
              <button
                type="button"
                onClick={addOfflinePlayer}
                className="btn-icon-nav btn-add-player"
                style={{ whiteSpace: 'nowrap', padding: '0 16px' }}
              >
                + Tambah
              </button>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Chip Awal / Orang</label>
              <select id="offlineStartingChips" className="form-select" defaultValue="5000">
                <option value="1000">1.000 Chip</option>
                <option value="2500">2.500 Chip</option>
                <option value="5000">5.000 Chip</option>
                <option value="10000">10.000 Chip</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Bit Awal (SB)</label>
              <select id="offlineInitialSB" className="form-select" defaultValue="20">
                <option value="10">SB 10 (BB 20)</option>
                <option value="20">SB 20 (BB 40)</option>
                <option value="50">SB 50 (BB 100)</option>
                <option value="100">SB 100 (BB 200)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Kenaikan Bit</label>
            <select id="offlineBlindRule" className="form-select" defaultValue="every_round">
              <option value="every_round">Tiap Putaran (+10)</option>
              <option value="every_3_hands">Tiap 3 Putaran (x1.5)</option>
              <option value="every_5_hands">Tiap 5 Putaran (x2)</option>
              <option value="fixed">Tetap (Manual)</option>
            </select>
          </div>

          <button type="button" onClick={startOfflineGame} className="btn-submit btn-emerald" style={{ marginTop: '10px' }}>
            <span>Mulai Main di Meja Ini</span>
            <span>&rarr;</span>
          </button>
        </div>

        <div className="tip-box" style={{ marginTop: '16px' }}>
          <svg width="16" height="16" style={{ flexShrink: 0 }} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
          <span>Taruh laptop / tablet ini di tengah meja tongkrongan. Tombol aksi Check, Call, Raise, Fold tinggal dipencet pemain yang sedang dapat giliran.</span>
        </div>
      </div>

      {/* PANEL 2: MODE ONLINE (WEBRTC + BOT BANDAR) */}
      <div id="panelOnline" className="hidden" style={{ maxWidth: '900px', margin: '0 auto', width: '100%' }}>
        {isOnlineBotMode && (
          <div className={profile ? 'online-auth-banner is-ok' : 'online-auth-banner is-warn'}>
            {profile ? (
              <div>
                <strong>Akun Aktif: {profile.username}</strong> &middot; Saldo tersedia:{' '}
                <span className="mono" style={{ fontWeight: 700, color: 'var(--poker-green)' }}>
                  {Number(profile.chips ?? 0).toLocaleString('id-ID')} Chips
                </span>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Buy-in diambil dari saldo akun dan sisa chips akan dikembalikan saat keluar meja.
                </div>
              </div>
            ) : (
              <>
                <div>
                  <strong>Login Diperlukan untuk Mode Online</strong>
                  <div style={{ fontSize: '11.5px', marginTop: '2px' }}>
                    Masuk atau daftar akun dulu (dapat 20.000 chips gratis) untuk bermain Online.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth?.('login')}
                  className="btn-submit btn-emerald"
                  style={{ width: 'auto', margin: 0, padding: '8px 14px', fontSize: '12.5px', whiteSpace: 'nowrap' }}
                >
                  Masuk / Daftar
                </button>
              </>
            )}
          </div>
        )}

        <div className="grid-2">
          <div className="card-box">
            <div>
              <div className="card-header-bar">
                <div className="card-icon-badge emerald">
                  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M12 8V4H8" />
                    <rect width="16" height="12" x="4" y="8" rx="2" />
                    <path d="M2 14h2" />
                    <path d="M20 14h2" />
                    <path d="M15 13v2" />
                    <path d="M9 13v2" />
                  </svg>
                </div>
                <div>
                  <h2 className="card-title">Buat Room</h2>
                  <p className="card-subtitle">Host Meja &amp; Pengaturan Buy-In</p>
                </div>
              </div>

              <form onSubmit={(e) => handleCreateOnlineRoom(e)}>
                {!isOnlineBotMode && (
                  <div className="form-group">
                    <label className="form-label">Nama Anda (Host)</label>
                    <input
                      type="text"
                      id="onlineHostName"
                      required
                      placeholder="Contoh: Ridoo"
                      defaultValue={profile?.username || 'Host'}
                      className="form-input"
                    />
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{isOnlineBotMode ? 'Buy-In Meja' : 'Chip Awal'}</label>
                    <select id="onlineStartingChips" className="form-select" defaultValue="5000">
                      <option value="1000">1.000 Chip</option>
                      <option value="2500">2.500 Chip</option>
                      <option value="5000">5.000 Chip</option>
                      <option value="10000">10.000 Chip</option>
                      <option value="20000">20.000 Chip</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bit Awal (SB)</label>
                    <select id="onlineInitialSB" className="form-select" defaultValue="20">
                      <option value="10">SB 10 (BB 20)</option>
                      <option value="20">SB 20 (BB 40)</option>
                      <option value="50">SB 50 (BB 100)</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Kenaikan Bit</label>
                    <select id="onlineBlindRule" className="form-select" defaultValue="every_round">
                      <option value="every_round">Tiap Putaran (+10)</option>
                      <option value="every_3_hands">Tiap 3 Putaran (x1.5)</option>
                      <option value="fixed">Tetap</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Maks. Pemain</label>
                    <select id="onlineMaxPlayers" className="form-select" defaultValue="8">
                      <option value="4">4 Pemain</option>
                      <option value="6">6 Pemain</option>
                      <option value="8">8 Pemain</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn-submit btn-gold">
                  <span>{isOnlineBotMode ? 'Buat Room Online' : 'Buat Room Multi-HP'}</span>
                  <span>&rarr;</span>
                </button>
              </form>
            </div>

            <div className="tip-box">
              <svg width="16" height="16" style={{ flexShrink: 0 }} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
              <span>Bagikan tautan room agar tiap pemain mengontrol taruhan &amp; aksi dari perangkat masing-masing.</span>
            </div>
          </div>

          <div className="card-box">
            <div>
              <div className="card-header-bar">
                <div className="card-icon-badge blue">
                  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
                    <path d="M12 18h.01" />
                  </svg>
                </div>
                <div>
                  <h2 className="card-title">Gabung Room</h2>
                  <p className="card-subtitle">Masuk lewat HP via kode room atau tautan teman</p>
                </div>
              </div>

              <form onSubmit={(e) => handleJoinOnlineRoom(e)}>
                <div className="form-group">
                  <label className="form-label">Kode Room</label>
                  <input
                    type="text"
                    id="onlineJoinCode"
                    required
                    placeholder="Contoh: PK-7492"
                    className="form-input mono"
                    style={{ textTransform: 'uppercase', fontSize: '16px', letterSpacing: '2px' }}
                  />
                </div>

                {!isOnlineBotMode && (
                  <div className="form-group">
                    <label className="form-label">Nama Anda</label>
                    <input
                      type="text"
                      id="onlineJoinName"
                      required
                      placeholder="Masukkan nama panggilanmu"
                      defaultValue={profile?.username || ''}
                      className="form-input"
                    />
                  </div>
                )}

                <button type="submit" className="btn-submit btn-blue" style={{ marginTop: isOnlineBotMode ? '16px' : '24px' }}>
                  <span>{isOnlineBotMode ? 'Gabung ke Meja Online' : 'Gabung ke Meja Multi-HP'}</span>
                  <span>&rarr;</span>
                </button>
              </form>
            </div>

            <div className="tip-box">
              <svg width="16" height="16" style={{ flexShrink: 0 }} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                <path d="M2 12h20" />
              </svg>
              <span>Koneksi Peer-to-Peer WebRTC langsung antar perangkat tanpa server perantara.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
