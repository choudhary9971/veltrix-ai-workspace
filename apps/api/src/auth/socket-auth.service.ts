import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Socket } from 'socket.io';

import { PrismaService } from '../prisma/prisma.service';

type SocketTokenPayload = {
  sub: string;
  email?: string;
  name?: string | null;
  workspaceId?: string;
};

export type AuthenticatedSocketUser = {
  id: string;
  email: string;
  name: string | null;
  workspaceId: string;
  role: string;
};

@Injectable()
export class SocketAuthService {
  private readonly logger = new Logger(SocketAuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async authenticate(socket: Socket): Promise<AuthenticatedSocketUser | null> {
    const token = this.getToken(socket);

    if (!token) {
      return null;
    }

    try {
      const payload =
        await this.jwtService.verifyAsync<SocketTokenPayload>(token);
      const membership = payload.workspaceId
        ? await this.prisma.workspaceMember.findUnique({
            where: {
              workspaceId_userId: {
                workspaceId: payload.workspaceId,
                userId: payload.sub,
              },
            },
            include: {
              user: true,
            },
          })
        : await this.prisma.workspaceMember.findFirst({
            where: {
              userId: payload.sub,
            },
            orderBy: {
              createdAt: 'asc',
            },
            include: {
              user: true,
            },
          });

      if (!membership) {
        return null;
      }

      return {
        id: membership.userId,
        email: membership.user.email,
        name: membership.user.name,
        workspaceId: membership.workspaceId,
        role: membership.role,
      };
    } catch {
      this.logger.warn(`Invalid socket token for ${socket.id}`);
      return null;
    }
  }

  async isWorkspaceMember(userId: string, workspaceId: string) {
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

    return Boolean(membership);
  }

  private getToken(socket: Socket) {
    const auth = socket.handshake.auth as { token?: unknown } | undefined;
    const authToken = auth?.token;

    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken;
    }

    const header = socket.handshake.headers.authorization;

    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice(7);
    }

    return null;
  }
}
