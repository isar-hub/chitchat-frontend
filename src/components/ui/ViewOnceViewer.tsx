import { useEffect, useState } from 'react';
import { X, EyeOff } from 'lucide-react';

interface ViewOnceViewerProps {
  imageUrl?: string;
  videoUrl?: string;
  onClose: () => void;
}

/**
 * Full-screen viewer for "view once" media. Once closed, the caller deletes the
 * media from the message (it can't be opened again). While the tab/window loses
 * focus the media is hidden — a best-effort deterrent against screenshots/recording.
 */
export function ViewOnceViewer({ imageUrl, videoUrl, onClose }: ViewOnceViewerProps) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) setHidden(true);
    };
    const handleBlur = () => setHidden(true);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
      onContextMenu={e => e.preventDefault()}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10"
      >
        <X size={20} />
      </button>

      {hidden ? (
        <div className="flex flex-col items-center gap-3 text-white/60 text-center px-6">
          <EyeOff size={36} />
          <p className="text-sm">Content hidden — return to this tab to view</p>
        </div>
      ) : (
        <>
          {imageUrl && (
            <img
              src={imageUrl}
              alt="view-once"
              draggable={false}
              className="max-w-full max-h-full object-contain select-none"
            />
          )}
          {videoUrl && (
            <video
              src={videoUrl}
              controls
              autoPlay
              controlsList="nodownload noremoteplayback"
              className="max-w-full max-h-full"
            />
          )}
        </>
      )}

      <div className="absolute bottom-6 left-0 right-0 text-center text-white/40 text-xs px-6">
        This disappears after you close it
      </div>
    </div>
  );
}
