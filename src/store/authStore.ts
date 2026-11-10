import { create } from "zustand";
import {
  signInWithPopup,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth, googleProvider, firestore } from "../lib/firebase";
import { doc, setDoc, getDoc, deleteField } from "firebase/firestore";
import { generateUniqueUsername } from "../lib/usernameGenerator";
import { randomPresetAvatar } from "../lib/avatars";

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  myGender: string | null;
  signInWithGoogle: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  setMyGender: (gender: string) => void;
}

const syncProfile = async (user: User, gender: string | null) => {
  try {
    const userRef = doc(firestore, 'users', user.uid);
    const snap = await getDoc(userRef);
    const existing = snap.exists() ? snap.data() : null;

    const username = existing?.username || user.displayName || await generateUniqueUsername();

    await setDoc(userRef, {
      id: user.uid,
      // Profiles are readable by every signed-in user, so the email must not live here.
      email: deleteField(),
      gender: existing?.gender || gender || 'others',
      username,
      profileImageUrl: existing?.profileImageUrl ?? user.photoURL ?? null,
      presetAvatarUrl: existing?.presetAvatarUrl ?? randomPresetAvatar(),
      allowFriendRequests: existing?.allowFriendRequests ?? true,
      interestsEnabled: existing?.interestsEnabled ?? true,
    }, { merge: true });
  } catch (error) {
    console.error('Failed to sync profile with Firestore', error);
  }
};

export const useAuthStore = create<AuthState>((set, get) => {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // Restore myGender from Firestore when user is already authenticated (e.g. page refresh).
      // Only fetch if the store doesn't already have it (avoids a redundant read on fresh sign-in).
      if (!get().myGender) {
        try {
          const snap = await getDoc(doc(firestore, 'users', user.uid));
          if (snap.exists()) {
            const storedGender = snap.data()?.gender;
            if (storedGender) set({ myGender: storedGender });
          }
        } catch {
          // Non-critical — Chat will still work, gender just falls back to 'others'
        }
      }
    }
    set({ user, loading: false, initialized: true });
  });

  return {
    user: null,
    loading: true,
    initialized: false,
    myGender: null,

    setMyGender: (gender: string) => set({ myGender: gender }),

    signInWithGoogle: async () => {
      try {
        set({ loading: true });
        const cred = await signInWithPopup(auth, googleProvider);
        await syncProfile(cred.user, get().myGender);
        // loading: false is set by onAuthStateChanged
      } catch (error) {
        console.error("Google sign-in error:", error);
        set({ loading: false });
        throw error;
      }
    },

    continueAsGuest: async () => {
      try {
        set({ loading: true });
        const cred = await signInAnonymously(auth);
        await syncProfile(cred.user, get().myGender);
        // loading: false is set by onAuthStateChanged
      } catch (error) {
        console.error("Guest sign-in error:", error);
        set({ loading: false });
        throw error;
      }
    },

    logout: async () => {
      try {
        await signOut(auth);
        // Route guard (RedirectIfAuthed) handles navigation after user becomes null
      } catch (error) {
        console.error("Sign out error:", error);
      }
    },
  };
});
