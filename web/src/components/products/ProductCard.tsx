'use client';

import { ProductImage } from '@/components/ui/image';
import { imageUrl } from '@/lib/image-url';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useState, type MouseEvent } from 'react';
import { Heart } from 'lucide-react';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    category: { name: string } | null;
    price: number | string;
    stock: number;
    images?: Array<{ url: string }>;
    isFeatured?: boolean;
    seller?: { name: string; sellerProfile?: { storeName: string; slug: string } | null };
  };
  wishlistEnabled?: boolean;
  wishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
  priority?: boolean;
}

export function ProductCard({
  product,
  wishlistEnabled = false,
  wishlisted = false,
  onToggleWishlist,
  priority = false,
}: ProductCardProps) {
  const price = Number(product.price);
  const image = imageUrl(product.images?.[0]?.url, 'card') ?? '/images/ACC-CAP-012/CAP1.png';
  const [toggling, setToggling] = useState(false);

  const handleWishlist = async (e: MouseEvent) => {
    e.stopPropagation();
    if (!onToggleWishlist) return;
    setToggling(true);
    try {
      await onToggleWishlist(product.id);
    } finally {
      setToggling(false);
    }
  };

  return (
    <article className="glass-subtle rounded-card group relative flex h-full flex-col overflow-hidden border transition-all duration-300 hover:-translate-y-[2px]">
      {/* Main overlay link covering the whole card — z-0, siblings sit on top with z-10 */}
      <Link
        href={`/products/${product.slug}`}
        className="absolute inset-0 z-0 block"
        prefetch={true}
        aria-label={product.name}
      >
        <span className="absolute inset-0" />
      </Link>

      <div className="relative z-10 h-64 overflow-hidden bg-white/5">
        <ProductImage
          src={image}
          alt={product.name}
          width={400}
          height={400}
          className="h-full w-full object-cover"
          priority={priority ?? product.isFeatured}
          purpose="card"
        />
        {product.isFeatured && (
          <span className="bg-accent absolute left-3 top-3 z-20 rounded-full px-2 py-0.5 text-xs font-semibold text-white">
            Featured
          </span>
        )}
        {wishlistEnabled && (
          <button
            onClick={handleWishlist}
            disabled={toggling}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={cnWishlist(toggling, wishlisted)}
          >
            <Heart size={20} strokeWidth={2.5} fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="flex flex-grow flex-col p-5">
        {product.category && (
          <span className="text-accent mb-3 inline-flex items-center rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium">
            {product.category.name}
          </span>
        )}
        <h3 className="text-text group-hover:text-accent font-semibold leading-snug transition-colors">
          {product.name}
        </h3>
        {product.seller?.name && product.seller.sellerProfile?.slug && (
          <Link
            href={`/stores/${product.seller.sellerProfile.slug}`}
            className="text-muted hover:text-accent-hover mt-1 text-xs font-medium"
          >
            by {product.seller.sellerProfile.storeName || product.seller.name}
          </Link>
        )}
        <div className="mt-auto flex items-baseline gap-2 pt-4">
          <span className="text-text text-xl font-bold">{formatPrice(price)}</span>
          {product.stock === 0 && (
            <span className="text-xs font-medium text-red-400">Out of stock</span>
          )}
        </div>
      </div>
    </article>
  );
}

function cnWishlist(toggling: boolean, wishlisted: boolean): string {
  return [
    'relative z-20 absolute right-3 top-3 rounded-full p-1.5 transition-colors',
    wishlisted ? 'bg-accent text-white' : 'bg-black/60 text-white',
    toggling ? 'opacity-60 pointer-events-none' : 'hover:bg-accent-hover',
  ].join(' ');
}

interface ProductsGridProps {
  products: ProductCardProps['product'][];
}

export function ProductsGrid({ products }: ProductsGridProps) {
  return (
    <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product, index) => (
        <div key={product.id}>
          <ProductCard product={product} priority={index < 4} />
        </div>
      ))}
      {products.length === 0 && (
        <div className="col-span-full py-20 text-center">
          <p className="text-muted">No products found.</p>
        </div>
      )}
    </div>
  );
}
