'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useDebouncedCallback } from '@/lib/hooks/use-debounced-callback';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function AdminProductsPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedCallback(setSearch, 300);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    document.title = 'Products | Admin Panel';
    if (!user) return;
    apiClient
      .get('/products?limit=100')
      .then((data: any) => {
        setProducts(data.items || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, debouncedSearch]);

  const filteredProducts = products.filter((p) => {
    const matchSearch =
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.sku?.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === 'all' ||
      (filter === 'active' && p.isActive) ||
      (filter === 'inactive' && !p.isActive);
    return matchSearch && matchFilter;
  });

  const toggleStatus = async (id: string, current: boolean) => {
    try {
      await apiClient.patch(`/products/${id}`, { isActive: !current });
      setProducts(products.map((p) => (p.id === id ? { ...p, isActive: !current } : p)));
    } catch (err: any) {
      window.alert(err.message || 'Failed to update product');
    }
  };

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
          <h1 className="text-text text-3xl font-bold">Products</h1>
          <p className="text-muted">Manage all products on the platform.</p>
        </div>
      </div>

      <div className="mb-6 flex gap-4">
        <Input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64"
        />
        <Button
          onClick={(e) => {
            e.preventDefault();
            setFilter('all');
          }}
          className={`rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/5 ${filter === 'all' ? 'bg-accent text-white' : ''}`}
        >
          All
        </Button>
        <Button
          onClick={(e) => {
            e.preventDefault();
            setFilter('active');
          }}
          className={`rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/5 ${filter === 'active' ? 'bg-accent text-white' : ''}`}
        >
          Active
        </Button>
        <Button
          onClick={(e) => {
            e.preventDefault();
            setFilter('inactive');
          }}
          className={`rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/5 ${filter === 'inactive' ? 'bg-accent text-white' : ''}`}
        >
          Inactive
        </Button>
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
                    <span className="text-text font-medium">{formatPrice(p.price)}</span>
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
                    </div>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-muted px-4 py-8 text-center">
                    No products found.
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
