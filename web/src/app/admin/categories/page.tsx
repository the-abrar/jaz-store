'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function AdminCategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    document.title = 'Categories | Admin Panel';
    if (!user) return;
    apiClient
      .get('/categories')
      .then((data: any) => setCategories(data))
      .catch(() => setLoading(false))
      .finally(() => setLoading(false));
  }, [user]);

  const createCategory = async () => {
    if (!name || !slug) return;
    try {
      await apiClient.post('/categories', { name, slug, description });
      setName('');
      setSlug('');
      setDescription('');
      apiClient.get('/categories').then((data: any) => setCategories(data));
    } catch (err: any) {
      window.alert(err.message || 'Failed to create category');
    }
  };

  const deleteCategory = async (id: string) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await apiClient.delete(`/categories/${id}`);
      setCategories(categories.filter((c) => c.id !== id));
    } catch (err: any) {
      window.alert(err.message || 'Failed to delete category');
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
          <h1 className="text-text text-3xl font-bold">Categories</h1>
          <p className="text-muted">Manage product categories.</p>
        </div>
      </div>

      <div className="rounded-card mb-8 border p-6">
        <h2 className="text-text mb-4 font-semibold">Create Category</h2>
        <div className="grid gap-4 md:grid-cols-3">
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
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {categories.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-white/5">
                  <td className="text-text px-4 py-3 font-medium">{c.name}</td>
                  <td className="text-muted px-4 py-3 text-sm">{c.slug}</td>
                  <td className="text-muted px-4 py-3 text-sm">{c.description || '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/categories/${c.slug}`}
                      className="text-accent hover:text-accent-hover text-sm font-medium"
                    >
                      View
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteCategory(c.id)}
                      className="w-auto border-red-400/20 text-red-400 hover:bg-red-500/10"
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
