import { create } from 'zustand';
import { database, firestore } from '../lib/firebase';
import { ref, onValue, off, update, serverTimestamp } from 'firebase/database';
import { doc, getDoc } from 'firebase/firestore';
import { useToastStore } from './toastStore';

export interface FriendProfile {
  username: string;
  profileImageUrl: string | null;
  gender: string;
}

export interface Friend extends FriendProfile {
  id: string;
  addedAt: number;
}

export interface FriendRequest extends FriendProfile {
  id: string;
  sentAt: number;
}

export type RelationStatus = 'friends' | 'outgoing' | 'incoming' | 'none';

interface FriendState {
  friends: Friend[];
  incomingRequests: FriendRequest[];
  outgoingRequests: FriendRequest[];
  attachedUserId: string | null;

  attachListeners: (userId: string) => void;
  detachListeners: (userId: string) => void;

  sendFriendRequest: (
    myUid: string,
    myProfile: FriendProfile,
    targetId: string,
    targetProfile: FriendProfile
  ) => Promise<void>;
  acceptFriendRequest: (
    myUid: string,
    fromUid: string,
    fromProfile: FriendProfile,
    myProfile: FriendProfile
  ) => Promise<void>;
  rejectFriendRequest: (myUid: string, fromUid: string) => Promise<void>;
  cancelFriendRequest: (myUid: string, toUid: string) => Promise<void>;

  /** Pushes a profile change out to every denormalized copy (friends' friend-lists, pending requests) so they don't go stale. */
  propagateProfileUpdate: (myUid: string, profile: FriendProfile) => Promise<void>;

  getRelationStatus: (otherId: string) => RelationStatus;
}

function mapRecord<T extends FriendProfile>(data: Record<string, unknown> | null, extraKey: 'addedAt' | 'sentAt'): (T & { id: string })[] {
  if (!data) return [];
  return Object.keys(data).map(id => {
    const item = data[id] as Record<string, unknown> | null;
    return {
      id,
      username: (item?.username as string) || 'User',
      profileImageUrl: (item?.profileImageUrl as string | null) ?? null,
      gender: (item?.gender as string) || 'others',
      [extraKey]: (item?.[extraKey] as number) || 0,
    } as unknown as T & { id: string };
  });
}

