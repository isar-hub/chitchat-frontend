import { useState } from 'react';
import { EyeOff, User } from 'lucide-react';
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
}

// YapShap chat look: outlined avatar beside every message, soft magenta-maroon pills,
// the sender's own messages slightly brighter.
const BUBBLE = { user: 'bg-ys-raised', partner: 'bg-ys-surface' } as const;

export function ChatAvatar() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ys-neon text-ys-neon" aria-hidden="true">
      <User size={18} strokeWidth={1.8} />
    </div>
  );
}

/** The partner's "typing…" indicator, styled as one of their bubbles. */
export function TypingBubble() {
  return (
    <div className="mb-2.5 flex items-center gap-2">
      <ChatAvatar />
      <div className={cn('flex items-center gap-1 rounded-[22px] px-4 py-3.5', BUBBLE.partner)}>
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="block h-1.5 w-1.5 rounded-full bg-ys-soft"
            style={{ animation: `typingBounce 1.2s ease-in-out ${i * 0.15}s infinite` }}
          />
        ))}
      </div>
    </div>
  );
}

export function ChatBubble({ type, message, imageUrl, videoUrl, viewOnce, viewed, onView, time }: ChatBubbleProps) {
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
  const mediaLabel = videoUrl ? 'video' : 'photo';

  const handleCloseViewer = () => {
    setShowViewer(false);
    onView?.();
  };

  // View-once media: a dashed card instead of the media itself.
  const viewOnceCard = viewOnce && (
    <div className="flex min-w-[13rem] items-center gap-3 rounded-[18px] border border-dashed border-ys-dashed/80 px-4 py-3">
      <EyeOff size={24} className="shrink-0 text-ys-icon" />
      <div className="text-sm leading-snug">
        {viewed ? (
          <p className="text-white/60">Opened · this {mediaLabel} has disappeared</p>
        ) : isUser ? (
          <p className="text-white/90">This {mediaLabel} will disappear after it's viewed</p>
        ) : (
          <>
            <p className="text-white/90">This {mediaLabel} will disappear after viewing</p>
            <button onClick={() => setShowViewer(true)} className="mt-1 font-semibold text-ys-ring hover:text-white">
              Tap to view
            </button>
          </>
        )}
      </div>
    </div>
  );

  const media = !viewOnce && hasMedia && (
    <>
      {imageUrl && <img src={imageUrl} alt="Shared photo" className="max-h-64 max-w-full rounded-[18px] object-cover" />}
      {videoUrl && <video src={videoUrl} controls className="max-h-64 max-w-full rounded-[18px] bg-black" />}
    </>
  );

  const framed = viewOnce || hasMedia; // media and view-once cards sit in a padded frame
  const timeStamp = time && <span className="text-[10px] text-ys-soft">{time}</span>;

  return (
    <div className={cn('mb-2.5 flex w-full items-center gap-2', isUser && 'flex-row-reverse')}>
      <ChatAvatar />
      <div className={cn('flex min-w-0 max-w-[75%] items-end gap-2', isUser && 'flex-row-reverse')}>
        <div className={cn('min-w-0 text-[15px] leading-relaxed text-white', BUBBLE[type], framed ? 'rounded-[22px] p-1.5' : 'rounded-[22px] px-4 py-2.5')}>
          {viewOnceCard}
          {media}
          {message && (
            <p className={cn('break-words', framed && 'px-2.5 pb-1 pt-1.5')}>
              {message}
              {/* Own messages carry their time inside the bubble, as in the design. */}
              {isUser && !framed && timeStamp && <span className="ml-2.5 inline-block translate-y-0.5">{timeStamp}</span>}
            </p>
          )}
          {isUser && framed && timeStamp && <div className="px-2.5 pb-1 text-right">{timeStamp}</div>}
          {isUser && !framed && !message && timeStamp}
        </div>
        {/* The partner's time sits just outside their bubble. */}
        {!isUser && timeStamp && <span className="shrink-0 pb-1">{timeStamp}</span>}
      </div>

      {showViewer && (
        <ViewOnceViewer imageUrl={imageUrl} videoUrl={videoUrl} onClose={handleCloseViewer} />
      )}
    </div>
  );
}
