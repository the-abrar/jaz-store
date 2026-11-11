'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useEffect, useMemo, useState } from 'react';

export default function AdminAuditLogPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 25;

  useEffect(() => {
    document.title = 'Audit Log | Admin Panel';
    if (!user) return;
    loadLogs();
  }, [user]);

  const loadLogs = async () => {
    if (!user) return;
    try {
      const data = await apiClient.get('/audit-log');
      setLogs(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load audit log');
    } finally {
      setLoading(false);
    }
  };

  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return logs.slice(start, start + pageSize);
  }, [logs, page]);

  const totalPages = Math.max(1, Math.ceil(logs.length / pageSize));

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
        <h2 className="text-text text-xl font-bold">Unable to load audit log</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadLogs} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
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
              {paginatedLogs.map((log: any) => (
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
              {paginatedLogs.length === 0 && (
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

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-white/10 p-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-9 w-auto px-3 text-xs"
          >
            Prev
          </Button>
          <span className="text-muted text-xs">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="h-9 w-auto px-3 text-xs"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
