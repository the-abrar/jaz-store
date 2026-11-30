'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { PriceDisplay } from '@/components/ui/price-display';
import { useEffect, useMemo, useState } from 'react';

export default function AdminCouponsPage() {
  const { user } = useAuth();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [type, setType] = useState('PERCENT');
  const [value, setValue] = useState('');
  const [minPurchase, setMinPurchase] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [perUserLimit, setPerUserLimit] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    document.title = 'Coupons | Admin Panel';
    if (!user) return;
    loadCoupons();
  }, [user]);

  const loadCoupons = async () => {
    try {
      const data = await apiClient.get('/coupons');
      setCoupons(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  const createCoupon = async () => {
    if (!code || !value) return;
    try {
      await apiClient.post('/coupons', {
        code,
        type,
        value: Number(value),
        minPurchase: minPurchase ? Number(minPurchase) : undefined,
        maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
        usageLimit: usageLimit ? Number(usageLimit) : undefined,
        perUserLimit: perUserLimit ? Number(perUserLimit) : undefined,
        startsAt: startsAt || undefined,
        expiresAt: expiresAt || undefined,
        isActive,
      });
      setCode('');
      setValue('');
      setMinPurchase('');
      setMaxDiscount('');
      setUsageLimit('');
      setPerUserLimit('');
      setStartsAt('');
      setExpiresAt('');
      setIsActive(true);
      await loadCoupons();
    } catch (err: any) {
      window.alert(err.message || 'Failed to create coupon');
    }
  };

  const updateCoupon = async (id: string, data: any) => {
    try {
      await apiClient.patch(`/coupons/${id}`, data);
      await loadCoupons();
    } catch (err: any) {
      window.alert(err.message || 'Failed to update coupon');
    }
  };

  const deleteCoupon = async (id: string) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await apiClient.delete(`/coupons/${id}`);
      await loadCoupons();
    } catch (err: any) {
      window.alert(err.message || 'Failed to delete coupon');
    }
  };

  const toggleActive = async (id: string, current: boolean) => {
    await updateCoupon(id, { isActive: !current });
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
        <h2 className="text-text text-xl font-bold">Unable to load coupons</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadCoupons} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Coupons</h1>
          <p className="text-muted">Manage discount coupons.</p>
        </div>
      </div>

      <div className="rounded-card mb-8 border p-6">
        <h2 className="text-text mb-4 font-semibold">Create Coupon</h2>
        <div className="grid gap-4 md:grid-cols-5">
          <Input
            label="Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="WELCOME10"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="focus:border-accent focus:ring-accent w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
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
          <Input
            label="Max Discount (LKR)"
            type="number"
            value={maxDiscount}
            onChange={(e) => setMaxDiscount(e.target.value)}
            placeholder="500"
          />
          <Input
            label="Usage Limit"
            type="number"
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
            placeholder="100"
          />
          <Input
            label="Per-User Limit"
            type="number"
            value={perUserLimit}
            onChange={(e) => setPerUserLimit(e.target.value)}
            placeholder="1"
          />
          <Input
            label="Starts At"
            type="date"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
          <Input
            label="Expires At"
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          <select
            value={isActive ? 'true' : 'false'}
            onChange={(e) => setIsActive(e.target.value === 'true')}
            className="focus:border-accent focus:ring-accent rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
          <Button onClick={createCoupon} className="bg-accent hover:bg-accent-hover">
            Create
          </Button>
        </div>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Value</th>
                <th className="px-4 py-3 text-right">Min Purchase</th>
                <th className="px-4 py-3 text-right">Usage</th>
                <th className="px-4 py-3 text-right">Status</th>
                <th className="px-4 py-3 text-right">Expires</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {coupons.map((c) => {
                const usageText = c.usageLimit
                  ? `${c.usedCount || 0} / ${c.usageLimit}`
                  : `${c.usedCount || 0} / ∞`;
                return (
                  <tr key={c.id} className="transition-colors hover:bg-white/5">
                    <td className="text-text px-4 py-3 font-mono text-sm font-medium">{c.code}</td>
                    <td className="text-muted px-4 py-3 text-sm">{c.type}</td>
                    <td className="px-4 py-3 text-right">
                      {c.type === 'PERCENT' ? `${c.value}%` : <PriceDisplay amount={c.value} />}
                    </td>
                    <td className="text-muted px-4 py-3 text-right text-sm">
                      {c.minPurchase ? <PriceDisplay amount={c.minPurchase} /> : '-'}
                    </td>
                    <td className="text-muted px-4 py-3 text-right text-sm">{usageText}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium ${
                          c.isActive
                            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                            : 'text-muted border-white/10 bg-white/5'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-muted px-4 py-3 text-right text-sm">
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateCoupon(c.id, { isActive: !c.isActive })}
                          className="w-auto text-xs"
                        >
                          {c.isActive ? 'Pause' : 'Activate'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteCoupon(c.id)}
                          className="w-auto border-red-400/20 text-xs text-red-400 hover:bg-red-500/10"
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {coupons.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-muted px-4 py-8 text-center">
                    No coupons found.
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
