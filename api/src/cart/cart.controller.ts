import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private cart: CartService) {}

  @Get()
  async get(@User() user: any) {
    return this.cart.get(user.sub);
  }

  @Post('items')
  async addItem(@User() user: any, @Body() dto: AddCartItemDto) {
    return this.cart.addItem(user.sub, dto);
  }

  @Patch('items/:id')
  async updateItem(@User() user: any, @Param('id') id: string, @Body() dto: UpdateCartItemDto) {
    return this.cart.updateItem(user.sub, id, dto);
  }

  @Delete('items/:id')
  async removeItem(@User() user: any, @Param('id') id: string) {
    return this.cart.removeItem(user.sub, id);
  }

  @Delete()
  async clear(@User() user: any) {
    return this.cart.clear(user.sub);
  }

  @Post('merge')
  async mergeGuestCart(
    @User() user: any,
    @Body()
    body: {
      items: Array<{
        productId: string;
        variantId?: string;
        variantName?: string;
        variantValue?: string;
        quantity: number;
      }>;
    },
  ) {
    return this.cart.mergeGuestCart(user.sub, body.items);
  }
}
