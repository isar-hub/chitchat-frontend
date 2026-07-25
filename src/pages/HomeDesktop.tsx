import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { InterestTag } from "@/components/ui/InterestTag";
import {
  MessageSquare,
  Video,
  Sparkles,
  Book,
  Dumbbell,
  Palette,
  Gamepad2,
  Music,
} from "lucide-react";

import { useAuthStore } from "../store/authStore";
import { firestore } from "@/lib/firebase";
import { doc, getDoc, type DocumentData } from "firebase/firestore";
import { PremiumModal } from "@/components/ui/PremiumModal";

export default function HomeDesktop() {
  const navigate = useNavigate();
  const { user, myGender } = useAuthStore();
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [dbProfile, setDbProfile] = useState<DocumentData | null>(null);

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
          if (snap.exists()) setDbProfile(snap.data());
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
    // Pass queue params to Chat — Chat will call joinQueue() after isConnected is true.
    // Do NOT call connect() or joinQueue() here: isConnected is false at this point
    // (the Firebase .info/connected callback is async) so the joinQueue call would
    // silently be dropped.
    navigate("/chat", {
      state: {
        phase: "searching",
        queueParams: {
          gender: myGender || "male",
          interest: "both",
          vibes: vibes.filter((v) => v.selected).map((v) => v.label),
        },
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-6 pb-2">
        <div>
          <p className="text-white/40 text-sm font-medium">Good to see you</p>
          <h1 className="text-white font-bold text-xl leading-tight">
            {dbProfile?.username || user?.displayName || "Stranger"}
          </h1>
        </div>
        <button className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:border-white/20 transition-colors">
          <Sparkles size={18} />
        </button>
      </div>

      {/* ── Hero card ───────────────────────────────────────────────────────── */}
      <div className="mx-4 mt-4 rounded-3xl bg-gradient-to-br from-[#3D1230] to-[#1E0E1F] border border-white/5 p-6 shadow-xl">
        <p className="text-white/50 text-sm font-medium mb-1">
          Ready to meet someone?
        </p>
        <h2 className="text-white font-bold text-2xl leading-snug mb-5">
          Start a real conversation
          <br />
          with a stranger
        </h2>

        <div className="flex gap-3">
          <button
            onClick={handleStartChat}
            className="flex-1 h-12 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-glow-primary"
          >
            <MessageSquare size={18} />
            Start Chat
          </button>
          <button
            disabled
            title="Coming soon"
            className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/25 cursor-not-allowed"
          >
            <Video size={18} />
          </button>
        </div>
      </div>

      {/* ── Your vibes ──────────────────────────────────────────────────────── */}
      <div className="px-4 mt-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-white/60 text-xs font-semibold uppercase tracking-widest">
            Your Vibes
          </p>
          <p className="text-white/30 text-xs">shown to your match</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {vibes.map((vibe) => (
            <InterestTag
              key={vibe.id}
              label={vibe.label}
              icon={vibe.icon}
              selected={vibe.selected}
              onClick={() => toggleVibe(vibe.id)}
            />
          ))}
        </div>
      </div>

      {/* ── Profile preview ─────────────────────────────────────────────────── */}
      {dbProfile && (
        <div className="mx-4 mt-5 rounded-2xl bg-white/3 border border-white/5 p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center text-primary font-bold text-base shrink-0">
            {(dbProfile.username || user?.displayName || "G")[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-white font-semibold text-sm truncate">
              {dbProfile.username || user?.displayName || "Guest"}
            </p>
            <p className="text-white/40 text-xs capitalize">
              {dbProfile.gender || "others"}
            </p>
          </div>
          <div className="ml-auto shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              <span className="text-green-400 text-xs font-medium">Online</span>
            </div>
          </div>
        </div>
      )}

      <PremiumModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
      />
    </div>
  );
}
