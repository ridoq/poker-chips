import React from 'react';
import {
  POKER_ACHIEVEMENTS,
  getTrophyProgress,
  normalizeAchievementStats
} from '../utils/achievements';

const TIER_LABEL = {
  locked: 'TERKUNCI',
  bronze: 'BRONZE',
  silver: 'SILVER',
  gold: 'GOLD'
};

function TrophyEmblem({ id, tier }) {
  const unlocked = tier !== 'locked';
  const palettes = {
    bronze: { cup: '#D98A4E', dark: '#9A5324', rim: '#F3B785', base: '#7C3F18' },
    silver: { cup: '#E2E8F0', dark: '#64748B', rim: '#F8FAFC', base: '#475569' },
    gold: { cup: '#FBBF24', dark: '#B45309', rim: '#FEF08A', base: '#92400E' }
  };
  const pal = unlocked
    ? palettes[tier] || palettes.bronze
    : { cup: '#CBD5E1', dark: '#94A3B8', rim: '#E2E8F0', base: '#64748B' };

  return (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M13 12H8C6.5 12 6 13.5 6 15.5C6 19.5 8.8 22.5 13 23" stroke={pal.dark} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M35 12H40C41.5 12 42 13.5 42 15.5C42 19.5 39.2 22.5 35 23" stroke={pal.dark} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M13 9H35V19C35 25.6 30.1 30.5 24 30.5C17.9 30.5 13 25.6 13 19V9Z" fill={pal.cup} stroke={pal.dark} strokeWidth="2" />
      <rect x="12" y="7" width="24" height="4" rx="2" fill={pal.rim} stroke={pal.dark} strokeWidth="1.6" />
      <rect x="21" y="30" width="6" height="6" fill={pal.dark} />
      <path d="M15 36H33L35 41H13L15 36Z" fill={pal.base} stroke={pal.dark} strokeWidth="1.5" />
      {id === 'royal_wins' || id === 'champion_wins' ? (
        <path d="M24 13.5L25.7 17L29.5 17.5L26.7 20.1L27.4 23.9L24 22.1L20.6 23.9L21.3 20.1L18.5 17.5L22.3 17L24 13.5Z" fill="#FFFFFF" opacity="0.92" />
      ) : (
        <circle cx="24" cy="18.5" r="4.2" fill="#FFFFFF" opacity="0.88" />
      )}
      {!unlocked && (
        <>
          <circle cx="36" cy="36" r="7" fill="#334155" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M34 36V34.8C34 33.8 34.9 33 36 33C37.1 33 38 33.8 38 34.8V36M33.5 36H38.5V39.2H33.5V36Z" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function TrophyShowcase({ achievements }) {
  const stats = normalizeAchievementStats(achievements);

  const counts = POKER_ACHIEVEMENTS.reduce(
    (acc, ach) => {
      const { tier } = getTrophyProgress(ach, stats);
      if (tier !== 'locked') acc[tier] = (acc[tier] || 0) + 1;
      return acc;
    },
    { gold: 0, silver: 0, bronze: 0 }
  );

  const fmtNum = (n) => Number(n || 0).toLocaleString('id-ID');

  return (
    <div className="trophy-case-section">
      <div className="trophy-case-header">
        <span>Trophy &amp; Rank Pencapaian</span>
        <div className="trophy-rank-counters">
          <span className="rank-count-pill tier-gold">Gold {counts.gold}</span>
          <span className="rank-count-pill tier-silver">Silver {counts.silver}</span>
          <span className="rank-count-pill tier-bronze">Bronze {counts.bronze}</span>
        </div>
      </div>

      <div className="trophy-grid">
        {POKER_ACHIEVEMENTS.map((ach) => {
          const { val, tier, nextTarget, nextTierLabel, pct } = getTrophyProgress(ach, stats);
          const unlocked = tier !== 'locked';
          return (
            <div
              key={ach.id}
              className={`trophy-card ${unlocked ? `is-unlocked tier-${tier}` : 'is-locked'}`}
              title={`${ach.desc} (Bronze ${fmtNum(ach.thresholds[0])} · Silver ${fmtNum(ach.thresholds[1])} · Gold ${fmtNum(ach.thresholds[2])})`}
            >
              <div className="trophy-svg-slot">
                <TrophyEmblem id={ach.id} tier={tier} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                  <div className="trophy-title">{ach.title}</div>
                  <span className={`trophy-tier-tag tier-${tier}`}>
                    {TIER_LABEL[tier]}
                  </span>
                </div>
                <div className="trophy-desc">{ach.desc}</div>
                <div className="trophy-progress-row">
                  <div className="trophy-progress-track">
                    <div className={`trophy-progress-fill tier-${tier}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="trophy-progress-text mono">
                    {tier === 'gold'
                      ? `${fmtNum(val)} (MAX)`
                      : `${fmtNum(val)}/${fmtNum(nextTarget)} ${nextTierLabel}`}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
