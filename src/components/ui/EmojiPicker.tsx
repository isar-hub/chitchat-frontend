import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const CATEGORIES: { label: string; icon: string; emojis: string[] }[] = [
  {
    label: 'Smileys',
    icon: '😀',
    emojis: ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤔','🤨','😐','😑','😶','🙄','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤩','🤯','😬','😴','🥱','😷','🤒','🤕','🥳','😎','🤓','🧐'],
  },
  {
    label: 'Gestures',
    icon: '👍',
    emojis: ['👍','👎','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👏','🙌','👐','🤲','🙏','✊','👊','🤝','👋','🤚','🖐️','💪','🫶'],
  },
  {
    label: 'Hearts',
    icon: '❤️',
    emojis: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💋'],
  },
  {
    label: 'Animals',
    icon: '🐶',
    emojis: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐔','🐧','🦄','🐝'],
  },
  {
    label: 'Food',
    icon: '🍕',
    emojis: ['🍎','🍕','🍔','🍟','🌮','🌯','🍿','🍩','🍪','🍫','🍓','🍇','🍉','🥑','🍌','🍒','🍑','🍰','🧋','☕'],
  },
  {
    label: 'Activities',
    icon: '🎉',
    emojis: ['🎉','🎊','🎈','🎁','🔥','💯','✨','⭐','🌟','💫','🎵','🎶','⚽','🏀','🎮','📷','📱','💤','🚀','🌈'],
  },
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPicker({ onSelect, onClose }: EmojiPickerProps) {
  const [activeCategory, setActiveCategory] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={containerRef}
      className="absolute bottom-full left-0 mb-2 w-72 max-h-72 bg-ys-deep border border-ys-border/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50"
    >
      <div className="flex border-b border-white/5 px-1 pt-1 gap-1 overflow-x-auto no-scrollbar">
        {CATEGORIES.map((cat, idx) => (
          <button
            key={cat.label}
            onClick={() => setActiveCategory(idx)}
            title={cat.label}
            className={cn(
              'shrink-0 w-9 h-9 flex items-center justify-center text-lg rounded-lg transition-colors mb-1',
              activeCategory === idx ? 'bg-primary/20 border border-primary/30' : 'hover:bg-white/5'
            )}
          >
            {cat.icon}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 p-2 overflow-y-auto no-scrollbar">
        {CATEGORIES[activeCategory].emojis.map((emoji, idx) => (
          <button
            key={`${emoji}-${idx}`}
            onClick={() => onSelect(emoji)}
            className="text-xl leading-none hover:bg-white/10 rounded-lg p-1.5 transition-colors"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
