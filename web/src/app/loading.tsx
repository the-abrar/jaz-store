'use client';

import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function Loading() {
  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4">
      <div className="glass rounded-card w-full max-w-md space-y-6 border p-8 md:p-12">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-12 w-32 rounded-full" />
          <Skeleton className="h-8 w-24 rounded" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-3/4 rounded" />
          <Skeleton className="h-4 w-1/2 rounded" />
        </div>
      </div>
      <div className="text-muted mt-8 text-sm">
        Loading <span className="animate-pulse">…</span>
      </div>
    </div>
  );
}
