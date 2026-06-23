import { Controller, Get, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { UsersService } from './users.service';

type RequestUser = {
  id: string;
  workspaceId: string;
  email?: string;
};

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('team')
  @UseGuards(JwtAuthGuard)
  getTeamMembers(@CurrentUser() user: RequestUser) {
    return this.usersService.findTeamMembers(user.id, user.workspaceId);
  }

  @Get('workspace-members')
  @UseGuards(JwtAuthGuard)
  getWorkspaceMembers(@CurrentUser() user: RequestUser) {
    return this.usersService.findWorkspaceMembers(user.workspaceId);
  }
}
