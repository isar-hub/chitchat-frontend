import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── vi.hoisted: variables available before vi.mock hoisting ───────────────────
const {
  mockPush,
  mockSet,
  mockRemove,
  mockOff,
  mockOnValue,
  mockOnDisconnect,
  mockRef,
} = vi.hoisted(() => ({
  mockPush:        vi.fn(() => ({ key: 'mock-push-key' })),
  mockSet:         vi.fn(() => Promise.resolve()),
  mockRemove:      vi.fn(() => Promise.resolve()),
  mockOff:         vi.fn(),
  mockOnValue:     vi.fn(),
  mockOnDisconnect:vi.fn(() => ({ remove: vi.fn(() => Promise.resolve()) })),
  mockRef:         vi.fn((db: unknown, path?: string) => ({ _path: path ?? '' })),
}));

vi.mock('firebase/database', () => ({
  ref:           mockRef,
  push:          mockPush,
  onValue:       mockOnValue,
  onDisconnect:  mockOnDisconnect,
  set:           mockSet,
  serverTimestamp: vi.fn(() => ({ '.sv': 'timestamp' })),
  off:           mockOff,
  remove:        mockRemove,
}));

vi.mock('../../lib/firebase', () => ({
  database: { _mock: true },
}));

import { useChatStore } from '../../store/chatStore';

function resetStore() {
  useChatStore.setState({
    isConnected: false,
    isMatched: false,
    partnerName: null,
    partnerId: null,
    partnerTyping: false,
    messages: [],
    currentChatId: null,
    userId: null,
  });
}

// ── sendMessage ───────────────────────────────────────────────────────────────

