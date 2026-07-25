import React, { useRef, useState } from 'react';
import { X, Upload, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { firestore } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { PRESET_AVATARS } from '@/lib/avatars';

interface AvatarPickerModalProps {
  isOpen: boolean;
  /** Whether the user currently has a custom uploaded photo (which always wins over a preset). */
  hasCustomAvatar?: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Fires with the new resolved (displayed) avatar URL whenever it actually changes, so callers can propagate it. */
  onAvatarResolved?: (url: string) => void;
}

export function AvatarPickerModal({ isOpen, hasCustomAvatar, onClose, onSaved, onAvatarResolved }: AvatarPickerModalProps) {
  const { user } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePickPreset = async (url: string) => {
    if (!user) return;
    await setDoc(doc(firestore, 'users', user.uid), { presetAvatarUrl: url }, { merge: true });
    // A custom photo always wins over the preset, so the displayed avatar only
    // actually changes here if there's no custom photo set.
    if (!hasCustomAvatar) onAvatarResolved?.(url);
    onSaved();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError(null);
    setIsUploading(true);
    try {
      const { url } = await uploadToCloudinary(file);
      await setDoc(doc(firestore, 'users', user.uid), { profileImageUrl: url }, { merge: true });
      onAvatarResolved?.(url);
      onSaved();
    } catch (err) {
      const error = err as Error;
      setError(error.message || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-[#6B1A3B] w-full max-w-sm rounded-3xl p-6 shadow-2xl relative border border-white/10 z-10">
        <button onClick={onClose} className="absolute right-4 top-4 text-white/60 hover:text-white transition-colors">
          <X size={22} />
        </button>
        <h3 className="text-white font-bold text-lg mb-4">Choose an avatar</h3>

        <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={handleFileSelect} />

        <div className="grid grid-cols-4 gap-3 mb-2 max-h-64 overflow-y-auto no-scrollbar">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="aspect-square rounded-full bg-[#4A1128] border-2 border-dashed border-white/20 flex items-center justify-center text-white/50 hover:text-white hover:border-white/40 transition-colors disabled:opacity-50"
          >
            {isUploading ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
          </button>
          {PRESET_AVATARS.map((url, idx) => (
            <button
              key={url}
              onClick={() => handlePickPreset(url)}
              className="aspect-square rounded-full overflow-hidden border-2 border-transparent hover:border-[#D83D75] transition-colors"
            >
              <img src={url} alt={`avatar ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
        {PRESET_AVATARS.length === 0 && (
          <p className="text-white/40 text-xs text-center py-4">No preset avatars yet — upload a photo instead.</p>
        )}
        {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
      </div>
    </div>
  );
}
