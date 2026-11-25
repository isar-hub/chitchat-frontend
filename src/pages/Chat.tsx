import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, MoreVertical, Camera, ArrowUp, ArrowLeft, Crown, X, User, Users, Smile, Mic, UserPlus, Check, Image, RotateCcw } from 'lucide-react';
import { ChatBubble } from '@/components/ui/ChatBubble';
import { ProfileModal } from '@/components/ui/ProfileModal';
import { EmojiPicker } from '@/components/ui/EmojiPicker';
import { MediaPreviewModal } from '@/components/ui/MediaPreviewModal';
import { cn } from '@/lib/utils';
import { useChatStore } from '../store/chatStore';
import { useAuthStore } from '../store/authStore';
import { useFriendStore, type RelationStatus } from '../store/friendStore';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { database, firestore } from '@/lib/firebase';
import { ref, set as firebaseSet, push as firebasePush } from 'firebase/database';
import { doc, getDoc, type DocumentData } from 'firebase/firestore';
import { resolveAvatarUrl } from '@/lib/avatars';
import { getVideoDuration, MAX_VIDEO_DURATION_SECONDS } from '@/lib/media';
import { ReferenceButton, ReferenceModal, ReferenceSwitch } from '@/components/ui/ReferenceComponents';
import { BothGenderIcon } from '@/components/ui/BothGenderIcon';

// ── Sub-components ────────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-end gap-1 px-4 py-3 bg-[#2A1D27] rounded-2xl rounded-bl-sm w-fit mb-2 border border-white/5">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-white/50 block"
          style={{ animation: `typingBounce 1.2s ease-in-out ${i * 0.15}s infinite` }}
        />
      ))}
    </div>
  );
}

type GenderPref = 'male' | 'both' | 'female';

function GenderFilter({ value, onChange }: { value: GenderPref; onChange: (v: GenderPref) => void }) {
  const options: { id: GenderPref; label: string }[] = [
    { id: 'male', label: 'Male' },
    { id: 'both', label: 'Anyone' },
    { id: 'female', label: 'Female' },
  ];
  return (
    <div className="flex gap-2">
      {options.map(o => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            'flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all border',
            value === o.id
              ? 'bg-primary border-primary text-white shadow-sm'
              : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20 hover:text-white'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SearchingScreen({ connectWith, onCancel }: { connectWith: GenderPref; onCancel: () => void }) {
  const label = connectWith === 'both' ? 'anyone' : `a ${connectWith}`;
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-10 px-8 pb-8">
      <div className="relative w-32 h-32 flex items-center justify-center">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="absolute inset-0 rounded-full border border-primary/40 animate-search-ping"
            style={{ animationDelay: `${i * 0.6}s` }}
          />
        ))}
        <div className="w-16 h-16 rounded-full bg-primary/15 border border-primary/40 flex items-center justify-center backdrop-blur-sm">
          <div className="w-8 h-8 rounded-full bg-primary/50 animate-pulse" />
        </div>
      </div>
      <div className="text-center space-y-2">
        <p className="text-white font-bold text-xl tracking-tight">Finding you a match</p>
        <p className="text-white/40 text-sm">Looking for {label} to chat with...</p>
      </div>
      <button
        onClick={onCancel}
        className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 text-white/50 hover:text-white hover:border-white/30 transition-all text-sm font-medium"
      >
        <X size={15} />
        Cancel
      </button>
    </div>
  );
}

