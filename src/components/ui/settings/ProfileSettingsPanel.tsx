import React, { useState } from "react";
import {
  Gamepad2,
  Heart,
  Music,
  MessageCircle,
  Coffee,
  Sparkles,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useFriendStore } from "@/store/friendStore";
import { firestore } from "@/lib/firebase";
import { doc, setDoc, type DocumentData } from "firebase/firestore";
import { resolveAvatarUrl } from "@/lib/avatars";
import { InterestTag } from "@/components/ui/InterestTag";
import { GlowButton } from "@/components/ui/GlowButton";
import { AvatarPickerModal } from "@/components/ui/settings/AvatarPickerModal";
import { cn } from "@/lib/utils";

const AVAILABLE_VIBES = [
  { label: "Gaming", icon: <Gamepad2 size={16} /> },
  { label: "Romantic", icon: <Heart size={16} /> },
  { label: "Music", icon: <Music size={16} /> },
  { label: "Deep Talk", icon: <MessageCircle size={16} /> },
  { label: "Chilled", icon: <Coffee size={16} /> },
  { label: "Funny", icon: <Sparkles size={16} /> },
];

interface ProfileSettingsPanelProps {
  profile: DocumentData | null;
  onSaved: () => void;
}

export function ProfileSettingsPanel({
  profile,
  onSaved,
}: ProfileSettingsPanelProps) {
  const { user } = useAuthStore();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [username, setUsername] = useState(profile?.username || "");
  const [isEditingVibes, setIsEditingVibes] = useState(false);
  const [vibes, setVibes] = useState<string[]>(profile?.vibes || []);
  const [saving, setSaving] = useState(false);

  const avatarUrl = resolveAvatarUrl(profile);
  const hasCustomAvatar = !!profile?.profileImageUrl;
  const interestsEnabled = profile?.interestsEnabled !== false;

  // Friends/pending-requests keep their own denormalized copy of your profile
  // (for fast list rendering) — push changes out so those copies don't go stale.
  const propagate = (
    overrides: Partial<{
      username: string;
      profileImageUrl: string | null;
    }> = {},
  ) => {
    if (!user) return;
    useFriendStore.getState().propagateProfileUpdate(user.uid, {
      username: overrides.username ?? profile?.username ?? "User",
      profileImageUrl:
        overrides.profileImageUrl !== undefined
          ? overrides.profileImageUrl
          : avatarUrl,
      gender: profile?.gender || "others",
    });
  };

  const handleSaveUsername = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const nextUsername = username || "Stranger";
      await setDoc(
        doc(firestore, "users", user.uid),
        { username: nextUsername },
        { merge: true },
      );
      propagate({ username: nextUsername });
      setIsEditingUsername(false);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVibe = (label: string) => {
    setVibes((v) =>
      v.includes(label) ? v.filter((x) => x !== label) : [...v, label],
    );
  };

  const handleSaveVibes = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(
        doc(firestore, "users", user.uid),
        { vibes },
        { merge: true },
      );
      setIsEditingVibes(false);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleInterests = async (next: boolean) => {
    if (!user) return;
    await setDoc(
      doc(firestore, "users", user.uid),
      { interestsEnabled: next },
      { merge: true },
    );
    onSaved();
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    await setDoc(
      doc(firestore, "users", user.uid),
      { profileImageUrl: null },
      { merge: true },
    );
    propagate({ profileImageUrl: profile?.presetAvatarUrl ?? null });
    onSaved();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Avatar */}
      <div>
        <p className="text-white font-bold mb-3">Avatar</p>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#D83D75] p-[2px] bg-[#4A1128] shrink-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="avatar"
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              <div className="w-full h-full rounded-full flex items-center justify-center text-2xl bg-[#2D5A9E]">
                👻
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setIsPickerOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#D83D75] text-white text-sm font-semibold hover:bg-[#c22f65] transition-colors"
            >
              change
            </button>
            <button
              onClick={handleRemoveAvatar}
              disabled={!hasCustomAvatar}
              className="px-4 py-2 rounded-xl border border-[#D83D75] text-[#D83D75] text-sm font-semibold hover:bg-[#D83D75]/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Remove
            </button>
          </div>
        </div>
      </div>

      {/* Username */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-white font-bold">Username</p>
          {!isEditingUsername && (
            <button
              onClick={() => {
                setUsername(profile?.username || "");
                setIsEditingUsername(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#D83D75] text-white text-xs font-semibold hover:bg-[#c22f65] transition-colors"
            >
              Edit
            </button>
          )}
        </div>
        {isEditingUsername ? (
          <div className="flex gap-2">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="flex-1 bg-[#4A1128] border border-white/10 focus:border-[#D83D75] rounded-xl px-4 py-2.5 text-white outline-none transition-colors"
            />
            <GlowButton
              size="sm"
              onClick={handleSaveUsername}
              disabled={saving}
            >
              Save
            </GlowButton>
          </div>
        ) : (
          <p className="text-white/70">{profile?.username || "User"}</p>
        )}
      </div>

      {/* Interests */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <p className="text-white font-bold">Interests</p>
            <span className="text-white/40 text-xs">
              ({interestsEnabled ? "on" : "off"})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleToggleInterests(!interestsEnabled)}
              className={cn(
                "w-11 h-6 rounded-full transition-colors relative shrink-0",
                interestsEnabled ? "bg-[#D83D75]" : "bg-white/10",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform",
                  interestsEnabled ? "translate-x-[22px]" : "translate-x-0.5",
                )}
              />
            </button>
            {!isEditingVibes && (
              <button
                onClick={() => {
                  setVibes(profile?.vibes || []);
                  setIsEditingVibes(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#D83D75] text-white text-xs font-semibold hover:bg-[#c22f65] transition-colors"
              >
                Edit
              </button>
            )}
          </div>
        </div>
        {isEditingVibes ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              {AVAILABLE_VIBES.map((vibe) => {
                const isSelected = vibes.includes(vibe.label);
                return (
                  <InterestTag
                    key={vibe.label}
                    icon={vibe.icon}
                    label={vibe.label}
                    selected={isSelected}
                    onClick={() => handleToggleVibe(vibe.label)}
                    className={cn(
                      "w-full justify-center text-xs font-bold py-3 transition-all",
                      isSelected
                        ? "bg-[#D83D75] text-white border-none"
                        : "bg-[#4A1128] text-white/60 hover:text-white border-white/5",
                    )}
                  />
                );
              })}
            </div>
            <GlowButton size="sm" onClick={handleSaveVibes} disabled={saving}>
              Save Interests
            </GlowButton>
          </div>
        ) : (
          <p className="text-white/40 text-sm">
            you have {profile?.vibes?.length || 0} interests
          </p>
        )}
      </div>

      <AvatarPickerModal
        isOpen={isPickerOpen}
        hasCustomAvatar={hasCustomAvatar}
        onClose={() => setIsPickerOpen(false)}
        onAvatarResolved={(url) => propagate({ profileImageUrl: url })}
        onSaved={() => {
          setIsPickerOpen(false);
          onSaved();
        }}
      />
    </div>
  );
}
