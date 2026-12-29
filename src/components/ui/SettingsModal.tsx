import React, { useState } from "react";
import { User, Link2, Lock, Ban } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { firestore } from "@/lib/firebase";
import { doc, getDoc, type DocumentData } from "firebase/firestore";
import { ProfileSettingsPanel } from "@/components/ui/settings/ProfileSettingsPanel";
import { AccountSettingsPanel } from "@/components/ui/settings/AccountSettingsPanel";
import { PrivacySettingsPanel } from "@/components/ui/settings/PrivacySettingsPanel";
import { BlockedSettingsPanel } from "@/components/ui/settings/BlockedSettingsPanel";
import { ReferenceModal } from "@/components/ui/ReferenceComponents";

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
  const [view, setView] = useState<View>("profile");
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
      setView("profile");
      fetchProfile();
    }
  }

  if (!isOpen) return null;

  const handleChildSaved = () => {
    fetchProfile();
    onSaved?.();
  };

  return (
    // Fixed height (not content-driven) so switching tabs never resizes the dialog.
    <ReferenceModal isOpen={isOpen} title="Settings" onClose={onClose} dialogClassName="h-[85vh] sm:h-[min(680px,90vh)] lg:h-[calc(100vh-72px)] lg:max-w-[calc(100vw-32px)] lg:p-10">
      <div className="grid gap-6 sm:grid-cols-[220px_minmax(0,1fr)]">
        {/* Phones: one horizontally scrollable row of tabs. sm+: vertical list. */}
        <nav className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-col sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0">
          {MENU_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-left transition-colors sm:gap-3 sm:px-5 sm:py-4 ${view === item.id ? "border-ys-accent-hover bg-ys-border text-white" : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10"}`}
            >
              {item.icon}
              <span className="text-sm font-semibold">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          <h3 className="mb-5 text-2xl font-bold text-white">{TITLES[view]}</h3>
          {view === "profile" && <ProfileSettingsPanel profile={profile} onSaved={handleChildSaved} />}
          {view === "account" && <AccountSettingsPanel />}
          {view === "privacy" && <PrivacySettingsPanel profile={profile} onDeleted={onClose} />}
          {view === "blocked" && user && <BlockedSettingsPanel userId={user.uid} />}
        </div>
      </div>
      <footer className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-xs text-white/60">
        {[["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"], ["/refund", "Refund Policy"]].map(([href, label]) => (
          <a key={href} href={href} target="_blank" rel="noopener" className="hover:text-white hover:underline">{label}</a>
        ))}
      </footer>
    </ReferenceModal>
  );
}
