'use client';

import { cn } from '@/lib/utils';
import type { SafeHtmlProps } from '@/lib/utils';
import Link from 'next/link';
import * as React from 'react';
import { motion } from 'framer-motion';

interface ButtonProps extends SafeHtmlProps<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'submit' | 'button' | 'reset';
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      type = 'button',
      disabled,
      children,
      asChild,
      ...props
    },
    ref,
  ) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-medium rounded-md transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface';

    const variants = {
      primary:
        'bg-accent text-white hover:bg-accent-hover active:bg-accent hover:shadow-accent focus-visible:ring-accent',
      secondary:
        'bg-surface text-white border border-white/10 hover:bg-white/5 focus-visible:ring-white/20',
      outline: 'border border-white/20 text-white hover:bg-white/5 focus-visible:ring-white/20',
      ghost: 'text-muted hover:text-white hover:bg-white/5 focus-visible:ring-white/10',
      danger: 'bg-red-500 text-white hover:bg-red-600 focus-visible:ring-red-500',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-5 py-2.5 text-sm',
      lg: 'px-7 py-3 text-base',
    };

    if (asChild) {
      return (
        <span className={cn(base, variants[variant], sizes[size], className)}>{children}</span>
      );
    }

    return (
      <motion.button
        ref={ref}
        disabled={disabled}
        className={cn(base, variants[variant], sizes[size], className)}
        whileHover={!disabled ? { scale: 1.02 } : undefined}
        whileTap={!disabled ? { scale: 0.96 } : undefined}
        type={type}
        {...props}
      >
        {children}
      </motion.button>
    );
  },
);

Button.displayName = 'Button';
