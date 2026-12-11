import Peer from 'peerjs';
import { createDeck, shuffleDeck, evaluate7Cards } from '../utils/pokerEvaluator.js';

let engineCallbacks = { onRender: null, onMatchFinished: null, onRequireAuth: null, onAdjustChips: null, onUnlockAchievements: null };
let engineBooted = false;
/**
 * Poker Chips Companion - Dual Mode Engine:
 * Mode 1: OFFLINE (Companion Chip Manager / Satu Meja - Kartu Fisik)
 * Mode 2: ONLINE (WebRTC P2P + Bot Bandar & Pembagi Kartu Otomatis)
 */

// --- Web Audio Synthesizer (Zero External Dependencies) ---
class PokerAudio {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.volume = 1;
    }

    setVolume(percent) {
        const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
        this.volume = clamped / 100;
        this.enabled = clamped > 0;
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    playClink() {
        if (!this.enabled || this.volume <= 0) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.08);
        gain.gain.setValueAtTime(0.3 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
    }

    playCheckKnock() {
        if (!this.enabled || this.volume <= 0) return;
        this.init();
        if (!this.ctx) return;
        [0, 0.09].forEach(delay => {
            const now = this.ctx.currentTime + delay;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.07);
            gain.gain.setValueAtTime(0.4 * this.volume, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.07);
        });
    }

    playFold() {
        if (!this.enabled || this.volume <= 0) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.15);
        gain.gain.setValueAtTime(0.2 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
    }

    playTurnPing() {
        if (!this.enabled || this.volume <= 0) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880.00, now + 0.1);
        gain.gain.setValueAtTime(0.25 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
    }

    playWinFanfare() {
        if (!this.enabled || this.volume <= 0) return;
        this.init();
        if (!this.ctx) return;
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
            const now = this.ctx.currentTime + (idx * 0.12);
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.35 * this.volume, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.25);
        });
    }
}

const sound = new PokerAudio();

// --- Vector Avatar Icons (Zero Emoji) ---
const AVATARS = [
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="color:#0D6E4E"><path d="M12 2C9 7 4 10.5 4 14.5C4 17.5 6.5 19.5 9 19.5C10.4 19.5 11.4 18.8 12 18C12.6 18.8 13.6 19.5 15 19.5C17.5 19.5 20 17.5 20 14.5C20 10.5 15 7 12 2ZM10.5 19.5L9 22H15L13.5 19.5H10.5Z"/></svg>',
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="color:#D70015"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="color:#D70015"><path d="M12 2L20 12L12 22L4 12Z"/></svg>',
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="color:#1D1D1F"><path d="M12 3a4.5 4.5 0 0 0-4.4 5.5 4.5 4.5 0 1 0 3.4 7.7L9.5 22h5l-1.5-5.8a4.5 4.5 0 1 0 3.4-7.7A4.5 4.5 0 0 0 12 3z"/></svg>',
    '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" style="color:#0D6E4E"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>',
    '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" style="color:#0071E3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" style="color:#C93400"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" style="color:#0D6E4E"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" style="color:#0071E3"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg>',
    '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" style="color:#1D1D1F"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'
];

// --- Main Application State ---
const appState = {
    mode: 'offline', // 'offline' or 'online'
    offlinePlayers: ['Ridoo', 'Budi', 'Andi', 'Citra'],
    
    // Game Room State
    room: null,
    myPlayerId: 'p_host',
    isHost: true,

    // WebRTC Online Networking
    peer: null,
    connections: [], // Host stores connection to each client
    hostConn: null,  // Client stores connection to host
    isLeaving: false,
    hostKeepaliveInterval: null,
    clientReconnectTimer: null,
    clientInGameRetries: 0,

    // UI state
    authProfile: null,
    showLobby: false,
    settings: { sfxVolume: 100 },
    selectedWinners: new Set(),
    activeRaiseAmount: 0,
    isTurnAlerted: false,
    isJoining: false,
    showMyCards: false,
    lastTrackedHand: 0,
    unreadChats: 0,
    lastChatCount: 0,
    isChatOpen: false,
    podiumShown: false,
    seatChatBubbles: {},
    autoNextTimer: null,
    autoNextCountdownInterval: null,
    localAutoNextTarget: 0
};

// Shared PeerJS config with redundant STUN + Open Relay TURN (UDP/TCP 80 & 443)
// so devices behind cellular CGNAT / Symmetric NAT / strict Wi-Fi still connect.
const PEER_OPTIONS = {
    debug: 1,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:openrelay.metered.ca:80' },
            {
                urls: 'turn:openrelay.metered.ca:80',
                username: 'openrelayproject',
                credential: 'openrelayproject'
            },
            {
                urls: 'turn:openrelay.metered.ca:443',
                username: 'openrelayproject',
                credential: 'openrelayproject'
            },
            {
                urls: 'turn:openrelay.metered.ca:443?transport=tcp',
                username: 'openrelayproject',
                credential: 'openrelayproject'
            }
        ],
        iceCandidatePoolSize: 4
    }
};

function createConfiguredPeer(peerId = null) {
    return peerId ? new Peer(peerId, PEER_OPTIONS) : new Peer(PEER_OPTIONS);
}

function safeSendConn(conn, payload) {
    if (!conn || !conn.open) return false;
    try {
        conn.send(payload);
        return true;
    } catch (err) {
        console.warn('Peer send failed:', err);
        return false;
    }
}

function clearNetworkTimers() {
    if (appState.hostKeepaliveInterval) {
        clearInterval(appState.hostKeepaliveInterval);
        appState.hostKeepaliveInterval = null;
    }
    if (appState.clientReconnectTimer) {
        clearTimeout(appState.clientReconnectTimer);
        appState.clientReconnectTimer = null;
    }
}

function ensurePeerSignalingAlive() {
    if (appState.isLeaving || !appState.room || appState.room.mode === 'offline') return;
    if (appState.peer && !appState.peer.destroyed && appState.peer.disconnected) {
        try {
            appState.peer.reconnect();
        } catch (err) {
            console.warn('Peer signaling reconnect skipped:', err);
        }
    }
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        ensurePeerSignalingAlive();
    }
});
window.addEventListener('online', ensurePeerSignalingAlive);

function getClientUid() {
    let uid = localStorage.getItem('pokerchips_client_uid');
    if (!uid) {
        uid = 'uid_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('pokerchips_client_uid', uid);
    }
    return uid;
}

const PAID_ROOMS_KEY = 'pokerchips_paid_rooms';

function readPaidRooms() {
    try {
        return JSON.parse(localStorage.getItem(PAID_ROOMS_KEY) || '{}');
    } catch {
        return {};
    }
}

function markRoomBuyInPaid(roomCode, accountId, buyIn) {
    if (!roomCode || !accountId) return;
    const map = readPaidRooms();
    map[`${roomCode}:${accountId}`] = { roomCode, accountId, buyIn: Number(buyIn) || 0, ts: Date.now() };
    localStorage.setItem(PAID_ROOMS_KEY, JSON.stringify(map));
}

function hasPaidRoomBuyIn(roomCode, accountId) {
    if (!roomCode || !accountId) return false;
    const map = readPaidRooms();
    return Boolean(map[`${roomCode}:${accountId}`]);
}

function clearRoomBuyInPaid(roomCode, accountId) {
    if (!roomCode) return;
    const map = readPaidRooms();
    if (accountId) {
        delete map[`${roomCode}:${accountId}`];
    } else {
        Object.keys(map).forEach(k => {
            if (k.startsWith(`${roomCode}:`)) delete map[k];
        });
    }
    localStorage.setItem(PAID_ROOMS_KEY, JSON.stringify(map));
}

function saveSession() {
    if (!appState.room || appState.room.mode === 'offline') return;
    try {
        const me = appState.room.players.find(p => p.id === appState.myPlayerId);
        const sessionData = {
            roomCode: appState.room.code,
            mode: appState.room.mode,
            isHost: appState.isHost,
            playerId: appState.myPlayerId,
            playerName: me ? me.name : '',
            roomSnapshot: appState.isHost ? appState.room : null,
            updatedAt: Date.now()
        };
        localStorage.setItem('pokerchips_session', JSON.stringify(sessionData));
    } catch (e) {}
}

function loadSession() {
    try {
        const raw = localStorage.getItem('pokerchips_session');
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        // Expire stale session after 12 hours
        if (!parsed || !parsed.roomCode || (Date.now() - (parsed.updatedAt || 0) > 12 * 3600 * 1000)) {
            localStorage.removeItem('pokerchips_session');
            return null;
        }
        return parsed;
    } catch (e) {
        return null;
    }
}

function clearSession() {
    try {
        localStorage.removeItem('pokerchips_session');
    } catch (e) {}
}

// Number formatter
function fmt(num) {
    if (num === null || num === undefined) return '0';
    return Number(num).toLocaleString('id-ID');
}

// Show Toast
function showToast(msg, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const el = document.createElement('div');
    el.className = `toast-msg toast-${type}`;
    el.innerHTML = `<span>${msg}</span>`;
    container.appendChild(el);

    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 250);
    }, 3200);
}

// Toggle Mode (Offline 1 Meja vs Offline Multi-HP vs Online)
function switchMode(newMode) {
    if (!newMode) {
        document.getElementById('tabOffline')?.classList.remove('active');
        document.getElementById('tabIrlP2p')?.classList.remove('active');
        document.getElementById('tabOnline')?.classList.remove('active');
        document.getElementById('panelOffline')?.classList.add('hidden');
        document.getElementById('panelOnline')?.classList.add('hidden');
        notifyReactState();
        return;
    }
    appState.mode = newMode;
    document.getElementById('tabOffline')?.classList.toggle('active', newMode === 'offline');
    document.getElementById('tabIrlP2p')?.classList.toggle('active', newMode === 'irl_p2p');
    document.getElementById('tabOnline')?.classList.toggle('active', newMode === 'online');

    document.getElementById('panelOffline')?.classList.toggle('hidden', newMode !== 'offline');
    document.getElementById('panelOnline')?.classList.toggle('hidden', newMode === 'offline');

    const titleEl = document.getElementById('onlineModeBannerText');
    if (titleEl) {
        titleEl.textContent = newMode === 'irl_p2p'
            ? 'Mode Offline Multi-HP (Kartu Fisik): Kartu tetap fisik di meja, chip & taruhan sinkron di HP masing-masing.'
            : 'Mode Online (Bot Bandar): Pembagian kartu & penentuan pemenang otomatis lewat WebRTC.';
    }
    notifyReactState();
}

// =========================================================
// MODE 1: OFFLINE (COMPANION CHIP MANAGER)
// =========================================================

function renderOfflinePlayerTags() {
    const container = document.getElementById('offlinePlayerTags');
    if (!container) return;
    container.innerHTML = appState.offlinePlayers.map((name, idx) => `
        <div class="player-chip-tag">
            <span>${AVATARS[idx % AVATARS.length]}</span>
            <span>${name}</span>
            ${appState.offlinePlayers.length > 2 ? `<span onclick="removeOfflinePlayer(${idx})" class="tag-del-btn" title="Hapus Pemain">&times;</span>` : ''}
        </div>
    `).join('');
}

function addOfflinePlayer() {
    const input = document.getElementById('offlinePlayerInput');
    const name = input.value.trim();
    if (!name) return;
    if (appState.offlinePlayers.length >= 10) {
        showToast('Maksimal 10 pemain di satu meja!', 'warning');
        return;
    }
    appState.offlinePlayers.push(name);
    input.value = '';
    renderOfflinePlayerTags();
}

function removeOfflinePlayer(idx) {
    if (appState.offlinePlayers.length <= 2) {
        showToast('Minimal harus ada 2 pemain!', 'warning');
        return;
    }
    appState.offlinePlayers.splice(idx, 1);
    renderOfflinePlayerTags();
}

function startOfflineGame() {
    sound.init();
    const startingChips = parseInt(document.getElementById('offlineStartingChips').value) || 5000;
    const initialSB = parseInt(document.getElementById('offlineInitialSB').value) || 20;
    const initialBB = initialSB * 2;
    const blindRule = document.getElementById('offlineBlindRule').value || 'every_round';
    const blindStep = 10;

    const players = appState.offlinePlayers.map((name, idx) => ({
        id: `p_${idx}`,
        name: name,
        seat: idx,
        chips: startingChips,
        current_bet: 0,
        total_hand_bet: 0,
        status: 'active',
        is_host: idx === 0,
        avatar: AVATARS[idx % AVATARS.length]
    }));

    appState.room = {
        mode: 'offline',
        code: 'MEJA-OFFLINE',
        handHistory: [],
        chats: [],
        eliminationOrder: [],
        podiumWinners: [],
        tournamentEnded: false,
        settings: {
            starting_chips: startingChips,
            initial_sb: initialSB,
            initial_bb: initialBB,
            blind_rule: blindRule,
            blind_step: blindStep
        },
        game: {
            hand_number: 0,
            round_stage: 'not_started',
            small_blind: initialSB,
            big_blind: initialBB,
            pot: 0,
            current_round_pot: 0,
            current_highest_bet: 0,
            min_raise: initialBB,
            dealer_index: -1,
            sb_index: -1,
            bb_index: -1,
            current_turn_index: -1,
            last_raiser_index: -1,
            acted_players: [],
            logs: ['Meja Offline Dimulai! Kartu fisik dipegang pemain.'],
            winners: []
        },
        players: players
    };

    appState.myPlayerId = players[0].id;
    appState.isHost = true;

    // Start Hand #1
    initNextHandOffline();
    render();
    showToast('Meja Offline dimulai! Selamat bermain.', 'success');
}

function calculateBlinds(initialSB, handNum, rule, step) {
    const handsPassed = Math.max(0, handNum - 1);
    if (rule === 'every_round') {
        const sb = initialSB + (handsPassed * step);
        return [sb, sb * 2];
    } else if (rule === 'every_3_hands') {
        const levels = Math.floor(handsPassed / 3);
        const sb = Math.round((initialSB * Math.pow(1.5, levels)) / 5) * 5;
        return [sb, sb * 2];
    } else if (rule === 'every_5_hands') {
        const levels = Math.floor(handsPassed / 5);
        const sb = Math.round(initialSB * Math.pow(2, levels));
        return [sb, sb * 2];
    }
    return [initialSB, initialSB * 2];
}

function initNextHandOffline() {
    const r = appState.room;
    const g = r.game;
    const n = r.players.length;

    // Filter players with chips > 0
    let eligible = 0;
    r.players.forEach(p => {
        if (p.chips > 0) {
            p.status = 'active';
            p.current_bet = 0;
            p.total_hand_bet = 0;
            eligible++;
        } else {
            p.status = 'busted';
            p.current_bet = 0;
        }
    });

    if (eligible < 2) {
        if (r.tournamentEnded && r.podiumWinners?.length) {
            openPodiumModal();
        } else {
            showToast('Minimal 2 pemain harus memiliki chip! Silakan Rebuy pemain yang kehabisan chip.', 'warning');
        }
        return;
    }

    g.hand_number += 1;
    const [sbAmt, bbAmt] = calculateBlinds(r.settings.initial_sb, g.hand_number, r.settings.blind_rule, r.settings.blind_step);
    g.small_blind = sbAmt;
    g.big_blind = bbAmt;

    // Rotate dealer
    g.dealer_index = (g.dealer_index + 1) % n;
    while (r.players[g.dealer_index].status === 'busted') {
        g.dealer_index = (g.dealer_index + 1) % n;
    }

    // Determine SB & BB
    if (eligible === 2) {
        g.sb_index = g.dealer_index;
        g.bb_index = getNextActivePlayer(g.dealer_index);
    } else {
        g.sb_index = getNextActivePlayer(g.dealer_index);
        g.bb_index = getNextActivePlayer(g.sb_index);
    }

    // Deduct Small Blind
    const sbPlayer = r.players[g.sb_index];
    const actualSB = Math.min(sbPlayer.chips, sbAmt);
    sbPlayer.chips -= actualSB;
    sbPlayer.current_bet = actualSB;
    sbPlayer.total_hand_bet = actualSB;
    if (sbPlayer.chips === 0) sbPlayer.status = 'all_in';

    // Deduct Big Blind
    const bbPlayer = r.players[g.bb_index];
    const actualBB = Math.min(bbPlayer.chips, bbAmt);
    bbPlayer.chips -= actualBB;
    bbPlayer.current_bet = actualBB;
    bbPlayer.total_hand_bet = actualBB;
    if (bbPlayer.chips === 0) bbPlayer.status = 'all_in';

    g.pot = 0;
    g.current_round_pot = actualSB + actualBB;
    g.current_highest_bet = Math.max(actualSB, actualBB);
    g.min_raise = g.current_highest_bet + bbAmt;

    // First turn: Heads up -> SB acts first. 3+ -> Under the gun (left of BB)
    g.current_turn_index = (eligible === 2) ? g.sb_index : getNextActivePlayer(g.bb_index);
    g.last_raiser_index = g.bb_index;
    g.acted_players = [];
    g.round_stage = 'preflop';
    g.winners = [];

    g.logs.push(`=== Putaran #${g.hand_number} Dimulai === | SB: ${fmt(sbAmt)} / BB: ${fmt(bbAmt)}`);
    sound.playClink();
    render();
}

