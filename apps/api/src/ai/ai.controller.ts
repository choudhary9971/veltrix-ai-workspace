import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { AiAssistantService } from './ai-assistant.service';
import { AiChatSummaryService } from './ai-chat-summary.service';
import { AiInsightService } from './ai-insight.service';
import { AiAssistantQueryDto } from './dto/ai-assistant-query.dto';
import {
  AiAssistantResponse,
  AiChatSummaryResponse,
  AiPriorityRecommendationsResponse,
  AiProductivityAnalysisResponse,
  AiWorkspaceInsightsResponse,
} from './types/ai.types';

type AuthenticatedUser = {
  id: string;
  workspaceId: string;
  email?: string;
};

@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(
    private readonly aiInsightService: AiInsightService,
    private readonly aiChatSummaryService: AiChatSummaryService,
    private readonly aiAssistantService: AiAssistantService,
  ) {}

  @Get('workspace-insights')
  getWorkspaceInsights(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AiWorkspaceInsightsResponse> {
    return this.aiInsightService.getWorkspaceInsights(
      user.id,
      user.workspaceId,
    );
  }

  @Get('productivity-analysis')
  getProductivityAnalysis(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AiProductivityAnalysisResponse> {
    return this.aiInsightService.getProductivityAnalysis(
      user.id,
      user.workspaceId,
    );
  }

  @Get('chat-summary/:userId')
  getChatSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') userId: string,
  ): Promise<AiChatSummaryResponse> {
    return this.aiChatSummaryService.summarizeConversation(
      user.id,
      user.workspaceId,
      userId,
    );
  }

  @Get('priority-recommendations')
  getPriorityRecommendations(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AiPriorityRecommendationsResponse> {
    return this.aiInsightService.getPriorityRecommendations(
      user.id,
      user.workspaceId,
    );
  }

  @Post('assistant')
  askAssistant(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AiAssistantQueryDto,
  ): Promise<AiAssistantResponse> {
    return this.aiAssistantService.answerWorkspacePrompt(
      user.id,
      user.workspaceId,
      dto,
    );
  }
}