function IdleScreen({
  connectWith, onChangeConnect, onStart, wasEnded,
  lastPartnerId, lastPartnerName, onAddFriend, onViewProfile, onReport, relationStatus,
}: {
  connectWith: GenderPref;
  onChangeConnect: (v: GenderPref) => void;
  onStart: () => void;
  wasEnded: boolean;
  lastPartnerId?: string | null;
  lastPartnerName?: string | null;
  onAddFriend?: () => void;
  onViewProfile?: () => void;
  onReport?: () => void;
  relationStatus?: RelationStatus;
}) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-7 px-6 pb-6">
      {wasEnded && (
        <div className="w-full max-w-3xl border-b border-[#9d2858]/60 pb-5 text-center lg:text-left">
          <p className="text-xl font-semibold text-white/85 lg:text-2xl">You have skipped the chat</p>
          <button onClick={onReport} className="mt-3 rounded-lg bg-[#ff5252] px-4 py-2 text-sm font-bold text-white hover:bg-[#ff6262]">⚠ Report</button>
        </div>
      )}
      <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
        <Users size={32} className="text-white/30" />
      </div>

      <div className="text-center space-y-1.5">
        <p className="text-white font-bold text-xl">
          {wasEnded ? 'Ready for another?' : 'Start a chat'}
        </p>
        <p className="text-white/40 text-sm">
          {wasEnded ? 'Find a new person to talk to' : 'You will be matched with a random stranger'}
        </p>
      </div>

      {/* Last partner card — shown after chat ends */}
      {wasEnded && lastPartnerId && (
        <div className="w-full max-w-xs bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-bold text-sm shrink-0">
            {(lastPartnerName || 'S')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-semibold truncate">{lastPartnerName || 'Stranger'}</p>
            <p className="text-white/40 text-xs">Just chatted with</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onViewProfile}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs font-semibold hover:text-white hover:border-white/20 transition-colors"
            >
              Profile
            </button>
            {relationStatus === 'friends' ? (
              <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs font-semibold flex items-center gap-1">
                <UserPlus size={12} />
                Friends
              </span>
            ) : relationStatus === 'outgoing' ? (
              <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs font-semibold flex items-center gap-1">
                <UserPlus size={12} />
                Sent
              </span>
            ) : relationStatus === 'incoming' ? (
              <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs font-semibold flex items-center gap-1">
                <UserPlus size={12} />
                Pending
              </span>
            ) : (
              <button
                onClick={onAddFriend}
                className="px-3 py-1.5 rounded-lg bg-primary/20 border border-primary/30 text-primary text-xs font-semibold hover:bg-primary/30 transition-colors flex items-center gap-1"
              >
                <UserPlus size={12} />
                Add
              </button>
            )}
          </div>
        </div>
      )}

      <div className="w-full max-w-xs space-y-2">
        <p className="text-white/40 text-xs font-semibold uppercase tracking-widest text-center">Connect with</p>
        <GenderFilter value={connectWith} onChange={onChangeConnect} />
      </div>

      <button
        onClick={onStart}
        className="w-full max-w-xs py-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-base tracking-wide transition-all active:scale-[0.98] shadow-glow-primary"
      >
        {wasEnded ? 'Find Next Match' : 'Start Chatting'}
      </button>
    </div>
  );
}

function DesktopChatExperience({ phase, partnerName, partnerTyping, messages, message, onMessageChange, onSend, onSkip, onStart, onCancel, onExit, onReport, interests, interestsEnabled, onInterestsEnabledChange, gender, onGenderChange }: {
  phase: Phase; partnerName: string | null; partnerTyping: boolean; messages: { id: string; text: string; from: string; time?: string }[];
  message: string; onMessageChange: (e: React.ChangeEvent<HTMLInputElement>) => void; onSend: () => void; onSkip: () => void;
  onStart: () => void; onCancel: () => void; onExit?: () => void; onReport: () => void; interests: string[];
  interestsEnabled: boolean; onInterestsEnabledChange: (value: boolean) => void; gender: GenderPref; onGenderChange: (value: GenderPref) => void;
}) {
  const name = partnerName || 'Stranger';
  const searching = phase === 'searching';
  const ended = phase === 'ended';
  return <div className="desktop-state-shell flex flex-col">
    <button
      onClick={onExit}
      className="m-3 flex shrink-0 items-center gap-1.5 self-start text-xs font-semibold text-white/60 transition-colors hover:text-white"
    >
      <ArrowLeft size={14} /> Back to Home
    </button>
    {searching ? <div className="desktop-state-search">
      <div className="relative flex h-20 w-20 items-center justify-center"><span className="absolute inset-0 animate-ping rounded-full border border-primary/40"/><span className="absolute inset-3 rounded-full border border-primary"/><Users size={28} className="text-primary"/></div>
      <h2 className="text-lg font-bold">Finding someone to chat with</h2><p className="text-sm text-white/65">Hang tight — we’re looking for your next conversation.</p>
      <button onClick={onCancel} className="desktop-state-action" data-variant="secondary">Cancel search</button>
    </div> : <div className="desktop-state-page">
      <div className="desktop-state-content">
      <p className="text-sm font-semibold">You're now chatting with {name}. Say hi!</p>
      <div className="max-w-[430px] space-y-2">{messages.map(item => <div key={item.id} className="desktop-state-message" data-owner={item.from === 'user'}>{item.text}</div>)}</div>
      {partnerTyping && <p className="text-xs text-white/50">{name} is typing...</p>}
      {ended && <div className="desktop-state-skip"><span>💔</span><span>You have skipped the chat</span><button onClick={onReport} className="desktop-state-action" data-variant="danger">⚠ Report</button></div>}
      <div className="space-y-2">
        <div className="desktop-state-control"><span>⌘ Interests {interests.length ? `(${interests.join(', ')})` : '(none selected)'}</span><ReferenceSwitch checked={interestsEnabled} onChange={onInterestsEnabledChange} label="Match with interests" /></div>
        <div className="desktop-state-control">⚥ Gender Preference <span>⌄</span></div>
        <p className="text-center text-sm font-semibold text-[#eb4e89]">choose the gender as your preference</p>
        <div className="desktop-state-choice-grid">{([{ id: 'male', label: 'Male', icon: '♂' }, { id: 'both', label: 'Both', icon: <BothGenderIcon /> }, { id: 'female', label: 'Female', icon: '♀' }] as const).map(option => <button key={option.id} onClick={() => onGenderChange(option.id)} data-selected={gender === option.id} className="desktop-state-choice">{option.id !== 'both' && <Crown size={12} className="mx-auto mb-0.5" />}{option.icon}<br/>{option.label}</button>)}</div>
      </div>
      </div>
      <div className="desktop-state-footer"><button onClick={ended ? onStart : onSkip} className="desktop-state-action" data-variant="secondary">{ended ? <RotateCcw size={18}/> : 'Esc'}</button><button onClick={ended ? onStart : onSkip} className="desktop-state-action" data-variant="primary">{ended ? 'Start' : 'Skip'}</button><div className="desktop-state-composer flex-1"><Image size={20} className="text-white/60"/><input value={message} onChange={onMessageChange} onKeyDown={event => event.key === 'Enter' && onSend()} placeholder="Send A Message" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/55"/><Mic size={20} className="text-white/60"/><b className="text-sm">GIF</b></div></div>
    </div>}
  </div>;
}

