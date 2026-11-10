import { Body, Controller, Delete, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Get()
  async list(@User() user: any) {
    return this.orders.list(user.sub, user.role);
  }

  @Get(':id')
  async findById(@User() user: any, @Param('id') id: string) {
    return this.orders.findById(id, user.sub, user.role);
  }

  @Delete(':id')
  async cancel(@User() user: any, @Param('id') id: string) {
    return this.orders.cancel(id, user.sub, user.role);
  }

  @Patch('items/:id/fulfillment')
  async updateFulfillment(
    @User() user: any,
    @Param('id') id: string,
    @Body() body: { fulfillmentStatus: string; trackingNumber?: string },
  ) {
    return this.orders.updateFulfillment(id, user.sub, body);
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  async updateOrderStatus(
    @Param('id') id: string,
    @User() user: any,
    @Body() body: { status: string },
  ) {
    return this.orders.updateOrderStatus(id, user.sub, body);
  }
}
