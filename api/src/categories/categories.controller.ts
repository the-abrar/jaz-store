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
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CategoriesService } from './categories.service';

@Controller('categories')
export class CategoriesController {
  constructor(private categories: CategoriesService) {}

  @Get()
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async list(@Query('slug') slug?: string) {
    if (slug) {
      return this.categories.findBySlug(slug);
    }
    return this.categories.list();
  }

  @Get('slug/:slug')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async findBySlug(@Param('slug') slug: string) {
    return this.categories.findBySlug(slug);
  }

  @Get(':id')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
  async findById(@Param('id') id: string) {
    return this.categories.findById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async create(@Body() body: any) {
    return this.categories.create(body);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async update(@Param('id') id: string, @Body() body: any) {
    return this.categories.update(id, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async remove(@Param('id') id: string) {
    return this.categories.remove(id);
  }
}
