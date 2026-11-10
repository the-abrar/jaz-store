'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-provider';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';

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
      <DashboardLayout userRole="ADMIN">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="ADMIN">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-text text-3xl font-bold">Categories</h1>
          <p className="text-muted">Manage product categories.</p>
        </div>
      </div>

      <div className="mb-8 rounded-card border p-6">
        <h2 className="text-text font-semibold mb-4">Create Category</h2>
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
          <Button
            onClick={createCategory}
            className="bg-accent hover:bg-accent-hover"
          >
            Create
          </Button>
        </div>
      </div>

      <div className="rounded-card border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {categories.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-white/5">
                  <td className="px-4 py-3 font-medium text-text">{c.name}</td>
                  <td className="px-4 py-3 text-muted text-sm">{c.slug}</td>
                  <td className="px-4 py-3 text-muted text-sm">{c.description || '-'}</td>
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
                      className="w-auto text-red-400 border-red-400/20 hover:bg-red-500/10"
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
    </DashboardLayout>
  );
}

import { Input } from '@/components/ui/input';
