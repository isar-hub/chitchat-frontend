import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChatBubble } from '@/components/ui/ChatBubble';
import { useMatchHistoryStore } from '@/store/matchHistoryStore';

export default function MatchHistoryChat() {
  const navigate = useNavigate();
  const { historyId } = useParams<{ historyId: string }>();
  const entry = useMatchHistoryStore((state) =>
    state.entries.find((item) => item.id === historyId),
  );

  if (!entry) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-white/50">
        Match history is unavailable.
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full flex-col bg-background">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/5 bg-background/80 px-4 py-3 backdrop-blur">
        <button
          onClick={() => navigate('/chat')}
          aria-label="Back to chat"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <p className="font-semibold text-white">{entry.username}</p>
          <p className="text-xs text-white/40">
            {entry.status === 'connected' ? 'Connected' :
              entry.status === 'you_skipped' ? 'You skipped this chat' :
                entry.status === 'partner_skipped' ? `${entry.username} skipped this chat` :
                  entry.status === 'partner_disconnected' ? `${entry.username} disconnected` :
                    'You disconnected'}
          </p>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto flex max-w-2xl flex-col">
          {entry.messages.length > 0 ? (
            entry.messages.map((message) => (
              <ChatBubble
                key={message.id}
                type={message.from}
                message={message.text}
                imageUrl={message.imageUrl}
                videoUrl={message.videoUrl}
                viewOnce={message.viewOnce}
                viewed
                time={message.time}
              />
            ))
          ) : (
            <p className="py-16 text-center text-sm text-white/35">
              No messages were saved for this match.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
