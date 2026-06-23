import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InvitationStatus,
  WorkspaceRole,
  type WorkspaceInvitation,
} from '@prisma/client';

import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma/prisma.service';

import { InviteMemberDto } from './dto/invite-member.dto';
import { WorkspaceService } from './workspace.service';

type RequestUser = {
  id: string;
  email: string;
  name?: string | null;
  workspaceId: string;
};

type WorkspaceInvitationWithRelations = WorkspaceInvitation & {
  workspace: {
    id: string;
    name: string;
  };
  invitedBy: {
    id: string;
    name: string | null;
    email: string;
  };
  invitedUser: {
    id: string;
    name: string | null;
    email: string;
  };
};

export type WorkspaceInvitationResponse = {
  id: string;
  email: string;
  role: WorkspaceRole;
  status: InvitationStatus;
  createdAt: Date;
  acceptedAt: Date | null;
  expiresAt: Date | null;
  workspace: {
    id: string;
    name: string;
  };
  invitedBy: {
    id: string;
    name: string | null;
    email: string;
  };
  invitedUser: {
    id: string;
    name: string | null;
    email: string;
  };
};

const inviteMissingUserMessage =
  'This email is not registered with Veltrix. Please ask the user to create an account before sending an invitation.';

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly workspaceService: WorkspaceService,
    private readonly configService: ConfigService,
  ) {}

  async listInvitations(
    user: RequestUser,
  ): Promise<WorkspaceInvitationResponse[]> {
    await this.assertCanManageMembers(user.id, user.workspaceId);

    const invitations = await this.prisma.workspaceInvitation.findMany({
      where: {
        workspaceId: user.workspaceId,
      },
      include: this.invitationInclude,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return invitations.map((invitation) =>
      this.toInvitationResponse(invitation),
    );
  }

  async inviteMember(
    user: RequestUser,
    dto: InviteMemberDto,
  ): Promise<WorkspaceInvitationResponse> {
    const membership = await this.assertCanManageMembers(
      user.id,
      user.workspaceId,
    );
    const inviteEmail = dto.email.trim().toLowerCase();
    const invitedUser = await this.prisma.user.findUnique({
      where: {
        email: inviteEmail,
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    if (!invitedUser) {
      throw new BadRequestException(inviteMissingUserMessage);
    }

    const existingMember = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: user.workspaceId,
          userId: invitedUser.id,
        },
      },
      select: {
        id: true,
      },
    });

    if (existingMember) {
      throw new ConflictException('This user is already a workspace member');
    }

    const existingPending = await this.prisma.workspaceInvitation.findFirst({
      where: {
        workspaceId: user.workspaceId,
        email: inviteEmail,
        status: InvitationStatus.PENDING,
      },
      select: {
        id: true,
      },
    });

    if (existingPending) {
      throw new ConflictException('This user already has a pending invitation');
    }

    const workspace = await this.prisma.workspace.findUnique({
      where: {
        id: user.workspaceId,
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    const invitation = await this.prisma.workspaceInvitation.create({
      data: {
        email: inviteEmail,
        role: WorkspaceRole.MEMBER,
        workspaceId: workspace.id,
        invitedById: membership.userId,
        invitedUserId: invitedUser.id,
      },
      include: this.invitationInclude,
    });

    try {
      await this.emailService.sendWorkspaceInvitation(invitedUser.email, {
        workspaceName: workspace.name,
        invitedByName: user.name?.trim() || user.email,
        inviteeEmail: invitedUser.email,
        invitationUrl: this.invitationUrl(invitation.id),
      });
    } catch (error) {
      await this.rollbackInvitation(invitation.id);
      throw error;
    }

    return this.toInvitationResponse(invitation);
  }

  async getInvitation(
    user: RequestUser,
    invitationId: string,
  ): Promise<WorkspaceInvitationResponse> {
    const invitation = await this.prisma.workspaceInvitation.findUnique({
      where: {
        id: invitationId,
      },
      include: this.invitationInclude,
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    this.assertInvitationEmail(user.email, invitation.email);

    return this.toInvitationResponse(invitation);
  }

  async acceptInvitation(user: RequestUser, invitationId: string) {
    const invitation = await this.prisma.workspaceInvitation.findUnique({
      where: {
        id: invitationId,
      },
      include: this.invitationInclude,
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    this.assertInvitationEmail(user.email, invitation.email);

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is no longer pending');
    }

    const acceptedInvitation = await this.prisma.$transaction(async (tx) => {
      const existingMember = await tx.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: invitation.workspaceId,
            userId: user.id,
          },
        },
      });

      if (!existingMember) {
        await tx.workspaceMember.create({
          data: {
            workspaceId: invitation.workspaceId,
            userId: user.id,
            role: WorkspaceRole.MEMBER,
          },
        });
      }

      return tx.workspaceInvitation.update({
        where: {
          id: invitation.id,
        },
        data: {
          status: InvitationStatus.ACCEPTED,
          acceptedAt: new Date(),
        },
        include: this.invitationInclude,
      });
    });
    const workspaceSession = await this.workspaceService.createWorkspaceSession(
      user.id,
      invitation.workspaceId,
    );

    return {
      invitation: this.toInvitationResponse(acceptedInvitation),
      ...workspaceSession,
    };
  }

  private async assertCanManageMembers(userId: string, workspaceId: string) {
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

    if (
      membership.role !== WorkspaceRole.OWNER &&
      membership.role !== WorkspaceRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only workspace owners and admins can invite members',
      );
    }

    return membership;
  }

  private assertInvitationEmail(userEmail: string, invitationEmail: string) {
    if (
      userEmail.trim().toLowerCase() !== invitationEmail.trim().toLowerCase()
    ) {
      throw new ForbiddenException('This invitation belongs to another email');
    }
  }

  private invitationUrl(invitationId: string) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL')?.trim();

    if (!frontendUrl) {
      this.logger.error('FRONTEND_URL is not configured');
      throw new ServiceUnavailableException(
        'Invitation links are not configured',
      );
    }

    return `${frontendUrl.replace(/\/$/, '')}/invitations/${invitationId}`;
  }

  private async rollbackInvitation(invitationId: string) {
    try {
      await this.prisma.workspaceInvitation.delete({
        where: {
          id: invitationId,
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to roll back invitation ${invitationId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private toInvitationResponse(
    invitation: WorkspaceInvitationWithRelations,
  ): WorkspaceInvitationResponse {
    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      status: invitation.status,
      createdAt: invitation.createdAt,
      acceptedAt: invitation.acceptedAt,
      expiresAt: invitation.expiresAt,
      workspace: invitation.workspace,
      invitedBy: invitation.invitedBy,
      invitedUser: invitation.invitedUser,
    };
  }

  private readonly invitationInclude = {
    workspace: {
      select: {
        id: true,
        name: true,
      },
    },
    invitedBy: {
      select: {
        id: true,
        name: true,
        email: true,
      },
    },
    invitedUser: {
      select: {
        id: true,
        name: true,
        email: true,
      },
    },
  } as const;
}
