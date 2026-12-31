/* global setInterval, clearInterval */

'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NoIndex } from '@/components/ui/no-index';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { PriceDisplay } from '@/components/ui/price-display';
import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, CreditCard, ShieldCheck, Truck, X as XIcon } from 'lucide-react';

const STATUS_ORDER: string[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Order Placed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};
const FINAL_STATUSES = ['DELIVERED', 'CANCELLED', 'REFUNDED'];

const STATUS_ICONS: Record<string, any> = {
  PENDING: Clock,
  PROCESSING: Clock,
  SHIPPED: Truck,
  DELIVERED: CheckCircle2,
  CANCELLED: XIcon,
};

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [pollInterval, setPollInterval] = useState<ReturnType<typeof setInterval> | null>(null);

  const { add } = useToast();

  const isFinal = order ? FINAL_STATUSES.includes(order.status) : false;
  const trackingNumber = order?.items?.[0]?.trackingNumber ?? null;
  const estimatedDelivery = order?.statusHistory?.[0]?.createdAt
    ? new Date(new Date(order.statusHistory[0].createdAt).getTime() + 5 * 24 * 60 * 60 * 1000)
    : null;
  const hasRefund = order?.refunds?.length > 0;
  const canRequestRefund = order.status === 'DELIVERED' && !hasRefund;

  useEffect(() => {
    document.title = 'Order Details | JAz Store';
    if (!user) {
      setLoading(false);
      return;
    }
    loadOrder();
    if (!isFinal && !pollInterval) {
      const interval = setInterval(loadOrder, 20000);
      setPollInterval(interval);
    }
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [user, params.id, isFinal, pollInterval]);

  const loadOrder = async () => {
    try {
      const data = await apiClient.get(`/orders/${params.id}`);
      setOrder(data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  const requestRefund = async () => {
    if (!refundAmount || !refundReason) return;
    setRefundSubmitting(true);
    try {
      await apiClient.post('/refunds', {
        orderId: order.id,
        amount: Number(refundAmount),
        reason: refundReason,
      });
      add({ title: 'Refund requested', variant: 'success' });
      setRefundAmount('');
      setRefundReason('');
      apiClient.get(`/orders/${params.id}`).then((data: any) => setOrder(data));
    } catch (err: any) {
      add({ title: 'Refund failed', description: err.message, variant: 'error' });
    } finally {
      setRefundSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <NoIndex />
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Skeleton className="rounded-card h-96 w-full" />
            <Skeleton className="rounded-card h-96 w-full" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="rounded-card h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!user || !order) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center">
        <NoIndex />
        <h2 className="text-text text-2xl font-bold">Order not found</h2>
        <Link href="/orders" className="text-accent hover:text-accent-hover text-sm font-medium">
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <NoIndex />
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Order #{order.orderNumber}</h1>
          <p className="text-muted">Placed on {new Date(order.createdAt).toLocaleDateString()}</p>
        </div>
        <Link href="/orders" className="text-accent hover:text-accent-hover text-sm font-medium">
          Back to orders
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-card border border-white/10 bg-white/5 p-6">
            <h3 className="text-text mb-4 font-semibold">Order Items</h3>
            <div className="space-y-4">
              {order.items.map((item: any, index: number) => (
                <div
                  key={item.id || `${item.productId || 'item'}-${index}`}
                  className="flex gap-4"
                >
                  <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden border border-white/10 bg-white/5">
                    <Image
                      src={item.image ?? '/images/ACC-CAP-012/CAP1.png'}
                      alt={item.name}
                      width={80}
                      height={80}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      sizes="80px"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-text font-medium">{item.name}</p>
                    {item.variantValue && (
                      <p className="text-muted text-xs">
                        {item.variantName}: {item.variantValue}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-text font-medium"><PriceDisplay amount={item.price} /></p>
                    <p className="text-muted text-xs">Qty: {item.quantity}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-white/10 bg-white/5 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-text mb-0 font-semibold">Order Tracking</h3>
              {trackingNumber && (
                <span className="text-muted rounded bg-white/5 px-2 py-0.5 font-mono text-xs">
                  Tracking: {trackingNumber}
                </span>
              )}
            </div>
            {estimatedDelivery && (
              <p className="text-muted mb-4 text-xs">
                Estimated delivery: {estimatedDelivery.toLocaleDateString()}
              </p>
            )}
            <div className="relative">
              <div className="absolute bottom-8 left-2.5 top-8 w-0.5 bg-white/10" />
              {STATUS_ORDER.map((status, idx) => {
                const history = order?.statusHistory?.find((h: any) => h.status === status);
                const reached = Boolean(history) || STATUS_ORDER.indexOf(order?.status ?? '') > idx;
                const active = status === order?.status;
                const Icon = STATUS_ICONS[status];
                return (
                  <div key={status} className="relative mb-8 flex items-center gap-3 last:mb-0">
                    <div
                      className={cn(
                        'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                        reached
                          ? 'bg-accent border-accent text-white'
                          : 'text-muted border-white/10 bg-white/5',
                      )}
                    >
                      <Icon size={16} strokeWidth={2} />
                    </div>
                    {idx < STATUS_ORDER.length - 1 && (
                      <div
                        className={cn(
                          'absolute bottom-8 left-2.5 top-16 w-0.5',
                          reached ? 'bg-accent' : 'bg-white/10',
                        )}
                      />
                    )}
                    <div>
                      <p className={`text-sm font-medium ${reached ? 'text-text' : 'text-muted'}`}>
                        {STATUS_LABELS[status]}
                      </p>
                      {history && (
                        <p className="text-muted text-[10px]">
                          {new Date(history.createdAt).toLocaleString()}
                        </p>
                      )}
                      {!reached && <p className="text-muted text-[10px]">Pending</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {['PENDING', 'PROCESSING'].includes(order.status) && (
            <div className="rounded-card border border-red-500/20 bg-red-500/5 p-6">
              <h3 className="text-text mb-2">Cancel Order</h3>
              <p className="text-muted mb-4 text-sm">
                You can cancel this order while it&apos;s pending or processing. Stock will be
                restored.
              </p>
              <button
                onClick={() => {
                  if (window.confirm('Cancel this order?')) {
                    apiClient.delete(`/orders/${order.id}`).then(() => {
                      window.location.href = '/orders';
                    });
                  }
                }}
                className="w-auto rounded-md border border-red-500/20 bg-red-500/5 px-4 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/10"
              >
                Cancel Order
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-card border border-white/10 bg-white/5 p-6">
            <h3 className="text-text mb-4 font-semibold">Order Summary</h3>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span><PriceDisplay amount={order.subtotal} /></span>
              </div>
              {order.shipping > 0 ? (
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Shipping</span>
                  <span><PriceDisplay amount={order.shipping} /></span>
                </div>
              ) : (
                <div className="flex justify-between text-sm text-emerald-400">
                  <span className="text-muted">Shipping</span>
                  <span>Free</span>
                </div>
              )}
              {order.discount > 0 && (
                <div className="flex justify-between text-sm text-emerald-400">
                  <span className="text-muted">Discount</span>
                  <span>- <PriceDisplay amount={order.discount} /></span>
                </div>
              )}
              <div className="text-accent flex justify-between border-t border-white/10 pt-2 font-bold">
                <span>Total</span>
                <span><PriceDisplay amount={order.total} /></span>
              </div>
            </div>
          </div>

          <div className="rounded-card mt-6 border border-white/10 bg-white/5 p-6">
            <h3 className="text-text mb-4 font-semibold">Payment &amp; Delivery</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CreditCard size={20} strokeWidth={2} className="text-accent" />
                <div>
                  <p className="text-text font-medium">Payment Method</p>
                  <p className="text-muted text-xs">{order.paymentMethod}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Truck size={20} strokeWidth={2} className="text-accent" />
                <div>
                  <p className="text-text font-medium">Payment Status</p>
                  <p className="text-muted text-xs">{order.paymentStatus}</p>
                </div>
              </div>
            </div>
          </div>

          {order.status === 'DELIVERED' && (
            <div className="rounded-card border border-emerald-500/20 bg-emerald-500/5 p-6">
              <div className="flex items-center gap-3">
                <ShieldCheck size={20} strokeWidth={2} className="text-emerald-400" />
                <div>
                  <p className="text-text font-medium">Order Delivered</p>
                  <p className="text-muted text-xs">Thank you for shopping with us!</p>
                </div>
              </div>
            </div>
          )}

          {canRequestRefund && (
            <div className="mt-4">
              <h4 className="text-muted mb-2 text-sm font-medium">Request a Refund</h4>
              <div className="space-y-3">
                <Input
                  label="Amount (LKR)"
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder="0.00"
                />
                <Input
                  label="Reason"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Product damaged"
                />
                <Button
                  onClick={requestRefund}
                  disabled={refundSubmitting}
                  className="bg-accent hover:bg-accent-hover w-auto"
                >
                  {refundSubmitting ? 'Requesting...' : 'Request Refund'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
