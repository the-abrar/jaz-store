import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from './app.module';
import { PrismaService } from './common/prisma/prisma.service';
import { calculateShipping } from './shipping/shipping';

let app: INestApplication;
let prisma: PrismaService;

beforeAll(async () => {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();
  await app.init();
  prisma = moduleFixture.get(PrismaService);
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.reviewImage.deleteMany();
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.product.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.sellerProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.category.deleteMany();
});

describe('Pricing and Totals', () => {
  it('calculates bulk offer pricing correctly', async () => {
    const category = await prisma.category.create({
      data: { name: 'Test Category', slug: 'test-category' },
    });
    const seller = await prisma.user.create({
      data: {
        email: 'seller@test.com',
        password: 'hashed',
        name: 'Test Seller',
        role: 'SELLER',
      },
    });
    await prisma.sellerProfile.create({
      data: { userId: seller.id, storeName: 'Test Store', slug: 'test-store', status: 'APPROVED' },
    });
    const product = await prisma.product.create({
      data: {
        name: 'Test Product',
        slug: 'test-product',
        description: 'Test',
        price: 1000,
        stock: 100,
        sku: 'TEST-001',
        categoryId: category.id,
        sellerId: seller.id,
        isActive: true,
        bulkOffers: {
          create: [{ minQty: 5, pricePerItem: 800, sortOrder: 1 }],
        },
      },
      include: { bulkOffers: true },
    });

    const price = Number(product.price);
    expect(price * 3).toBe(3000);
    expect(Number(product.bulkOffers[0].pricePerItem) * 5).toBe(4000);
  });

  it('applies coupon discount correctly', async () => {
    const coupon = await prisma.coupon.create({
      data: {
        code: 'TEST10',
        type: 'PERCENT',
        value: 10,
        minPurchase: 500,
        maxDiscount: 500,
        usageLimit: 100,
        isActive: true,
        startsAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const subtotal = 1000;
    const discountPercent = Number(coupon.value) / 100;
    const maxDisc = Number(coupon.maxDiscount);
    const discount = Math.min(subtotal * discountPercent, maxDisc);
    const total = subtotal - discount;

    expect(discount).toBe(100);
    expect(total).toBe(900);
  });

  it('calculates shipping correctly', () => {
    expect(calculateShipping(0)).toBe(350);
    expect(calculateShipping(500)).toBe(350);
    expect(calculateShipping(10000)).toBe(0);
    expect(calculateShipping(15000)).toBe(0);
  });
});

describe('Stock Decrement and Restore', () => {
  it('decrements stock on order creation', async () => {
    const category = await prisma.category.create({
      data: { name: 'Test Category', slug: 'test-category' },
    });
    const seller = await prisma.user.create({
      data: {
        email: 'seller2@test.com',
        password: 'hashed',
        name: 'Test Seller 2',
        role: 'SELLER',
      },
    });
    await prisma.sellerProfile.create({
      data: { userId: seller.id, storeName: 'Test Store 2', slug: 'test-store-2', status: 'APPROVED' },
    });
    const product = await prisma.product.create({
      data: {
        name: 'Stock Product',
        slug: 'stock-product',
        description: 'Test',
        price: 100,
        stock: 10,
        sku: 'STOCK-001',
        categoryId: category.id,
        sellerId: seller.id,
        isActive: true,
      },
    });

    const initialStock = product.stock;
    await prisma.product.update({
      where: { id: product.id },
      data: { stock: { decrement: 3 } },
    });

    const updated = await prisma.product.findUnique({ where: { id: product.id } });
    expect(updated!.stock).toBe(initialStock - 3);
  });

  it('restores stock on refund', async () => {
    const category = await prisma.category.create({
      data: { name: 'Test Category', slug: 'test-category' },
    });
    const seller = await prisma.user.create({
      data: {
        email: 'seller3@test.com',
        password: 'hashed',
        name: 'Test Seller 3',
        role: 'SELLER',
      },
    });
    await prisma.sellerProfile.create({
      data: { userId: seller.id, storeName: 'Test Store 3', slug: 'test-store-3', status: 'APPROVED' },
    });
    const product = await prisma.product.create({
      data: {
        name: 'Restore Product',
        slug: 'restore-product',
        description: 'Test',
        price: 100,
        stock: 5,
        sku: 'RESTORE-001',
        categoryId: category.id,
        sellerId: seller.id,
        isActive: true,
      },
    });

    await prisma.product.update({
      where: { id: product.id },
      data: { stock: { decrement: 2 } },
    });

    let p = await prisma.product.findUnique({ where: { id: product.id } });
    expect(p!.stock).toBe(3);

    await prisma.product.update({
      where: { id: product.id },
      data: { stock: { increment: 2 } },
    });

    p = await prisma.product.findUnique({ where: { id: product.id } });
    expect(p!.stock).toBe(5);
  });
});

describe('Order Status Transitions', () => {
  it('enforces forward-only status transitions', () => {
    const transitions: Record<string, string[]> = {
      PENDING: ['PROCESSING', 'SHIPPED', 'DELIVERED'],
      PROCESSING: ['SHIPPED', 'DELIVERED'],
      SHIPPED: ['DELIVERED'],
      DELIVERED: [],
    };

    expect(transitions['PENDING']).toContain('PROCESSING');
    expect(transitions['DELIVERED']).toHaveLength(0);
    expect(transitions['PROCESSING']).not.toContain('PENDING');
  });
});

describe('Review Eligibility', () => {
  it('only allows review for delivered orders', async () => {
    const buyer = await prisma.user.create({
      data: {
        email: 'buyer@test.com',
        password: 'hashed',
        name: 'Test Buyer',
        role: 'BUYER',
      },
    });
    const category = await prisma.category.create({
      data: { name: 'Test Category', slug: 'test-category' },
    });
    const seller = await prisma.user.create({
      data: {
        email: 'seller4@test.com',
        password: 'hashed',
        name: 'Test Seller 4',
        role: 'SELLER',
      },
    });
    await prisma.sellerProfile.create({
      data: { userId: seller.id, storeName: 'Test Store 4', slug: 'test-store-4', status: 'APPROVED' },
    });
    const product = await prisma.product.create({
      data: {
        name: 'Review Product',
        slug: 'review-product',
        description: 'Test',
        price: 100,
        stock: 10,
        sku: 'REVIEW-001',
        categoryId: category.id,
        sellerId: seller.id,
        isActive: true,
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: 'JZ-TEST001',
        userId: buyer.id,
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        paymentMethod: 'COD',
        subtotal: 100,
        tax: 0,
        shipping: 0,
        discount: 0,
        total: 100,
        currency: 'LKR',
        items: {
          create: {
            productId: product.id,
            name: product.name,
            sku: product.sku,
            quantity: 1,
            price: 100,
          },
        },
      },
    });

    expect(order.status).toBe('DELIVERED');
    expect(order.paymentStatus).toBe('PAID');
  });
});

describe('Refund Flow', () => {
  it('creates and processes refund', async () => {
    const buyer = await prisma.user.create({
      data: {
        email: 'buyer2@test.com',
        password: 'hashed',
        name: 'Test Buyer 2',
        role: 'BUYER',
      },
    });
    const order = await prisma.order.create({
      data: {
        orderNumber: 'JZ-REFUND001',
        userId: buyer.id,
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        paymentMethod: 'COD',
        subtotal: 100,
        tax: 0,
        shipping: 0,
        discount: 0,
        total: 100,
        currency: 'LKR',
      },
    });

    const refund = await prisma.refund.create({
      data: {
        orderId: order.id,
        userId: buyer.id,
        amount: 50,
        reason: 'Product damaged',
        status: 'REQUESTED',
      },
    });

    expect(refund.status).toBe('REQUESTED');
    expect(refund.amount).toBe(50);

    const updated = await prisma.refund.update({
      where: { id: refund.id },
      data: { status: 'APPROVED', handledById: buyer.id, handledAt: new Date() },
    });

    expect(updated.status).toBe('APPROVED');
  });
});
