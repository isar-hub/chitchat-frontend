import { create } from 'zustand';
import { database, firestore } from '../lib/firebase';
import { ref, push, onValue, onDisconnect, set as firebaseSet, update as firebaseUpdate, serverTimestamp, off, remove, get as firebaseGet } from 'firebase/database';
import { doc, getDoc } from 'firebase/firestore';
import { useMatchHistoryStore } from './matchHistoryStore';
import { resolveAvatarUrl } from '../lib/avatars';

export interface ChatMessage {
  id: string;
  text: string;
  imageUrl?: string;
  videoUrl?: string;
  viewOnce?: boolean;
  viewed?: boolean;
  publicId?: string;
  from: 'user' | 'partner' | 'system';
  time: string;
  timestamp: number;
}

interface ChatState {
  isConnected: boolean;
  isMatched: boolean;
  partnerName: string | null;
  partnerId: string | null;
  partnerTyping: boolean;
  partnerOnline: boolean;
  messages: ChatMessage[];
  currentChatId: string | null;
  userId: string | null;

  connect: (userId: string) => void;
  disconnect: () => void;
  joinQueue: (params: { gender: string; interest: string; vibes: string[]; userId?: string }) => void;
  leaveQueue: () => void;
  sendMessage: (text: string, imageUrl?: string, videoUrl?: string, viewOnce?: boolean, publicId?: string) => void;
  markMessageViewed: (messageId: string) => void;
  skipChat: () => void;
  addMessage: (msg: Omit<ChatMessage, 'id' | 'time' | 'timestamp'>) => void;
  clearChat: () => void;
  setTyping: (isTyping: boolean) => void;
}

export const MAX_MESSAGE_LENGTH = 2000;
const HEARTBEAT_INTERVAL_MS = 20_000; // send a presence ping every 20 s

// Module-level handles — not serialisable UI state, so kept outside Zustand.
let activeQueueEntryRef: ReturnType<typeof ref> | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let activeMatchHistoryId: string | null = null;

