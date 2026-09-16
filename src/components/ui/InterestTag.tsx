import React from 'react';
import { cn } from '@/lib/utils';

interface InterestTagProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  label: string;
  selected?: boolean;
}

export function InterestTag({ icon, label, selected = false, className, onClick, onKeyDown, ...props }: InterestTagProps) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? selected : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent<HTMLDivElement>);
        }
        onKeyDown?.(e);
      } : onKeyDown}
      className={cn(
        'inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer',
        selected
          ? 'bg-primary text-white shadow-glow-primary'
          : 'bg-surface-light text-text-primary hover:bg-surface-light/80',
        className
      )}
      {...props}
    >
      {icon && <span className="text-lg">{icon}</span>}
      <span>{label}</span>
    </div>
  );
}
