'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';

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
          <h1 className="text-text text-3xl font-bold">Sellers</h1>
          <p className="text-muted">Manage seller applications and stores.</p>
        </div>
      </div>

      <div className="rounded-card border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="px-4 py-3">Store Name</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Products</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {sellers.map((s: any) => (
                <tr key={s.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                        <span className="text-muted">{s.storeName?.[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-text">{s.storeName}</p>
                        <p className="text-xs text-muted">{s.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-text">{s.user?.name || 'Unknown'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      s.status === 'APPROVED'
                        ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10'
                        : s.status === 'PENDING'
                        ? 'text-amber-400 border-amber-500/20 bg-amber-500/10'
                        : s.status === 'REJECTED'
                        ? 'text-red-400 border-red-500/20 bg-red-500/10'
                        : 'text-blue-400 border-blue-500/20 bg-blue-500/10'
                    }`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-muted text-sm">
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
                                setSellers(sellers.map((s) =>
                                  s.id === s.id ? { ...s, status: 'APPROVED' } : s
                                ));
                              }
                            }}
                            className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded hover:bg-emerald-500/20"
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
                                  setSellers(sellers.map((s) =>
                                    s.id === s.id ? { ...s, status: 'REJECTED' } : s
                                  ));
                                }
                              }
                            }}
                            className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded hover:bg-red-500/20"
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
    </DashboardLayout>
  );
}