function getNextActivePlayer(startIndex) {
    const players = appState.room.players;
    const n = players.length;
    for (let i = 1; i <= n; i++) {
        const idx = (startIndex + i) % n;
        if (players[idx].status === 'active') {
            return idx;
        }
    }
    return -1;
}

// Advance Betting Stage (Pre-flop -> Flop -> Turn -> River -> Showdown)
function advanceBettingStage() {
    const r = appState.room;
    const g = r.game;

    // Sweep current round bets into pot
    let sweep = 0;
    r.players.forEach(p => {
        sweep += p.current_bet;
        p.current_bet = 0;
    });

    g.pot += sweep;
    g.current_round_pot = 0;
    g.current_highest_bet = 0;
    g.min_raise = g.big_blind;
    g.last_raiser_index = -1;
    g.acted_players = [];

    const order = ['preflop', 'flop', 'turn', 'river', 'showdown'];
    const curIdx = order.indexOf(g.round_stage);

    if (curIdx !== -1 && curIdx < order.length - 1) {
        g.round_stage = order[curIdx + 1];
        g.logs.push(`--- Tahap ${g.round_stage.toUpperCase()} (Total Pot: ${fmt(g.pot)} chip) ---`);

        if (g.round_stage === 'showdown') {
            g.current_turn_index = -1;
            g.logs.push('Buka kartu fisik di meja! Pilih pemenang untuk bagi pot.');
            return;
        }

        // Check if only <= 1 player can still bet
        const bettable = r.players.filter(p => p.status === 'active' && p.chips > 0).length;
        if (bettable <= 1) {
            g.round_stage = 'showdown';
            g.current_turn_index = -1;
            g.logs.push('Semua pemain All-In! Langsung Showdown.');
            return;
        }

        g.current_turn_index = getNextActivePlayer(g.dealer_index);
    } else {
        g.round_stage = 'showdown';
        g.current_turn_index = -1;
    }
}

function finalizeHandOutcome(totalPot) {
    const r = appState.room;
    if (!r) return;
    const g = r.game;

    if (!r.handHistory) r.handHistory = [];
    if (!r.eliminationOrder) r.eliminationOrder = [];

    // 1. Save to Hand History
    r.handHistory.unshift({
        handNumber: g.hand_number,
        potWon: totalPot,
        isOnline: r.mode === 'online',
        communityCards: r.community_cards ? [...r.community_cards] : [],
        winners: (g.winners || []).map(w => ({
            name: w.player_name,
            amount: w.win_amount,
            desc: w.hand_desc || 'Menang'
        }))
    });
    if (r.handHistory.length > 25) r.handHistory.pop();

    // 2. Track newly busted players (chips === 0) in elimination order
    r.players.forEach(p => {
        if (p.chips <= 0) {
            p.chips = 0;
            p.status = 'busted';
            const alreadyRecorded = r.eliminationOrder.some(e => e.player_id === p.id);
            if (!alreadyRecorded) {
                r.eliminationOrder.push({
                    player_id: p.id,
                    name: p.name,
                    avatar: p.avatar,
                    eliminatedHand: g.hand_number
                });
            }
        }
    });

    // 3. Check if tournament ended (only 1 player remaining with chips > 0)
    const survivors = r.players.filter(p => p.chips > 0);
    if (r.players.length >= 2 && survivors.length === 1) {
        r.tournamentEnded = true;
        const champion = survivors[0];
        const secondPlace = r.eliminationOrder[r.eliminationOrder.length - 1];
        const thirdPlace = r.eliminationOrder.length >= 2 ? r.eliminationOrder[r.eliminationOrder.length - 2] : null;

        r.podiumWinners = [
            { rank: 1, name: champion.name, avatar: champion.avatar, chips: champion.chips, note: 'Juara Utama (Bertahan Terakhir)' }
        ];
        if (secondPlace) {
            r.podiumWinners.push({ rank: 2, name: secondPlace.name, avatar: secondPlace.avatar, chips: 0, note: `Tereliminasi di Putaran #${secondPlace.eliminatedHand}` });
        }
        if (thirdPlace) {
            r.podiumWinners.push({ rank: 3, name: thirdPlace.name, avatar: thirdPlace.avatar, chips: 0, note: `Tereliminasi di Putaran #${thirdPlace.eliminatedHand}` });
        }
    } else if (survivors.length >= 2) {
        r.tournamentEnded = false;
        r.podiumWinners = [];
    }

    if (r.mode === 'online' && g.round_stage === 'hand_ended') {
        if (!r.tournamentEnded && survivors.length >= 2 && appState.isHost) {
            scheduleOnlineAutoNextRound(10000);
        } else {
            clearAutoNextRoundTimers();
            g.auto_next_at = 0;
        }
    }
}

function clearAutoNextRoundTimers(resetTarget = true) {
    if (appState.autoNextTimer) {
        clearTimeout(appState.autoNextTimer);
        appState.autoNextTimer = null;
    }
    if (appState.autoNextCountdownInterval) {
        clearInterval(appState.autoNextCountdownInterval);
        appState.autoNextCountdownInterval = null;
    }
    if (resetTarget) {
        appState.localAutoNextTarget = 0;
    }
}

function scheduleOnlineAutoNextRound(delayMs = 10000) {
    clearAutoNextRoundTimers();
    const r = appState.room;
    const g = r?.game;
    if (!r || !g || !appState.isHost || r.mode !== 'online' || g.round_stage !== 'hand_ended') return;
    if (r.tournamentEnded || r.players.filter(p => p.chips > 0).length < 2) {
        g.auto_next_at = 0;
        return;
    }

    const safeDelay = Math.max(0, Number(delayMs) || 0);
    g.auto_next_at = Date.now() + safeDelay;
    appState.localAutoNextTarget = g.auto_next_at;

    appState.autoNextTimer = setTimeout(() => {
        appState.autoNextTimer = null;
        const curr = appState.room;
        if (!curr || !appState.isHost || curr.mode !== 'online') return;
        if (curr.game?.round_stage !== 'hand_ended' || curr.tournamentEnded) return;
        if (curr.players.filter(p => p.chips > 0).length < 2) return;
        startOnlineGame();
    }, safeDelay);
}

function syncClientAutoNextTarget(room) {
    if (room?.mode === 'online' && room.game?.round_stage === 'hand_ended' && !room.tournamentEnded && room.game.auto_next_remaining_ms > 0) {
        appState.localAutoNextTarget = Date.now() + room.game.auto_next_remaining_ms;
    } else {
        appState.localAutoNextTarget = 0;
    }
}

function getAutoNextRemainingSeconds() {
    const r = appState.room;
    const target = appState.isHost ? (r?.game?.auto_next_at || 0) : (appState.localAutoNextTarget || 0);
    if (!target) return 0;
    return Math.max(0, Math.ceil((target - Date.now()) / 1000));
}

function getAutoNextHostLabel(remSec) {
    return remSec > 0 ? `Lanjut Sekarang (${remSec}d)` : 'Memulai Putaran...';
}

function getAutoNextClientHtml(remSec) {
    return remSec > 0
        ? `Putaran berikutnya dimulai otomatis dalam <strong style="color: var(--poker-green);">${remSec} detik</strong>...`
        : 'Memulai putaran berikutnya...';
}

function updateAutoNextCountdownDOM() {
    const r = appState.room;
    const g = r?.game;
    if (!r || !g || r.mode !== 'online' || g.round_stage !== 'hand_ended' || r.tournamentEnded) {
        if (appState.autoNextCountdownInterval) {
            clearInterval(appState.autoNextCountdownInterval);
            appState.autoNextCountdownInterval = null;
        }
        return;
    }

    const remSec = getAutoNextRemainingSeconds();
    const hostLabel = document.getElementById('autoNextActionLabel');
    if (hostLabel) {
        hostLabel.innerText = getAutoNextHostLabel(remSec);
    }
    const clientLabel = document.getElementById('autoNextClientLabel');
    if (clientLabel) {
        clientLabel.innerHTML = getAutoNextClientHtml(remSec);
    }
}

function ensureAutoNextCountdownInterval() {
    const r = appState.room;
    const g = r?.game;
    const active = r && g && r.mode === 'online' && g.round_stage === 'hand_ended' && !r.tournamentEnded
        && r.players.filter(p => p.chips > 0).length >= 2
        && (appState.isHost ? g.auto_next_at > 0 : appState.localAutoNextTarget > 0);

    if (!active) {
        if (appState.autoNextCountdownInterval) {
            clearInterval(appState.autoNextCountdownInterval);
            appState.autoNextCountdownInterval = null;
        }
        return;
    }

    if (!appState.autoNextCountdownInterval) {
        appState.autoNextCountdownInterval = setInterval(updateAutoNextCountdownDOM, 250);
    }
}

// Execute Player Action (Offline)
function executePlayerActionOffline(actionType, raiseAmt = 0) {
    const r = appState.room;
    const g = r.game;
    const turnIdx = g.current_turn_index;
    if (turnIdx === -1) return;

    const player = r.players[turnIdx];
    if (!player || player.status !== 'active') {
        const nextValid = getNextActivePlayer(turnIdx);
        if (nextValid === -1) advanceBettingStage();
        else g.current_turn_index = nextValid;
        render();
        return;
    }

    const highest = g.current_highest_bet;
    const diff = highest - player.current_bet;

    if (actionType === 'fold') {
        player.status = 'folded';
        g.logs.push(`${player.name} FOLD.`);
        sound.playFold();

        // Check if only 1 unfolded player remains
        const activeUnfolded = r.players.filter(p => p.status === 'active' || p.status === 'all_in');
        if (activeUnfolded.length <= 1) {
            const winner = activeUnfolded[0];
            let sweep = 0;
            r.players.forEach(p => { sweep += p.current_bet; p.current_bet = 0; });
            const totalWin = g.pot + sweep;
            winner.chips += totalWin;
            g.pot = 0;
            g.current_round_pot = 0;
            g.round_stage = 'hand_ended';
            g.current_turn_index = -1;
            g.winners = [{ player_id: winner.id, player_name: winner.name, win_amount: totalWin, hand_desc: 'Semua Lawan Fold' }];
            g.logs.push(`Semua lawan FOLD! ${winner.name} memenangkan pot ${fmt(totalWin)} chip!`);
            finalizeHandOutcome(totalWin);
            sound.playWinFanfare();
            render();
            return;
        }
    } else if (actionType === 'check') {
        if (diff > 0) {
            showToast(`Tidak bisa check, ada taruhan ${fmt(highest)}!`, 'warning');
            return;
        }
        g.logs.push(`${player.name} CHECK.`);
        sound.playCheckKnock();
    } else if (actionType === 'call') {
        const pay = Math.min(player.chips, diff);
        player.chips -= pay;
        player.current_bet += pay;
        player.total_hand_bet += pay;
        g.current_round_pot += pay;

        if (player.chips === 0) {
            player.status = 'all_in';
            g.logs.push(`${player.name} CALL ALL-IN (${fmt(pay)} chip)!`);
        } else {
            g.logs.push(`${player.name} CALL (${fmt(pay)} chip).`);
        }
        sound.playClink();
    } else if (actionType === 'raise') {
        let add = raiseAmt - player.current_bet;
        if (add > player.chips) {
            add = player.chips;
            raiseAmt = player.current_bet + add;
        }
        player.chips -= add;
        player.current_bet += add;
        player.total_hand_bet += add;
        g.current_round_pot += add;
        g.current_highest_bet = player.current_bet;
        g.min_raise = player.current_bet + g.big_blind;
        g.last_raiser_index = turnIdx;
        g.acted_players = [player.id];

        if (player.chips === 0) {
            player.status = 'all_in';
            g.logs.push(`${player.name} RAISE ALL-IN ke ${fmt(player.current_bet)} chip!`);
        } else {
            g.logs.push(`${player.name} RAISE ke ${fmt(player.current_bet)} chip.`);
        }
        sound.playClink();
        closeRaiseModal();
    }

    if (!g.acted_players.includes(player.id)) {
        g.acted_players.push(player.id);
    }

    // Check if betting round complete (do not advance prematurely while another active player still needs to call an All-In)
    const activeNonAllin = r.players.filter(p => p.status === 'active');
    const allMatched = activeNonAllin.every(p => g.acted_players.includes(p.id) && p.current_bet === g.current_highest_bet);

    if (activeNonAllin.length === 0 || allMatched) {
        advanceBettingStage();
    } else {
        g.current_turn_index = getNextActivePlayer(turnIdx);
        if (g.current_turn_index === -1) {
            advanceBettingStage();
        }
    }

    render();
}

// Settle Winner (Offline Showdown)
function settleWinnerOffline() {
    if (appState.selectedWinners.size === 0) {
        showToast('Pilih minimal 1 pemenang kartu terbaik!', 'warning');
        return;
    }

    const r = appState.room;
    const g = r.game;

    let sweep = 0;
    r.players.forEach(p => { sweep += p.current_bet; p.current_bet = 0; });
    const totalPot = g.pot + sweep;

    const winnerIds = Array.from(appState.selectedWinners);
    const count = winnerIds.length;
    const split = Math.floor(totalPot / count);
    let rem = totalPot % count;

    g.winners = [];
    winnerIds.forEach(id => {
        const p = r.players.find(x => x.id === id);
        if (p) {
            let win = split;
            if (rem > 0) { win += 1; rem--; }
            p.chips += win;
            g.winners.push({ player_id: p.id, player_name: p.name, win_amount: win });
        }
    });

    g.pot = 0;
    g.current_round_pot = 0;
    g.round_stage = 'hand_ended';
    g.current_turn_index = -1;

    const names = g.winners.map(w => `${w.player_name} (+${fmt(w.win_amount)} chip)`).join(', ');
    g.logs.push(`PEMENANG: ${names}! Pot dibagikan.`);
    finalizeHandOutcome(totalPot);
    sound.playWinFanfare();

    appState.selectedWinners.clear();
    closeShowdownModal();
    if (r.mode === 'irl_p2p') broadcastOnlineState();
    render();
}

// =========================================================
// MODE 2: ONLINE (WEBRTC P2P + BOT BANDAR)
// =========================================================

function generateOnlineRoomCode() {
    return 'PK-' + Math.floor(1000 + Math.random() * 9000);
}

function handleCreateOnlineRoom(e) {
    e.preventDefault();
    sound.init();

    const roomMode = appState.mode === 'irl_p2p' ? 'irl_p2p' : 'online';
    const startingChips = parseInt(document.getElementById('onlineStartingChips').value) || 5000;
    const initialSB = parseInt(document.getElementById('onlineInitialSB').value) || 20;
    const blindRule = document.getElementById('onlineBlindRule').value || 'every_round';
    const maxPlayers = Math.min(8, Math.max(2, parseInt(document.getElementById('onlineMaxPlayers')?.value, 10) || 8));

    let hostName = document.getElementById('onlineHostName')?.value.trim() || 'Host';
    if (roomMode === 'online') {
        if (!appState.authProfile) {
            showToast('Silakan login terlebih dahulu untuk bermain Mode Online!', 'warning');
            engineCallbacks.onRequireAuth?.('login');
            return;
        }
        hostName = appState.authProfile.username || hostName;
        const accountChips = Number(appState.authProfile.chips ?? 0);
        if (accountChips < startingChips) {
            showToast(`Saldo chips akun kurang! Saldo: ${fmt(accountChips)}, Buy-in: ${fmt(startingChips)}.`, 'error');
            return;
        }
        engineCallbacks.onAdjustChips?.(-startingChips);
    }

    const roomCode = generateOnlineRoomCode();
    if (roomMode === 'online' && appState.authProfile?.id) {
        markRoomBuyInPaid(roomCode, appState.authProfile.id, startingChips);
    }

    const hostPlayerId = 'p_host_' + Math.random().toString(36).substr(2, 6);
    appState.isLeaving = false;
    appState.podiumShown = false;
    appState.unreadChats = 0;
    appState.lastChatCount = 0;
    appState.room = {
        mode: roomMode,
        code: roomCode,
        deck: [],
        community_cards: [],
        handHistory: [],
        chats: [],
        eliminationOrder: [],
        podiumWinners: [],
        tournamentEnded: false,
        settings: {
            starting_chips: startingChips,
            initial_sb: initialSB,
            initial_bb: initialSB * 2,
            blind_rule: blindRule,
            blind_step: 10,
            max_players: maxPlayers,
            custom_max_players: true
        },
        game: {
            hand_number: 0,
            round_stage: 'waiting',
            small_blind: initialSB,
            big_blind: initialSB * 2,
            pot: 0,
            current_round_pot: 0,
            current_highest_bet: 0,
            min_raise: initialSB * 2,
            dealer_index: -1,
            sb_index: -1,
            bb_index: -1,
            current_turn_index: -1,
            logs: [roomMode === 'irl_p2p'
                ? `Room Multi-HP (Kartu Fisik IRL) ${roomCode} dibuat oleh ${hostName}. Bagikan link ke HP pemain!`
                : `Room Online ${roomCode} dibuat oleh ${hostName}. Bot Bandar siap mengocok kartu!`],
            winners: []
        },
        players: [
            {
                id: hostPlayerId,
                name: hostName,
                seat: 0,
                chips: startingChips,
                current_bet: 0,
                total_hand_bet: 0,
                status: 'active',
                is_host: true,
                avatar: AVATARS[0],
                hole_cards: []
            }
        ]
    };

    appState.myPlayerId = hostPlayerId;
    appState.isHost = true;

    initPeerHost(roomCode);

    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    url.searchParams.set('mode', roomMode);
    window.history.replaceState({}, '', url.toString());

    render();
    showToast(`Room Online ${roomCode} berhasil dibuat! Bagikan link/QR ke teman.`, 'success');
}

