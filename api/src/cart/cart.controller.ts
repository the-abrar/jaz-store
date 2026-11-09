import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CartService } from './cart.service';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private cart: CartService) {}

  @Get()
  async get(@User() user: any) {
    return this.cart.get(user.sub);
  }

  @Post('items')
  async addItem(@User() user: any, @Body() body: { productId: string; quantity?: number }) {
    return this.cart.addItem(user.sub, body.productId, body.quantity ?? 1);
  }

  @Patch('items/:id')
  async updateItem(@User() user: any, @Param('id') id: string, @Body() body: { quantity: number }) {
    return this.cart.updateItem(user.sub, id, body.quantity);
  }

  @Delete('items/:id')
  async removeItem(@User() user: any, @Param('id') id: string) {
    return this.cart.removeItem(user.sub, id);
  }

  @Delete()
  async clear(@User() user: any) {
    return this.cart.clear(user.sub);
  }
}
