'use client';

import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { CreditCard, FileText, Shield, ShoppingCart, Users } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
};

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Overview | Admin Panel';
    if (!user) return;
    Promise.all([
      apiClient.get('/users'),
      apiClient.get('/products?limit=100'),
      apiClient.get('/orders'),
      apiClient.get('/seller-profile'),
    ])
      .then(([usersRes, productsRes, ordersRes, sellersRes]) => {
        const users = usersRes || [];
        const products = productsRes?.items || [];
        const orders = ordersRes || [];
        const sellers = sellersRes || [];

        const totalRevenue = orders.reduce((sum: number, o: any) => sum + Number(o.total || 0), 0);
        const pendingSellers = sellers.filter((s: any) => s.status === 'PENDING').length;

        setStats({
          totalUsers: users.length,
          totalProducts: products.length,
          totalOrders: orders.length,
          totalRevenue,
          pendingSellers,
          activeSellers: sellers.filter((s: any) => s.status === 'APPROVED').length,
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  if (loading) {
    return (
      <DashboardLayout userRole="ADMIN">
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5].map((i) => (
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
          <h1 className="text-text text-3xl font-bold">Overview</h1>
          <p className="text-muted">Platform-wide metrics and insights.</p>
        </div>
      </div>

      <div className="mb-8 grid gap-6 md:grid-cols-3 lg:grid-cols-5">
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Users</p>
              <p className="text-text text-2xl font-bold">{stats?.totalUsers || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Products</p>
              <p className="text-text text-2xl font-bold">{stats?.totalProducts || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <ShoppingCart className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Total Orders</p>
              <p className="text-text text-2xl font-bold">{stats?.totalOrders || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <FileText className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">GMV (LKR)</p>
              <p className="text-text text-2xl font-bold">
                {formatPrice(stats?.totalRevenue || 0)}
              </p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="glass rounded-card border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted text-sm">Pending Sellers</p>
              <p className="text-text text-2xl font-bold">{stats?.pendingSellers || 0}</p>
            </div>
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <Shield className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-8 lg:col-span-7">
          <div className="glass rounded-card border p-6">
            <h2 className="text-text mb-6 text-lg font-semibold">Recent Orders</h2>
            {stats?.totalOrders === 0 ? (
              <p className="text-muted py-8 text-center">No orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-muted border-b border-white/10">
                      <th className="px-4 py-3">Order #</th>
                      <th className="px-4 py-3">Buyer</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">{[]}</tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        <div className="md:col-span-4 lg:col-span-5">
          <div className="glass rounded-card border p-6">
            <h2 className="text-text mb-6 text-lg font-semibold">Seller Applications</h2>
            {stats?.pendingSellers === 0 ? (
              <p className="text-muted py-8 text-center">No pending applications.</p>
            ) : (
              <div className="space-y-3">
                <div className="rounded-md border border-white/10 bg-white/5 p-3">
                  <p className="text-text font-medium">Pending seller applications</p>
                  <p className="text-muted text-xs">Review and approve seller applications.</p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        window.location.href = '/admin/sellers';
                      }}
                    >
                      Review Applications
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
