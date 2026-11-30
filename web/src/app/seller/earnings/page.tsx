'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatMoney } from '@/lib/currency';
import { PriceDisplay } from '@/components/ui/price-display';
import { useEffect, useState } from 'react';
import { Clock, CreditCard, ShoppingBag, Truck } from 'lucide-react';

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

  const downloadCsv = () => {
    if (!earnings?.perOrder?.length) return;
    const headers = [
      'Order #',
      'Date',
      'Order Total',
      'Seller Subtotal',
      'Commission',
      'Net Earnings',
      'Status',
    ];
    const rows = earnings.perOrder.map((o: any) => [
      o.orderNumber,
      new Date(o.orderDate).toLocaleDateString(),
      formatMoney(o.orderTotal, 'LKR').primary,
      formatMoney(o.sellerSubtotal, 'LKR').primary,
      formatMoney(o.commission, 'LKR').primary,
      formatMoney(o.netEarnings, 'LKR').primary,
      o.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c: unknown) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `earnings-${dateFrom || 'start'}-to-${dateTo || 'end'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <>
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
      </>
    );
  }

  return (
    <>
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
          <Button
            onClick={downloadCsv}
            className="border border-white/10 bg-white/10 hover:bg-white/20"
          >
            Export CSV
          </Button>
        </div>
      </div>

      <div className="mb-8 grid gap-6 md:grid-cols-3 lg:grid-cols-4">
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Gross Sales</p>
                <p className="text-text text-2xl font-bold"><PriceDisplay amount={earnings?.grossSales || 0} /></p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Platform Commission (8%)</p>
                <p className="text-text text-2xl font-bold"><PriceDisplay amount={earnings?.commission || 0} /></p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <Truck className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Net Earnings</p>
                <p className="text-2xl font-bold text-emerald-400"><PriceDisplay amount={earnings?.netEarnings || 0} /></p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Orders</p>
              <p className="text-text text-2xl font-bold">{earnings?.totalOrders || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <Clock className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="glass rounded-card border p-6">
        <h2 className="text-text mb-6 text-lg font-semibold">Per-Order Breakdown</h2>
        {earnings?.perOrder?.length === 0 ? (
          <p className="text-muted py-8 text-center">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-muted border-b border-white/10">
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
                    <td className="text-text px-4 py-3 font-mono text-sm">{o.orderNumber}</td>
                    <td className="text-muted px-4 py-3 text-sm">
                      {new Date(o.orderDate).toLocaleDateString()}
                    </td>
                    <td className="text-muted px-4 py-3 text-right"><PriceDisplay amount={o.orderTotal} /></td>
                    <td className="text-text px-4 py-3 text-right"><PriceDisplay amount={o.sellerSubtotal} /></td>
                    <td className="text-muted px-4 py-3 text-right">
                      -<PriceDisplay amount={o.commission} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-400">
                      <PriceDisplay amount={o.netEarnings} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium ${
                          o.status === 'DELIVERED'
                            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                            : o.status === 'PENDING'
                              ? 'border-amber-500/20 bg-amber-500/10 text-amber-400'
                              : o.status === 'CANCELLED'
                                ? 'border-red-500/20 bg-red-500/10 text-red-400'
                                : 'border-blue-500/20 bg-blue-500/10 text-blue-400'
                        }`}
                      >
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
    </>
  );
}
