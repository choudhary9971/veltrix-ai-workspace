import { ForbiddenException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WorkspaceRole } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

type RequestUser = {
  id: string;
  email: string;
  name?: string | null;
  workspaceId: string;
};

@Injectable()
export class WorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async listMembers(user: RequestUser) {
    await this.assertMembership(user.id, user.workspaceId);

    const members = await this.prisma.workspaceMember.findMany({
      where: {
        workspaceId: user.workspaceId,
      },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return members
      .sort((first, second) => {
        const roleOrder = {
          [WorkspaceRole.OWNER]: 0,
          [WorkspaceRole.ADMIN]: 1,
          [WorkspaceRole.MEMBER]: 2,
        };

        return (
          roleOrder[first.role] - roleOrder[second.role] ||
          first.createdAt.getTime() - second.createdAt.getTime()
        );
      })
      .map((member) => ({
        membershipId: member.id,
        id: member.user.id,
        name: member.user.name,
        email: member.user.email,
        avatar: member.user.avatar,
        role: member.role,
        joinedAt: member.createdAt,
      }));
  }

  async switchWorkspace(user: RequestUser, workspaceId: string) {
    return this.createWorkspaceSession(user.id, workspaceId);
  }

  async createWorkspaceSession(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
      include: {
        user: true,
        workspace: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException('Workspace access is not available');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: membership.userId,
      email: membership.user.email,
      name: membership.user.name,
      workspaceId: membership.workspaceId,
    });

    return {
      access_token: accessToken,
      user: {
        id: membership.user.id,
        email: membership.user.email,
        name: membership.user.name,
        avatar: membership.user.avatar,
        role: membership.role,
        createdAt: membership.user.createdAt,
        updatedAt: membership.user.updatedAt,
      },
      workspace: {
        id: membership.workspace.id,
        name: membership.workspace.name,
      },
    };
  }

  private async assertMembership(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('Workspace access is not available');
    }

    return membership;
  }
}
