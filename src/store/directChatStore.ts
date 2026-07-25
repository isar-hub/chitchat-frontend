import { create } from 'zustand';
import { database } from '../lib/firebase';
import { ref, push, onValue, onDisconnect, set as firebaseSet, update as firebaseUpdate, serverTimestamp, off, remove } from 'firebase/database';
import { MAX_MESSAGE_LENGTH } from './chatStore';

export interface DirectMessage {
  id: string;
  text: string;
  imageUrl?: string;
  videoUrl?: string;
  viewOnce?: boolean;
  viewed?: boolean;
  from: 'user' | 'partner';
  time: string;
  timestamp: number;
}

interface DirectChatState {
  pairId: string | null;
  friendId: string | null;
  myUid: string | null;
  messages: DirectMessage[];
  partnerTyping: boolean;

  openDirectChat: (myUid: string, friendUid: string) => void;
  sendDirectMessage: (text: string, imageUrl?: string, videoUrl?: string, viewOnce?: boolean) => void;
  markMessageViewed: (messageId: string) => void;
  setTyping: (isTyping: boolean) => void;
  closeDirectChat: () => void;
}

function computePairId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export const useDirectChatStore = create<DirectChatState>((set, get) => ({
  pairId: null,
  friendId: null,
  myUid: null,
  messages: [],
  partnerTyping: false,

  openDirectChat: (myUid: string, friendUid: string) => {
    const pairId = computePairId(myUid, friendUid);
    set({ pairId, friendId: friendUid, myUid, messages: [], partnerTyping: false });

    // Register self as a participant — grants read/write access to messages/typing under the rules.
    firebaseSet(ref(database, `direct_chats/${pairId}/participants/${myUid}`), true);

    const messagesRef = ref(database, `direct_chats/${pairId}/messages`);
    onValue(messagesRef, snap => {
      const data = snap.val();
      const msgs: DirectMessage[] = data
        ? Object.keys(data).map(key => {
            const m = data[key];
            return {
              id: key,
              text: m.text || '',
              imageUrl: m.imageUrl || undefined,
              videoUrl: m.videoUrl || undefined,
              viewOnce: !!m.viewOnce,
              viewed: !!m.viewed,
              from: (m.senderId === myUid ? 'user' : 'partner') as 'user' | 'partner',
              time: m.timestamp
                ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : 'Just now',
              timestamp: m.timestamp || Date.now(),
            };
          }).sort((a, b) => a.timestamp - b.timestamp)
        : [];
      set({ messages: msgs });
    });

    const typingRef = ref(database, `direct_chats/${pairId}/typing/${friendUid}`);
    onValue(typingRef, snap => {
      set({ partnerTyping: !!snap.val() });
    });
  },

  sendDirectMessage: (text: string, imageUrl?: string, videoUrl?: string, viewOnce?: boolean) => {
    const { pairId, myUid } = get();
    if (pairId && myUid && (text.trim() || imageUrl || videoUrl)) {
      push(ref(database, `direct_chats/${pairId}/messages`), {
        text: text.slice(0, MAX_MESSAGE_LENGTH),
        imageUrl: imageUrl || null,
        videoUrl: videoUrl || null,
        senderId: myUid,
        timestamp: serverTimestamp(),
        viewOnce: !!(viewOnce && (imageUrl || videoUrl)),
        viewed: false,
      });
    }
  },

  markMessageViewed: (messageId: string) => {
    const { pairId } = get();
    if (pairId) {
      firebaseUpdate(ref(database, `direct_chats/${pairId}/messages/${messageId}`), {
        imageUrl: null,
        videoUrl: null,
        viewed: true,
      });
    }
  },

  setTyping: (isTyping: boolean) => {
    const { pairId, myUid } = get();
    if (pairId && myUid) {
      const typingRef = ref(database, `direct_chats/${pairId}/typing/${myUid}`);
      if (isTyping) {
        firebaseSet(typingRef, true);
        onDisconnect(typingRef).remove();
      } else {
        remove(typingRef);
      }
    }
  },

  closeDirectChat: () => {
    const { pairId, friendId, myUid } = get();
    if (pairId) {
      off(ref(database, `direct_chats/${pairId}/messages`));
      if (friendId) off(ref(database, `direct_chats/${pairId}/typing/${friendId}`));
      if (myUid) remove(ref(database, `direct_chats/${pairId}/typing/${myUid}`)).catch(() => {});
    }
    set({ pairId: null, friendId: null, myUid: null, messages: [], partnerTyping: false });
  },
}));
