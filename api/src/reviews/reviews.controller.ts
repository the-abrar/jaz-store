import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { ReviewsService } from './reviews.service';

interface ReviewImageInput {
  url: string;
  alt?: string;
  sortOrder?: number;
}

@Controller('reviews')
export class ReviewsController {
  constructor(private reviews: ReviewsService) {}

  @Get('product/:productId')
  async listByProduct(
    @Param('productId') productId: string,
    @Query() query: { page?: string; limit?: string; sort?: string },
  ) {
    return this.reviews.listByProduct(productId, {
      page: query.page ? Number(query.page) : undefined,
      limit: query.limit ? Number(query.limit) : undefined,
      sort: query.sort,
    });
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @User() user: any,
    @Body()
    body: {
      productId: string;
      rating: number;
      title?: string;
      comment?: string;
      images?: ReviewImageInput[];
    },
  ) {
    return this.reviews.create(user.sub, body.productId, body);
  }

  @Post(':id/reply')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER)
  async reply(@User() user: any, @Param('id') reviewId: string, @Body() body: { reply: string }) {
    return this.reviews.reply(reviewId, user.sub, body.reply);
  }

  @Patch(':id/hide')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async hide(@Param('id') reviewId: string, @User() user: any) {
    return this.reviews.hide(reviewId, user.sub);
  }

  @Post(':id/helpful')
  @UseGuards(JwtAuthGuard)
  async helpful(@User() user: any, @Param('id') reviewId: string) {
    return this.reviews.voteHelpful(reviewId, user.sub);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async delete(@User() user: any, @Param('id') reviewId: string) {
    return this.reviews.delete(reviewId, user.sub, user.role);
  }
}
