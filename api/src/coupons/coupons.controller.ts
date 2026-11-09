import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CouponsService } from './coupons.service';

@Controller('coupons')
export class CouponsController {
  constructor(private coupons: CouponsService) {}

  @Get()
  async list() {
    return this.coupons.list();
  }

  @Get('validate/:code')
  async validate(@Param('code') code: string) {
    return this.coupons.validate(code);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async create(@Body() body: any) {
    return this.coupons.create(body);
  }
}
