import { ForbiddenException, Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateMessageDto } from './dto/create-message.dto';

type UserPayload = {
  id: string;
  workspaceId: string;
  email?: string;
};

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async createMessage(user: UserPayload, dto: CreateMessageDto) {
    if (user.id === dto.receiverId) {
      throw new ForbiddenException('Cannot message yourself');
    }

    await this.assertWorkspaceMember(dto.receiverId, user.workspaceId);

    return this.prisma.message.create({
      data: {
        content: dto.content.trim(),
        senderId: user.id,
        receiverId: dto.receiverId,
        workspaceId: user.workspaceId,
      },
      include: this.messageInclude,
    });
  }

  async getConversation(user: UserPayload, otherUserId: string) {
    await this.assertWorkspaceMember(otherUserId, user.workspaceId);

    const messages = await this.prisma.message.findMany({
      where: {
        workspaceId: user.workspaceId,
        OR: [
          {
            senderId: user.id,
            receiverId: otherUserId,
          },
          {
            senderId: otherUserId,
            receiverId: user.id,
          },
        ],
      },
      orderBy: {
        createdAt: 'asc',
      },
      include: this.messageInclude,
    });

    await this.markConversationRead(user.id, otherUserId, user.workspaceId);

    return messages;
  }

  async markConversationRead(
    userId: string,
    otherUserId: string,
    workspaceId: string,
  ) {
    await this.assertWorkspaceMember(otherUserId, workspaceId);

    return this.prisma.message.updateMany({
      where: {
        workspaceId,
        senderId: otherUserId,
        receiverId: userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });
  }

  async getUnreadCounts(userId: string, workspaceId: string) {
    const rows = await this.prisma.message.groupBy({
      by: ['senderId'],
      where: {
        workspaceId,
        receiverId: userId,
        isRead: false,
      },
      _count: {
        _all: true,
      },
    });

    return rows.reduce<Record<string, number>>((acc, row) => {
      acc[row.senderId] = row._count._all;
      return acc;
    }, {});
  }

  private async assertWorkspaceMember(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException('User is not in this workspace');
    }
  }

  private readonly messageInclude = {
    sender: {
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
      },
    },
    receiver: {
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
      },
    },
  };
}
