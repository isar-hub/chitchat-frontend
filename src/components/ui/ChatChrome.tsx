import type { ChangeEvent, ReactNode, RefObject } from 'react';
import { ArrowLeft, Paperclip, Send, Smile, User } from 'lucide-react';
import { cn } from '@/lib/utils';

// Shared header and message bar for every YapShap chat screen.

interface ChatHeaderProps {
  title: string;
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  avatarUrl?: string | null;
  /** Makes the avatar + name tappable (e.g. to open the partner's profile). */
  onTitleClick?: () => void;
  /** Buttons on the right (add friend, ⋮ menu…). Style them with `chatHeaderButton`. */
  actions?: ReactNode;
}

export const chatHeaderButton = 'flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50';

export function ChatHeader({ title, subtitle, onBack, backLabel = 'Back', avatarUrl, onTitleClick, actions }: ChatHeaderProps) {
  const identity = (
    <>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-ys-ring text-ys-ring">
        {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : <User size={22} strokeWidth={1.8} />}
      </div>
      <div className="min-w-0 text-left">
        <p className="truncate text-base font-semibold leading-tight">{title}</p>
        {subtitle && <p className="truncate text-xs text-ys-light">{subtitle}</p>}
      </div>
    </>
  );

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 bg-ys-header px-3 text-white shadow-md">
      {onBack && (
        <button onClick={onBack} aria-label={backLabel} className={chatHeaderButton}>
          <ArrowLeft size={22} />
        </button>
      )}
      {onTitleClick ? (
        <button onClick={onTitleClick} className="flex min-w-0 flex-1 items-center gap-3 rounded-full py-1 pr-2 transition-colors hover:bg-white/10">{identity}</button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{identity}</div>
      )}
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

interface ChatComposerProps {
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSend: () => void;
  onAttach?: () => void;
  onToggleEmoji?: () => void;
  emojiOpen?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  placeholder?: string;
  /** Rendered to the left of the bar (e.g. the Skip button in random chat). */
  before?: ReactNode;
}

export function ChatComposer({ value, onChange, onSend, onAttach, onToggleEmoji, emojiOpen, inputRef, placeholder = 'Type a message...', before }: ChatComposerProps) {
  const canSend = value.trim().length > 0;
  return (
    <div className="flex items-center gap-2">
      {before}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-2xl border border-ys-border bg-ys-deep py-1.5 pl-2 pr-1.5 transition-colors focus-within:border-ys-neon">
        {onAttach && (
          <button onClick={onAttach} aria-label="Send a photo or video" className="shrink-0 rounded-full p-1.5 text-ys-icon transition-colors hover:text-white">
            <Paperclip size={20} />
          </button>
        )}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={onChange}
          onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSend(); } }}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-white outline-none placeholder:text-ys-muted"
        />
        {onToggleEmoji && (
          <button onClick={onToggleEmoji} aria-label="Emoji" className={cn('shrink-0 rounded-full p-1.5 transition-colors', emojiOpen ? 'text-ys-neon' : 'text-ys-icon hover:text-white')}>
            <Smile size={22} />
          </button>
        )}
        <button
          onClick={onSend}
          disabled={!canSend}
          aria-label="Send"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ys-accent text-white transition-all hover:bg-ys-accent-hover active:scale-95 disabled:cursor-default disabled:active:scale-100"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
