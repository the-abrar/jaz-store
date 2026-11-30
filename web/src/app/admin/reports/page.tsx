'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { PriceDisplay } from '@/components/ui/price-display';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';

const SalesChart = dynamic(
  async () => {
    const { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } =
      await import('recharts');
    return function Chart({
      data,
    }: {
      data: Array<{ name: string; revenue: number; orders: number }>;
    }) {
      return (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="text-white/5" />
              <XAxis dataKey="name" className="text-muted text-[10px]" />
              <YAxis className="text-muted text-[10px]" />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#2F6BFF"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    };
  },
  { loading: () => <Skeleton className="rounded-card h-64 w-full" /> },
);

export default function AdminReportsPage() {
  const { user } = useAuth();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    document.title = 'Reports | Admin Panel';
    if (!user) return;
    loadReport();
  }, [user, dateFrom, dateTo]);

  const loadReport = async () => {
    if (!user) return;
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      const data = await apiClient.get(`/reports?${params.toString()}`);
      setReport(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const exportCsv = () => {
    if (!report) return;
    const rows: Array<{ date: string; revenue: number; orders: number }> = report.salesByDay || [];
    const headers = ['Date', 'Revenue (LKR)', 'Orders'];
    const csv = [headers, ...rows.map((r) => [r.date, r.revenue, r.orders])]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${dateFrom || 'start'}-to-${dateTo || 'end'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div>
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="rounded-card h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-text text-xl font-bold">Unable to load report</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadReport} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Reports</h1>
          <p className="text-muted">Platform analytics and exports.</p>
        </div>
        <div className="flex gap-2">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-48"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-48"
          />
          <Button onClick={loadReport} className="bg-accent hover:bg-accent-hover">
            Apply
          </Button>
          <Button onClick={exportCsv} className="bg-accent hover:bg-accent-hover">
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Sales</p>
              <p className="text-text text-2xl font-bold"><PriceDisplay amount={report?.totalSales || 0} /></p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">Rs</span>
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Orders</p>
              <p className="text-text text-2xl font-bold">{report?.totalOrders || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">#</span>
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Users</p>
              <p className="text-text text-2xl font-bold">{report?.totalUsers || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">U</span>
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Active Sellers</p>
              <p className="text-text text-2xl font-bold">{report?.activeSellers || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">S</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-8 lg:col-span-7">
          <div className="glass rounded-card border p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-text text-lg font-semibold">Sales by Day</h2>
            </div>
            <SalesChart data={report?.salesByDay || []} />
          </div>
        </div>
        <div className="md:col-span-4 lg:col-span-5">
          <div className="glass rounded-card border p-6">
            <h2 className="text-text mb-4 text-lg font-semibold">Revenue by Category</h2>
            <div className="space-y-2">
              {(report?.revenueByCategory || []).slice(0, 8).map((c: any) => (
                <div
                  key={c.category}
                  className="flex items-center justify-between border-b border-white/5 py-2"
                >
                  <span className="text-muted text-sm">{c.category}</span>
                  <span className="text-text text-sm font-medium">
                    <PriceDisplay amount={c.revenue || 0} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-6 lg:col-span-6">
          <div className="glass rounded-card border p-6">
            <h2 className="text-text mb-4 text-lg font-semibold">Top Products</h2>
            <div className="space-y-2">
              {(report?.topProducts || []).slice(0, 8).map((p: any) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between border-b border-white/5 py-2"
                >
                  <span className="text-muted text-sm">{p.name}</span>
                  <span className="text-text text-sm font-medium">
                    <PriceDisplay amount={p.revenue || 0} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="md:col-span-6 lg:col-span-6">
          <div className="glass rounded-card border p-6">
            <h2 className="text-text mb-4 text-lg font-semibold">Top Sellers</h2>
            <div className="space-y-2">
              {(report?.topSellers || []).slice(0, 8).map((s: any) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between border-b border-white/5 py-2"
                >
                  <span className="text-muted text-sm">{s.storeName}</span>
                  <span className="text-text text-sm font-medium">
                    <PriceDisplay amount={s.revenue || 0} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="glass rounded-card border p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-text text-lg font-semibold">New Users by Day</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">New Users</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {(report?.newUsersByDay || []).map((d: any) => (
                <tr key={d.date} className="hover:bg-white/5">
                  <td className="px-4 py-3 text-sm">{d.date}</td>
                  <td className="px-4 py-3 text-right text-sm">{d.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
