import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://zbftchvazxglnqoojccg.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_FB3kIzYkF7uQLBWGpG0P2g_EcvOrJQK';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY;

export const INITIAL_USER_CHIPS = 20000;
export const DAILY_LOGIN_BONUS = 2000;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('YOUR_PROJECT_ID') &&
  !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function normalizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '');
}

export function usernameToInternalEmail(username) {
  return `${normalizeUsername(username)}@pokerchips.local`;
}

export function validateCredentials(username, password) {
  const clean = normalizeUsername(username);
  if (clean.length < 3 || clean.length > 20) {
    return 'Username harus 3–20 karakter (huruf, angka, _, ., -).';
  }
  if (!password || String(password).length < 6) {
    return 'Password minimal 6 karakter.';
  }
  return null;
}

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// --- Local Demo Fallback (aktif otomatis jika .env Supabase belum diisi) ---
const DEMO_USERS_KEY = 'pokerchips_demo_users';
const DEMO_SESSION_KEY = 'pokerchips_demo_session';
const DEMO_FRIENDSHIPS_KEY = 'pokerchips_demo_friendships';
const DEMO_INVITES_KEY = 'pokerchips_demo_invites';

function readDemoInvites() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_INVITES_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeDemoInvites(list) {
  localStorage.setItem(DEMO_INVITES_KEY, JSON.stringify(list));
}

function readDemoFriendships() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_FRIENDSHIPS_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeDemoFriendships(list) {
  localStorage.setItem(DEMO_FRIENDSHIPS_KEY, JSON.stringify(list));
}

function readDemoUsers() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_USERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeDemoUsers(users) {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
}

function sanitizeDemoUser(u) {
  if (!u) return null;
  const { passwordHash: _ignored, ...rest } = u;
  return {
    chips: INITIAL_USER_CHIPS,
    last_daily_claim: getTodayDateString(),
    is_admin: false,
    total_champion: 0,
    total_podium: 0,
    total_games: 0,
    winrate: 0,
    achievements: {},
    ...rest
  };
}

