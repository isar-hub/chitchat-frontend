import React from 'react';
import { cn } from '@/lib/utils';

interface GlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'full';
  glow?: boolean;
}

export function GlowButton({
  children,
  className,
  variant = 'primary',
  size = 'md',
  glow = true,
  ...props
}: GlowButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center rounded-3xl font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';
  
  const variants = {
    primary: 'bg-primary text-white hover:bg-primary-hover border border-transparent',
    secondary: 'bg-surface-light text-white hover:bg-surface-light/80 border border-transparent',
    ghost: 'bg-transparent text-primary hover:bg-primary/10 border border-primary',
  };

  const sizes = {
    sm: 'h-9 px-4 text-sm rounded-2xl',
    md: 'h-12 px-8 text-base rounded-3xl',
    lg: 'h-14 px-10 text-lg rounded-[32px]',
    full: 'h-16 w-full text-xl rounded-[32px]', // Like the "I AGREE, LET'S GO!" button
  };

  const glowStyle = glow && variant === 'primary' ? 'shadow-glow-primary hover:shadow-glow-primary-lg' : '';

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], glowStyle, className)}
      {...props}
    >
      {children}
    </button>
  );
}
