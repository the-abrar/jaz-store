import { ProductPageClient } from '@/components/products/ProductPageClient';
import { apiClient } from '@/lib/api';
import { baseMetadata, isStaging } from '@/lib/metadata';
import { Metadata } from 'next';

interface ProductPageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  let product: any = null;
  try {
    product = await apiClient.get(`/products/slug/${params.slug}`);
  } catch {
    /* product not found; metadata falls back to defaults */
  }

  const title = product?.name ? `${product.name} | JAz Store` : 'Product | JAz Store';
  const description = product?.description || 'Premium essentials for the modern buyer.';
  const firstImage = product?.images?.[0]?.url;
  const canonical = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/products/${params.slug}`;

  return baseMetadata({
    title,
    description,
    openGraphImage: firstImage,
    canonical,
    noindex: isStaging(),
  });
}

export default async function ProductPage({ params }: ProductPageProps) {
  let product: any = null;
  try {
    product = await apiClient.get(`/products/slug/${params.slug}`);
  } catch {
    /* product not found; client shows not-found state */
  }

  return <ProductPageClient initialProduct={product} />;
}
