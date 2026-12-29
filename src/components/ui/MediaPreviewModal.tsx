import { useState, useEffect } from 'react';
import { X, Eye, ArrowUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MediaPreviewModalProps {
  file: File;
  isUploading: boolean;
  onSend: (caption: string, viewOnce: boolean) => void;
  onCancel: () => void;
}

export function MediaPreviewModal({ file, isUploading, onSend, onCancel }: MediaPreviewModalProps) {
  const [caption, setCaption] = useState('');
  const [viewOnce, setViewOnce] = useState(false);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const isVideo = file.type.startsWith('video/');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const frameId = requestAnimationFrame(() => {
      setObjectUrl(url);
    });
    return () => {
      cancelAnimationFrame(frameId);
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const handleSend = () => {
    if (!isUploading) onSend(caption.trim(), viewOnce);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/96 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <button
          onClick={onCancel}
          disabled={isUploading}
          className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors disabled:opacity-50"
        >
          <X size={20} />
        </button>
        <span className="text-white/50 text-sm font-medium">{isVideo ? 'Video' : 'Photo'}</span>
        <div className="w-9" />
      </div>

      {/* Preview */}
      <div className="flex-1 flex items-center justify-center p-4 overflow-hidden min-h-0">
        {objectUrl && (
          isVideo ? (
            <video
              src={objectUrl}
              controls
              className="max-w-full max-h-full rounded-xl object-contain"
            />
          ) : (
            <img
              src={objectUrl}
              alt="preview"
              className="max-w-full max-h-full rounded-xl object-contain"
            />
          )
        )}
      </div>

      {/* Bottom controls */}
      <div className="shrink-0 px-4 pb-8 pt-3 space-y-3">
        <button
          onClick={() => setViewOnce(v => !v)}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors',
            viewOnce
              ? 'bg-primary/20 border-primary/40 text-primary'
              : 'bg-white/5 border-white/10 text-white/50 hover:text-white/80'
          )}
        >
          <Eye size={15} />
          {viewOnce ? 'View once · on' : 'View once'}
          {viewOnce && (
            <span className="ml-1 w-4 h-4 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center">1</span>
          )}
        </button>

        <div className="flex items-center gap-2 bg-ys-deep border border-ys-border/60 rounded-2xl px-4 py-3 focus-within:border-ys-neon transition-colors">
          <input
            type="text"
            value={caption}
            onChange={e => setCaption(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
            placeholder="Add a caption..."
            disabled={isUploading}
            className="flex-1 bg-transparent outline-none text-white placeholder:text-ys-muted text-sm disabled:opacity-50"
            autoFocus
          />
          <button
            onClick={handleSend}
            disabled={isUploading}
            className={cn(
              'shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all',
              isUploading
                ? 'bg-primary/50 text-white/50 cursor-not-allowed'
                : 'bg-primary hover:bg-primary-hover text-white shadow-glow-primary active:scale-95'
            )}
          >
            {isUploading
              ? <Loader2 size={15} className="animate-spin" />
              : <ArrowUp size={15} />
            }
          </button>
        </div>
      </div>
    </div>
  );
}
