'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4">
      <div className="glass rounded-card w-full max-w-md space-y-4 border p-8 text-center md:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/5">
          <ArrowRight className="text-muted h-8 w-8" />
        </div>
        <h1 className="text-text text-xl font-bold">Page not found</h1>
        <p className="text-muted text-sm">The page you’re looking for doesn’t exist.</p>
        <Button asChild className="bg-accent hover:bg-accent-hover w-auto">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
