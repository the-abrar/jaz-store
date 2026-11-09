'use client';

import { ProductImage } from '@/components/ui/image';
import { useToast } from '@/components/ui/toast';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    category: { name: string } | null;
    price: number | string;
    stock: number;
    images: Array<{ url: string }>;
    isFeatured?: boolean;
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const { add } = useToast();
  const price = Number(product.price);
  const image = product.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png';

  return (
    <Link href={`/products/${product.slug}`} className="group block" prefetch={true}>
      <div className="glass rounded-card hover:border-accent/50 hover:shadow-accent flex h-full flex-col overflow-hidden border transition-all duration-300 hover:-translate-y-[4px]">
        <div className="relative h-64 overflow-hidden">
          <ProductImage
            src={image}
            alt={product.name}
            width={400}
            height={400}
            className="h-full w-full"
            priority={product.isFeatured}
          />
          {product.isFeatured && (
            <span className="bg-accent absolute left-3 top-3 z-10 rounded-full px-2 py-0.5 text-xs font-semibold text-white">
              Featured
            </span>
          )}
          <button
            onClick={() => {
              add({
                title: 'Added to cart',
                description: product.name,
                variant: 'success',
              });
            }}
            className="absolute bottom-3 right-3 z-10 opacity-0 transition-opacity group-hover:opacity-100"
            aria-label="Add to cart"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="15" cy="21" r="1" />
              <path d="M1 1h4l2.61 12.39A2 2 0 0 0 9.61 16H21a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4z" />
            </svg>
          </button>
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
          <div className="mt-auto flex items-baseline gap-2 pt-4">
            <span className="text-text text-xl font-bold">{formatPrice(price)}</span>
            {product.stock === 0 && (
              <span className="text-xs font-medium text-red-400">Out of stock</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

interface ProductsGridProps {
  products: ProductCardProps['product'][];
}

export function ProductsGrid({ products }: ProductsGridProps) {
  return (
    <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product, index) => (
        <div
          key={product.id}
          className="animate-[fadeIn_0.5s_ease-out_forwards] opacity-0"
          style={{ animationDelay: `${index * 0.08}s` }}
        >
          <ProductCard product={product} />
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
