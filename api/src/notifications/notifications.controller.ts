import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private notifications: NotificationsService) {}

  @Get()
  async list(@User() user: any, @Query() query: { page?: string; limit?: string }) {
    return this.notifications.list(user.sub, {
      page: query.page ? Number(query.page) : undefined,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }

  @Get('unread-count')
  async unreadCount(@User() user: any) {
    return this.notifications.getUnreadCount(user.sub);
  }

  @Patch(':id/read')
  async markRead(@User() user: any, @Param('id') notificationId: string) {
    return this.notifications.markRead(notificationId, user.sub);
  }

  @Patch('read-all')
  async markAllRead(@User() user: any) {
    return this.notifications.markAllRead(user.sub);
  }
}
