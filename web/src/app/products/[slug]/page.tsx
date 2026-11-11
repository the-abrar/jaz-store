'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GalleryImage, ProductImage } from '@/components/ui/image';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiClient } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ZoomIn } from 'lucide-react';

interface ProductVariant {
  id: string;
  name: string;
  values: string[];
  sortOrder: number;
}

interface ProductBulkOffer {
  id: string;
  minQty: number;
  pricePerItem: number | null;
  percentOff: number | null;
  sortOrder: number;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  category: { name: string } | null;
  description: string;
  shortDescription?: string;
  price: number | string;
  comparePrice: number | string | null;
  stock: number;
  images: Array<{ url: string }>;
  variants: ProductVariant[];
  bulkOffers: ProductBulkOffer[];
  specs?: Record<string, string> | null;
  material?: string | null;
  features?: string[] | null;
  seller?: { name: string; sellerProfile?: { storeName: string; slug: string } | null };
}

export default function ProductPage() {
  const { slug } = useParams();
  const { add } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [currentImage, setCurrentImage] = useState<string>('');
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let mounted = true;
    apiClient
      .get(`/products/slug/${slug}`)
      .then((res) => {
        if (!mounted) return;
        setProduct(res as Product);
        setCurrentImage(res?.images?.[0]?.url ?? '');
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [slug]);

  const handleVariantSelect = useCallback((variantName: string, value: string) => {
    setSelectedVariant((prev) => ({ ...prev, [variantName]: value }));
  }, []);

  const isVariantComplete = product
    ? product.variants.every((v) => Boolean(selectedVariant[v.name]))
    : true;

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Skeleton className="rounded-card h-96 w-full" />
          </div>
          <div className="space-y-6 lg:col-span-5">
            <Skeleton className="rounded-card h-12 w-full" />
            <Skeleton className="rounded-card h-6 w-3/4" />
            <Skeleton className="rounded-card h-48 w-full" />
            <Skeleton className="rounded-card h-6 w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h2 className="text-text text-2xl font-bold">Product not found</h2>
      </div>
    );
  }

  const price = Number(product.price);
  const comparePrice = Number(product.comparePrice ?? 0);
  const hasDiscount = comparePrice > 0 && comparePrice > price;
  const discountPercent = hasDiscount
    ? Math.round(((comparePrice - price) / comparePrice) * 100)
    : 0;
  const mainImage = (currentImage || product.images?.[0]?.url) ?? '';
  const effectiveQty = Math.max(quantity, 1);
  const minStockForQty = product.stock >= effectiveQty;

  const bulkOfferForQty = product.bulkOffers
    .slice()
    .sort((a, b) => b.minQty - a.minQty)
    .find((bo) => effectiveQty >= bo.minQty);

  const bulkUnitPrice = bulkOfferForQty?.pricePerItem ?? null;
  const bulkPercentOff = bulkOfferForQty?.percentOff ?? null;
  const bulkUnitDisplay =
    bulkUnitPrice !== null
      ? formatPrice(bulkUnitPrice)
      : bulkPercentOff !== null
        ? `${bulkPercentOff}% off`
        : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="rounded-card group relative h-[520px] overflow-hidden border">
            <div className="animate-pulseSoft absolute inset-0 bg-white/5" />
            <ProductImage
              src={mainImage}
              alt={product.name}
              width={900}
              height={900}
              className={`h-full w-full cursor-zoom-in object-cover ${zoomed ? 'scale-115' : ''}`}
              priority
            />
            {zoomed && (
              <div className="absolute inset-0 z-20 flex cursor-zoom-out items-center justify-center bg-black/60 backdrop-blur-sm">
                <ZoomIn className="h-10 w-10 text-white opacity-50" />
              </div>
            )}
            <button
              onClick={() => setZoomed((z) => !z)}
              className="absolute right-3 top-3 z-30 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-white/20"
              aria-label={zoomed ? 'Exit zoom' : 'Zoom in'}
            >
              <ZoomIn className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {product.images.map((img) => (
              <GalleryImage
                key={img.url}
                src={img.url}
                alt={product.name}
                current={mainImage}
                onSelect={setCurrentImage}
                isActive={img.url === mainImage}
              />
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-2">
            {product.category && (
              <span className="text-accent inline-flex items-center rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium">
                {product.category.name}
              </span>
            )}
            <h1 className="text-text text-3xl font-bold tracking-tight md:text-4xl">
              {product.name}
            </h1>
            {product.seller?.sellerProfile?.slug && (
              <p className="text-muted mt-1 text-sm">
                by{' '}
                <Link
                  href={`/stores/${product.seller.sellerProfile.slug}`}
                  className="text-accent hover:text-accent-hover font-medium"
                >
                  {product.seller.sellerProfile.storeName || 'Store'}
                </Link>
              </p>
            )}
            {hasDiscount && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-400">
                -{discountPercent}%
              </span>
            )}
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-accent text-2xl font-bold">{formatPrice(price)}</span>
              {hasDiscount && (
                <span className="text-muted text-lg font-medium line-through">
                  {formatPrice(comparePrice)}
                </span>
              )}
            </div>
            {product.stock === 0 ? (
              <span className="text-lg font-medium text-red-400">Out of stock</span>
            ) : (
              <p className="text-muted">In stock ({product.stock} available)</p>
            )}
          </div>

          {product.variants.length > 0 && (
            <div className="rounded-card border border-white/10 bg-white/5 p-6">
              <h3 className="text-muted mb-4 text-sm font-semibold uppercase tracking-wider">
                Select options
              </h3>
              <div className="space-y-4">
                {product.variants.map((variant) => (
                  <div key={variant.id} className="space-y-2">
                    <label className="text-text text-sm font-medium">{variant.name}</label>
                    <div className="flex flex-wrap gap-2">
                      {variant.values.map((value) => (
                        <button
                          key={value}
                          onClick={() => handleVariantSelect(variant.name, value)}
                          className={cn(
                            'rounded-md border px-3 py-1.5 text-sm transition-colors',
                            selectedVariant[variant.name] === value
                              ? 'bg-accent border-accent text-white'
                              : 'text-muted border-white/10 hover:border-white/20 hover:text-white',
                          )}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {product.variants.length > 0 && !isVariantComplete && (
                  <p className="mt-2 text-xs text-red-400">
                    Please select all options to add to cart
                  </p>
                )}
              </div>
            </div>
          )}

          {product.bulkOffers.length > 0 && (
            <div className="rounded-card border border-white/10 bg-white/5 p-6">
              <h3 className="text-muted mb-3 text-sm font-semibold uppercase tracking-wider">
                Bulk pricing
              </h3>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-muted pb-2 font-medium">Quantity</th>
                    <th className="text-muted pb-2 text-right font-medium">Unit price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {product.bulkOffers.map((offer) => (
                    <tr key={offer.id}>
                      <td className="text-text py-3">{offer.minQty}+</td>
                      <td className="py-3 text-right">
                        {offer.pricePerItem !== null ? (
                          <span className="text-accent font-semibold">
                            {formatPrice(offer.pricePerItem)}
                          </span>
                        ) : (
                          <span className="text-accent font-semibold">{offer.percentOff}% off</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="rounded-card border border-white/10 bg-white/5 p-6">
            <h3 className="text-muted mb-4 text-sm font-semibold uppercase tracking-wider">
              Description
            </h3>
            <p className="text-muted leading-relaxed">{product.description}</p>
          </div>

          {product.material && (
            <div className="rounded-card border border-white/10 bg-white/5 p-6">
              <h3 className="text-muted mb-3 text-sm font-semibold uppercase tracking-wider">
                Material
              </h3>
              <p className="text-muted">{product.material}</p>
            </div>
          )}

          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="rounded-card border border-white/10 bg-white/5 p-6">
              <h3 className="text-muted mb-3 text-sm font-semibold uppercase tracking-wider">
                Specifications
              </h3>
              <dl className="divide-y divide-white/5 text-sm">
                {Object.entries(product.specs).map(([key, val]) => (
                  <div key={key} className="flex justify-between py-3">
                    <dt className="text-muted">{key}</dt>
                    <dd className="text-text">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <Card>
            <div className="p-6">
              <h3 className="text-muted mb-4 text-sm font-semibold uppercase tracking-wider">
                Add to cart
              </h3>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  defaultValue="1"
                  min="1"
                  max={product.stock}
                  disabled={
                    product.stock === 0 || (!isVariantComplete && product.variants.length > 0)
                  }
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-center text-white"
                />
                <Button
                  onClick={() => {
                    add({
                      title: bulkUnitDisplay
                        ? `Added ${effectiveQty}x to cart at ${bulkUnitDisplay} each`
                        : `Added to cart`,
                      description: product.name,
                      variant: 'success',
                    });
                  }}
                  disabled={
                    product.stock === 0 ||
                    !minStockForQty ||
                    (!isVariantComplete && product.variants.length > 0)
                  }
                  className="flex-1"
                >
                  {product.stock === 0
                    ? 'Out of stock'
                    : !minStockForQty
                      ? 'Insufficient stock'
                      : !isVariantComplete && product.variants.length > 0
                        ? 'Select options'
                        : 'Add to cart'}
                </Button>
              </div>
              {bulkUnitDisplay && (
                <p className="text-muted mt-4 text-xs">
                  Bulk pricing applied: {bulkUnitDisplay} for {effectiveQty}+ units
                </p>
              )}
              <p className="text-muted mt-4 text-xs">
                Placeholder action — cart persistence in a later phase.
              </p>
            </div>
          </Card>

          <div className="space-y-4">
            <h2 className="text-text text-xl font-bold">Related products</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="rounded-card h-64" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
