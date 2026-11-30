'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { PriceDisplay } from '@/components/ui/price-display';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CreditCard, FileText, Shield, ShoppingCart, Users } from 'lucide-react';

const SalesChart = dynamic(
  async () => {
    const { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } =
      await import('recharts');
    return function Chart({
      data,
    }: {
      data: Array<{ name: string; sales: number; orders: number }>;
    }) {
      return (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="text-white/5" />
              <XAxis dataKey="name" className="text-muted text-[10px]" />
              <YAxis className="text-muted text-[10px]" />
              <Tooltip />
              <Line type="monotone" dataKey="sales" stroke="#2F6BFF" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    };
  },
  { loading: () => <Skeleton className="rounded-card h-64 w-full" /> },
);

const StatusDonut = dynamic(
  async () => {
    const { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } = await import('recharts');
    return function Donut({ data }: { data: Array<{ name: string; value: number }> }) {
      const COLORS = ['#2F6BFF', '#6C9CFF', '#121829', '#2F6BFF', '#6C9CFF'];
      return (
        <div className="flex h-64 w-full items-center justify-center">
          <ResponsiveContainer width={260} height={260}>
            <PieChart>
              <Pie
                dataKey="value"
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                startAngle={0}
                endAngle={360}
                fill="#888"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
                <Tooltip />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    };
  },
  { loading: () => <Skeleton className="rounded-card h-64 w-full" /> },
);

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
  DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
  REFUNDED: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
};

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        const allOrders = ordersRes || [];
        const sellers = sellersRes || [];

        const totalRevenue = allOrders.reduce(
          (sum: number, o: any) => sum + Number(o.total || 0),
          0,
        );
        const pendingSellers = sellers.filter((s: any) => s.status === 'PENDING').length;

        setStats({
          totalUsers: users.length,
          totalProducts: products.length,
          totalOrders: allOrders.length,
          totalRevenue,
          pendingSellers,
          activeSellers: sellers.filter((s: any) => s.status === 'APPROVED').length,
        });
        setOrders(allOrders.slice(0, 10));
        setLoading(false);
      })
      .catch((e: any) => {
        setError(e.message || 'Failed to load overview data');
        setLoading(false);
      });
  }, [user]);

  const salesByDay = useMemo(() => {
    if (!stats) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const result: Array<{ name: string; sales: number; orders: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split('T')[0];
      let revenue = 0;
      let orderCount = 0;
      for (const o of orders) {
        const oDate = new Date(o.createdAt).toISOString().split('T')[0];
        if (oDate === key) {
          revenue += Number(o.total || 0);
          orderCount += 1;
        }
      }
      result.push({
        name: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        sales: revenue,
        orders: orderCount,
      });
    }
    return result;
  }, [orders]);

  const ordersByStatus = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [orders]);

  if (loading) {
    return (
      <div>
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="rounded-card h-32 w-full" />
          ))}
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-12">
          <div className="md:col-span-8 lg:col-span-7">
            <Skeleton className="rounded-card h-64 w-full" />
          </div>
          <div className="md:col-span-4 lg:col-span-5">
            <Skeleton className="rounded-card h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-text text-xl font-bold">Unable to load overview</h2>
        <p className="text-muted">{error}</p>
        <Button
          onClick={() => window.location.reload()}
          className="bg-accent hover:bg-accent-hover"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Overview</h1>
          <p className="text-muted">Platform-wide metrics and insights.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-5">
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
                  <PriceDisplay amount={stats?.totalRevenue || 0} />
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
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-text text-lg font-semibold">Sales (last 30 days)</h2>
            </div>
            <SalesChart data={salesByDay} />
          </div>
        </div>
        <div className="md:col-span-4 lg:col-span-5">
          <div className="glass rounded-card border p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-text text-lg font-semibold">Orders by Status</h2>
            </div>
            <StatusDonut data={ordersByStatus} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-12">
          <div className="glass rounded-card border p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-text text-lg font-semibold">Recent Orders</h2>
              <Link href="/admin/orders" className="text-accent hover:text-accent-hover text-sm">
                View all orders
              </Link>
            </div>
            {orders.length === 0 ? (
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
                  <tbody className="divide-y divide-white/10">
                    {orders.map((o) => (
                      <tr key={o.id} className="transition-colors hover:bg-white/5">
                        <td className="px-4 py-3 font-mono text-sm">{o.orderNumber}</td>
                        <td className="px-4 py-3 text-sm">{o.user?.name || 'Unknown'}</td>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
