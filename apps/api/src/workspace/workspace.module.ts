import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { EmailModule } from '../email/email.module';
import { PrismaModule } from '../prisma/prisma.module';

import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';
import { WorkspaceController } from './workspace.controller';
import { WorkspaceService } from './workspace.service';

@Module({
  imports: [AuthModule, EmailModule, PrismaModule],
  controllers: [WorkspaceController, InvitationsController],
  providers: [WorkspaceService, InvitationsService],
  exports: [WorkspaceService, InvitationsService],
})
export class WorkspaceModule {}
