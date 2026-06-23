import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { TasksService } from './tasks.service';

import { CreateTaskDto } from './dto/create-task.dto';

import { UpdateTaskDto } from './dto/update-task.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { CurrentUser } from '../auth/decorators/current-user.decorator';

type AuthenticatedUser = {
  id: string;
  email: string;
  workspaceId: string;
};

@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  createTask(
    @Body() dto: CreateTaskDto,

    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.createTask({
      ...dto,

      userId: user.id,
      workspaceId: user.workspaceId,
    });
  }

  @Get()
  getTasks(@CurrentUser() user: AuthenticatedUser) {
    return this.tasksService.getTasks(user.workspaceId);
  }

  @Get('analytics')
  getAnalytics(@CurrentUser() user: AuthenticatedUser) {
    return this.tasksService.getAnalytics(user.workspaceId);
  }

  @Get(':id')
  getTaskById(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.tasksService.getTaskById(id, user.workspaceId);
  }

  @Patch(':id')
  updateTask(
    @Param('id') id: string,

    @Body() dto: UpdateTaskDto,

    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.updateTask(id, user.workspaceId, dto);
  }

  @Delete(':id')
  deleteTask(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.tasksService.deleteTask(id, user.workspaceId);
  }
}