describe('chatStore — sendMessage', () => {
  beforeEach(() => { resetStore(); vi.clearAllMocks(); });

  it('does nothing when no active chat', () => {
    useChatStore.getState().sendMessage('hello');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('does nothing when text is empty and no media', () => {
    useChatStore.setState({ currentChatId: 'chat_1', userId: 'user_1', isMatched: true });
    useChatStore.getState().sendMessage('   ');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('sends message when matched and text is provided', () => {
    useChatStore.setState({ currentChatId: 'chat_1', userId: 'user_1', isMatched: true });
    useChatStore.getState().sendMessage('hello world');
    expect(mockPush).toHaveBeenCalledOnce();
  });

  it('sends when no text but imageUrl provided', () => {
    useChatStore.setState({ currentChatId: 'chat_1', userId: 'user_1', isMatched: true });
    useChatStore.getState().sendMessage('', 'https://example.com/img.jpg');
    expect(mockPush).toHaveBeenCalledOnce();
  });

  it('truncates text longer than 2000 characters', () => {
    useChatStore.setState({ currentChatId: 'chat_1', userId: 'user_1', isMatched: true });
    useChatStore.getState().sendMessage('a'.repeat(3000));
    const pushed = mockPush.mock.calls[0][1];
    expect(pushed.text.length).toBe(2000);
  });

  it('sends full text when exactly 2000 characters', () => {
    useChatStore.setState({ currentChatId: 'chat_1', userId: 'user_1', isMatched: true });
    useChatStore.getState().sendMessage('b'.repeat(2000));
    const pushed = mockPush.mock.calls[0][1];
    expect(pushed.text.length).toBe(2000);
  });

  it('includes correct senderId in pushed data', () => {
    useChatStore.setState({ currentChatId: 'chat_1', userId: 'uid_abc', isMatched: true });
    useChatStore.getState().sendMessage('test');
    const pushed = mockPush.mock.calls[0][1];
    expect(pushed.senderId).toBe('uid_abc');
  });
});

// ── skipChat ──────────────────────────────────────────────────────────────────

describe('chatStore — skipChat', () => {
  beforeEach(() => { resetStore(); vi.clearAllMocks(); });

  it('does nothing when no active chat', () => {
    useChatStore.getState().skipChat();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('pushes to queues/skips with correct chatId and userId', () => {
    useChatStore.setState({ currentChatId: 'chat_42', userId: 'user_x', isMatched: true });
    useChatStore.getState().skipChat();
    // skipChat uses push() to get a ref then set() for the data
    const setData = mockSet.mock.calls[0][1];
    expect(setData.chatId).toBe('chat_42');
    expect(setData.userId).toBe('user_x');
  });

  it('clears isMatched, partnerName, and currentChatId after skip', () => {
    useChatStore.setState({ currentChatId: 'chat_42', userId: 'user_x', isMatched: true, partnerName: 'Stranger' });
    useChatStore.getState().skipChat();
    const state = useChatStore.getState();
    expect(state.isMatched).toBe(false);
    expect(state.partnerName).toBeNull();
    expect(state.currentChatId).toBeNull();
  });

  it('adds a system message after skipping', () => {
    useChatStore.setState({ currentChatId: 'chat_42', userId: 'user_x', isMatched: true, messages: [] });
    useChatStore.getState().skipChat();
    const msgs = useChatStore.getState().messages;
    expect(msgs.some(m => m.from === 'system' && m.text.includes('skipped'))).toBe(true);
  });
});

// ── joinQueue ─────────────────────────────────────────────────────────────────

describe('chatStore — joinQueue', () => {
  beforeEach(() => { resetStore(); vi.clearAllMocks(); });

  it('does nothing when not connected', () => {
    useChatStore.setState({ isConnected: false, userId: 'user_1' });
    useChatStore.getState().joinQueue({ gender: 'male', interest: 'both', vibes: [], userId: 'user_1' });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('resets match state before joining', () => {
    useChatStore.setState({
      isConnected: true, userId: 'user_1', isMatched: true,
      messages: [{ id: '1', text: 'hi', from: 'user', time: '10:00' }],
      partnerName: 'Bob', currentChatId: 'old_chat',
    });
    useChatStore.getState().joinQueue({ gender: 'female', interest: 'both', vibes: [], userId: 'user_1' });
    const state = useChatStore.getState();
    expect(state.isMatched).toBe(false);
    expect(state.messages).toHaveLength(0);
    expect(state.partnerName).toBeNull();
  });
});

// ── addMessage ────────────────────────────────────────────────────────────────

describe('chatStore — addMessage', () => {
  beforeEach(() => resetStore());

  it('adds message with id and time', () => {
    useChatStore.getState().addMessage({ text: 'hello', from: 'user' });
    const msgs = useChatStore.getState().messages;
    expect(msgs).toHaveLength(1);
    expect(msgs[0].id).toBeTruthy();
    expect(msgs[0].time).toBeTruthy();
    expect(msgs[0].text).toBe('hello');
  });

  it('appends messages in order', () => {
    useChatStore.getState().addMessage({ text: 'first', from: 'user' });
    useChatStore.getState().addMessage({ text: 'second', from: 'partner' });
    const msgs = useChatStore.getState().messages;
    expect(msgs[0].text).toBe('first');
    expect(msgs[1].text).toBe('second');
  });
});

// ── clearChat ─────────────────────────────────────────────────────────────────

describe('chatStore — clearChat', () => {
  beforeEach(() => resetStore());

  it('clears all chat state', () => {
    useChatStore.setState({
      messages: [{ id: '1', text: 'hi', from: 'user', time: '10:00' }],
      isMatched: true, partnerName: 'Alice', partnerTyping: true, currentChatId: 'chat_1',
    });
    useChatStore.getState().clearChat();
    const state = useChatStore.getState();
    expect(state.messages).toHaveLength(0);
    expect(state.isMatched).toBe(false);
    expect(state.partnerName).toBeNull();
    expect(state.partnerTyping).toBe(false);
    expect(state.currentChatId).toBeNull();
  });
});

// ── disconnect ────────────────────────────────────────────────────────────────

describe('chatStore — disconnect', () => {
  beforeEach(() => { resetStore(); vi.clearAllMocks(); });

  it('calls off() on .info/connected to clean up presence listener', () => {
    useChatStore.setState({ userId: 'user_1', isConnected: true });
    useChatStore.getState().disconnect();
    const offPaths = mockOff.mock.calls.map(call => (call[0] as { _path?: string })?._path).filter(Boolean);
    expect(offPaths).toContain('.info/connected');
  });

  it('calls off() on currentMatch listener', () => {
    useChatStore.setState({ userId: 'user_1', isConnected: true });
    useChatStore.getState().disconnect();
    const offPaths = mockOff.mock.calls.map(call => (call[0] as { _path?: string })?._path).filter(Boolean);
    expect(offPaths.some((p: string) => p.includes('currentMatch'))).toBe(true);
  });

  it('resets all state to defaults', () => {
    useChatStore.setState({ userId: 'user_1', isConnected: true, isMatched: true, partnerName: 'Bob', currentChatId: 'chat_1' });
    useChatStore.getState().disconnect();
    const state = useChatStore.getState();
    expect(state.userId).toBeNull();
    expect(state.isConnected).toBe(false);
    expect(state.isMatched).toBe(false);
    expect(state.partnerName).toBeNull();
  });

  it('does nothing when userId is null', () => {
    useChatStore.setState({ userId: null });
    useChatStore.getState().disconnect();
    expect(mockOff).not.toHaveBeenCalled();
  });
});
