'use client';

import { cn } from '@/lib/utils';
import * as React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ className, label, error, id, ...props }: InputProps) {
  const inputId = id || React.useId();
  return (
    <div className="w-full space-y-1">
      {label && (
        <label htmlFor={inputId} className="text-muted block text-sm font-medium">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'placeholder-text-muted/60 focus:border-accent focus:ring-accent block w-full rounded-md border border-white/10 bg-white/5 px-4 py-2.5 text-white transition-colors focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-red-500/50 focus:ring-red-500',
          className,
        )}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
