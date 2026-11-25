import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface ReferenceButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'outline' | 'soft';
}

export function ReferenceButton({ children, variant = 'primary', className, ...props }: ReferenceButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' && 'bg-[#df3f82] text-white shadow-lg shadow-[#d73576]/30 hover:bg-[#ed4b8d]',
        variant === 'outline' && 'border border-[#e04486]/80 bg-transparent text-white hover:bg-[#7c2856]',
        variant === 'soft' && 'border border-white/10 bg-white/10 text-white/80 hover:bg-white/15',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

interface ReferencePillProps {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export function ReferencePill({ children, active = true, onClick }: ReferencePillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full px-4 py-1.5 text-xs transition-colors',
        active ? 'bg-[#806174] text-white hover:bg-[#94758a]' : 'bg-white/10 text-white/55 hover:bg-white/15',
      )}
    >
      {children}
    </button>
  );
}

interface ReferenceSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

export function ReferenceSwitch({ checked, onChange, label }: ReferenceSwitchProps) {
  const id = useId();
  return (
    <div className="relative inline-block h-5 w-11 shrink-0">
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer h-5 w-11 cursor-pointer appearance-none rounded-full bg-white/15 transition-colors duration-300 checked:bg-[#d83d75] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f36c9f]/70"
      />
      <label
        htmlFor={id}
        className="absolute left-0 top-0 h-5 w-5 cursor-pointer rounded-full border border-white/30 bg-white shadow-sm transition-transform duration-300 peer-checked:translate-x-6 peer-checked:border-[#d83d75]"
      />
    </div>
  );
}

interface ReferencePanelProps {
  children: ReactNode;
  className?: string;
}

export function ReferencePanel({ children, className }: ReferencePanelProps) {
  return (
    <section className={cn('rounded-2xl border border-white/10 bg-[#573849]/80 shadow-xl backdrop-blur-sm', className)}>
      {children}
    </section>
  );
}

interface ReferenceModalProps {
  isOpen: boolean;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  placement?: 'center' | 'top-right';
  dialogClassName?: string;
}

export function ReferenceModal({ isOpen, title, onClose, children, placement = 'center', dialogClassName }: ReferenceModalProps) {
  if (!isOpen) return null;
  return createPortal(
    <div className={cn('fixed inset-0 z-[100] flex min-h-screen min-w-full bg-[#10080d]/65 sm:p-4', placement === 'top-right' ? 'items-start justify-end p-4 pt-16 sm:pt-20' : 'items-end justify-center sm:items-center')} onClick={onClose}>
      {/* Below sm: bottom sheet (flush to the bottom edge, rounded top only). sm+: centered dialog, fully rounded. */}
      <div className={cn('relative overflow-y-auto border border-white/20 bg-[#3e2734] shadow-2xl animate-in slide-in-from-bottom-full duration-300 sm:zoom-in-95 sm:slide-in-from-bottom-0', placement === 'top-right' ? 'min-h-[140px] max-h-[70vh] w-full max-w-[420px] rounded-2xl p-5' : 'min-h-[min(430px,80vh)] max-h-[85vh] w-full max-w-4xl rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-h-[90vh] sm:rounded-3xl sm:p-7', dialogClassName)} onClick={event => event.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
