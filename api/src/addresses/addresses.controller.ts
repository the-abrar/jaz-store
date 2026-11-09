import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { AddressesService } from './addresses.service';

@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  constructor(private addresses: AddressesService) {}

  @Get()
  async list(@User() user: any) {
    return this.addresses.list(user.sub);
  }

  @Post()
  async create(@User() user: any, @Body() body: any) {
    return this.addresses.create(user.sub, body);
  }

  @Patch(':id')
  async update(@User() user: any, @Param('id') id: string, @Body() body: any) {
    return this.addresses.update(user.sub, id, body);
  }

  @Delete(':id')
  async remove(@User() user: any, @Param('id') id: string) {
    return this.addresses.remove(user.sub, id);
  }
}