export const demoAuthApi = {
  getCurrentProfile() {
    try {
      const uid = localStorage.getItem(DEMO_SESSION_KEY);
      if (!uid) return null;
      const users = readDemoUsers();
      const user = Object.values(users).find((u) => u.id === uid);
      return sanitizeDemoUser(user);
    } catch {
      return null;
    }
  },

  register(username, password) {
    const clean = normalizeUsername(username);
    const displayName = String(username || '').trim();
    const users = readDemoUsers();
    const taken =
      Boolean(users[clean]) ||
      Object.values(users).some((u) => normalizeUsername(u.username) === clean);
    if (taken) {
      throw new Error('Username sudah digunakan. Pilih username lain yang unik.');
    }
    const isFirstUser = Object.keys(users).length === 0;
    const isAdminName = clean === 'admin' || clean === 'ridoo';
    const id = `demo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const newUser = {
      id,
      username: displayName || clean,
      passwordHash: btoa(unescape(encodeURIComponent(password))),
      chips: INITIAL_USER_CHIPS,
      last_daily_claim: getTodayDateString(),
      is_admin: isFirstUser || isAdminName,
      total_champion: 0,
      total_podium: 0,
      total_games: 0,
      winrate: 0,
      achievements: {}
    };
    users[clean] = newUser;
    writeDemoUsers(users);
    localStorage.setItem(DEMO_SESSION_KEY, id);
    return sanitizeDemoUser(newUser);
  },

  login(username, password) {
    const clean = normalizeUsername(username);
    const users = readDemoUsers();
    const user = users[clean];
    const encoded = btoa(unescape(encodeURIComponent(password)));
    if (!user || user.passwordHash !== encoded) {
      throw new Error('Username atau password salah.');
    }
    if (typeof user.chips !== 'number') user.chips = INITIAL_USER_CHIPS;
    if (typeof user.is_admin !== 'boolean') {
      user.is_admin = clean === 'admin' || clean === 'ridoo';
    }
    users[clean] = user;
    writeDemoUsers(users);
    localStorage.setItem(DEMO_SESSION_KEY, user.id);
    return sanitizeDemoUser(user);
  },

  claimDailyBonus() {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return { claimed: false, bonus: 0, profile: null };
    const users = readDemoUsers();
    const key = Object.keys(users).find((k) => users[k].id === uid);
    if (!key) return { claimed: false, bonus: 0, profile: null };

    const u = users[key];
    const today = getTodayDateString();
    if (typeof u.chips !== 'number') u.chips = INITIAL_USER_CHIPS;

    if (!u.last_daily_claim || u.last_daily_claim < today) {
      u.chips += DAILY_LOGIN_BONUS;
      u.last_daily_claim = today;
      users[key] = u;
      writeDemoUsers(users);
      return { claimed: true, bonus: DAILY_LOGIN_BONUS, profile: sanitizeDemoUser(u) };
    }
    return { claimed: false, bonus: 0, profile: sanitizeDemoUser(u) };
  },

  logout() {
    localStorage.removeItem(DEMO_SESSION_KEY);
  },

  recordMatchResult(isChampion, isPodium) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return null;
    const users = readDemoUsers();
    const key = Object.keys(users).find((k) => users[k].id === uid);
    if (!key) return null;
    const u = users[key];
    u.total_games = (u.total_games || 0) + 1;
    if (isChampion) u.total_champion = (u.total_champion || 0) + 1;
    if (isPodium) u.total_podium = (u.total_podium || 0) + 1;
    u.winrate = Number(((u.total_podium / u.total_games) * 100).toFixed(2));
    writeDemoUsers(users);
    return sanitizeDemoUser(u);
  },

  listAllProfiles() {
    const users = readDemoUsers();
    return Object.values(users).map(sanitizeDemoUser);
  },

  adminUpdateChips(targetUserId, newChips) {
    const parsed = Math.floor(Number(newChips));
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new Error('Jumlah chips harus berupa angka >= 0.');
    }
    const users = readDemoUsers();
    const key = Object.keys(users).find((k) => users[k].id === targetUserId);
    if (!key) throw new Error('Akun target tidak ditemukan.');
    users[key].chips = parsed;
    writeDemoUsers(users);
    return sanitizeDemoUser(users[key]);
  },

  adjustChips(delta) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return null;
    const users = readDemoUsers();
    const key = Object.keys(users).find((k) => users[k].id === uid);
    if (!key) return null;
    const current = Number(users[key].chips ?? INITIAL_USER_CHIPS);
    const next = Math.max(0, current + Math.floor(Number(delta) || 0));
    users[key].chips = next;
    writeDemoUsers(users);
    return sanitizeDemoUser(users[key]);
  },

  incrementAchievementStats(deltas = {}, maxValues = {}) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return { profile: null, prevStats: {}, nextStats: {} };
    const users = readDemoUsers();
    const key = Object.keys(users).find((k) => users[k].id === uid);
    if (!key) return { profile: null, prevStats: {}, nextStats: {} };
    const u = users[key];
    const prevStats =
      u.achievements && typeof u.achievements === 'object' && !Array.isArray(u.achievements)
        ? { ...u.achievements }
        : {};
    const nextStats = { ...prevStats };

    for (const [k, d] of Object.entries(deltas || {})) {
      const add = Math.max(0, Math.floor(Number(d) || 0));
      if (add > 0) nextStats[k] = (Number(nextStats[k]) || 0) + add;
    }
    for (const [k, m] of Object.entries(maxValues || {})) {
      const val = Math.max(0, Math.floor(Number(m) || 0));
      if (val > (Number(nextStats[k]) || 0)) nextStats[k] = val;
    }

    u.achievements = nextStats;
    users[key] = u;
    writeDemoUsers(users);
    return { profile: sanitizeDemoUser(u), prevStats, nextStats };
  },

  searchProfiles(query) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    const q = String(query || '').trim().toLowerCase();
    const qNorm = normalizeUsername(query);
    const users = Object.values(readDemoUsers()).map(sanitizeDemoUser);
    return users
      .filter((u) => {
        if (u.id === uid) return false;
        if (!q && !qNorm) return true;
        const rawMatch = String(u.username || '').toLowerCase().includes(q);
        const normMatch = qNorm && normalizeUsername(u.username).includes(qNorm);
        return rawMatch || normMatch;
      })
      .slice(0, 20);
  },

  listFriendships() {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return [];
    const users = Object.values(readDemoUsers()).map(sanitizeDemoUser);
    const byId = new Map(users.map((u) => [u.id, u]));
    return readDemoFriendships()
      .filter((f) => f.requester_id === uid || f.addressee_id === uid)
      .map((f) => ({
        ...f,
        requester: byId.get(f.requester_id) || null,
        addressee: byId.get(f.addressee_id) || null
      }));
  },

  sendFriendRequest(targetId) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid || !targetId || uid === targetId) throw new Error('Target teman tidak valid.');
    const list = readDemoFriendships();
    const exists = list.find(
      (f) =>
        (f.requester_id === uid && f.addressee_id === targetId) ||
        (f.requester_id === targetId && f.addressee_id === uid)
    );
    if (exists) throw new Error('Permintaan teman sudah ada atau sudah berteman.');
    const row = {
      id: `fr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      requester_id: uid,
      addressee_id: targetId,
      status: 'pending',
      created_at: new Date().toISOString()
    };
    list.push(row);
    writeDemoFriendships(list);
    return row;
  },

  respondFriendRequest(friendshipId, accept) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    const list = readDemoFriendships();
    const idx = list.findIndex((f) => f.id === friendshipId && f.addressee_id === uid);
    if (idx === -1) throw new Error('Permintaan teman tidak ditemukan.');
    if (accept) {
      list[idx].status = 'accepted';
    } else {
      list.splice(idx, 1);
    }
    writeDemoFriendships(list);
  },

  removeFriend(friendshipId) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    const list = readDemoFriendships().filter(
      (f) => !(f.id === friendshipId && (f.requester_id === uid || f.addressee_id === uid))
    );
    writeDemoFriendships(list);
  },

  sendRoomInvite({ receiverId, roomCode, roomMode = 'online', startingChips = 5000 }) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid || !receiverId || !roomCode) throw new Error('Data undangan tidak lengkap.');
    const list = readDemoInvites().filter(
      (inv) => !(inv.sender_id === uid && inv.receiver_id === receiverId && inv.room_code === roomCode && inv.status === 'pending')
    );
    const row = {
      id: `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      sender_id: uid,
      receiver_id: receiverId,
      room_code: roomCode,
      room_mode: roomMode,
      starting_chips: Number(startingChips) || 5000,
      status: 'pending',
      created_at: new Date().toISOString()
    };
    list.push(row);
    writeDemoInvites(list);
    return row;
  },

  listIncomingInvites() {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return [];
    const users = Object.values(readDemoUsers()).map(sanitizeDemoUser);
    const byId = new Map(users.map((u) => [u.id, u]));
    return readDemoInvites()
      .filter((inv) => inv.receiver_id === uid && inv.status === 'pending')
      .map((inv) => ({ ...inv, sender: byId.get(inv.sender_id) || null }));
  },

  respondRoomInvite(inviteId, accept) {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    const list = readDemoInvites();
    const idx = list.findIndex((inv) => inv.id === inviteId && inv.receiver_id === uid);
    if (idx !== -1) {
      list[idx].status = accept ? 'accepted' : 'declined';
      writeDemoInvites(list);
    }
  }
};
