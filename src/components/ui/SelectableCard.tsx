import React from 'react';
import { cn } from '@/lib/utils';

interface SelectableCardProps extends React.HTMLAttributes<HTMLDivElement> {
  selected?: boolean;
  children: React.ReactNode;
  disabled?: boolean;
}

export function SelectableCard({
  selected = false,
  disabled = false,
  className,
  children,
  ...props
}: SelectableCardProps) {
  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-pressed={selected}
      aria-disabled={disabled}
      className={cn(
        'relative flex flex-col items-center justify-center cursor-pointer transition-all duration-200 overflow-hidden',
        'rounded-3xl border-2',
        // Unselected state
        !selected && 'border-transparent bg-[#1A1A1A] hover:bg-[#252525]',
        // Selected state
        selected && 'border-primary bg-background-card shadow-glow-primary',
        // Disabled state
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      onClick={disabled ? undefined : props.onClick}
      onKeyDown={disabled ? undefined : (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          props.onClick?.(e as unknown as React.MouseEvent<HTMLDivElement>);
        }
      }}
      {...props}
    >
      {/* Subtle overlay glow when selected to match the image */}
      {selected && (
        <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
      )}
      {children}
    </div>
  );
}
