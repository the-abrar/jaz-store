import { Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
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
}
