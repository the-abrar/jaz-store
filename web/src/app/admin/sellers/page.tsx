'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

const STATUS_LABELS: Record<string, string> = {
  APPROVED: 'Approved',
  PENDING: 'Pending',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
};

export default function AdminSellersPage() {
  const { user } = useAuth();
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    document.title = 'Sellers | Admin Panel';
    if (!user) return;
    apiClient
      .get('/seller-profile')
      .then((data: any) => {
        setSellers(data);
        setError(null);
        setLoading(false);
      })
      .catch((e: any) => {
        setError(e.message || 'Failed to load sellers');
        setLoading(false);
      });
  }, [user]);

  const reviewSeller = async (
    id: string,
    status: 'APPROVED' | 'REJECTED' | 'SUSPENDED',
    reason?: string,
  ) => {
    if (status === 'REJECTED' && !reason) {
      window.alert('Rejection reason is required');
      return;
    }
    try {
      await apiClient.patch(`/seller-profile/${id}/review`, { status, rejectionReason: reason });
      await loadSellers();
    } catch (err: any) {
      window.alert(err.message || 'Failed to review seller');
    }
  };

  const loadSellers = async () => {
    if (!user) return;
    try {
      const data = await apiClient.get('/seller-profile');
      setSellers(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load sellers');
    } finally {
      setLoading(false);
    }
  };

  const filteredSellers = useMemo(() => {
    if (statusFilter === 'all') return sellers;
    return sellers.filter((s) => s.status === statusFilter);
  }, [sellers, statusFilter]);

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
        <h2 className="text-text text-xl font-bold">Unable to load sellers</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadSellers} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Sellers</h1>
          <p className="text-muted">Manage seller applications and stores.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="focus:border-accent focus:ring-accent w-48 rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
        >
          <option value="all">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Store Name</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Products</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredSellers.map((s: any) => (
                <tr key={s.id} className="transition-colors hover:bg-white/5">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5">
                        <span className="text-muted">{s.storeName?.[0]}</span>
                      </div>
                      <div>
                        <p className="text-text font-medium">{s.storeName}</p>
                        <p className="text-muted text-xs">{s.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-text px-4 py-3 text-sm">{s.user?.name || 'Unknown'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        s.status === 'APPROVED'
                          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                          : s.status === 'PENDING'
                            ? 'border-amber-500/20 bg-amber-500/10 text-amber-400'
                            : s.status === 'REJECTED'
                              ? 'border-red-500/20 bg-red-500/10 text-red-400'
                              : 'border-blue-500/20 bg-blue-500/10 text-blue-400'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="text-muted px-4 py-3 text-right text-sm">
                    {s._count?.products || 0}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2">
                      <Link
                        href={`/stores/${s.slug}`}
                        className="text-accent hover:text-accent-hover text-sm font-medium"
                      >
                        View Store
                      </Link>
                      {s.status === 'PENDING' && (
                        <div className="flex gap-1">
                          <Button
                            onClick={() => reviewSeller(s.id, 'APPROVED')}
                            className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400 hover:bg-emerald-500/20"
                          >
                            Approve
                          </Button>
                          <Button
                            onClick={() => {
                              const reason = window.prompt('Rejection reason:');
                              if (reason) reviewSeller(s.id, 'REJECTED', reason);
                            }}
                            className="rounded border border-red-500/20 bg-red-500/10 px-2 py-1 text-xs text-red-400 hover:bg-red-500/20"
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                      {s.status === 'APPROVED' && (
                        <Button
                          onClick={() => {
                            if (
                              window.confirm('Suspend this seller? Their products will be hidden.')
                            ) {
                              reviewSeller(s.id, 'SUSPENDED');
                            }
                          }}
                          className="rounded border border-blue-500/20 bg-blue-500/10 px-2 py-1 text-xs text-blue-400 hover:bg-blue-500/20"
                        >
                          Suspend
                        </Button>
                      )}
                      {(s.status === 'REJECTED' || s.status === 'SUSPENDED') && (
                        <Button
                          onClick={() => reviewSeller(s.id, 'APPROVED')}
                          className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400 hover:bg-emerald-500/20"
                        >
                          Approve
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSellers.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-muted px-4 py-8 text-center">
                    No sellers found.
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
