'use client';

import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Save, Trash2, X } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number | string;
  comparePrice: number | string | null;
  stock: number;
  sku: string;
  isActive: boolean;
  isFeatured: boolean;
  images: Array<{ url: string; alt?: string; isPrimary: boolean; sortOrder: number }>;
  variants: Array<{ id: string; name: string; values: string[]; sortOrder: number }>;
  bulkOffers: Array<{
    id: string;
    minQty: number;
    pricePerItem: number | null;
    percentOff: number | null;
    sortOrder: number;
  }>;
  category: { id: string; name: string; slug: string } | null;
}

export default function SellerProductsPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = 'Products | Seller Dashboard';
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      const [pRes, cRes] = await Promise.all([
        apiClient.get('/seller-profile/products').catch(() => ({ items: [] })),
        apiClient.get('/categories'),
      ]);
      setProducts(pRes?.items || []);
      setCategories(cRes || []);
    } catch {
      // fallback
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingProduct(null);
    setOpenModal(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setOpenModal(true);
  };

  if (loading) {
    return (
      <DashboardLayout userRole="SELLER">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="rounded-card h-80 w-full" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="SELLER">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-text text-3xl font-bold">Products</h1>
          <p className="text-muted">Manage your store&apos;s product catalog.</p>
        </div>
        <Button onClick={openCreate} className="bg-accent hover:bg-accent-hover">
          <Plus className="mr-2 h-4 w-4" /> Add Product
        </Button>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted border-b border-white/10">
                <th className="px-4 py-3">Image</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {products.map((p) => (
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
                    {p.category && (
                      <p className="text-accent text-xs font-medium">{p.category.name}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-text font-medium">{formatPrice(p.price)}</span>
                    {p.comparePrice && (
                      <p className="text-muted text-xs line-through">
                        {formatPrice(p.comparePrice)}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        p.stock === 0
                          ? 'border border-red-500/20 bg-red-500/10 text-red-400'
                          : p.stock <= 5
                            ? 'border border-amber-500/20 bg-amber-500/10 text-amber-400'
                            : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                      }`}
                    >
                      {p.stock === 0 ? 'Out' : p.stock <= 5 ? 'Low' : 'OK'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`text-xs font-medium ${
                        p.isActive ? 'text-emerald-400' : 'text-muted'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(p)}
                        className="w-auto"
                      >
                        <Edit2 className="mr-1 h-3 w-3" /> Edit
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-muted px-4 py-8 text-center">
                    No products yet. Add your first product to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        description={
          editingProduct
            ? 'Modify product details and variants.'
            : 'Create a new product for your store.'
        }
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpenModal(false)}>
              Cancel
            </Button>
            <Button
              disabled={saving}
              onClick={() => {
                setSaving(true);
              }}
              className="bg-accent hover:bg-accent-hover"
            >
              {saving ? (
                <span className="flex items-center">
                  <X className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </span>
              ) : (
                'Save Product'
              )}
            </Button>
          </div>
        }
      >
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Product Name"
              defaultValue={editingProduct?.name || ''}
              placeholder="Enter product name"
            />
            <Input
              label="SKU"
              defaultValue={editingProduct?.sku || ''}
              placeholder="e.g. PROD-001"
            />
          </div>

          <Input
            label="Description"
            defaultValue={editingProduct?.description || ''}
            placeholder="Product description"
            className="h-32"
          />

          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Price (LKR)"
              type="number"
              defaultValue={editingProduct?.price || ''}
              placeholder="0.00"
            />
            <Input
              label="Compare Price (LKR)"
              type="number"
              defaultValue={editingProduct?.comparePrice || ''}
              placeholder="Optional original price"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Stock Quantity"
              type="number"
              defaultValue={editingProduct?.stock || ''}
              placeholder="0"
            />
            <Input
              label="Category"
              defaultValue={editingProduct?.category?.name || ''}
              placeholder="Select category"
            />
          </div>

          {/* Variants */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-muted mb-4 text-sm font-medium uppercase tracking-wider">
              Variants
            </h3>
            <p className="text-muted mb-4 text-xs">
              Add variant options like Color, Size, etc. with their possible values.
            </p>
            <div className="space-y-3">
              {editingProduct?.variants.map((v, i) => (
                <div key={v.id} className="flex items-end gap-3">
                  <Input label="Variant Name" defaultValue={v.name} className="flex-1" />
                  <Input
                    label="Values (comma-separated)"
                    defaultValue={v.values.join(', ')}
                    className="flex-1"
                  />
                  <Button variant="outline" size="sm" onClick={() => {}} className="w-auto">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
              {!editingProduct && (
                <Button variant="outline" size="sm" onClick={() => {}} className="w-auto">
                  <Plus className="mr-1 h-3 w-3" /> Add Variant
                </Button>
              )}
            </div>
          </div>

          {/* Bulk Offers */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-muted mb-4 text-sm font-medium uppercase tracking-wider">
              Bulk Offers
            </h3>
            <p className="text-muted mb-4 text-xs">Offer discounts for bulk purchases.</p>
            <div className="space-y-3">
              {editingProduct?.bulkOffers.map((b, i) => (
                <div key={b.id} className="flex items-end gap-3">
                  <Input label="Min Qty" type="number" defaultValue={b.minQty} className="w-20" />
                  <Input
                    label="Price Per Item (LKR)"
                    type="number"
                    defaultValue={b.pricePerItem || ''}
                    className="flex-1"
                  />
                  <Button variant="outline" size="sm" onClick={() => {}} className="w-auto">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
              {!editingProduct && (
                <Button variant="outline" size="sm" onClick={() => {}} className="w-auto">
                  <Plus className="mr-1 h-3 w-3" /> Add Bulk Offer
                </Button>
              )}
            </div>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
