import React from 'react';
import {
  closeCardRankModal,
  closeChatModal,
  closeHistoryModal,
  closePodiumModal,
  closeQRModal,
  closeRaiseModal,
  closeRebuyModal,
  closeShowdownModal,
  confirmRaise,
  copyRoomLink,
  handleSendChat,
  leaveRoom,
  onSliderRaiseChange,
  setQuickRaise,
  settleWinnerOffline
} from '../engine/pokerEngine';

export default function PokerModals() {
  return (
    <>
      {/* Modal: Card Rank Guide */}
      <div
        id="cardRankModal"
        className="modal-overlay hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeCardRankModal();
        }}
      >
        <div className="modal-content card-rank-modal">
          <div className="modal-header">
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
                <span>Panduan Urutan Kartu Poker (Card Rank)</span>
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                Dari kombinasi tertinggi (#1) hingga terendah (#10)
              </p>
            </div>
            <button type="button" onClick={closeCardRankModal} className="btn-close-modal" aria-label="Tutup">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
          <div className="card-rank-list">
            <div className="rank-row" data-hand-rank="10"><span className="rank-num">#1</span><div className="rank-info"><strong>Royal Flush</strong><small>10-J-Q-K-A suit sama</small></div><div className="rank-cards"><span className="rc-black is-core">10<b>♠</b></span><span className="rc-black is-core">J<b>♠</b></span><span className="rc-black is-core">Q<b>♠</b></span><span className="rc-black is-core">K<b>♠</b></span><span className="rc-black is-core">A<b>♠</b></span></div></div>
            <div className="rank-row" data-hand-rank="9"><span className="rank-num">#2</span><div className="rank-info"><strong>Straight Flush</strong><small>5 kartu urut, suit sama</small></div><div className="rank-cards"><span className="rc-red is-core">5<b>♥</b></span><span className="rc-red is-core">6<b>♥</b></span><span className="rc-red is-core">7<b>♥</b></span><span className="rc-red is-core">8<b>♥</b></span><span className="rc-red is-core">9<b>♥</b></span></div></div>
            <div className="rank-row" data-hand-rank="8"><span className="rank-num">#3</span><div className="rank-info"><strong>Four of a Kind</strong><small>4 kartu angka sama</small></div><div className="rank-cards"><span className="rc-black is-core">Q<b>♠</b></span><span className="rc-red is-core">Q<b>♥</b></span><span className="rc-red is-core">Q<b>♦</b></span><span className="rc-black is-core">Q<b>♣</b></span><span className="rc-black">4<b>♠</b></span></div></div>
            <div className="rank-row" data-hand-rank="7"><span className="rank-num">#4</span><div className="rank-info"><strong>Full House</strong><small>Three of a Kind + Pair</small></div><div className="rank-cards"><span className="rc-black is-core">K<b>♠</b></span><span className="rc-red is-core">K<b>♥</b></span><span className="rc-red is-core">K<b>♦</b></span><span className="rc-black is-core">9<b>♣</b></span><span className="rc-black is-core">9<b>♠</b></span></div></div>
            <div className="rank-row" data-hand-rank="6"><span className="rank-num">#5</span><div className="rank-info"><strong>Flush</strong><small>5 kartu suit sama</small></div><div className="rank-cards"><span className="rc-red is-core">2<b>♦</b></span><span className="rc-red is-core">5<b>♦</b></span><span className="rc-red is-core">8<b>♦</b></span><span className="rc-red is-core">J<b>♦</b></span><span className="rc-red is-core">A<b>♦</b></span></div></div>
            <div className="rank-row" data-hand-rank="5"><span className="rank-num">#6</span><div className="rank-info"><strong>Straight</strong><small>5 kartu urut, suit beda</small></div><div className="rank-cards"><span className="rc-black is-core">4<b>♣</b></span><span className="rc-black is-core">5<b>♠</b></span><span className="rc-red is-core">6<b>♥</b></span><span className="rc-red is-core">7<b>♦</b></span><span className="rc-black is-core">8<b>♣</b></span></div></div>
            <div className="rank-row" data-hand-rank="4"><span className="rank-num">#7</span><div className="rank-info"><strong>Three of a Kind</strong><small>3 kartu angka sama</small></div><div className="rank-cards"><span className="rc-black is-core">7<b>♠</b></span><span className="rc-red is-core">7<b>♥</b></span><span className="rc-red is-core">7<b>♦</b></span><span className="rc-black">K<b>♣</b></span><span className="rc-black">2<b>♠</b></span></div></div>
            <div className="rank-row" data-hand-rank="3"><span className="rank-num">#8</span><div className="rank-info"><strong>Two Pair</strong><small>2 pasang angka sama</small></div><div className="rank-cards"><span className="rc-black is-core">J<b>♠</b></span><span className="rc-red is-core">J<b>♦</b></span><span className="rc-red is-core">4<b>♥</b></span><span className="rc-black is-core">4<b>♣</b></span><span className="rc-black">A<b>♠</b></span></div></div>
            <div className="rank-row" data-hand-rank="2"><span className="rank-num">#9</span><div className="rank-info"><strong>One Pair</strong><small>1 pasang angka sama</small></div><div className="rank-cards"><span className="rc-red is-core">10<b>♥</b></span><span className="rc-black is-core">10<b>♣</b></span><span className="rc-black">A<b>♠</b></span><span className="rc-red">6<b>♦</b></span><span className="rc-black">3<b>♣</b></span></div></div>
            <div className="rank-row" data-hand-rank="1"><span className="rank-num">#10</span><div className="rank-info"><strong>High Card</strong><small>Kartu tertinggi menang</small></div><div className="rank-cards"><span className="rc-black is-core">A<b>♠</b></span><span className="rc-red">J<b>♦</b></span><span className="rc-black">8<b>♣</b></span><span className="rc-red">5<b>♥</b></span><span className="rc-black">2<b>♠</b></span></div></div>
          </div>
        </div>
      </div>

      {/* Modal: Raise Bet Custom Slider */}
      <div id="raiseModal" className="modal-overlay hidden">
        <div className="modal-content">
          <div className="modal-header-bar">
            <h3 className="modal-header-title">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="m5 12 7-7 7 7" />
                <path d="M12 19V5" />
              </svg>
              <span>Tentukan Jumlah Raise</span>
            </h3>
            <button type="button" onClick={closeRaiseModal} className="btn-close-modal" aria-label="Tutup">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <div className="raise-display-box">
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Taruhan Baru Anda</div>
            <div id="raiseTargetDisplay" className="raise-amount-big mono">0 Chip</div>
            <div id="raiseCostDisplay" className="raise-sub-cost mono">+0 Chip dari stack</div>
          </div>

          <input
            type="range"
            id="raiseSlider"
            min="0"
            max="1000"
            step="10"
            onInput={(e) => onSliderRaiseChange(e.target.value)}
            className="slider-bar"
          />

          <div className="presets-grid">
            <button type="button" onClick={() => setQuickRaise('min')} className="btn-preset">Min (+BB)</button>
            <button type="button" onClick={() => setQuickRaise('2x')} className="btn-preset">2x Bet</button>
            <button type="button" onClick={() => setQuickRaise('3x')} className="btn-preset">3x Bet</button>
            <button type="button" onClick={() => setQuickRaise('half_pot')} className="btn-preset">1/2 Pot</button>
            <button type="button" onClick={() => setQuickRaise('pot')} className="btn-preset">Full Pot</button>
            <button type="button" onClick={() => setQuickRaise('all_in')} className="btn-preset all-in">ALL-IN</button>
          </div>

          <button type="button" onClick={confirmRaise} className="btn-submit btn-gold">
            Konfirmasi Raise Sekarang
          </button>
        </div>
      </div>

      {/* Modal: Showdown Winner Selection */}
      <div id="showdownModal" className="modal-overlay hidden">
        <div className="modal-content">
          <div className="modal-header-bar">
            <h3 className="modal-header-title">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
              </svg>
              <span>Pilih Pemenang Showdown</span>
            </h3>
            <button type="button" onClick={closeShowdownModal} className="btn-close-modal" aria-label="Tutup">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.4 }}>
            Buka kartu fisik di meja tongkrongan. Pilih pemain dengan kombinasi kartu terbaik (bisa pilih lebih dari satu jika split pot).
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card-subtle)', padding: '10px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '14px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Total Pot Diperebutkan:</span>
            <span id="showdownPotText" className="mono" style={{ fontWeight: 800, color: 'var(--gold)', fontSize: '16px' }}>0 Chip</span>
          </div>

          <div id="showdownPlayersList" className="winner-select-list"></div>

          <button type="button" onClick={settleWinnerOffline} className="btn-submit btn-gold">
            Bagi Pot ke Pemenang Terpilih
          </button>
        </div>
      </div>

      {/* Modal: Rebuy / Top-up */}
      <div id="rebuyModal" className="modal-overlay hidden">
        <div className="modal-content">
          <div className="modal-header-bar">
            <h3 className="modal-header-title">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="8" cy="8" r="6" />
                <path d="M18.09 10.37A6 6 0 1 1 10.34 18" />
                <path d="M7 6h1v4" />
                <path d="m16.71 13.88.7.71-2.82 2.82" />
              </svg>
              <span>Isi Ulang / Rebuy Chip</span>
            </h3>
            <button type="button" onClick={closeRebuyModal} className="btn-close-modal" aria-label="Tutup">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.4 }}>
            Ada temen yang kehabisan chip (busted)? Kasih chip tambahan biar bisa lanjut seru-seruan bareng!
          </p>

          <div id="rebuyPlayersList" style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '260px', overflowY: 'auto' }}></div>
        </div>
      </div>

      {/* Modal: QR Code Meja */}
      <div id="qrModal" className="modal-overlay hidden">
        <div className="modal-content" style={{ textAlign: 'center', maxWidth: '360px' }}>
          <button type="button" onClick={closeQRModal} className="btn-close-modal" aria-label="Tutup" style={{ position: 'absolute', top: '16px', right: '16px' }}>
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>

          <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '4px' }}>Scan untuk Masuk Meja</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>Buka kamera HP teman dan scan QR berikut:</p>

          <div style={{ background: 'white', padding: '12px', borderRadius: '16px', display: 'inline-block', marginBottom: '14px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
            <img id="qrImage" src="" alt="QR Code Room" style={{ width: '200px', height: '200px', display: 'block' }} />
          </div>

          <div id="qrRoomText" className="mono" style={{ fontSize: '24px', fontWeight: 900, color: 'var(--gold)', letterSpacing: '3px', marginBottom: '14px' }}>
            PK-0000
          </div>

          <button type="button" onClick={copyRoomLink} className="btn-submit btn-apple-secondary">
            Salin Tautan Room
          </button>
        </div>
      </div>

      {/* Modal: Riwayat Putaran Sebelumnya */}
      <div
        id="historyModal"
        className="modal-overlay hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeHistoryModal();
        }}
      >
        <div className="modal-content" style={{ maxWidth: '520px' }}>
          <div className="modal-header-bar">
            <h3 className="modal-header-title">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M12 7v5l4 2" />
              </svg>
              <span>Riwayat Putaran Sebelumnya</span>
            </h3>
            <button type="button" onClick={closeHistoryModal} className="btn-close-modal" aria-label="Tutup">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
          <div id="historyList" className="history-list-box"></div>
        </div>
      </div>

      {/* Modal: In-Room Ephemeral Chat */}
      <div
        id="chatModal"
        className="modal-overlay hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeChatModal();
        }}
      >
        <div className="modal-content chat-modal-box">
          <div className="modal-header-bar" style={{ marginBottom: '10px' }}>
            <div>
              <h3 className="modal-header-title" style={{ margin: 0 }}>
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span id="chatRoomTitle">Chat Room</span>
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>Pesan hanya berlaku selama room ini aktif</p>
            </div>
            <button type="button" onClick={closeChatModal} className="btn-close-modal" aria-label="Tutup">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
          <div id="chatMessagesList" className="chat-messages-list"></div>
          <form onSubmit={(e) => handleSendChat(e)} className="chat-input-row">
            <input type="text" id="chatMessageInput" maxLength={200} placeholder="Ketik pesan ke room..." className="form-input" autoComplete="off" />
            <button type="submit" className="btn-submit btn-emerald" style={{ width: 'auto', margin: 0, padding: '0 18px', height: '42px', flexShrink: 0 }}>
              Kirim
            </button>
          </form>
        </div>
      </div>

      {/* Modal: Winner 1-3 Podium Popup */}
      <div id="podiumModal" className="modal-overlay hidden">
        <div className="modal-content podium-modal-box">
          <button type="button" onClick={closePodiumModal} className="btn-close-modal" aria-label="Tutup" style={{ position: 'absolute', top: '16px', right: '16px' }}>
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
          <div className="podium-header">
            <div className="podium-trophy-circle">
              <svg width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
            </div>
            <h3 style={{ margin: 0, fontSize: '19px', fontWeight: 700 }}>Permainan Selesai!</h3>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>Peringkat 3 Besar Pemain Terakhir</p>
          </div>
          <div id="podiumList" className="podium-list"></div>
          <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
            <button type="button" onClick={closePodiumModal} className="btn-submit btn-apple-secondary" style={{ margin: 0 }}>
              Tutup
            </button>
            <button type="button" onClick={leaveRoom} className="btn-submit btn-emerald" style={{ margin: 0 }}>
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
