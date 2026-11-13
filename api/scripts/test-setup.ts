import { beforeAll, afterAll, beforeEach } from '@jest/globals';
import { PrismaService } from '../src/common/prisma/prisma.service';

const prisma = new PrismaService();

beforeAll(async () => {
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  // Clean up test data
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

