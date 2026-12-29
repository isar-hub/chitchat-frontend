import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  Crown,
  Ellipsis,
  Heart,
  History,
  MessageCircle,
  MessageSquare,
  Menu,
  MoreHorizontal,
  Settings,
  Sparkles,
  Users,
  UserPlus,
  Book,
  Dumbbell,
  Palette,
  Gamepad2,
  Music,
} from "lucide-react";

import { useAuthStore } from "../store/authStore";
import { useFriendStore } from "@/store/friendStore";
import { useMatchHistoryStore } from "@/store/matchHistoryStore";
import { firestore } from "@/lib/firebase";
import { doc, getDoc, setDoc, type DocumentData } from "firebase/firestore";
import mailboxEmpty from "@/assets/mascots/mailbox-empty.png";
import { PremiumModal } from "@/components/ui/PremiumModal";
import { SettingsModal } from "@/components/ui/SettingsModal";
import Chat from "@/pages/Chat";
import { BothGenderIcon } from "@/components/ui/BothGenderIcon";
import { ReferenceButton, ReferenceModal, ReferencePanel, ReferencePill, ReferenceSwitch } from "@/components/ui/ReferenceComponents";

export default function HomeDesktop() {
  const navigate = useNavigate();
  const { user, myGender } = useAuthStore();
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [noticePanel, setNoticePanel] = useState<"inbox" | "requests" | "history" | null>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [chatParams, setChatParams] = useState<{ gender: string; interest: string; vibes: string[] } | null>(null);
  const [isAddingInterest, setIsAddingInterest] = useState(false);
  const [genderFilter, setGenderFilter] = useState<"male" | "both" | "female">("both");
  const [showAllVibes, setShowAllVibes] = useState(false);
  const [interestsEnabled, setInterestsEnabled] = useState(true);
  const [dbProfile, setDbProfile] = useState<DocumentData | null>(null);
  const [activeSection, setActiveSection] = useState<"chat" | "friends">("chat");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { friends, incomingRequests, acceptFriendRequest, rejectFriendRequest } = useFriendStore();
  const recentMatches = useMatchHistoryStore(state => state.entries);

  const [vibes, setVibes] = useState([
    {
      id: "reading",
      label: "Reading",
      icon: <Book size={14} />,
      selected: false,
    },
    {
      id: "fitness",
      label: "Fitness",
      icon: <Dumbbell size={14} />,
      selected: false,
    },
    { id: "art", label: "Art", icon: <Palette size={14} />, selected: false },
    {
      id: "gaming",
      label: "Gaming",
      icon: <Gamepad2 size={14} />,
      selected: false,
    },
    { id: "music", label: "Music", icon: <Music size={14} />, selected: false },
  ]);

  useEffect(() => {
    if (user) {
      getDoc(doc(firestore, "users", user.uid))
        .then((snap) => {
          if (snap.exists()) {
            setDbProfile(snap.data());
            setInterestsEnabled(snap.data()?.interestsEnabled !== false);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const toggleVibe = (id: string) =>
    setVibes((v) =>
      v.map((x) => (x.id === id ? { ...x, selected: !x.selected } : x)),
    );

  const handleStartChat = () => {
    if (!user?.uid) return;
    setChatParams({
      gender: myGender || "male",
      interest: genderFilter,
      vibes: interestsEnabled ? vibes.filter((v) => v.selected).map((v) => v.label) : [],
    });
  };

  const handleInterestSwitch = async (next: boolean) => {
    if (!user) return;
    const previous = interestsEnabled;
    setInterestsEnabled(next);
    try {
      await setDoc(doc(firestore, "users", user.uid), { interestsEnabled: next }, { merge: true });
    } catch {
      setInterestsEnabled(previous);
    }
  };

  const myFriendProfile = {
    username: dbProfile?.username || user?.displayName || "User",
    profileImageUrl: dbProfile?.profileImageUrl || null,
    gender: dbProfile?.gender || myGender || "others",
  };

  const handleAcceptRequest = (request: typeof incomingRequests[number]) => {
    if (!user) return;
    void acceptFriendRequest(user.uid, request.id, request, myFriendProfile);
  };

  return (
    <div className="desktop-app-shell w-full overflow-hidden">
      <div className="flex h-full min-h-0 w-full bg-ys-bg shadow-2xl">
        <aside className="desktop-sidebar hidden h-full min-h-0 shrink-0 flex-col border-r sm:flex">
          <div className="flex h-12 items-center border-b border-white/10 px-4">
            <button onClick={() => setActiveSection("chat")} className={`flex items-center gap-2 px-3 py-3 text-xs font-semibold ${activeSection === "chat" ? "border-b-2 border-white" : "text-white/60"}`}>
              <MessageCircle size={14} /> Chat
            </button>
            <button onClick={() => setActiveSection("friends")} className={`flex items-center gap-2 px-3 py-3 text-xs font-semibold ${activeSection === "friends" ? "border-b-2 border-white text-white" : "text-white/60 hover:text-white"}`}>
              <Users size={14} /> Friends
            </button>
          </div>
          <div className="flex items-center justify-between px-4 py-4 text-[11px] font-semibold text-white/75">
            <span className="flex items-center gap-2 before:content-[''] before:h-px before:w-4 before:bg-white/30 after:content-[''] after:h-px after:w-4 after:bg-white/30">{activeSection === "chat" ? "DIRECT MESSAGES" : "YOUR FRIENDS"}</span>
            <button onClick={() => setIsSettingsOpen(true)} className="text-white/50 hover:text-white" aria-label="More options"><MoreHorizontal size={15} /></button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto px-3 py-3">
            {activeSection === "chat" ? (
              <div className="flex flex-1 flex-col items-center justify-center px-2 text-center">
                <img src={mailboxEmpty} alt="" className="mb-3 w-16 h-auto" />
                <p className="text-xs font-semibold text-white/80">No conversation yet.</p>
                <p className="mt-1 text-[11px] text-white/60">Connect and start messaging</p>
              </div>
            ) : friends.length > 0 ? (
              friends.map(friend => (
                <button key={friend.id} onClick={() => navigate(`/chat/friend/${friend.id}`)} className="mb-2 flex items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-white/10">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ys-accent-hover text-xs font-bold">{friend.profileImageUrl ? <img src={friend.profileImageUrl} alt="" className="h-full w-full object-cover" /> : (friend.username || "F")[0].toUpperCase()}</div>
                  <span className="truncate text-xs font-semibold">{friend.username || "Friend"}</span>
                </button>
              ))
            ) : (
              <div className="flex flex-1 items-center justify-center px-2 text-center text-[11px] text-white/60">No friends yet.</div>
            )}
          </div>
          <button onClick={() => setIsPremiumOpen(true)} className="mx-3 mb-3 flex items-center justify-center gap-2 border border-ys-ring/70 bg-ys-border py-2 text-[11px] font-semibold text-white hover:bg-ys-header">
            <Heart size={13} /> Get More to Explore
          </button>
          <div className="flex items-center gap-2 border-t border-white/10 px-3 py-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ys-accent-hover text-xs font-bold">{(dbProfile?.username || user?.displayName || "G")[0].toUpperCase()}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{dbProfile?.username || user?.displayName || "Guest"}</p><p className="text-[10px] text-white/60">Guest</p></div>
            <button onClick={() => setIsSettingsOpen(true)} aria-label="Settings" className="text-white/60 hover:text-white"><Settings size={14} /></button>
            <button onClick={() => setIsSettingsOpen(true)} aria-label="Profile options" className="text-white/60 hover:text-white"><Ellipsis size={14} /></button>
          </div>
        </aside>

        <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-ys-wine">
          <header className={`desktop-topbar sticky top-0 z-20 shrink-0 items-center justify-between border-b border-black/10 px-4 sm:flex sm:px-5 ${chatParams ? "hidden" : "flex"}`}>
            <div className="flex items-center gap-3">
              <button onClick={() => setIsMobileMenuOpen(true)} aria-label="Open navigation" className="sm:hidden"><Menu size={22} /></button>
              <h1 className="text-sm font-bold tracking-wide">NEW CHAT</h1>
            </div>
            <div className="flex items-center gap-5 text-white/90">
              <button aria-label="Match history" onClick={() => setNoticePanel("history")} className="hover:text-white"><History size={17} /></button>
              <button aria-label="Notifications" onClick={() => setNoticePanel("inbox")} className="hover:text-white"><Bell size={17} /></button>
              <button aria-label="Friend requests" onClick={() => setNoticePanel("requests")} className="hover:text-white"><UserPlus size={17} /></button>
            </div>
          </header>

          {chatParams ? (
            <div className="min-h-0 flex-1 overflow-hidden">
              <Chat embedded initialQueueParams={chatParams} onExit={() => setChatParams(null)} />
            </div>
          ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-8 sm:px-6 lg:px-10">
            <div className="mt-3 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-ys-accent-hover/30 bg-ys-raised text-ys-ring"><Sparkles size={21} /></div>
              <h2 className="text-3xl font-black tracking-tight">YapShap</h2>
              <p className="mt-1 text-[11px] text-white/80">Talk to strangers.</p>
              <p className="text-[11px] text-white/80">Stay anonymous.</p>
            </div>

            <ReferencePanel className="mt-8 mb-8 w-full max-w-[680px] px-4 py-5 sm:px-6">
              <div className="mb-3 flex items-center justify-between"><p className="text-sm font-bold">Your Interests ({interestsEnabled ? "ON" : "OFF"})</p><ReferenceSwitch checked={interestsEnabled} onChange={handleInterestSwitch} label="Match with interests" /></div>
              <div className={`mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/10 p-2 transition-opacity ${interestsEnabled ? "" : "opacity-50"}`}>
                {(() => {
                  const selected = vibes.filter(v => v.selected);
                  const shown = showAllVibes ? selected : selected.slice(0, 3);
                  return <>
                    {shown.map(v => <ReferencePill key={v.id} onClick={() => toggleVibe(v.id)}>{v.label} ×</ReferencePill>)}
                    {selected.length > 3 && (
                      <button onClick={() => setShowAllVibes(prev => !prev)} className="text-[11px] text-white/60 hover:text-white">
                        {showAllVibes ? "Show less" : `+${selected.length - 3} more`}
                      </button>
                    )}
                    <button onClick={() => setIsManageOpen(true)} className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-white/75 hover:bg-white/15 hover:text-white">Add An Interest.....</button>
                  </>;
                })()}
              </div>
              <p className="mb-3 text-sm font-bold">Connect with:</p>
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {[{ label: "Female", icon: "♀" }, { label: "Both", icon: <BothGenderIcon /> }, { label: "Male", icon: "♂" }].map(option => (
                  <ReferenceButton key={option.label} onClick={() => setGenderFilter(option.label === "Female" ? "female" : option.label === "Male" ? "male" : "both")} variant={genderFilter === (option.label === "Female" ? "female" : option.label === "Male" ? "male" : "both") ? "primary" : "outline"} className="min-h-[82px] flex-col rounded-lg px-2">{option.label !== "Both" && <Crown size={13} className="mb-0.5" />}<span className="text-xl">{option.icon}</span><span>{option.label}</span></ReferenceButton>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-center"><ReferenceButton onClick={handleStartChat} className="h-10 w-48"><MessageSquare size={14} /> Start chat</ReferenceButton></div>
            </ReferencePanel>
          </div>
          )}
        </main>
      </div>

      {/* The desktop rail becomes a slide-over on phones, matching the mobile reference states. */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[90] sm:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button aria-label="Close navigation" onClick={() => setIsMobileMenuOpen(false)} className="absolute inset-0 bg-black/45" />
          <aside className="relative flex h-full w-[min(72vw,260px)] flex-col bg-ys-raised shadow-2xl">
            <div className="flex h-12 shrink-0 items-center justify-between bg-ys-header px-3">
              <div className="flex min-w-0 items-center gap-2"><div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ys-ring text-[11px] font-bold">{(dbProfile?.username || user?.displayName || 'G')[0].toUpperCase()}</div><span className="truncate text-sm font-bold">{dbProfile?.username || user?.displayName || 'Guest'}</span></div>
              <button onClick={() => setIsMobileMenuOpen(false)} aria-label="Close navigation" className="text-white"><ChevronDown className="rotate-90" size={18} /></button>
            </div>
            <div className="mx-3 mt-3 mb-2 grid grid-cols-2 rounded-lg bg-ys-surface p-1">
              <button onClick={() => setActiveSection('chat')} className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold ${activeSection === 'chat' ? 'bg-ys-header' : 'text-white/80'}`}><MessageCircle size={14} />Chat</button>
              <button onClick={() => setActiveSection('friends')} className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold ${activeSection === 'friends' ? 'bg-ys-header' : 'text-white/80'}`}><Users size={14} />Friends</button>
            </div>
            <div className="px-3 py-1 text-center text-[10px] font-semibold tracking-wide text-white/60">{activeSection === 'chat' ? '━━ DIRECT MESSAGES ━━' : '━━ FRIENDS LIST ━━'}</div>
            <div className="flex flex-1 items-center justify-center px-6 text-center text-white/75">
              {activeSection === 'chat' ? <div><img src={mailboxEmpty} alt="" className="mx-auto mb-2 w-12 h-auto" /><p className="text-xs">No conversation yet. Connect and start messaging</p></div> : <div><div className="mb-2 text-3xl">🫂</div><p className="text-xs">Peace level: unmatched. Add friends if you dare.</p></div>}
            </div>
            <button onClick={() => { setIsPremiumOpen(true); setIsMobileMenuOpen(false); }} className="mx-3 mb-3 flex h-9 items-center justify-center gap-2 rounded-md border border-ys-accent-hover bg-ys-raised text-xs font-semibold"><Heart size={13} />Get More to Explore</button>
            <div className="flex items-center gap-3 border-t border-white/10 px-3 py-2.5"><div className="flex h-8 w-8 shrink-0 text-xs items-center justify-center rounded-full bg-ys-ring font-bold">{(dbProfile?.username || user?.displayName || 'G')[0].toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{dbProfile?.username || user?.displayName || 'Guest'}</p><p className="text-[10px] text-white/60">Guest</p></div><button onClick={() => { setIsSettingsOpen(true); setIsMobileMenuOpen(false); }} aria-label="Settings" className="text-white/75"><Settings size={15} /></button></div>
          </aside>
        </div>
      )}

      <PremiumModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
      />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <ReferenceModal
        isOpen={isManageOpen}
        title="Manage Interests"
        onClose={() => setIsManageOpen(false)}
        dialogClassName="lg:max-w-[min(72vw,1180px)] lg:p-10"
      >
        <p className="mb-5 text-sm text-white/75">Add and remove interests to help us find better matches for you.</p>
        <div className="mb-4 flex items-center justify-between"><span className="text-sm font-semibold">Match With interests</span><ReferenceSwitch checked={interestsEnabled} onChange={handleInterestSwitch} label="Match with interests" /></div>
        <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
          {vibes.some(vibe => vibe.selected) && <div className="mb-3 flex flex-wrap gap-2">{vibes.filter(vibe => vibe.selected).map(vibe => <ReferencePill key={vibe.id} onClick={() => toggleVibe(vibe.id)}>{vibe.label} ×</ReferencePill>)}</div>}
          <ReferenceButton variant="soft" onClick={() => setIsAddingInterest(value => !value)}>Add An Interest.....</ReferenceButton>
          {isAddingInterest && <div className="mt-3 flex flex-wrap gap-2">{vibes.filter(vibe => !vibe.selected).map(vibe => <ReferencePill key={vibe.id} active={false} onClick={() => toggleVibe(vibe.id)}>{vibe.label} +</ReferencePill>)}</div>}
        </div>
        <div className="mt-5 flex justify-end"><ReferenceButton onClick={() => setIsManageOpen(false)}>Done</ReferenceButton></div>
      </ReferenceModal>
      <ReferenceModal
        isOpen={noticePanel !== null}
        title={noticePanel === "inbox" ? "Inbox" : noticePanel === "requests" ? "Friend Requests" : "Match History"}
        onClose={() => setNoticePanel(null)}
        placement="top-right"
      >
        {noticePanel === "inbox" && <p className="py-10 text-center text-sm text-white/60">No notifications</p>}
        {noticePanel === "requests" && (incomingRequests.length === 0 ? <p className="py-10 text-center text-sm text-white/60">No pending friend requests</p> : <div className="space-y-2">{incomingRequests.map(request => <div key={request.id} className="flex items-center gap-3 rounded-xl bg-white/10 p-3"><div className="flex-1"><p className="text-sm font-semibold">{request.username}</p><p className="text-xs text-white/50">{request.gender}</p></div><ReferenceButton onClick={() => handleAcceptRequest(request)} className="px-3 py-2">Accept</ReferenceButton><ReferenceButton variant="outline" onClick={() => user && void rejectFriendRequest(user.uid, request.id)} className="px-3 py-2">Decline</ReferenceButton></div>)}</div>)}
        {noticePanel === "history" && (recentMatches.length === 0 ? <p className="py-10 text-center text-sm text-white/60">No recent matches</p> : <div className="space-y-2">{recentMatches.map(entry => <button key={entry.id} onClick={() => { setNoticePanel(null); setSelectedHistoryId(entry.id); }} className="flex w-full items-center gap-3 rounded-xl bg-white/10 p-3 text-left hover:bg-white/15"><div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ys-accent-hover text-xs font-bold">{entry.profileImageUrl ? <img src={entry.profileImageUrl} alt="" className="h-full w-full object-cover" /> : (entry.username || "S")[0].toUpperCase()}</div><span className="flex-1 text-sm font-semibold">{entry.username}</span><span className="text-xs text-white/50">{entry.status.replaceAll("_", " ")}</span></button>)}</div>)}
      </ReferenceModal>
      <ReferenceModal
        isOpen={selectedHistoryId !== null}
        title={(() => {
          const entry = recentMatches.find(item => item.id === selectedHistoryId);
          if (!entry) return "Match History";
          return <span className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ys-accent-hover text-xs font-bold">{entry.profileImageUrl ? <img src={entry.profileImageUrl} alt="" className="h-full w-full object-cover" /> : (entry.username || "S")[0].toUpperCase()}</span>
            {entry.username}
          </span>;
        })()}
        onClose={() => setSelectedHistoryId(null)}
      >
        {(() => {
          const entry = recentMatches.find(item => item.id === selectedHistoryId);
          return entry ? <div className="space-y-2"><p className="mb-4 text-xs uppercase tracking-widest text-white/50">{entry.status.replaceAll("_", " ")}</p>{entry.messages.length > 0 ? entry.messages.map(message => <div key={message.id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${message.from === "user" ? "ml-auto bg-ys-accent text-white" : "bg-white/10 text-white/80"}`}>{message.text}</div>) : <p className="py-10 text-center text-sm text-white/60">No messages saved for this match.</p>}</div> : null;
        })()}
      </ReferenceModal>
    </div>
  );
}
