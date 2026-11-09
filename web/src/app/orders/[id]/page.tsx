'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CreditCard, ShieldCheck, Truck } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  PAID: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
};

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Order Details | JAz Store';
    if (!user) {
      setLoading(false);
      return;
    }
    apiClient
      .get(`/orders/${params.id}`)
      .then((data: any) => {
        setOrder(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, params.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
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
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
        <h2 className="text-text mb-2 text-2xl font-bold">Order not found</h2>
        <Link href="/orders" className="text-accent hover:text-accent-hover text-sm font-medium">
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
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
          <div className="rounded-card mb-6 border border-white/10 bg-white/5 p-6">
            <h3 className="text-text mb-4 font-semibold">Order Items</h3>
            <div className="space-y-4">
              {order.items.map((item: any) => (
                <div key={item.id} className="flex gap-4">
                  <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/5">
                    <img
                      src={item.image ?? '/images/ACC-CAP-012/CAP1.png'}
                      alt={item.name}
                      className="h-full w-full object-cover"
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
                    <p className="text-text font-medium">{formatPrice(item.price)}</p>
                    <p className="text-muted text-xs">Qty: {item.quantity}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-white/10 bg-white/5 p-6">
            <h3 className="text-text mb-4 font-semibold">Order Status</h3>
            <div className="space-y-4">
              {order.statusHistory.map((h: any, i: number) => (
                <div key={i} className="relative flex gap-3">
                  <div className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/5">
                    <span className="text-text text-[10px] font-medium">{i + 1}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-text font-medium">{h.status}</p>
                    {h.note && <p className="text-muted text-xs">{h.note}</p>}
                    <p className="text-muted text-xs">{new Date(h.createdAt).toLocaleString()}</p>
                  </div>
                  {i < order.statusHistory.length - 1 && (
                    <div className="absolute bottom-0 left-2.5 top-6 w-0.5 bg-white/10" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {['PENDING', 'PROCESSING'].includes(order.status) && (
            <div className="rounded-card border border-red-500/20 bg-red-500/5 p-6">
              <h3 className="text-text mb-2 font-semibold">Cancel Order</h3>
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
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.shipping > 0 ? (
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Shipping</span>
                  <span>{formatPrice(order.shipping)}</span>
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
                  <span>- {formatPrice(order.discount)}</span>
                </div>
              )}
              <div className="text-accent flex justify-between border-t border-white/10 pt-2 font-bold">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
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
            <div className="rounded-card mt-6 border border-emerald-500/20 bg-emerald-500/5 p-6">
              <div className="flex items-center gap-3">
                <ShieldCheck size={20} strokeWidth={2} className="text-emerald-400" />
                <div>
                  <p className="text-text font-medium">Order Delivered</p>
                  <p className="text-muted text-xs">Thank you for shopping with us!</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
