import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { CreateMessageDto } from './dto/create-message.dto';
import { MessagesService } from './messages.service';

type RequestUser = {
  id: string;
  workspaceId: string;
  email?: string;
};

@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  createMessage(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateMessageDto,
  ) {
    return this.messagesService.createMessage(user, dto);
  }

  @Get('unread-counts')
  getUnreadCounts(@CurrentUser() user: RequestUser) {
    return this.messagesService.getUnreadCounts(user.id, user.workspaceId);
  }

  @Get('conversation/:userId')
  getConversation(
    @CurrentUser() user: RequestUser,
    @Param('userId') userId: string,
  ) {
    return this.messagesService.getConversation(user, userId);
  }

  @Patch('conversation/:userId/read')
  markConversationRead(
    @CurrentUser() user: RequestUser,
    @Param('userId') userId: string,
  ) {
    return this.messagesService.markConversationRead(
      user.id,
      userId,
      user.workspaceId,
    );
  }
}
