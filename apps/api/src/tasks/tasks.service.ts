import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateTaskDto } from './dto/create-task.dto';

import { UpdateTaskDto } from './dto/update-task.dto';

import { TaskStatus } from './enums/task-status.enum';

type CreateTaskInput = CreateTaskDto & {
  userId: string;
  workspaceId: string;
};

export type TaskAnalyticsResponse = {
  todo: number;
  inProgress: number;
  review: number;
  completed: number;
  total: number;
  completionRate: number;
};

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  async createTask(dto: CreateTaskInput) {
    const assigneeId = dto.assigneeId ?? dto.userId;
    await this.assertWorkspaceMember(assigneeId, dto.workspaceId);

    return this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        dueDate: this.parseDate(dto.dueDate),
        workspaceId: dto.workspaceId,
        creatorId: dto.userId,
        assigneeId,
      },
      include: this.taskInclude,
    });
  }

  async getTasks(workspaceId: string) {
    return this.prisma.task.findMany({
      where: { workspaceId },

      orderBy: {
        createdAt: 'desc',
      },
      include: this.taskInclude,
    });
  }

  async getAnalytics(workspaceId: string): Promise<TaskAnalyticsResponse> {
    const [todo, inProgress, review, completed] =
      await this.prisma.$transaction([
        this.prisma.task.count({
          where: {
            workspaceId,
            status: TaskStatus.TODO,
          },
        }),
        this.prisma.task.count({
          where: {
            workspaceId,
            status: TaskStatus.IN_PROGRESS,
          },
        }),
        this.prisma.task.count({
          where: {
            workspaceId,
            status: TaskStatus.REVIEW,
          },
        }),
        this.prisma.task.count({
          where: {
            workspaceId,
            status: TaskStatus.COMPLETED,
          },
        }),
      ]);
    const total = todo + inProgress + review + completed;
    const completionRate =
      total === 0 ? 0 : Math.floor((completed / total) * 100);

    return {
      todo,
      inProgress,
      review,
      completed,
      total,
      completionRate,
    };
  }

  async getTaskById(id: string, workspaceId: string) {
    const task = await this.prisma.task.findFirst({
      where: {
        id,
        workspaceId,
      },
      include: this.taskInclude,
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  async updateTask(id: string, workspaceId: string, dto: UpdateTaskDto) {
    await this.getTaskById(id, workspaceId);
    const dueDate = this.parseDate(dto.dueDate);

    if (dto.assigneeId) {
      await this.assertWorkspaceMember(dto.assigneeId, workspaceId);
    }

    return this.prisma.task.update({
      where: { id },

      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        assigneeId: dto.assigneeId,
        ...(dueDate !== undefined ? { dueDate } : {}),
      },
      include: this.taskInclude,
    });
  }

  async deleteTask(id: string, workspaceId: string) {
    await this.getTaskById(id, workspaceId);

    return this.prisma.task.delete({
      where: { id },
    });
  }

  private parseDate(value?: string | null) {
    if (value === undefined) {
      return undefined;
    }

    if (value === null || !value.trim()) {
      return null;
    }

    return new Date(value);
  }

  private async assertWorkspaceMember(userId: string, workspaceId: string) {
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

    if (!membership) {
      throw new BadRequestException('Assignee is not a workspace member');
    }
  }

  private readonly taskInclude = {
    creator: {
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
      },
    },
    assignee: {
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
      },
    },
  };
}
