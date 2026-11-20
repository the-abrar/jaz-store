'use client';

import { Button } from './button';
import { RefreshCw } from 'lucide-react';

export interface ErrorStateProps {
  title?: string;
  description?: string;
  retry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  retry,
  retryLabel = 'Try again',
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/5">
        <RefreshCw size={32} strokeWidth={2} className="text-muted" />
      </div>
      <h2 className="text-text mb-2 text-xl font-medium">{title}</h2>
      {description && <p className="text-muted mb-6">{description}</p>}
      {retry && (
        <Button onClick={retry} className="bg-accent hover:bg-accent-hover">
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
