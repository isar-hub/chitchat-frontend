import { useState } from 'react';
import { Lock, Pencil } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export function AccountSettingsPanel() {
  const { user, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);
  const isGuest = !!user?.isAnonymous;
  const googleAccount = user?.providerData.find((p) => p.providerId === 'google.com');
  const signInMethod = isGuest ? 'Guest' : (user?.email || 'Google');

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-white font-bold mb-2">Signed in as</p>
        <div className="bg-[#4A1128] rounded-2xl px-4 py-3">
          <p className="text-white/70 text-sm">{signInMethod}</p>
        </div>
      </div>

      <div>
        <p className="text-white font-bold mb-2">Linked Account</p>
        {googleAccount ? (
          <div className="flex items-center justify-between bg-[#4A1128] rounded-2xl px-4 py-4 gap-3">
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm">Google</p>
              <p className="text-white/50 text-xs truncate">{googleAccount.email}</p>
            </div>
            <Pencil size={16} className="text-white/40 shrink-0" />
          </div>
        ) : (
          <div className="flex items-center justify-between bg-[#4A1128] rounded-2xl px-4 py-4 opacity-60">
            <div>
              <p className="text-white font-semibold text-sm">Connect more sign-in methods</p>
              <p className="text-white/40 text-xs">Link additional accounts to this profile</p>
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-white/10 text-white/60 text-xs font-semibold shrink-0">Coming soon</span>
          </div>
        )}
      </div>

      <button
        onClick={handleLogout}
        disabled={loggingOut}
        className="w-full py-3 rounded-2xl border border-primary text-primary font-semibold hover:bg-primary/10 transition-colors disabled:opacity-50"
      >
        {loggingOut ? 'Logging out...' : 'Log out'}
      </button>

      <p className="flex items-center justify-center gap-2 text-white/50 text-xs">
        <Lock size={12} />
        All data are safe & private
      </p>
    </div>
  );
}
