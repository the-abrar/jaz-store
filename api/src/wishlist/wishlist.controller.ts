import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private wishlist: WishlistService) {}

  @Get()
  async get(@User() user: any) {
    return this.wishlist.get(user.sub);
  }

  @Post('items/:productId')
  async addItem(@User() user: any, @Param('productId') productId: string) {
    return this.wishlist.addItem(user.sub, productId);
  }

  @Delete('items/:productId')
  async removeItem(@User() user: any, @Param('productId') productId: string) {
    return this.wishlist.removeItem(user.sub, productId);
  }

  @Get('check/:productId')
  async check(@User() user: any, @Param('productId') productId: string) {
    const inWishlist = await this.wishlist.isInWishlist(user.sub, productId);
    return { inWishlist };
  }
}
