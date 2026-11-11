'use client';

import { FormField } from '@/components/dashboard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import NextImage from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';

export default function SellerSettingsPage() {
  const { user, accessToken } = useAuth();
  const { add } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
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

  const uploadLogo = async (file: File) => {
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/upload/product`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken ?? ''}`,
          },
          body: formData,
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || 'Logo upload failed');
      }
      const data = await res.json();
      setForm((prev) => ({ ...prev, logoUrl: data.data.url }));
      add({ title: 'Logo uploaded', variant: 'success' });
    } catch (err: any) {
      add({ title: 'Logo upload failed', description: err.message, variant: 'error' });
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) {
    return (
      <>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="rounded-card h-64 w-full" />
          ))}
        </div>
      </>
    );
  }

  if (!profile) {
    return (
      <>
        <div className="py-20 text-center">
          <h2 className="text-text text-2xl font-bold">No seller profile</h2>
          <p className="text-muted">Please apply as a seller first.</p>
          <Link
            href="/sell"
            className="bg-accent hover:bg-accent-hover rounded-md p-2 text-sm font-medium text-white transition-colors"
          >
            Apply as Seller
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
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
                    className="h-24 w-24 rounded-full border border-white/10 object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/5">
                    <span className="text-muted text-lg">{profile.storeName?.[0]}</span>
                  </div>
                )}
                <button
                  onClick={() => {
                    // File upload would go here
                  }}
                  className="bg-accent hover:bg-accent-hover absolute bottom-0 right-0 rounded-full p-2 transition-colors"
                >
                  <Plus className="h-4 w-4 text-white" />
                </button>
              </div>
              <h3 className="text-text font-bold">{profile.storeName}</h3>
              <p className="text-muted text-sm">@{profile.slug}</p>
            </div>
          </div>
        </div>

        <div className="md:col-span-8 lg:col-span-9">
          <div className="glass rounded-card border p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveProfile();
              }}
              className="space-y-6"
            >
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
              <FormField label="Logo" hint="PNG, JPG or WEBP, max 5 MB">
                <div className="flex flex-col gap-3">
                  {form.logoUrl && (
                    <div className="flex items-center gap-3">
                      <NextImage
                        src={form.logoUrl}
                        alt="Store logo"
                        width={64}
                        height={64}
                        className="h-16 w-16 rounded-full border border-white/10 object-cover"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                        disabled={uploadingLogo}
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadLogo(file);
                    }}
                    disabled={uploadingLogo}
                    className="text-muted file:bg-accent hover:file:bg-accent-hover block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:px-4 file:py-1 file:text-sm file:font-semibold file:text-white"
                  />
                  <Button disabled={uploadingLogo} className="w-auto">
                    {uploadingLogo ? 'Uploading...' : form.logoUrl ? 'Change logo' : 'Upload logo'}
                  </Button>
                </div>
              </FormField>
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
    </>
  );
}
