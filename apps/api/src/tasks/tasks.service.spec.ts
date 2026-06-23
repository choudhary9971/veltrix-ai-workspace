import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from './tasks.service';
import { TaskStatus } from './enums/task-status.enum';

describe('TasksService', () => {
  let service: TasksService;
  const prisma = {
    task: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    workspaceMember: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('scopes task lookup by task id and workspace id', async () => {
    prisma.task.findFirst.mockResolvedValue({
      id: 'task-1',
      workspaceId: 'workspace-1',
      title: 'Owned task',
    });

    await service.getTaskById('task-1', 'workspace-1');

    expect(prisma.task.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'task-1',
        workspaceId: 'workspace-1',
      },
      include: {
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
      },
    });
  });

  it('does not expose tasks from another workspace', async () => {
    prisma.task.findFirst.mockResolvedValue(null);

    await expect(
      service.getTaskById('task-1', 'workspace-2'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns scoped task analytics with completion rate', async () => {
    prisma.task.count
      .mockReturnValueOnce('todo-count')
      .mockReturnValueOnce('in-progress-count')
      .mockReturnValueOnce('review-count')
      .mockReturnValueOnce('completed-count');
    prisma.$transaction.mockResolvedValue([12, 8, 4, 21]);

    await expect(service.getAnalytics('workspace-1')).resolves.toEqual({
      todo: 12,
      inProgress: 8,
      review: 4,
      completed: 21,
      total: 45,
      completionRate: 46,
    });

    expect(prisma.task.count).toHaveBeenNthCalledWith(1, {
      where: {
        workspaceId: 'workspace-1',
        status: TaskStatus.TODO,
      },
    });
    expect(prisma.task.count).toHaveBeenNthCalledWith(2, {
      where: {
        workspaceId: 'workspace-1',
        status: TaskStatus.IN_PROGRESS,
      },
    });
    expect(prisma.task.count).toHaveBeenNthCalledWith(3, {
      where: {
        workspaceId: 'workspace-1',
        status: TaskStatus.REVIEW,
      },
    });
    expect(prisma.task.count).toHaveBeenNthCalledWith(4, {
      where: {
        workspaceId: 'workspace-1',
        status: TaskStatus.COMPLETED,
      },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'todo-count',
      'in-progress-count',
      'review-count',
      'completed-count',
    ]);
  });

  it('returns zero completion rate when there are no tasks', async () => {
    prisma.task.count
      .mockReturnValueOnce('todo-count')
      .mockReturnValueOnce('in-progress-count')
      .mockReturnValueOnce('review-count')
      .mockReturnValueOnce('completed-count');
    prisma.$transaction.mockResolvedValue([0, 0, 0, 0]);

    await expect(service.getAnalytics('workspace-1')).resolves.toEqual({
      todo: 0,
      inProgress: 0,
      review: 0,
      completed: 0,
      total: 0,
      completionRate: 0,
    });
  });
});
