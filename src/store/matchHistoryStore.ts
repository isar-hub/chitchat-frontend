import { create } from 'zustand';
import { database } from '../lib/firebase';
import { ref, push, onValue, off, serverTimestamp } from 'firebase/database';

export interface MatchHistoryEntry {
  id: string;
  partnerId: string;
  username: string;
  profileImageUrl: string | null;
  gender: string;
  matchedAt: number | null;
}

const MAX_HISTORY_ENTRIES = 15;

interface MatchHistoryState {
  entries: MatchHistoryEntry[];
  attachedUserId: string | null;
  attachListeners: (userId: string) => void;
  detachListeners: (userId: string) => void;
  recordMatch: (userId: string, partner: { partnerId: string; username: string; profileImageUrl?: string | null; gender?: string }) => void;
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
    if (!partner.partnerId) return;
    push(ref(database, `users/${userId}/matchHistory`), {
      partnerId: partner.partnerId,
      username: partner.username || 'Stranger',
      profileImageUrl: partner.profileImageUrl ?? null,
      gender: partner.gender || 'others',
      matchedAt: serverTimestamp(),
    });
  },
}));
