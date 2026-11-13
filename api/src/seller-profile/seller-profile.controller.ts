import {
  BadRequestException,
  Body,
  Controller,
  Get,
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
import { ApplySellerDto, SellerReviewDto, UpdateSellerProfileDto } from './dto/seller-profile.dto';
import { SellerProfileService } from './seller-profile.service';

@Controller('seller-profile')
export class SellerProfileController {
  constructor(private sellerProfile: SellerProfileService) {}

  @Post('apply')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async apply(@User() user: any, @Body() dto: ApplySellerDto) {
    return this.sellerProfile.apply(user.sub, dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async getMe(@User() user: any) {
    return this.sellerProfile.getProfile(user.sub);
  }

  @Get('can-sell')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async canSell(@User() user: any) {
    return this.sellerProfile.checkCanSell(user.sub);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async updateMe(@User() user: any, @Body() dto: UpdateSellerProfileDto) {
    return this.sellerProfile.updateProfile(user.sub, dto);
  }

  @Get('slug/:slug')
  @Public()
  async getBySlug(@Param('slug') slug: string) {
    return this.sellerProfile.getProfileBySlug(slug);
  }

  @Get('products')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async getMyProducts(@User() user: any) {
    // FIXED: Check for approved seller profile before returning products
    const profile = await this.sellerProfile.getProfile(user.sub);
    if (!profile || profile.status !== 'APPROVED') {
      throw new BadRequestException('Seller profile must be approved to access products');
    }
    return this.sellerProfile.getProductsBySeller(user.sub);
  }

  @Get('earnings')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async getEarnings(
    @User() user: any,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.sellerProfile.getEarnings(user.sub, dateFrom, dateTo);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async getAll() {
    return this.sellerProfile.getAll();
  }

  @Patch(':id/review')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async review(@Param('id') id: string, @Body() dto: SellerReviewDto, @User() user: any) {
    return this.sellerProfile.review(id, dto, user.sub);
  }
}
