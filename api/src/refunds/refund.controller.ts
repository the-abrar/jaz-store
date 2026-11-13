import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Public, Roles } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CreateRefundDto, ReviewRefundDto } from './dto/refund.dto';
import { RefundService } from './refund.service';

@Controller('refunds')
export class RefundController {
  constructor(private refunds: RefundService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@User() user: any, @Body() dto: CreateRefundDto) {
    const refund = await this.refunds.create(user.sub, dto);
    await this.refunds.notifyRefundRequested(refund.id);
    return refund;
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async list() {
    return this.refunds.list();
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  async review(@Param('id') id: string, @Body() dto: ReviewRefundDto, @User() user: any) {
    return this.refunds.review(id, dto, user.sub);
  }
}
