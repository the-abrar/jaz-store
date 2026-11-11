'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function AdminSellersPage() {
  const { user } = useAuth();
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Sellers | Admin Panel';
    if (!user) return;
    apiClient
      .get('/seller-profile')
      .then((data: any) => {
        setSellers(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  if (loading) {
    return (
      <>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Sellers</h1>
          <p className="text-muted">Manage seller applications and stores.</p>
        </div>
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
              {sellers.map((s: any) => (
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
                            onClick={() => {
                              if (window.confirm('Approve this seller?')) {
                                apiClient.patch(`/seller-profile/${s.id}/review`, {
                                  status: 'APPROVED',
                                });
                                setSellers(
                                  sellers.map((s) =>
                                    s.id === s.id ? { ...s, status: 'APPROVED' } : s,
                                  ),
                                );
                              }
                            }}
                            className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400 hover:bg-emerald-500/20"
                          >
                            Approve
                          </Button>
                          <Button
                            onClick={() => {
                              if (window.confirm('Reject this seller?')) {
                                const reason = window.prompt('Rejection reason:');
                                if (reason) {
                                  apiClient.patch(`/seller-profile/${s.id}/review`, {
                                    status: 'REJECTED',
                                    rejectionReason: reason,
                                  });
                                  setSellers(
                                    sellers.map((s) =>
                                      s.id === s.id ? { ...s, status: 'REJECTED' } : s,
                                    ),
                                  );
                                }
                              }
                            }}
                            className="rounded border border-red-500/20 bg-red-500/10 px-2 py-1 text-xs text-red-400 hover:bg-red-500/20"
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
