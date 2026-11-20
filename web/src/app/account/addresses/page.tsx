'use client';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { NoIndex } from '@/components/ui/no-index';
import { Skeleton } from '@/components/ui/skeleton';
import { addressesApi, apiClient, asArray, type Address } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Plus, Trash2, X } from 'lucide-react';

const SRI_LANKA_DISTRICTS = [
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Kandy',
  'Matale',
  'Nuwara Eliya',
  'Galle',
  'Matara',
  'Hambantota',
  'Jaffna',
  'Kilinochchi',
  'Mannar',
  'Mullaitivu',
  'Vavuniya',
  'Ampara',
  'Batticaloa',
  'Trincomalee',
  'Kurunegala',
  'Puttalam',
  'Anuradhapura',
  'Polonnaruwa',
  'Badulla',
  'Moneragala',
  'Ratnapura',
  'Kegalle',
];

interface AddressForm {
  firstName: string;
  lastName: string;
  company: string;
  address1: string;
  address2: string;
  city: string;
  district: string;
  postalCode: string;
  phone: string;
  type: string;
  isDefault: boolean;
}

export default function AddressesPage() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setFormState] = useState<AddressForm>({
    firstName: '',
    lastName: '',
    company: '',
    address1: '',
    address2: '',
    city: '',
    district: '',
    postalCode: '',
    phone: '',
    type: 'shipping',
    isDefault: false,
  });

  const setForm = (addr: any) => {
    setFormState({
      firstName: addr.firstName,
      lastName: addr.lastName,
      company: addr.company ?? '',
      address1: addr.address1,
      address2: addr.address2 ?? '',
      city: addr.city,
      district: addr.state,
      postalCode: addr.postalCode,
      phone: addr.phone ?? '',
      type: addr.type,
      isDefault: addr.isDefault,
    });
  };

  useEffect(() => {
    document.title = 'Addresses | JAz Store';
    loadAddresses();
  }, []);

  const loadAddresses = async () => {
    if (!user) return;
    setError(null);
    try {
      const data = await addressesApi.list();
      setAddresses(asArray(data));
    } catch (err: any) {
      setError(err.message || 'Failed to load addresses');
    } finally {
      setLoading(false);
    }
  };

  const saveAddress = async () => {
    if (!user) return;
    try {
      if (editing) {
        await apiClient.patch(`/addresses/${editing}`, form);
      } else {
        await apiClient.post('/addresses', { ...form, userId: user.id });
      }
      setFormOpen(false);
      setEditing(null);
      setFormState({
        firstName: '',
        lastName: '',
        company: '',
        address1: '',
        address2: '',
        city: '',
        district: '',
        postalCode: '',
        phone: '',
        type: 'shipping',
        isDefault: false,
      });
      await loadAddresses();
    } catch (err: any) {
      window.alert(err.message || 'Failed to save address');
    }
  };

  const deleteAddress = async (id: string) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await apiClient.delete(`/addresses/${id}`);
      await loadAddresses();
    } catch {
      /* ignore */
    }
  };

  const setDefaultAddress = async (id: string) => {
    try {
      await apiClient.patch(`/addresses/${id}`, { isDefault: true });
      await loadAddresses();
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <NoIndex />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="rounded-card h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
        <NoIndex />
        <h2 className="text-text mb-2 text-2xl font-bold">Addresses</h2>
        <p className="text-muted mb-6">Sign in to manage your addresses.</p>
        <Link
          href="/login"
          className="bg-accent hover:bg-accent-hover rounded-md px-8 py-3 text-sm font-medium text-white transition-colors"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <NoIndex />
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Addresses</h1>
          <p className="text-muted">Manage your delivery addresses</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="bg-accent hover:bg-accent-hover"
        >
          <Plus size={18} strokeWidth={2} className="mr-2" />
          Add Address
        </Button>
      </div>

      {error && (
        <ErrorState
          title="Could not load addresses"
          description={error}
          retry={loadAddresses}
          retryLabel="Retry"
        />
      )}

      {!error && addresses.length === 0 && (
        <div className="py-20 text-center">
          <div className="mx-auto mb-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/5">
            <MapPin size={32} strokeWidth={2} className="text-muted" />
          </div>
          <h2 className="text-text mb-2 text-xl font-medium">No addresses yet</h2>
          <p className="text-muted mb-6">Add your first delivery address.</p>
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="bg-accent hover:bg-accent-hover"
          >
            Add Address
          </Button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className="glass rounded-card hover:border-accent/50 hover:shadow-accent flex h-full flex-col overflow-hidden border transition-all duration-300"
          >
            <div className="p-5">
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <h3 className="text-text font-semibold">
                    {addr.firstName} {addr.lastName}
                  </h3>
                  {addr.company && <p className="text-muted text-sm">{addr.company}</p>}
                </div>
                {addr.isDefault && (
                  <span className="text-accent border-accent/20 bg-accent/10 rounded border px-2 py-0.5 text-xs font-medium">
                    Default
                  </span>
                )}
              </div>
              <p className="text-muted mb-3 text-sm">
                {addr.address1}
                {addr.address2 ? ', ' + addr.address2 : ''}
              </p>
              <p className="text-muted text-sm">
                {addr.city}, {addr.state} {addr.postalCode}
                <br />
                {addr.country} • {addr.phone}
              </p>
            </div>
            <div className="flex gap-2 border-t border-white/10 p-4">
              {!addr.isDefault && (
                <button
                  onClick={() => setDefaultAddress(addr.id)}
                  className="text-accent flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium transition-colors hover:bg-white/5"
                >
                  Set as default
                </button>
              )}
              <button
                onClick={() => {
                  setForm(addr);
                  setEditing(addr.id);
                  setFormOpen(true);
                }}
                className="text-muted rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium transition-colors hover:text-white"
              >
                Edit
              </button>
              <button
                onClick={() => deleteAddress(addr.id)}
                className="rounded-md p-1.5 text-red-400 transition-colors hover:bg-red-500/10"
                aria-label="Delete address"
              >
                <Trash2 size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div
        className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/60 opacity-0 backdrop-blur-sm transition-opacity duration-300"
        style={{ opacity: formOpen ? 1 : 0 }}
      ></div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={formOpen ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        exit={{ opacity: 0, y: 20 }}
        className={`fixed inset-0 z-50 flex items-center justify-center ${formOpen ? '' : 'hidden'}`}
      >
        <div className="relative mx-4 w-full max-w-lg">
          <div className="glass rounded-card shadow-card border p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-text text-lg font-bold">
                {editing ? 'Edit Address' : 'Add Address'}
              </h3>
              <button
                onClick={() => setFormOpen(false)}
                className="text-muted rounded-md p-1.5 transition-colors hover:text-white"
                aria-label="Close"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveAddress();
              }}
              className="space-y-4"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="First Name"
                  value={form.firstName}
                  onChange={(e) => setFormState({ ...form, firstName: e.target.value })}
                />
                <Input
                  label="Last Name"
                  value={form.lastName}
                  onChange={(e) => setFormState({ ...form, lastName: e.target.value })}
                />
              </div>
              <Input
                label="Company (optional)"
                value={form.company}
                onChange={(e) => setFormState({ ...form, company: e.target.value })}
              />
              <Input
                label="Address Line 1"
                value={form.address1}
                onChange={(e) => setFormState({ ...form, address1: e.target.value })}
              />
              <Input
                label="Address Line 2 (optional)"
                value={form.address2}
                onChange={(e) => setFormState({ ...form, address2: e.target.value })}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="City"
                  value={form.city}
                  onChange={(e) => setFormState({ ...form, city: e.target.value })}
                />
                <select
                  value={form.district}
                  onChange={(e) => setFormState({ ...form, district: e.target.value })}
                  className="focus:border-accent focus:ring-accent w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-white focus:ring-1"
                >
                  <option value="">Select District</option>
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Postal Code"
                  value={form.postalCode}
                  onChange={(e) => setFormState({ ...form, postalCode: e.target.value })}
                />
                <Input
                  label="Phone (+94)"
                  value={form.phone}
                  onChange={(e) => setFormState({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="flex items-start gap-3">
                <input
                  id="isDefault"
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setFormState({ ...form, isDefault: e.target.checked })}
                  className="accent-accent focus:ring-accent rounded text-white"
                />
                <label htmlFor="isDefault" className="text-muted text-sm">
                  Set as default address
                </label>
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-muted flex-1 rounded-md border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium transition-colors hover:text-white"
                >
                  Cancel
                </button>
                <Button type="submit" className="bg-accent hover:bg-accent-hover w-auto">
                  {editing ? 'Update' : 'Save'} Address
                </Button>
              </div>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
