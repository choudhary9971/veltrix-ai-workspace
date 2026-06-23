import { Injectable } from '@nestjs/common';
import { TaskPriority, TaskStatus } from '@prisma/client';

import { ChatService } from '../chat/chat.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

import {
  AiAffectedMessage,
  AiAffectedTask,
  AiAffectedUser,
  AiEvidence,
  AiInsight,
  AiInsightSeverity,
  AiInsightType,
  AiPriorityRecommendationsResponse,
  AiProductivityAnalysisResponse,
  AiSuggestedAction,
  AiSuggestedActionType,
  AiWorkspaceInsightsResponse,
  AiWorkspaceMetrics,
} from './types/ai.types';

type TaskRecord = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: Date;
  updatedAt: Date;
  dueDate: Date | null;
  workspaceId: string;
  creatorId: string;
  assigneeId: string | null;
};

type MessageRecord = {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: Date;
  updatedAt: Date;
  isRead: boolean;
  sender: AiAffectedUser;
  receiver: AiAffectedUser;
};

type NotificationRecord = {
  id: string;
  title: string;
  description: string;
  type: string;
  recipientId?: string;
  createdAt: string;
  read: boolean;
};

type InsightContext = {
  userId: string;
  workspaceId: string;
  now: Date;
  generatedAt: string;
  tasks: TaskRecord[];
  messages: MessageRecord[];
  notifications: NotificationRecord[];
  onlineUsers: AiAffectedUser[];
  metrics: AiWorkspaceMetrics;
};

type InsightInput = {
  type: AiInsightType;
  severity: AiInsightSeverity;
  title: string;
  insight: string;
  recommendation: string;
  confidence: number;
  evidence: AiEvidence[];
  tasks?: TaskRecord[];
  messages?: MessageRecord[];
  users?: AiAffectedUser[];
  suggestedAction: AiSuggestedAction;
  createdAt: string;
};

const staleTaskDays = 5;
const reviewDelayDays = 2;
const recentWindowHours = 24;
const maxAffectedItems = 5;
const highPriorityValues: TaskPriority[] = [
  TaskPriority.HIGH,
  TaskPriority.URGENT,
];
const lowerPriorityValues: TaskPriority[] = [
  TaskPriority.LOW,
  TaskPriority.MEDIUM,
];

