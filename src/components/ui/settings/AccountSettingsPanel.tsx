import { useAuthStore } from '@/store/authStore';

export function AccountSettingsPanel() {
  const { user } = useAuthStore();
  const signInMethod = user?.isAnonymous ? 'Guest' : (user?.email || 'Google');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-white font-bold mb-2">Signed in as</p>
        <div className="bg-[#4A1128] rounded-2xl px-4 py-3">
          <p className="text-white/70 text-sm">{signInMethod}</p>
        </div>
      </div>

      <div>
        <p className="text-white font-bold mb-2">Linked Accounts</p>
        <div className="flex items-center justify-between bg-[#4A1128] rounded-2xl px-4 py-4 opacity-60">
          <div>
            <p className="text-white font-semibold text-sm">Connect more sign-in methods</p>
            <p className="text-white/40 text-xs">Link additional accounts to this profile</p>
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-white/10 text-white/60 text-xs font-semibold shrink-0">Coming soon</span>
        </div>
      </div>
    </div>
  );
}
