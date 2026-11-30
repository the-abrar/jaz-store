'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useDebouncedCallback } from '@/lib/hooks/use-debounced-callback';
import { PriceDisplay } from '@/components/ui/price-display';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

export default function AdminProductsPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sellerFilter, setSellerFilter] = useState('all');
  const debouncedSearchFn = useDebouncedCallback((val: string) => setSearch(val), 300);

  useEffect(() => {
    document.title = 'Products | Admin Panel';
    if (!user) return;
    Promise.all([apiClient.get('/products?limit=100'), apiClient.get('/users')])
      .then(([productsRes, usersRes]) => {
        setProducts(productsRes?.items || []);
        setSellers((usersRes || []).filter((u: any) => u.role === 'SELLER'));
        setError(null);
      })
      .catch((e: any) => {
        setError(e.message || 'Failed to load products');
      })
      .finally(() => setLoading(false));
  }, [user, debouncedSearchFn]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.sku?.toLowerCase().includes(search.toLowerCase());
      const matchStatus =
        filter === 'all' ||
        (filter === 'active' && p.isActive) ||
        (filter === 'inactive' && !p.isActive);
      const matchSeller = sellerFilter === 'all' || p.sellerId === sellerFilter;
      return matchSearch && matchStatus && matchSeller;
    });
  }, [products, search, filter, sellerFilter]);

  const toggleStatus = async (id: string, current: boolean) => {
    try {
      await apiClient.patch(`/products/${id}`, { isActive: !current });
      setProducts(products.map((p) => (p.id === id ? { ...p, isActive: !current } : p)));
    } catch (err: any) {
      window.alert(err.message || 'Failed to update product');
    }
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await apiClient.delete(`/products/${id}`);
      setProducts(products.filter((p) => p.id !== id));
    } catch (err: any) {
      window.alert(err.message || 'Failed to delete product');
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

  if (error) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-text text-xl font-bold">Unable to load products</h2>
        <p className="text-muted">{error}</p>
        <Button
          onClick={() => window.location.reload()}
          className="bg-accent hover:bg-accent-hover"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Products</h1>
          <p className="text-muted">Manage all products on the platform.</p>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <Input
          placeholder="Search products..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            debouncedSearchFn(e.target.value);
          }}
          className="w-64 sm:w-80"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="focus:border-accent focus:ring-accent rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          value={sellerFilter}
          onChange={(e) => setSellerFilter(e.target.value)}
          className="focus:border-accent focus:ring-accent rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:ring-1"
        >
          <option value="all">All Sellers</option>
          {sellers.map((s: any) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Image</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Seller</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-white/5">
                  <td className="px-4 py-3">
                    <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-md border border-white/10 bg-white/5">
                      <img
                        src={p.images?.[0]?.url || '/images/ACC-CAP-012/CAP1.png'}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-text font-medium">{p.name}</p>
                    <p className="text-muted text-xs">{p.sku}</p>
                  </td>
                  <td className="text-muted px-4 py-3 text-sm">{p.seller?.name || 'Unknown'}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-text font-medium"><PriceDisplay amount={p.price} /></span>
                  </td>
                  <td className="text-muted px-4 py-3 text-right">{p.stock}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        p.isActive
                          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                          : 'text-muted border-white/10 bg-white/5'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2">
                      <Link
                        href={`/products/${p.slug}`}
                        className="text-accent hover:text-accent-hover text-sm font-medium"
                      >
                        View
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleStatus(p.id, p.isActive)}
                        className="w-auto"
                      >
                        {p.isActive ? 'Hide' : 'Show'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteProduct(p.id)}
                        className="w-auto border-red-400/20 text-red-400 hover:bg-red-500/10"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-muted px-4 py-8 text-center">
                    No products found.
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