function initPeerHost(roomCode, retryCount = 0) {
    if (typeof Peer === 'undefined') {
        showToast('Library WebRTC belum termuat. Cek koneksi internet!', 'error');
        return;
    }

    clearNetworkTimers();
    appState.isLeaving = false;

    if (appState.peer) {
        try { appState.peer.destroy(); } catch (e) {}
        appState.peer = null;
    }
    appState.connections = [];

    const peerId = 'pokerchips-' + roomCode.replace(/[^A-Z0-9]/gi, '');
    let peer;
    try {
        peer = createConfiguredPeer(peerId);
    } catch (err) {
        peer = createConfiguredPeer();
    }
    appState.peer = peer;

    peer.on('open', id => {
        if (appState.peer !== peer) return;
        console.log('Peer Host Ready with ID:', id);
    });

    peer.on('disconnected', () => {
        if (appState.peer !== peer || appState.isLeaving) return;
        if (appState.room && appState.isHost && !peer.destroyed) {
            setTimeout(() => {
                if (appState.peer === peer && !peer.destroyed && peer.disconnected && !appState.isLeaving) {
                    try { peer.reconnect(); } catch (e) {}
                }
            }, 1000);
        }
    });

    peer.on('error', err => {
        if (appState.peer !== peer || appState.isLeaving) return;
        console.warn('Peer Host Error:', err.type);
        if (err.type === 'unavailable-id' && retryCount < 6 && appState.room && appState.isHost) {
            setTimeout(() => {
                if (appState.room && appState.isHost && !appState.isLeaving) {
                    initPeerHost(roomCode, retryCount + 1);
                }
            }, 1500);
        } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type) && appState.room && appState.isHost) {
            setTimeout(() => {
                if (appState.peer === peer && !peer.destroyed && appState.room && appState.isHost && !appState.isLeaving) {
                    if (peer.disconnected) {
                        try { peer.reconnect(); } catch (e) {}
                    } else if (retryCount < 6) {
                        initPeerHost(roomCode, retryCount + 1);
                    }
                }
            }, 2000);
        }
    });

    peer.on('connection', conn => {
        if (appState.peer !== peer) return;
        // Deduplicate connection by peer ID
        appState.connections = appState.connections.filter(c => c.peer !== conn.peer);
        appState.connections.push(conn);

        conn.on('data', data => {
            handleHostIncomingMessage(conn, data);
        });

        conn.on('close', () => {
            appState.connections = appState.connections.filter(c => c !== conn);
        });

        conn.on('iceStateChanged', state => {
            if (state === 'failed' || state === 'closed') {
                appState.connections = appState.connections.filter(c => c !== conn);
            }
        });
    });

    appState.hostKeepaliveInterval = setInterval(() => {
        if (appState.room && appState.isHost && !appState.isLeaving) {
            ensurePeerSignalingAlive();
        } else {
            clearNetworkTimers();
        }
    }, 12000);
}

function handleHostIncomingMessage(conn, data) {
    if (!appState.room) return;

    if (data.type === 'JOIN') {
        const cleanName = (data.playerName || '').trim() || `Pemain ${appState.room.players.length + 1}`;
        const clientUid = data.clientUid || conn.peer;
        const knownPlayerId = data.knownPlayerId || '';

        // Check if this client/id/peer/name already exists in the room (prevent double join!)
        const existing = appState.room.players.find(p =>
            (knownPlayerId && p.id === knownPlayerId) ||
            (p.client_uid && p.client_uid === clientUid) ||
            (p.peer_id && p.peer_id === conn.peer) ||
            (!p.is_host && p.name.trim().toLowerCase() === cleanName.toLowerCase())
        );

        if (existing) {
            existing.peer_id = conn.peer;
            existing.client_uid = clientUid;
            conn.playerId = existing.id;

            safeSendConn(conn, {
                type: 'WELCOME',
                playerId: existing.id,
                isRejoin: true,
                room: getSanitizedRoomForPlayer(existing.id)
            });

            broadcastOnlineState();
            render();
            return;
        }

        if (appState.room.players.length >= appState.room.settings.max_players) {
            safeSendConn(conn, { type: 'ERROR', message: 'Room sudah penuh!' });
            return;
        }

        if (appState.room.mode === 'online') {
            if (typeof data.accountChips !== 'number') {
                safeSendConn(conn, { type: 'ERROR', message: 'Silakan login terlebih dahulu untuk masuk room Online!' });
                return;
            }
            if (data.accountChips < appState.room.settings.starting_chips) {
                safeSendConn(conn, {
                    type: 'ERROR',
                    message: `Saldo chips akun (${fmt(data.accountChips)}) kurang dari buy-in meja (${fmt(appState.room.settings.starting_chips)})!`
                });
                return;
            }
        }

        const newId = 'p_' + Math.random().toString(36).substr(2, 6);
        const seat = appState.room.players.length;
        const newPlayer = {
            id: newId,
            client_uid: clientUid,
            peer_id: conn.peer,
            name: cleanName,
            seat: seat,
            chips: appState.room.settings.starting_chips,
            current_bet: 0,
            total_hand_bet: 0,
            status: 'active',
            is_host: false,
            avatar: AVATARS[seat % AVATARS.length],
            hole_cards: []
        };
        conn.playerId = newId;
        appState.room.players.push(newPlayer);
        appState.room.game.logs.push(`${newPlayer.name} bergabung ke meja!`);

        // Send welcome back to this peer
        safeSendConn(conn, {
            type: 'WELCOME',
            playerId: newId,
            room: getSanitizedRoomForPlayer(newId)
        });

        broadcastOnlineState();
        render();
    } else if (data.type === 'ACTION') {
        // Player executes action
        executeOnlineAction(data.playerId, data.action, data.amount);
    } else if (data.type === 'CHAT') {
        const cleanText = String(data.text || '').trim().slice(0, 200);
        if (!cleanText) return;
        const sender = appState.room.players.find(p => p.id === data.playerId);
        const chatMsg = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            senderId: data.playerId,
            senderName: sender ? sender.name : (data.playerName || 'Pemain'),
            text: cleanText,
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        };
        if (!appState.room.chats) appState.room.chats = [];
        appState.room.chats.push(chatMsg);
        if (appState.room.chats.length > 60) appState.room.chats.shift();
        broadcastOnlineState();
        render();
    }
}

function getSanitizedRoomForPlayer(playerId) {
    const clone = JSON.parse(JSON.stringify(appState.room));
    // Hide other players' hole cards unless showdown
    if (clone.game.round_stage !== 'showdown' && clone.game.round_stage !== 'hand_ended') {
        clone.players.forEach(p => {
            if (p.id !== playerId) {
                p.hole_cards = p.hole_cards ? p.hole_cards.map(() => ({ hidden: true })) : [];
            }
        });
    }
    if (clone.mode === 'online' && clone.game?.round_stage === 'hand_ended' && clone.game.auto_next_at > 0) {
        clone.game.auto_next_remaining_ms = Math.max(0, clone.game.auto_next_at - Date.now());
    } else if (clone.game) {
        clone.game.auto_next_remaining_ms = 0;
    }
    return clone;
}

function broadcastOnlineState() {
    if (!appState.isHost) return;
    appState.connections = appState.connections.filter(conn => conn && conn.open);
    appState.connections.forEach(conn => {
        safeSendConn(conn, {
            type: 'STATE_UPDATE',
            room: getSanitizedRoomForPlayer(conn?.playerId || '')
        });
    });
}

// Bot Bandar: Deal Cards & Start Online Hand
function startOnlineGame() {
    const r = appState.room;
    const g = r.game;

    clearAutoNextRoundTimers();
    if (g) g.auto_next_at = 0;

    let eligible = 0;
    r.players.forEach(p => {
        if (p.chips > 0) eligible++;
    });

    if (r.players.length < 2) {
        showToast('Minimal butuh 2 pemain untuk bermain!', 'warning');
        return;
    }
    if (eligible < 2) {
        if (r.tournamentEnded && r.podiumWinners?.length) {
            openPodiumModal();
        } else {
            showToast('Minimal 2 pemain harus memiliki chip! Silakan Rebuy atau mulai room baru.', 'warning');
        }
        return;
    }

    g.hand_number += 1;
    appState.showMyCards = false;
    appState.lastTrackedHand = g.hand_number;

    const isIrlP2p = r.mode === 'irl_p2p';

    // 1. Bot Bandar Shuffles Standard 52-Card Deck (only for online mode)
    r.deck = isIrlP2p ? [] : shuffleDeck(createDeck());
    r.community_cards = [];

    // 2. Deal 2 Hole Cards to each active player (only for online mode)
    r.players.forEach(p => {
        if (p.chips > 0) {
            p.status = 'active';
            p.current_bet = 0;
            p.total_hand_bet = 0;
            p.hole_cards = isIrlP2p ? [] : [r.deck.pop(), r.deck.pop()];
        } else {
            p.status = 'busted';
            p.current_bet = 0;
            p.total_hand_bet = 0;
            p.hole_cards = [];
        }
    });

    // 3. Post Blinds & Set Positions
    const [sbAmt, bbAmt] = calculateBlinds(r.settings.initial_sb, g.hand_number, r.settings.blind_rule, 10);
    g.small_blind = sbAmt;
    g.big_blind = bbAmt;

    const n = r.players.length;
    g.dealer_index = (g.dealer_index + 1) % n;
    while (r.players[g.dealer_index].status === 'busted') {
        g.dealer_index = (g.dealer_index + 1) % n;
    }

    if (eligible === 2) {
        g.sb_index = g.dealer_index;
        g.bb_index = getNextActivePlayer(g.dealer_index);
    } else {
        g.sb_index = getNextActivePlayer(g.dealer_index);
        g.bb_index = getNextActivePlayer(g.sb_index);
    }

    const sbP = r.players[g.sb_index];
    const actualSB = Math.min(sbP.chips, sbAmt);
    sbP.chips -= actualSB;
    sbP.current_bet = actualSB;
    sbP.total_hand_bet = actualSB;
    if (sbP.chips === 0) sbP.status = 'all_in';

    const bbP = r.players[g.bb_index];
    const actualBB = Math.min(bbP.chips, bbAmt);
    bbP.chips -= actualBB;
    bbP.current_bet = actualBB;
    bbP.total_hand_bet = actualBB;
    if (bbP.chips === 0) bbP.status = 'all_in';

    g.pot = 0;
    g.current_round_pot = actualSB + actualBB;
    g.current_highest_bet = Math.max(actualSB, actualBB);
    g.min_raise = g.current_highest_bet + bbAmt;
    g.round_stage = 'preflop';
    g.last_raiser_index = g.bb_index;
    g.acted_players = [];
    g.winners = [];

    const activePlayers = r.players.filter(p => p.status === 'active');
    if (activePlayers.length <= 1 && (activePlayers.length === 0 || activePlayers[0].current_bet >= g.current_highest_bet)) {
        // Everyone already all-in from blinds: run out board to showdown
        g.logs.push(isIrlP2p
            ? `Putaran #${g.hand_number}: Semua pemain All-In pada blind!`
            : `Bot Bandar: Semua pemain All-In pada blind! Langsung Showdown.`);
        advanceOnlineStage();
        return;
    }

    g.current_turn_index = (eligible === 2)
        ? (sbP.status === 'active' ? g.sb_index : getNextActivePlayer(g.sb_index))
        : getNextActivePlayer(g.bb_index);

    g.logs.push(isIrlP2p
        ? `Putaran #${g.hand_number} Pre-Flop dimulai (Kartu Fisik IRL).`
        : `Bot Bandar: Kartu dibagikan! Putaran #${g.hand_number} Pre-Flop dimulai.`);
    sound.playClink();

    broadcastOnlineState();
    render();
}

function advanceOnlineStage() {
    const r = appState.room;
    const g = r.game;

    let sweep = 0;
    r.players.forEach(p => { sweep += p.current_bet; p.current_bet = 0; });
    g.pot += sweep;
    g.current_round_pot = 0;
    g.current_highest_bet = 0;
    g.min_raise = g.big_blind;
    g.acted_players = [];

    const isIrlP2p = r.mode === 'irl_p2p';
    const activeCanBet = r.players.filter(p => p.status === 'active').length;

    // If 0 or 1 active players remain (others folded/all-in), auto-deal to River & Showdown!
    if (activeCanBet <= 1 && g.round_stage !== 'river') {
        if (!isIrlP2p) {
            while (r.community_cards.length < 5 && r.deck.length >= 2) {
                r.deck.pop(); // Burn card
                r.community_cards.push(r.deck.pop());
            }
            g.logs.push('Semua pemain All-In! Kartu meja dibuka langsung ke Showdown.');
            resolveOnlineShowdown();
        } else {
            g.round_stage = 'showdown';
            g.current_turn_index = -1;
            g.logs.push('Semua pemain All-In! Buka sisa kartu fisik di meja & pilih pemenang.');
            broadcastOnlineState();
            render();
        }
        return;
    }

    if (g.round_stage === 'preflop') {
        if (!isIrlP2p) {
            r.deck.pop(); // Burn card
            r.community_cards = [r.deck.pop(), r.deck.pop(), r.deck.pop()];
        }
        g.round_stage = 'flop';
        g.logs.push(isIrlP2p ? 'Tahap FLOP (Buka 3 kartu fisik di meja).' : 'Bot Bandar membuka FLOP (3 kartu meja).');
    } else if (g.round_stage === 'flop') {
        if (!isIrlP2p) {
            r.deck.pop(); // Burn card
            r.community_cards.push(r.deck.pop());
        }
        g.round_stage = 'turn';
        g.logs.push(isIrlP2p ? 'Tahap TURN (Buka kartu ke-4 fisik di meja).' : 'Bot Bandar membuka TURN (kartu ke-4 meja).');
    } else if (g.round_stage === 'turn') {
        if (!isIrlP2p) {
            r.deck.pop(); // Burn card
            r.community_cards.push(r.deck.pop());
        }
        g.round_stage = 'river';
        g.logs.push(isIrlP2p ? 'Tahap RIVER (Buka kartu ke-5 fisik di meja).' : 'Bot Bandar membuka RIVER (kartu ke-5 meja).');
    } else if (g.round_stage === 'river') {
        if (isIrlP2p) {
            g.round_stage = 'showdown';
            g.current_turn_index = -1;
            g.logs.push('Tahap Showdown! Buka kartu fisik di meja & Host pilih pemenang.');
            broadcastOnlineState();
            render();
            return;
        }
        resolveOnlineShowdown();
        return;
    }

    const nextIdx = getNextActivePlayer(g.dealer_index);
    if (nextIdx === -1) {
        if (isIrlP2p) {
            g.round_stage = 'showdown';
            g.current_turn_index = -1;
            broadcastOnlineState();
            render();
        } else {
            resolveOnlineShowdown();
        }
        return;
    }
    g.current_turn_index = nextIdx;
    broadcastOnlineState();
}

function resolveOnlineShowdown() {
    const r = appState.room;
    const g = r.game;
    g.round_stage = 'showdown';
    g.current_turn_index = -1;

    let sweep = 0;
    r.players.forEach(p => { sweep += p.current_bet; p.current_bet = 0; });
    const totalPot = g.pot + sweep;

    // Evaluate hand for each active player
    const eligible = r.players.filter(p => p.status === 'active' || p.status === 'all_in');
    eligible.forEach(p => {
        const all7 = [...p.hole_cards, ...r.community_cards];
        p.evaluatedHand = evaluate7Cards(all7);
    });

    // Find highest score
    eligible.sort((a, b) => b.evaluatedHand.score - a.evaluatedHand.score);
    const bestScore = eligible[0].evaluatedHand.score;
    const winners = eligible.filter(p => p.evaluatedHand.score === bestScore);

    const split = Math.floor(totalPot / winners.length);
    let rem = totalPot % winners.length;
    g.winners = [];
    winners.forEach(w => {
        let winAmt = split;
        if (rem > 0) { winAmt += 1; rem--; }
        w.chips += winAmt;
        g.winners.push({
            player_id: w.id,
            player_name: w.name,
            win_amount: winAmt,
            hand_desc: w.evaluatedHand.rankName,
            matched_ids: w.evaluatedHand.matchedIds || []
        });
    });

    g.pot = 0;
    g.current_round_pot = 0;
    g.round_stage = 'hand_ended';

    const winnerSummary = g.winners.map(w => `${w.player_name} [${w.hand_desc}] (+${fmt(w.win_amount)} chip)`).join(', ');
    g.logs.push(`Bot Bandar: PEMENANG adalah ${winnerSummary}!`);
    finalizeHandOutcome(totalPot);
    sound.playWinFanfare();

    broadcastOnlineState();
    render();
}