export const useFriendStore = create<FriendState>((set, get) => ({
  friends: [],
  incomingRequests: [],
  outgoingRequests: [],
  attachedUserId: null,

  attachListeners: (userId: string) => {
    if (get().attachedUserId === userId) return;
    if (get().attachedUserId) get().detachListeners(get().attachedUserId!);

    set({ attachedUserId: userId });

    // Skip toasting on the first snapshot of each listener (that's just the
    // existing data loading in) — only notify for entries that arrive live.
    let hasLoadedFriends = false;
    onValue(ref(database, `users/${userId}/friends`), snap => {
      const next = mapRecord<Friend>(snap.val(), 'addedAt');
      if (hasLoadedFriends) {
        const prevIds = new Set(get().friends.map(f => f.id));
        next.filter(f => !prevIds.has(f.id)).forEach(f => {
          useToastStore.getState().addToast(`${f.username} accepted your friend request!`, 'success');
        });
      }
      hasLoadedFriends = true;
      set({ friends: next });
    });

    let hasLoadedIncoming = false;
    onValue(ref(database, `users/${userId}/friendRequests/incoming`), snap => {
      const next = mapRecord<FriendRequest>(snap.val(), 'sentAt');
      if (hasLoadedIncoming) {
        const prevIds = new Set(get().incomingRequests.map(r => r.id));
        next.filter(r => !prevIds.has(r.id)).forEach(r => {
          useToastStore.getState().addToast(`${r.username} sent you a friend request`, 'info');
        });
      }
      hasLoadedIncoming = true;
      set({ incomingRequests: next });
    });

    onValue(ref(database, `users/${userId}/friendRequests/outgoing`), snap => {
      set({ outgoingRequests: mapRecord<FriendRequest>(snap.val(), 'sentAt') });
    });
  },

  detachListeners: (userId: string) => {
    off(ref(database, `users/${userId}/friends`));
    off(ref(database, `users/${userId}/friendRequests/incoming`));
    off(ref(database, `users/${userId}/friendRequests/outgoing`));
    set({ attachedUserId: null, friends: [], incomingRequests: [], outgoingRequests: [] });
  },

  sendFriendRequest: async (myUid, myProfile, targetId, targetProfile) => {
    const targetSnap = await getDoc(doc(firestore, 'users', targetId));
    if (targetSnap.exists() && targetSnap.data()?.allowFriendRequests === false) {
      throw new Error('friend_requests_disabled');
    }
    await update(ref(database), {
      [`users/${targetId}/friendRequests/incoming/${myUid}`]: { ...myProfile, sentAt: serverTimestamp() },
      [`users/${myUid}/friendRequests/outgoing/${targetId}`]: { ...targetProfile, sentAt: serverTimestamp() },
    });
  },

  acceptFriendRequest: async (myUid, fromUid, fromProfile, myProfile) => {
    await update(ref(database), {
      [`users/${myUid}/friends/${fromUid}`]: { ...fromProfile, addedAt: serverTimestamp() },
      [`users/${fromUid}/friends/${myUid}`]: { ...myProfile, addedAt: serverTimestamp() },
      [`users/${myUid}/friendRequests/incoming/${fromUid}`]: null,
      [`users/${fromUid}/friendRequests/outgoing/${myUid}`]: null,
    });
  },

  rejectFriendRequest: async (myUid, fromUid) => {
    await update(ref(database), {
      [`users/${myUid}/friendRequests/incoming/${fromUid}`]: null,
      [`users/${fromUid}/friendRequests/outgoing/${myUid}`]: null,
    });
  },

  cancelFriendRequest: async (myUid, toUid) => {
    await update(ref(database), {
      [`users/${myUid}/friendRequests/outgoing/${toUid}`]: null,
      [`users/${toUid}/friendRequests/incoming/${myUid}`]: null,
    });
  },

  propagateProfileUpdate: (myUid, profile) => {
    const { friends, incomingRequests, outgoingRequests } = get();
    const updates: Record<string, unknown> = {};

    // Each of these paths stores a denormalized snapshot of MY profile as seen
    // by someone else — update just the profile fields, leaving addedAt/sentAt alone.
    friends.forEach(f => {
      updates[`users/${f.id}/friends/${myUid}/username`] = profile.username;
      updates[`users/${f.id}/friends/${myUid}/profileImageUrl`] = profile.profileImageUrl;
      updates[`users/${f.id}/friends/${myUid}/gender`] = profile.gender;
    });
    outgoingRequests.forEach(r => {
      updates[`users/${r.id}/friendRequests/incoming/${myUid}/username`] = profile.username;
      updates[`users/${r.id}/friendRequests/incoming/${myUid}/profileImageUrl`] = profile.profileImageUrl;
      updates[`users/${r.id}/friendRequests/incoming/${myUid}/gender`] = profile.gender;
    });
    incomingRequests.forEach(r => {
      updates[`users/${r.id}/friendRequests/outgoing/${myUid}/username`] = profile.username;
      updates[`users/${r.id}/friendRequests/outgoing/${myUid}/profileImageUrl`] = profile.profileImageUrl;
      updates[`users/${r.id}/friendRequests/outgoing/${myUid}/gender`] = profile.gender;
    });

    if (Object.keys(updates).length === 0) return Promise.resolve();
    return update(ref(database), updates);
  },

  getRelationStatus: (otherId: string): RelationStatus => {
    const { friends, incomingRequests, outgoingRequests } = get();
    if (friends.some(f => f.id === otherId)) return 'friends';
    if (outgoingRequests.some(r => r.id === otherId)) return 'outgoing';
    if (incomingRequests.some(r => r.id === otherId)) return 'incoming';
    return 'none';
  },
}));