// ── Main component ────────────────────────────────────────────────────────────

type Phase = 'idle' | 'searching' | 'chatting' | 'ended';

interface ChatProps {
  embedded?: boolean;
  initialQueueParams?: { gender: string; interest: string; vibes: string[] };
  onExit?: () => void;
}

export default function Chat({ embedded = false, initialQueueParams, onExit }: ChatProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as { phase?: Phase; queueParams?: { gender: string; interest: string; vibes: string[] } } | null;

  const [message, setMessage] = useState('');
  const [typingTimeout, setTypingTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [connectWith, setConnectWith] = useState<GenderPref>('both');
  const [phase, setPhase] = useState<Phase>(embedded && initialQueueParams ? 'searching' : (locationState?.phase ?? 'idle'));
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuAction, setMenuAction] = useState<'none' | 'blocking' | 'reporting' | 'done'>('none');
  const [menuMsg, setMenuMsg] = useState('');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [lastPartnerId, setLastPartnerId] = useState<string | null>(null);
  const [lastPartnerName, setLastPartnerName] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [interestsEnabled, setInterestsEnabled] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pendingJoinRef = useRef<{ gender: string; interest: string; vibes: string[] } | null>(
    initialQueueParams ?? locationState?.queueParams ?? null
  );

  const {
    messages, isMatched, partnerName, partnerId, partnerTyping, partnerOnline,
    sendMessage, markMessageViewed, skipChat, joinQueue, leaveQueue, connect, disconnect, setTyping,
    isConnected, currentChatId,
  } = useChatStore();
  const { myGender, user } = useAuthStore();
  const { sendFriendRequest, getRelationStatus, incomingRequests } = useFriendStore();

  // Render-time state adjustments to avoid useEffect and Cascading Renders
  const [prevPartnerId, setPrevPartnerId] = useState<string | null>(null);
  if (partnerId && partnerId !== prevPartnerId) {
    setPrevPartnerId(partnerId);
    setLastPartnerId(partnerId);
    setLastPartnerName(partnerName);
  }

  const [prevIsMatched, setPrevIsMatched] = useState(isMatched);
  if (isMatched !== prevIsMatched) {
    setPrevIsMatched(isMatched);
    if (isMatched) {
      setPhase('chatting');
    } else if (phase === 'chatting') {
      setPhase('ended');
    }
  }

  const [prevIsMenuOpen, setPrevIsMenuOpen] = useState(isMenuOpen);
  if (isMenuOpen !== prevIsMenuOpen) {
    setPrevIsMenuOpen(isMenuOpen);
    if (!isMenuOpen) {
      setMenuAction('none');
      setMenuMsg('');
    }
  }

  // Connect on mount
  useEffect(() => {
    if (user?.uid) connect(user.uid);
    return () => disconnect();
  }, [user?.uid, connect, disconnect]);

  // Join queue once connected (params came from HomeDesktop via router state)
  useEffect(() => {
    if (isConnected && pendingJoinRef.current) {
      joinQueue({ ...pendingJoinRef.current, userId: user?.uid });
      pendingJoinRef.current = null;
    }
  }, [isConnected, joinQueue, user?.uid]);

  // Friend relationship status for the current/last partner — drives Add Friend button state
  const relationTargetId = phase === 'chatting' ? partnerId : lastPartnerId;
  const relationStatus: RelationStatus = relationTargetId ? getRelationStatus(relationTargetId) : 'none';



  // Auto-scroll to bottom
  useEffect(() => {
    if (messages.length > 0) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  // Focus input when matched
  useEffect(() => {
    if (isMatched) inputRef.current?.focus();
  }, [isMatched]);



  const handleStart = () => {
    joinQueue({
      gender: myGender || 'male',
      interest: connectWith === 'both' ? 'both' : connectWith,
      vibes: [],
      userId: user?.uid,
    });
    setPhase('searching');
  };

  const handleCancel = () => {
    leaveQueue();
    skipChat();
    if (embedded) {
      onExit?.();
    } else {
      setPhase('idle');
    }
  };

  const handleSkip = () => {
    skipChat();
    setPhase('ended');
  };

  const handleSend = () => {
    const text = message.trim();
    if (!text || !isMatched) return;
    sendMessage(text);
    setMessage('');
    setTyping(false);
    if (typingTimeout) clearTimeout(typingTimeout);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
    if (isMatched) {
      setTyping(true);
      if (typingTimeout) clearTimeout(typingTimeout);
      setTypingTimeout(setTimeout(() => setTyping(false), 2000));
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessage(m => m + emoji);
    inputRef.current?.focus();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isMatched) return;
    if (file.type.startsWith('video/')) {
      try {
        const duration = await getVideoDuration(file);
        if (duration > MAX_VIDEO_DURATION_SECONDS) {
          alert('Videos must be 30 seconds or shorter.');
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }
      } catch {
        alert('Unable to read this video. Please choose another file.');
        return;
      }
    }
    setPendingFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSendMedia = async (caption: string, viewOnce: boolean) => {
    if (!pendingFile || !isMatched) return;
    try {
      setIsUploading(true);
      const { url, publicId, type } = await uploadToCloudinary(pendingFile);
      sendMessage(caption, type === 'image' ? url : undefined, type === 'video' ? url : undefined, viewOnce, publicId);
      setPendingFile(null);
    } catch (err) {
      const error = err as Error;
      alert(error.message || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // ── Send Friend Request (works during chat AND from ended state card) ─────
  const handleAddFriend = async (overrideId?: string | null, overrideName?: string | null) => {
    const targetId = overrideId ?? partnerId;
    const targetName = overrideName ?? partnerName;
    if (!user?.uid || !targetId) return;
    try {
      const [targetSnap, mySnap] = await Promise.all([
        getDoc(doc(firestore, 'users', targetId)),
        getDoc(doc(firestore, 'users', user.uid)),
      ]);
      const targetData = (targetSnap.exists() ? targetSnap.data() : {}) as DocumentData;
      const myData = (mySnap.exists() ? mySnap.data() : {}) as DocumentData;
      await sendFriendRequest(
        user.uid,
        { username: myData.username || 'User', profileImageUrl: resolveAvatarUrl(myData), gender: myData.gender || 'others' },
        targetId,
        { username: targetData.username || targetName || 'Stranger', profileImageUrl: resolveAvatarUrl(targetData), gender: targetData.gender || 'others' }
      );
    } catch (err) {
      const error = err as Error;
      if (error.message === 'friend_requests_disabled') {
        alert("This user isn't accepting friend requests.");
      } else {
        console.error('Send friend request failed', err);
        alert('Failed to send friend request. Please try again.');
      }
    }
  };

  // ── Block ──────────────────────────────────────────────────────────────────
  const handleBlock = async () => {
    if (!user?.uid || !partnerId) return;
    setMenuAction('blocking');
    try {
      await firebaseSet(ref(database, `users/${user.uid}/blocked/${partnerId}`), {
        username: partnerName || 'Stranger',
        blockedAt: Date.now(),
      });
      setMenuMsg('User blocked');
      setMenuAction('done');
      setTimeout(() => { setIsMenuOpen(false); handleSkip(); }, 1200);
    } catch {
      setMenuMsg('Failed to block. Try again.');
      setMenuAction('done');
    }
  };

  // ── Report ────────────────────────────────────────────────────────────────
  const handleReport = async () => {
    // Falls back to the last partner so reporting still works from the
    // post-chat "ended" screen, where partnerId has already been cleared.
    const reportedId = partnerId || lastPartnerId;
    if (!user?.uid || !reportedId) return;
    setMenuAction('reporting');
    try {
      await firebasePush(ref(database, 'reports'), {
        reporterId: user.uid,
        reportedId,
        chatId: currentChatId || null,
        reason: reportReason,
        description: reportDescription.trim() || null,
        timestamp: Date.now(),
      });
      setMenuMsg('Reported — thank you');
      setMenuAction('done');
      setIsReportOpen(false);
      setReportReason('');
      setReportDescription('');
      setTimeout(() => { setIsMenuOpen(false); handleSkip(); }, 1200);
    } catch {
      setMenuMsg('Failed to report. Try again.');
      setMenuAction('done');
    }
  };

  if (embedded) {
    return <>
      <DesktopChatExperience
        phase={phase}
        partnerName={partnerName}
        partnerTyping={partnerTyping}
        messages={messages}
        message={message}
        onMessageChange={handleInputChange}
        onSend={handleSend}
        onSkip={handleSkip}
        onStart={handleStart}
        onCancel={handleCancel}
        onExit={onExit}
        onReport={() => setIsReportOpen(true)}
        interests={initialQueueParams?.vibes ?? []}
        interestsEnabled={interestsEnabled}
        onInterestsEnabledChange={setInterestsEnabled}
        gender={connectWith}
        onGenderChange={setConnectWith}
      />
      <ReferenceModal isOpen={isReportOpen} title={`Report @${partnerName || lastPartnerName || 'Stranger'}`} onClose={() => setIsReportOpen(false)} dialogClassName="lg:max-w-[min(62vw,1200px)] lg:p-9">
        <p className="mb-8 text-center text-base text-white/80 lg:text-2xl">Please select the reason that best describes your problem.</p>
        <label className="mb-3 block text-base font-semibold text-white lg:text-2xl">Reason</label>
        <select value={reportReason} onChange={event => setReportReason(event.target.value)} className="mb-6 w-full rounded-2xl border border-white/20 bg-white/15 px-5 py-4 text-base text-white outline-none lg:text-xl"><option value="" className="bg-[#3e2734]">Select reason</option><option value="harassment" className="bg-[#3e2734]">Harassment</option><option value="spam" className="bg-[#3e2734]">Spam</option><option value="inappropriate" className="bg-[#3e2734]">Inappropriate content</option><option value="other" className="bg-[#3e2734]">Other</option></select>
        <label className="mb-3 block text-base font-semibold text-white lg:text-2xl">Description</label>
        <textarea value={reportDescription} onChange={event => setReportDescription(event.target.value)} placeholder="Tell Us More About The Issue" className="min-h-36 w-full resize-y rounded-2xl border border-white/20 bg-white/15 px-5 py-4 text-base text-white outline-none placeholder:text-white/40 lg:min-h-48 lg:text-xl" />
        <div className="mt-6 flex justify-end"><ReferenceButton disabled={!reportReason || menuAction === 'reporting'} onClick={() => void handleReport()} className="px-7 py-3 text-sm">{menuAction === 'reporting' ? 'Sending...' : 'Submit report'}</ReferenceButton></div>
      </ReferenceModal>
    </>;
  }

  return (
    <div className="flex flex-col h-screen w-full bg-background">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 bg-background/80 backdrop-blur border-b border-white/5 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => embedded ? onExit?.() : navigate('/')}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/5 transition-colors text-white/70 hover:text-white relative"
          >
            <Menu size={22} />
            {phase === 'chatting' && incomingRequests.length > 0 && (
              <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                {incomingRequests.length}
              </span>
            )}
          </button>

          {phase === 'chatting' ? (
            <button
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-2.5 hover:bg-white/5 rounded-xl px-2 py-1.5 transition-colors -ml-1"
            >
              <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary font-bold text-sm">
                {partnerName ? partnerName[0].toUpperCase() : 'S'}
              </div>
              <div className="flex flex-col items-start">
                <span className="text-white font-semibold text-sm leading-none">{partnerName || 'Stranger'}</span>
                <span className={cn(
                  "text-[10px] font-medium mt-0.5 transition-colors",
                  partnerOnline ? "text-primary" : "text-white/30"
                )}>
                  {partnerOnline ? "● Online" : "● Offline"}
                </span>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <User size={16} className="text-white/40" />
              </div>
              <span className="text-white/40 text-sm font-medium">
                {phase === 'searching' ? 'Searching...' : 'ChitChat'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          {/* Friend requests shortcut (non-chatting) */}
          {phase !== 'chatting' && (
            <button
              onClick={() => embedded ? onExit?.() : navigate('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/50 hover:text-white text-xs font-medium transition-colors relative"
            >
              <UserPlus size={13} />
              Requests
              {incomingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                  {incomingRequests.length}
                </span>
              )}
            </button>
          )}

          {/* During chat — Add Friend + ⋮ menu */}
          {phase === 'chatting' && (
            <>
              <button
                onClick={() => handleAddFriend()}
                disabled={relationStatus !== 'none'}
                title={
                  relationStatus === 'friends' ? 'Already friends'
                  : relationStatus === 'outgoing' ? 'Request sent'
                  : relationStatus === 'incoming' ? 'They sent you a request — check Requests'
                  : 'Add Friend'
                }
                className={cn(
                  'w-9 h-9 flex items-center justify-center rounded-xl transition-colors',
                  relationStatus !== 'none'
                    ? 'text-primary/60 cursor-not-allowed'
                    : 'text-white/60 hover:text-primary hover:bg-white/5'
                )}
              >
                {relationStatus === 'none' ? <UserPlus size={18} /> : <Check size={18} />}
              </button>

              <div className="relative">
                <button
                  onClick={() => setIsMenuOpen(v => !v)}
                  className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/5 transition-colors text-white/70 hover:text-white"
                >
                  <MoreVertical size={20} />
                </button>
                {isMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-44 bg-[#1E1420] rounded-xl shadow-2xl overflow-hidden border border-white/10 z-50">
                    {menuMsg ? (
                      <div className="px-4 py-3 text-xs text-white/60">{menuMsg}</div>
                    ) : (
                      <>
                        <button
                          onClick={handleBlock}
                          disabled={menuAction === 'blocking'}
                          className="w-full text-left px-4 py-3 hover:bg-white/5 text-sm text-white/80 transition-colors disabled:opacity-50"
                        >
                          {menuAction === 'blocking' ? 'Blocking...' : 'Block user'}
                        </button>
                        <button
                          onClick={() => { setIsReportOpen(true); setIsMenuOpen(false); }}
                          disabled={menuAction === 'reporting'}
                          className="w-full text-left px-4 py-3 hover:bg-white/5 text-sm text-red-400 transition-colors disabled:opacity-50"
                        >
                          {menuAction === 'reporting' ? 'Reporting...' : 'Report user'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Main area ────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {phase === 'searching' && (
          <SearchingScreen connectWith={connectWith} onCancel={handleCancel} />
        )}

        {(phase === 'idle' || phase === 'ended') && (
          <IdleScreen
            connectWith={connectWith}
            onChangeConnect={setConnectWith}
            onStart={handleStart}
            wasEnded={phase === 'ended'}
            lastPartnerId={lastPartnerId}
            lastPartnerName={lastPartnerName}
            onAddFriend={() => handleAddFriend(lastPartnerId, lastPartnerName)}
            onViewProfile={() => setIsProfileOpen(true)}
            onReport={() => setIsReportOpen(true)}
            relationStatus={relationStatus}
          />
        )}

        {phase === 'chatting' && (
          <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4">
            <div className="max-w-2xl mx-auto flex flex-col">
              {messages.map(msg => (
                <ChatBubble
                  key={msg.id}
                  type={msg.from}
                  message={msg.text}
                  imageUrl={msg.imageUrl}
                  videoUrl={msg.videoUrl}
                  viewOnce={msg.viewOnce}
                  viewed={msg.viewed}
                  onView={() => markMessageViewed(msg.id)}
                  time={msg.time}
                />
              ))}
              {partnerTyping && (
                <div className="flex justify-start mt-1">
                  <TypingDots />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom bar (chat mode) ───────────────────────────────────────────── */}
      {phase === 'chatting' && (
        <div className="relative border-t border-white/5 bg-background/90 backdrop-blur px-3 py-3 shrink-0">
          {showEmojiPicker && (
            <div className="absolute left-3">
              <EmojiPicker onSelect={handleEmojiSelect} onClose={() => setShowEmojiPicker(false)} />
            </div>
          )}
          <div className="max-w-2xl mx-auto flex items-center gap-2">
            <button
              onClick={handleSkip}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white text-sm font-semibold transition-all"
            >
              Skip
            </button>

            <div className="flex-1 flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-2xl px-3 py-2.5 focus-within:border-primary/40 transition-colors">
              <input type="file" ref={fileInputRef} hidden accept="image/*,video/*" onChange={handleFileSelect} />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 text-white/30 hover:text-white/70 transition-colors p-0.5"
              >
                <Camera size={18} />
              </button>

              <button
                onClick={() => setShowEmojiPicker(v => !v)}
                title="Emoji"
                className={cn(
                  'shrink-0 transition-colors p-0.5',
                  showEmojiPicker ? 'text-primary' : 'text-white/30 hover:text-white/70'
                )}
              >
                <Smile size={18} />
              </button>

              <input
                ref={inputRef}
                type="text"
                value={message}
                onChange={handleInputChange}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder="Message..."
                className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-white/25 text-sm min-w-0"
              />

              <button
                title="Voice — coming soon"
                className="shrink-0 text-white/20 cursor-default p-0.5"
              >
                <Mic size={18} />
              </button>
            </div>

            <button
              onClick={handleSend}
              disabled={!message.trim()}
              className={cn(
                'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all',
                message.trim()
                  ? 'bg-primary hover:bg-primary-hover text-white shadow-glow-primary active:scale-95'
                  : 'bg-white/5 text-white/20 cursor-not-allowed'
              )}
            >
              <ArrowUp size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ── Modals ───────────────────────────────────────────────────────────── */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        overridePartnerId={phase !== 'chatting' ? lastPartnerId : undefined}
        onReport={() => setIsReportOpen(true)}
      />

      <ReferenceModal isOpen={isReportOpen} title={`Report @${partnerName || lastPartnerName || 'Stranger'}`} onClose={() => setIsReportOpen(false)} dialogClassName="lg:max-w-[min(62vw,1200px)] lg:p-9">
        <p className="mb-8 text-center text-base text-white/80 lg:text-2xl">Please select the reason that best describes your problem.</p>
        <label className="mb-3 block text-base font-semibold text-white lg:text-2xl">Reason</label>
        <select value={reportReason} onChange={event => setReportReason(event.target.value)} className="mb-6 w-full rounded-2xl border border-white/20 bg-white/15 px-5 py-4 text-base text-white outline-none lg:text-xl">
          <option value="" className="bg-[#3e2734]">Select reason</option>
          <option value="harassment" className="bg-[#3e2734]">Harassment</option>
          <option value="spam" className="bg-[#3e2734]">Spam</option>
          <option value="inappropriate" className="bg-[#3e2734]">Inappropriate content</option>
          <option value="other" className="bg-[#3e2734]">Other</option>
        </select>
        <label className="mb-3 block text-base font-semibold text-white lg:text-2xl">Description</label>
        <textarea value={reportDescription} onChange={event => setReportDescription(event.target.value)} placeholder="Tell us more about the issue" className="min-h-36 w-full resize-y rounded-2xl border border-white/20 bg-white/15 px-5 py-4 text-base text-white outline-none placeholder:text-white/40 lg:min-h-48 lg:text-xl" />
        <div className="mt-6 flex justify-end"><ReferenceButton disabled={!reportReason || menuAction === 'reporting'} onClick={() => void handleReport()} className="px-7 py-3 text-sm">{menuAction === 'reporting' ? 'Sending...' : 'Submit report'}</ReferenceButton></div>
      </ReferenceModal>

      {pendingFile && (
        <MediaPreviewModal
          file={pendingFile}
          isUploading={isUploading}
          onSend={handleSendMedia}
          onCancel={() => setPendingFile(null)}
        />
      )}
    </div>
  );
}
