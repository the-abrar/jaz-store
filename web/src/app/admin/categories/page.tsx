'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

export default function AdminCategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(0);

  useEffect(() => {
    document.title = 'Categories | Admin Panel';
    if (!user) return;
    loadCategories();
  }, [user]);

  const loadCategories = async () => {
    try {
      const data = await apiClient.get('/categories');
      setCategories(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const createCategory = async () => {
    if (!name || !slug) return;
    try {
      await apiClient.post('/categories', { name, slug, description });
      setName('');
      setSlug('');
      setDescription('');
      setSortOrder(0);
      await loadCategories();
    } catch (err: any) {
      window.alert(err.message || 'Failed to create category');
    }
  };

  const updateCategory = async (id: string, data: any) => {
    try {
      await apiClient.patch(`/categories/${id}`, data);
      await loadCategories();
    } catch (err: any) {
      window.alert(err.message || 'Failed to update category');
    }
  };

  const deleteCategory = async (id: string) => {
    const cat = categories.find((c) => c.id === id);
    if (!cat) return;
    const hasProducts = (cat._count?.products || 0) > 0;
    let reassignTo: string | null = null;
    if (hasProducts) {
      const target = window.prompt(
        `This category has ${cat._count.products} products. Reassign to another category ID (leave blank to cancel):`,
      );
      if (!target) return;
      reassignTo = target;
    }
    if (!window.confirm('Delete this category?')) return;
    try {
      await apiClient.delete(`/categories/${id}`);
      if (reassignTo) {
        await apiClient.patch(`/products`, { categoryId: reassignTo });
      }
      await loadCategories();
    } catch (err: any) {
      window.alert(err.message || 'Failed to delete category');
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
        <h2 className="text-text text-xl font-bold">Unable to load categories</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={loadCategories} className="bg-accent hover:bg-accent-hover">
          Retry
        </Button>
      </div>
    );
  }

  const sorted = useMemo(
    () => [...categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [categories],
  );

  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Categories</h1>
          <p className="text-muted">Manage product categories.</p>
        </div>
      </div>

      <div className="rounded-card mb-8 border p-6">
        <h2 className="text-text mb-4 font-semibold">Create Category</h2>
        <div className="grid gap-4 md:grid-cols-4">
          <Input
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name"
          />
          <Input
            label="Slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="category-slug"
          />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Category description"
            className="h-32"
          />
          <Input
            label="Sort Order"
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
            placeholder="0"
          />
          <Button onClick={createCategory} className="bg-accent hover:bg-accent-hover">
            Create
          </Button>
        </div>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Products</th>
                <th className="px-4 py-3 text-right">Sort</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {sorted.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-white/5">
                  <td className="text-text px-4 py-3 font-medium">{c.name}</td>
                  <td className="text-muted px-4 py-3 text-sm">{c.slug}</td>
                  <td className="text-muted px-4 py-3 text-sm">{c.description || '-'}</td>
                  <td className="text-muted px-4 py-3 text-right text-sm">
                    {c._count?.products || 0}
                  </td>
                  <td className="text-muted px-4 py-3 text-right text-sm">{c.sortOrder || 0}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2">
                      <Link
                        href={`/categories/${c.slug}`}
                        className="text-accent hover:text-accent-hover text-sm font-medium"
                      >
                        View
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateCategory(c.id, { sortOrder: c.sortOrder + 1 })}
                        className="w-auto text-xs"
                      >
                        Sort +
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteCategory(c.id)}
                        className="w-auto border-red-400/20 text-xs text-red-400 hover:bg-red-500/10"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-muted px-4 py-8 text-center">
                    No categories found.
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
