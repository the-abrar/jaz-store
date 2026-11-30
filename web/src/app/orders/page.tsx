'use client';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { NoIndex } from '@/components/ui/no-index';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient, asArray, ordersApi, type Order } from '@/lib/api';
import { PriceDisplay } from '@/components/ui/price-display';
import { useAuth } from '@/lib/auth-provider';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  PAID: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
};

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Orders | JAz Store';
    if (!user) {
      setLoading(false);
      return;
    }
    loadOrders();
  }, [user]);

  const loadOrders = async () => {
    setError(null);
    try {
      const data = await ordersApi.list();
      setOrders(asArray(data));
    } catch (err: any) {
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <NoIndex />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
        <NoIndex />
        <h2 className="text-text mb-2 text-2xl font-bold">Orders</h2>
        <p className="text-muted mb-6">Sign in to view your orders.</p>
        <Link
          href="/login"
          className="bg-accent hover:bg-accent-hover rounded-md px-8 py-3 text-sm font-medium text-white transition-colors"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <NoIndex />
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">My Orders</h1>
          <p className="text-muted">Track your orders and view order history.</p>
        </div>
        <Link href="/" className="text-accent hover:text-accent-hover text-sm font-medium">
          Continue shopping
        </Link>
      </div>

      {error && (
        <ErrorState
          title="Could not load orders"
          description={error}
          retry={loadOrders}
          retryLabel="Retry"
        />
      )}

      {!error && orders.length === 0 && (
        <div className="py-20 text-center">
          <div className="mx-auto mb-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/5">
            <svg
              className="text-muted h-24 w-24"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <h2 className="text-text mb-2 text-xl font-medium">No orders yet</h2>
          <p className="text-muted mb-6">Your order history will appear here.</p>
          <Link
            href="/products"
            className="bg-accent hover:bg-accent-hover rounded-md px-8 py-3 text-sm font-medium text-white transition-colors"
          >
            Shop now
          </Link>
        </div>
      )}

      <div className="rounded-card overflow-hidden border border-white/10 bg-white/5">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-muted px-6 py-4 text-sm font-medium">Order #</th>
              <th className="text-muted px-6 py-4 text-sm font-medium">Date</th>
              <th className="text-muted px-6 py-4 text-sm font-medium">Items</th>
              <th className="text-muted px-6 py-4 text-right text-sm font-medium">Total</th>
              <th className="text-muted px-6 py-4 text-sm font-medium">Status</th>
              <th className="text-muted px-6 py-4 text-right text-sm font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {orders.map((order) => (
              <tr key={order.id} className="transition-colors hover:bg-white/5">
                <td className="px-6 py-4">
                  <span className="text-text font-mono text-sm font-medium">
                    {order.orderNumber}
                  </span>
                </td>
                <td className="text-muted px-6 py-4 text-sm">
                  {new Date(order.createdAt).toLocaleDateString()}
                </td>
                <td className="text-muted px-6 py-4 text-sm">
                  {order.items?.length ?? 0} item{order.items?.length !== 1 ? 's' : ''}
                </td>
                <td className="text-text px-6 py-4 text-right text-sm font-medium">
                  <PriceDisplay amount={order.total} />
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`rounded px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[order.status] ?? 'text-muted'}`}
                  >
                    {order.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <Link
                    href={`/orders/${order.id}`}
                    className="text-accent hover:text-accent-hover text-sm font-medium"
                  >
                    View details
                  </Link>
                  {['PENDING', 'PROCESSING'].includes(order.status) && (
                    <button
                      onClick={() => {
                        if (window.confirm('Cancel this order?')) {
                          // Cancel via API
                          apiClient.delete(`/orders/${order.id}`).then(() => {
                            setOrders(orders.filter((o) => o.id !== order.id));
                          });
                        }
                      }}
                      className="ml-2 text-xs text-red-400 transition-colors hover:text-red-300"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
