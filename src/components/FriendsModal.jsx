import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

export default function FriendsModal({ isOpen, onClose, onInspectProfile, activeRoom = null }) {
  const {
    profile,
    searchUsersByUsername,
    listFriendships,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    sendRoomInvite
  } = useAuth();

  const [tab, setTab] = useState('friends');
  const [friendships, setFriendships] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadFriendships = useCallback(async () => {
    if (!profile) return;
    setLoadingList(true);
    try {
      const rows = await listFriendships();
      setFriendships(rows || []);
    } catch (err) {
      setFeedback(err.message || 'Gagal memuat daftar teman.');
    } finally {
      setLoadingList(false);
    }
  }, [profile, listFriendships]);

  useEffect(() => {
    if (isOpen && profile) {
      setFeedback('');
      loadFriendships();
    }
  }, [isOpen, profile, loadFriendships]);

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!profile) return;
    setSearching(true);
    setFeedback('');
    try {
      const rows = await searchUsersByUsername(searchQuery);
      setSearchResults(rows || []);
    } catch (err) {
      setFeedback(err.message || 'Gagal mencari pemain.');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (isOpen && tab === 'search' && profile) {
      handleSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, tab]);

  const { acceptedFriends, incomingReqs, outgoingReqs, relationByUserId } = useMemo(() => {
    const accepted = [];
    const incoming = [];
    const outgoing = [];
    const relMap = new Map();

    if (!profile) return { acceptedFriends: accepted, incomingReqs: incoming, outgoingReqs: outgoing, relationByUserId: relMap };

    for (const row of friendships) {
      const iAmRequester = row.requester_id === profile.id;
      const other = iAmRequester ? row.addressee : row.requester;
      const otherId = iAmRequester ? row.addressee_id : row.requester_id;
      relMap.set(otherId, { row, iAmRequester });

      if (row.status === 'accepted') {
        accepted.push({ ...row, friend: other });
      } else if (iAmRequester) {
        outgoing.push({ ...row, friend: other });
      } else {
        incoming.push({ ...row, friend: other });
      }
    }

    return { acceptedFriends: accepted, incomingReqs: incoming, outgoingReqs: outgoing, relationByUserId: relMap };
  }, [friendships, profile]);

  if (!isOpen || !profile) return null;

  const handleAdd = async (targetId) => {
    setBusyId(targetId);
    setFeedback('');
    try {
      await sendFriendRequest(targetId);
      setFeedback('Permintaan teman terkirim.');
      await loadFriendships();
    } catch (err) {
      setFeedback(err.message || 'Gagal mengirim permintaan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRespond = async (friendshipId, accept) => {
    setBusyId(friendshipId);
    setFeedback('');
    try {
      await respondFriendRequest(friendshipId, accept);
      setFeedback(accept ? 'Permintaan teman diterima!' : 'Permintaan teman ditolak.');
      await loadFriendships();
    } catch (err) {
      setFeedback(err.message || 'Gagal memproses permintaan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (friendshipId) => {
    setBusyId(friendshipId);
    setFeedback('');
    try {
      await removeFriend(friendshipId);
      await loadFriendships();
    } catch (err) {
      setFeedback(err.message || 'Gagal menghapus teman.');
    } finally {
      setBusyId(null);
    }
  };

  const handleInviteFriend = async (friend) => {
    if (!activeRoom?.roomCode || !friend?.id) return;
    setBusyId(`inv_${friend.id}`);
    setFeedback('');
    try {
      await sendRoomInvite({
        receiverId: friend.id,
        roomCode: activeRoom.roomCode,
        roomMode: activeRoom.roomMode || 'online',
        startingChips: activeRoom.startingChips || 5000
      });
      setFeedback(`Undangan meja ${activeRoom.roomCode} terkirim ke ${friend.username}!`);
    } catch (err) {
      setFeedback(err.message || 'Gagal mengirim undangan.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '490px' }}>
        <div className="modal-header-bar">
          <h3 className="modal-header-title">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Teman &amp; Cari Pemain</span>
          </h3>
          <button type="button" onClick={onClose} className="btn-close-modal" aria-label="Tutup">
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="friends-tabs" style={{ marginBottom: '12px' }}>
          <button
            type="button"
            className={`friends-tab-btn ${tab === 'friends' ? 'active' : ''}`}
            onClick={() => setTab('friends')}
          >
            Teman ({acceptedFriends.length})
          </button>
          <button
            type="button"
            className={`friends-tab-btn ${tab === 'requests' ? 'active' : ''}`}
            onClick={() => setTab('requests')}
          >
            Permintaan {incomingReqs.length > 0 ? `(${incomingReqs.length})` : ''}
          </button>
          <button
            type="button"
            className={`friends-tab-btn ${tab === 'search' ? 'active' : ''}`}
            onClick={() => setTab('search')}
          >
            Cari Username
          </button>
        </div>

        {feedback && (
          <div className="friends-feedback-banner">
            {feedback}
          </div>
        )}

        {tab === 'friends' && (
          <div className="friends-list-box">
            {loadingList ? (
              <div className="friends-empty">Memuat daftar teman...</div>
            ) : acceptedFriends.length === 0 ? (
              <div className="friends-empty">
                Belum ada teman. Buka tab <strong>Cari Username</strong> untuk menambah teman!
              </div>
            ) : (
              acceptedFriends.map((item) => {
                const f = item.friend || {};
                return (
                  <div key={item.id} className="friend-row-card">
                    <div className="friend-row-left">
                      <div className="nav-avatar-dot">{(f.username || 'P')[0]}</div>
                      <div>
                        <div className="friend-name">{f.username || 'Pemain'}</div>
                        <div className="friend-meta mono">
                          {Number(f.chips ?? 0).toLocaleString('id-ID')} Chip &middot; Winrate {Number(f.winrate ?? 0).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {activeRoom?.roomCode && (
                        <button
                          type="button"
                          disabled={busyId === `inv_${f.id}`}
                          onClick={() => handleInviteFriend(f)}
                          className="btn-friend-accept"
                        >
                          {busyId === `inv_${f.id}` ? '...' : 'Invite'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectProfile?.(f);
                        }}
                        className="btn-friend-view"
                      >
                        Profil
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleRemove(item.id)}
                        className="btn-friend-danger"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'requests' && (
          <div className="friends-list-box">
            {incomingReqs.length === 0 && outgoingReqs.length === 0 ? (
              <div className="friends-empty">Tidak ada permintaan teman yang tertunda.</div>
            ) : (
              <>
                {incomingReqs.map((item) => {
                  const f = item.friend || {};
                  return (
                    <div key={item.id} className="friend-row-card">
                      <div className="friend-row-left">
                        <div className="nav-avatar-dot">{(f.username || 'P')[0]}</div>
                        <div>
                          <div className="friend-name">{f.username || 'Pemain'}</div>
                          <div className="friend-meta">Ingin berteman dengan Anda</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleRespond(item.id, true)}
                          className="btn-friend-accept"
                        >
                          Terima
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleRespond(item.id, false)}
                          className="btn-friend-danger"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  );
                })}
                {outgoingReqs.map((item) => {
                  const f = item.friend || {};
                  return (
                    <div key={item.id} className="friend-row-card">
                      <div className="friend-row-left">
                        <div className="nav-avatar-dot">{(f.username || 'P')[0]}</div>
                        <div>
                          <div className="friend-name">{f.username || 'Pemain'}</div>
                          <div className="friend-meta">Menunggu persetujuan</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleRemove(item.id)}
                        className="btn-friend-danger"
                      >
                        Batalkan
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {tab === 'search' && (
          <div>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input
                id="friendSearchInput"
                type="text"
                className="form-input"
                placeholder="Cari berdasarkan username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ flex: 1, margin: 0 }}
              />
              <button
                id="btnFriendSearch"
                type="submit"
                disabled={searching}
                className="btn-submit btn-emerald"
                style={{ width: 'auto', margin: 0, padding: '10px 16px' }}
              >
                {searching ? '...' : 'Cari'}
              </button>
            </form>

            <div className="friends-list-box">
              {searching ? (
                <div className="friends-empty">Mencari pemain...</div>
              ) : searchResults.length === 0 ? (
                <div className="friends-empty">Pemain dengan username tersebut tidak ditemukan.</div>
              ) : (
                searchResults.map((u) => {
                  const rel = relationByUserId.get(u.id);
                  return (
                    <div key={u.id} className="friend-row-card">
                      <div className="friend-row-left">
                        <div className="nav-avatar-dot">{(u.username || 'P')[0]}</div>
                        <div>
                          <div className="friend-name">{u.username}</div>
                          <div className="friend-meta mono">
                            {Number(u.chips ?? 0).toLocaleString('id-ID')} Chip &middot; Juara {u.total_champion ?? 0}x
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspectProfile?.(u);
                          }}
                          className="btn-friend-view"
                        >
                          Profil
                        </button>
                        {!rel ? (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => handleAdd(u.id)}
                            className="btn-friend-accept"
                          >
                            + Tambah
                          </button>
                        ) : rel.row.status === 'accepted' ? (
                          <span className="daily-claimed-pill">Berteman</span>
                        ) : rel.iAmRequester ? (
                          <span className="friend-meta">Menunggu</span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === rel.row.id}
                            onClick={() => handleRespond(rel.row.id, true)}
                            className="btn-friend-accept"
                          >
                            Terima
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
