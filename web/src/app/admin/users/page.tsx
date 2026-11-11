'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useDebouncedCallback } from '@/lib/hooks/use-debounced-callback';
import { formatPrice } from '@/lib/utils';
import { useEffect, useState } from 'react';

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
      if (search) params.set('search', search);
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
      <div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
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

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-white/5">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5">
                        <span className="text-muted">{u.name?.[0]}</span>
                      </div>
                      <div>
                        <p className="text-text font-medium">{u.name}</p>
                        <p className="text-muted text-xs">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-muted px-4 py-3 text-sm">{u.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${ROLE_COLORS[u.role] || 'text-muted'}`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="text-muted px-4 py-3 text-right text-sm">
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
                          onClick={() => (u.role === 'BUYER' ? banUser(u.id) : unbanUser(u.id))}
                          className="w-auto border-red-400/20 bg-red-500/5 text-red-400 hover:bg-red-500/10"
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
                  <td colSpan={6} className="text-muted px-4 py-8 text-center">
                    No users found.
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
