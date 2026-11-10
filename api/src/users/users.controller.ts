import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private users: UsersService) {}

  @Get('me')
  async me(@User() user: any) {
    return this.users.me(user.sub);
  }

  @Patch('me')
  async updateMe(@User() user: any, @Body() body: { name?: string; avatar?: string }) {
    return this.users.updateMe(user.sub, body);
  }

  @Get()
  @Roles(Role.ADMIN)
  async list() {
    return this.users.list();
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  async findById(@Param('id') id: string) {
    return this.users.findById(id);
  }

  @Patch(':id/role')
  @Roles(Role.ADMIN)
  async setRole(@Param('id') id: string, @Body() body: { role: Role }) {
    return this.users.setRole(id, body.role);
  }

  @Patch(':id/ban')
  @Roles(Role.ADMIN)
  async ban(@Param('id') id: string, @User() user: any) {
    return this.users.ban(id, user.sub);
  }

  @Patch(':id/unban')
  @Roles(Role.ADMIN)
  async unban(@Param('id') id: string, @User() user: any) {
    return this.users.unban(id, user.sub);
  }
}
