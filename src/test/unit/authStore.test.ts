import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── vi.hoisted: variables available before vi.mock hoisting ───────────────────
const { mockSetDoc, mockDoc, mockGetDoc, mockOnAuthStateChanged, mockSignInWithPopup, mockSignInAnonymously, mockSignOut } =
  vi.hoisted(() => ({
    mockSetDoc:             vi.fn(() => Promise.resolve()),
    mockDoc:                vi.fn((db: unknown, col: string, id: string) => ({ _col: col, _id: id })),
    mockGetDoc:             vi.fn(() => Promise.resolve({ exists: () => false, data: () => null })),
    mockOnAuthStateChanged: vi.fn(),
    mockSignInWithPopup:    vi.fn(),
    mockSignInAnonymously:  vi.fn(),
    mockSignOut:            vi.fn(),
  }));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: mockOnAuthStateChanged,
  signInWithPopup:    mockSignInWithPopup,
  signInAnonymously:  mockSignInAnonymously,
  signOut:            mockSignOut,
  GoogleAuthProvider: class {},
}));

vi.mock('firebase/firestore', () => ({
  doc:    mockDoc,
  setDoc: mockSetDoc,
  getDoc: mockGetDoc,
  deleteField: () => '__deleteField__',
}));

vi.mock('../../lib/firebase', () => ({
  auth:          { _mock: true },
  googleProvider: {},
  firestore:     { _mock: true },
}));

vi.mock('../../lib/usernameGenerator', () => ({
  generateUniqueUsername: vi.fn(() => Promise.resolve('MockGuestName')),
}));

import { useAuthStore } from '../../store/authStore';

function resetStore() {
  useAuthStore.setState({ user: null, loading: false, initialized: true, myGender: null });
}

// ── setMyGender ───────────────────────────────────────────────────────────────

describe('authStore — setMyGender', () => {
  beforeEach(() => resetStore());

  it('updates myGender in state', () => {
    useAuthStore.getState().setMyGender('female');
    expect(useAuthStore.getState().myGender).toBe('female');
  });

  it('can be set to any value', () => {
    useAuthStore.getState().setMyGender('others');
    expect(useAuthStore.getState().myGender).toBe('others');
  });
});

// ── continueAsGuest ───────────────────────────────────────────────────────────

describe('authStore — continueAsGuest', () => {
  beforeEach(() => { resetStore(); vi.clearAllMocks(); });

  it('calls signInAnonymously', async () => {
    mockSignInAnonymously.mockResolvedValue({ user: { uid: 'anon_1', email: null, displayName: null, photoURL: null } });
    await useAuthStore.getState().continueAsGuest();
    expect(mockSignInAnonymously).toHaveBeenCalledOnce();
  });

  it('syncs profile to Firestore with correct uid', async () => {
    const mockUser = { uid: 'anon_abc', email: null, displayName: null, photoURL: null };
    mockSignInAnonymously.mockResolvedValue({ user: mockUser });
    await useAuthStore.getState().continueAsGuest();
    expect(mockSetDoc).toHaveBeenCalledOnce();
    expect(mockDoc.mock.calls[0][2]).toBe('anon_abc');
    expect(mockDoc.mock.calls[0][1]).toBe('users');
  });

  it('writes gender from store into Firestore profile', async () => {
    const mockUser = { uid: 'anon_abc', email: null, displayName: null, photoURL: null };
    mockSignInAnonymously.mockResolvedValue({ user: mockUser });
    useAuthStore.setState({ myGender: 'male' });
    await useAuthStore.getState().continueAsGuest();
    const profileData = mockSetDoc.mock.calls[0][1];
    expect(profileData.gender).toBe('male');
  });

  it('defaults gender to "others" when myGender is null', async () => {
    const mockUser = { uid: 'anon_abc', email: null, displayName: null, photoURL: null };
    mockSignInAnonymously.mockResolvedValue({ user: mockUser });
    useAuthStore.setState({ myGender: null });
    await useAuthStore.getState().continueAsGuest();
    const profileData = mockSetDoc.mock.calls[0][1];
    expect(profileData.gender).toBe('others');
  });

  it('uses { merge: true } to preserve existing Firestore fields', async () => {
    mockSignInAnonymously.mockResolvedValue({ user: { uid: 'u1', email: null, displayName: null, photoURL: null } });
    await useAuthStore.getState().continueAsGuest();
    expect(mockSetDoc.mock.calls[0][2]).toEqual({ merge: true });
  });

  it('does not throw if Firestore sync fails (caught internally)', async () => {
    mockSignInAnonymously.mockResolvedValue({ user: { uid: 'u1', email: null, displayName: null, photoURL: null } });
    mockSetDoc.mockRejectedValue(new Error('Firestore error'));
    await expect(useAuthStore.getState().continueAsGuest()).resolves.toBeUndefined();
  });
});

// ── signInWithGoogle ──────────────────────────────────────────────────────────

describe('authStore — signInWithGoogle', () => {
  beforeEach(() => { resetStore(); vi.clearAllMocks(); });

  it('calls signInWithPopup', async () => {
    mockSignInWithPopup.mockResolvedValue({ user: { uid: 'g1', email: 'a@b.com', displayName: 'Alice', photoURL: null } });
    await useAuthStore.getState().signInWithGoogle();
    expect(mockSignInWithPopup).toHaveBeenCalledOnce();
  });

  it('writes displayName to Firestore and strips email from the public profile', async () => {
    const mockUser = { uid: 'g1', email: 'alice@gmail.com', displayName: 'Alice', photoURL: 'https://photo.url' };
    mockSignInWithPopup.mockResolvedValue({ user: mockUser });
    await useAuthStore.getState().signInWithGoogle();
    const profileData = mockSetDoc.mock.calls[0][1];
    expect(profileData.username).toBe('Alice');
    expect(profileData.email).toBe('__deleteField__');
    expect(profileData.profileImageUrl).toBe('https://photo.url');
  });

  it('sets loading: false and rethrows on popup failure', async () => {
    mockSignInWithPopup.mockRejectedValue(new Error('popup-closed'));
    await expect(useAuthStore.getState().signInWithGoogle()).rejects.toThrow('popup-closed');
    expect(useAuthStore.getState().loading).toBe(false);
  });
});

// ── logout ────────────────────────────────────────────────────────────────────

describe('authStore — logout', () => {
  beforeEach(() => { resetStore(); vi.clearAllMocks(); });

  it('calls signOut', async () => {
    mockSignOut.mockResolvedValue(undefined);
    await useAuthStore.getState().logout();
    expect(mockSignOut).toHaveBeenCalledOnce();
  });

  it('does not throw if signOut fails', async () => {
    mockSignOut.mockRejectedValue(new Error('network error'));
    await expect(useAuthStore.getState().logout()).resolves.toBeUndefined();
  });
});
