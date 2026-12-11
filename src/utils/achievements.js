export const POKER_ACHIEVEMENTS = [
  {
    id: 'hand_wins',
    title: 'Round Winner',
    desc: 'Menang putaran poker',
    thresholds: [5, 20, 50],
    mode: 'count'
  },
  {
    id: 'all_in_wins',
    title: 'All-In Survivor',
    desc: 'Menang putaran dalam kondisi All-In',
    thresholds: [5, 10, 25],
    mode: 'count'
  },
  {
    id: 'two_pair_wins',
    title: 'Double Trouble',
    desc: 'Menang dengan kombinasi Two Pair',
    thresholds: [3, 10, 25],
    mode: 'count'
  },
  {
    id: 'straight_wins',
    title: 'Straight Shooter',
    desc: 'Menang dengan kombinasi Straight',
    thresholds: [2, 6, 15],
    mode: 'count'
  },
  {
    id: 'flush_wins',
    title: 'Flush Master',
    desc: 'Menang dengan kombinasi Flush',
    thresholds: [2, 6, 15],
    mode: 'count'
  },
  {
    id: 'full_house_wins',
    title: 'Full House King',
    desc: 'Menang dengan kombinasi Full House',
    thresholds: [1, 4, 10],
    mode: 'count'
  },
  {
    id: 'four_kind_wins',
    title: 'Four of a Kind',
    desc: 'Menang dengan kombinasi Four of a Kind',
    thresholds: [1, 2, 5],
    mode: 'count'
  },
  {
    id: 'royal_wins',
    title: 'Royal Legend',
    desc: 'Menang dengan Straight / Royal Flush',
    thresholds: [1, 2, 3],
    mode: 'count'
  },
  {
    id: 'peak_chips',
    title: 'High Roller',
    desc: 'Saldo chips tertinggi yang dicapai',
    thresholds: [30000, 75000, 150000],
    mode: 'max'
  },
  {
    id: 'champion_wins',
    title: 'Table Champion',
    desc: 'Meraih Juara 1 di meja turnamen',
    thresholds: [1, 5, 15],
    mode: 'count'
  }
];

export function normalizeAchievementStats(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw;
  }
  return {};
}

export function getTierForValue(ach, value) {
  const [b, s, g] = ach.thresholds;
  if (value >= g) return 'gold';
  if (value >= s) return 'silver';
  if (value >= b) return 'bronze';
  return 'locked';
}

export function getTrophyProgress(ach, stats) {
  const val = Number(stats?.[ach.id] || 0);
  const [b, s, g] = ach.thresholds;
  const tier = getTierForValue(ach, val);
  let nextTarget = b;
  let nextTierLabel = 'Bronze';
  if (tier === 'bronze') {
    nextTarget = s;
    nextTierLabel = 'Silver';
  } else if (tier === 'silver') {
    nextTarget = g;
    nextTierLabel = 'Gold';
  } else if (tier === 'gold') {
    nextTarget = g;
    nextTierLabel = 'Max';
  }
  const pct = tier === 'gold' ? 100 : Math.min(100, Math.round((val / nextTarget) * 100));
  return { val, tier, nextTarget, nextTierLabel, pct };
}