/** Fire-and-forget: ask the backend to delete Cloudinary assets for ephemeral random chat. */
async function cleanupRandomChatMedia(publicIds: string[]) {
  if (publicIds.length === 0) return;
  try {
    const { auth: clientAuth } = await import('../lib/firebase');
    const token = await clientAuth.currentUser?.getIdToken();
    if (!token) return;
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
    await fetch(`${apiUrl}/media/cleanup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ publicIds }),
    });
  } catch {
    // Non-critical — RTDB node is already deleted, files just orphan on Cloudinary
  }
}

/** Remove all listeners for an active chat room. Called before registering new ones. */
function offChatListeners(chatId: string, partnerId: string | null) {
  off(ref(database, `active_chats/${chatId}/messages`));
  off(ref(database, `active_chats/${chatId}/typing`));
  if (partnerId) {
    off(ref(database, `status/${partnerId}`));
  }
}

/** Fetch a user's profile from Firestore. Falls back to null silently. */
async function fetchProfile(uid: string): Promise<{ username: string | null; profileImageUrl: string | null; gender: string | null } | null> {
  try {
    const snap = await getDoc(doc(firestore, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      username: data?.username ?? null,
      profileImageUrl: resolveAvatarUrl(data),
      gender: data?.gender ?? null,
    };
  } catch {
    return null;
  }
}

export const useChatStore = create<ChatState>((set, get) => ({
  isConnected: false,
  isMatched: false,
  partnerName: null,
  partnerId: null,
  partnerTyping: false,
  partnerOnline: true,
  messages: [],
  currentChatId: null,
  userId: null,

  connect: (userId: string) => {
    if (get().isConnected) return;

    const userStatusRef = ref(database, `status/${userId}`);
    const connectedRef = ref(database, '.info/connected');

    onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        // Register the disconnect cleanup and write the online status BEFORE flipping
        // isConnected — joinQueue() fires the instant isConnected is true, and the
        // matchmaker checks status/{uid} the moment it sees a new queue entry. Setting
        // isConnected first (status write still in flight) let the matchmaker find no
        // status yet and purge a perfectly-connected user from the queue as "offline".
        onDisconnect(userStatusRef).remove();
        firebaseSet(userStatusRef, { state: 'online', last_changed: serverTimestamp() }).then(() => {
          set({ isConnected: true, userId });
        });
      } else {
        set({ isConnected: false });
      }
    });

    // Auto-clear stale currentMatch if the connection drops without a clean skip
    const currentMatchRef = ref(database, `users/${userId}/currentMatch`);
    onDisconnect(currentMatchRef).remove();

    // Heartbeat: keep last_changed fresh so the matchmaker can detect stale ghost entries.
    // Without this, a user who cleared browser data leaves a stale "online" entry that
    // blocks real matches for up to STALE_THRESHOLD_MS in the matchmaker.
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      if (get().isConnected && get().userId) {
        firebaseSet(ref(database, `status/${get().userId}`), {
          state: 'online',
          last_changed: serverTimestamp(),
        });
      }
    }, HEARTBEAT_INTERVAL_MS);

    const matchRef = currentMatchRef;
    onValue(matchRef, async (snapshot) => {
      const matchData = snapshot.val();
      if (matchData && matchData.chatId) {
        // Clean up any stale listeners from a previous match before registering new ones.
        // Use currentChatId from state — may already be null if skipChat ran first,
        // so also clean up by any stored ref in case skipChat did not.
        const prevChatId = get().currentChatId;
        const prevPartnerId = get().partnerId;
        if (prevChatId) offChatListeners(prevChatId, prevPartnerId);

        activeMatchHistoryId = useMatchHistoryStore.getState().recordMatch(userId, {
          partnerId: matchData.partnerId,
          username: matchData.partnerName || 'Stranger',
          profileImageUrl: null,
          gender: 'others',
        });

        set({
          isMatched: true,
          partnerName: matchData.partnerName || 'Stranger',
          partnerId: matchData.partnerId || null,
          currentChatId: matchData.chatId,
          messages: [{
            id: Date.now().toString(),
            text: `you're connected with ${matchData.partnerName || 'Stranger'}`,
            from: 'system',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            timestamp: Date.now(),
          }]
        });

        // Resolve real partner profile from Firestore, update name, and record a
        // lightweight match-history entry (no messages — just who/when).
        if (matchData.partnerId) {
          fetchProfile(matchData.partnerId).then(profile => {
            const resolvedName = profile?.username || matchData.partnerName || 'Stranger';
            if (get().partnerId === matchData.partnerId) {
              set({ partnerName: resolvedName });
            }
            if (matchData.chatId !== prevChatId && activeMatchHistoryId) {
              useMatchHistoryStore.getState().saveMessages(userId, activeMatchHistoryId, get().messages);
            }
          });
        }

        const messagesRef = ref(database, `active_chats/${matchData.chatId}/messages`);
        onValue(messagesRef, (msgSnap) => {
          const msgs = msgSnap.val();
          if (msgs) {
            const formattedMessages: ChatMessage[] = Object.keys(msgs).map(key => {
              const m = msgs[key];
              const isFromMe = m.senderId === get().userId;
              return {
                id: key,
                text: m.text || '',
                imageUrl: m.imageUrl,
                videoUrl: m.videoUrl,
                viewOnce: !!m.viewOnce,
                viewed: !!m.viewed,
                publicId: m.publicId || undefined,
                from: isFromMe ? 'user' : 'partner',
                time: m.timestamp
                  ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'Just now',
                timestamp: m.timestamp || Date.now(),
              };
            });
            set((state) => ({
              messages: [
                ...state.messages.filter(m => m.from === 'system'),
                ...formattedMessages
              ].sort((a, b) => a.timestamp - b.timestamp)
            }));
            if (activeMatchHistoryId) {
              useMatchHistoryStore.getState().saveMessages(userId, activeMatchHistoryId, get().messages);
            }
          }
        });

        const typingRef = ref(database, `active_chats/${matchData.chatId}/typing/${matchData.partnerId}`);
        onValue(typingRef, (typingSnap) => {
          set({ partnerTyping: !!typingSnap.val() });
        });

        // Track partner online/offline status
        const partnerStatusRef = ref(database, `status/${matchData.partnerId}`);
        onValue(partnerStatusRef, (statusSnap) => {
          const status = statusSnap.val();
          const isOnline = status?.state === 'online';
          const wasOnline = get().partnerOnline;
          set({ partnerOnline: isOnline });
          if (get().isMatched) {
            if (wasOnline && !isOnline) {
              get().addMessage({ text: `${get().partnerName || 'Stranger'} has gone offline`, from: 'system' });
            } else if (!wasOnline && isOnline) {
              get().addMessage({ text: `${get().partnerName || 'Stranger'} is back online`, from: 'system' });
            }
          }
        });
      } else {
        // Match was cleared by backend (partner skipped, or backend cleanup)
        const prevChatId = get().currentChatId;
        const prevPartnerId = get().partnerId;
        if (prevChatId) {
          // A browser disconnect clears both currentMatch and status. Keep the
          // chat visible as offline; an online partner means they intentionally skipped.
          const partnerStatus = prevPartnerId
            ? (await firebaseGet(ref(database, `status/${prevPartnerId}`))).val()
            : null;
          if (prevPartnerId && partnerStatus?.state !== 'online') {
            if (activeMatchHistoryId) {
              useMatchHistoryStore.getState().setStatus(userId, activeMatchHistoryId, 'partner_disconnected');
            }
            set({ partnerOnline: false });
            if (!get().messages.some(message => message.text.includes('has gone offline'))) {
              get().addMessage({ text: `${get().partnerName || 'Stranger'} has gone offline`, from: 'system' });
            }
            return;
          }

          offChatListeners(prevChatId, prevPartnerId);
          get().addMessage({ text: `${get().partnerName || 'Stranger'} skipped this chat`, from: 'system' });
          if (activeMatchHistoryId) {
            useMatchHistoryStore.getState().setStatus(userId, activeMatchHistoryId, 'partner_skipped');
            useMatchHistoryStore.getState().saveMessages(userId, activeMatchHistoryId, get().messages);
            activeMatchHistoryId = null;
          }
          const publicIds = get().messages.map(m => m.publicId).filter(Boolean) as string[];
          cleanupRandomChatMedia(publicIds);
          set({
            isMatched: false,
            partnerName: null,
            partnerId: null,
            currentChatId: null,
            partnerTyping: false,
            partnerOnline: true
          });
        }
      }
    });
  },

  disconnect: () => {
    const { userId, currentChatId, partnerId } = get();
    if (userId) {
      // Stop heartbeat
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }

      // Remove any pending queue entry
      if (activeQueueEntryRef) {
        remove(activeQueueEntryRef).catch(() => {});
        activeQueueEntryRef = null;
      }

      off(ref(database, '.info/connected'));
      off(ref(database, `users/${userId}/currentMatch`));
      if (currentChatId) offChatListeners(currentChatId, partnerId);

      if (activeMatchHistoryId) {
        useMatchHistoryStore.getState().setStatus(userId, activeMatchHistoryId, 'you_disconnected');
        useMatchHistoryStore.getState().saveMessages(userId, activeMatchHistoryId, get().messages);
        activeMatchHistoryId = null;
      }

      const statusRef = ref(database, `status/${userId}`);
      remove(statusRef).catch(err => console.error('Error removing user status:', err));

      set({ isConnected: false, isMatched: false, partnerName: null, partnerId: null, messages: [], currentChatId: null, userId: null, partnerOnline: true });
    }
  },

  joinQueue: (params) => {
    const { isConnected, userId } = get();
    const activeUserId = params.userId || userId;
    if (isConnected && activeUserId) {
      // Remove any previous queue entry BEFORE pushing a new one.
      // Without this, a user who presses START multiple times ends up with duplicate entries,
      // which the matchmaker can pair together — causing a self-match.
      if (activeQueueEntryRef) {
        remove(activeQueueEntryRef).catch(() => {});
        activeQueueEntryRef = null;
      }

      set({ isMatched: false, messages: [], partnerName: null, currentChatId: null });

      // One queue slot per user (keyed by uid): re-joining overwrites instead of
      // duplicating, and the security rules only let a user touch their own slot.
      const newQueueEntry = ref(database, `queues/waiting/${activeUserId}`);
      activeQueueEntryRef = newQueueEntry;
      firebaseSet(newQueueEntry, { ...params, userId: activeUserId, timestamp: serverTimestamp() });
      onDisconnect(newQueueEntry).remove();
    }
  },

  // Cancel a pending search before a match is found. Without this, a cancelled
  // search leaves the queue entry in place and the matchmaker can still pair the
  // user later, silently dropping them into an unwanted chat.
  leaveQueue: () => {
    if (activeQueueEntryRef) {
      remove(activeQueueEntryRef).catch(() => {});
      activeQueueEntryRef = null;
    }
  },

  sendMessage: (text: string, imageUrl?: string, videoUrl?: string, viewOnce?: boolean, publicId?: string) => {
    const { currentChatId, userId } = get();
    if (currentChatId && userId && (text.trim() || imageUrl || videoUrl)) {
      push(ref(database, `active_chats/${currentChatId}/messages`), {
        text: text.slice(0, MAX_MESSAGE_LENGTH),
        imageUrl: imageUrl || null,
        videoUrl: videoUrl || null,
        senderId: userId,
        timestamp: serverTimestamp(),
        viewOnce: !!(viewOnce && (imageUrl || videoUrl)),
        viewed: false,
        publicId: publicId || null,
      });
    }
  },

  markMessageViewed: (messageId: string) => {
    const { currentChatId } = get();
    if (currentChatId) {
      firebaseUpdate(ref(database, `active_chats/${currentChatId}/messages/${messageId}`), {
        imageUrl: null,
        videoUrl: null,
        viewed: true,
      });
    }
  },

  setTyping: (isTyping: boolean) => {
    const { currentChatId, userId } = get();
    if (currentChatId && userId) {
      const typingRef = ref(database, `active_chats/${currentChatId}/typing/${userId}`);
      if (isTyping) {
        firebaseSet(typingRef, true);
        onDisconnect(typingRef).remove();
      } else {
        remove(typingRef);
      }
    }
  },

  skipChat: () => {
    const { currentChatId, userId, partnerId } = get();
    if (currentChatId && userId) {
      // Clear queue entry tracker — the user is no longer in the queue at this point
      activeQueueEntryRef = null;

      // Remove own typing indicator before disconnecting
      remove(ref(database, `active_chats/${currentChatId}/typing/${userId}`)).catch(() => {});

      // Detach all listeners NOW using the current IDs — before we null them in state.
      // This is critical: if we null currentChatId first, the match listener's else-branch
      // can't find prevChatId and the old message listener leaks into the next chat.
      offChatListeners(currentChatId, partnerId);

      // Notify backend
      firebaseSet(push(ref(database, 'queues/skips')), {
        chatId: currentChatId,
        userId,
        timestamp: serverTimestamp()
      });

      const publicIds = get().messages.map(m => m.publicId).filter(Boolean) as string[];
      get().addMessage({ text: 'You skipped this chat', from: 'system' });
      if (activeMatchHistoryId) {
        useMatchHistoryStore.getState().setStatus(userId, activeMatchHistoryId, 'you_skipped');
        useMatchHistoryStore.getState().saveMessages(userId, activeMatchHistoryId, get().messages);
        activeMatchHistoryId = null;
      }
      cleanupRandomChatMedia(publicIds);

      set({ isMatched: false, partnerName: null, partnerTyping: false, currentChatId: null, partnerId: null, partnerOnline: true });
    }
  },

  addMessage: (msg) => {
    const now = Date.now();
    const newMessage: ChatMessage = {
      ...msg,
      id: now.toString() + Math.random().toString(36).substring(7),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: now,
    };
    set((state) => ({ messages: [...state.messages, newMessage] }));
  },

  clearChat: () => {
    set({ messages: [], isMatched: false, partnerName: null, partnerTyping: false, currentChatId: null, partnerOnline: true });
  }
}));