function executeOnlineAction(playerId, actionType, raiseAmt) {
    const r = appState.room;
    const g = r.game;
    const turnPlayer = r.players[g.current_turn_index];
    if (!turnPlayer || turnPlayer.id !== playerId || turnPlayer.status !== 'active') return;

    const highest = g.current_highest_bet;
    const diff = highest - turnPlayer.current_bet;

    if (actionType === 'fold') {
        turnPlayer.status = 'folded';
        g.logs.push(`${turnPlayer.name} FOLD.`);
        sound.playFold();

        const activeUnfolded = r.players.filter(p => p.status === 'active' || p.status === 'all_in');
        if (activeUnfolded.length <= 1) {
            const winner = activeUnfolded[0];
            let sweep = 0;
            r.players.forEach(p => { sweep += p.current_bet; p.current_bet = 0; });
            const totalWin = g.pot + sweep;
            winner.chips += totalWin;
            g.pot = 0;
            g.current_round_pot = 0;
            g.round_stage = 'hand_ended';
            g.current_turn_index = -1;
            g.winners = [{ player_id: winner.id, player_name: winner.name, win_amount: totalWin, hand_desc: 'Semua Lawan Fold' }];
            g.logs.push(`${winner.name} menang pot ${fmt(totalWin)} chip!`);
            finalizeHandOutcome(totalWin);
            sound.playWinFanfare();
            broadcastOnlineState();
            render();
            return;
        }
    } else if (actionType === 'check') {
        if (diff > 0) return;
        g.logs.push(`${turnPlayer.name} CHECK.`);
        sound.playCheckKnock();
    } else if (actionType === 'call') {
        const pay = Math.min(turnPlayer.chips, diff);
        turnPlayer.chips -= pay;
        turnPlayer.current_bet += pay;
        turnPlayer.total_hand_bet += pay;
        g.current_round_pot += pay;
        if (turnPlayer.chips === 0) {
            turnPlayer.status = 'all_in';
            g.logs.push(`${turnPlayer.name} CALL ALL-IN (${fmt(pay)} chip)!`);
        } else {
            g.logs.push(`${turnPlayer.name} CALL (${fmt(pay)} chip).`);
        }
        sound.playClink();
    } else if (actionType === 'raise') {
        let add = raiseAmt - turnPlayer.current_bet;
        if (add > turnPlayer.chips) add = turnPlayer.chips;
        turnPlayer.chips -= add;
        turnPlayer.current_bet += add;
        turnPlayer.total_hand_bet += add;
        g.current_round_pot += add;
        g.current_highest_bet = turnPlayer.current_bet;
        g.min_raise = turnPlayer.current_bet + g.big_blind;
        g.acted_players = [turnPlayer.id];
        if (turnPlayer.chips === 0) {
            turnPlayer.status = 'all_in';
            g.logs.push(`${turnPlayer.name} RAISE ALL-IN ke ${fmt(turnPlayer.current_bet)} chip!`);
        } else {
            g.logs.push(`${turnPlayer.name} RAISE ke ${fmt(turnPlayer.current_bet)} chip.`);
        }
        sound.playClink();
        closeRaiseModal();
    }

    if (!g.acted_players.includes(turnPlayer.id)) {
        g.acted_players.push(turnPlayer.id);
    }

    const activeNonAllin = r.players.filter(p => p.status === 'active');
    const allMatched = activeNonAllin.every(p => g.acted_players.includes(p.id) && p.current_bet === g.current_highest_bet);

    if (activeNonAllin.length === 0 || allMatched) {
        advanceOnlineStage();
    } else {
        const nextIdx = getNextActivePlayer(g.current_turn_index);
        if (nextIdx === -1) {
            advanceOnlineStage();
        } else {
            g.current_turn_index = nextIdx;
        }
    }

    broadcastOnlineState();
    render();
}

function handleJoinOnlineRoom(e) {
    e.preventDefault();
    sound.init();

    const roomCode = document.getElementById('onlineJoinCode')?.value.trim().toUpperCase() || '';
    let playerName = document.getElementById('onlineJoinName')?.value.trim() || 'Pemain';

    if (appState.mode === 'online') {
        if (!appState.authProfile) {
            showToast('Silakan login terlebih dahulu untuk bergabung ke Mode Online!', 'warning');
            engineCallbacks.onRequireAuth?.('login');
            return;
        }
        playerName = appState.authProfile.username || playerName;
    }

    if (!roomCode) {
        showToast('Masukkan kode room!', 'warning');
        return;
    }

    const saved = loadSession();
    const knownId = (saved && !saved.isHost && saved.roomCode === roomCode) ? saved.playerId : '';
    connectToRoomAsClient(roomCode, playerName, knownId, false, e.target.querySelector('button[type="submit"]'));
}

function handleClientIncomingMessage(data, ctx = {}) {
    const { roomCode = '', isAutoReconnect = false, isInGameReconnect = false, onWelcome, onError } = ctx;
    if (data.type === 'WELCOME') {
        if (onWelcome) onWelcome();
        appState.myPlayerId = data.playerId;
        appState.isHost = false;
        const incomingHand = data.room.game?.hand_number || 0;
        if (!isInGameReconnect || incomingHand !== appState.lastTrackedHand) {
            appState.lastTrackedHand = incomingHand;
            appState.showMyCards = false;
        }
        appState.room = data.room;
        appState.mode = data.room.mode || appState.mode;
        if (!isAutoReconnect && !isInGameReconnect && !data.isRejoin && data.room.mode === 'online' && appState.authProfile) {
            const buyIn = Number(data.room.settings?.starting_chips || 0);
            const accId = appState.authProfile.id;
            const accountChips = Number(appState.authProfile.chips ?? 0);
            if (!hasPaidRoomBuyIn(data.room.code, accId)) {
                if (buyIn > 0 && accountChips < buyIn) {
                    if (appState.hostConn) { try { appState.hostConn.close(); } catch (e) {} appState.hostConn = null; }
                    if (appState.peer) { try { appState.peer.destroy(); } catch (e) {} appState.peer = null; }
                    appState.room = null;
                    showToast(`Saldo chips akun (${fmt(accountChips)}) kurang dari buy-in meja (${fmt(buyIn)})!`, 'error');
                    render();
                    return;
                }
                if (buyIn > 0) {
                    engineCallbacks.onAdjustChips?.(-buyIn);
                    markRoomBuyInPaid(data.room.code, accId, buyIn);
                }
            }
        }
        if (!isInGameReconnect) {
            appState.lastChatCount = (data.room.chats || []).length;
            appState.unreadChats = 0;
            appState.podiumShown = false;
        }
        syncClientAutoNextTarget(data.room);

        const url = new URL(window.location.href);
        url.searchParams.set('room', data.room.code);
        url.searchParams.set('mode', data.room.mode);
        window.history.replaceState({}, '', url.toString());

        render();
        if (isInGameReconnect) {
            showToast(`Koneksi Meja ${roomCode} tersambung kembali!`, 'success');
        } else {
            showToast(isAutoReconnect ? `Sesi Meja ${roomCode} dipulihkan!` : `Berhasil bergabung ke Meja ${roomCode}!`, 'success');
        }
    } else if (data.type === 'ERROR') {
        if (onError) onError();
        showToast(data.message || 'Gagal masuk ke room!', 'error');
    } else if (data.type === 'KICKED') {
        if (appState.room?.mode === 'online' && appState.authProfile) {
            const me = appState.room.players?.find(p => p.id === appState.myPlayerId);
            if (me && me.chips > 0) {
                engineCallbacks.onAdjustChips?.(me.chips);
            }
        }
        appState.isLeaving = true;
        clearAutoNextRoundTimers();
        clearNetworkTimers();
        clearSession();
        clearRoomBuyInPaid(appState.room?.code, appState.authProfile?.id);
        if (appState.hostConn) { try { appState.hostConn.close(); } catch (e) {} appState.hostConn = null; }
        if (appState.peer) { try { appState.peer.destroy(); } catch (e) {} appState.peer = null; }
        appState.room = null;
        if (onError) onError();
        const url = new URL(window.location.href);
        url.searchParams.delete('room');
        url.searchParams.delete('mode');
        window.history.replaceState({}, '', url.toString());
        render();
        showToast(data.message || 'Anda dikeluarkan dari meja oleh Host.', 'error');
    } else if (data.type === 'STATE_UPDATE') {
        const incomingHand = data.room?.game?.hand_number || 0;
        if (incomingHand !== appState.lastTrackedHand) {
            appState.lastTrackedHand = incomingHand;
            appState.showMyCards = false;
        }
        syncClientAutoNextTarget(data.room);
        appState.room = data.room;
        render();
    }
}

function scheduleClientInGameReconnect() {
    if (appState.isLeaving || appState.isHost || !appState.room) return;
    if (appState.clientInGameRetries >= 3) {
        showToast('Koneksi ke Host terputus. Refresh halaman jika meja tidak merespons.', 'warning');
        return;
    }
    appState.clientInGameRetries += 1;
    if (appState.clientInGameRetries === 1) {
        showToast('Koneksi ke Host terputus, mencoba menyambung ulang...', 'info');
    }
    clearTimeout(appState.clientReconnectTimer);
    appState.clientReconnectTimer = setTimeout(() => {
        if (appState.isLeaving || appState.isHost || !appState.room) return;
        const r = appState.room;
        const me = r.players.find(p => p.id === appState.myPlayerId);
        const savedRoomCode = r.code;
        const savedPlayerId = appState.myPlayerId;
        const savedName = me ? me.name : 'Pemain';

        if (appState.hostConn) { try { appState.hostConn.close(); } catch (e) {} appState.hostConn = null; }
        if (appState.peer) { try { appState.peer.destroy(); } catch (e) {} appState.peer = null; }

        const peer = createConfiguredPeer();
        appState.peer = peer;
        const peerId = 'pokerchips-' + savedRoomCode.replace(/[^A-Z0-9]/gi, '');
        let done = false;

        const retryTimeout = setTimeout(() => {
            if (done || appState.peer !== peer) return;
            done = true;
            try { peer.destroy(); } catch (e) {}
            if (appState.peer === peer) appState.peer = null;
            scheduleClientInGameReconnect();
        }, 12000);

        peer.on('open', () => {
            if (done || appState.peer !== peer || appState.isLeaving) return;
            const conn = peer.connect(peerId, { reliable: true });
            appState.hostConn = conn;
            let sent = false;

            conn.on('open', () => {
                if (done || appState.peer !== peer || sent) return;
                sent = true;
                conn.send({
                    type: 'JOIN',
                    playerName: savedName,
                    clientUid: getClientUid(),
                    knownPlayerId: savedPlayerId,
                    accountChips: appState.authProfile ? Number(appState.authProfile.chips ?? 0) : null
                });
            });
            conn.on('data', data => {
                if (appState.peer !== peer) return;
                handleClientIncomingMessage(data, {
                    roomCode: savedRoomCode,
                    isAutoReconnect: true,
                    isInGameReconnect: true,
                    onWelcome: () => {
                        done = true;
                        clearTimeout(retryTimeout);
                        appState.clientInGameRetries = 0;
                    },
                    onError: () => {
                        done = true;
                        clearTimeout(retryTimeout);
                    }
                });
            });
            conn.on('close', () => {
                if (appState.peer === peer && !appState.isLeaving && !appState.isHost && appState.room) {
                    clearTimeout(retryTimeout);
                    scheduleClientInGameReconnect();
                }
            });
            conn.on('error', () => {
                if (appState.peer === peer && !done) {
                    clearTimeout(retryTimeout);
                    done = true;
                    scheduleClientInGameReconnect();
                }
            });
        });

        peer.on('error', () => {
            if (appState.peer === peer && !done) {
                clearTimeout(retryTimeout);
                done = true;
                scheduleClientInGameReconnect();
            }
        });
    }, 2000);
}

