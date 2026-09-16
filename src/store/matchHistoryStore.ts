import { create } from 'zustand';
import { database } from '../lib/firebase';
import { ref, push, onValue, off, serverTimestamp, update, get as firebaseGet, remove } from 'firebase/database';

export interface MatchHistoryMessage {
  id: string;
  text: string;
  imageUrl?: string;
  videoUrl?: string;
  viewOnce?: boolean;
  from: 'user' | 'partner' | 'system';
  time: string;
  timestamp: number;
}

export type MatchEndStatus = 'connected' | 'partner_skipped' | 'you_skipped' | 'partner_disconnected' | 'you_disconnected';

export interface MatchHistoryEntry {
  id: string;
  partnerId: string;
  username: string;
  profileImageUrl: string | null;
  gender: string;
  matchedAt: number | null;
  messages: MatchHistoryMessage[];
  status: MatchEndStatus;
}

const MAX_HISTORY_ENTRIES = 15;

interface MatchHistoryState {
  entries: MatchHistoryEntry[];
  attachedUserId: string | null;
  attachListeners: (userId: string) => void;
  detachListeners: (userId: string) => void;
  recordMatch: (userId: string, partner: { partnerId: string; username: string; profileImageUrl?: string | null; gender?: string }) => string | null;
  saveMessages: (userId: string, historyId: string, messages: MatchHistoryMessage[]) => void;
  setStatus: (userId: string, historyId: string, status: MatchEndStatus) => void;
}

export const useMatchHistoryStore = create<MatchHistoryState>((set, get) => ({
  entries: [],
  attachedUserId: null,

  attachListeners: (userId) => {
    if (get().attachedUserId === userId) return;

    onValue(ref(database, `users/${userId}/matchHistory`), (snap) => {
      const data = snap.val() || {};
      const entries: MatchHistoryEntry[] = Object.keys(data)
        .map(id => ({
          id,
          partnerId: data[id].partnerId,
          username: data[id].username || 'Stranger',
          profileImageUrl: data[id].profileImageUrl ?? null,
          gender: data[id].gender || 'others',
          matchedAt: data[id].matchedAt ?? null,
          messages: Array.isArray(data[id].messages) ? data[id].messages : Object.values(data[id].messages || {}) as MatchHistoryMessage[],
          status: data[id].status || 'connected',
        }))
        .sort((a, b) => (b.matchedAt ?? 0) - (a.matchedAt ?? 0))
        .slice(0, MAX_HISTORY_ENTRIES);
      set({ entries });
    });

    set({ attachedUserId: userId });
  },

  detachListeners: (userId) => {
    off(ref(database, `users/${userId}/matchHistory`));
    set({ entries: [], attachedUserId: null });
  },

  recordMatch: (userId, partner) => {
    if (!partner.partnerId) return null;
    const historyRef = push(ref(database, `users/${userId}/matchHistory`));
    void update(historyRef, {
      partnerId: partner.partnerId,
      username: partner.username || 'Stranger',
      profileImageUrl: partner.profileImageUrl ?? null,
      gender: partner.gender || 'others',
      matchedAt: serverTimestamp(),
      status: 'connected',
    });
    void firebaseGet(ref(database, `users/${userId}/matchHistory`)).then(snapshot => {
      const entries = Object.entries(snapshot.val() || {}) as [string, { matchedAt?: number | null }][];
      entries.sort(([, a], [, b]) => (b.matchedAt ?? 0) - (a.matchedAt ?? 0));
      entries.slice(MAX_HISTORY_ENTRIES).forEach(([id]) => {
        void remove(ref(database, `users/${userId}/matchHistory/${id}`));
      });
    });
    return historyRef.key;
  },

  saveMessages: (userId, historyId, messages) => {
    void update(ref(database, `users/${userId}/matchHistory/${historyId}`), {
      messages: messages.map(message => ({
        id: message.id,
        text: message.text,
        imageUrl: message.imageUrl ?? null,
        videoUrl: message.videoUrl ?? null,
        viewOnce: message.viewOnce ?? false,
        from: message.from,
        time: message.time,
        timestamp: message.timestamp,
      })),
    });
  },

  setStatus: (userId, historyId, status) => {
    void update(ref(database, `users/${userId}/matchHistory/${historyId}`), { status });
  },
}));
