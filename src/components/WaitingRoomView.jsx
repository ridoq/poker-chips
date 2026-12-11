import React from 'react';
import { copyRoomLink, showQRModal } from '../engine/pokerEngine';

export default function WaitingRoomView({ onOpenInviteFriends }) {
  return (
    <section id="viewWaiting" className="hidden waiting-wrapper">
      <div className="waiting-box">
        <div className="waiting-status-pill">
          <span className="dot-pulse"></span>
          <span>Menunggu Pemain Bergabung</span>
        </div>

        <div className="room-code-display">
          <span id="waitRoomCode" className="mono">PK-0000</span>
          <button type="button" onClick={copyRoomLink} className="btn-code-action" title="Salin Link Room">
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </button>
          <button type="button" onClick={showQRModal} className="btn-code-action" title="Scan QR Code">
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
            </svg>
          </button>
          <button
            id="btnWaitInviteFriends"
            type="button"
            onClick={onOpenInviteFriends}
            className="btn-code-action btn-invite-hero"
            title="Invite Teman ke Meja"
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" x2="19" y1="8" y2="14" />
              <line x1="22" x2="16" y1="11" y2="11" />
            </svg>
            <span>Invite</span>
          </button>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
          Bagikan link atau kode di atas ke teman-temanmu di meja!
        </p>

        <div className="specs-grid">
          <div>
            <div className="spec-title">Pemain</div>
            <div id="waitPlayerCount" className="spec-val">0/8</div>
          </div>
          <div>
            <div className="spec-title">Chip Awal</div>
            <div id="waitStartingChips" className="spec-val mono" style={{ color: 'var(--gold)' }}>5.000</div>
          </div>
          <div>
            <div className="spec-title">Bit Awal</div>
            <div id="waitBlinds" className="spec-val mono">SB 20 / BB 40</div>
          </div>
        </div>
      </div>

      <div className="player-list-title">Daftar Pemain di Meja Online</div>
      <div id="waitPlayerList" className="player-list-box"></div>

      <div id="waitHostControls"></div>
    </section>
  );
}
