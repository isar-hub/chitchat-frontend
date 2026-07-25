import { UserPlus, CheckCircle2, X } from 'lucide-react';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/utils';

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 inset-x-0 z-[100] flex flex-col items-center gap-2 px-4 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => removeToast(toast.id)}
          className={cn(
            'pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl border text-sm font-medium max-w-sm w-full cursor-pointer animate-in slide-in-from-top-4 fade-in duration-300',
            toast.type === 'success'
              ? 'bg-[#1E4B2E] border-green-500/30 text-green-100'
              : 'bg-[#2A1D27] border-primary/30 text-white'
          )}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={18} className="text-green-400 shrink-0" />
          ) : (
            <UserPlus size={18} className="text-primary shrink-0" />
          )}
          <span className="flex-1 min-w-0">{toast.message}</span>
          <X size={14} className="text-white/30 shrink-0" />
        </div>
      ))}
    </div>
  );
}