function connectToRoomAsClient(roomCode, playerName, knownPlayerId = '', isAutoReconnect = false, submitBtn = null, attempt = 0) {
    if (attempt === 0 && (appState.isJoining || appState.room)) {
        return;
    }
    if (attempt > 0 && (appState.room || appState.isLeaving)) {
        return;
    }

    if (typeof Peer === 'undefined') {
        showToast('Library WebRTC belum termuat. Cek koneksi internet!', 'error');
        return;
    }

    clearNetworkTimers();
    appState.isLeaving = false;
    appState.isJoining = true;

    if (submitBtn) {
        if (!submitBtn.dataset.origHtml) {
            submitBtn.dataset.origHtml = submitBtn.innerHTML;
        }
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>${attempt > 0 ? 'Mencoba Jalur Cadangan...' : 'Menghubungkan...'}</span>`;
    }

    const resetJoinLock = () => {
        appState.isJoining = false;
        if (submitBtn) {
            submitBtn.disabled = false;
            if (submitBtn.dataset.origHtml) {
                submitBtn.innerHTML = submitBtn.dataset.origHtml;
            }
        }
    };

    const cleanupPendingPeer = () => {
        if (appState.hostConn) {
            try { appState.hostConn.close(); } catch (err) {}
            appState.hostConn = null;
        }
        if (appState.peer) {
            try { appState.peer.destroy(); } catch (err) {}
            appState.peer = null;
        }
    };

    cleanupPendingPeer();

    const peerId = 'pokerchips-' + roomCode.replace(/[^A-Z0-9]/gi, '');
    const peer = createConfiguredPeer();
    appState.peer = peer;

    let settled = false;
    let hasReceivedWelcome = false;
    const timeoutMs = attempt === 0 ? 11000 : 14000;

    const safetyTimeout = setTimeout(() => {
        if (settled || appState.peer !== peer) return;
        const msg = isAutoReconnect
            ? `Sesi Room ${roomCode} tidak terjangkau. Klik Gabung untuk coba lagi.`
            : 'Koneksi timeout. Pastikan kode room benar, Host aktif, atau coba lagi!';
        retryOrFail(msg, true);
    }, timeoutMs);

    function retryOrFail(errorMessage, allowRetry = true) {
        if (settled || appState.peer !== peer) return;
        settled = true;
        clearTimeout(safetyTimeout);
        cleanupPendingPeer();

        if (allowRetry && attempt < 1 && !appState.room && !appState.isLeaving) {
            appState.clientReconnectTimer = setTimeout(() => {
                connectToRoomAsClient(roomCode, playerName, knownPlayerId, isAutoReconnect, submitBtn, attempt + 1);
            }, 1200);
            return;
        }

        resetJoinLock();
        showToast(errorMessage, isAutoReconnect ? 'warning' : 'error');
    }

    peer.on('open', myId => {
        if (settled || appState.peer !== peer) return;
        console.log('Client Peer Ready, connecting to host:', peerId, 'attempt:', attempt + 1);
        const conn = peer.connect(peerId, { reliable: true });
        appState.hostConn = conn;
        let hasSentJoin = false;

        conn.on('open', () => {
            if (settled || appState.peer !== peer || hasSentJoin) return;
            hasSentJoin = true;
            conn.send({
                type: 'JOIN',
                playerName: playerName,
                clientUid: getClientUid(),
                knownPlayerId: knownPlayerId,
                accountChips: appState.authProfile ? Number(appState.authProfile.chips ?? 0) : null
            });
        });

        conn.on('iceStateChanged', state => {
            if (appState.peer !== peer) return;
            if (!settled && !hasReceivedWelcome && state === 'failed') {
                retryOrFail('Koneksi WebRTC gagal menembus NAT jaringan. Coba lagi!', true);
            }
        });

        conn.on('data', data => {
            if (appState.peer !== peer) return;
            handleClientIncomingMessage(data, {
                roomCode,
                isAutoReconnect,
                isInGameReconnect: false,
                onWelcome: () => {
                    settled = true;
                    hasReceivedWelcome = true;
                    appState.clientInGameRetries = 0;
                    clearTimeout(safetyTimeout);
                    resetJoinLock();
                },
                onError: () => {
                    settled = true;
                    clearTimeout(safetyTimeout);
                    cleanupPendingPeer();
                    resetJoinLock();
                }
            });
        });

        conn.on('close', () => {
            if (appState.peer !== peer) return;
            if (!settled && !hasReceivedWelcome) {
                retryOrFail('Koneksi terputus sebelum masuk meja.', true);
                return;
            }
            if (appState.room && !appState.isHost && !appState.isLeaving) {
                scheduleClientInGameReconnect();
            }
        });

        conn.on('error', err => {
            if (appState.peer !== peer) return;
            console.error('Peer connection error:', err);
            if (!settled && !hasReceivedWelcome) {
                retryOrFail('Gagal terhubung ke Host. Pastikan kode room benar!', true);
            }
        });
    });

    peer.on('disconnected', () => {
        if (appState.peer !== peer || appState.isLeaving) return;
        if (appState.room && !appState.isHost && !peer.destroyed) {
            try { peer.reconnect(); } catch (e) {}
        }
    });

    peer.on('error', err => {
        if (appState.peer !== peer) return;
        console.error('Peer error:', err);
        if (!settled && !hasReceivedWelcome) {
            const msg = err.type === 'peer-unavailable'
                ? `Room ${roomCode} tidak ditemukan atau Host sedang offline.`
                : 'Gagal menghubungkan PeerJS. Coba lagi!';
            retryOrFail(msg, true);
        }
    });
}

// User Action Trigger from UI
function triggerPlayerAction(actionType, amt = 0) {
    if (appState.mode === 'offline') {
        executePlayerActionOffline(actionType, amt);
    } else {
        if (appState.isHost) {
            executeOnlineAction(appState.myPlayerId, actionType, amt);
        } else if (appState.hostConn && appState.hostConn.open) {
            appState.hostConn.send({
                type: 'ACTION',
                playerId: appState.myPlayerId,
                action: actionType,
                amount: amt
            });
            closeRaiseModal();
        }
    }
}

// =========================================================
// UI RENDERERS & MODALS
// =========================================================

let lastReactStateKey = '';

function notifyReactState() {
    if (typeof engineCallbacks.onRender === 'function') {
        const next = {
            inRoom: Boolean(appState.room),
            showLobby: Boolean(appState.showLobby),
            mode: appState.room?.mode || appState.mode,
            roomCode: appState.room?.code || null,
            startingChips: Number(appState.room?.settings?.starting_chips || 5000),
            roundStage: appState.room?.game?.round_stage || null,
            sfxVolume: appState.settings?.sfxVolume ?? 100,
            unreadChats: appState.unreadChats || 0
        };
        const key = `${next.inRoom}|${next.showLobby}|${next.mode}|${next.roomCode}|${next.startingChips}|${next.roundStage}|${next.sfxVolume}|${next.unreadChats}`;
        if (key === lastReactStateKey) return;
        lastReactStateKey = key;
        engineCallbacks.onRender(next);
    }
}

export function joinRoomByCode(roomCode, mode = 'online') {
    const cleanCode = String(roomCode || '').trim().toUpperCase();
    if (!cleanCode) return;
    if (mode === 'online' && !appState.authProfile) {
        showToast('Silakan login terlebih dahulu untuk bergabung ke Mode Online!', 'warning');
        engineCallbacks.onRequireAuth?.('login');
        return;
    }
    if (appState.room) {
        if (appState.room.code === cleanCode) {
            render();
            return;
        }
        leaveRoom();
    }
    appState.isJoining = false;
    appState.showLobby = true;
    switchMode(mode);
    const playerName = appState.authProfile?.username || 'Pemain';
    const codeInput = document.getElementById('onlineJoinCode');
    const nameInput = document.getElementById('onlineJoinName');
    if (codeInput) codeInput.value = cleanCode;
    if (nameInput) nameInput.value = playerName;

    const saved = loadSession();
    const knownId = (saved && !saved.isHost && saved.roomCode === cleanCode) ? saved.playerId : '';
    const submitBtn = document.querySelector('#joinOnlineForm button[type="submit"]');
    showToast(`Menghubungkan ke Meja ${cleanCode}...`, 'info');
    connectToRoomAsClient(cleanCode, playerName, knownId, false, submitBtn);
}

function render() {
    const viewDashboard = document.getElementById('viewDashboard');
    const viewLobby = document.getElementById('viewLobby');
    const viewWaiting = document.getElementById('viewWaiting');
    const viewGame = document.getElementById('viewGame');
    const chatNavBtn = document.getElementById('btnChatNav');

    if (!viewLobby || !viewWaiting || !viewGame) return;

    if (!appState.room) {
        clearAutoNextRoundTimers();
        if (appState.showLobby) {
            if (viewDashboard) viewDashboard.classList.add('hidden');
            viewLobby.classList.remove('hidden');
            renderOfflinePlayerTags();
        } else {
            if (viewDashboard) viewDashboard.classList.remove('hidden');
            viewLobby.classList.add('hidden');
            updateDashboardPrefSummary();
        }
        viewWaiting.classList.add('hidden');
        viewGame.classList.add('hidden');
        if (chatNavBtn) chatNavBtn.classList.add('hidden');
        notifyReactState();
        return;
    }

    const isMultiDevice = appState.room.mode === 'online' || appState.room.mode === 'irl_p2p';
    if (chatNavBtn) chatNavBtn.classList.toggle('hidden', !isMultiDevice);

    if (viewDashboard) viewDashboard.classList.add('hidden');
    viewLobby.classList.add('hidden');

    syncChatUI();

    if (appState.room.game.round_stage === 'waiting') {
        viewWaiting.classList.remove('hidden');
        viewGame.classList.add('hidden');
        renderWaitingRoom();
    } else {
        viewWaiting.classList.add('hidden');
        viewGame.classList.remove('hidden');
        renderGameTable();
    }

    ensureAutoNextCountdownInterval();

    if (appState.room.tournamentEnded && appState.room.podiumWinners?.length > 0 && !appState.podiumShown) {
        appState.podiumShown = true;
        openPodiumModal();
        if (typeof engineCallbacks.onMatchFinished === 'function') {
            engineCallbacks.onMatchFinished(appState.room, appState.myPlayerId);
        }
    }
    notifyReactState();

    saveSession();
}

function renderWaitingRoom() {
    const r = appState.room;
    document.getElementById('waitRoomCode').innerText = r.code;
    document.getElementById('waitPlayerCount').innerText = `${r.players.length}/${r.settings.max_players}`;
    document.getElementById('waitStartingChips').innerText = fmt(r.settings.starting_chips);
    document.getElementById('waitBlinds').innerText = `SB ${fmt(r.settings.initial_sb)} / BB ${fmt(r.settings.initial_bb)}`;

    const playerList = document.getElementById('waitPlayerList');
    playerList.innerHTML = r.players.map((p, idx) => `
        <div class="player-row">
            <div style="display: flex; align-items: center;">
                <span class="player-avatar-box">${p.avatar}</span>
                <div>
                    <div class="player-meta-name">
                        <span>${p.name}</span>
                        ${p.is_host ? '<span class="tag-badge tag-host">HOST</span>' : ''}
                        ${p.id === appState.myPlayerId ? '<span class="tag-badge tag-you">ANDA</span>' : ''}
                    </div>
                    <div class="player-meta-sub mono">Seat #${idx + 1} &bull; ${fmt(p.chips)} Chip</div>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
                ${appState.isHost && !p.is_host ? `
                    <button onclick="kickPlayer('${p.id}')" class="btn-kick-player" title="Keluarkan ${p.name}">
                        <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" x2="22" y1="8" y2="13"/><line x1="22" x2="17" y1="8" y2="13"/></svg>
                        <span>Kick</span>
                    </button>
                ` : ''}
                <div class="active-dot-green"></div>
            </div>
        </div>
    `).join('');

    const hostActionArea = document.getElementById('waitHostControls');
    if (appState.isHost) {
        const canStart = r.players.length >= 2;
        hostActionArea.innerHTML = `
            <button onclick="startOnlineGame()" 
                    ${!canStart ? 'disabled' : ''} 
                    class="btn-start-game">
                ${canStart ? (r.mode === 'irl_p2p' ? 'Mulai Permainan Sekarang' : 'Mulai Permainan (Bot Bandar)') : 'Menunggu Minimal 2 Pemain...'}
            </button>
        `;
    } else {
        hostActionArea.innerHTML = `
            <div class="waiting-turn-box">
                Menunggu Host (${r.players.find(p => p.is_host)?.name || 'Host'}) memulai permainan...
            </div>
        `;
    }
}

function safeSuitSymbol(card) {
    if (!card) return '';
    const bySuit = { s: '\u2660', h: '\u2665', d: '\u2666', c: '\u2663' };
    if (card.suit && bySuit[card.suit]) return bySuit[card.suit];
    if (card.id && bySuit[card.id.slice(-1)]) return bySuit[card.id.slice(-1)];
    return card.symbol || '';
}

let prevBetAnimState = { handKey: '', bets: {} };
let lastWinAnimKey = '';
let lastAchHandKey = '';

function animateChipsFly(fromEl, toEl, count = 4) {
    if (!fromEl || !toEl || typeof fromEl.getBoundingClientRect !== 'function') return;
    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();
    if (!fromRect.width || !toRect.width) return;

    const startX = fromRect.left + fromRect.width / 2;
    const startY = fromRect.top + fromRect.height / 2;
    const endX = toRect.left + toRect.width / 2;
    const endY = toRect.top + toRect.height / 2;

    for (let i = 0; i < count; i++) {
        const chip = document.createElement('div');
        chip.className = 'flying-poker-chip';
        const jitterX = (Math.random() - 0.5) * 18;
        const jitterY = (Math.random() - 0.5) * 14;
        chip.style.left = `${startX - 11 + jitterX}px`;
        chip.style.top = `${startY - 11 + jitterY}px`;
        document.body.appendChild(chip);

        const dx = endX - startX + (Math.random() - 0.5) * 20;
        const dy = endY - startY + (Math.random() - 0.5) * 16;
        const anim = chip.animate(
            [
                { transform: 'translate(0, 0) scale(0.85)', opacity: 0.95 },
                { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 22}px) scale(1.12)`, opacity: 1 },
                { transform: `translate(${dx}px, ${dy}px) scale(0.75)`, opacity: 0 }
            ],
            {
                duration: 440,
                delay: i * 55,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'forwards'
            }
        );
        anim.onfinish = () => chip.remove();
        setTimeout(() => chip.remove(), 800);
    }
}

function getOnlineOvalSlots(count) {
    const map = {
        2: ['slot-bottom', 'slot-top'],
        3: ['slot-bottom', 'slot-top-left', 'slot-top-right'],
        4: ['slot-bottom', 'slot-mid-left', 'slot-top', 'slot-mid-right'],
        5: ['slot-bottom', 'slot-mid-left', 'slot-top-left', 'slot-top-right', 'slot-mid-right'],
        6: ['slot-bottom', 'slot-bot-left', 'slot-top-left', 'slot-top', 'slot-top-right', 'slot-bot-right'],
        7: ['slot-bottom', 'slot-bot-left', 'slot-mid-left', 'slot-top-left', 'slot-top-right', 'slot-mid-right', 'slot-bot-right'],
        8: ['slot-bottom', 'slot-bot-left', 'slot-mid-left', 'slot-top-left', 'slot-top', 'slot-top-right', 'slot-mid-right', 'slot-bot-right'],
    };
    return map[Math.min(8, Math.max(2, count))] || map[8];
}

