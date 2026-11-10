'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import NextImage from 'next/image';
import { useToast } from '@/components/ui/toast';
import { Plus, Trash2, X } from 'lucide-react';
import Link from 'next/link';

export default function SellerSettingsPage() {
  const { user } = useAuth();
  const { add } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    storeName: '',
    description: '',
    logoUrl: '',
    phone: '',
  });

  useEffect(() => {
    document.title = 'Store Settings | Seller Dashboard';
    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    try {
      const data = await apiClient.get('/seller-profile/me');
      setProfile(data);
      setForm({
        storeName: data.storeName || '',
        description: data.description || '',
        logoUrl: data.logoUrl || '',
        phone: data.phone || '',
      });
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await apiClient.patch('/seller-profile/me', form);
      await loadProfile();
      add({ title: 'Store updated', variant: 'success' });
    } catch (err: any) {
      add({ title: 'Update failed', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout userRole="SELLER">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="rounded-card h-64 w-full" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  if (!profile) {
    return (
      <DashboardLayout userRole="SELLER">
        <div className="text-center py-20">
          <h2 className="text-text text-2xl font-bold">No seller profile</h2>
          <p className="text-muted">Please apply as a seller first.</p>
                <Link
                  href="/sell"
                  className="bg-accent hover:bg-accent-hover rounded-md p-2 text-sm font-medium text-white transition-colors"
                >
                  Apply as Seller
                </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="SELLER">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Store Settings</h1>
          <p className="text-muted">Manage your store profile.</p>
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-4 lg:col-span-3">
          <div className="glass rounded-card border p-6">
            <div className="flex flex-col items-center">
              <div className="relative mb-4">
                {profile.logoUrl ? (
                  <NextImage
                    src={profile.logoUrl}
                    alt="Store logo"
                    width={120}
                    height={120}
                    className="w-24 h-24 rounded-full object-cover border border-white/10"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center">
                    <span className="text-muted text-lg">{profile.storeName?.[0]}</span>
                  </div>
                )}
                <button
                  onClick={() => {
                    // File upload would go here
                  }}
                  className="absolute bottom-0 right-0 bg-accent rounded-full p-2 hover:bg-accent-hover transition-colors"
                >
                  <Plus className="w-4 h-4 text-white" />
                </button>
              </div>
              <h3 className="text-text font-bold">{profile.storeName}</h3>
              <p className="text-muted text-sm">@{profile.slug}</p>
            </div>
          </div>
        </div>

        <div className="md:col-span-8 lg:col-span-9">
          <div className="glass rounded-card border p-6">
            <form onSubmit={(e) => { e.preventDefault(); saveProfile(); }} className="space-y-6">
              <Input
                label="Store Name"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                placeholder="e.g. Nova Electronics"
              />
              <Input
                label="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Tell customers about your store"
                className="h-40"
              />
              <Input
                label="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+94 77 123 4567"
              />
              <Input
                label="Logo URL"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="https://example.com/logo.png"
              />
              <div className="flex gap-3">
                <Button type="submit" disabled={saving} className="bg-accent hover:bg-accent-hover">
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button variant="outline" onClick={loadProfile} className="w-auto">
                  Reset
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
