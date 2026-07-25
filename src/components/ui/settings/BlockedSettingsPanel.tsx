import { useEffect, useState } from 'react';
import { UserX } from 'lucide-react';
import { database } from '@/lib/firebase';
import { ref, onValue, off, remove } from 'firebase/database';

interface BlockedUser {
  id: string;
  username: string;
  blockedAt: number;
}

interface BlockedSettingsPanelProps {
  userId: string;
}

export function BlockedSettingsPanel({ userId }: BlockedSettingsPanelProps) {
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);

  useEffect(() => {
    const blockedRef = ref(database, `users/${userId}/blocked`);
    onValue(blockedRef, (snap) => {
      const data = snap.val() || {};
      setBlocked(
        Object.keys(data)
          .map((id) => ({
            id,
            username: data[id]?.username || 'Stranger',
            blockedAt: data[id]?.blockedAt || 0,
          }))
          .sort((a, b) => b.blockedAt - a.blockedAt)
      );
    });
    return () => off(blockedRef);
  }, [userId]);

  const handleUnblock = (id: string) => {
    remove(ref(database, `users/${userId}/blocked/${id}`));
  };

  if (blocked.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <UserX size={32} className="text-white/10 mb-3" />
        <p className="text-white/30 text-sm">No blocked users</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {blocked.map((entry) => (
        <div key={entry.id} className="flex items-center justify-between bg-[#4A1128] rounded-2xl px-4 py-3">
          <p className="text-white font-semibold text-sm truncate">{entry.username}</p>
          <button
            onClick={() => handleUnblock(entry.id)}
            className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs font-semibold hover:text-white hover:border-white/20 transition-colors shrink-0"
          >
            Unblock
          </button>
        </div>
      ))}
    </div>
  );
}