@Injectable()
export class AiInsightService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chatService: ChatService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getWorkspaceInsights(
    userId: string,
    workspaceId: string,
  ): Promise<AiWorkspaceInsightsResponse> {
    const context = await this.getInsightContext(userId, workspaceId);
    const insights = [
      this.analyzeWorkflowBottlenecks(context),
      this.analyzeStuckTasks(context),
      this.analyzePriorityConflicts(context),
      this.analyzeLowCompletionMomentum(context),
      this.analyzeReviewDelays(context),
      this.analyzeMessageActivitySpikes(context),
      this.analyzeNotificationSurges(context),
      this.analyzeWorkspaceTrends(context),
    ].filter((insight): insight is AiInsight => Boolean(insight));

    return {
      generatedAt: context.generatedAt,
      summary: this.createWorkspaceSummary(context, insights),
      metrics: context.metrics,
      insights,
      suggestedActions: insights.map((insight) => insight.suggestedAction),
    };
  }

  async getProductivityAnalysis(
    userId: string,
    workspaceId: string,
  ): Promise<AiProductivityAnalysisResponse> {
    const context = await this.getInsightContext(userId, workspaceId);
    const insights = [
      this.analyzeStuckTasks(context),
      this.analyzeReviewDelays(context),
      this.analyzeLowCompletionMomentum(context),
      this.analyzeProductivityRisk(context),
      this.analyzeWorkspaceTrends(context),
    ].filter((insight): insight is AiInsight => Boolean(insight));

    return {
      generatedAt: context.generatedAt,
      summary: this.createProductivitySummary(context, insights),
      metrics: context.metrics,
      insights,
    };
  }

  async getPriorityRecommendations(
    userId: string,
    workspaceId: string,
  ): Promise<AiPriorityRecommendationsResponse> {
    const context = await this.getInsightContext(userId, workspaceId);
    const recommendations = this.createPriorityRecommendations(context);

    return {
      generatedAt: context.generatedAt,
      recommendations,
    };
  }

  private async getInsightContext(
    userId: string,
    workspaceId: string,
  ): Promise<InsightContext> {
    const now = new Date();
    const [tasks, messages] = await Promise.all([
      this.prisma.task.findMany({
        where: { workspaceId },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.message.findMany({
        where: {
          workspaceId,
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
    ]);
    const notifications =
      await this.notificationsService.listWorkspace(workspaceId);
    const onlineUsers = this.chatService
      .getOnlineUsers(workspaceId)
      .map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
      }));
    const normalizedTasks = tasks;
    const normalizedMessages = messages;

    return {
      userId,
      workspaceId,
      now,
      generatedAt: now.toISOString(),
      tasks: normalizedTasks,
      messages: normalizedMessages,
      notifications,
      onlineUsers,
      metrics: this.createMetrics(
        normalizedTasks,
        normalizedMessages,
        notifications,
        onlineUsers,
        now,
      ),
    };
  }

  private createMetrics(
    tasks: TaskRecord[],
    messages: MessageRecord[],
    notifications: NotificationRecord[],
    onlineUsers: AiAffectedUser[],
    now: Date,
  ): AiWorkspaceMetrics {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(
      (task) => task.status === TaskStatus.COMPLETED,
    ).length;
    const activeTasks = totalTasks - completedTasks;
    const completionRate =
      totalTasks === 0 ? 0 : Math.floor((completedTasks / totalTasks) * 100);
    const recentMessages = messages.filter((message) =>
      this.isWithinHours(message.createdAt, now, recentWindowHours),
    );
    const recentNotifications = notifications.filter((notification) =>
      this.isWithinHours(
        new Date(notification.createdAt),
        now,
        recentWindowHours,
      ),
    );

    return {
      totalTasks,
      activeTasks,
      completedTasks,
      completionRate,
      staleTaskCount: tasks.filter(
        (task) =>
          task.status !== TaskStatus.COMPLETED &&
          this.daysSince(task.updatedAt, now) >= staleTaskDays,
      ).length,
      reviewTaskCount: tasks.filter((task) => task.status === TaskStatus.REVIEW)
        .length,
      highPriorityActiveCount: tasks.filter(
        (task) =>
          task.status !== TaskStatus.COMPLETED &&
          highPriorityValues.includes(task.priority),
      ).length,
      recentMessageCount: recentMessages.length,
      notificationCount: recentNotifications.length,
      unreadNotificationCount: notifications.filter(
        (notification) => !notification.read,
      ).length,
      onlineUserCount: onlineUsers.length,
    };
  }

  private analyzeWorkflowBottlenecks(context: InsightContext) {
    const activeTasks = context.tasks.filter(
      (task) => task.status !== TaskStatus.COMPLETED,
    );
    const reviewTasks = activeTasks.filter(
      (task) => task.status === TaskStatus.REVIEW,
    );
    const todoTasks = activeTasks.filter(
      (task) => task.status === TaskStatus.TODO,
    );
    const inProgressTasks = activeTasks.filter(
      (task) => task.status === TaskStatus.IN_PROGRESS,
    );

    if (
      reviewTasks.length >= 2 &&
      reviewTasks.length >= inProgressTasks.length
    ) {
      return this.createInsight({
        type: 'WORKFLOW_BOTTLENECK',
        severity: reviewTasks.length >= 4 ? 'high' : 'medium',
        title: 'Review queue is becoming a bottleneck',
        insight:
          'Review-stage work is at or above the amount of in-progress work, which can slow delivery even when execution is active.',
        recommendation:
          'Review the oldest review tasks first and ask reviewers to clear or return blocked items.',
        confidence: this.confidenceFromCount(reviewTasks.length, 68),
        evidence: [
          {
            label: 'Review tasks',
            value: reviewTasks.length,
          },
          {
            label: 'In-progress tasks',
            value: inProgressTasks.length,
          },
        ],
        tasks: this.oldestUpdatedFirst(reviewTasks),
        suggestedAction: this.action(
          'NOTIFY_REVIEWER',
          'Notify reviewer for oldest review items',
        ),
        createdAt: context.generatedAt,
      });
    }

    if (
      todoTasks.length >= 5 &&
      todoTasks.length > inProgressTasks.length * 2
    ) {
      return this.createInsight({
        type: 'WORKFLOW_BOTTLENECK',
        severity: 'medium',
        title: 'Backlog is growing faster than active execution',
        insight:
          'Pending tasks significantly outnumber active work, indicating that planning is accumulating faster than execution.',
        recommendation:
          'Select a small number of ready tasks for immediate focus and defer low-value pending work.',
        confidence: this.confidenceFromCount(todoTasks.length, 64),
        evidence: [
          {
            label: 'Pending tasks',
            value: todoTasks.length,
          },
          {
            label: 'In-progress tasks',
            value: inProgressTasks.length,
          },
        ],
        tasks: this.oldestUpdatedFirst(todoTasks),
        suggestedAction: this.action(
          'SUGGEST_WORKFLOW_IMPROVEMENT',
          'Suggest a tighter active-work limit',
        ),
        createdAt: context.generatedAt,
      });
    }

    return null;
  }

  private analyzeStuckTasks(context: InsightContext) {
    const staleTasks = context.tasks.filter(
      (task) =>
        task.status !== TaskStatus.COMPLETED &&
        this.daysSince(task.updatedAt, context.now) >= staleTaskDays,
    );

    if (!staleTasks.length) {
      return null;
    }

    return this.createInsight({
      type: 'STUCK_TASK',
      severity: staleTasks.length >= 4 ? 'high' : 'medium',
      title: 'Some active tasks have not moved recently',
      insight:
        'Active tasks with older update timestamps may be waiting on decisions, review, or clarification.',
      recommendation:
        'Ask for a short status update on the oldest unchanged tasks before creating new work.',
      confidence: this.confidenceFromCount(staleTasks.length, 70),
      evidence: [
        {
          label: 'Stale active tasks',
          value: staleTasks.length,
          detail: `No update for at least ${staleTaskDays} days.`,
        },
      ],
      tasks: this.oldestUpdatedFirst(staleTasks),
      suggestedAction: this.action(
        'ASK_FOR_UPDATE',
        'Ask for update on stale tasks',
      ),
      createdAt: context.generatedAt,
    });
  }

  private analyzePriorityConflicts(context: InsightContext) {
    const conflictedTasks = context.tasks.filter(
      (task) =>
        task.status !== TaskStatus.COMPLETED &&
        highPriorityValues.includes(task.priority) &&
        task.status !== TaskStatus.IN_PROGRESS,
    );

    if (!conflictedTasks.length) {
      return null;
    }

    return this.createInsight({
      type: 'PRIORITY_CONFLICT',
      severity: conflictedTasks.length >= 3 ? 'high' : 'medium',
      title: 'High-priority work is not actively moving',
      insight:
        'High or urgent tasks are outside active execution, creating a mismatch between stated priority and workflow position.',
      recommendation:
        'Move truly urgent work into progress or lower the priority if it no longer needs immediate attention.',
      confidence: this.confidenceFromCount(conflictedTasks.length, 72),
      evidence: [
        {
          label: 'High-priority inactive tasks',
          value: conflictedTasks.length,
        },
      ],
      tasks: this.oldestUpdatedFirst(conflictedTasks),
      suggestedAction: this.action(
        'REVIEW_TASK_QUEUE',
        'Review priority queue',
      ),
      createdAt: context.generatedAt,
    });
  }

  private analyzeLowCompletionMomentum(context: InsightContext) {
    const { metrics } = context;

    if (metrics.totalTasks < 3 || metrics.completionRate >= 30) {
      return null;
    }

    return this.createInsight({
      type: 'LOW_COMPLETION_MOMENTUM',
      severity: metrics.completionRate === 0 ? 'high' : 'medium',
      title: 'Completion momentum is low',
      insight:
        'The current completion rate is low relative to the number of active tasks in the workspace.',
      recommendation:
        'Prioritize finishing review and in-progress tasks before expanding the backlog.',
      confidence: Math.max(66, 88 - metrics.completionRate),
      evidence: [
        {
          label: 'Completion rate',
          value: `${metrics.completionRate}%`,
        },
        {
          label: 'Active tasks',
          value: metrics.activeTasks,
        },
      ],
      tasks: this.oldestUpdatedFirst(
        context.tasks.filter((task) => task.status !== TaskStatus.COMPLETED),
      ),
      suggestedAction: this.action(
        'SUGGEST_WORKFLOW_IMPROVEMENT',
        'Suggest finish-first workflow',
      ),
      createdAt: context.generatedAt,
    });
  }

  private analyzeReviewDelays(context: InsightContext) {
    const delayedReviewTasks = context.tasks.filter(
      (task) =>
        task.status === TaskStatus.REVIEW &&
        this.daysSince(task.updatedAt, context.now) >= reviewDelayDays,
    );

    if (!delayedReviewTasks.length) {
      return null;
    }

    return this.createInsight({
      type: 'REVIEW_DELAY',
      severity: delayedReviewTasks.length >= 3 ? 'high' : 'medium',
      title: 'Review items are waiting too long',
      insight:
        'Review tasks have not changed recently, which can block completion even after implementation work is done.',
      recommendation:
        'Prompt reviewers to approve, request changes, or return unclear work to in progress.',
      confidence: this.confidenceFromCount(delayedReviewTasks.length, 74),
      evidence: [
        {
          label: 'Delayed review tasks',
          value: delayedReviewTasks.length,
          detail: `Review items unchanged for at least ${reviewDelayDays} days.`,
        },
      ],
      tasks: this.oldestUpdatedFirst(delayedReviewTasks),
      suggestedAction: this.action(
        'NOTIFY_REVIEWER',
        'Notify reviewer about delayed reviews',
      ),
      createdAt: context.generatedAt,
    });
  }

  private analyzeMessageActivitySpikes(context: InsightContext) {
    const recentMessages = context.messages.filter((message) =>
      this.isWithinHours(message.createdAt, context.now, recentWindowHours),
    );
    const previousMessages = context.messages.filter((message) => {
      const ageHours = this.hoursSince(message.createdAt, context.now);

      return ageHours > recentWindowHours && ageHours <= recentWindowHours * 2;
    });

    if (
      recentMessages.length < 5 ||
      recentMessages.length < Math.max(previousMessages.length * 1.5, 5)
    ) {
      return null;
    }

    return this.createInsight({
      type: 'MESSAGE_ACTIVITY_SPIKE',
      severity: recentMessages.length >= 12 ? 'high' : 'medium',
      title: 'Message activity has spiked',
      insight:
        'Recent conversation volume is higher than the previous comparison window, which may indicate an active decision cycle or unresolved coordination.',
      recommendation:
        'Summarize the busiest thread and extract follow-ups before context is lost.',
      confidence: this.confidenceFromCount(recentMessages.length, 67),
      evidence: [
        {
          label: 'Messages in last 24 hours',
          value: recentMessages.length,
        },
        {
          label: 'Messages in previous 24 hours',
          value: previousMessages.length,
        },
      ],
      messages: recentMessages,
      users: this.usersFromMessages(recentMessages),
      suggestedAction: this.action(
        'SUMMARIZE_THREAD',
        'Summarize active conversation',
      ),
      createdAt: context.generatedAt,
    });
  }

  private analyzeNotificationSurges(context: InsightContext) {
    const recentNotifications = context.notifications.filter((notification) =>
      this.isWithinHours(new Date(notification.createdAt), context.now, 24),
    );

    if (
      recentNotifications.length < 4 &&
      context.metrics.unreadNotificationCount < 4
    ) {
      return null;
    }

    return this.createInsight({
      type: 'NOTIFICATION_SURGE',
      severity:
        recentNotifications.length >= 8 ||
        context.metrics.unreadNotificationCount >= 8
          ? 'high'
          : 'medium',
      title: 'Notification load is elevated',
      insight:
        'Recent or unread notifications are accumulating and may hide important workspace signals.',
      recommendation:
        'Clear low-priority notifications and act on task or message notifications first.',
      confidence: this.confidenceFromCount(
        recentNotifications.length + context.metrics.unreadNotificationCount,
        63,
      ),
      evidence: [
        {
          label: 'Recent notifications',
          value: recentNotifications.length,
        },
        {
          label: 'Unread notifications',
          value: context.metrics.unreadNotificationCount,
        },
      ],
      suggestedAction: this.action(
        'REVIEW_TASK_QUEUE',
        'Review unread workspace notifications',
      ),
      createdAt: context.generatedAt,
    });
  }

  private analyzeWorkspaceTrends(context: InsightContext) {
    const { metrics } = context;

    if (!metrics.totalTasks && !metrics.recentMessageCount) {
      return null;
    }

    if (metrics.completionRate >= 60 && metrics.staleTaskCount === 0) {
      return this.createInsight({
        type: 'WORKSPACE_TREND',
        severity: 'low',
        title: 'Workspace trend is healthy',
        insight:
          'Task completion is ahead of active backlog pressure and no stale active tasks were detected.',
        recommendation:
          'Keep the current focus pattern and continue reviewing active work regularly.',
        confidence: 76,
        evidence: [
          {
            label: 'Completion rate',
            value: `${metrics.completionRate}%`,
          },
          {
            label: 'Stale active tasks',
            value: metrics.staleTaskCount,
          },
        ],
        suggestedAction: this.action('NO_ACTION', 'No immediate action needed'),
        createdAt: context.generatedAt,
      });
    }

    if (
      metrics.activeTasks > metrics.completedTasks &&
      metrics.totalTasks >= 4
    ) {
      return this.createInsight({
        type: 'WORKSPACE_TREND',
        severity: metrics.staleTaskCount > 0 ? 'medium' : 'low',
        title: 'Active workload is larger than completed output',
        insight:
          'The workspace currently has more active work than completed work, so prioritization discipline matters.',
        recommendation:
          'Reduce active work by finishing or reviewing existing tasks before adding more scope.',
        confidence: 69,
        evidence: [
          {
            label: 'Active tasks',
            value: metrics.activeTasks,
          },
          {
            label: 'Completed tasks',
            value: metrics.completedTasks,
          },
        ],
        tasks: this.oldestUpdatedFirst(
          context.tasks.filter((task) => task.status !== TaskStatus.COMPLETED),
        ),
        suggestedAction: this.action(
          'SUGGEST_WORKFLOW_IMPROVEMENT',
          'Suggest active workload reduction',
        ),
        createdAt: context.generatedAt,
      });
    }

    return null;
  }

  private analyzeProductivityRisk(context: InsightContext) {
    const unreadReceivedMessages = context.messages.filter(
      (message) => message.receiverId === context.userId && !message.isRead,
    );

    if (
      context.metrics.staleTaskCount === 0 &&
      context.metrics.reviewTaskCount < 3 &&
      unreadReceivedMessages.length < 3
    ) {
      return null;
    }

    return this.createInsight({
      type: 'PRODUCTIVITY_RISK',
      severity:
        context.metrics.staleTaskCount >= 4 ||
        unreadReceivedMessages.length >= 6
          ? 'high'
          : 'medium',
      title: 'Productivity risk signals are present',
      insight:
        'Stale tasks, review load, or unread messages are creating coordination risk in the current workspace.',
      recommendation:
        'Handle the oldest task update and newest unread coordination thread before starting new work.',
      confidence: this.confidenceFromCount(
        context.metrics.staleTaskCount +
          context.metrics.reviewTaskCount +
          unreadReceivedMessages.length,
        65,
      ),
      evidence: [
        {
          label: 'Stale tasks',
          value: context.metrics.staleTaskCount,
        },
        {
          label: 'Review tasks',
          value: context.metrics.reviewTaskCount,
        },
        {
          label: 'Unread messages',
          value: unreadReceivedMessages.length,
        },
      ],
      tasks: this.oldestUpdatedFirst(
        context.tasks.filter((task) => task.status !== TaskStatus.COMPLETED),
      ),
      messages: unreadReceivedMessages,
      users: this.usersFromMessages(unreadReceivedMessages),
      suggestedAction: this.action(
        'ASK_FOR_UPDATE',
        'Resolve oldest productivity risk',
      ),
      createdAt: context.generatedAt,
    });
  }

  private createPriorityRecommendations(context: InsightContext) {
    const urgentInactiveTasks = context.tasks.filter(
      (task) =>
        task.status !== TaskStatus.COMPLETED &&
        task.priority === TaskPriority.URGENT &&
        task.status !== TaskStatus.IN_PROGRESS,
    );
    const highStaleTasks = context.tasks.filter(
      (task) =>
        task.status !== TaskStatus.COMPLETED &&
        highPriorityValues.includes(task.priority) &&
        this.daysSince(task.updatedAt, context.now) >= staleTaskDays,
    );
    const lowActiveTasks = context.tasks.filter(
      (task) =>
        lowerPriorityValues.includes(task.priority) &&
        task.status === TaskStatus.IN_PROGRESS,
    );
    const recommendations: AiInsight[] = [];

    if (urgentInactiveTasks.length) {
      recommendations.push(
        this.createInsight({
          type: 'PRIORITY_RECOMMENDATION',
          severity: 'high',
          title: 'Urgent work should be pulled into active focus',
          insight:
            'Urgent tasks are not currently in progress, so the workflow does not match the declared priority.',
          recommendation:
            'Move the most important urgent task into progress or downgrade it if urgency has changed.',
          confidence: this.confidenceFromCount(urgentInactiveTasks.length, 78),
          evidence: [
            {
              label: 'Urgent inactive tasks',
              value: urgentInactiveTasks.length,
            },
          ],
          tasks: this.oldestUpdatedFirst(urgentInactiveTasks),
          suggestedAction: this.action(
            'REVIEW_TASK_QUEUE',
            'Review urgent inactive tasks',
          ),
          createdAt: context.generatedAt,
        }),
      );
    }

    if (highStaleTasks.length) {
      recommendations.push(
        this.createInsight({
          type: 'PRIORITY_RECOMMENDATION',
          severity: 'high',
          title: 'High-priority tasks need an update',
          insight:
            'High-priority active tasks have not moved recently and may require escalation or clarification.',
          recommendation:
            'Ask for an update and mark the task as blocked if progress is waiting on an external dependency.',
          confidence: this.confidenceFromCount(highStaleTasks.length, 76),
          evidence: [
            {
              label: 'Stale high-priority tasks',
              value: highStaleTasks.length,
            },
          ],
          tasks: this.oldestUpdatedFirst(highStaleTasks),
          suggestedAction: this.action(
            'MARK_AS_BLOCKED',
            'Mark blocked after human review',
          ),
          createdAt: context.generatedAt,
        }),
      );
    }

    if (
      lowActiveTasks.length >= 3 &&
      context.metrics.highPriorityActiveCount > 0
    ) {
      recommendations.push(
        this.createInsight({
          type: 'PRIORITY_RECOMMENDATION',
          severity: 'medium',
          title: 'Active effort may be diluted by lower-priority work',
          insight:
            'Several low or medium priority tasks are in progress while higher-priority active work exists.',
          recommendation:
            'Pause lower-priority active tasks if they are preventing progress on high-impact work.',
          confidence: this.confidenceFromCount(lowActiveTasks.length, 66),
          evidence: [
            {
              label: 'Low or medium tasks in progress',
              value: lowActiveTasks.length,
            },
            {
              label: 'High-priority active tasks',
              value: context.metrics.highPriorityActiveCount,
            },
          ],
          tasks: this.oldestUpdatedFirst(lowActiveTasks),
          suggestedAction: this.action(
            'SUGGEST_WORKFLOW_IMPROVEMENT',
            'Suggest priority focus adjustment',
          ),
          createdAt: context.generatedAt,
        }),
      );
    }

    if (!recommendations.length && context.metrics.activeTasks > 0) {
      recommendations.push(
        this.createInsight({
          type: 'PRIORITY_RECOMMENDATION',
          severity: 'low',
          title: 'Current priority order looks consistent',
          insight:
            'No urgent inactive tasks or stale high-priority items were detected in the current workspace data.',
          recommendation:
            'Continue reviewing priority order during task updates.',
          confidence: 70,
          evidence: [
            {
              label: 'High-priority active tasks',
              value: context.metrics.highPriorityActiveCount,
            },
            {
              label: 'Stale active tasks',
              value: context.metrics.staleTaskCount,
            },
          ],
          suggestedAction: this.action(
            'NO_ACTION',
            'No immediate action needed',
          ),
          createdAt: context.generatedAt,
        }),
      );
    }

    return recommendations;
  }

  private createWorkspaceSummary(
    context: InsightContext,
    insights: AiInsight[],
  ) {
    if (!context.metrics.totalTasks && !context.metrics.recentMessageCount) {
      return 'No task or message activity is available yet for workspace intelligence.';
    }

    if (!insights.length) {
      return 'No major workspace risks were detected from the available task, message, and notification data.';
    }

    const highSeverityCount = insights.filter(
      (insight) => insight.severity === 'high',
    ).length;

    return `${insights.length} workspace intelligence signal${
      insights.length === 1 ? '' : 's'
    } detected, including ${highSeverityCount} high-priority signal${
      highSeverityCount === 1 ? '' : 's'
    }.`;
  }

  private createProductivitySummary(
    context: InsightContext,
    insights: AiInsight[],
  ) {
    if (!context.metrics.totalTasks) {
      return 'Productivity analysis will become available after tasks are created.';
    }

    if (!insights.length) {
      return 'No productivity risks were detected from the current workspace data.';
    }

    return `${insights.length} productivity signal${
      insights.length === 1 ? '' : 's'
    } found across task momentum, review flow, and coordination data.`;
  }

  private createInsight(input: InsightInput): AiInsight {
    return {
      id: this.createInsightId(input.type, input.title),
      type: input.type,
      severity: input.severity,
      title: input.title,
      insight: input.insight,
      recommendation: input.recommendation,
      confidence: this.clampConfidence(input.confidence),
      evidence: input.evidence,
      affected: {
        tasks: (input.tasks ?? [])
          .slice(0, maxAffectedItems)
          .map((task) => this.toAffectedTask(task)),
        messages: (input.messages ?? [])
          .slice(0, maxAffectedItems)
          .map((message) => this.toAffectedMessage(message)),
        users: this.uniqueUsers(input.users ?? []).slice(0, maxAffectedItems),
      },
      suggestedAction: input.suggestedAction,
      createdAt: input.createdAt,
    };
  }

  private action(
    type: AiSuggestedActionType,
    label: string,
  ): AiSuggestedAction {
    return {
      type,
      label,
      requiresApproval: true,
    };
  }

  private toAffectedTask(task: TaskRecord): AiAffectedTask {
    return {
      id: task.id,
      title: task.title,
      status: task.status,
      priority: task.priority,
      ageDays: this.daysSince(task.createdAt, new Date()),
      updatedAt: task.updatedAt.toISOString(),
    };
  }

  private toAffectedMessage(message: MessageRecord): AiAffectedMessage {
    return {
      id: message.id,
      preview: this.preview(message.content),
      senderId: message.senderId,
      receiverId: message.receiverId,
      createdAt: message.createdAt.toISOString(),
    };
  }

  private usersFromMessages(messages: MessageRecord[]) {
    return this.uniqueUsers(
      messages.flatMap((message) => [message.sender, message.receiver]),
    );
  }

  private uniqueUsers(users: AiAffectedUser[]) {
    const seen = new Set<string>();

    return users.filter((user) => {
      if (!user.id || seen.has(user.id)) {
        return false;
      }

      seen.add(user.id);

      return true;
    });
  }

  private oldestUpdatedFirst(tasks: TaskRecord[]) {
    return [...tasks].sort((first, second) => {
      return first.updatedAt.getTime() - second.updatedAt.getTime();
    });
  }

  private daysSince(date: Date, now: Date) {
    return Math.max(0, Math.floor((now.getTime() - date.getTime()) / 86400000));
  }

  private hoursSince(date: Date, now: Date) {
    return Math.max(0, (now.getTime() - date.getTime()) / 3600000);
  }

  private isWithinHours(date: Date, now: Date, hours: number) {
    return this.hoursSince(date, now) <= hours;
  }

  private confidenceFromCount(count: number, base: number) {
    return base + Math.min(18, count * 4);
  }

  private clampConfidence(confidence: number) {
    return Math.max(0, Math.min(100, Math.round(confidence)));
  }

  private preview(content: string) {
    const normalized = content.replace(/\s+/g, ' ').trim();

    if (normalized.length <= 140) {
      return normalized;
    }

    return `${normalized.slice(0, 137)}...`;
  }

  private createInsightId(type: AiInsightType, title: string) {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);

    return `${type.toLowerCase()}-${slug}`;
  }
}
