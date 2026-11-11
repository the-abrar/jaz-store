'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useEffect, useState } from 'react';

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
          <h1 className="text-text text-3xl font-bold">Audit Log</h1>
          <p className="text-muted">Admin action history.</p>
        </div>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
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
                <tr key={log.id} className="transition-colors hover:bg-white/5">
                  <td className="text-muted px-4 py-3 font-mono text-sm">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="text-text px-4 py-3 text-sm">
                    {log.actor?.name || log.actor?.email || 'System'}
                  </td>
                  <td className="text-text px-4 py-3 text-sm font-medium">{log.action}</td>
                  <td className="text-muted px-4 py-3 text-sm">{log.entity}</td>
                  <td className="text-muted px-4 py-3 text-right font-mono text-sm">
                    {log.entityId}
                  </td>
                  <td className="text-muted px-4 py-3 text-right text-sm">
                    {log.metadata ? JSON.stringify(log.metadata) : '-'}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-muted px-4 py-8 text-center">
                    No audit log entries found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
