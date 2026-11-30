import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Public, Roles } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private products: ProductsService) {}

  @Get('suggest')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async suggest(@Query('q') q: string) {
    return this.products.suggest(q);
  }

  @Get()
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async list(@Query() query: any) {
    return this.products.list({
      seller: query.seller,
      category: query.category,
      search: query.search,
      featured: query.featured === 'true',
      inStock: query.inStock === 'true',
      minPrice: query.minPrice ? Number(query.minPrice) : undefined,
      maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
      sort: query.sort,
      page: Number(query.page) || 1,
      limit: Number(query.limit) || 20,
    });
  }

  @Get('slug/:slug')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async findBySlug(@Param('slug') slug: string) {
    return this.products.findBySlug(slug);
  }

  @Get('related/:slug')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async related(@Param('slug') slug: string, @Query('limit') limit?: string) {
    return this.products.related(slug, Number(limit) || 8);
  }

  @Get('seller/:sellerSlug')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async bySeller(@Param('sellerSlug') sellerSlug: string, @Query('limit') limit?: string) {
    return this.products.bySeller(sellerSlug, Number(limit) || 4);
  }

  @Get(':id')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async findById(@Param('id') id: string) {
    return this.products.findById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async create(@Body() body: any, @User() user: any) {
    return this.products.create(body, user.sub);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(@Param('id') id: string, @Body() body: any, @User() user: any) {
    return this.products.update(id, body, user.sub, user.role);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @User() user: any) {
    return this.products.remove(id, user.sub, user.role);
  }
}
