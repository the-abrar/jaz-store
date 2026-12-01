'use client';

import { DataTable, EmptyState, FormField, StatusBadge } from '@/components/dashboard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiClient, API_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { PriceDisplay } from '@/components/ui/price-display';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { Archive, Edit2, Plus, Trash2 } from 'lucide-react';

const Modal = dynamic(() => import('@/components/ui/modal').then((m) => m.Modal), {
  ssr: false,
});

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

interface VariantRow {
  id: string;
  name: string;
  values: string[];
}

interface BulkOfferRow {
  id: string;
  minQty: number;
  pricePerItem: string;
  percentOff: string;
}

export default function SellerProductsPage() {
  const { user, accessToken } = useAuth();
  const { add } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [openModal, setOpenModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockValue, setStockValue] = useState('');

  const [formValues, setFormValues] = useState({
    name: '',
    slug: '',
    description: '',
    shortDescription: '',
    price: '',
    comparePrice: '',
    stock: '',
    sku: '',
    categoryId: '',
  });
  const [variants, setVariants] = useState<VariantRow[]>(
    editingProduct
      ? editingProduct.variants.map((v) => ({ id: v.id, name: v.name, values: [...v.values] }))
      : [],
  );
  const [bulkOffers, setBulkOffers] = useState<BulkOfferRow[]>(
    editingProduct
      ? editingProduct.bulkOffers.map((b) => ({
          id: b.id,
          minQty: b.minQty,
          pricePerItem: b.pricePerItem ? String(b.pricePerItem) : '',
          percentOff: b.percentOff ? String(b.percentOff) : '',
        }))
      : [],
  );

  interface ProductFormPayload {
    name: string;
    slug: string;
    description: string;
    shortDescription: string;
    price: number;
    comparePrice: number | null;
    stock: number;
    sku: string;
    categoryId: string;
    isActive: boolean;
  }

  useEffect(() => {
    document.title = 'Products | Seller Dashboard';
    loadData();
  }, [user]);

  const loadData = async () => {
    setError(null);
    try {
      const [pRes] = await Promise.all([
        apiClient.get('/seller-profile/products').catch(() => ({ items: [] })),
      ]);
      setProducts(pRes?.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingProduct(null);
    setFormValues({
      name: '',
      slug: '',
      description: '',
      shortDescription: '',
      price: '',
      comparePrice: '',
      stock: '',
      sku: '',
      categoryId: '',
    });
    setVariants([]);
    setBulkOffers([]);
    setOpenModal(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setFormValues({
      name: product.name,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription || '',
      price: String(product.price),
      comparePrice: product.comparePrice ? String(product.comparePrice) : '',
      stock: String(product.stock),
      sku: product.sku,
      categoryId: product.category?.id || '',
    });
    setVariants(product.variants.map((v) => ({ id: v.id, name: v.name, values: [...v.values] })));
    setBulkOffers(
      product.bulkOffers.map((b) => ({
        id: b.id,
        minQty: b.minQty,
        pricePerItem: b.pricePerItem ? String(b.pricePerItem) : '',
        percentOff: b.percentOff ? String(b.percentOff) : '',
      })),
    );
    setOpenModal(true);
  };

  const uploadImage = async (file: File) => {
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_URL}/upload/product`, {
        method: 'POST',
        credentials: 'include',
        headers: { Authorization: `Bearer ${accessToken ?? ''}` },
        body: formData,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || 'Image upload failed');
      }
      await res.json();
      add({ title: 'Image uploaded', variant: 'success' });
    } catch (err) {
      add({
        title: 'Image upload failed',
        description: err instanceof Error ? err.message : 'Image upload failed',
        variant: 'error',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: ProductFormPayload = {
        name: formValues.name,
        slug:
          formValues.slug ||
          formValues.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
        description: formValues.description,
        shortDescription: formValues.shortDescription,
        price: Number(formValues.price),
        comparePrice: formValues.comparePrice ? Number(formValues.comparePrice) : null,
        stock: Number(formValues.stock),
        sku: formValues.sku,
        categoryId: formValues.categoryId,
        isActive: true,
      };
      if (editingProduct) {
        await apiClient.patch(`/products/${editingProduct.id}`, payload);
        add({ title: 'Product updated', variant: 'success' });
      } else {
        await apiClient.post('/products', payload);
        add({ title: 'Product created', variant: 'success' });
      }
      setOpenModal(false);
      await loadData();
    } catch (e) {
      add({
        title: 'Save failed',
        description: e instanceof Error ? e.message : 'Save failed',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (id: string) => {
    setArchivingId(id);
    try {
      await apiClient.delete(`/products/${id}`);
      add({ title: 'Product archived', variant: 'success' });
      await loadData();
    } catch (e) {
      add({
        title: 'Archive failed',
        description: e instanceof Error ? e.message : 'Archive failed',
        variant: 'error',
      });
    } finally {
      setArchivingId(null);
    }
  };

  const handleStockSave = async (id: string) => {
    const value = Number(stockValue);
    if (!Number.isFinite(value)) return;
    setEditingStockId(id);
    try {
      await apiClient.patch(`/products/${id}`, { stock: value });
      add({ title: 'Stock updated', variant: 'success' });
      await loadData();
    } catch (e) {
      add({
        title: 'Stock update failed',
        description: e instanceof Error ? e.message : 'Stock update failed',
        variant: 'error',
      });
    } finally {
      setEditingStockId(null);
      setStockValue('');
    }
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.category?.name.toLowerCase().includes(q) ?? false),
    );
  }, [products, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageData = filtered.slice((page - 1) * pageSize, page * pageSize);

  const columns = useMemo(
    () => [
      {
        key: 'image',
        header: 'Image',
        className: 'w-24',
        render: (p: Product) => (
          <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-md border border-white/10 bg-white/5">
            {p.images?.[0]?.url ? (
              <img src={p.images[0].url} alt={p.name} className="h-full w-full object-cover" />
            ) : (
              <div className="text-muted flex h-full w-full items-center justify-center text-[10px]">
                No image
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'product',
        header: 'Product',
        render: (p: Product) => (
          <div>
            <p className="text-text font-medium">{p.name}</p>
            <p className="text-muted text-xs">{p.sku}</p>
            {p.category && <p className="text-accent text-xs font-medium">{p.category.name}</p>}
          </div>
        ),
      },
      {
        key: 'price',
        header: 'Price',
        className: 'text-right',
        render: (p: Product) => (
          <div>
            <span className="text-text font-medium"><PriceDisplay amount={p.price} /></span>
            {p.comparePrice && (
              <p className="text-muted text-xs line-through"><PriceDisplay amount={p.comparePrice} /></p>
            )}
          </div>
        ),
      },
      {
        key: 'stock',
        header: 'Stock',
        className: 'text-right',
        render: (p: Product) => {
          return (
            <div className="flex items-center justify-end gap-2">
              <StatusBadge
                status={p.stock === 0 ? 'OUT_OF_STOCK' : p.stock <= 5 ? 'LOW_STOCK' : 'OK'}
                type="product"
              />
              {editingStockId === p.id ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={stockValue}
                    onChange={(e) => setStockValue(e.target.value)}
                    className="h-8 w-16 p-0 text-xs"
                    onBlur={() => handleStockSave(p.id)}
                  />
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingStockId(p.id);
                    setStockValue(String(p.stock));
                  }}
                  className="h-8 w-auto px-2 text-xs"
                >
                  Edit
                </Button>
              )}
            </div>
          );
        },
      },
      {
        key: 'status',
        header: 'Status',
        className: 'text-right',
        render: (p: Product) => (
          <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} type="product" />
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        className: 'text-right',
        render: (p: Product) => (
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => openEdit(p)} className="w-auto">
              <Edit2 className="mr-1 h-3 w-3" /> Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (window.confirm('Archive this product?')) handleArchive(p.id);
              }}
              disabled={archivingId === p.id}
              className="h-8 w-auto px-2 text-xs"
            >
              {archivingId === p.id ? 'Archiving...' : <Archive className="h-3 w-3" />}
            </Button>
          </div>
        ),
      },
    ],
    [query, editingStockId, stockValue, archivingId],
  );

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="rounded-card h-80 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load products"
        description={error}
        action={<Button onClick={loadData}>Retry</Button>}
      />
    );
  }

  if (filtered.length === 0) {
    return (
      <EmptyState
        title="No products"
        description="Your search matched no products. Create your first product to get started."
        action={
          <Button onClick={openCreate} className="bg-accent hover:bg-accent-hover">
            Add Product
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-text text-2xl font-bold md:text-3xl">Products</h1>
          <p className="text-muted mt-1 text-sm">Manage your store's product catalog.</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, SKU, category..."
            className="w-64"
          />
          <Button onClick={openCreate} className="bg-accent hover:bg-accent-hover">
            <Plus className="mr-2 h-4 w-4" /> Add Product
          </Button>
        </div>
      </div>

      <div className="rounded-card overflow-hidden border">
        <div className="border-b border-white/10 p-4">
          <DataTable<Product>
            data={pageData}
            columns={columns}
            keyExtractor={(p) => p.id}
            pageSize={pageSize}
            loading={false}
            emptyMessage=""
          />
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/10 p-4">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 w-auto px-3 text-xs"
            >
              Prev
            </Button>
            <span className="text-muted text-xs">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-9 w-auto px-3 text-xs"
            >
              Next
            </Button>
          </div>
        )}
      </div>

      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        description={
          editingProduct
            ? 'Modify product details, variants and images.'
            : 'Create a new product for your store.'
        }
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpenModal(false)}>
              Cancel
            </Button>
            <Button
              disabled={saving || uploadingImage}
              onClick={handleSave}
              className="bg-accent hover:bg-accent-hover"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </Button>
          </div>
        }
      >
        <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Product Name" required>
              <Input
                value={formValues.name}
                onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                placeholder="Enter product name"
              />
            </FormField>
            <FormField label="SKU">
              <Input
                value={formValues.sku}
                onChange={(e) => setFormValues({ ...formValues, sku: e.target.value })}
                placeholder="e.g. PROD-001"
              />
            </FormField>
          </div>

          <FormField label="Description">
            <Input
              value={formValues.description}
              onChange={(e) => setFormValues({ ...formValues, description: e.target.value })}
              placeholder="Product description"
              className="h-32"
            />
          </FormField>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Price (LKR)" required>
              <Input
                type="number"
                value={formValues.price}
                onChange={(e) => setFormValues({ ...formValues, price: e.target.value })}
                placeholder="0.00"
              />
            </FormField>
            <FormField label="Compare Price (LKR)">
              <Input
                type="number"
                value={formValues.comparePrice}
                onChange={(e) => setFormValues({ ...formValues, comparePrice: e.target.value })}
                placeholder="Optional original price"
              />
            </FormField>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Stock Quantity" required>
              <Input
                type="number"
                value={formValues.stock}
                onChange={(e) => setFormValues({ ...formValues, stock: e.target.value })}
                placeholder="0"
              />
            </FormField>
            <FormField label="Category">
              <Input
                value={formValues.categoryId}
                onChange={(e) => setFormValues({ ...formValues, categoryId: e.target.value })}
                placeholder="Category ID"
              />
              <p className="text-muted text-xs">Use the category ID (e.g. from /categories).</p>
            </FormField>
          </div>

          <FormField label="Product Images" hint="PNG, JPG or WEBP, max 5 MB each">
            <div className="flex flex-col gap-2">
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  files.forEach((f) => uploadImage(f));
                }}
                disabled={uploadingImage}
                className="text-muted file:bg-accent hover:file:bg-accent-hover block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:px-4 file:py-1 file:text-sm file:font-semibold file:text-white"
              />
              {uploadingImage && <p className="text-muted text-xs">Uploading image...</p>}
            </div>
          </FormField>

          {/* Variants */}
          <div className="border-t border-white/10 pt-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-muted text-sm font-medium uppercase tracking-wider">Variants</h3>
              <Button variant="outline" size="sm" onClick={addVariant} className="w-auto">
                <Plus className="mr-1 h-3 w-3" /> Add Variant
              </Button>
            </div>
            <p className="text-muted mb-4 text-xs">
              Add variant options like Color, Size with their values.
            </p>
            <div className="space-y-3">
              {variants.map((v, i) => (
                <div key={v.id} className="flex items-end gap-3">
                  <FormField label="Variant Name">
                    <Input
                      value={v.name}
                      onChange={(e) => {
                        const next = [...variants];
                        next[i] = { ...next[i], name: e.target.value };
                        setVariants(next);
                      }}
                    />
                  </FormField>
                  <FormField label="Values (comma-separated)">
                    <Input
                      value={v.values.join(', ')}
                      onChange={(e) => {
                        const next = [...variants];
                        next[i] = {
                          ...next[i],
                          values: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setVariants(next);
                      }}
                    />
                  </FormField>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeVariant(i)}
                    className="w-auto"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Bulk Offers */}
          <div className="border-t border-white/10 pt-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-muted text-sm font-medium uppercase tracking-wider">
                Bulk Offers
              </h3>
              <Button variant="outline" size="sm" onClick={addBulkOffer} className="w-auto">
                <Plus className="mr-1 h-3 w-3" /> Add Bulk Offer
              </Button>
            </div>
            <p className="text-muted mb-4 text-xs">Offer discounts for bulk purchases.</p>
            <div className="space-y-3">
              {bulkOffers.map((b, i) => (
                <div key={b.id} className="flex items-end gap-3">
                  <FormField label="Min Qty">
                    <Input
                      type="number"
                      value={b.minQty}
                      onChange={(e) => {
                        const next = [...bulkOffers];
                        next[i] = { ...next[i], minQty: Number(e.target.value) || 0 };
                        setBulkOffers(next);
                      }}
                      className="w-20"
                    />
                  </FormField>
                  <FormField label="Price Per Item (LKR)">
                    <Input
                      type="number"
                      value={b.pricePerItem}
                      onChange={(e) => {
                        const next = [...bulkOffers];
                        next[i] = { ...next[i], pricePerItem: e.target.value };
                        setBulkOffers(next);
                      }}
                      className="flex-1"
                    />
                  </FormField>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeBulkOffer(i)}
                    className="w-auto"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </>
  );

  function addVariant() {
    const next: VariantRow[] = [...variants, { id: 'new-' + Date.now(), name: '', values: [] }];
    setVariants(next);
  }

  function removeVariant(i: number) {
    setVariants(variants.filter((_, idx) => idx !== i));
  }

  function addBulkOffer() {
    const next: BulkOfferRow[] = [
      ...bulkOffers,
      { id: 'new-' + Date.now(), minQty: 0, pricePerItem: '', percentOff: '' },
    ];
    setBulkOffers(next);
  }

  function removeBulkOffer(i: number) {
    setBulkOffers(bulkOffers.filter((_, idx) => idx !== i));
  }
}
