'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import { useEffect, useState } from 'react';

export default function AdminReportsPage() {
  const { user } = useAuth();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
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
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="rounded-card h-32 w-full" />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Reports</h1>
          <p className="text-muted">Platform analytics and exports.</p>
        </div>
      </div>

      <div className="mb-8 grid gap-6 md:grid-cols-3 lg:grid-cols-4">
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Sales</p>
              <p className="text-text text-2xl font-bold">{formatPrice(report?.totalSales || 0)}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">$</span>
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

      <div className="glass rounded-card border p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-text text-lg font-semibold">Export Reports</h2>
          <div className="flex gap-2">
            <Button onClick={() => (window.location.href = '/api/reports/export/csv')}>
              Export CSV
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Refresh
            </Button>
          </div>
        </div>
        <div className="text-muted space-y-4 text-sm">
          <p>• Sales data aggregated by order date</p>
          <p>• Revenue reflects completed (paid) orders</p>
          <p>• Date range filters by order creation date</p>
        </div>
      </div>
    </>
  );
}
