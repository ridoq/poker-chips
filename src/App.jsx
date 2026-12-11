import React, { useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { bootPokerEngine, joinRoomByCode, syncAuthProfile } from './engine/pokerEngine';
import Navbar from './components/Navbar';
import DashboardView from './components/DashboardView';
import LobbyView from './components/LobbyView';
import WaitingRoomView from './components/WaitingRoomView';
import GameTableView from './components/GameTableView';
import PokerModals from './components/PokerModals';
import SettingsModal from './components/SettingsModal';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import AdminModal from './components/AdminModal';
import FriendsModal from './components/FriendsModal';
import { POKER_ACHIEVEMENTS, getTierForValue } from './utils/achievements';

function notifyTierUpgrades(prevStats, nextStats) {
  if (typeof window.showToast !== 'function') return;
  const order = { locked: 0, bronze: 1, silver: 2, gold: 3 };
  for (const ach of POKER_ACHIEVEMENTS) {
    const prevTier = getTierForValue(ach, Number(prevStats?.[ach.id] || 0));
    const nextTier = getTierForValue(ach, Number(nextStats?.[ach.id] || 0));
    if (order[nextTier] > order[prevTier]) {
      window.showToast(`Trophy ${ach.title} (${nextTier.toUpperCase()}) terbuka!`, 'success');
    }
  }
}

function PokerAppContent() {
  const {
    profile,
    recordGameResult,
    adjustAccountChips,
    incrementAchievementStats,
    listIncomingInvites,
    respondRoomInvite,
    dailyBonusNotice,
    clearDailyBonusNotice
  } = useAuth();
  const [engineUi, setEngineUi] = useState({
    inRoom: false,
    showLobby: false,
    mode: 'offline',
    roomCode: null,
    startingChips: 5000,
    roundStage: null,
    sfxVolume: 100
  });
  const [incomingInvites, setIncomingInvites] = useState([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState('login');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [inspectedProfile, setInspectedProfile] = useState(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);

  const recordRef = useRef(recordGameResult);
  const adjustRef = useRef(adjustAccountChips);
  const incrementAchRef = useRef(incrementAchievementStats);
  const profileRef = useRef(profile);
  useEffect(() => {
    recordRef.current = recordGameResult;
    adjustRef.current = adjustAccountChips;
    incrementAchRef.current = incrementAchievementStats;
    profileRef.current = profile;
  }, [recordGameResult, adjustAccountChips, incrementAchievementStats, profile]);

  useEffect(() => {
    bootPokerEngine({
      onRender: (nextState) => {
        setEngineUi(nextState);
      },
      onRequireAuth: (tab = 'login') => {
        setAuthTab(tab);
        setAuthModalOpen(true);
      },
      onAdjustChips: (delta) => {
        return adjustRef.current?.(delta);
      },
      onUnlockAchievements: async ({ deltas = {}, maxValues = {} } = {}) => {
        const res = await incrementAchRef.current?.(deltas, maxValues);
        if (res) notifyTierUpgrades(res.prevStats, res.nextStats);
      },
      onMatchFinished: (room, myPlayerId) => {
        const activeProfile = profileRef.current;
        if (!activeProfile) return;

        const podium = room?.podiumWinners || [];
        let targetName = activeProfile.username;
        if (room?.mode !== 'offline') {
          const me = room?.players?.find((p) => p.id === myPlayerId);
          if (me?.name) targetName = me.name;
        }
        const entry = podium.find(
          (w) => String(w.name || '').trim().toLowerCase() === String(targetName || '').trim().toLowerCase()
        );
        const rank = entry?.rank || 0;
        recordRef.current({
          isChampion: rank === 1,
          isPodium: rank >= 1 && rank <= 3
        });
        if (rank === 1) {
          incrementAchRef.current?.({ champion_wins: 1 }, {}).then((res) => {
            if (res) notifyTierUpgrades(res.prevStats, res.nextStats);
          });
        }
      }
    });
  }, []);

  useEffect(() => {
    syncAuthProfile(profile);
  }, [profile]);

  useEffect(() => {
    if (dailyBonusNotice) {
      if (typeof window.showToast === 'function') {
        window.showToast(dailyBonusNotice, 'success');
      }
      clearDailyBonusNotice();
    }
  }, [dailyBonusNotice, clearDailyBonusNotice]);

  useEffect(() => {
    const isPlayingHand = Boolean(engineUi.inRoom && engineUi.roundStage && engineUi.roundStage !== 'waiting');
    if (!profile || isPlayingHand) {
      if (!profile) setIncomingInvites([]);
      return;
    }
    let active = true;
    const poll = async () => {
      try {
        const rows = await listIncomingInvites();
        if (active) {
          const filtered = (rows || []).filter((r) => r.room_code !== engineUi.roomCode);
          setIncomingInvites((prev) => {
            const prevKey = prev.map((x) => x.id).join(',');
            const nextKey = filtered.map((x) => x.id).join(',');
            return prevKey === nextKey ? prev : filtered;
          });
        }
      } catch {
        // ignore polling error
      }
    };
    poll();
    const timer = setInterval(poll, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [profile, engineUi.inRoom, engineUi.roundStage, engineUi.roomCode, listIncomingInvites]);

  const handleAcceptInvite = async (inv) => {
    setIncomingInvites((prev) => prev.filter((x) => x.id !== inv.id));
    try {
      await respondRoomInvite(inv.id, true);
    } catch {
      // ignore if invite status update fails
    }
    joinRoomByCode(inv.room_code, inv.room_mode || 'online');
  };

  const handleDeclineInvite = async (inv) => {
    setIncomingInvites((prev) => prev.filter((x) => x.id !== inv.id));
    await respondRoomInvite(inv.id, false);
  };

  const handleOpenAuth = (tab = 'login') => {
    setAuthTab(tab);
    setAuthModalOpen(true);
  };

  return (
    <>
      <div id="toastContainer" className="toast-container"></div>

      <Navbar
        inRoom={engineUi.inRoom}
        mode={engineUi.mode}
        roundStage={engineUi.roundStage}
        unreadChats={engineUi.unreadChats || 0}
        onOpenAuth={handleOpenAuth}
        onOpenProfile={() => {
          setInspectedProfile(null);
          setProfileModalOpen(true);
        }}
        onOpenFriends={() => setFriendsModalOpen(true)}
        onOpenAdmin={() => setAdminModalOpen(true)}
      />

      {incomingInvites.length > 0 && (
        <div className="invite-toast-banner">
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-main)' }}>
              Undangan Meja dari {incomingInvites[0].sender?.username || 'Teman'}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
              Kode <strong className="mono">{incomingInvites[0].room_code}</strong> &middot; Buy-in{' '}
              <span className="mono">{Number(incomingInvites[0].starting_chips || 5000).toLocaleString('id-ID')}</span> Chip
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => handleAcceptInvite(incomingInvites[0])}
              className="btn-friend-accept"
            >
              Gabung
            </button>
            <button
              type="button"
              onClick={() => handleDeclineInvite(incomingInvites[0])}
              className="btn-friend-danger"
            >
              Tolak
            </button>
          </div>
        </div>
      )}

      <main className={`app-container ${engineUi.inRoom && engineUi.mode === 'online' && engineUi.roundStage && engineUi.roundStage !== 'waiting' ? 'is-online-gameplay' : ''}`}>
        <DashboardView />
        <LobbyView mode={engineUi.mode} onOpenAuth={handleOpenAuth} />
        <WaitingRoomView onOpenInviteFriends={() => setFriendsModalOpen(true)} />
        <GameTableView />
      </main>

      <footer className="app-footer">
        Poker Chips Companion &bull; Main kartu fisik dengan chip digital santai &bull; Bebas taruhan uang asli
      </footer>

      <PokerModals />
      <SettingsModal />
      <AuthModal
        isOpen={authModalOpen}
        initialTab={authTab}
        onClose={() => setAuthModalOpen(false)}
      />
      <ProfileModal
        isOpen={profileModalOpen}
        targetProfile={inspectedProfile}
        onClose={() => {
          setProfileModalOpen(false);
          setInspectedProfile(null);
        }}
        onOpenAdmin={() => setAdminModalOpen(true)}
      />
      <AdminModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
      />
      <FriendsModal
        isOpen={friendsModalOpen}
        onClose={() => setFriendsModalOpen(false)}
        activeRoom={
          engineUi.inRoom && engineUi.roomCode
            ? {
                roomCode: engineUi.roomCode,
                roomMode: engineUi.mode || 'online',
                startingChips: engineUi.startingChips || 5000
              }
            : null
        }
        onInspectProfile={(target) => {
          setInspectedProfile(target);
          setProfileModalOpen(true);
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PokerAppContent />
    </AuthProvider>
  );
}
