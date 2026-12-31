import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import productsSeed from './products.seed.json';

const prisma = new PrismaClient();

const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);
const hash = (password: string) => bcrypt.hash(password, saltRounds);

type SeedMode = 'demo' | 'production';
const SEED_MODE: SeedMode =
  (process.env.SEED_MODE || 'demo').toLowerCase() === 'production' ? 'production' : 'demo';

const ADMIN = {
  email: process.env.ADMIN_EMAIL || 'admin@jaz.store',
  password: process.env.ADMIN_PASSWORD || 'Admin123!',
  name: 'Admin User',
  role: Role.ADMIN,
};

const SELLERS = [
  {
    email: 'seller1@jaz.store',
    password: 'Seller123!',
    name: 'Ceylon Gadget Hub',
    role: Role.SELLER,
  },
  {
    email: 'seller2@jaz.store',
    password: 'Seller123!',
    name: 'Lanka Lifestyle Store',
    role: Role.SELLER,
  },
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
  bulkOffers?: SeedBulkOffer[];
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

const SAMPLE_ORDERS = [
  {
    status: 'DELIVERED',
    paymentStatus: 'PAID',
    paymentMethod: 'cod',
    items: [
      { sku: 'BOK-ATH-021', qty: 1 },
      { sku: 'ACC-CAP-012', qty: 2 },
    ],
  },
  {
    status: 'SHIPPED',
    paymentStatus: 'PAID',
    paymentMethod: 'demo-card',
    items: [{ sku: 'SH-PUMA-009', qty: 1 }],
  },
  {
    status: 'PROCESSING',
    paymentStatus: 'PAID',
    paymentMethod: 'cod',
    items: [
      { sku: 'ELC-CLK-017', qty: 1 },
      { sku: 'DEC-ROB-011', qty: 1 },
    ],
  },
  {
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    paymentMethod: 'cod',
    items: [{ sku: 'TOY-RC-003', qty: 1 }],
  },
];

async function ensureAdmin() {
  const existing = await prisma.user.findUnique({ where: { email: ADMIN.email } });
  if (existing) {
    console.log(`Admin already present (${ADMIN.email}).`);
    return existing;
  }
  const admin = await prisma.user.create({
    data: {
      email: ADMIN.email,
      password: await hash(ADMIN.password),
      name: ADMIN.name,
      role: ADMIN.role,
    },
  });
  console.log(`Created admin user (${ADMIN.email}).`);
  return admin;
}

async function ensureCategories() {
  const seedProducts = productsSeed.products as SeedProduct[];
  const categories = productsSeed.categories as string[];
  const categoryMap = new Map<string, string>();

  for (const catName of categories) {
    const slug = catName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      categoryMap.set(catName, existing.id);
      continue;
    }
    const firstProduct = seedProducts.find((p) => p.category === catName);
    const created = await prisma.category.create({
      data: {
        name: catName,
        slug,
        description: CATEGORY_DESCRIPTIONS[catName] ?? '',
        image: firstProduct?.images?.[0] ?? null,
      },
    });
    categoryMap.set(catName, created.id);
  }
  console.log(`Ensured ${categories.length} categories.`);
  return categoryMap;
}

