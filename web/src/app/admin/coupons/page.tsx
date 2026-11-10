'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';

export default function AdminCouponsPage() {
  const { user } = useAuth();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [type, setType] = useState('PERCENT');
  const [value, setValue] = useState('');
  const [minPurchase, setMinPurchase] = useState('');

  useEffect(() => {
    document.title = 'Coupons | Admin Panel';
    if (!user) return;
    apiClient
      .get('/coupons')
      .then((data: any) => setCoupons(data))
      .catch(() => setLoading(false))
      .finally(() => setLoading(false));
  }, [user]);

  const createCoupon = async () => {
    if (!code || !value) return;
    try {
      await apiClient.post('/coupons', {
        code,
        type,
        value: Number(value),
        minPurchase: minPurchase ? Number(minPurchase) : undefined,
        isActive: true,
      });
      setCode('');
      setValue('');
      setMinPurchase('');
      apiClient.get('/coupons').then((data: any) => setCoupons(data));
    } catch (err: any) {
      window.alert(err.message || 'Failed to create coupon');
    }
  };

  const deleteCoupon = async (id: string) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      // No delete endpoint yet, just mark inactive via update if available
      window.alert('Delete not yet implemented via API');
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <DashboardLayout userRole="ADMIN">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="ADMIN">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Coupons</h1>
          <p className="text-muted">Manage discount coupons.</p>
        </div>
      </div>

      <div className="mb-8 rounded-card border p-6">
        <h2 className="text-text font-semibold mb-4">Create Coupon</h2>
        <div className="grid gap-4 md:grid-cols-4">
          <Input
            label="Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="WELCOME10"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-white focus:border-accent focus:ring-1 focus:ring-accent"
          >
            <option value="PERCENT">Percent</option>
            <option value="FIXED">Fixed Amount</option>
          </select>
          <Input
            label="Value"
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="10"
          />
          <Input
            label="Min Purchase (LKR)"
            type="number"
            value={minPurchase}
            onChange={(e) => setMinPurchase(e.target.value)}
            placeholder="50"
          />
          <Button
            onClick={createCoupon}
            className="bg-accent hover:bg-accent-hover"
          >
            Create
          </Button>
        </div>
      </div>

      <div className="rounded-card border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Value</th>
                <th className="px-4 py-3 text-right">Min Purchase</th>
                <th className="px-4 py-3 text-right">Used</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {coupons.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-white/5">
                  <td className="px-4 py-3 font-mono text-sm font-medium text-text">
                    {c.code}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted">{c.type}</td>
                  <td className="px-4 py-3 text-right text-text">
                    {c.type === 'PERCENT' ? `${c.value}%` : formatPrice(c.value)}
                  </td>
                  <td className="px-4 py-3 text-right text-muted text-sm">
                    {c.minPurchase ? formatPrice(c.minPurchase) : '-'}
                  </td>
                  <td className="px-4 py-3 text-right text-muted text-sm">
                    {c.usedCount || 0}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      c.isActive ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10' : 'text-muted border-white/10 bg-white/5'
                    }`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

import { Input } from '@/components/ui/input';
