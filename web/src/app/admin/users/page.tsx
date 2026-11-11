'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useDebouncedCallback } from '@/lib/hooks/use-debounced-callback';
import { formatPrice } from '@/lib/utils';
import { useEffect, useMemo, useState } from 'react';

const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'text-red-400 border-red-500/20 bg-red-500/10',
  SELLER: 'text-accent border-accent/20 bg-accent/10',
  BUYER: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
};

const STATUS_LABELS: Record<string, string> = {
  ADMIN: 'Active',
  SELLER: 'Active',
  BUYER: 'Active',
};

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { add } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const debouncedSearchFn = useDebouncedCallback((val: string) => setSearch(val), 300);
  const debouncedSearch = () => debouncedSearchFn(search);

  useEffect(() => {
    document.title = 'Users | Admin Panel';
    loadUsers();
  }, [user, debouncedSearchFn]);

  const loadUsers = async () => {
    if (!user) return;
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const data = await apiClient.get(`/users?${params.toString()}`);
      setUsers(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const banUser = async (id: string) => {
    if (!window.confirm('Ban this user? This will revoke their session.')) return;
    try {
      await apiClient.patch(`/users/${id}/ban`);
      add({ title: 'User banned', variant: 'success' });
      await loadUsers();
    } catch (err: any) {
      add({
        title: 'Ban failed',
        description: err.message || 'Failed to ban user',
        variant: 'error',
      });
    }
  };

  const unbanUser = async (id: string) => {
    try {
      await apiClient.patch(`/users/${id}/unban`);
      add({ title: 'User unbanned', variant: 'success' });
      await loadUsers();
    } catch (err: any) {
      add({
        title: 'Unban failed',
        description: err.message || 'Failed to unban user',
        variant: 'error',
      });
    }
  };

  const changeRole = async (id: string, role: string) => {
    try {
      await apiClient.patch(`/users/${id}/role`, { role });
      add({ title: 'Role updated', variant: 'success' });
      await loadUsers();
    } catch (err: any) {
      add({
        title: 'Role update failed',
        description: err.message || 'Failed to change role',
        variant: 'error',
      });
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase());
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, search, roleFilter]);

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
        <h2 className="text-text text-xl font-bold">Unable to load users</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadUsers} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Users</h1>
          <p className="text-muted">Manage platform users.</p>
        </div>
        <div className="flex gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="focus:border-accent focus:ring-accent w-48 rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
          >
            <option value="all">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="SELLER">Seller</option>
            <option value="BUYER">Buyer</option>
          </select>
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              debouncedSearchFn(e.target.value);
            }}
            className="w-64"
          />
        </div>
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
              {filteredUsers.map((u) => {
                const isSelf = user && u.id === user.id;
                return (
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
                        {!isSelf && u.role !== 'BUYER' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => changeRole(u.id, 'BUYER')}
                            className="w-auto"
                          >
                            Make Buyer
                          </Button>
                        )}
                        {!isSelf && u.role !== 'SELLER' && u.role !== 'ADMIN' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => changeRole(u.id, 'SELLER')}
                            className="w-auto"
                          >
                            Make Seller
                          </Button>
                        )}
                        {!isSelf && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => (u.role === 'BUYER' ? banUser(u.id) : unbanUser(u.id))}
                            className="w-auto border-red-400/20 bg-red-500/5 text-red-400 hover:bg-red-500/10"
                          >
                            {u.role === 'BUYER' ? 'Ban' : 'Unban'}
                          </Button>
                        )}
                        {isSelf && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                            className="text-muted w-auto"
                          >
                            You
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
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
