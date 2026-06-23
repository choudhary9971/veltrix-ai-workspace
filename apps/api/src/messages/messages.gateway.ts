import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

import { SocketAuthService } from '../auth/socket-auth.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { MessagesService } from './messages.service';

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
export class MessagesGateway {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(MessagesGateway.name);

  constructor(
    private readonly messagesService: MessagesService,
    private readonly socketAuthService: SocketAuthService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @SubscribeMessage('send-message')
  async handleMessage(
    @MessageBody() payload: CreateMessageDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const user = await this.getUserFromSocket(socket);

    if (!user) {
      return {
        error: 'Unauthorized socket',
      };
    }

    const message = await this.messagesService.createMessage(user, payload);
    const unreadCounts = await this.messagesService.getUnreadCounts(
      payload.receiverId,
      user.workspaceId,
    );

    const notification = await this.notificationsService.create(
      {
        title: `New message from ${message.sender.name ?? message.sender.email}`,
        description: message.content,
        type: 'Message',
        recipientId: payload.receiverId,
      },
      user.workspaceId,
    );

    this.server
      .to(this.userRoom(user.workspaceId, user.id))
      .emit('receive-message', message);
    this.server
      .to(this.userRoom(user.workspaceId, payload.receiverId))
      .emit('receive-message', message);
    this.server
      .to(this.userRoom(user.workspaceId, payload.receiverId))
      .emit('message-unread-counts', {
        counts: unreadCounts,
      });
    this.server
      .to(this.userRoom(user.workspaceId, payload.receiverId))
      .emit('notification', notification);

    return message;
  }

  @SubscribeMessage('mark-read')
  async handleMarkRead(
    @MessageBody() payload: { userId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const user = await this.getUserFromSocket(socket);

    if (!user) {
      return {
        error: 'Unauthorized socket',
      };
    }

    await this.messagesService.markConversationRead(
      user.id,
      payload.userId,
      user.workspaceId,
    );
    const unreadCounts = await this.messagesService.getUnreadCounts(
      user.id,
      user.workspaceId,
    );

    socket.emit('message-unread-counts', {
      counts: unreadCounts,
    });

    return {
      unreadCounts,
    };
  }

  private async getUserFromSocket(socket: Socket) {
    const user = await this.socketAuthService.authenticate(socket);

    if (!user) {
      this.logger.warn(`Rejected unauthorized message socket: ${socket.id}`);
      socket.disconnect(true);
      return null;
    }

    void socket.join(this.userRoom(user.workspaceId, user.id));
    void socket.join(this.workspaceRoom(user.workspaceId));

    return user;
  }

  private userRoom(workspaceId: string, userId: string) {
    return `workspace:${workspaceId}:user:${userId}`;
  }

  private workspaceRoom(workspaceId: string) {
    return `workspace:${workspaceId}`;
  }
}
