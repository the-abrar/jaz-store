'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';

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
      <DashboardLayout userRole="ADMIN">
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="rounded-card h-32 w-full" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="ADMIN">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Reports</h1>
          <p className="text-muted">Platform analytics and exports.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4 mb-8">
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Total Sales</p>
              <p className="text-2xl font-bold text-text">
                {formatPrice(report?.totalSales || 0)}
              </p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">$</span>
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Total Orders</p>
              <p className="text-2xl font-bold text-text">
                {report?.totalOrders || 0}
              </p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">#</span>
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Total Users</p>
              <p className="text-2xl font-bold text-text">
                {report?.totalUsers || 0}
              </p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">U</span>
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Active Sellers</p>
              <p className="text-2xl font-bold text-text">
                {report?.activeSellers || 0}
              </p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <span className="text-lg font-bold">S</span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass rounded-card border p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-text font-semibold text-lg">Export Reports</h2>
          <div className="flex gap-2">
            <Button onClick={() => window.location.href = '/api/reports/export/csv'}>
              Export CSV
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Refresh
            </Button>
          </div>
        </div>
        <div className="space-y-4 text-sm text-muted">
          <p>• Sales data aggregated by order date</p>
          <p>• Revenue reflects completed (paid) orders</p>
          <p>• Date range filters by order creation date</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
