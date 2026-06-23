import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ChatModule } from '../chat/chat.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PrismaModule } from '../prisma/prisma.module';

import { AiChatSummaryService } from './ai-chat-summary.service';
import { AiController } from './ai.controller';
import { AiInsightService } from './ai-insight.service';
import { AiAssistantService } from './ai-assistant.service';

@Module({
  imports: [AuthModule, ChatModule, NotificationsModule, PrismaModule],
  controllers: [AiController],
  providers: [AiInsightService, AiChatSummaryService, AiAssistantService],
})
export class AiModule {}
