import { Injectable } from '@nestjs/common';
import { NotificationType } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

import { CreateNotificationDto } from './dto/create-notification.dto';

export type RealtimeNotification = {
  id: string;
  title: string;
  description: string;
  type: 'Task' | 'Message' | 'Mention' | 'System';
  workspaceId: string;
  recipientId?: string;
  createdAt: string;
  read: boolean;
};

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNotificationDto, workspaceId: string) {
    const notification = await this.prisma.notification.create({
      data: {
        title: dto.title,
        description: dto.description,
        type: this.toPrismaType(dto.type),
        workspaceId,
        recipientId: dto.recipientId,
      },
    });

    return this.toRealtimeNotification(notification);
  }

  async list(recipientId: string, workspaceId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: {
        workspaceId,
        OR: [{ recipientId: null }, { recipientId }],
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return notifications.map((notification) =>
      this.toRealtimeNotification(notification),
    );
  }

  async listWorkspace(workspaceId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: {
        workspaceId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 500,
    });

    return notifications.map((notification) =>
      this.toRealtimeNotification(notification),
    );
  }

  async unreadCount(recipientId: string, workspaceId: string) {
    return this.prisma.notification.count({
      where: {
        workspaceId,
        read: false,
        OR: [{ recipientId: null }, { recipientId }],
      },
    });
  }

  async markAllRead(recipientId: string, workspaceId: string) {
    await this.prisma.notification.updateMany({
      where: {
        workspaceId,
        OR: [{ recipientId: null }, { recipientId }],
      },
      data: {
        read: true,
      },
    });

    return {
      unreadCount: await this.unreadCount(recipientId, workspaceId),
    };
  }

  private toPrismaType(type: RealtimeNotification['type']) {
    const typeMap = {
      Task: NotificationType.TASK,
      Message: NotificationType.MESSAGE,
      Mention: NotificationType.MENTION,
      System: NotificationType.SYSTEM,
    };

    return typeMap[type];
  }

  private toRealtimeType(type: NotificationType): RealtimeNotification['type'] {
    const typeMap = {
      [NotificationType.TASK]: 'Task',
      [NotificationType.MESSAGE]: 'Message',
      [NotificationType.MENTION]: 'Mention',
      [NotificationType.SYSTEM]: 'System',
    } as const;

    return typeMap[type];
  }

  private toRealtimeNotification(notification: {
    id: string;
    title: string;
    description: string;
    type: NotificationType;
    workspaceId: string;
    recipientId: string | null;
    createdAt: Date;
    read: boolean;
  }): RealtimeNotification {
    return {
      id: notification.id,
      title: notification.title,
      description: notification.description,
      type: this.toRealtimeType(notification.type),
      workspaceId: notification.workspaceId,
      recipientId: notification.recipientId ?? undefined,
      createdAt: notification.createdAt.toISOString(),
      read: notification.read,
    };
  }
}
