'use client';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-provider';
import Link from 'next/link';
import { useEffect } from 'react';

export default function SellPage() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = 'Sell on JAz Store';
  }, []);

  if (!user) {
    return (
      <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4">
        <div className="glass rounded-card shadow-card w-full max-w-md border p-8">
          <h1 className="text-text mb-2 text-3xl font-bold">Sell on JAz Store</h1>
          <p className="text-muted mb-6">
            Sign in to apply as a seller and start listing your products.
          </p>
          <Link
            href="/login"
            className="bg-accent hover:bg-accent-hover rounded-card px-8 py-3 font-medium text-white"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4">
      <div className="glass rounded-card shadow-card w-full max-w-md border p-8">
        <h1 className="text-text mb-2 text-3xl font-bold">Apply as a Seller</h1>
        <p className="text-muted mb-6">
          List your products on JAz Store. Your application will be reviewed by our admin team.
        </p>
        <form className="space-y-4">
          <div>
            <label className="text-text mb-1 block text-sm font-medium">Store Name</label>
            <input
              type="text"
              placeholder="e.g. Nova Electronics"
              className="focus:border-accent focus:ring-accent w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-white focus:ring-1"
            />
          </div>
          <div>
            <label className="text-text mb-1 block text-sm font-medium">Description</label>
            <textarea
              placeholder="Tell us about your store..."
              rows={3}
              className="focus:border-accent focus:ring-accent w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-white focus:ring-1"
            />
          </div>
          <div>
            <label className="text-text mb-1 block text-sm font-medium">Phone</label>
            <input
              type="tel"
              placeholder="+94 77 123 4567"
              className="focus:border-accent focus:ring-accent w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-white focus:ring-1"
            />
          </div>
          <Button
            type="submit"
            className="bg-accent hover:bg-accent-hover w-full font-medium text-white"
          >
            Submit Application
          </Button>
        </form>
      </div>
    </div>
  );
}