function renderGameTable() {
    const r = appState.room;
    const g = r.game;
    const isOnline = r.mode === 'online';
    const viewGame = document.getElementById('viewGame');
    if (viewGame) viewGame.classList.toggle('is-online-table', isOnline);

    // Header Info
    document.getElementById('gameHandNum').innerText = `Putaran #${g.hand_number}`;
    document.getElementById('gameBlinds').innerText = `SB ${fmt(g.small_blind)} / BB ${fmt(g.big_blind)}`;
    
    // Stage Badge
    const stageBadge = document.getElementById('gameStageBadge');
    stageBadge.innerText = (g.round_stage || 'PRE-FLOP').toUpperCase();

    // Pot Numbers
    const totalPot = (g.pot || 0) + (g.current_round_pot || 0);
    document.getElementById('mainPotAmount').innerText = fmt(totalPot);
    document.getElementById('roundPotAmount').innerText = fmt(g.current_round_pot);

    // Evaluate live Card Rank for current user (Real-time) and Winners (at hand_ended)
    const myPlayer = r.players.find(p => p.id === appState.myPlayerId);
    const isHandEnded = g.round_stage === 'hand_ended';
    const isMyCardsVisible = g.round_stage === 'showdown' || isHandEnded || appState.showMyCards;
    let myLiveEval = null;
    if (isOnline && isMyCardsVisible && myPlayer && myPlayer.hole_cards && myPlayer.hole_cards.length > 0 && !myPlayer.hole_cards[0].hidden) {
        myLiveEval = evaluate7Cards([...myPlayer.hole_cards, ...(r.community_cards || [])]);
    }

    const winnerBoardMatchSet = new Set();
    if (isOnline && isHandEnded && g.winners) {
        g.winners.forEach(w => (w.matched_ids || []).forEach(id => winnerBoardMatchSet.add(id)));
    }
    const myBoardMatchSet = new Set();
    if (isOnline && !isHandEnded && isMyCardsVisible && myLiveEval && myLiveEval.rank >= 2) {
        (myLiveEval.matchedIds || []).forEach(id => myBoardMatchSet.add(id));
    }

    // Community Cards Rack (Online: real cards, Offline/IRL: mystery '?' cards)
    const commCardsRack = document.getElementById('communityCardsRack');
    if (isOnline) {
        commCardsRack.classList.remove('hidden');
        commCardsRack.innerHTML = [0, 1, 2, 3, 4].map(idx => {
            const card = r.community_cards[idx];
            if (card) {
                const isBoardHighlighted = isHandEnded ? winnerBoardMatchSet.has(card.id) : myBoardMatchSet.has(card.id);
                return `
                    <div class="card-item ${card.color} ${isBoardHighlighted ? 'card-rank-match' : ''}">
                        <div>${card.label}</div>
                        <div style="font-size: 16px; align-self: center;">${safeSuitSymbol(card)}</div>
                        <div style="align-self: flex-end;">${card.label}</div>
                    </div>
                `;
            }
            return `<div class="card-item placeholder"></div>`;
        }).join('');

    // Chip Flight Animations (Bet -> Pot & Pot -> Winner)
    const handAnimKey = `${r.room_code || 'local'}:${g.hand_number}:${g.round_stage}`;
    const potCenterEl = document.querySelector('#viewGame .felt-pot-center');
    if (prevBetAnimState.handKey !== `${r.room_code || 'local'}:${g.hand_number}`) {
        prevBetAnimState = {
            handKey: `${r.room_code || 'local'}:${g.hand_number}`,
            bets: Object.fromEntries(r.players.map(pl => [pl.id, pl.current_bet || 0]))
        };
    } else {
        r.players.forEach(pl => {
            const prevBet = prevBetAnimState.bets[pl.id] || 0;
            const currBet = pl.current_bet || 0;
            if (currBet > prevBet && potCenterEl) {
                const seatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${pl.id}"]`);
                animateChipsFly(seatEl, potCenterEl, 3);
            }
            prevBetAnimState.bets[pl.id] = currBet;
        });
    }

    if (isHandEnded && g.winners?.length > 0 && lastWinAnimKey !== handAnimKey && potCenterEl) {
        lastWinAnimKey = handAnimKey;
        g.winners.forEach(w => {
            const winSeatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${w.player_id}"]`);
            if (winSeatEl) animateChipsFly(potCenterEl, winSeatEl, 6);
        });
    }

    // Trophy / Achievement Progressive Counter Detection
    const achHandKey = `${r.room_code || 'local'}:${g.hand_number}`;
    if (isHandEnded && lastAchHandKey !== achHandKey && myPlayer && engineCallbacks.onUnlockAchievements) {
        lastAchHandKey = achHandKey;
        const deltas = {};
        const myWin = (g.winners || []).find(w => w.player_id === myPlayer.id);
        if (myWin) {
            deltas.hand_wins = 1;
            if (myPlayer.status === 'all_in') deltas.all_in_wins = 1;
            const desc = String(myWin.hand_desc || '').toLowerCase();
            if (desc.includes('two pair')) deltas.two_pair_wins = 1;
            if (desc.includes('straight flush') || desc.includes('royal flush')) deltas.royal_wins = 1;
            else if (desc.includes('straight')) deltas.straight_wins = 1;
            if (desc.includes('flush') && !desc.includes('straight') && !desc.includes('royal')) deltas.flush_wins = 1;
            if (desc.includes('full house')) deltas.full_house_wins = 1;
            if (desc.includes('four of a kind')) deltas.four_kind_wins = 1;
        }
        const maxValues = { peak_chips: myPlayer.chips || 0 };
        if (Object.keys(deltas).length > 0 || (myPlayer.chips || 0) >= 30000) {
            engineCallbacks.onUnlockAchievements({ deltas, maxValues });
        }
    }
    } else {
        commCardsRack.classList.remove('hidden');
        const revealedCount = g.round_stage === 'flop' ? 3
            : g.round_stage === 'turn' ? 4
            : (g.round_stage === 'river' || g.round_stage === 'showdown' || g.round_stage === 'hand_ended') ? 5
            : 0;
        commCardsRack.innerHTML = [0, 1, 2, 3, 4].map(idx => {
            if (idx < revealedCount) {
                return `
                    <div class="card-item mystery-card" style="animation-delay: ${idx * 70}ms;">
                        <div style="font-size: 22px; font-weight: 800; margin: auto; color: var(--gold);">?</div>
                    </div>
                `;
            }
            return `<div class="card-item placeholder"></div>`;
        }).join('');

    // Chip Flight Animations (Bet -> Pot & Pot -> Winner)
    const handAnimKey = `${r.room_code || 'local'}:${g.hand_number}:${g.round_stage}`;
    const potCenterEl = document.querySelector('#viewGame .felt-pot-center');
    if (prevBetAnimState.handKey !== `${r.room_code || 'local'}:${g.hand_number}`) {
        prevBetAnimState = {
            handKey: `${r.room_code || 'local'}:${g.hand_number}`,
            bets: Object.fromEntries(r.players.map(pl => [pl.id, pl.current_bet || 0]))
        };
    } else {
        r.players.forEach(pl => {
            const prevBet = prevBetAnimState.bets[pl.id] || 0;
            const currBet = pl.current_bet || 0;
            if (currBet > prevBet && potCenterEl) {
                const seatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${pl.id}"]`);
                animateChipsFly(seatEl, potCenterEl, 3);
            }
            prevBetAnimState.bets[pl.id] = currBet;
        });
    }

    if (isHandEnded && g.winners?.length > 0 && lastWinAnimKey !== handAnimKey && potCenterEl) {
        lastWinAnimKey = handAnimKey;
        g.winners.forEach(w => {
            const winSeatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${w.player_id}"]`);
            if (winSeatEl) animateChipsFly(potCenterEl, winSeatEl, 6);
        });
    }

    // Trophy / Achievement Progressive Counter Detection
    const achHandKey = `${r.room_code || 'local'}:${g.hand_number}`;
    if (isHandEnded && lastAchHandKey !== achHandKey && myPlayer && engineCallbacks.onUnlockAchievements) {
        lastAchHandKey = achHandKey;
        const deltas = {};
        const myWin = (g.winners || []).find(w => w.player_id === myPlayer.id);
        if (myWin) {
            deltas.hand_wins = 1;
            if (myPlayer.status === 'all_in') deltas.all_in_wins = 1;
            const desc = String(myWin.hand_desc || '').toLowerCase();
            if (desc.includes('two pair')) deltas.two_pair_wins = 1;
            if (desc.includes('straight flush') || desc.includes('royal flush')) deltas.royal_wins = 1;
            else if (desc.includes('straight')) deltas.straight_wins = 1;
            if (desc.includes('flush') && !desc.includes('straight') && !desc.includes('royal')) deltas.flush_wins = 1;
            if (desc.includes('full house')) deltas.full_house_wins = 1;
            if (desc.includes('four of a kind')) deltas.four_kind_wins = 1;
        }
        const maxValues = { peak_chips: myPlayer.chips || 0 };
        if (Object.keys(deltas).length > 0 || (myPlayer.chips || 0) >= 30000) {
            engineCallbacks.onUnlockAchievements({ deltas, maxValues });
        }
    }
    }

    // Render Seats
    const seatsContainer = document.getElementById('tableSeatsContainer');
    const totalPlayers = r.players.length;
    const myIdx = isOnline ? Math.max(0, r.players.findIndex(pl => pl.id === appState.myPlayerId)) : 0;
    const ovalSlots = isOnline ? getOnlineOvalSlots(totalPlayers) : [];

    seatsContainer.innerHTML = r.players.map((p, idx) => {
        const relIdx = isOnline ? (idx - myIdx + totalPlayers) % totalPlayers : idx;
        const slotClass = isOnline ? (ovalSlots[relIdx] || 'slot-top') : '';
        const isTurn = g.current_turn_index === idx && g.round_stage !== 'showdown' && g.round_stage !== 'hand_ended';
        const isDealer = g.dealer_index === idx;
        const isSB = g.sb_index === idx;
        const isBB = g.bb_index === idx;
        const isMe = p.id === appState.myPlayerId;

        let statusClass = '';
        let statusBadge = '';
        if (p.status === 'folded') {
            statusClass = 'folded';
            statusBadge = '<span class="tag-badge tag-folded">FOLD</span>';
        } else if (p.status === 'all_in') {
            statusClass = 'all-in';
            statusBadge = '<span class="tag-badge tag-allin">ALL-IN</span>';
        } else if (p.status === 'busted') {
            statusClass = 'folded';
            statusBadge = '<span class="tag-badge tag-busted">BUSTED</span>';
        }

        // Render Hole Cards + Real-time / Winning Card Rank + Show/Hide Toggle if in Online mode
        // Host & Clients only see their own hole cards when Show Card is toggled, or at Showdown / Hand Ended
        let holeCardsHtml = '';
        if (isOnline && p.hole_cards && p.hole_cards.length > 0) {
            const canShowCards = g.round_stage === 'showdown' || isHandEnded || (isMe && appState.showMyCards);
            const winInfo = isHandEnded && g.winners ? g.winners.find(w => w.player_id === p.id) : null;
            let pEval = null;
            if (canShowCards && !p.hole_cards[0].hidden) {
                pEval = isMe && myLiveEval ? myLiveEval : evaluate7Cards([...p.hole_cards, ...(r.community_cards || [])]);
            }

            const seatHighlightSet = new Set();
            if (isHandEnded) {
                if (winInfo && winInfo.matched_ids) {
                    winInfo.matched_ids.forEach(id => seatHighlightSet.add(id));
                }
            } else if (isMe && appState.showMyCards && pEval && pEval.rank >= 2) {
                (pEval.matchedIds || []).forEach(id => seatHighlightSet.add(id));
            }

            let rankLabelHtml = '';
            if (isHandEnded && winInfo && winInfo.hand_desc) {
                rankLabelHtml = `<div class="live-rank-label matched">${winInfo.hand_desc}</div>`;
            } else if (canShowCards && pEval && pEval.rank > 0) {
                const isMatched = !isHandEnded && pEval.rank >= 2;
                rankLabelHtml = `<div class="live-rank-label ${isMatched ? 'matched' : ''}">${pEval.rankName}</div>`;
            }

            const toggleBtnHtml = (isMe && !isHandEnded && g.round_stage !== 'showdown') ? `
                <button type="button" onclick="toggleShowMyCards()" class="btn-toggle-cards ${appState.showMyCards ? 'is-shown' : ''}" title="${appState.showMyCards ? 'Sembunyikan kartu Anda' : 'Lihat kartu Anda'}">
                    ${appState.showMyCards
                        ? '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg><span>Hide Card</span>'
                        : '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg><span>Show Card</span>'}
                </button>
            ` : '';

            holeCardsHtml = `
                <div class="hole-cards-container">
                    ${p.hole_cards.map(c => {
                        if (!canShowCards || c.hidden) {
                            return `<div class="card-item card-back"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/></svg></div>`;
                        }
                        const isCardMatch = seatHighlightSet.has(c.id);
                        return `
                            <div class="card-item ${c.color} ${isCardMatch ? 'card-rank-match' : ''}">
                                <div>${c.label}</div>
                                <div style="font-size: 14px; align-self: center;">${safeSuitSymbol(c)}</div>
                                <div style="align-self: flex-end;">${c.label}</div>
                            </div>
                        `;
                    }).join('')}
                    ${toggleBtnHtml}
                </div>
                ${rankLabelHtml}
            `;
        }

        const activeBubble = appState.seatChatBubbles[p.id];
        const bubbleHtml = (activeBubble && activeBubble.expiresAt > Date.now())
            ? `<div class="seat-chat-bubble">${escapeHtmlSafe(activeBubble.text)}</div>`
            : '';

        return `
            <div data-player-id="${p.id}" class="seat-card ${slotClass} ${isMe ? 'is-me-seat' : ''} ${statusClass} ${isTurn ? 'active-turn' : ''}">
                ${bubbleHtml}
                <div class="dealer-badges-pos">
                    ${isDealer ? '<span class="chip-token-badge token-d" title="Dealer Button">D</span>' : ''}
                    ${isSB ? '<span class="chip-token-badge token-sb" title="Small Blind">SB</span>' : ''}
                    ${isBB ? '<span class="chip-token-badge token-bb" title="Big Blind">BB</span>' : ''}
                </div>

                <div class="seat-inner">
                    <span class="seat-avatar">${p.avatar}</span>
                    <div style="min-width: 0; flex: 1;">
                        <div style="display: flex; align-items: center; gap: 6px; justify-content: space-between;">
                            <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                                <span class="seat-name ${isMe ? 'is-me' : ''}">${p.name}</span>
                                ${statusBadge}
                            </div>
                            ${appState.isHost && (r.mode === 'online' || r.mode === 'irl_p2p') && !p.is_host ? `
                                <button onclick="kickPlayer('${p.id}')" class="btn-kick-seat" title="Keluarkan ${p.name}">
                                    <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                                </button>
                            ` : ''}
                        </div>
                        <div class="seat-chips mono">${fmt(p.chips)} Chip</div>
                        ${holeCardsHtml}
                    </div>
                </div>

                ${p.current_bet > 0 ? `
                    <div class="current-bet-row">
                        <span style="color: var(--text-dim);">Taruhan:</span>
                        <span class="bet-pill mono">${fmt(p.current_bet)}</span>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');

    // Chip Flight Animations (Bet -> Pot & Pot -> Winner)
    const handAnimKey = `${r.room_code || 'local'}:${g.hand_number}:${g.round_stage}`;
    const potCenterEl = document.querySelector('#viewGame .felt-pot-center');
    if (prevBetAnimState.handKey !== `${r.room_code || 'local'}:${g.hand_number}`) {
        prevBetAnimState = {
            handKey: `${r.room_code || 'local'}:${g.hand_number}`,
            bets: Object.fromEntries(r.players.map(pl => [pl.id, pl.current_bet || 0]))
        };
    } else {
        r.players.forEach(pl => {
            const prevBet = prevBetAnimState.bets[pl.id] || 0;
            const currBet = pl.current_bet || 0;
            if (currBet > prevBet && potCenterEl) {
                const seatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${pl.id}"]`);
                animateChipsFly(seatEl, potCenterEl, 3);
            }
            prevBetAnimState.bets[pl.id] = currBet;
        });
    }

    if (isHandEnded && g.winners?.length > 0 && lastWinAnimKey !== handAnimKey && potCenterEl) {
        lastWinAnimKey = handAnimKey;
        g.winners.forEach(w => {
            const winSeatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${w.player_id}"]`);
            if (winSeatEl) animateChipsFly(potCenterEl, winSeatEl, 6);
        });
    }

    // Trophy / Achievement Progressive Counter Detection
    const achHandKey = `${r.room_code || 'local'}:${g.hand_number}`;
    if (isHandEnded && lastAchHandKey !== achHandKey && myPlayer && engineCallbacks.onUnlockAchievements) {
        lastAchHandKey = achHandKey;
        const deltas = {};
        const myWin = (g.winners || []).find(w => w.player_id === myPlayer.id);
        if (myWin) {
            deltas.hand_wins = 1;
            if (myPlayer.status === 'all_in') deltas.all_in_wins = 1;
            const desc = String(myWin.hand_desc || '').toLowerCase();
            if (desc.includes('two pair')) deltas.two_pair_wins = 1;
            if (desc.includes('straight flush') || desc.includes('royal flush')) deltas.royal_wins = 1;
            else if (desc.includes('straight')) deltas.straight_wins = 1;
            if (desc.includes('flush') && !desc.includes('straight') && !desc.includes('royal')) deltas.flush_wins = 1;
            if (desc.includes('full house')) deltas.full_house_wins = 1;
            if (desc.includes('four of a kind')) deltas.four_kind_wins = 1;
        }
        const maxValues = { peak_chips: myPlayer.chips || 0 };
        if (Object.keys(deltas).length > 0 || (myPlayer.chips || 0) >= 30000) {
            engineCallbacks.onUnlockAchievements({ deltas, maxValues });
        }
    }

    // Recent Ticker
    const logsEl = document.getElementById('gameRecentLog');
    if (g.logs && g.logs.length > 0) {
        logsEl.innerText = g.logs[g.logs.length - 1];
    }

    renderActionDock();
    updateCardRankModalHighlight();
}

function renderActionDock() {
    const dock = document.getElementById('gameActionBar');
    const r = appState.room;
    const g = r.game;
    const isOffline = r.mode === 'offline';

    const historyCount = (r.handHistory || []).length;
    const historyFooterHtml = `
        <div class="history-trigger-row">
            <button type="button" onclick="openHistoryModal()" class="btn-history-mini">
                <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
                <span>Riwayat Putaran (${historyCount})</span>
            </button>
            ${r.tournamentEnded && r.podiumWinners?.length ? `
                <button type="button" onclick="openPodiumModal()" class="btn-history-mini is-winner-btn">
                    <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
                    <span>Podium Juara 1-3</span>
                </button>
            ` : ''}
        </div>
    `;

    let contentHtml = '';

    // Hand Ended State
    if (g.round_stage === 'hand_ended') {
        const winText = g.winners?.map(w => `${w.player_name} ${w.hand_desc ? `<span class="winner-rank-highlight">(${w.hand_desc})</span>` : ''} (+${fmt(w.win_amount)} Chip)`).join(', ') || 'Pemenang ditentukan';
        const hasAutoNext = r.mode === 'online' && !r.tournamentEnded && r.players.filter(p => p.chips > 0).length >= 2
            && (appState.isHost ? g.auto_next_at > 0 : appState.localAutoNextTarget > 0);
        const remSec = hasAutoNext ? getAutoNextRemainingSeconds() : 0;
        contentHtml = `
            <div class="hand-ended-box">
                <div style="display: flex; align-items: center; gap: 10px; color: var(--gold);">
                    <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
                    <div>
                        <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: var(--gold); letter-spacing: 0.06em;">Pemenang Putaran Ini</div>
                        <div class="winner-names-text">${winText}</div>
                    </div>
                </div>
                ${(isOffline || appState.isHost) ? `
                    <button onclick="${isOffline ? 'initNextHandOffline()' : 'startOnlineGame()'}" class="btn-submit btn-gold" style="width: auto; padding: 12px 24px; margin: 0;">
                        <span id="autoNextActionLabel">${hasAutoNext ? getAutoNextHostLabel(remSec) : 'Lanjut Putaran Berikutnya'}</span>
                        <span>&rarr;</span>
                    </button>
                ` : `<div id="autoNextClientLabel" style="font-size: 13px; color: var(--text-muted);">${hasAutoNext ? getAutoNextClientHtml(remSec) : 'Menunggu Host memulai putaran baru...'}</div>`}
            </div>
        `;
    } else if (g.round_stage === 'showdown' && (isOffline || r.mode === 'irl_p2p')) {
        // Showdown Pending (Offline & IRL P2P - Manual Winner Selection)
        contentHtml = `
            <div class="hand-ended-box">
                <div style="font-size: 13px; color: var(--text-main);">
                    <strong style="color: var(--gold);">Tahap Showdown:</strong> Buka kartu fisik di meja! Tentukan siapa yang memiliki kombinasi kartu terbaik.
                </div>
                ${(isOffline || appState.isHost) ? `
                    <button onclick="openShowdownModal()" class="btn-submit btn-gold" style="width: auto; padding: 12px 24px; margin: 0;">
                        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>
                        <span>Pilih Pemenang &amp; Bagi Pot</span>
                    </button>
                ` : `<div style="font-size: 13px; color: var(--text-muted);">Menunggu Host memilih pemenang...</div>`}
            </div>
        `;
    } else {
        // Turn Control
        const turnPlayer = r.players[g.current_turn_index];
        const isMyTurn = turnPlayer && (isOffline || (turnPlayer.id === appState.myPlayerId));

        if (!turnPlayer) {
            contentHtml = `<div class="waiting-turn-box">Menunggu putaran dimulai...</div>`;
        } else if (!isMyTurn) {
            contentHtml = `
                <div class="waiting-turn-box">
                    <span class="dot-pulse"></span>
                    <span>Menunggu giliran <strong class="turn-wait-name">${turnPlayer.name}</strong> bertindak di HP-nya...</span>
                </div>
            `;
        } else {
            const highest = g.current_highest_bet || 0;
            const diff = highest - turnPlayer.current_bet;
            const canCheck = diff === 0;
            const callAmt = Math.min(turnPlayer.chips, diff);
            const canRaise = turnPlayer.chips > diff;

            contentHtml = `
                <div class="turn-banner-box">
                    <div class="turn-header-info">
                        <span class="turn-indicator-text">
                            <span class="dot-pulse"></span>
                            GILIRAN: ${turnPlayer.name.toUpperCase()}
                        </span>
                        <span class="mono" style="color: var(--text-muted);">Stack: ${fmt(turnPlayer.chips)} Chip</span>
                    </div>

                    <div class="actions-btn-grid">
                        <!-- FOLD -->
                        <button onclick="triggerPlayerAction('fold')" class="btn-poker-action btn-act-fold">
                            <span>FOLD</span>
                        </button>

                        <!-- CHECK OR CALL -->
                        ${canCheck ? `
                            <button onclick="triggerPlayerAction('check')" class="btn-poker-action btn-act-check">
                                <span>CHECK</span>
                            </button>
                        ` : `
                            <button onclick="triggerPlayerAction('call')" class="btn-poker-action btn-act-call">
                                <span>CALL</span>
                                <span class="btn-action-subtext mono">${fmt(callAmt)}</span>
                            </button>
                        `}

                        <!-- RAISE -->
                        <button onclick="openRaiseModal()" 
                                ${!canRaise ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ''} 
                                class="btn-poker-action btn-act-raise">
                            <span>RAISE</span>
                            <span class="btn-action-subtext mono">${canRaise ? 'Ubah Taruhan' : 'All-In Only'}</span>
                        </button>
                    </div>
                </div>
            `;
        }
    }

    dock.innerHTML = contentHtml + historyFooterHtml;
}

// Raise Modal
function openRaiseModal() {
    const r = appState.room;
    if (!r) return;
    const g = r.game;
    const turnPlayer = r.players[g.current_turn_index];
    if (!turnPlayer) return;

    const highest = g.current_highest_bet || 0;
    const minRaise = g.min_raise || (highest + g.big_blind);
    const maxRaise = turnPlayer.current_bet + turnPlayer.chips;

    const initVal = Math.min(maxRaise, Math.max(minRaise, highest + g.big_blind));
    appState.activeRaiseAmount = initVal;

    const slider = document.getElementById('raiseSlider');
    slider.min = minRaise;
    slider.max = maxRaise;
    slider.value = initVal;

    updateRaiseDisplay(initVal);
    document.getElementById('raiseModal').classList.remove('hidden');
}

function closeRaiseModal() {
    document.getElementById('raiseModal').classList.add('hidden');
}

function onSliderRaiseChange(val) {
    updateRaiseDisplay(parseInt(val));
}

function setQuickRaise(type) {
    const r = appState.room;
    const g = r.game;
    const p = r.players[g.current_turn_index];
    if (!p) return;

    const highest = g.current_highest_bet || 0;
    const pot = (g.pot || 0) + (g.current_round_pot || 0);
    const maxChips = p.current_bet + p.chips;
    let target = 0;

    if (type === 'min') target = g.min_raise;
    else if (type === '2x') target = highest * 2;
    else if (type === '3x') target = highest * 3;
    else if (type === 'half_pot') target = highest + Math.floor(pot / 2);
    else if (type === 'pot') target = highest + pot;
    else if (type === 'all_in') target = maxChips;

    target = Math.max(g.min_raise, Math.min(maxChips, target));
    document.getElementById('raiseSlider').value = target;
    updateRaiseDisplay(target);
}

function updateRaiseDisplay(amt) {
    appState.activeRaiseAmount = amt;
    const p = appState.room?.players[appState.room.game.current_turn_index];
    const add = amt - (p ? p.current_bet : 0);

    document.getElementById('raiseTargetDisplay').innerText = `${fmt(amt)} Chip`;
    document.getElementById('raiseCostDisplay').innerText = `+${fmt(add)} Chip dari stack`;
}

function confirmRaise() {
    triggerPlayerAction('raise', appState.activeRaiseAmount);
}

// Showdown Modal (Offline)
function openShowdownModal() {
    appState.selectedWinners.clear();
    renderShowdownModal();
    document.getElementById('showdownModal').classList.remove('hidden');
}

function closeShowdownModal() {
    document.getElementById('showdownModal').classList.add('hidden');
}

function toggleWinnerSelection(id) {
    if (appState.selectedWinners.has(id)) appState.selectedWinners.delete(id);
    else appState.selectedWinners.add(id);
    renderShowdownModal();
}

function renderShowdownModal() {
    const listEl = document.getElementById('showdownPlayersList');
    if (!listEl || !appState.room) return;

    const potTotal = (appState.room.game.pot || 0) + (appState.room.game.current_round_pot || 0);
    document.getElementById('showdownPotText').innerText = `${fmt(potTotal)} Chip`;

    const eligible = appState.room.players.filter(p => p.status === 'active' || p.status === 'all_in');
    listEl.innerHTML = eligible.map(p => {
        const isSel = appState.selectedWinners.has(p.id);
        return `
            <div onclick="toggleWinnerSelection('${p.id}')" class="winner-item ${isSel ? 'selected' : ''}">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span class="seat-avatar" style="width:36px;height:36px;">${p.avatar}</span>
                    <div>
                        <div style="font-weight: 800; font-size: 14px;">${p.name}</div>
                        <div style="font-size: 11px; color: var(--text-dim);">Total commit: ${fmt(p.total_hand_bet)} chip</div>
                    </div>
                </div>
                <div class="check-circle">${isSel ? '✓' : ''}</div>
            </div>
        `;
    }).join('');

    // Chip Flight Animations (Bet -> Pot & Pot -> Winner)
    const handAnimKey = `${r.room_code || 'local'}:${g.hand_number}:${g.round_stage}`;
    const potCenterEl = document.querySelector('#viewGame .felt-pot-center');
    if (prevBetAnimState.handKey !== `${r.room_code || 'local'}:${g.hand_number}`) {
        prevBetAnimState = {
            handKey: `${r.room_code || 'local'}:${g.hand_number}`,
            bets: Object.fromEntries(r.players.map(pl => [pl.id, pl.current_bet || 0]))
        };
    } else {
        r.players.forEach(pl => {
            const prevBet = prevBetAnimState.bets[pl.id] || 0;
            const currBet = pl.current_bet || 0;
            if (currBet > prevBet && potCenterEl) {
                const seatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${pl.id}"]`);
                animateChipsFly(seatEl, potCenterEl, 3);
            }
            prevBetAnimState.bets[pl.id] = currBet;
        });
    }

    if (isHandEnded && g.winners?.length > 0 && lastWinAnimKey !== handAnimKey && potCenterEl) {
        lastWinAnimKey = handAnimKey;
        g.winners.forEach(w => {
            const winSeatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${w.player_id}"]`);
            if (winSeatEl) animateChipsFly(potCenterEl, winSeatEl, 6);
        });
    }

    // Trophy / Achievement Progressive Counter Detection
    const achHandKey = `${r.room_code || 'local'}:${g.hand_number}`;
    if (isHandEnded && lastAchHandKey !== achHandKey && myPlayer && engineCallbacks.onUnlockAchievements) {
        lastAchHandKey = achHandKey;
        const deltas = {};
        const myWin = (g.winners || []).find(w => w.player_id === myPlayer.id);
        if (myWin) {
            deltas.hand_wins = 1;
            if (myPlayer.status === 'all_in') deltas.all_in_wins = 1;
            const desc = String(myWin.hand_desc || '').toLowerCase();
            if (desc.includes('two pair')) deltas.two_pair_wins = 1;
            if (desc.includes('straight flush') || desc.includes('royal flush')) deltas.royal_wins = 1;
            else if (desc.includes('straight')) deltas.straight_wins = 1;
            if (desc.includes('flush') && !desc.includes('straight') && !desc.includes('royal')) deltas.flush_wins = 1;
            if (desc.includes('full house')) deltas.full_house_wins = 1;
            if (desc.includes('four of a kind')) deltas.four_kind_wins = 1;
        }
        const maxValues = { peak_chips: myPlayer.chips || 0 };
        if (Object.keys(deltas).length > 0 || (myPlayer.chips || 0) >= 30000) {
            engineCallbacks.onUnlockAchievements({ deltas, maxValues });
        }
    }
}

// Rebuy Modal
function openRebuyModal() {
    const listEl = document.getElementById('rebuyPlayersList');
    if (!listEl || !appState.room) return;

    listEl.innerHTML = appState.room.players.map(p => `
        <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 12px 14px; display: flex; align-items: center; justify-content: space-between;">
            <div style="display: flex; align-items: center; gap: 10px;">
                <span class="seat-avatar" style="width:36px;height:36px;">${p.avatar}</span>
                <div>
                    <div style="font-weight: 800; font-size: 13px;">${p.name}</div>
                    <div class="mono" style="font-size: 11px; color: var(--gold); font-weight: 700;">${fmt(p.chips)} Chip</div>
                </div>
            </div>
            <div style="display: flex; gap: 6px;">
                <button onclick="executeRebuy('${p.id}', 1000)" class="btn-preset" style="padding: 6px 10px;">+1K</button>
                <button onclick="executeRebuy('${p.id}', ${appState.room.settings.starting_chips})" class="btn-preset btn-preset-reset" style="padding: 6px 10px;">+Reset</button>
            </div>
        </div>
    `).join('');

    document.getElementById('rebuyModal').classList.remove('hidden');
}

function closeRebuyModal() {
    document.getElementById('rebuyModal').classList.add('hidden');
}

function executeRebuy(playerId, amt) {
    const r = appState.room;
    const p = r?.players.find(x => x.id === playerId);
    if (p) {
        if (r.mode === 'online') {
            if (playerId !== appState.myPlayerId) {
                showToast('Di Mode Online, masing-masing pemain rebuy memakai saldo akun sendiri.', 'warning');
                return;
            }
            if (!appState.authProfile || Number(appState.authProfile.chips ?? 0) < amt) {
                showToast('Saldo chips akun tidak mencukupi untuk rebuy!', 'error');
                return;
            }
            engineCallbacks.onAdjustChips?.(-amt);
        }
        p.chips += amt;
        if (p.status === 'busted') p.status = 'active';
        if (r.eliminationOrder) {
            r.eliminationOrder = r.eliminationOrder.filter(e => e.player_id !== p.id);
        }
        const survivors = r.players.filter(pl => pl.chips > 0);
        if (survivors.length >= 2) {
            r.tournamentEnded = false;
            r.podiumWinners = [];
            appState.podiumShown = false;
        }
        r.game.logs.push(`Rebuy: ${p.name} mendapatkan ${fmt(amt)} chip baru!`);
        sound.playClink();
        if (r.mode !== 'offline' && appState.isHost) broadcastOnlineState();
        openRebuyModal();
        render();
    }
}

function copyRoomLink() {
    if (!appState.room) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', appState.room.code);
    url.searchParams.set('mode', appState.room.mode);
    navigator.clipboard.writeText(url.toString()).then(() => {
        showToast('Link room berhasil disalin!', 'success');
        sound.playClink();
    }).catch(() => {
        prompt('Salin link room:', url.toString());
    });
}

function showQRModal() {
    if (!appState.room) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', appState.room.code);
    url.searchParams.set('mode', appState.room.mode);
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(url.toString())}&margin=10`;

    document.getElementById('qrImage').src = qrUrl;
    document.getElementById('qrRoomText').innerText = appState.room.code;
    document.getElementById('qrModal').classList.remove('hidden');
}

function closeQRModal() {
    document.getElementById('qrModal').classList.add('hidden');
}

function kickPlayer(playerId) {
    if (!appState.isHost || !appState.room) return;
    const r = appState.room;
    const g = r.game;
    const targetIdx = r.players.findIndex(p => p.id === playerId);
    if (targetIdx === -1) return;

    const target = r.players[targetIdx];
    if (target.is_host) return;
    if (!confirm(`Keluarkan ${target.name} dari room?`)) return;

    // Notify and close kicked client connection(s)
    appState.connections.forEach(conn => {
        if (conn && (conn.playerId === target.id || conn.peer === target.peer_id)) {
            safeSendConn(conn, { type: 'KICKED', message: 'Anda telah dikeluarkan dari meja oleh Host.' });
            setTimeout(() => { try { conn.close(); } catch (e) {} }, 100);
        }
    });
    appState.connections = appState.connections.filter(c => c.playerId !== target.id && c.peer !== target.peer_id);

    const wasTurn = (g.current_turn_index === targetIdx);
    g.pot = (g.pot || 0) + (target.current_bet || 0);
    r.players.splice(targetIdx, 1);
    r.players.forEach((p, idx) => { p.seat = idx; });

    if (g.round_stage !== 'waiting' && g.round_stage !== 'hand_ended') {
        const adjustIdx = (idxVal) => {
            if (idxVal < 0) return -1;
            if (idxVal > targetIdx) return idxVal - 1;
            if (idxVal >= r.players.length) return r.players.length > 0 ? 0 : -1;
            return idxVal;
        };

        g.dealer_index = adjustIdx(g.dealer_index);
        g.sb_index = adjustIdx(g.sb_index);
        g.bb_index = adjustIdx(g.bb_index);
        g.last_raiser_index = adjustIdx(g.last_raiser_index);
        g.acted_players = (g.acted_players || []).filter(id => id !== target.id);

        const eligible = r.players.filter(p => p.status === 'active' || p.status === 'all_in');
        if (eligible.length === 1) {
            let sweep = 0;
            r.players.forEach(p => { sweep += p.current_bet; p.current_bet = 0; });
            const winner = eligible[0];
            const totalWin = g.pot + sweep;
            winner.chips += totalWin;
            g.pot = 0;
            g.current_round_pot = 0;
            g.round_stage = 'hand_ended';
            g.current_turn_index = -1;
            g.winners = [{ player_id: winner.id, player_name: winner.name, win_amount: totalWin, hand_desc: 'Lawan Keluar' }];
            g.logs.push(`${target.name} dikeluarkan oleh Host. ${winner.name} memenangkan pot ${fmt(totalWin)} chip.`);
            finalizeHandOutcome(totalWin);
        } else if (wasTurn) {
            const activeNonAllin = r.players.filter(p => p.status === 'active');
            const allMatched = activeNonAllin.every(p => g.acted_players.includes(p.id) && p.current_bet === g.current_highest_bet);
            if (activeNonAllin.length === 0 || allMatched) {
                advanceOnlineStage();
            } else {
                const startSearch = (targetIdx - 1 + r.players.length) % r.players.length;
                g.current_turn_index = getNextActivePlayer(startSearch);
            }
        } else {
            g.current_turn_index = adjustIdx(g.current_turn_index);
        }
    }

    if (r.mode === 'online' && g.round_stage === 'hand_ended' && r.players.filter(p => p.chips > 0).length < 2) {
        clearAutoNextRoundTimers();
        g.auto_next_at = 0;
    }

    g.logs.push(`${target.name} dikeluarkan dari meja oleh Host.`);
    broadcastOnlineState();
    render();
    showToast(`${target.name} berhasil dikeluarkan dari meja.`, 'info');
}

function leaveRoom() {
    if (confirm('Keluar dari permainan saat ini?')) {
        if (appState.room?.mode === 'online' && appState.authProfile) {
            const me = appState.room.players?.find(p => p.id === appState.myPlayerId);
            if (me && me.chips > 0) {
                engineCallbacks.onAdjustChips?.(me.chips);
                showToast(`${fmt(me.chips)} chips dikembalikan ke saldo akun.`, 'info');
            }
        }
        appState.isLeaving = true;
        clearAutoNextRoundTimers();
        clearNetworkTimers();
        clearSession();
        clearRoomBuyInPaid(appState.room?.code, appState.authProfile?.id);
        if (appState.hostConn) {
            try { appState.hostConn.close(); } catch (e) {}
            appState.hostConn = null;
        }
        if (appState.peer) {
            try { appState.peer.destroy(); } catch (e) {}
            appState.peer = null;
        }
        appState.connections = [];
        appState.isJoining = false;
        appState.clientInGameRetries = 0;
        appState.unreadChats = 0;
        appState.lastChatCount = 0;
        appState.isChatOpen = false;
        appState.podiumShown = false;
        appState.showLobby = false;
        appState.room = null;
        closeChatModal();
        closeHistoryModal();
        closePodiumModal();
        const url = new URL(window.location.href);
        url.searchParams.delete('room');
        url.searchParams.delete('mode');
        window.history.replaceState({}, '', url.toString());
        render();
    }
}

// Cleanly release WebRTC Peer ID on tab close/reload so reconnect is instant
window.addEventListener('beforeunload', () => {
    if (appState.peer) {
        try { appState.peer.destroy(); } catch (e) {}
    }
});

// Check URL Params & Saved Device Session on load
export function bootPokerEngine(callbacks = {}) {
    engineCallbacks = { ...engineCallbacks, ...callbacks };
    if (engineBooted) {
        render();
        return;
    }
    engineBooted = true;
    registerGlobalHandlers();
    loadSettings();
    applySettingsToUI();
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room') ? params.get('room').toUpperCase() : '';
    const modeParam = params.get('mode') || '';
    const saved = loadSession();

    // 1. Restore active session if matching room (or no conflicting room param)
    if (saved && (!roomParam || roomParam === saved.roomCode)) {
        if (saved.isHost && saved.roomSnapshot) {
            appState.isLeaving = false;
            appState.room = saved.roomSnapshot;
            if (appState.room.settings && !appState.room.settings.custom_max_players && (appState.room.settings.max_players || 0) < 8) {
                appState.room.settings.max_players = 8;
            }
            appState.myPlayerId = saved.playerId;
            appState.isHost = true;
            appState.mode = saved.mode || 'online';
            appState.lastChatCount = (saved.roomSnapshot.chats || []).length;
            appState.unreadChats = 0;

            initPeerHost(saved.roomCode);

            if (appState.room.mode === 'online' && appState.room.game?.round_stage === 'hand_ended' && !appState.room.tournamentEnded) {
                const rawRem = (appState.room.game.auto_next_at || 0) - Date.now();
                const resumeDelay = rawRem > 3000 ? Math.min(10000, rawRem) : 3000;
                scheduleOnlineAutoNextRound(resumeDelay);
            }

            const url = new URL(window.location.href);
            url.searchParams.set('room', saved.roomCode);
            url.searchParams.set('mode', appState.mode);
            window.history.replaceState({}, '', url.toString());

            render();
            showToast(`Sesi Host ${saved.roomCode} dipulihkan!`, 'success');
            return;
        } else if (!saved.isHost && saved.roomCode) {
            appState.showLobby = true;
            switchMode(saved.mode || 'online');
            const codeInput = document.getElementById('onlineJoinCode');
            const nameInput = document.getElementById('onlineJoinName');
            if (codeInput) codeInput.value = saved.roomCode;
            if (nameInput && saved.playerName) nameInput.value = saved.playerName;

            render();
            connectToRoomAsClient(saved.roomCode, saved.playerName || 'Pemain', saved.playerId || '', true);
            return;
        }
    }

    // 2. Fallback: Pre-fill from URL invite params
    if (modeParam === 'online' || modeParam === 'irl_p2p') {
        appState.showLobby = true;
        switchMode(modeParam);
        if (roomParam) {
            const codeInput = document.getElementById('onlineJoinCode');
            if (codeInput) codeInput.value = roomParam;
        }
    } else {
        switchMode(null);
    }

    render();
}

function toggleShowMyCards() {
    appState.showMyCards = !appState.showMyCards;
    render();
}

// Card Rank Guide Modal & Real-Time Highlight
function updateCardRankModalHighlight() {
    const rows = document.querySelectorAll('#cardRankModal .rank-row');
    if (!rows.length) return;

    // Clear previous highlights
    rows.forEach(row => {
        row.classList.remove('active-hand-match');
        row.querySelectorAll('.rank-cards span').forEach(sp => sp.classList.remove('card-rank-match'));
    });

    const r = appState.room;
    if (!r || r.mode !== 'online') return;
    const g = r.game;
    const myPlayer = r.players.find(p => p.id === appState.myPlayerId);
    const isHandEnded = g.round_stage === 'hand_ended';
    const isRevealed = g.round_stage === 'showdown' || isHandEnded || appState.showMyCards;

    let activeRank = 0;
    if (isHandEnded && g.winners && g.winners.length > 0 && g.winners[0].hand_desc) {
        const winPlayer = r.players.find(p => p.id === g.winners[0].player_id);
        if (winPlayer && winPlayer.hole_cards && !winPlayer.hole_cards[0].hidden) {
            activeRank = evaluate7Cards([...winPlayer.hole_cards, ...(r.community_cards || [])]).rank;
        }
    } else if (isRevealed && myPlayer && myPlayer.hole_cards && myPlayer.hole_cards.length > 0 && !myPlayer.hole_cards[0].hidden) {
        activeRank = evaluate7Cards([...myPlayer.hole_cards, ...(r.community_cards || [])]).rank;
    }

    if (activeRank > 0) {
        const targetRow = document.querySelector(`#cardRankModal .rank-row[data-hand-rank="${activeRank}"]`);
        if (targetRow) {
            targetRow.classList.add('active-hand-match');
            targetRow.querySelectorAll('.rank-cards span.is-core').forEach(sp => {
                sp.classList.add('card-rank-match');
            });
        }
    }
}

