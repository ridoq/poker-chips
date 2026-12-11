import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  INITIAL_USER_CHIPS,
  getTodayDateString,
  usernameToInternalEmail,
  validateCredentials,
  demoAuthApi
} from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dailyBonusNotice, setDailyBonusNotice] = useState(null);

  const clearDailyBonusNotice = useCallback(() => setDailyBonusNotice(null), []);

  const fetchSupabaseProfile = useCallback(async (user) => {
    if (!supabase || !user) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, chips, last_daily_claim, is_admin, total_champion, total_podium, total_games, winrate, achievements')
      .eq('id', user.id)
      .single();

    if (!error && data) return data;

    const fallbackUsername =
      user.user_metadata?.username || user.email?.split('@')[0] || 'Player';
    const { data: inserted } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          username: fallbackUsername,
          chips: INITIAL_USER_CHIPS,
          last_daily_claim: getTodayDateString()
        },
        { onConflict: 'id' }
      )
      .select('id, username, chips, last_daily_claim, is_admin, total_champion, total_podium, total_games, winrate, achievements')
      .single();

    return (
      inserted || {
        id: user.id,
        username: fallbackUsername,
        chips: INITIAL_USER_CHIPS,
        last_daily_claim: getTodayDateString(),
        is_admin: false,
        total_champion: 0,
        total_podium: 0,
        total_games: 0,
        winrate: 0,
        achievements: {}
      }
    );
  }, []);

  const claimDailyChips = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      const res = demoAuthApi.claimDailyBonus();
      if (res?.profile) setProfile(res.profile);
      if (res?.claimed) {
        setDailyBonusNotice(`Bonus login harian! +${res.bonus.toLocaleString('id-ID')} Chips`);
      }
      return res;
    }

    const { data, error } = await supabase.rpc('claim_daily_login_chips');
    if (!error && data?.profile) {
      setProfile(data.profile);
      if (data.claimed) {
        setDailyBonusNotice(`Bonus login harian! +${Number(data.bonus || 2000).toLocaleString('id-ID')} Chips`);
      }
      return data;
    }
    return { claimed: false, bonus: 0, profile: null };
  }, []);

  useEffect(() => {
    let active = true;

    if (!isSupabaseConfigured || !supabase) {
      const localProfile = demoAuthApi.getCurrentProfile();
      if (active && localProfile) {
        const res = demoAuthApi.claimDailyBonus();
        setProfile(res.profile || localProfile);
        if (res.claimed) {
          setDailyBonusNotice(`Bonus login harian! +${res.bonus.toLocaleString('id-ID')} Chips`);
        }
      } else if (active) {
        setProfile(null);
      }
      if (active) setLoading(false);
      return () => {
        active = false;
      };
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      if (data?.session?.user) {
        const claimedRes = await claimDailyChips();
        if (active && !claimedRes?.profile) {
          const p = await fetchSupabaseProfile(data.session.user);
          if (active) setProfile(p);
        }
      } else {
        setProfile(null);
      }
      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      if (session?.user) {
        const p = await fetchSupabaseProfile(session.user);
        if (active) setProfile(p);
      } else {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [fetchSupabaseProfile, claimDailyChips]);

  const signUp = async (username, password) => {
    const errMsg = validateCredentials(username, password);
    if (errMsg) throw new Error(errMsg);

    const displayUsername = String(username).trim();
    if (!isSupabaseConfigured || !supabase) {
      const next = demoAuthApi.register(displayUsername, password);
      setProfile(next);
      return next;
    }

    const { data: existingUser } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', displayUsername)
      .maybeSingle();
    if (existingUser) {
      throw new Error('Username sudah digunakan. Pilih username lain yang unik.');
    }

    const email = usernameToInternalEmail(displayUsername);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username: displayUsername } }
    });
    if (error) {
      if (/already registered|unique|duplicate/i.test(error.message || '')) {
        throw new Error('Username sudah digunakan. Pilih username lain yang unik.');
      }
      throw error;
    }
    if (!data?.session) {
      throw new Error(
        'Akun dibuat, namun konfirmasi email Supabase masih aktif. Matikan "Confirm email" di Auth Settings Supabase.'
      );
    }
    const p = await fetchSupabaseProfile(data.user);
    setProfile(p);
    return p;
  };

  const signIn = async (username, password) => {
    const errMsg = validateCredentials(username, password);
    if (errMsg) throw new Error(errMsg);

    if (!isSupabaseConfigured || !supabase) {
      const logged = demoAuthApi.login(username, password);
      const res = demoAuthApi.claimDailyBonus();
      const finalProfile = res.profile || logged;
      setProfile(finalProfile);
      if (res.claimed) {
        setDailyBonusNotice(`Bonus login harian! +${res.bonus.toLocaleString('id-ID')} Chips`);
      }
      return finalProfile;
    }

    const email = usernameToInternalEmail(username);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Username atau password salah.');

    const claimedRes = await claimDailyChips();
    if (claimedRes?.profile) return claimedRes.profile;

    const p = await fetchSupabaseProfile(data.user);
    setProfile(p);
    return p;
  };

  const signOut = async () => {
    if (!isSupabaseConfigured || !supabase) {
      demoAuthApi.logout();
      setProfile(null);
      return;
    }
    await supabase.auth.signOut();
    setProfile(null);
  };

  const recordGameResult = useCallback(
    async ({ isChampion = false, isPodium = false }) => {
      if (!profile) return null;

      if (!isSupabaseConfigured || !supabase) {
        const updated = demoAuthApi.recordMatchResult(isChampion, isPodium);
        if (updated) setProfile(updated);
        return updated;
      }

      const { data, error } = await supabase.rpc('record_poker_match_result', {
        p_is_champion: Boolean(isChampion),
        p_is_podium: Boolean(isPodium)
      });
      if (!error && data) {
        setProfile(data);
        return data;
      }
      return null;
    },
    [profile]
  );

  const adminListUsers = useCallback(async () => {
    if (!profile?.is_admin) {
      throw new Error('Akses ditolak: hanya Admin.');
    }
    if (!isSupabaseConfigured || !supabase) {
      return demoAuthApi.listAllProfiles();
    }
    const { data, error } = await supabase.rpc('admin_list_profiles');
    if (error) throw new Error(error.message || 'Gagal memuat daftar user.');
    return data || [];
  }, [profile]);

  const adminSetUserChips = useCallback(
    async (targetUserId, newChips) => {
      if (!profile?.is_admin) {
        throw new Error('Akses ditolak: hanya Admin.');
      }
      const parsed = Math.floor(Number(newChips));
      if (!Number.isFinite(parsed) || parsed < 0) {
        throw new Error('Jumlah chips harus angka >= 0.');
      }

      if (!isSupabaseConfigured || !supabase) {
        const updated = demoAuthApi.adminUpdateChips(targetUserId, parsed);
        if (updated && updated.id === profile.id) {
          setProfile(updated);
        }
        return updated;
      }

      const { data, error } = await supabase.rpc('admin_update_user_chips', {
        p_target_user_id: targetUserId,
        p_new_chips: parsed
      });
      if (error) throw new Error(error.message || 'Gagal memperbarui chips.');
      if (data && data.id === profile.id) {
        setProfile(data);
      }
      return data;
    },
    [profile]
  );

  const adjustAccountChips = useCallback(
    async (delta) => {
      if (!profile) return null;
      const cleanDelta = Math.floor(Number(delta) || 0);
      if (cleanDelta === 0) return profile;

      if (!isSupabaseConfigured || !supabase) {
        const updated = demoAuthApi.adjustChips(cleanDelta);
        if (updated) setProfile(updated);
        return updated;
      }

      const { data, error } = await supabase.rpc('adjust_user_chips', {
        p_delta: cleanDelta
      });
      if (!error && data) {
        setProfile(data);
        return data;
      }
      return null;
    },
    [profile]
  );

  const incrementAchievementStats = useCallback(
    async (deltas = {}, maxValues = {}) => {
      if (!profile) return { prevStats: {}, nextStats: {} };
      const hasDelta = Object.values(deltas || {}).some((v) => Number(v) > 0);
      const hasMax = Object.values(maxValues || {}).some((v) => Number(v) > 0);
      if (!hasDelta && !hasMax) return { prevStats: {}, nextStats: {} };

      if (!isSupabaseConfigured || !supabase) {
        const res = demoAuthApi.incrementAchievementStats(deltas, maxValues);
        if (res?.profile) setProfile(res.profile);
        return { prevStats: res?.prevStats || {}, nextStats: res?.nextStats || {} };
      }

      const prevStats =
        profile.achievements && typeof profile.achievements === 'object' && !Array.isArray(profile.achievements)
          ? { ...profile.achievements }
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

      const { data, error } = await supabase
        .from('profiles')
        .update({ achievements: nextStats, updated_at: new Date().toISOString() })
        .eq('id', profile.id)
        .select('id, username, chips, last_daily_claim, is_admin, total_champion, total_podium, total_games, winrate, achievements')
        .single();
      if (!error && data) {
        setProfile(data);
        return { prevStats, nextStats: data.achievements || nextStats };
      }
      return { prevStats, nextStats: prevStats };
    },
    [profile]
  );

  const searchUsersByUsername = useCallback(
    async (query) => {
      if (!profile) return [];
      if (!isSupabaseConfigured || !supabase) {
        return demoAuthApi.searchProfiles(query);
      }
      const q = String(query || '').trim();
      let req = supabase
        .from('profiles')
        .select('id, username, chips, total_champion, total_games, winrate, achievements')
        .neq('id', profile.id)
        .limit(20);
      if (q) req = req.ilike('username', `%${q}%`);
      const { data, error } = await req;
      if (error) throw new Error(error.message || 'Gagal mencari user.');
      return data || [];
    },
    [profile]
  );

  const listFriendships = useCallback(async () => {
    if (!profile) return [];
    if (!isSupabaseConfigured || !supabase) {
      return demoAuthApi.listFriendships();
    }
    const { data, error } = await supabase
      .from('friendships')
      .select(
        'id, requester_id, addressee_id, status, created_at, requester:profiles!friendships_requester_id_fkey(id, username, chips, total_champion, total_games, winrate, achievements), addressee:profiles!friendships_addressee_id_fkey(id, username, chips, total_champion, total_games, winrate, achievements)'
      )
      .or(`requester_id.eq.${profile.id},addressee_id.eq.${profile.id}`)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message || 'Gagal memuat daftar teman.');
    return data || [];
  }, [profile]);

  const sendFriendRequest = useCallback(
    async (targetId) => {
      if (!profile) throw new Error('Silakan login terlebih dahulu.');
      if (!isSupabaseConfigured || !supabase) {
        return demoAuthApi.sendFriendRequest(targetId);
      }
      const { error } = await supabase.from('friendships').insert({
        requester_id: profile.id,
        addressee_id: targetId,
        status: 'pending'
      });
      if (error) throw new Error(error.message || 'Gagal mengirim permintaan teman.');
    },
    [profile]
  );

  const respondFriendRequest = useCallback(
    async (friendshipId, accept) => {
      if (!profile) return;
      if (!isSupabaseConfigured || !supabase) {
        demoAuthApi.respondFriendRequest(friendshipId, accept);
        return;
      }
      if (accept) {
        const { error } = await supabase
          .from('friendships')
          .update({ status: 'accepted', updated_at: new Date().toISOString() })
          .eq('id', friendshipId);
        if (error) throw new Error(error.message || 'Gagal menerima permintaan.');
      } else {
        const { error } = await supabase.from('friendships').delete().eq('id', friendshipId);
        if (error) throw new Error(error.message || 'Gagal menolak permintaan.');
      }
    },
    [profile]
  );

  const removeFriend = useCallback(
    async (friendshipId) => {
      if (!profile) return;
      if (!isSupabaseConfigured || !supabase) {
        demoAuthApi.removeFriend(friendshipId);
        return;
      }
      const { error } = await supabase.from('friendships').delete().eq('id', friendshipId);
      if (error) throw new Error(error.message || 'Gagal menghapus teman.');
    },
    [profile]
  );

  const sendRoomInvite = useCallback(
    async ({ receiverId, roomCode, roomMode = 'online', startingChips = 5000 }) => {
      if (!profile) throw new Error('Silakan login terlebih dahulu.');
      if (!isSupabaseConfigured || !supabase) {
        return demoAuthApi.sendRoomInvite({ receiverId, roomCode, roomMode, startingChips });
      }
      const { error } = await supabase.from('room_invitations').insert({
        sender_id: profile.id,
        receiver_id: receiverId,
        room_code: roomCode,
        room_mode: roomMode,
        starting_chips: Number(startingChips) || 5000,
        status: 'pending'
      });
      if (error) throw new Error(error.message || 'Gagal mengirim undangan.');
    },
    [profile]
  );

  const listIncomingInvites = useCallback(async () => {
    if (!profile) return [];
    if (!isSupabaseConfigured || !supabase) {
      return demoAuthApi.listIncomingInvites();
    }
    const { data, error } = await supabase
      .from('room_invitations')
      .select(
        'id, sender_id, receiver_id, room_code, room_mode, starting_chips, status, created_at, sender:profiles!room_invitations_sender_id_fkey(id, username)'
      )
      .eq('receiver_id', profile.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5);
    if (error) return [];
    return data || [];
  }, [profile]);

  const respondRoomInvite = useCallback(
    async (inviteId, accept) => {
      if (!profile) return;
      if (!isSupabaseConfigured || !supabase) {
        demoAuthApi.respondRoomInvite(inviteId, accept);
        return;
      }
      await supabase
        .from('room_invitations')
        .update({ status: accept ? 'accepted' : 'declined' })
        .eq('id', inviteId);
    },
    [profile]
  );

  return (
    <AuthContext.Provider
      value={{
        profile,
        loading,
        isSupabaseConfigured,
        dailyBonusNotice,
        clearDailyBonusNotice,
        signIn,
        signUp,
        signOut,
        claimDailyChips,
        recordGameResult,
        adminListUsers,
        adminSetUserChips,
        adjustAccountChips,
        incrementAchievementStats,
        searchUsersByUsername,
        listFriendships,
        sendFriendRequest,
        respondFriendRequest,
        removeFriend,
        sendRoomInvite,
        listIncomingInvites,
        respondRoomInvite
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
