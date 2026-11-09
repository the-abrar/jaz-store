import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(private reviews: ReviewsService) {}

  @Get('product/:productId')
  async listByProduct(@Param('productId') productId: string) {
    return this.reviews.listByProduct(productId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @User() user: any,
    @Body() body: { productId: string; rating: number; title?: string; comment?: string },
  ) {
    return this.reviews.create(user.sub, body.productId, body);
  }
}
