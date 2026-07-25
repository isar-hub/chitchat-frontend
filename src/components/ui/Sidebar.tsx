import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Settings, X, User, UserPlus, Check, Clock } from "lucide-react";
import { cn, formatTimeAgo } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useFriendStore } from "@/store/friendStore";
import { useMatchHistoryStore } from "@/store/matchHistoryStore";
import { firestore } from "@/lib/firebase";
import { doc, getDoc, type DocumentData } from "firebase/firestore";
import { resolveAvatarUrl } from "@/lib/avatars";
import { SettingsModal } from "@/components/ui/SettingsModal";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "requests" | "friends" | "recent";
}

export function Sidebar({
  isOpen,
  onClose,
  initialTab = "friends",
}: SidebarProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"requests" | "friends" | "recent">(
    initialTab,
  );
  const { user } = useAuthStore();
  const {
    friends,
    incomingRequests,
    outgoingRequests,
    acceptFriendRequest,
    rejectFriendRequest,
    cancelFriendRequest,
    sendFriendRequest,
    getRelationStatus,
  } = useFriendStore();
  const { entries: recentMatches } = useMatchHistoryStore();
  const [myProfile, setMyProfile] = useState<DocumentData | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) setActiveTab(initialTab);
  }

  const fetchMyProfile = useCallback(() => {
    if (user) {
      getDoc(doc(firestore, "users", user.uid))
        .then((snap) => {
          if (snap.exists()) setMyProfile(snap.data());
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (isOpen && user) fetchMyProfile();
  }, [isOpen, user, fetchMyProfile]);

  if (!isOpen) return null;

  const myProfileForRequest = {
    username: myProfile?.username || "User",
    profileImageUrl: resolveAvatarUrl(myProfile),
    gender: myProfile?.gender || "others",
  };

  const handleAccept = (req: (typeof incomingRequests)[number]) => {
    if (!user) return;
    acceptFriendRequest(
      user.uid,
      req.id,
      {
        username: req.username,
        profileImageUrl: req.profileImageUrl,
        gender: req.gender,
      },
      myProfileForRequest,
    );
  };

  const handleReject = (req: (typeof incomingRequests)[number]) => {
    if (!user) return;
    rejectFriendRequest(user.uid, req.id);
  };

  const handleCancel = (req: (typeof outgoingRequests)[number]) => {
    if (!user) return;
    cancelFriendRequest(user.uid, req.id);
  };

  const handleOpenFriendChat = (friendId: string) => {
    onClose();
    navigate(`/chat/friend/${friendId}`);
  };

  const handleAddFromHistory = (
    e: React.MouseEvent,
    entry: (typeof recentMatches)[number],
  ) => {
    e.stopPropagation();
    if (!user) return;
    sendFriendRequest(user.uid, myProfileForRequest, entry.partnerId, {
      username: entry.username,
      profileImageUrl: entry.profileImageUrl,
      gender: entry.gender,
    }).catch((err) => {
      const error = err as Error;
      if (error.message === "friend_requests_disabled") {
        alert("This user isn't accepting friend requests.");
      } else {
        console.error("Send friend request failed", err);
        alert("Failed to send friend request. Please try again.");
      }
    });
  };

  const hasRequests =
    incomingRequests.length > 0 || outgoingRequests.length > 0;

  return (
    <div className="absolute inset-0 z-50 flex pointer-events-auto">
      <div className="fixed inset-0 bg-black/60 -z-10" onClick={onClose} />

      <div className="bg-[#1A0F1B] w-[85%] max-w-[320px] h-full flex flex-col shadow-2xl border-r border-white/5 relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute -right-12 top-4 w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
        >
          <X size={20} />
        </button>

        {/* Profile strip */}
        <div className="px-4 pt-5 pb-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-bold shrink-0">
              {resolveAvatarUrl(myProfile) ? (
                <img
                  src={resolveAvatarUrl(myProfile)!}
                  className="w-full h-full rounded-full object-cover"
                  alt="avatar"
                />
              ) : (
                (myProfile?.username ||
                  user?.displayName ||
                  "G")[0].toUpperCase()
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm truncate">
                {myProfile?.username || user?.displayName || "Guest"}
              </p>
              <p className="text-white/40 text-xs capitalize">
                {myProfile?.gender ?? (user?.isAnonymous ? "Guest" : "User")}
              </p>
            </div>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors shrink-0"
            >
              <Settings size={16} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex px-4 pt-3 gap-2">
          {(
            [
              {
                id: "requests",
                label: "Requests",
                icon: <UserPlus size={15} />,
              },
              { id: "friends", label: "Friends", icon: <Users size={15} /> },
              { id: "recent", label: "Recent", icon: <Clock size={15} /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-semibold transition-all relative",
                activeTab === tab.id
                  ? "bg-primary/20 text-primary border border-primary/30"
                  : "text-white/40 hover:text-white/70 hover:bg-white/5",
              )}
            >
              {tab.icon}
              {tab.label}
              {tab.id === "requests" && incomingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                  {incomingRequests.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3">
          {/* Requests tab */}
          {activeTab === "requests" &&
            (hasRequests ? (
              <div className="flex flex-col gap-4">
                {incomingRequests.length > 0 && (
                  <div>
                    <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-2">
                      Incoming
                    </p>
                    <div className="flex flex-col gap-2">
                      {incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center gap-3 bg-white/3 border border-white/5 p-3 rounded-2xl"
                        >
                          <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white shrink-0 overflow-hidden">
                            {req.profileImageUrl ? (
                              <img
                                src={req.profileImageUrl}
                                alt="avatar"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User size={16} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-semibold text-sm truncate">
                              {req.username}
                            </p>
                            <p className="text-white/40 text-xs capitalize">
                              {req.gender}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleAccept(req)}
                              className="px-3 py-1.5 rounded-lg bg-primary/20 border border-primary/30 text-primary text-xs font-semibold hover:bg-primary/30 transition-colors flex items-center gap-1"
                            >
                              <Check size={12} />
                              Accept
                            </button>
                            <button
                              onClick={() => handleReject(req)}
                              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs font-semibold hover:text-white hover:border-white/20 transition-colors"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {outgoingRequests.length > 0 && (
                  <div>
                    <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-2">
                      Sent
                    </p>
                    <div className="flex flex-col gap-2">
                      {outgoingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center gap-3 bg-white/3 border border-white/5 p-3 rounded-2xl"
                        >
                          <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white shrink-0 overflow-hidden">
                            {req.profileImageUrl ? (
                              <img
                                src={req.profileImageUrl}
                                alt="avatar"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User size={16} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-semibold text-sm truncate">
                              {req.username}
                            </p>
                            <p className="text-white/30 text-xs">Pending</p>
                          </div>
                          <button
                            onClick={() => handleCancel(req)}
                            className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs font-semibold hover:text-white hover:border-white/20 transition-colors shrink-0"
                          >
                            Cancel
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <UserPlus size={32} className="text-white/10 mb-3" />
                <p className="text-white/30 text-sm">No pending requests</p>
                <p className="text-white/20 text-xs mt-1">
                  Friend requests will show up here
                </p>
              </div>
            ))}

          {/* Friends tab */}
          {activeTab === "friends" &&
            (friends.length > 0 ? (
              <div className="flex flex-col gap-2">
                {friends.map((friend) => (
                  <button
                    key={friend.id}
                    onClick={() => handleOpenFriendChat(friend.id)}
                    className="w-full flex items-center gap-3 bg-white/3 border border-white/5 p-3 rounded-2xl text-left hover:bg-white/5 hover:border-white/10 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white shrink-0 overflow-hidden">
                      {friend.profileImageUrl ? (
                        <img
                          src={friend.profileImageUrl}
                          alt="avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={16} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold text-sm truncate">
                        {friend.username || "Friend"}
                      </p>
                      <p className="text-white/40 text-xs capitalize">
                        {friend.gender || "others"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Users size={32} className="text-white/10 mb-3" />
                <p className="text-white/30 text-sm">No friends yet</p>
                <p className="text-white/20 text-xs mt-1">
                  Add friends during a chat
                </p>
              </div>
            ))}

          {/* Recent tab — past random-chat matches (no message content) */}
          {activeTab === "recent" &&
            (recentMatches.length > 0 ? (
              <div className="flex flex-col gap-2">
                {recentMatches.map((entry) => {
                  const status = getRelationStatus(entry.partnerId);
                  return (
                    <div
                      key={entry.id}
                      role="button"
                      onClick={() => handleOpenFriendChat(entry.partnerId)}
                      className="cursor-pointer w-full flex items-center gap-3 bg-white/3 border border-white/5 p-3 rounded-2xl hover:bg-white/5 hover:border-white/10 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white shrink-0 overflow-hidden">
                        {entry.profileImageUrl ? (
                          <img
                            src={entry.profileImageUrl}
                            alt="avatar"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User size={16} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold text-sm truncate">
                          {entry.username}
                        </p>
                        <p className="text-white/40 text-xs">
                          {formatTimeAgo(entry.matchedAt)}
                        </p>
                      </div>
                      {status === "friends" ? (
                        <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs font-semibold shrink-0">
                          Friends
                        </span>
                      ) : status === "outgoing" ? (
                        <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs font-semibold shrink-0">
                          Sent
                        </span>
                      ) : status === "incoming" ? (
                        <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs font-semibold shrink-0">
                          Pending
                        </span>
                      ) : (
                        <button
                          onClick={(e) => handleAddFromHistory(e, entry)}
                          className="px-3 py-1.5 rounded-lg bg-primary/20 border border-primary/30 text-primary text-xs font-semibold hover:bg-primary/30 transition-colors flex items-center gap-1 shrink-0"
                        >
                          <UserPlus size={12} />
                          Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Clock size={32} className="text-white/10 mb-3" />
                <p className="text-white/30 text-sm">No matches yet</p>
                <p className="text-white/20 text-xs mt-1">
                  Random chat matches will show up here
                </p>
              </div>
            ))}
        </div>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaved={fetchMyProfile}
      />
    </div>
  );
}
