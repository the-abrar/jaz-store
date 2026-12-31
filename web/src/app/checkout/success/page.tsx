'use client';

import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api';
import { PriceDisplay } from '@/components/ui/price-display';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, Mail, ShieldCheck, Truck } from 'lucide-react';

function CheckoutSuccessContent() {
  const params = useSearchParams();
  const orderId = params.get('orderId');
  const provider = params.get('provider');
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(Boolean(orderId));

  useEffect(() => {
    document.title = 'Order Confirmation | JAz Store';
  }, []);

  useEffect(() => {
    if (!orderId) return;
    let mounted = true;
    setLoading(true);
    apiClient
      .get(`/orders/${orderId}`)
      .then((data) => {
        if (mounted) setOrder(data);
      })
      .catch(() => {
        /* ignore; page still renders generic confirmation */
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [orderId]);

  const paymentStatus = String(order?.paymentStatus || '').toUpperCase();
  const isPaid = paymentStatus === 'PAID';
  const isPending = paymentStatus === 'UNPAID' || !paymentStatus;
  const isFailed = paymentStatus === 'FAILED' || paymentStatus === 'REFUNDED';

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <div
        className={`mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full ${
          isFailed ? 'bg-red-500/10' : isPending ? 'bg-amber-500/10' : 'bg-emerald-500/10'
        }`}
      >
        {isFailed ? (
          <AlertCircle className="h-12 w-12 text-red-400" />
        ) : isPending && provider === 'payhere' ? (
          <Clock3 className="h-12 w-12 text-amber-400" />
        ) : (
          <ShieldCheck className="h-12 w-12 text-emerald-400" />
        )}
      </div>

      <h1 className="text-text mb-2 text-3xl font-bold">
        {isFailed ? 'Payment not completed' : isPending && provider === 'payhere' ? 'Payment processing' : 'Order confirmed'}
      </h1>
      <p className="text-muted mb-8">
        {isFailed
          ? 'Your PayHere payment was not completed. You can return to checkout and try again.'
          : isPending && provider === 'payhere'
            ? 'We received your return from PayHere. Payment confirmation may take a moment to update.'
            : 'Thank you for shopping with JAz Store. Your order has been placed successfully.'}
      </p>

      <div className="rounded-card mb-10 border border-white/10 bg-white/5 p-8 text-left">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-text mb-1 font-medium">Order details</h3>
            <p className="text-muted text-sm">
              {order?.orderNumber ? `Order ${order.orderNumber}` : 'Your order details are shown below.'}
            </p>
          </div>
          {order?.total != null && (
            <div className="text-right">
              <div className="text-text text-xl font-bold">
                <PriceDisplay amount={Number(order.total)} />
              </div>
              <p className="text-muted text-xs">Total (LKR)</p>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-white/10 bg-white/5 p-4">
            <p className="text-muted text-xs uppercase tracking-wider">Payment</p>
            <p className="text-text mt-1 text-sm font-medium">
              {order?.paymentMethod || (provider === 'payhere' ? 'payhere' : '—')}
            </p>
            <p className={`mt-1 text-xs ${isPaid ? 'text-emerald-400' : isFailed ? 'text-red-400' : 'text-amber-400'}`}>
              {paymentStatus || (provider === 'payhere' ? 'PENDING CONFIRMATION' : 'CONFIRMED')}
            </p>
          </div>
          <div className="rounded-md border border-white/10 bg-white/5 p-4">
            <p className="text-muted text-xs uppercase tracking-wider">Order status</p>
            <p className="text-text mt-1 text-sm font-medium">{order?.status || 'PENDING'}</p>
            <p className="text-muted mt-1 text-xs">We&apos;ll update this as your order progresses.</p>
          </div>
        </div>

        <div className="mt-6 flex gap-4">
          <div className="flex-1 rounded-md border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-3">
              <Mail size={20} strokeWidth={2} className="text-accent" />
              <div>
                <p className="text-muted text-xs uppercase tracking-wider">Email</p>
                <p className="text-text text-sm font-medium">
                  {isPaid || (!provider && !isFailed) ? 'Confirmation sent' : 'Sent after payment confirmation'}
                </p>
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

        {loading && <p className="text-muted mt-4 text-xs">Loading latest order status...</p>}
      </div>

      <div className="flex justify-center gap-3">
        <Button asChild>
          <Link href={orderId ? `/orders/${orderId}` : '/orders'}>View order</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href={isFailed ? '/checkout' : '/'}>{isFailed ? 'Back to checkout' : 'Continue shopping'}</Link>
        </Button>
      </div>

      {provider === 'payhere' && isPending && (
        <p className="text-muted mt-6 flex items-center justify-center gap-2 text-xs">
          <CheckCircle2 className="h-4 w-4 text-amber-400" />
          If you completed payment, refresh this page in a moment.
        </p>
      )}
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-24 text-center text-muted">Loading...</div>}>
      <CheckoutSuccessContent />
    </Suspense>
  );
}
