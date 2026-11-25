import { cn } from '@/lib/utils';

/** Female + male symbols side by side — the "Both" gender option icon. */
export function BothGenderIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 22"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('inline-block h-[1em] w-auto', className)}
    >
      {/* Female */}
      <circle cx="8" cy="8" r="5" />
      <path d="M8 13v7M5 17h6" />
      {/* Male */}
      <circle cx="20" cy="13" r="5" />
      <path d="M23.5 9.5 29 4M25 4h4v4" />
    </svg>
  );
}
