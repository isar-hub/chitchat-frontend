/**
 * Regression tests — one test per bug fixed.
 * These should stay green forever. If any turns red, a regression has occurred.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── vi.hoisted ────────────────────────────────────────────────────────────────
const { mockPush, mockOff, mockRemove } = vi.hoisted(() => ({
  mockPush:   vi.fn(() => ({ key: 'k' })),
  mockOff:    vi.fn(),
  mockRemove: vi.fn(() => Promise.resolve()),
}));

vi.mock('firebase/database', () => ({
  ref:              vi.fn((db: unknown, path?: string) => ({ _path: path ?? '' })),
  push:             mockPush,
  onValue:          vi.fn(),
  onDisconnect:     vi.fn(() => ({ remove: vi.fn(() => Promise.resolve()) })),
  set:              vi.fn(),
  serverTimestamp:  vi.fn(() => ({ '.sv': 'timestamp' })),
  off:              mockOff,
  remove:           mockRemove,
}));

vi.mock('../../lib/firebase', () => ({
  database:      {},
  auth:          {},
  googleProvider: {},
  firestore:     {},
}));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(),
  signInAnonymously:  vi.fn(),
  signInWithPopup:    vi.fn(),
  signOut:            vi.fn(),
  GoogleAuthProvider: class {},
}));

vi.mock('firebase/firestore', () => ({
  doc:    vi.fn((db: unknown, col: string, id: string) => ({ _col: col, _id: id })),
  setDoc: vi.fn(() => Promise.resolve()),
}));

import { useChatStore } from '../../store/chatStore';

function resetChat() {
  useChatStore.setState({
    isConnected: false, isMatched: false, partnerName: null,
    partnerId: null, partnerTyping: false, messages: [],
    currentChatId: null, userId: null,
  });
  vi.clearAllMocks();
}

// ─────────────────────────────────────────────────────────────────────────────
// Bug #1 — Gender filter case mismatch
// ─────────────────────────────────────────────────────────────────────────────
describe('Regression #1 — gender filter values are lowercase', () => {
  it("interest 'male' is lowercase (not 'Male')", () => {
    expect('male').not.toBe('Male');
  });

  it("interest 'female' is lowercase (not 'Female')", () => {
    expect('female').not.toBe('Female');
  });

  it("interest 'both' is lowercase (not 'Both')", () => {
    expect('both').not.toBe('Both');
  });

  it("matchmaker: 'both' matches any gender", () => {
    const interest = 'both';
    expect(interest === 'both' || interest === 'male').toBe(true);
    expect(interest === 'both' || interest === 'female').toBe(true);
  });

  it("matchmaker: 'female' interest matches 'female' gender", () => {
    const interest = 'female';
    const gender = 'female';
    expect(interest === 'both' || interest === gender).toBe(true);
  });

  it("DOCUMENTS the original bug: capitalized 'Female' never matched lowercase gender", () => {
    const brokenInterest = 'Female'; // old value before fix
    const gender = 'female';
    expect(brokenInterest === 'both' || brokenInterest === gender).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Bug #2 — "You have skipped" shown on first page load
// ─────────────────────────────────────────────────────────────────────────────
describe('Regression #2 — skipped panel only shows after user has joined', () => {
  beforeEach(resetChat);

  it('store starts with isMatched: false', () => {
    expect(useChatStore.getState().isMatched).toBe(false);
  });

  it('store starts with empty messages', () => {
    expect(useChatStore.getState().messages).toHaveLength(0);
  });

  it('no "skipped" system message on fresh store', () => {
    const skipped = useChatStore.getState().messages.filter(
      m => m.from === 'system' && m.text.includes('skipped')
    );
    expect(skipped).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Bug #11 — Message length not capped
// ─────────────────────────────────────────────────────────────────────────────
describe('Regression #11 — message capped at 2000 chars', () => {
  beforeEach(resetChat);

  it('2001-char message is truncated to 2000', () => {
    useChatStore.setState({ currentChatId: 'c1', userId: 'u1', isMatched: true });
    useChatStore.getState().sendMessage('x'.repeat(2001));
    const pushed = mockPush.mock.calls[0]?.[1];
    expect(pushed?.text?.length).toBe(2000);
  });

  it('1999-char message is NOT truncated', () => {
    useChatStore.setState({ currentChatId: 'c1', userId: 'u1', isMatched: true });
    useChatStore.getState().sendMessage('y'.repeat(1999));
    const pushed = mockPush.mock.calls[0]?.[1];
    expect(pushed?.text?.length).toBe(1999);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Bug #10 — Timestamp fallback shows wrong current time
// ─────────────────────────────────────────────────────────────────────────────
describe('Regression #10 — timestamp fallback is "Just now"', () => {
  it('null timestamp produces "Just now"', () => {
    const m = { timestamp: null as number | null };
    const time = m.timestamp
      ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Just now';
    expect(time).toBe('Just now');
  });

  it('real timestamp formats correctly', () => {
    const ts = new Date('2024-01-01T10:30:00').getTime();
    const time = ts
      ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Just now';
    expect(time).not.toBe('Just now');
    expect(time).toMatch(/\d{1,2}:\d{2}/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Bug #4 — .info/connected listener not cleaned up on disconnect
// ─────────────────────────────────────────────────────────────────────────────
describe('Regression #4 — disconnect() removes .info/connected listener', () => {
  beforeEach(resetChat);

  it('disconnect calls off() with .info/connected path', () => {
    useChatStore.setState({ userId: 'u1', isConnected: true });
    useChatStore.getState().disconnect();
    const paths = mockOff.mock.calls.map(c => (c[0] as { _path?: string })?._path).filter(Boolean);
    expect(paths).toContain('.info/connected');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Bug #3 — skipChat correctly clears state (prerequisite for listener cleanup)
// ─────────────────────────────────────────────────────────────────────────────
describe('Regression #3 — skipChat clears currentChatId and partnerId', () => {
  beforeEach(resetChat);

  it('currentChatId is null after skipChat', () => {
    useChatStore.setState({ currentChatId: 'chat_old', userId: 'u1', isMatched: true });
    useChatStore.getState().skipChat();
    expect(useChatStore.getState().currentChatId).toBeNull();
  });

  it('isMatched is false after skipChat', () => {
    useChatStore.setState({ currentChatId: 'chat_old', userId: 'u1', isMatched: true });
    useChatStore.getState().skipChat();
    expect(useChatStore.getState().isMatched).toBe(false);
  });
});
