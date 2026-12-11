import React from 'react';

export default function GameTableView() {
  return (
    <section id="viewGame" className="hidden">
      <div className="game-top-bar">
        <div className="game-top-left-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span id="gameHandNum" className="pill-info gold-text mono">Putaran #1</span>
          <span id="gameBlinds" className="pill-info mono">SB 20 / BB 40</span>
          <span id="gameStageBadge" className="stage-badge-pill">PRE-FLOP</span>
        </div>
      </div>

      <div className="poker-table-arena">
        <div className="poker-felt">
          <div className="felt-pot-center">
            <div className="pot-label">TOTAL POT DI MEJA</div>
            <div className="pot-number-row">
              <svg width="26" height="26" style={{ color: 'var(--apple-green)' }} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="8" cy="8" r="6" />
                <path d="M18.09 10.37A6 6 0 1 1 10.34 18" />
                <path d="M7 6h1v4" />
                <path d="m16.71 13.88.7.71-2.82 2.82" />
              </svg>
              <span id="mainPotAmount" className="pot-number mono">0</span>
              <span className="pot-currency">CHIP</span>
            </div>
            <div className="round-pot-chip mono">
              <span>Taruhan Ronde Ini:</span>
              <strong id="roundPotAmount">0</strong>
            </div>

            <div id="communityCardsRack" className="community-cards-rack hidden"></div>
          </div>

          <div className="recent-ticker-bar">
            <span id="gameRecentLog" className="recent-ticker-pill">Meja dimulai. Selamat bermain!</span>
          </div>
        </div>

        <div id="tableSeatsContainer" className="seats-grid"></div>
      </div>

      <div id="gameActionBar" className="action-dock"></div>
    </section>
  );
}
