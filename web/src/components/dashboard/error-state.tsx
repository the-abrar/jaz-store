'use client';

import { RotateCcw } from 'lucide-react';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Something went wrong.', onRetry }: ErrorStateProps) {
  return (
    <div className="rounded-card flex flex-col items-center justify-center border border-red-500/20 bg-red-500/5 p-12 text-center">
      <RotateCcw className="mb-4 h-10 w-10 text-red-400" />
      <h3 className="text-text text-lg font-semibold">Failed to load</h3>
      <p className="text-muted mt-1 text-sm">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="bg-accent hover:bg-accent-hover mt-4 rounded-md px-4 py-2 text-sm font-medium text-white"
        >
          Retry
        </button>
      )}
    </div>
  );
}
