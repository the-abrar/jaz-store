'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GalleryImage, ProductImage } from '@/components/ui/image';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiClient } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { PriceDisplay } from '@/components/ui/price-display';
import { ProductCard } from '@/components/products/ProductCard';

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

interface ReviewImage {
  id: string;
  url: string;
  alt: string | null;
  sortOrder: number;
}

interface Review {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  isHidden: boolean;
  helpfulCount: number;
  sellerReply: string | null;
  sellerRepliedAt: string | null;
  createdAt: string;
  user: { name: string | null; avatar: string | null };
  images: ReviewImage[];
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
  averageRating: number | null;
  reviewCount: number;
}

function stars(rating: number) {
  return Array.from({ length: 5 }, (_, i) => i < Math.floor(rating));
}

function Star({ rating, fill }: { rating: number; fill: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={fill ? '#2F6BFF' : '#8A93A6'}
      stroke="currentColor"
      strokeWidth="0"
      className={cn('shrink-0', fill ? 'text-accent' : 'text-muted')}
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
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

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest' | 'lowest'>('newest');
  const [reviewMeta, setReviewMeta] = useState<{ total: number; page: number; limit: number; pages: number } | null>(null);

  // Related products state
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [creatingReview, setCreatingReview] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImages, setReviewImages] = useState<File[]>([]);
  const [reviewUploading, setReviewUploading] = useState(false);
  const [submittingHelpful, setSubmittingHelpful] = useState<Record<string, boolean>>({});
  const [submittingReply, setSubmittingReply] = useState<Record<string, boolean>>({});
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiClient
      .get(`/products/slug/${slug}`)
      .then((res) => {
        if (!mounted) return;
        setProduct(res as Product);
        setCurrentImage(res?.images?.[0]?.url ?? '');
        setLoading(false);
        // Fetch related products from same category
        if (res?.category?.slug) {
          setRelatedLoading(true);
          apiClient
            .get(
              `/products?category=${res.category.slug}&limit=4`,
            )
            .then((res2: any) => {
              if (!mounted) return;
              const related = (res2?.items ?? []).filter((p: any) => p.id !== res.id);
              setRelatedProducts(related.slice(0, 4));
              setRelatedLoading(false);
            })
            .catch(() => setRelatedLoading(false));
        }
      })
      .catch(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    let mounted = true;
    setReviewsLoading(true);
    apiClient
      .get(
        `/reviews/product/${product.id}?${new URLSearchParams({ page: String(reviewPage), limit: '10', sort: reviewSort }).toString()}`,
      )
      .then((res) => {
        if (!mounted) return;
        setReviews((res as any)?.reviews ?? []);
        setReviewMeta((res as any) ?? null);
        setReviewsLoading(false);
      })
      .catch(() => setReviewsLoading(false));
    return () => {
      mounted = false;
    };
  }, [product, reviewPage, reviewSort]);

  const handleVariantSelect = useCallback((variantName: string, value: string) => {
    setSelectedVariant((prev) => ({ ...prev, [variantName]: value }));
  }, []);

  const isVariantComplete = product
    ? product.variants.every((v) => Boolean(selectedVariant[v.name]))
    : true;

  const averageRating = product?.averageRating ?? null;
  const reviewCount = product?.reviewCount ?? 0;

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

  const ratingDistribution = useMemo(() => {
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) dist[r.rating] = (dist[r.rating] ?? 0) + 1;
    return dist;
  }, [reviews]);
  const maxCount = Math.max(...Object.values(ratingDistribution), 1);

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
            {averageRating && (
              <div className="mt-2 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} rating={averageRating} fill={i <= Math.floor(averageRating)} />
                ))}
                <span className="text-xs text-muted">{averageRating.toFixed(1)} ({reviewCount})</span>
              </div>
            )}
            {hasDiscount && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-400">
                -{discountPercent}%
              </span>
            )}
            <div className="mt-1 flex items-baseline gap-2">
              <PriceDisplay amount={price} />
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
        </div>
      </div>

      {/* Related products */}
      <div className="space-y-4">
        <h2 className="text-text text-xl font-bold">Related products</h2>
        {relatedLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="rounded-card h-64" />
            ))}
          </div>
        ) : relatedProducts.length === 0 ? (
          <p className="text-muted">No related products.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {relatedProducts.map((p: any) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>

      {/* Reviews section */}
      <div className="mt-12 border-t border-white/10 pt-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-text text-xl font-bold">
              Reviews {reviewCount ? `(${reviewCount})` : ''}
            </h2>
            {averageRating && (
              <p className="text-muted">
                {averageRating.toFixed(1)} average from {reviewCount} review{reviewCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <select
              value={reviewSort}
              onChange={(e) => setReviewSort(e.target.value as any)}
              className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs text-white focus:border-accent focus:ring-accent"
            >
              <option value="newest">Newest first</option>
              <option value="highest">Highest rating</option>
              <option value="lowest">Lowest rating</option>
            </select>
          </div>
        </div>

        {averageRating && (
          <div className="grid grid-cols-2 md:grid-cols-12 gap-6 mb-8">
            <div className="md:col-span-4">
              <div className="text-3xl font-bold text-text">{averageRating.toFixed(1)}</div>
              <div className="flex gap-1 mt-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} rating={averageRating} fill={i <= Math.floor(averageRating)} />
                ))}
              </div>
            </div>
            <div className="md:col-span-8 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingDistribution[star] ?? 0;
                const pct = reviewCount ? Math.round((count / reviewCount) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3">
                    <span className="w-8 text-xs text-muted text-right">{star}</span>
                    <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-xs text-muted">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {reviewsLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="rounded-card h-64 w-full" />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <p className="text-muted py-8 text-center">No reviews yet. Be the first to review this product.</p>
          ) : (
            <>
              {reviews.map((review) => (
                <Card key={review.id} className="border border-white/10 p-5">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 shrink-0">
                      <span className="text-xs text-muted">{review.user.name?.[0]}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <p className="text-text text-sm font-medium truncate">{review.user.name || 'Anonymous'}</p>
                        <span className="text-xs text-muted">{new Date(review.createdAt).toLocaleDateString()}</span>
                        {review.isVerifiedPurchase && (
                          <span className="flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                            Verified purchase
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1 mt-1">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star key={i} rating={review.rating} fill={i <= review.rating} />
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setReplyingTo(review.id);
                        setReplyText(review.sellerReply || '');
                      }}
                      className="text-xs text-accent hover:text-accent-hover ml-auto hidden md:block"
                    >
                      Reply
                    </button>
                  </div>
                  {review.title && <p className="text-text font-semibold mb-2">{review.title}</p>}
                  {review.comment && <p className="text-muted text-sm mb-3">{review.comment}</p>}
                  {review.images.length > 0 && (
                    <div className="flex gap-2 mb-3">
                      {review.images.map((img) => (
                        <img
                          key={img.id}
                          src={img.url}
                          alt={img.alt || 'Review photo'}
                          className="h-20 w-20 rounded-md object-cover"
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-3 mb-3">
                    <button
                      onClick={() => {
                        setSubmittingHelpful((prev) => ({ ...prev, [review.id]: true }));
                        apiClient
                          .post(`/reviews/${review.id}/helpful`)
                          .then(() => {
                            setReviews((prev) =>
                              prev.map((r) =>
                                r.id === review.id ? { ...r, helpfulCount: r.helpfulCount + 1 } : r,
                              ),
                            );
                          })
                          .catch(() => {})
                          .finally(() => setSubmittingHelpful((prev) => ({ ...prev, [review.id]: false })));
                      }}
                      disabled={submittingHelpful[review.id]}
                      className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-muted hover:border-white/20"
                    >
                      <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                        <polyline points="1 5 6 10 13 3" />
                      </svg>
                      <span>Helpful ({review.helpfulCount})</span>
                    </button>
                    {(product.seller?.sellerProfile?.slug && review.id === replyingTo) && (
                      <button
                        onClick={() => setReplyingTo(null)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  {review.sellerReply && (
                    <div className="mt-3 rounded-md border border-blue-500/20 bg-blue-500/5 p-3">
                      <p className="text-xs text-blue-300 font-medium mb-1">Seller reply</p>
                      <p className="text-sm text-text">{review.sellerReply}</p>
                      <p className="text-xs text-muted">{new Date(review.sellerRepliedAt!).toLocaleDateString()}</p>
                    </div>
                  )}
                  {replyingTo === review.id && (
                    <div className="mt-4">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write your reply..."
                        className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:border-accent focus:ring-accent"
                        rows={2}
                      />
                      <div className="mt-2 flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setReplyingTo(null)}
                          className="mr-2"
                        >
                          Cancel
                        </Button>
                        <Button
                          disabled={submittingReply[review.id] || !replyText.trim()}
                          onClick={() => {
                            setSubmittingReply((prev) => ({ ...prev, [review.id]: true }));
                            apiClient
                              .post(`/reviews/${review.id}/reply`, { reply: replyText })
                              .then((res: any) => {
                                setReviews((prev) =>
                                  prev.map((r) =>
                                    r.id === review.id ? { ...r, sellerReply: res.data.sellerReply, sellerRepliedAt: res.data.sellerRepliedAt } : r,
                                  ),
                                );
                                setReplyingTo(null);
                                setReplyText('');
                              })
                              .catch(() => {})
                              .finally(() => setSubmittingReply((prev) => ({ ...prev, [review.id]: false })));
                          }}
                        >
                          {submittingReply[review.id] ? 'Replying...' : 'Post reply'}
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              ))}
              {reviewMeta && reviewMeta.pages > 1 && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/10">
                  <button
                    onClick={() => setReviewPage((p) => Math.max(1, p - 1))}
                    disabled={reviewPage === 1}
                    className="px-3 py-1.5 text-xs rounded-md border border-white/10 hover:bg-white/5 disabled:opacity-50"
                  >
                    Prev
                  </button>
                  <span className="text-xs text-muted">Page {reviewPage} of {reviewMeta.pages}</span>
                  <button
                    onClick={() => setReviewPage((p) => Math.min(reviewMeta.pages, p + 1))}
                    disabled={reviewPage === reviewMeta.pages}
                    className="px-3 py-1.5 text-xs rounded-md border border-white/10 hover:bg-white/5 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Review creation form */}
        <div className="mt-8">
          <button
            onClick={() => setReviewFormOpen(!reviewFormOpen)}
            className="text-xs text-accent hover:text-accent-hover font-medium"
          >
            {reviewFormOpen ? 'Close review form' : 'Write a review'}
          </button>
          {reviewFormOpen && (
            <Card className="mt-4 border border-white/10 p-6">
              <h3 className="text-text mb-4 font-semibold">Write your review</h3>
              <div className="flex gap-2 mb-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    onClick={() => setReviewRating(i)}
                    className={`shrink-0 ${i <= reviewRating ? 'text-accent' : 'text-muted'} hover:text-accent`}
                  >
                    <Star rating={i} fill={i <= reviewRating} />
                  </button>
                ))}
              </div>
              <Input
                label="Title"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="How was your experience?"
              />
              <textarea
                value={reviewComment}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setReviewComment(e.target.value)}
                placeholder="Tell us what you think..."
                rows={4}
                className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white focus:border-accent focus:ring-accent"
              />
              <div className="mb-4">
                <label className="text-xs text-muted mb-2 block">Photos (up to 3)</label>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []).slice(0, 3);
                    setReviewImages(files);
                  }}
                  className="block w-full text-sm text-muted file:mr-4 file:py-1 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-accent file:text-white hover:file:bg-accent-hover"
                />
                {reviewImages.length > 0 && (
                  <p className="text-xs text-muted mt-2">{reviewImages.length} photo(s) selected</p>
                )}
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setReviewFormOpen(false)}>
                  Cancel
                </Button>
                <Button
                  disabled={creatingReview || !reviewRating || !reviewComment.trim()}
                  onClick={async () => {
                    setCreatingReview(true);
                    try {
                      // Upload photos first
                      const uploadedUrls: Array<{ url: string; alt?: string; sortOrder: number }> = [];
                      for (let i = 0; i < reviewImages.length; i++) {
                        const formData = new FormData();
                        formData.append('file', reviewImages[i]);
                        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/upload/product`, {
                          method: 'POST',
                          body: formData,
                        });
                        if (res.ok) {
                          const data = await res.json();
                          uploadedUrls.push({ url: data.data.url, alt: reviewImages[i].name, sortOrder: i });
                        }
                      }

                      await apiClient.post('/reviews', {
                        productId: product.id,
                        rating: reviewRating,
                        title: reviewTitle.trim() || undefined,
                        comment: reviewComment.trim(),
                        images: uploadedUrls,
                      });
                      add({ title: 'Review submitted', variant: 'success' });
                      setReviewFormOpen(false);
                      setReviewRating(0);
                      setReviewTitle('');
                      setReviewComment('');
                      setReviewImages([]);
                      setReviewPage(1);
                      setReviewsLoading(true);
                      apiClient
                        .get(
                          `/reviews/product/${product.id}?${new URLSearchParams({ page: '1', limit: '10', sort: reviewSort }).toString()}`,
                        )
                        .then((res: any) => {
                          setReviews(res.reviews ?? []);
                          setReviewMeta(res);
                          setReviewsLoading(false);
                        });
                    } catch (err: any) {
                      add({ title: 'Review failed', description: err.message, variant: 'error' });
                    } finally {
                      setCreatingReview(false);
                    }
                  }}
                  className="bg-accent hover:bg-accent-hover"
                >
                  {creatingReview ? 'Submitting...' : 'Submit review'}
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
