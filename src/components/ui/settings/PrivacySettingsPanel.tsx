import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { firestore } from '@/lib/firebase';
import { doc, setDoc, type DocumentData } from 'firebase/firestore';
import { ReferenceSwitch } from '@/components/ui/ReferenceComponents';

interface PrivacySettingsPanelProps {
  profile: DocumentData | null;
  onDeleted: () => void;
}

export function PrivacySettingsPanel({ profile, onDeleted }: PrivacySettingsPanelProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [allowFriendRequests, setAllowFriendRequests] = useState(profile?.allowFriendRequests !== false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-sync local toggle state when the profile prop loads/changes (profile arrives async after mount).
  const [syncedValue, setSyncedValue] = useState(profile?.allowFriendRequests);
  if (syncedValue !== profile?.allowFriendRequests) {
    setSyncedValue(profile?.allowFriendRequests);
    setAllowFriendRequests(profile?.allowFriendRequests !== false);
  }

  const handleToggle = async (next: boolean) => {
    if (!user) return;
    const previous = allowFriendRequests;
    setAllowFriendRequests(next);
    try {
      await setDoc(doc(firestore, 'users', user.uid), { allowFriendRequests: next }, { merge: true });
    } catch (toggleError) {
      setAllowFriendRequests(previous);
      setError((toggleError as Error).message || 'Could not update friend request settings.');
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    setDeleting(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/account`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to delete account');
      await logout();
      onDeleted();
      navigate('/');
    } catch (err) {
      const error = err as Error;
      setError(error.message || 'Failed to delete account. Please try again.');
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-white font-bold mb-1">Friend Requests</p>
        <div className="flex items-center justify-between bg-[#4A1128] rounded-2xl px-4 py-4 gap-3">
          <p className="text-white/60 text-sm">Anyone can send you a request</p>
          <ReferenceSwitch checked={allowFriendRequests} onChange={handleToggle} label="Allow friend requests" />
        </div>
      </div>

      <div>
        <p className="text-white font-bold mb-1">Account Removal</p>
        <div className="flex items-center justify-between bg-[#4A1128] rounded-2xl px-4 py-4 gap-3">
          <p className="text-white/60 text-sm">permanently delete your account</p>
          {confirmingDelete ? (
            <div className="flex gap-2 shrink-0">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-3 py-1.5 rounded-lg bg-red-500 text-white text-xs font-semibold hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs font-semibold hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmingDelete(true)}
              className="px-4 py-2 rounded-xl border border-red-500 text-red-400 text-sm font-semibold hover:bg-red-500/10 transition-colors shrink-0"
            >
              Delete
            </button>
          )}
        </div>
        {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
      </div>
    </div>
  );
}
