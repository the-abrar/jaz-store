'use client';

import { Button } from '@/components/ui/button';
import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorPageProps {
  error: Error;
  reset: () => void;
}

export default function Error({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error('Next.js error boundary:', error);
  }, [error]);

  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4">
      <div className="glass rounded-card w-full max-w-md space-y-4 border p-8 text-center md:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
          <AlertCircle className="h-8 w-8 text-red-400" />
        </div>
        <h1 className="text-text text-xl font-bold">Something went wrong</h1>
        <p className="text-muted text-sm">{error.message}</p>
        <Button
          onClick={() => {
            reset();
          }}
          className="bg-accent hover:bg-accent-hover w-auto"
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
