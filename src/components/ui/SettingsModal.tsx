import React, { useState } from "react";
import { X, ChevronLeft, User, Link2, Lock, Ban, Search } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { firestore } from "@/lib/firebase";
import { doc, getDoc, type DocumentData } from "firebase/firestore";
import { resolveAvatarUrl } from "@/lib/avatars";
import { ProfileSettingsPanel } from "@/components/ui/settings/ProfileSettingsPanel";
import { AccountSettingsPanel } from "@/components/ui/settings/AccountSettingsPanel";
import { PrivacySettingsPanel } from "@/components/ui/settings/PrivacySettingsPanel";
import { BlockedSettingsPanel } from "@/components/ui/settings/BlockedSettingsPanel";

type View = "root" | "profile" | "account" | "privacy" | "blocked";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

const MENU_ITEMS: {
  id: View;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "profile",
    label: "Profile",
    subtitle: "avatars, username, interest",
    icon: <User size={20} />,
  },
  {
    id: "account",
    label: "Account",
    subtitle: "Linked Accounts",
    icon: <Link2 size={20} />,
  },
  {
    id: "privacy",
    label: "Privacy",
    subtitle: "account delete, friend Request",
    icon: <Lock size={20} />,
  },
  {
    id: "blocked",
    label: "Blocked",
    subtitle: "Unblock-list,unblock",
    icon: <Ban size={20} />,
  },
];

const TITLES: Record<View, string> = {
  root: "settings",
  profile: "Profile",
  account: "Account",
  privacy: "Privacy",
  blocked: "Blocked",
};

export function SettingsModal({
  isOpen,
  onClose,
  onSaved,
}: SettingsModalProps) {
  const { user } = useAuthStore();
  const [view, setView] = useState<View>("root");
  const [search, setSearch] = useState("");
  const [profile, setProfile] = useState<DocumentData | null>(null);

  const fetchProfile = () => {
    if (!user) return;
    getDoc(doc(firestore, "users", user.uid))
      .then((snap) => {
        if (snap.exists()) setProfile(snap.data());
      })
      .catch(() => {});
  };

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setView("root");
      setSearch("");
      fetchProfile();
    }
  }

  if (!isOpen) return null;

  const handleChildSaved = () => {
    fetchProfile();
    onSaved?.();
  };

  const filteredItems = MENU_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(search.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="absolute inset-x-0 bottom-0 z-50 flex flex-col pointer-events-auto">
      <div className="fixed inset-0 bg-black/40 -z-10" onClick={onClose} />

      <div className="bg-[#6B1A3B] w-full rounded-t-3xl pt-6 pb-8 px-6 shadow-[0_-10px_40px_rgba(0,0,0,0.3)] animate-in slide-in-from-bottom-full duration-300 max-h-[85vh] overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-center relative mb-6">
          {view !== "root" && (
            <button
              onClick={() => setView("root")}
              className="absolute left-0 text-white/70 hover:text-white transition-colors"
            >
              <ChevronLeft size={22} />
            </button>
          )}
          <h2 className="text-white text-xl font-bold">{TITLES[view]}</h2>
          <button
            onClick={onClose}
            className="absolute right-0 text-white/70 hover:text-white transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        {view === "root" && (
          <>
            {/* Avatar + username */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#D83D75] p-[2px] mb-2 bg-[#4A1128]">
                {resolveAvatarUrl(profile) ? (
                  <img
                    src={resolveAvatarUrl(profile)!}
                    alt="avatar"
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full rounded-full flex items-center justify-center text-2xl bg-[#2D5A9E]">
                    👻
                  </div>
                )}
              </div>
              <p className="text-white font-semibold">
                {profile?.username || "User"}
              </p>
            </div>

            {/* Search */}
            <div className="flex items-center gap-2 bg-[#4A1128] rounded-2xl px-4 py-3 mb-6">
              <Search size={16} className="text-white/40" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="bg-transparent outline-none border-none text-white placeholder:text-white/40 text-sm flex-1"
              />
            </div>

            {/* Menu rows */}
            <div className="flex flex-col gap-2">
              {filteredItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className="w-full flex items-center gap-4 bg-[#4A1128] hover:bg-[#5A1532] rounded-2xl px-4 py-4 text-left transition-colors"
                >
                  <div className="text-white/80">{item.icon}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold">{item.label}</p>
                    <p className="text-white/40 text-xs">{item.subtitle}</p>
                  </div>
                </button>
              ))}
              {filteredItems.length === 0 && (
                <p className="text-white/40 text-sm text-center py-6">
                  No settings found.
                </p>
              )}
            </div>
          </>
        )}

        {view === "profile" && (
          <ProfileSettingsPanel profile={profile} onSaved={handleChildSaved} />
        )}
        {view === "account" && <AccountSettingsPanel />}
        {view === "privacy" && (
          <PrivacySettingsPanel profile={profile} onDeleted={onClose} />
        )}
        {view === "blocked" && user && (
          <BlockedSettingsPanel userId={user.uid} />
        )}
      </div>
    </div>
  );
}
