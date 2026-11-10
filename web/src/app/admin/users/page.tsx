'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { useDebouncedCallback } from '@/lib/hooks/use-debounced-callback';

const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'text-red-400 border-red-500/20 bg-red-500/10',
  SELLER: 'text-accent border-accent/20 bg-accent/10',
  BUYER: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
};

export default function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearchFn = useDebouncedCallback(setSearch, 300);
  const debouncedSearch = () => debouncedSearchFn(search);

  useEffect(() => {
    document.title = 'Users | Admin Panel';
    loadUsers();
  }, [user, debouncedSearch]);

  const loadUsers = async () => {
    if (!user) return;
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      const data = await apiClient.get(`/users?${params.toString()}`);
      setUsers(data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  const banUser = async (id: string) => {
    if (!window.confirm('Ban this user? This will revoke their session.')) return;
    try {
      await apiClient.patch(`/users/${id}/ban`);
      setUsers(users.map((u) => (u.id === id ? { ...u, role: 'BUYER' } : u)));
    } catch (err: any) {
      window.alert(err.message || 'Failed to ban user');
    }
  };

  const unbanUser = async (id: string) => {
    try {
      await apiClient.patch(`/users/${id}/unban`);
      setUsers(users.map((u) => (u.id === id ? { ...u, role: 'BUYER' } : u)));
    } catch (err: any) {
      window.alert(err.message || 'Failed to unban user');
    }
  };

  const changeRole = async (id: string, role: string) => {
    try {
      await apiClient.patch(`/users/${id}/role`, { role });
      setUsers(users.map((u) => (u.id === id ? { ...u, role } : u)));
    } catch (err: any) {
      window.alert(err.message || 'Failed to change role');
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

  const filteredUsers = users.filter((u) =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout userRole="ADMIN">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Users</h1>
          <p className="text-muted">Manage platform users.</p>
        </div>
        <Input
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64"
        />
      </div>

      <div className="rounded-card border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                        <span className="text-muted">{u.name?.[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-text">{u.name}</p>
                        <p className="text-xs text-muted">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted text-sm">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${ROLE_COLORS[u.role] || 'text-muted'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-muted text-sm">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={u.role === 'ADMIN'}
                        onClick={() => changeRole(u.id, 'BUYER')}
                        className="w-auto"
                      >
                        Make Buyer
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={u.role === 'ADMIN'}
                        onClick={() => changeRole(u.id, 'SELLER')}
                        className="w-auto"
                      >
                        Make Seller
                      </Button>
                      {u.role !== 'ADMIN' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            u.role === 'BUYER' ? banUser(u.id) : unbanUser(u.id)
                          }
                          className="w-auto text-red-400 border-red-400/20 bg-red-500/5 hover:bg-red-500/10"
                        >
                          {u.role === 'BUYER' ? 'Ban' : 'Unban'}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No users found.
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
