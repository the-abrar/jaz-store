'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { CreditCard, ShoppingBag, Truck, Clock } from 'lucide-react';

export default function SellerEarningsPage() {
  const { user } = useAuth();
  const [earnings, setEarnings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    document.title = 'Earnings | Seller Dashboard';
    if (!user) return;
    loadEarnings();
  }, [user, dateFrom, dateTo]);

  const loadEarnings = async () => {
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      const url = `/seller-profile/earnings${params.toString() ? '?' + params.toString() : ''}`;
      const data = await apiClient.get(url);
      setEarnings(data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout userRole="SELLER">
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="rounded-card h-32 w-full" />
          ))}
        </div>
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="rounded-card h-64 w-full" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="SELLER">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Earnings</h1>
          <p className="text-muted">Track your sales and payouts.</p>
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
          <Button onClick={loadEarnings} className="bg-accent hover:bg-accent-hover">
            Apply
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4 mb-8">
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Gross Sales</p>
              <p className="text-2xl font-bold text-text">{formatPrice(earnings?.grossSales || 0)}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Platform Commission (8%)</p>
              <p className="text-2xl font-bold text-text">{formatPrice(earnings?.commission || 0)}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <Truck className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Net Earnings</p>
              <p className="text-2xl font-bold text-emerald-400">{formatPrice(earnings?.netEarnings || 0)}</p>
            </div>
            <div className="bg-emerald-500/10 text-emerald-400 flex h-10 w-10 items-center justify-center rounded-lg">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Total Orders</p>
              <p className="text-2xl font-bold text-text">{earnings?.totalOrders || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <Clock className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="glass rounded-card border p-6">
        <h2 className="text-text font-semibold text-lg mb-6">Per-Order Breakdown</h2>
        {earnings?.perOrder?.length === 0 ? (
          <p className="text-muted text-center py-8">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-muted">
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Order Total</th>
                  <th className="px-4 py-3 text-right">Seller Subtotal</th>
                  <th className="px-4 py-3 text-right">Commission</th>
                  <th className="px-4 py-3 text-right">Net Earnings</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {earnings.perOrder.map((o: any) => (
                  <tr key={o.orderNumber} className="transition-colors hover:bg-white/5">
                    <td className="px-4 py-3 font-mono text-sm text-text">{o.orderNumber}</td>
                    <td className="px-4 py-3 text-sm text-muted">
                      {new Date(o.orderDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right text-muted">{formatPrice(o.orderTotal)}</td>
                    <td className="px-4 py-3 text-right text-text">{formatPrice(o.sellerSubtotal)}</td>
                    <td className="px-4 py-3 text-right text-muted">-{formatPrice(o.commission)}</td>
                    <td className="px-4 py-3 text-right text-emerald-400 font-medium">{formatPrice(o.netEarnings)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        o.status === 'DELIVERED'
                          ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10'
                          : o.status === 'PENDING'
                          ? 'text-amber-400 border-amber-500/20 bg-amber-500/10'
                          : o.status === 'CANCELLED'
                          ? 'text-red-400 border-red-500/20 bg-red-500/10'
                          : 'text-blue-400 border-blue-500/20 bg-blue-500/10'
                      }`}>
                          {o.status}
                        </span>
                      </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
