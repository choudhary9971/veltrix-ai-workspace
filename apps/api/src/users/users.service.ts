import { Injectable } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

type UserIdentity = {
  id: string;
  email: string;
  name: string | null;
};

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: {
        email,
      },
    });
  }

  async createUser(data: { name: string; email: string; password: string }) {
    return this.prisma.user.create({
      data,
    });
  }

  async createUserWithWorkspace(data: {
    name: string;
    email: string;
    password: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data,
      });
      const workspace = await tx.workspace.create({
        data: {
          name: this.defaultWorkspaceName(user),
          ownerId: user.id,
        },
      });
      const membership = await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: user.id,
          role: WorkspaceRole.OWNER,
        },
      });

      return {
        user,
        workspace,
        membership,
      };
    });
  }

  async ensureDefaultWorkspaceForUser(user: UserIdentity) {
    const ownedMembership = await this.prisma.workspaceMember.findFirst({
      where: {
        userId: user.id,
        role: WorkspaceRole.OWNER,
        workspace: {
          ownerId: user.id,
        },
      },
      orderBy: {
        workspace: {
          createdAt: 'desc',
        },
      },
      include: {
        workspace: true,
      },
    });

    if (ownedMembership) {
      return {
        workspace: ownedMembership.workspace,
        membership: ownedMembership,
      };
    }

    const existingMembership = await this.prisma.workspaceMember.findFirst({
      where: {
        userId: user.id,
      },
      orderBy: {
        createdAt: 'asc',
      },
      include: {
        workspace: true,
      },
    });

    if (existingMembership) {
      return {
        workspace: existingMembership.workspace,
        membership: existingMembership,
      };
    }

    const workspace = await this.prisma.workspace.create({
      data: {
        name: this.defaultWorkspaceName(user),
        ownerId: user.id,
      },
    });
    const membership = await this.prisma.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        role: WorkspaceRole.OWNER,
      },
    });

    return {
      workspace,
      membership,
    };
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

  async findTeamMembers(currentUserId: string, workspaceId: string) {
    const members = await this.prisma.workspaceMember.findMany({
      where: {
        workspaceId,
        userId: {
          not: currentUserId,
        },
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

    return members.map((member) => this.toMemberResponse(member));
  }

  async findWorkspaceMembers(workspaceId: string) {
    const members = await this.prisma.workspaceMember.findMany({
      where: {
        workspaceId,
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
      .map((member) => this.toMemberResponse(member));
  }

  private defaultWorkspaceName(user: Pick<UserIdentity, 'email' | 'name'>) {
    return `${user.name?.trim() || user.email} Workspace`;
  }

  private toMemberResponse(member: {
    id: string;
    role: WorkspaceRole;
    createdAt: Date;
    user: {
      id: string;
      name: string | null;
      email: string;
      avatar: string | null;
    };
  }) {
    return {
      membershipId: member.id,
      id: member.user.id,
      name: member.user.name,
      email: member.user.email,
      avatar: member.user.avatar,
      role: member.role,
      joinedAt: member.createdAt,
    };
  }
}
