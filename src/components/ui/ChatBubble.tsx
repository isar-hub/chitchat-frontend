import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ViewOnceViewer } from '@/components/ui/ViewOnceViewer';

export type ChatBubbleType = 'user' | 'partner' | 'system';

interface ChatBubbleProps {
  type: ChatBubbleType;
  message: string;
  imageUrl?: string;
  videoUrl?: string;
  viewOnce?: boolean;
  viewed?: boolean;
  onView?: () => void;
  time?: string;
  partnerName?: string;
}

export function ChatBubble({ type, message, imageUrl, videoUrl, viewOnce, viewed, onView, time, partnerName }: ChatBubbleProps) {
  const [showViewer, setShowViewer] = useState(false);

  if (type === 'system') {
    return (
      <div className="flex items-center gap-3 my-4 px-2">
        <div className="flex-1 h-px bg-white/10" />
        <span className="text-white/40 text-xs font-medium whitespace-nowrap px-1">{message}</span>
        <div className="flex-1 h-px bg-white/10" />
      </div>
    );
  }

  const isUser = type === 'user';
  const hasMedia = !!(imageUrl || videoUrl);

  const handleCloseViewer = () => {
    setShowViewer(false);
    onView?.();
  };

  return (
    <div className={cn('flex w-full mb-1.5', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[75%] flex flex-col', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed',
            isUser
              ? 'bg-primary text-white rounded-br-sm shadow-sm'
              : 'bg-[#2A1D27] text-white rounded-bl-sm border border-white/5'
          )}
        >
          {viewOnce ? (
            viewed ? (
              <div className="flex items-center gap-2 px-1 py-1.5 text-white/40 text-sm mb-1 w-40">
                <EyeOff size={15} />
                <span>Opened</span>
              </div>
            ) : isUser ? (
              <div className="flex items-center gap-2 px-1 py-1.5 text-white/70 text-sm mb-1 w-40">
                <Eye size={15} />
                <span>{videoUrl ? 'Video' : 'Photo'} · view once</span>
              </div>
            ) : (
              <button
                onClick={() => setShowViewer(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/20 hover:bg-black/30 border border-white/10 text-white text-sm mb-1 w-40 transition-colors"
              >
                <Eye size={15} />
                <span>Tap to view</span>
              </button>
            )
          ) : hasMedia ? (
            <>
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt="attached"
                  className="max-w-full rounded-xl max-h-60 object-contain mb-2"
                />
              )}
              {videoUrl && (
                <video
                  src={videoUrl}
                  controls
                  className="max-w-full rounded-xl max-h-60 bg-black mb-2"
                />
              )}
            </>
          ) : null}
          {message && <span>{message}</span>}
        </div>
        {time && (
          <span className="text-[10px] text-white/30 mt-1 px-1">{time}</span>
        )}
      </div>

      {showViewer && (
        <ViewOnceViewer imageUrl={imageUrl} videoUrl={videoUrl} onClose={handleCloseViewer} />
      )}
    </div>
  );
}
