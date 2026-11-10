'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';

const STATUS_COLORS: Record<string, string> = {
  REQUESTED: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  APPROVED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  REJECTED: 'text-red-400 border-red-500/20 bg-red-500/10',
  REFUNDED: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
};

export default function AdminRefundsPage() {
  const { user } = useAuth();
  const [refunds, setRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Refunds | Admin Panel';
    if (!user) return;
    apiClient
      .get('/refunds')
      .then((data: any) => setRefunds(data))
      .catch(() => setLoading(false))
      .finally(() => setLoading(false));
  }, [user]);

  const reviewRefund = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await apiClient.patch(`/refunds/${id}`, { status });
      setRefunds(refunds.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err: any) {
      window.alert(err.message || 'Failed to review refund');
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
          <h1 className="text-text text-3xl font-bold">Refunds</h1>
          <p className="text-muted">Manage refund requests.</p>
        </div>
      </div>

      <div className="rounded-card border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="px-4 py-3">Refund ID</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Reason</th>
                <th className="px-4 py-3 text-right">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {refunds.map((r: any) => (
                <tr key={r.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 font-mono text-sm text-text">
                    {r.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-text">
                    {r.order?.orderNumber || 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-sm text-text">
                    {r.user?.name || 'Unknown'}
                  </td>
                  <td className="px-4 py-3 text-right text-text">
                    {formatPrice(r.amount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted">
                    {r.reason}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      STATUS_COLORS[r.status] || 'text-muted'
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {r.status === 'REQUESTED' && (
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          onClick={() => reviewRefund(r.id, 'APPROVED')}
                          className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded hover:bg-emerald-500/20"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => reviewRefund(r.id, 'REJECTED')}
                          className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded hover:bg-red-500/20"
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {refunds.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No refund requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
