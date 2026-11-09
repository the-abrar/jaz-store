import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient, Role } from '@prisma/client';
import productsSeed from './products.seed.json';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);
const hash = (password: string) => bcrypt.hash(password, saltRounds);

const ADMIN = {
  email: 'admin@jaz.store',
  password: 'Admin123!',
  name: 'Admin User',
  role: Role.ADMIN,
};

const SELLERS = [
  { email: 'seller1@jaz.store', password: 'Seller123!', name: 'Seller One', role: Role.SELLER },
  { email: 'seller2@jaz.store', password: 'Seller123!', name: 'Seller Two', role: Role.SELLER },
];

const BUYERS = [
  { email: 'buyer1@jaz.store', password: 'Buyer123!', name: 'Buyer One', role: Role.BUYER },
  { email: 'buyer2@jaz.store', password: 'Buyer123!', name: 'Buyer Two', role: Role.BUYER },
];

interface SeedVariant {
  [key: string]: string[];
}
interface SeedBulkOffer {
  minQty: number;
  pricePerItem?: number;
  percentOff?: number;
}
interface SeedProduct {
  sku: string;
  slug: string;
  name: string;
  title?: string;
  category: string;
  subcategory?: string;
  price: number;
  compareAtPrice: number;
  rating?: number | null;
  soldCount?: number;
  stock: number;
  variants?: SeedVariant;
  features?: string[];
  specs?: Record<string, string>;
  material?: string;
  themes?: string[];
  promoNote?: string;
  isNewArrival?: boolean;
  images: string[];
}

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  Electronics: 'Devices and accessories that keep you connected.',
  Footwear: 'Shoes, sneakers, and clogs for every step.',
  'Fashion Accessories': 'Sunglasses, caps, watches, and more.',
  Clothing: 'Wardrobe essentials built to last.',
  'Toys & Hobbies': 'RC cars, collectibles, and playthings.',
  'Home Decor': 'Thoughtful pieces for your living space.',
  'Desk Decor': 'Gaming accessories and desk ornaments.',
  Stationery: 'Stickers, journals, and writing tools.',
  'Computer Accessories': 'Mouse pads, desk mats, and tech gear.',
  Books: 'Art references, self-help, and dictionaries.',
  'Bags & Travel': 'Pouches, tote bags, and travel essentials.',
};

async function main() {
  const existing = await prisma.user.count();
  if (existing > 0) {
    console.log('Users already present. Aborting seed.');
    return;
  }

  const admin = await prisma.user.create({
    data: {
      email: ADMIN.email,
      password: await hash(ADMIN.password),
      name: ADMIN.name,
      role: ADMIN.role,
    },
  });
  const sellers = await Promise.all(
    SELLERS.map(async (seller) =>
      prisma.user.create({
        data: {
          email: seller.email,
          password: await hash(seller.password),
          name: seller.name,
          role: seller.role,
        },
      }),
    ),
  );
  await Promise.all(
    BUYERS.map(async (buyer) =>
      prisma.user.create({
        data: {
          email: buyer.email,
          password: await hash(buyer.password),
          name: buyer.name,
          role: buyer.role,
        },
      }),
    ),
  );
  console.log(`Created 1 admin, ${sellers.length} sellers, ${BUYERS.length} buyers`);

  const products = productsSeed.products as SeedProduct[];
  const categories = productsSeed.categories as string[];

  const categoryMap = new Map<string, string>();
  for (const catName of categories) {
    const firstProduct = products.find((p) => p.category === catName);
    const created = await prisma.category.create({
      data: {
        name: catName,
        slug: catName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
        description: CATEGORY_DESCRIPTIONS[catName] ?? '',
        image: firstProduct?.images?.[0] ?? null,
      },
    });
    categoryMap.set(catName, created.id);
  }
  console.log(`Created ${categories.length} categories`);

  let productCount = 0;
  for (const [index, product] of products.entries()) {
    const categoryId = categoryMap.get(product.category);
    const seller = sellers[index % sellers.length];
    const isFeatured = index < 4;

    const images = product.images.map((url, i) => ({
      url,
      alt: product.name,
      isPrimary: i === 0,
      sortOrder: i,
    }));

    const variants = product.variants
      ? Object.entries(product.variants).map(([name, values], vi) => ({
          name,
          values,
          sortOrder: vi,
        }))
      : [];

    const bulkOffers = product.bulkOffers
      ? product.bulkOffers.map((bo, bi) => ({
          minQty: bo.minQty,
          pricePerItem: bo.pricePerItem ?? null,
          percentOff: bo.percentOff ?? null,
          sortOrder: bi,
        }))
      : [];

    await prisma.product.create({
      data: {
        name: product.name,
        slug: product.slug,
        description: product.title ?? product.description,
        shortDescription: product.subcategory ?? null,
        price: product.price,
        comparePrice: product.compareAtPrice,
        stock: product.stock,
        sku: product.sku,
        isFeatured,
        categoryId,
        sellerId: seller.id,
        images: { create: images },
        variants: { create: variants },
        bulkOffers: { create: bulkOffers },
      },
      include: { images: true, variants: true, bulkOffers: true },
    });
    productCount++;
  }
  console.log(`Created ${productCount} products with variants and bulk offers`);

  await prisma.coupon.create({
    data: {
      code: 'WELCOME10',
      description: '10% off your first order',
      type: 'PERCENT',
      value: 10,
      minPurchase: 50,
      usageLimit: 500,
      startsAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
  });
  console.log('Created launch coupon WELCOME10');
  console.log('Seed complete');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
