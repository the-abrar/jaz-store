'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useDebouncedCallback } from '@/lib/hooks/use-debounced-callback';
import { PriceDisplay } from '@/components/ui/price-display';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
  REFUNDED: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
};

const PAYMENT_METHOD_COLORS: Record<string, string> = {
  COD: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  ONLINE: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
};

export default function AdminOrdersPage() {
  const { user } = useAuth();
  const { add } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [updating, setUpdating] = useState<Record<string, boolean>>({});

  const loadOrders = async () => {
    if (!user) return;
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (paymentFilter !== 'all') params.set('paymentMethod', paymentFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      const data = await apiClient.get(`/orders?${params.toString()}`);
      setOrders(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const debouncedLoad = useDebouncedCallback(loadOrders, 300);

  useEffect(() => {
    document.title = 'Orders | Admin Panel';
    if (!user) return;
    loadOrders();
  }, [user]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchPayment = paymentFilter === 'all' || o.paymentMethod === paymentFilter;
      let matchDate = true;
      if (dateFrom) {
        matchDate = new Date(o.createdAt) >= new Date(dateFrom);
      }
      if (dateTo) {
        matchDate = matchDate && new Date(o.createdAt) <= new Date(dateTo);
      }
      return matchStatus && matchPayment && matchDate;
    });
  }, [orders, statusFilter, paymentFilter, dateFrom, dateTo]);

  const changeOrderStatus = async (id: string, status: string) => {
    setUpdating((prev) => ({ ...prev, [id]: true }));
    try {
      await apiClient.patch(`/orders/${id}/status`, { status });
      add({ title: 'Order status updated', variant: 'success' });
      await loadOrders();
    } catch (err: any) {
      add({
        title: 'Status update failed',
        description: err.message || 'Failed to update order status',
        variant: 'error',
      });
    } finally {
      setUpdating((prev) => ({ ...prev, [id]: false }));
    }
  };

  const cancelOrder = async (id: string) => {
    if (!window.confirm('Cancel this order? Stock will be restored.')) return;
    setUpdating((prev) => ({ ...prev, [id]: true }));
    try {
      await apiClient.delete(`/orders/${id}`);
      add({ title: 'Order cancelled', variant: 'success' });
      await loadOrders();
    } catch (err: any) {
      add({
        title: 'Cancel failed',
        description: err.message || 'Failed to cancel order',
        variant: 'error',
      });
    } finally {
      setUpdating((prev) => ({ ...prev, [id]: false }));
    }
  };

  if (loading) {
    return (
      <div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-text text-xl font-bold">Unable to load orders</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={() => debouncedLoad()} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Orders</h1>
          <p className="text-muted">Manage all orders.</p>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              debouncedLoad();
            }}
            className="focus:border-accent focus:ring-accent rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
          >
            <option value="all">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="SHIPPED">Shipped</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REFUNDED">Refunded</option>
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              debouncedLoad();
            }}
            className="focus:border-accent focus:ring-accent rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
          >
            <option value="all">All Payment</option>
            <option value="COD">Cash on Delivery</option>
            <option value="ONLINE">Online</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Input
            label="From"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-48"
          />
          <Input
            label="To"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-48"
          />
          <Button onClick={() => debouncedLoad()} className="bg-accent hover:bg-accent-hover">
            Apply
          </Button>
        </div>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Status</th>
                <th className="px-4 py-3 text-right">Payment</th>
                <th className="px-4 py-3 text-right">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredOrders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-white/5">
                  <td className="text-text px-4 py-3 font-mono text-sm">{o.orderNumber}</td>
                  <td className="text-text px-4 py-3 text-sm">{o.user?.name || 'Unknown'}</td>
                  <td className="px-4 py-3 text-right"><PriceDisplay amount={o.total || 0} /></td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        STATUS_COLORS[o.status] || 'text-muted'
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="text-muted px-4 py-3 text-right text-sm">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        PAYMENT_METHOD_COLORS[o.paymentMethod] || 'text-muted'
                      }`}
                    >
                      {o.paymentMethod}
                    </span>
                  </td>
                  <td className="text-muted px-4 py-3 text-right text-sm">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2">
                      <Link
                        href={`/orders/${o.id}`}
                        className="text-accent hover:text-accent-hover text-sm font-medium"
                      >
                        View
                      </Link>
                      {o.status !== 'CANCELLED' && o.status !== 'REFUNDED' && (
                        <div className="flex gap-1">
                          <select
                            value=""
                            onChange={(e) => changeOrderStatus(o.id, e.target.value)}
                            className={`text-text focus:ring-accent rounded border border-white/10 bg-white/5 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 ${
                              updating[o.id] ? 'opacity-50' : ''
                            }`}
                          >
                            <option value="">Change status</option>
                            {o.status === 'PENDING' && (
                              <>
                                <option value="PROCESSING">Processing</option>
                                <option value="CANCELLED">Cancel</option>
                              </>
                            )}
                            {o.status === 'PROCESSING' && (
                              <>
                                <option value="SHIPPED">Shipped</option>
                                <option value="CANCELLED">Cancel</option>
                              </>
                            )}
                            {o.status === 'SHIPPED' && (
                              <>
                                <option value="DELIVERED">Delivered</option>
                                <option value="CANCELLED">Cancel</option>
                              </>
                            )}
                          </select>
                          {updating[o.id] && (
                            <span className="text-accent text-xs">Updating...</span>
                          )}
                        </div>
                      )}
                      {o.status === 'PENDING' || o.status === 'PROCESSING' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => cancelOrder(o.id)}
                          disabled={updating[o.id]}
                          className="w-auto border-red-400/20 text-xs text-red-400 hover:bg-red-500/10"
                        >
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-muted px-4 py-8 text-center">
                    No orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
