import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { InvitationsService } from './invitations.service';

type RequestUser = {
  id: string;
  email: string;
  name?: string | null;
  workspaceId: string;
};

@UseGuards(JwtAuthGuard)
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get(':id')
  getInvitation(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.invitationsService.getInvitation(user, id);
  }

  @Post(':id/accept')
  acceptInvitation(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.invitationsService.acceptInvitation(user, id);
  }
}
