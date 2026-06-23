import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

import { SocketAuthService } from '../auth/socket-auth.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationsService } from './notifications.service';

const corsOrigins = process.env.CORS_ORIGIN?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean) ?? [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3100',
];

@WebSocketGateway({
  cors: {
    origin: corsOrigins,
    credentials: true,
  },
})
export class NotificationsGateway {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly socketAuthService: SocketAuthService,
  ) {}

  @SubscribeMessage('send-notification')
  async sendNotification(
    @MessageBody() payload: CreateNotificationDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const user = await this.socketAuthService.authenticate(socket);

    if (!user) {
      socket.disconnect(true);
      return {
        error: 'Unauthorized socket',
      };
    }

    if (
      payload.recipientId &&
      !(await this.socketAuthService.isWorkspaceMember(
        payload.recipientId,
        user.workspaceId,
      ))
    ) {
      return {
        error: 'Recipient is not in this workspace',
      };
    }

    const notification = await this.notificationsService.create(
      payload,
      user.workspaceId,
    );
    const targetRoom = payload.recipientId
      ? this.userRoom(user.workspaceId, payload.recipientId)
      : this.workspaceRoom(user.workspaceId);

    this.server.to(targetRoom).emit('notification', notification);

    if (payload.recipientId) {
      this.server.to(targetRoom).emit('unread-notification-count', {
        count: await this.notificationsService.unreadCount(
          payload.recipientId,
          user.workspaceId,
        ),
      });
    }

    return notification;
  }

  @SubscribeMessage('mark-notifications-read')
  async markNotificationsRead(@ConnectedSocket() socket: Socket) {
    const user = await this.socketAuthService.authenticate(socket);

    if (!user) {
      socket.disconnect(true);
      return {
        error: 'Unauthorized socket',
      };
    }

    const result = await this.notificationsService.markAllRead(
      user.id,
      user.workspaceId,
    );

    socket.emit('unread-notification-count', {
      count: result.unreadCount,
    });

    return result;
  }

  private userRoom(workspaceId: string, userId: string) {
    return `workspace:${workspaceId}:user:${userId}`;
  }

  private workspaceRoom(workspaceId: string) {
    return `workspace:${workspaceId}`;
  }
}