function openCardRankModal() {
    const modal = document.getElementById('cardRankModal');
    if (modal) {
        updateCardRankModalHighlight();
        modal.classList.remove('hidden');
    }
}

function closeCardRankModal() {
    const modal = document.getElementById('cardRankModal');
    if (modal) modal.classList.add('hidden');
}

// =========================================================
// HAND HISTORY, EPHEMERAL ROOM CHAT & TOURNAMENT PODIUM
// =========================================================

function openHistoryModal() {
    renderHistoryModal();
    const modal = document.getElementById('historyModal');
    if (modal) modal.classList.remove('hidden');
}

function closeHistoryModal() {
    const modal = document.getElementById('historyModal');
    if (modal) modal.classList.add('hidden');
}

function renderHistoryModal() {
    const listEl = document.getElementById('historyList');
    if (!listEl || !appState.room) return;
    const history = appState.room.handHistory || [];
    if (history.length === 0) {
        listEl.innerHTML = `<div style="text-align:center; padding: 24px 12px; color: var(--text-muted); font-size: 13px;">Belum ada putaran yang selesai di meja ini.</div>`;
        return;
    }

    listEl.innerHTML = history.map(item => `
        <div class="history-item-card">
            <div class="history-item-top">
                <span class="history-round-tag">Putaran #${item.handNumber}</span>
                <span class="mono" style="font-size:12px; font-weight:600; color:var(--poker-green);">Pot ${fmt(item.potWon)} Chip</span>
            </div>
            <div class="history-winners-row">
                ${item.winners.map(w => `
                    <div class="history-winner-line">
                        <strong>${w.name}</strong>
                        <span class="winner-rank-highlight">(${w.desc})</span>
                        <span class="mono">+${fmt(w.amount)}</span>
                    </div>
                `).join('')}
            </div>
            ${item.isOnline && item.communityCards && item.communityCards.length > 0 ? `
                <div class="history-board-mini">
                    ${item.communityCards.map(c => `<span class="mini-board-pill ${c.color === 'red' ? 'rc-red' : 'rc-black'}">${c.label}${safeSuitSymbol(c)}</span>`).join('')}
                </div>
            ` : ''}
        </div>
    `).join('');
}

