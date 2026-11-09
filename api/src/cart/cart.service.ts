import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

interface CartItemInput {
  productId: string;
  variantId?: string;
  variantName?: string;
  variantValue?: string;
  quantity: number;
}

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  private async getOrCreateCart(userId: string) {
    let cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { orderBy: { sortOrder: 'asc' } },
                variants: true,
                bulkOffers: true,
              },
            },
          },
        },
      },
    });
    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { orderBy: { sortOrder: 'asc' } },
                  variants: true,
                  bulkOffers: true,
                },
              },
            },
          },
        },
      });
    }
    return cart;
  }

  async get(userId: string) {
    return this.getOrCreateCart(userId);
  }

  async addItem(userId: string, dto: AddCartItemDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      include: { variants: true, bulkOffers: true },
    });
    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }

    if (dto.variantId) {
      const variant = product.variants.find((v) => v.id === dto.variantId);
      if (!variant) {
        throw new NotFoundException('Variant not found');
      }
      const values = (variant.values as string[]) ?? [];
      if (!dto.variantValue || !values.includes(dto.variantValue)) {
        throw new BadRequestException('Invalid variant value');
      }
    }

    const cart = await this.getOrCreateCart(userId);
    const existing = await this.prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId: dto.productId,
        variantId: dto.variantId ?? null,
      },
    });

    const newQuantity = (existing?.quantity ?? 0) + dto.quantity;
    if (newQuantity > product.stock) {
      throw new BadRequestException(`Not enough stock. Available: ${product.stock}`);
    }

    if (existing) {
      return this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQuantity },
        include: {
          product: {
            include: {
              images: { orderBy: { sortOrder: 'asc' } },
              variants: true,
              bulkOffers: true,
            },
          },
        },
      });
    }

    return this.prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: dto.productId,
        variantId: dto.variantId ?? null,
        variantName: dto.variantName ?? null,
        variantValue: dto.variantValue ?? null,
        quantity: dto.quantity,
      },
      include: {
        product: {
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            variants: true,
            bulkOffers: true,
          },
        },
      },
    });
  }

  async updateItem(userId: string, itemId: string, dto: UpdateCartItemDto) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: { product: true },
    });
    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    if (dto.quantity > item.product.stock) {
      throw new BadRequestException(`Not enough stock. Available: ${item.product.stock}`);
    }

    return this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: dto.quantity },
      include: {
        product: {
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            variants: true,
            bulkOffers: true,
          },
        },
      },
    });
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });
    if (!item) {
      throw new NotFoundException('Cart item not found');
    }
    return this.prisma.cartItem.delete({ where: { id: itemId } });
  }

  async clear(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    return this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  async mergeGuestCart(userId: string, guestItems: CartItemInput[]) {
    const cart = await this.getOrCreateCart(userId);
    const results = [];

    for (const item of guestItems) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
        include: { variants: true },
      });
      if (!product || !product.isActive) continue;

      if (item.variantId) {
        const variant = product.variants.find((v) => v.id === item.variantId);
        if (!variant) continue;
        const values = (variant.values as string[]) ?? [];
        if (!item.variantValue || !values.includes(item.variantValue)) continue;
      }

      const newQuantity = item.quantity;
      if (newQuantity > product.stock) continue;

      const existing = await this.prisma.cartItem.findFirst({
        where: {
          cartId: cart.id,
          productId: item.productId,
          variantId: item.variantId ?? null,
        },
      });

      const combinedQty = (existing?.quantity ?? 0) + newQuantity;
      if (combinedQty > product.stock) continue;

      if (existing) {
        results.push(
          await this.prisma.cartItem.update({
            where: { id: existing.id },
            data: { quantity: combinedQty },
            include: {
              product: {
                include: {
                  images: { orderBy: { sortOrder: 'asc' } },
                  variants: true,
                  bulkOffers: true,
                },
              },
            },
          }),
        );
      } else {
        results.push(
          await this.prisma.cartItem.create({
            data: {
              cartId: cart.id,
              productId: item.productId,
              variantId: item.variantId ?? null,
              variantName: item.variantName ?? null,
              variantValue: item.variantValue ?? null,
              quantity: newQuantity,
            },
            include: {
              product: {
                include: {
                  images: { orderBy: { sortOrder: 'asc' } },
                  variants: true,
                  bulkOffers: true,
                },
              },
            },
          }),
        );
      }
    }

    return results;
  }
}
