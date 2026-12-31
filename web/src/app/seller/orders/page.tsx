'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { PriceDisplay } from '@/components/ui/price-display';
import { useEffect, useState } from 'react';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
};

const FULFILLMENT_COLORS: Record<string, string> = {
  PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
};

export default function SellerOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<Record<string, boolean>>({});
  const [tracking, setTracking] = useState<Record<string, string>>({});

  const FORWARD: Record<string, string[]> = {
    PENDING: ['PROCESSING', 'SHIPPED', 'DELIVERED'],
    PROCESSING: ['SHIPPED', 'DELIVERED'],
    SHIPPED: ['DELIVERED'],
    DELIVERED: [],
  };

  const nextStatuses = (status: string) => FORWARD[status] || [];

  useEffect(() => {
    document.title = 'Orders | Seller Dashboard';
    if (!user) return;
    apiClient
      .get('/orders')
      .then((data: any) => {
        const userOrders = data.filter((o: any) =>
          o.items?.some((i: any) => i.product?.sellerId === user.id),
        );
        setOrders(userOrders);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  const handleFulfillmentUpdate = async (item: any, status: string) => {
    const trk = tracking[item.id] || undefined;
    setUpdating((prev) => ({ ...prev, [item.id]: true }));
    try {
      await apiClient.patch(`/orders/items/${item.id}/fulfillment`, {
        fulfillmentStatus: status,
        ...(trk ? { trackingNumber: trk } : {}),
      });
      setTracking((prev) => ({ ...prev, [item.id]: '' }));
      await loadOrders();
    } catch {
      /* error shown via inline retry */
    } finally {
      setUpdating((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const loadOrders = async () => {
    if (!user) return;
    apiClient
      .get('/orders')
      .then((data: any) => {
        const userOrders = data.filter((o: any) =>
          o.items?.some((i: any) => i.product?.sellerId === user.id),
        );
        setOrders(userOrders);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  if (loading) {
    return (
      <>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Orders</h1>
          <p className="text-muted">Orders containing your products.</p>
        </div>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Your Total</th>
                <th className="px-4 py-3 text-right">Order Status</th>
                <th className="px-4 py-3 text-right">Fulfillment</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {orders.map((order: any) => {
                const myItems = order.items.filter((i: any) => i.product?.sellerId === user?.id);
                const myTotal = myItems.reduce(
                  (sum: number, i: any) => sum + Number(i.price) * i.quantity,
                  0,
                );
                return (
                  <tr key={order.id} className="transition-colors hover:bg-white/5">
                    <td className="px-4 py-3">
                      <span className="text-text font-mono text-sm font-medium">
                        {order.orderNumber}
                      </span>
                    </td>
                    <td className="text-text px-4 py-3 text-sm">{order.user?.name || 'Unknown'}</td>
                    <td className="text-muted px-4 py-3 text-sm">
                      {myItems.length} item{myItems.length !== 1 ? 's' : ''}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-text font-medium"><PriceDisplay amount={myTotal} /></span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[order.status] || 'text-muted'}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                          {myItems.map((item: any, index: number) => {
                            const current = item.fulfillmentStatus || 'PENDING';
                            const options = nextStatuses(current);
                            const isUpdating = updating[item.id];
                            return (
                              <div
                                key={item.id || `${item.productId || 'item'}-${index}`}
                                className="flex items-center gap-1"
                              >
                              {options.length > 0 && !isUpdating ? (
                                <div className="flex items-center gap-1">
                                  <span className="text-muted w-16 truncate text-[10px]">
                                    {current}
                                  </span>
                                  <select
                                    value=""
                                    onChange={(e) => handleFulfillmentUpdate(item, e.target.value)}
                                    className="text-text focus:ring-accent rounded border border-white/10 bg-white/5 px-1 py-0.5 text-xs focus:outline-none focus:ring-1"
                                  >
                                    {options.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    value={tracking[item.id] || ''}
                                    onChange={(e) =>
                                      setTracking((prev) => ({
                                        ...prev,
                                        [item.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Tracking"
                                    className="text-text focus:ring-accent w-20 rounded border border-white/10 bg-white/5 px-1 py-0.5 text-xs focus:outline-none focus:ring-1"
                                  />
                                </div>
                              ) : (
                                <span
                                  className={`rounded px-2 py-0.5 text-xs font-medium ${FULFILLMENT_COLORS[current] || 'text-muted'}`}
                                >
                                  {isUpdating ? 'Updating...' : current}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          window.location.href = '/orders/' + order.id;
                        }}
                        className="w-auto"
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-muted px-4 py-8 text-center">
                    No orders containing your products yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
