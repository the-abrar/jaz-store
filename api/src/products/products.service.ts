import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { publicCache } from '../common/cache';
import { PrismaService } from '../common/prisma/prisma.service';

interface ProductInput {
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number;
  comparePrice?: number;
  stock: number;
  sku: string;
  categoryId: string;
  isActive?: boolean;
  isFeatured?: boolean;
}

type SortOrder = 'newest' | 'priceAsc' | 'priceDesc';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async suggest(q: string) {
    if (!q || q.trim().length < 1) return { products: [], categories: [] };
    const like = `%${q.trim()}%`;
    const [products, categories] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where: {
          isActive: true,
          seller: { sellerProfile: { status: 'APPROVED' } },
          OR: [
            { name: { contains: q.trim(), mode: 'insensitive' } },
            { description: { contains: q.trim(), mode: 'insensitive' } },
          ],
        },
        take: 3,
        select: { id: true, name: true, slug: true, price: true },
      }),
      this.prisma.category.findMany({
        where: { name: { contains: q.trim(), mode: 'insensitive' } },
        take: 3,
        select: { id: true, name: true, slug: true },
      }),
    ]);
    return { products, categories };
  }

  async list(filters: {
    seller?: string;
    category?: string;
    search?: string;
    featured?: boolean;
    inStock?: boolean;
    minPrice?: number;
    maxPrice?: number;
    sort?: SortOrder;
    page?: number;
    limit?: number;
    minRating?: number;
  }) {
    const where: any = { isActive: true };
    if (filters.seller) where.sellerId = filters.seller;
    if (filters.category) where.categoryId = filters.category;
    if (filters.minRating !== undefined) where.averageRating = { gte: filters.minRating };
    if (filters.inStock) where.stock = { gt: 0 };
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.price = {};
      if (filters.minPrice !== undefined) where.price.gte = filters.minPrice;
      if (filters.maxPrice !== undefined) where.price.lte = filters.maxPrice;
    }
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    if (filters.featured) where.isFeatured = true;

    // Hide suspended sellers' products
    where.seller = {
      sellerProfile: {
        status: 'APPROVED',
      },
    };

    const page = Math.max(filters.page ?? 1, 1);
    const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100);
    const skip = (page - 1) * limit;

    // Cache public featured products (homepage hero) for a short TTL.
    if (
      filters.featured === true &&
      !filters.category &&
      !filters.search &&
      !filters.inStock &&
      filters.minPrice === undefined &&
      filters.maxPrice === undefined &&
      !filters.sort &&
      page === 1
    ) {
      const cached = publicCache.get('products:featured');
      if (cached) return cached;
    }

    let orderBy: any = { createdAt: 'desc' };
    if (filters.sort === 'priceAsc') orderBy = { price: 'asc' };
    else if (filters.sort === 'priceDesc') orderBy = { price: 'desc' };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: {
          category: true,
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { orderBy: { sortOrder: 'asc' } },
          bulkOffers: { orderBy: { sortOrder: 'asc' } },
          seller: {
            select: {
              id: true,
              name: true,
              sellerProfile: {
                select: { storeName: true, slug: true, status: true },
              },
            },
          },
        },
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.product.count({ where }),
    ]);

    const result = { items, total, page, limit, pages: Math.ceil(total / limit) };

    if (
      filters.featured === true &&
      !filters.category &&
      !filters.search &&
      !filters.inStock &&
      filters.minPrice === undefined &&
      filters.maxPrice === undefined &&
      !filters.sort &&
      page === 1
    ) {
      publicCache.set('products:featured', result);
    }

    return result;
  }

  async findById(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { sortOrder: 'asc' } },
        bulkOffers: { orderBy: { sortOrder: 'asc' } },
        reviews: { where: { isApproved: true } },
        seller: {
          select: {
            id: true,
            name: true,
            sellerProfile: {
              select: { storeName: true, slug: true, status: true },
            },
          },
        },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    // Hide products from non-approved sellers
    if (product.seller.sellerProfile?.status !== 'APPROVED') {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { sortOrder: 'asc' } },
        bulkOffers: { orderBy: { sortOrder: 'asc' } },
        reviews: { where: { isApproved: true } },
        seller: {
          select: {
            id: true,
            name: true,
            sellerProfile: {
              select: { storeName: true, slug: true, status: true },
            },
          },
        },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.seller.sellerProfile?.status !== 'APPROVED') {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async create(data: ProductInput, sellerId: string) {
    const profile = await this.prisma.sellerProfile.findUnique({
      where: { userId: sellerId },
    });
    if (!profile || profile.status !== 'APPROVED') {
      throw new ForbiddenException('Seller application not approved');
    }
    return this.prisma.product.create({ data: { ...data, sellerId } });
  }

  async update(id: string, data: Partial<ProductInput>, userId: string, role: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    if (role !== Role.ADMIN && product.sellerId !== userId) {
      throw new ForbiddenException('Not your product');
    }
    return this.prisma.product.update({ where: { id }, data });
  }

  async remove(id: string, userId: string, role: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    if (role !== Role.ADMIN && product.sellerId !== userId) {
      throw new ForbiddenException('Not your product');
    }
    return this.prisma.product.update({ where: { id }, data: { isActive: false } });
  }

  async related(slug: string, limit: number) {
    const current = await this.prisma.product.findUnique({
      where: { slug },
      select: { id: true, categoryId: true, sellerId: true },
    });
    if (!current) return { items: [], total: 0, page: 1, limit, pages: 0 };

    // Same category, excluding current.
    let items = await this.prisma.product.findMany({
      where: {
        id: { not: current.id },
        isActive: true,
        categoryId: current.categoryId,
        seller: { sellerProfile: { status: 'APPROVED' } },
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        seller: {
          select: {
            id: true,
            name: true,
            sellerProfile: { select: { storeName: true, slug: true } },
          },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    // Fallback to featured/popular if category is small.
    if (items.length < limit) {
      const more = await this.prisma.product.findMany({
        where: {
          id: { not: current.id },
          isActive: true,
          seller: { sellerProfile: { status: 'APPROVED' } },
        },
        include: {
          category: true,
          images: { orderBy: { sortOrder: 'asc' } },
          seller: {
            select: {
              id: true,
              name: true,
              sellerProfile: { select: { storeName: true, slug: true } },
            },
          },
        },
        take: limit - items.length,
        orderBy: { isFeatured: 'desc', createdAt: 'desc' },
      });
      items = [...items, ...more];
    }

    return { items, total: items.length, page: 1, limit, pages: 1 };
  }

  async bySeller(sellerSlug: string, limit: number) {
    const items = await this.prisma.product.findMany({
      where: {
        isActive: true,
        seller: {
          sellerProfile: { slug: sellerSlug, status: 'APPROVED' },
        },
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        seller: {
          select: {
            id: true,
            name: true,
            sellerProfile: { select: { storeName: true, slug: true } },
          },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
    return { items, total: items.length, page: 1, limit, pages: 1 };
  }
}
