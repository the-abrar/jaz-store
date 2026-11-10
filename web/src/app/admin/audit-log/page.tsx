'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminAuditLogPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Audit Log | Admin Panel';
    if (!user) return;
    apiClient
      .get('/audit-log')
      .then((data: any) => setLogs(data))
      .catch(() => setLoading(false))
      .finally(() => setLoading(false));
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
          <h1 className="text-text text-3xl font-bold">Audit Log</h1>
          <p className="text-muted">Admin action history.</p>
        </div>
      </div>

      <div className="rounded-card border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3 text-right">Entity ID</th>
                <th className="px-4 py-3 text-right">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 text-sm text-muted font-mono">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-sm text-text">
                    {log.actor?.name || log.actor?.email || 'System'}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-text">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted">
                    {log.entity}
                  </td>
                  <td className="px-4 py-3 text-right text-sm text-muted font-mono">
                    {log.entityId}
                  </td>
                  <td className="px-4 py-3 text-right text-sm text-muted">
                    {log.metadata ? JSON.stringify(log.metadata) : '-'}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No audit log entries found.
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