function triggerSeatChatBubble(msg) {
    if (!msg || !msg.senderId) return;
    const prev = appState.seatChatBubbles[msg.senderId];
    if (prev && prev.timerId) {
        clearTimeout(prev.timerId);
    }

    const senderId = msg.senderId;
    const timerId = setTimeout(() => {
        if (appState.seatChatBubbles[senderId]?.timerId === timerId) {
            delete appState.seatChatBubbles[senderId];
            if (appState.room && appState.room.game.round_stage !== 'waiting') {
                renderGameTable();
            }
        }
    }, 5000);

    appState.seatChatBubbles[senderId] = {
        text: msg.text,
        expiresAt: Date.now() + 5000,
        timerId: timerId
    };
}

function syncChatUI() {
    const r = appState.room;
    if (!r) return;
    const chats = r.chats || [];
    const delta = chats.length - appState.lastChatCount;

    if (delta > 0) {
        const newMsgs = chats.slice(appState.lastChatCount);
        newMsgs.forEach(m => triggerSeatChatBubble(m));
        if (!appState.isChatOpen) {
            appState.unreadChats += delta;
        }
    }
    appState.lastChatCount = chats.length;

    const badge = document.getElementById('chatUnreadBadge');
    if (badge) {
        if (appState.unreadChats > 0) {
            badge.innerText = appState.unreadChats > 9 ? '9+' : appState.unreadChats;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }

    const titleEl = document.getElementById('chatRoomTitle');
    if (titleEl) titleEl.innerText = `Chat Room · ${r.code}`;

    if (appState.isChatOpen) {
        renderChatMessages();
    }
}

function openChatModal() {
    appState.isChatOpen = true;
    appState.unreadChats = 0;
    syncChatUI();
    renderChatMessages();
    const modal = document.getElementById('chatModal');
    if (modal) modal.classList.remove('hidden');
    const inp = document.getElementById('chatMessageInput');
    if (inp) setTimeout(() => inp.focus(), 80);
}

function closeChatModal() {
    appState.isChatOpen = false;
    const modal = document.getElementById('chatModal');
    if (modal) modal.classList.add('hidden');
}

function escapeHtmlSafe(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function renderChatMessages() {
    const box = document.getElementById('chatMessagesList');
    if (!box || !appState.room) return;
    const chats = appState.room.chats || [];
    if (chats.length === 0) {
        box.innerHTML = `<div style="text-align:center; padding: 32px 12px; color: var(--text-muted); font-size: 13px;">Belum ada pesan. Mulai obrolan santai di room ini!</div>`;
        return;
    }

    box.innerHTML = chats.map(c => {
        const isMine = c.senderId === appState.myPlayerId;
        return `
            <div class="chat-bubble-wrap ${isMine ? 'is-mine' : ''}">
                ${!isMine ? `<div class="chat-sender-meta">${escapeHtmlSafe(c.senderName)} &bull; ${c.time}</div>` : `<div class="chat-sender-meta">${c.time}</div>`}
                <div class="chat-bubble">${escapeHtmlSafe(c.text)}</div>
            </div>
        `;
    }).join('');

    // Chip Flight Animations (Bet -> Pot & Pot -> Winner)
    const handAnimKey = `${r.room_code || 'local'}:${g.hand_number}:${g.round_stage}`;
    const potCenterEl = document.querySelector('#viewGame .felt-pot-center');
    if (prevBetAnimState.handKey !== `${r.room_code || 'local'}:${g.hand_number}`) {
        prevBetAnimState = {
            handKey: `${r.room_code || 'local'}:${g.hand_number}`,
            bets: Object.fromEntries(r.players.map(pl => [pl.id, pl.current_bet || 0]))
        };
    } else {
        r.players.forEach(pl => {
            const prevBet = prevBetAnimState.bets[pl.id] || 0;
            const currBet = pl.current_bet || 0;
            if (currBet > prevBet && potCenterEl) {
                const seatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${pl.id}"]`);
                animateChipsFly(seatEl, potCenterEl, 3);
            }
            prevBetAnimState.bets[pl.id] = currBet;
        });
    }

    if (isHandEnded && g.winners?.length > 0 && lastWinAnimKey !== handAnimKey && potCenterEl) {
        lastWinAnimKey = handAnimKey;
        g.winners.forEach(w => {
            const winSeatEl = seatsContainer.querySelector(`.seat-card[data-player-id="${w.player_id}"]`);
            if (winSeatEl) animateChipsFly(potCenterEl, winSeatEl, 6);
        });
    }

    // Trophy / Achievement Progressive Counter Detection
    const achHandKey = `${r.room_code || 'local'}:${g.hand_number}`;
    if (isHandEnded && lastAchHandKey !== achHandKey && myPlayer && engineCallbacks.onUnlockAchievements) {
        lastAchHandKey = achHandKey;
        const deltas = {};
        const myWin = (g.winners || []).find(w => w.player_id === myPlayer.id);
        if (myWin) {
            deltas.hand_wins = 1;
            if (myPlayer.status === 'all_in') deltas.all_in_wins = 1;
            const desc = String(myWin.hand_desc || '').toLowerCase();
            if (desc.includes('two pair')) deltas.two_pair_wins = 1;
            if (desc.includes('straight flush') || desc.includes('royal flush')) deltas.royal_wins = 1;
            else if (desc.includes('straight')) deltas.straight_wins = 1;
            if (desc.includes('flush') && !desc.includes('straight') && !desc.includes('royal')) deltas.flush_wins = 1;
            if (desc.includes('full house')) deltas.full_house_wins = 1;
            if (desc.includes('four of a kind')) deltas.four_kind_wins = 1;
        }
        const maxValues = { peak_chips: myPlayer.chips || 0 };
        if (Object.keys(deltas).length > 0 || (myPlayer.chips || 0) >= 30000) {
            engineCallbacks.onUnlockAchievements({ deltas, maxValues });
        }
    }
    box.scrollTop = box.scrollHeight;
}

function handleSendChat(e) {
    e.preventDefault();
    const r = appState.room;
    if (!r) return;
    const inp = document.getElementById('chatMessageInput');
    if (!inp) return;
    const text = inp.value.trim();
    if (!text) return;

    const me = r.players.find(p => p.id === appState.myPlayerId);
    const myName = me ? me.name : 'Pemain';

    if (appState.isHost) {
        if (!r.chats) r.chats = [];
        r.chats.push({
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            senderId: appState.myPlayerId,
            senderName: myName,
            text: text.slice(0, 200),
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        });
        if (r.chats.length > 60) r.chats.shift();
        broadcastOnlineState();
        render();
    } else if (appState.hostConn && appState.hostConn.open) {
        appState.hostConn.send({
            type: 'CHAT',
            playerId: appState.myPlayerId,
            playerName: myName,
            text: text.slice(0, 200)
        });
    } else {
        showToast('Koneksi ke Host terputus.', 'warning');
        return;
    }

    inp.value = '';
    inp.focus();
}

function openPodiumModal() {
    renderPodiumModal();
    const modal = document.getElementById('podiumModal');
    if (modal) modal.classList.remove('hidden');
}

function closePodiumModal() {
    const modal = document.getElementById('podiumModal');
    if (modal) modal.classList.add('hidden');
}

function renderPodiumModal() {
    const listEl = document.getElementById('podiumList');
    if (!listEl || !appState.room) return;
    const podium = appState.room.podiumWinners || [];
    if (podium.length === 0) return;

    listEl.innerHTML = podium.map(entry => `
        <div class="podium-row rank-${entry.rank}">
            <div class="podium-rank-badge">#${entry.rank}</div>
            <span class="seat-avatar" style="width:36px;height:36px;">${entry.avatar}</span>
            <div style="flex:1; min-width:0;">
                <div style="font-weight:700; font-size:14px; color:var(--text-main);">${escapeHtmlSafe(entry.name)}</div>
                <div style="font-size:11px; color:var(--text-muted);">${entry.note}</div>
            </div>
            ${entry.rank === 1 ? `<div class="mono" style="font-size:13px; font-weight:700; color:var(--poker-green);">${fmt(entry.chips)} Chip</div>` : ''}
        </div>
    `).join('');
}

// =========================================================
// DASHBOARD, SFX SETTINGS, & AUTH SYNC
// =========================================================
const SETTINGS_STORAGE_KEY = 'pokerchips_settings';
const DEFAULT_APP_SETTINGS = { sfxVolume: 100 };

export function enterLobby() {
    appState.showLobby = true;
    switchMode(null);
    render();
}

export function backToDashboard() {
    appState.showLobby = false;
    render();
}

export function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (typeof parsed.sfxVolume === 'number') {
                appState.settings = { sfxVolume: Math.max(0, Math.min(100, parsed.sfxVolume)) };
                return;
            }
        }
    } catch (e) {}
    appState.settings = { ...DEFAULT_APP_SETTINGS };
}

export function saveSettings() {
    try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(appState.settings));
    } catch (e) {}
}

export function applySettingsToUI() {
    const vol = Math.max(0, Math.min(100, Number(appState.settings?.sfxVolume ?? 100)));
    sound.setVolume(vol);
    updateDashboardPrefSummary();
    notifyReactState();
}

export function updateDashboardPrefSummary() {
    const el = document.getElementById('dashboardPrefSummary');
    if (!el) return;
    const vol = Math.max(0, Math.min(100, Number(appState.settings?.sfxVolume ?? 100)));
    el.textContent = vol > 0 ? `SFX: ${vol}%` : 'SFX: Mati (0%)';
}

export function onSfxRangeInput(val) {
    const vol = Math.max(0, Math.min(100, Number(val) || 0));
    const valEl = document.getElementById('settingSfxValue');
    if (valEl) valEl.textContent = `${vol}%`;
    sound.setVolume(vol);
}

export function openSettingsModal() {
    const vol = Math.max(0, Math.min(100, Number(appState.settings?.sfxVolume ?? 100)));
    const rangeEl = document.getElementById('settingSfxVolume');
    const valEl = document.getElementById('settingSfxValue');
    if (rangeEl) rangeEl.value = String(vol);
    if (valEl) valEl.textContent = `${vol}%`;
    const modal = document.getElementById('settingsModal');
    if (modal) modal.classList.remove('hidden');
}

export function closeSettingsModal() {
    applySettingsToUI();
    const modal = document.getElementById('settingsModal');
    if (modal) modal.classList.add('hidden');
}

export function saveSettingsFromModal() {
    const rangeEl = document.getElementById('settingSfxVolume');
    const vol = Math.max(0, Math.min(100, Number(rangeEl?.value ?? 100)));
    appState.settings = { sfxVolume: vol };
    saveSettings();
    applySettingsToUI();
    if (vol > 0) sound.playClink();
    closeSettingsModal();
    showToast(`Volume SFX disimpan (${vol}%).`, 'success');
}

export function resetSettingsToDefault() {
    appState.settings = { ...DEFAULT_APP_SETTINGS };
    saveSettings();
    applySettingsToUI();
    openSettingsModal();
    sound.playClink();
    showToast('Volume SFX dikembalikan ke 100%.', 'info');
}

export function syncAuthProfile(profile) {
    appState.authProfile = profile || null;
    if (profile?.username) {
        syncAuthenticatedUsername(profile.username);
    }
}

export function syncAuthenticatedUsername(username) {
    if (!username) return;
    const clean = String(username).trim();
    if (!clean) return;
    const hostInput = document.getElementById('onlineHostName');
    const joinInput = document.getElementById('onlineJoinName');
    if (hostInput && (!hostInput.value || hostInput.value === 'Host' || hostInput.value === 'Ridoo')) {
        hostInput.value = clean;
    }
    if (joinInput && !joinInput.value) {
        joinInput.value = clean;
    }
    if (appState.offlinePlayers.length > 0 && appState.offlinePlayers[0] === 'Ridoo') {
        appState.offlinePlayers[0] = clean;
        renderOfflinePlayerTags();
    }
}

function registerGlobalHandlers() {
    Object.assign(window, {
        enterLobby,
        backToDashboard,
        switchMode,
        addOfflinePlayer,
        removeOfflinePlayer,
        startOfflineGame,
        handleCreateOnlineRoom,
        handleJoinOnlineRoom,
        startOnlineGame,
        triggerPlayerAction,
        leaveRoom,
        copyRoomLink,
        showQRModal,
        closeQRModal,
        openCardRankModal,
        closeCardRankModal,
        openRaiseModal,
        closeRaiseModal,
        onSliderRaiseChange,
        setQuickRaise,
        confirmRaise,
        openShowdownModal,
        closeShowdownModal,
        toggleWinnerSelection,
        settleWinnerOffline,
        openRebuyModal,
        closeRebuyModal,
        executeRebuy,
        kickPlayer,
        openHistoryModal,
        closeHistoryModal,
        openChatModal,
        closeChatModal,
        handleSendChat,
        openPodiumModal,
        closePodiumModal,
        toggleShowMyCards,
        openSettingsModal,
        closeSettingsModal,
        onSfxRangeInput,
        saveSettingsFromModal,
        resetSettingsToDefault,
        showToast,
        render
    });
}

export {
    appState,
    sound,
    switchMode,
    addOfflinePlayer,
    removeOfflinePlayer,
    startOfflineGame,
    handleCreateOnlineRoom,
    handleJoinOnlineRoom,
    startOnlineGame,
    triggerPlayerAction,
    leaveRoom,
    copyRoomLink,
    showQRModal,
    closeQRModal,
    openCardRankModal,
    closeCardRankModal,
    openRaiseModal,
    closeRaiseModal,
    onSliderRaiseChange,
    setQuickRaise,
    confirmRaise,
    openShowdownModal,
    closeShowdownModal,
    toggleWinnerSelection,
    settleWinnerOffline,
    openRebuyModal,
    closeRebuyModal,
    executeRebuy,
    kickPlayer,
    openHistoryModal,
    closeHistoryModal,
    openChatModal,
    closeChatModal,
    handleSendChat,
    openPodiumModal,
    closePodiumModal,
    toggleShowMyCards,
    render
};
