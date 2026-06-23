import { Controller, Get, Patch, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { NotificationsService } from './notifications.service';

type RequestUser = {
  id: string;
  workspaceId: string;
};

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.notificationsService.list(user.id, user.workspaceId);
  }

  @Get('unread-count')
  async unreadCount(@CurrentUser() user: RequestUser) {
    return {
      count: await this.notificationsService.unreadCount(
        user.id,
        user.workspaceId,
      ),
    };
  }

  @Patch('read')
  markAllRead(@CurrentUser() user: RequestUser) {
    return this.notificationsService.markAllRead(user.id, user.workspaceId);
  }
}