async function seedDemo() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Users already present. Skipping demo user creation.');
  } else {
    await ensureAdmin();
    await Promise.all(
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
    console.log(`Created 1 admin, ${SELLERS.length} sellers, ${BUYERS.length} buyers.`);
  }

  // Ensure admin exists even when users were already present.
  await ensureAdmin();

  // Create APPROVED seller profiles for existing sellers (idempotent)
  for (const seller of SELLERS) {
    const sellerUser = await prisma.user.findUnique({ where: { email: seller.email } });
    if (sellerUser) {
      const existingProfile = await prisma.sellerProfile.findUnique({
        where: { userId: sellerUser.id },
      });
      if (!existingProfile) {
        await prisma.sellerProfile.create({
          data: {
            userId: sellerUser.id,
            storeName: seller.name,
            slug: seller.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, ''),
            description: `${seller.name} - curated products for Sri Lankan shoppers.`,
            status: 'APPROVED',
          },
        });
        console.log(`Created APPROVED seller profile for ${seller.email}.`);
      }
    }
  }

  const buyer1 = await prisma.user.findUnique({ where: { email: 'buyer1@jaz.store' } });
  if (!buyer1) {
    throw new Error('buyer1@jaz.store not found. Seed users first.');
  }

  const seedProducts = productsSeed.products as SeedProduct[];
  const categoryMap = await ensureCategories();

  let productCount = 0;
  const sellers = await prisma.user.findMany({ where: { role: Role.SELLER } });
  for (const [index, product] of seedProducts.entries()) {
    const existing = await prisma.product.findUnique({ where: { sku: product.sku } });
    if (existing) {
      productCount++;
      continue;
    }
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
        description: product.title ?? product.name,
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
  console.log(`Ensured ${productCount} products with variants and bulk offers.`);

  const productBySku = new Map<
    string,
    { id: string; name: string; slug: string; price: number; images: Array<{ url: string }> }
  >();
  const dbProducts = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      sku: true,
      images: { select: { url: true } },
    },
  });
  for (const p of dbProducts) {
    productBySku.set(p.sku, {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price),
      images: p.images.map((i) => ({ url: i.url })),
    });
  }

  const existingOrders = await prisma.order.count({ where: { userId: buyer1.id } });
  if (existingOrders > 0) {
    console.log('Sample orders already present. Skipping order creation.');
  } else {
    for (const [index, sampleOrder] of SAMPLE_ORDERS.entries()) {
      const orderItems = [];
      let subtotal = 0;

      for (const item of sampleOrder.items) {
        const product = productBySku.get(item.sku);
        if (!product) {
          console.warn(`Product ${item.sku} not found, skipping.`);
          continue;
        }
        const lineTotal = product.price * item.qty;
        subtotal += lineTotal;
        orderItems.push({
          productId: product.id,
          name: product.name,
          sku: item.sku,
          variantName: null,
          variantValue: null,
          quantity: item.qty,
          price: product.price,
          image: product.images?.[0]?.url ?? null,
        });
      }

      const shipping = subtotal >= 10000 ? 0 : 350;
      const discount = 0;
      const total = subtotal + shipping - discount;
      const orderNumber = `JZ-${String(index + 1).padStart(4, '0')}`;

      await prisma.order.create({
        data: {
          orderNumber,
          userId: buyer1.id,
          status: sampleOrder.status,
          paymentStatus: sampleOrder.paymentStatus,
          paymentMethod: sampleOrder.paymentMethod,
          subtotal,
          tax: 0,
          shipping,
          discount,
          total,
          currency: 'LKR',
          couponCode: null,
          items: { create: orderItems },
          statusHistory: {
            create: { status: sampleOrder.status, note: 'Sample order created by seed' },
          },
        },
      });
      console.log(`Created sample order ${orderNumber} (${sampleOrder.status}).`);
    }
  }

  const existingCoupon = await prisma.coupon.findUnique({ where: { code: 'WELCOME10' } });
  if (!existingCoupon) {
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
    console.log('Created launch coupon WELCOME10.');
  } else {
    console.log('Coupon WELCOME10 already present.');
  }

  const pendingSeller = await prisma.user.findUnique({ where: { email: 'seller3@jaz.store' } });
  if (!pendingSeller) {
    const newSeller = await prisma.user.create({
      data: {
        email: 'seller3@jaz.store',
        password: await hash('Seller123!'),
        name: 'Pending Seller',
        role: Role.BUYER,
      },
    });
    await prisma.sellerProfile.create({
      data: {
        userId: newSeller.id,
        storeName: "Pending Seller's Shop",
        slug: 'pending-sellers-shop',
        description: 'Awaiting admin approval',
        phone: '+94 77 123 4567',
        status: 'PENDING',
      },
    });
    console.log('Created pending seller application.');
  } else {
    console.log('Pending seller already exists.');
  }

  const couponData = [
    {
      code: 'SAVE20',
      description: '20% off orders over Rs. 1000',
      type: 'PERCENT',
      value: 20,
      minPurchase: 1000,
      usageLimit: 100,
      isActive: true,
    },
    {
      code: 'FLAT500',
      description: 'Rs. 500 flat off',
      type: 'FIXED',
      value: 500,
      minPurchase: 2000,
      usageLimit: 50,
      isActive: true,
    },
    {
      code: 'EXPIRED20',
      description: 'Expired coupon',
      type: 'PERCENT',
      value: 20,
      minPurchase: 500,
      usageLimit: 100,
      isActive: false,
    },
  ];

  for (const couponDataItem of couponData) {
    const existing = await prisma.coupon.findUnique({ where: { code: couponDataItem.code } });
    if (!existing) {
      await prisma.coupon.create({
        data: {
          ...couponDataItem,
          startsAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          expiresAt:
            couponDataItem.code === 'EXPIRED20'
              ? new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
              : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      console.log(`Created coupon ${couponDataItem.code}.`);
    }
  }

  const seller1 = await prisma.user.findUnique({ where: { email: 'seller1@jaz.store' } });
  const seller2 = await prisma.user.findUnique({ where: { email: 'seller2@jaz.store' } });

  if (seller1 && seller2) {
    const additionalOrders = [
      {
        userEmail: 'buyer1@jaz.store',
        status: 'SHIPPED',
        paymentStatus: 'PAID',
        paymentMethod: 'cod',
        items: [
          { sku: 'SH-PUMA-009', qty: 2 },
          { sku: 'ACC-CAP-012', qty: 1 },
        ],
      },
      {
        userEmail: 'buyer1@jaz.store',
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        paymentMethod: 'demo-card',
        items: [{ sku: 'ELC-CLK-017', qty: 1 }],
      },
      {
        userEmail: 'buyer2@jaz.store',
        status: 'PENDING',
        paymentStatus: 'UNPAID',
        paymentMethod: 'cod',
        items: [
          { sku: 'DEC-ROB-011', qty: 1 },
          { sku: 'TOY-RC-003', qty: 1 },
        ],
      },
    ];

    for (const orderData of additionalOrders) {
      const user = await prisma.user.findUnique({ where: { email: orderData.userEmail } });
      if (!user) continue;

      const orderItems = [];
      let subtotal = 0;
      for (const item of orderData.items) {
        const product = productBySku.get(item.sku);
        if (!product) continue;
        const lineTotal = Number(product.price) * item.qty;
        subtotal += lineTotal;
        orderItems.push({
          productId: product.id,
          name: product.name,
          sku: item.sku,
          variantName: null,
          variantValue: null,
          quantity: item.qty,
          price: product.price,
          image: product.images?.[0]?.url ?? null,
        });
      }

      if (orderItems.length === 0) continue;
      const shipping = subtotal >= 10000 ? 0 : 350;
      const total = subtotal + shipping;
      const orderNumber = 'JZ-' + Math.random().toString(36).toUpperCase().slice(2, 8);

      await prisma.order.create({
        data: {
          orderNumber,
          userId: user.id,
          status: orderData.status,
          paymentStatus: orderData.paymentStatus,
          paymentMethod: orderData.paymentMethod,
          subtotal,
          tax: 0,
          shipping,
          discount: 0,
          total,
          currency: 'LKR',
          couponCode: null,
          items: { create: orderItems },
          statusHistory: {
            create: { status: orderData.status, note: 'Sample order created by seed' },
          },
        },
      });
      console.log(`Created additional order ${orderNumber}.`);
    }
  }

  const deliveredOrders = await prisma.order.findMany({
    where: { status: 'DELIVERED', paymentStatus: 'PAID' },
    take: 2,
  });
  for (const order of deliveredOrders) {
    const existingRefund = await prisma.refund.findFirst({ where: { orderId: order.id } });
    if (!existingRefund) {
      await prisma.refund.create({
        data: {
          orderId: order.id,
          userId: order.userId,
          amount: Number(order.total) * 0.5,
          reason: 'Product damaged during shipping',
          status: 'REQUESTED',
        },
      });
      console.log(`Created refund request for order ${order.orderNumber}.`);
    }
  }
}

async function main() {
  console.log(`Seed mode: ${SEED_MODE}`);

  await ensureAdmin();
  await ensureCategories();

  if (SEED_MODE === 'production') {
    console.log('Production seed complete (admin + categories only).');
    return;
  }

  await seedDemo();
  console.log('Demo seed complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
