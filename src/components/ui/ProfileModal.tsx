import React, { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";
import { InterestTag } from "@/components/ui/InterestTag";
import { useChatStore } from "@/store/chatStore";
import { useAuthStore } from "@/store/authStore";
import { useFriendStore } from "@/store/friendStore";
import { firestore } from "@/lib/firebase";
import { doc, getDoc, type DocumentData } from "firebase/firestore";
import { resolveAvatarUrl } from "@/lib/avatars";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Pass the partner UID directly (e.g. from the ended state where chatStore has already cleared it). */
  overridePartnerId?: string | null;
  /** Opens the report-user flow. When omitted, the "more options" button is hidden. */
  onReport?: () => void;
}

export function ProfileModal({
  isOpen,
  onClose,
  overridePartnerId,
  onReport,
}: ProfileModalProps) {
  const { partnerId: storePartnerId } = useChatStore();
  const partnerId = overridePartnerId ?? storePartnerId;
  const { user } = useAuthStore();
  const {
    incomingRequests,
    getRelationStatus,
    sendFriendRequest,
    acceptFriendRequest,
  } = useFriendStore();
  const [partnerProfile, setPartnerProfile] = useState<DocumentData | null>(
    null,
  );
  const [myProfile, setMyProfile] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(false);

  const relationStatus = partnerId ? getRelationStatus(partnerId) : "none";

  useEffect(() => {
    if (isOpen && partnerId) {
      Promise.resolve().then(() => setLoading(true));
      Promise.all([
        getDoc(doc(firestore, "users", partnerId)),
        user
          ? getDoc(doc(firestore, "users", user.uid))
          : Promise.resolve(null),
      ])
        .then(([partnerSnap, mySnap]) => {
          if (partnerSnap.exists()) setPartnerProfile(partnerSnap.data());
          if (mySnap?.exists()) setMyProfile(mySnap.data());
        })
        .catch((err) => {
          console.error("Failed to fetch profile", err);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      Promise.resolve().then(() => setPartnerProfile(null));
    }
  }, [isOpen, partnerId, user]);

  const handleAddFriend = async () => {
    if (!user || !partnerId || !partnerProfile) return;
    try {
      await sendFriendRequest(
        user.uid,
        {
          username: myProfile?.username || "User",
          profileImageUrl: resolveAvatarUrl(myProfile),
          gender: myProfile?.gender || "others",
        },
        partnerId,
        {
          username: partnerProfile.username || "Stranger",
          profileImageUrl: resolveAvatarUrl(partnerProfile),
          gender: partnerProfile.gender || "others",
        },
      );
    } catch (err) {
      const error = err as Error;
      if (error.message === "friend_requests_disabled") {
        alert("This user isn't accepting friend requests.");
      } else {
        console.error("Failed to send friend request", err);
        alert("Failed to send friend request. Please try again.");
      }
    }
  };

  const handleAcceptFriend = async () => {
    if (!user || !partnerId) return;
    try {
      const incoming = incomingRequests.find((r) => r.id === partnerId);
      await acceptFriendRequest(
        user.uid,
        partnerId,
        {
          username:
            incoming?.username || partnerProfile?.username || "Stranger",
          profileImageUrl:
            incoming?.profileImageUrl ?? resolveAvatarUrl(partnerProfile),
          gender: incoming?.gender || partnerProfile?.gender || "others",
        },
        {
          username: myProfile?.username || "User",
          profileImageUrl: resolveAvatarUrl(myProfile),
          gender: myProfile?.gender || "others",
        },
      );
    } catch (err) {
      console.error("Failed to accept friend request", err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-x-0 bottom-0 z-50 flex flex-col pointer-events-auto">
      {/* Dim overlay behind the modal */}
      <div className="fixed inset-0 bg-black/40 -z-10" onClick={onClose} />

      {/* Modal Container */}
      <div className="bg-[#6B1A3B] w-full rounded-t-3xl pt-8 pb-10 px-6 shadow-[0_-10px_40px_rgba(0,0,0,0.3)] animate-in slide-in-from-bottom-full duration-300">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-10 text-white">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-white mb-2"></div>
            <p className="text-sm text-white/60">Loading profile...</p>
          </div>
        ) : partnerProfile ? (
          <>
            {/* User Info */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#D83D75] p-[2px] mb-3 bg-[#4A1128]">
                {resolveAvatarUrl(partnerProfile) ? (
                  <img
                    src={resolveAvatarUrl(partnerProfile)!}
                    alt="avatar"
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#2D5A9E] flex items-center justify-center text-3xl">
                    🐉
                  </div>
                )}
              </div>
              <h2 className="text-white font-bold text-lg">
                {partnerProfile.username || "Stranger"}
              </h2>
              <p className="text-white/60 text-xs mt-1">
                Gender: {partnerProfile.gender || "others"}
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-2 mb-8">
              <GlowButton
                size="md"
                className="flex-1 text-sm font-bold tracking-wide rounded-2xl"
                glow={false}
                onClick={
                  relationStatus === "incoming"
                    ? handleAcceptFriend
                    : handleAddFriend
                }
                disabled={
                  relationStatus === "friends" || relationStatus === "outgoing"
                }
              >
                {relationStatus === "friends"
                  ? "Already Friends"
                  : relationStatus === "outgoing"
                    ? "Request Sent"
                    : relationStatus === "incoming"
                      ? "Accept Request"
                      : "Add Friend"}
              </GlowButton>
              {onReport && (
                <button
                  onClick={onReport}
                  title="Report user"
                  className="w-12 h-12 bg-[#4A1128] rounded-2xl flex items-center justify-center text-white hover:bg-[#5A1532] transition-colors"
                >
                  <MoreHorizontal size={24} />
                </button>
              )}
            </div>

            {/* Interests — hidden if the partner turned off interest sharing */}
            {partnerProfile.interestsEnabled !== false && (
              <div className="flex flex-col items-center">
                <h3 className="text-white/80 text-xs font-bold tracking-[0.2em] mb-4 uppercase">
                  Vibes
                </h3>
                <div className="bg-[#4A1128] w-full rounded-2xl p-4">
                  <div className="grid grid-cols-2 gap-3">
                    {partnerProfile.vibes && partnerProfile.vibes.length > 0 ? (
                      partnerProfile.vibes.map((vibe: string, idx: number) => (
                        <InterestTag
                          key={idx}
                          label={vibe}
                          selected={true}
                          className="bg-[#D83D75] text-white border-none w-full justify-center"
                        />
                      ))
                    ) : (
                      <p className="col-span-2 text-white/40 text-xs text-center">
                        No vibes selected.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-10 text-white">
            <p className="text-sm text-white/60">
              No active partner profile found.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
