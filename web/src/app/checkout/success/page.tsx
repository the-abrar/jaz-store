'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useEffect } from 'react';
import { Mail, ShieldCheck, Truck } from 'lucide-react';

export default function CheckoutSuccessPage() {
  useEffect(() => {
    document.title = 'Order Confirmation | JAz Store';
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/10">
        <ShieldCheck className="h-12 w-12 text-emerald-400" />
      </div>
      <h1 className="text-text mb-2 text-3xl font-bold">Order Confirmed</h1>
      <p className="text-muted mb-8">
        Thank you for shopping with JAz Store. Your order has been placed successfully.
      </p>
      <div className="rounded-card mb-10 border border-white/10 bg-white/5 p-8">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-text mb-1 font-medium">What happens next?</h3>
            <p className="text-muted text-sm">
              We&apos;ve sent a confirmation email to your address. Your order is being processed.
            </p>
          </div>
          <div className="text-right">
            <div className="text-text text-2xl font-bold">Order #JZ-0000</div>
          </div>
        </div>
        <div className="mt-6 flex gap-4">
          <div className="flex-1 rounded-md border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-3">
              <Mail size={20} strokeWidth={2} className="text-accent" />
              <div>
                <p className="text-muted text-xs uppercase tracking-wider">Email</p>
                <p className="text-text text-sm font-medium">Check your inbox</p>
              </div>
            </div>
          </div>
          <div className="flex-1 rounded-md border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-3">
              <Truck size={20} strokeWidth={2} className="text-accent" />
              <div>
                <p className="text-muted text-xs uppercase tracking-wider">Delivery</p>
                <p className="text-text text-sm font-medium">3-5 business days</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <Button asChild>
          <Link href="/orders">View Orders</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Continue Shopping</Link>
        </Button>
      </div>
    </div>
  );
}
