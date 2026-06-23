import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

import { SocketAuthService } from '../auth/socket-auth.service';
import { ChatService, type RealtimeUser } from './chat.service';
import { TypingDto } from './dto/typing.dto';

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
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly chatService: ChatService,
    private readonly socketAuthService: SocketAuthService,
  ) {}

  async handleConnection(socket: Socket) {
    const user = await this.socketAuthService.authenticate(socket);

    if (!user) {
      this.logger.warn(`Rejected unauthenticated socket: ${socket.id}`);
      socket.disconnect(true);
      return;
    }

    const realtimeUser = this.toRealtimeUser(user, socket.id);

    this.chatService.trackConnection(realtimeUser);
    void socket.join(this.userRoom(user.workspaceId, user.id));
    void socket.join(this.workspaceRoom(user.workspaceId));

    this.broadcastOnlineUsers(user.workspaceId);

    this.logger.log(`Socket connected: ${socket.id}`);
  }

  handleDisconnect(socket: Socket) {
    const user = this.chatService.removeConnection(socket.id);

    if (user) {
      this.broadcastOnlineUsers(user.workspaceId);
    }

    this.logger.log(`Socket disconnected: ${socket.id}`);
  }

  @SubscribeMessage('join')
  async handleJoin(@ConnectedSocket() socket: Socket) {
    const user = await this.getAuthenticatedUser(socket);

    if (!user) {
      return {
        error: 'Unauthorized socket',
      };
    }

    this.broadcastOnlineUsers(user.workspaceId);

    return {
      onlineUsers: this.chatService.getOnlineUsers(user.workspaceId),
    };
  }

  @SubscribeMessage('typing-start')
  async handleTypingStart(
    @MessageBody() payload: TypingDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const user = await this.getAuthenticatedUser(socket);

    if (
      !user ||
      !(await this.canReachReceiver(payload.receiverId, user.workspaceId))
    ) {
      return {
        error: 'Unauthorized socket',
      };
    }

    this.server
      .to(this.userRoom(user.workspaceId, payload.receiverId))
      .emit('typing-start', {
        ...payload,
        userId: user.id,
        name: user.name ?? user.email,
      });
  }

  @SubscribeMessage('typing-stop')
  async handleTypingStop(
    @MessageBody() payload: TypingDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const user = await this.getAuthenticatedUser(socket);

    if (
      !user ||
      !(await this.canReachReceiver(payload.receiverId, user.workspaceId))
    ) {
      return {
        error: 'Unauthorized socket',
      };
    }

    this.server
      .to(this.userRoom(user.workspaceId, payload.receiverId))
      .emit('typing-stop', {
        ...payload,
        userId: user.id,
        name: user.name ?? user.email,
      });
  }

  private broadcastOnlineUsers(workspaceId: string) {
    this.server
      .to(this.workspaceRoom(workspaceId))
      .emit('online-users', this.chatService.getOnlineUsers(workspaceId));
  }

  private async getAuthenticatedUser(
    socket: Socket,
  ): Promise<RealtimeUser | null> {
    const trackedUser = this.chatService.getUserBySocket(socket.id);

    if (trackedUser) {
      return trackedUser;
    }

    const user = await this.socketAuthService.authenticate(socket);

    if (!user) {
      socket.disconnect(true);
      return null;
    }

    const realtimeUser = this.toRealtimeUser(user, socket.id);

    this.chatService.trackConnection(realtimeUser);
    void socket.join(this.userRoom(user.workspaceId, user.id));
    void socket.join(this.workspaceRoom(user.workspaceId));

    return realtimeUser;
  }

  private canReachReceiver(receiverId: string, workspaceId: string) {
    return this.socketAuthService.isWorkspaceMember(receiverId, workspaceId);
  }

  private toRealtimeUser(
    user: {
      id: string;
      email: string;
      name: string | null;
      workspaceId: string;
    },
    socketId: string,
  ): RealtimeUser {
    return {
      id: user.id,
      workspaceId: user.workspaceId,
      email: user.email,
      name: user.name ?? user.email,
      socketId,
      connectedAt: new Date().toISOString(),
    };
  }

  private userRoom(workspaceId: string, userId: string) {
    return `workspace:${workspaceId}:user:${userId}`;
  }

  private workspaceRoom(workspaceId: string) {
    return `workspace:${workspaceId}`;
  }
}
