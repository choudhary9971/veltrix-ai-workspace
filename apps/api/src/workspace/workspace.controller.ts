import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { InviteMemberDto } from './dto/invite-member.dto';
import { InvitationsService } from './invitations.service';
import { WorkspaceService } from './workspace.service';

type RequestUser = {
  id: string;
  email: string;
  name?: string | null;
  workspaceId: string;
};

@UseGuards(JwtAuthGuard)
@Controller('workspaces')
export class WorkspaceController {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly invitationsService: InvitationsService,
  ) {}

  @Get('members')
  listMembers(@CurrentUser() user: RequestUser) {
    return this.workspaceService.listMembers(user);
  }

  @Get('invitations')
  listInvitations(@CurrentUser() user: RequestUser) {
    return this.invitationsService.listInvitations(user);
  }

  @Post('invitations')
  inviteMember(@CurrentUser() user: RequestUser, @Body() dto: InviteMemberDto) {
    return this.invitationsService.inviteMember(user, dto);
  }

  @Post(':workspaceId/switch')
  switchWorkspace(
    @CurrentUser() user: RequestUser,
    @Param('workspaceId') workspaceId: string,
  ) {
    return this.workspaceService.switchWorkspace(user, workspaceId);
  }
}
