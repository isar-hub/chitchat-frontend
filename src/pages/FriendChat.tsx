import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MessageCircle, UserPlus, Check } from "lucide-react";
import { ChatBubble, TypingBubble } from "@/components/ui/ChatBubble";
import { ChatComposer, ChatHeader } from "@/components/ui/ChatChrome";
import { EmojiPicker } from "@/components/ui/EmojiPicker";
import { MediaPreviewModal } from "@/components/ui/MediaPreviewModal";
import { useDirectChatStore } from "../store/directChatStore";
import { useAuthStore } from "../store/authStore";
import { useFriendStore } from "../store/friendStore";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { firestore } from "@/lib/firebase";
import { doc, getDoc, type DocumentData } from "firebase/firestore";
import { resolveAvatarUrl } from "@/lib/avatars";
import { getVideoDuration, MAX_VIDEO_DURATION_SECONDS } from "@/lib/media";

export default function FriendChat() {
  const { friendId } = useParams<{ friendId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    messages,
    partnerTyping,
    openDirectChat,
    sendDirectMessage,
    markMessageViewed,
    setTyping,
    closeDirectChat,
  } = useDirectChatStore();

  const { friends, sendFriendRequest, acceptFriendRequest, getRelationStatus } =
    useFriendStore();

  const [myProfile, setMyProfile] = useState<DocumentData | null>(null);
  const [friendProfile, setFriendProfile] = useState<DocumentData | null>(null);
  const [message, setMessage] = useState("");
  const [typingTimeout, setTypingTimeout] = useState<ReturnType<
    typeof setTimeout
  > | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isFriend = friends.some((f) => f.id === friendId);
  const relationStatus = friendId ? getRelationStatus(friendId) : "none";

  useEffect(() => {
    if (user?.uid) {
      getDoc(doc(firestore, "users", user.uid))
        .then((snap) => {
          if (snap.exists()) setMyProfile(snap.data());
        })
        .catch(() => {});
    }
  }, [user?.uid]);

  const myProfileForRequest = {
    username: myProfile?.username || "User",
    profileImageUrl: resolveAvatarUrl(myProfile),
    gender: myProfile?.gender || "others",
  };

  const handleAddFriend = async () => {
    if (!user?.uid || !friendId || !friendProfile) return;
    try {
      await sendFriendRequest(user.uid, myProfileForRequest, friendId, {
        username: friendProfile.username || "Stranger",
        profileImageUrl: friendProfile.profileImageUrl || null,
        gender: friendProfile.gender || "others",
      });
    } catch (err) {
      const error = err as Error;
      if (error.message === "friend_requests_disabled") {
        alert("This user isn't accepting friend requests.");
      } else {
        console.error("Send friend request failed", err);
        alert("Failed to send friend request. Please try again.");
      }
    }
  };

  const handleAcceptFriend = async () => {
    if (!user?.uid || !friendId || !friendProfile) return;
    try {
      await acceptFriendRequest(
        user.uid,
        friendId,
        {
          username: friendProfile.username || "Stranger",
          profileImageUrl: friendProfile.profileImageUrl || null,
          gender: friendProfile.gender || "others",
        },
        myProfileForRequest,
      );
    } catch (err) {
      console.error("Accept friend request failed", err);
      alert("Failed to accept friend request. Please try again.");
    }
  };

  // Fetch friend's profile for the header
  useEffect(() => {
    if (!friendId) return;
    getDoc(doc(firestore, "users", friendId))
      .then((snap) => {
        if (snap.exists()) setFriendProfile(snap.data());
      })
      .catch(() => {});
  }, [friendId]);

  // Open/close the persistent 1-1 chat
  useEffect(() => {
    if (user?.uid && friendId) openDirectChat(user.uid, friendId);
    return () => closeDirectChat();
  }, [user?.uid, friendId, openDirectChat, closeDirectChat]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (messages.length > 0)
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, partnerTyping]);

  // Focus input on open
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = () => {
    const text = message.trim();
    if (!text) return;
    sendDirectMessage(text);
    setMessage("");
    setTyping(false);
    if (typingTimeout) clearTimeout(typingTimeout);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
    setTyping(true);
    if (typingTimeout) clearTimeout(typingTimeout);
    setTypingTimeout(setTimeout(() => setTyping(false), 2000));
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessage((m) => m + emoji);
    inputRef.current?.focus();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("video/")) {
      try {
        const duration = await getVideoDuration(file);
        if (duration > MAX_VIDEO_DURATION_SECONDS) {
          alert("Videos must be 30 seconds or shorter.");
          if (fileInputRef.current) fileInputRef.current.value = "";
          return;
        }
      } catch {
        alert("Unable to read this video. Please choose another file.");
        return;
      }
    }
    setPendingFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMedia = async (caption: string, viewOnce: boolean) => {
    if (!pendingFile) return;
    try {
      setIsUploading(true);
      const { url, type } = await uploadToCloudinary(pendingFile);
      sendDirectMessage(
        caption,
        type === "image" ? url : undefined,
        type === "video" ? url : undefined,
        viewOnce,
      );
      setPendingFile(null);
    } catch (err) {
      const error = err as Error;
      alert(error.message || "Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const friendName = friendProfile?.username || "Friend";

  return (
    <div className="flex flex-col h-screen w-full bg-ys-bg">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <ChatHeader
        title={friendName}
        subtitle={partnerTyping ? "typing…" : "Friend"}
        avatarUrl={resolveAvatarUrl(friendProfile)}
        onBack={() => navigate(-1)}
      />

      {/* ── Messages ─────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 py-4">
        <div className="max-w-2xl mx-auto flex h-full flex-col">
          {messages.length === 0 && !partnerTyping && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <MessageCircle size={56} className="text-primary/40 mb-2" />
              <p className="text-white font-bold text-lg">This conversation starts here!</p>
              <p className="text-white/40 text-sm">Drop a message, share a vibe, and start connecting.</p>
            </div>
          )}
          {messages.map((msg) => (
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
          {partnerTyping && <TypingBubble />}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ── Bottom bar ───────────────────────────────────────────────────────── */}
      <div className="relative px-3 py-3 shrink-0">
        {isFriend ? (
          <div className="max-w-2xl mx-auto relative">
            {showEmojiPicker && (
              <EmojiPicker
                onSelect={handleEmojiSelect}
                onClose={() => setShowEmojiPicker(false)}
              />
            )}
            <input
              type="file"
              ref={fileInputRef}
              hidden
              accept="image/*,video/*"
              onChange={handleFileSelect}
            />
            <ChatComposer
              value={message}
              onChange={handleInputChange}
              onSend={handleSend}
              onAttach={() => fileInputRef.current?.click()}
              onToggleEmoji={() => setShowEmojiPicker((v) => !v)}
              emojiOpen={showEmojiPicker}
              inputRef={inputRef}
            />
          </div>
        ) : (
          <div className="max-w-2xl mx-auto w-full bg-ys-deep border border-ys-border rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex-1">
              <p className="text-white text-sm font-semibold">
                Connect with {friendName}
              </p>
              <p className="text-white/40 text-xs">
                You must be friends to exchange messages.
              </p>
            </div>
            {relationStatus === "outgoing" ? (
              <span className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/40 text-xs font-semibold shrink-0">
                Request Sent
              </span>
            ) : relationStatus === "incoming" ? (
              <button
                onClick={handleAcceptFriend}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors flex items-center gap-1 shrink-0"
              >
                <Check size={14} />
                Accept Request
              </button>
            ) : (
              <button
                onClick={handleAddFriend}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-all active:scale-[0.98] flex items-center gap-1.5 shrink-0"
              >
                <UserPlus size={14} />
                Add Friend
              </button>
            )}
          </div>
        )}
      </div>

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
