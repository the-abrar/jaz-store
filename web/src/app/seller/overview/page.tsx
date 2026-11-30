'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { PriceDisplay } from '@/components/ui/price-display';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertCircle, Award, CreditCard, ShoppingBag } from 'lucide-react';

const RevenueChart = dynamic(
  async () => {
    const { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } =
      await import('recharts');
    return function Chart({ data }: { data: Array<{ name: string; revenue: number }> }) {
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

export default function SellerOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [dailyRevenue, setDailyRevenue] = useState<Array<{ name: string; revenue: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Overview | Seller Dashboard';
    if (!user) return;

    Promise.all([
      apiClient.get('/seller-profile/products').catch(() => ({ items: [] })),
      apiClient.get('/orders').catch(() => ({ items: [] })),
    ])
      .then(([productsRes, ordersRes]) => {
        const products = productsRes?.items || [];
        const orders = ordersRes?.items || [];

        const totalRevenue = orders.reduce((sum: number, o: any) => sum + Number(o.total || 0), 0);
        const totalOrders = orders.length;
        const totalUnits = orders.reduce(
          (sum: number, o: any) =>
            sum + (o.items?.reduce((iSum: number, i: any) => iSum + Number(i.quantity), 0) || 0),
          0,
        );
        const lowStock = products.filter((p: any) => Number(p.stock || 0) <= 5).length;

        setStats({
          totalRevenue,
          totalOrders,
          totalUnits,
          lowStock,
        });
        setTopProducts(products.slice(0, 5));
        setRecentOrders(orders.slice(0, 5));

        // 30-day revenue chart from order createdAt dates
        const today = new Date();
        const days: Array<{ name: string; revenue: number }> = [];
        for (let i = 29; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          days.push({
            name: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            revenue: 0,
          });
        }
        const byDay = new Map(days.map((x) => [x.name, x]));
        for (const o of orders) {
          const created = o.createdAt ? new Date(o.createdAt) : null;
          if (!created) continue;
          const key = created.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          const entry = byDay.get(key);
          if (entry) {
            entry.revenue += Number(o.total || 0);
          }
        }
        setDailyRevenue(days);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  if (loading) {
    return (
      <>
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="rounded-card h-32 w-full" />
          ))}
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-text text-3xl font-bold">Overview</h1>
            <p className="text-muted">
              Welcome back, {user?.name}. Here&apos;s how your store is performing.
            </p>
          </div>
          <Link href="/seller/products">
            <Button className="bg-accent hover:bg-accent-hover">
              <ShoppingBag className="mr-2 h-4 w-4" /> Add Product
            </Button>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="mb-8 grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          <div className="glass rounded-card border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted text-sm">Total Revenue</p>
                <p className="text-text text-2xl font-bold"><PriceDisplay amount={stats?.totalRevenue || 0} /></p>
              </div>
              <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
                <CreditCard className="h-5 w-5" />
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
                <ShoppingBag className="h-5 w-5" />
              </div>
            </div>
          </div>
          <div className="glass rounded-card border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted text-sm">Units Sold</p>
                <p className="text-text text-2xl font-bold">{stats?.totalUnits || 0}</p>
              </div>
              <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
                <Award className="h-5 w-5" />
              </div>
            </div>
          </div>
          <div className="glass rounded-card border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted text-sm">Low Stock Items</p>
                <p className="text-text text-2xl font-bold">{stats?.lowStock || 0}</p>
              </div>
              <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
                <AlertCircle className="h-5 w-5" />
              </div>
            </div>
          </div>
        </div>

        {/* 30-day revenue chart */}
        <div className="mb-8 grid gap-6 md:grid-cols-12">
          <div className="md:col-span-12 lg:col-span-8">
            <div className="glass rounded-card border p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-text text-lg font-semibold">Revenue (last 30 days)</h2>
              </div>
              <RevenueChart data={dailyRevenue} />
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          {/* Top Products */}
          <div className="md:col-span-8 lg:col-span-7">
            <div className="glass rounded-card border p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-text text-lg font-semibold">Top Products</h2>
                <Link
                  href="/seller/products"
                  className="text-accent hover:text-accent-hover text-xs font-medium"
                >
                  View all
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-muted border-b border-white/10">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {topProducts.map((p: any) => (
                      <tr key={p.id} className="transition-colors hover:bg-white/5">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md border border-white/10 bg-white/5">
                              <img
                                src={p.images?.[0]?.url || '/images/ACC-CAP-012/CAP1.png'}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <p className="text-text font-medium">{p.name}</p>
                          </div>
                        </td>
                        <td className="text-text px-4 py-3 text-right"><PriceDisplay amount={p.price} /></td>
                        <td className="text-muted px-4 py-3 text-right">{p.stock}</td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-medium ${
                              p.stock === 0
                                ? 'border border-red-500/20 bg-red-500/10 text-red-400'
                                : p.stock <= 5
                                  ? 'border border-amber-500/20 bg-amber-500/10 text-amber-400'
                                  : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                            }`}
                          >
                            {p.stock === 0
                              ? 'Out of Stock'
                              : p.stock <= 5
                                ? 'Low Stock'
                                : 'In Stock'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="md:col-span-4 lg:col-span-5">
            <div className="glass rounded-card border p-6">
              <h2 className="text-text mb-6 text-lg font-semibold">Recent Orders</h2>
              {recentOrders.length === 0 ? (
                <p className="text-muted py-8 text-center">No recent orders.</p>
              ) : (
                <div className="space-y-4">
                  {recentOrders.map((o: any) => (
                    <div key={o.id} className="rounded-md border border-white/10 bg-white/5 p-3">
                      <div className="mb-2 flex items-start justify-between">
                        <p className="text-text font-mono text-xs font-medium">{o.orderNumber}</p>
                        <span
                          className={`text-xs font-medium ${
                            o.status === 'DELIVERED'
                              ? 'text-emerald-400'
                              : o.status === 'PENDING'
                                ? 'text-amber-400'
                                : o.status === 'CANCELLED'
                                  ? 'text-red-400'
                                  : 'text-blue-400'
                          }`}
                        >
                          {o.status}
                        </span>
                      </div>
                      <p className="text-muted text-xs">{o.items?.length || 0} item(s)</p>
                      <p className="text-text text-sm font-medium"><PriceDisplay amount={o.total} /></p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
