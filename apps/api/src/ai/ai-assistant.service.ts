import { Injectable } from '@nestjs/common';
import { TaskPriority, TaskStatus } from '@prisma/client';

import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

import { AiAssistantQueryDto } from './dto/ai-assistant-query.dto';
import {
  AiAffectedEntities,
  AiAffectedMessage,
  AiAffectedTask,
  AiAffectedUser,
  AiAssistantIntent,
  AiAssistantResponse,
  AiEvidence,
  AiSuggestedAction,
  AiSuggestedActionType,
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

type AssistantContext = {
  userId: string;
  workspaceId: string;
  generatedAt: string;
  now: Date;
  prompt: string;
  normalizedPrompt: string;
  tasks: TaskRecord[];
  messages: MessageRecord[];
  notifications: NotificationRecord[];
  teamUsers: AiAffectedUser[];
  targetUser: AiAffectedUser | null;
};

type AssistantResult = {
  intent: AiAssistantIntent;
  mode: 'answer' | 'action_plan';
  answer: string;
  confidence: number;
  evidence: AiEvidence[];
  affected: AiAffectedEntities;
  suggestedActions: AiSuggestedAction[];
  limitations: string[];
};

const staleTaskDays = 5;
const maxAffectedItems = 6;
const highPriorityValues: TaskPriority[] = [
  TaskPriority.HIGH,
  TaskPriority.URGENT,
];
const stopWords = new Set([
  'about',
  'after',
  'again',
  'also',
  'and',
  'any',
  'are',
  'can',
  'could',
  'for',
  'from',
  'how',
  'into',
  'our',
  'please',
  'should',
  'show',
  'that',
  'the',
  'this',
  'what',
  'when',
  'where',
  'which',
  'with',
  'work',
  'workspace',
  'you',
]);

@Injectable()
export class AiAssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async answerWorkspacePrompt(
    userId: string,
    workspaceId: string,
    dto: AiAssistantQueryDto,
  ): Promise<AiAssistantResponse> {
    const context = await this.getContext(userId, workspaceId, dto);
    const result = this.createResult(context);

    return {
      id: this.createResponseId(context.prompt, context.generatedAt),
      generatedAt: context.generatedAt,
      prompt: context.prompt,
      intent: result.intent,
      mode: result.mode,
      answer: result.answer,
      confidence: this.clampConfidence(result.confidence),
      evidence: result.evidence,
      affected: result.affected,
      suggestedActions: result.suggestedActions,
      approvalRequired: true,
      limitations: result.limitations,
    };
  }

  private async getContext(
    userId: string,
    workspaceId: string,
    dto: AiAssistantQueryDto,
  ): Promise<AssistantContext> {
    const now = new Date();
    const prompt = dto.prompt.trim();
    const normalizedPrompt = prompt.toLowerCase();
    const [tasks, messages, teamUsers] = await Promise.all([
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
      this.prisma.workspaceMember.findMany({
        where: {
          workspaceId,
          userId: {
            not: userId,
          },
        },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      }),
    ]);
    const users = teamUsers.map((member) => member.user);

    return {
      userId,
      workspaceId,
      generatedAt: now.toISOString(),
      now,
      prompt,
      normalizedPrompt,
      tasks,
      messages,
      notifications: await this.notificationsService.listWorkspace(workspaceId),
      teamUsers: users,
      targetUser: this.resolveTargetUser(
        dto.targetUserId,
        normalizedPrompt,
        users,
      ),
    };
  }

  private createResult(context: AssistantContext): AssistantResult {
    const intent = this.classifyIntent(context.normalizedPrompt);

    if (this.isActionRequest(context.normalizedPrompt)) {
      return this.createActionPlan(context);
    }

    switch (intent) {
      case 'CHAT_SUMMARY':
        return this.answerChatSummary(context);
      case 'STUCK_WORK_REVIEW':
        return this.answerStuckWork(context);
      case 'REVIEW_QUEUE':
        return this.answerReviewQueue(context);
      case 'PRIORITY_ADJUSTMENT':
        return this.answerPriority(context);
      case 'NOTIFICATION_REVIEW':
        return this.answerNotifications(context);
      case 'WORKFLOW_OPTIMIZATION':
        return this.answerWorkflow(context);
      case 'FOCUS_RECOMMENDATION':
        return this.answerFocus(context);
      case 'SOURCE_SEARCH':
      default:
        return this.answerSourceSearch(context);
    }
  }

  private classifyIntent(prompt: string): AiAssistantIntent {
    if (
      this.hasAny(prompt, [
        'summarize',
        'summary',
        'conversation',
        'chat',
        'thread',
      ])
    ) {
      return 'CHAT_SUMMARY';
    }

    if (
      this.hasAny(prompt, [
        'stuck',
        'blocked',
        'blocker',
        'delay',
        'stale',
        'old',
      ])
    ) {
      return 'STUCK_WORK_REVIEW';
    }

    if (this.hasAny(prompt, ['review', 'approval', 'approve', 'signoff'])) {
      return 'REVIEW_QUEUE';
    }

    if (this.hasAny(prompt, ['priority', 'prioritize', 'urgent', 'raise'])) {
      return 'PRIORITY_ADJUSTMENT';
    }

    if (
      this.hasAny(prompt, ['notification', 'notifications', 'alert', 'alerts'])
    ) {
      return 'NOTIFICATION_REVIEW';
    }

    if (
      this.hasAny(prompt, [
        'optimize',
        'improve',
        'workflow',
        'bottleneck',
        'process',
      ])
    ) {
      return 'WORKFLOW_OPTIMIZATION';
    }

    if (
      this.hasAny(prompt, ['focus', 'next', 'recommend', 'today', 'do first'])
    ) {
      return 'FOCUS_RECOMMENDATION';
    }

    return 'SOURCE_SEARCH';
  }

  private isActionRequest(prompt: string) {
    return (
      prompt.startsWith('notify ') ||
      prompt.startsWith('mark ') ||
      prompt.startsWith('raise ') ||
      prompt.startsWith('tell ') ||
      prompt.startsWith('send ') ||
      prompt.startsWith('ask ') ||
      this.hasAny(prompt, [
        'can you notify',
        'can you mark',
        'can you raise',
        'please notify',
        'please mark',
        'please raise',
        'ask for update',
        'send reminder',
      ])
    );
  }

  private createActionPlan(context: AssistantContext): AssistantResult {
    const actionType = this.resolveActionType(context.normalizedPrompt);
    const matchedTasks = this.matchTasks(context).slice(0, maxAffectedItems);
    const fallbackTasks = this.defaultActionTasks(context);
    const tasks = matchedTasks.length ? matchedTasks : fallbackTasks;
    const users = context.targetUser ? [context.targetUser] : [];

    return {
      intent: 'ACTION_REQUEST',
      mode: 'action_plan',
      answer:
        'I prepared an approval-required action plan from your request. No task, message, notification, or workflow action was executed automatically.',
      confidence: tasks.length || users.length ? 78 : 58,
      evidence: [
        {
          label: 'Request type',
          value: this.actionLabel(actionType),
        },
        {
          label: 'Matched tasks',
          value: tasks.length,
        },
        {
          label: 'Matched users',
          value: users.length,
        },
      ],
      affected: this.createAffected({
        tasks,
        users,
      }),
      suggestedActions: [this.action(actionType, this.actionLabel(actionType))],
      limitations: [
        'The assistant does not execute actions automatically.',
        'Approval and execution wiring can be added as a separate workflow step.',
      ],
    };
  }

  private answerFocus(context: AssistantContext): AssistantResult {
    const activeTasks = context.tasks.filter(
      (task) => task.status !== TaskStatus.COMPLETED,
    );
    const delayedReviewTasks = activeTasks.filter(
      (task) =>
        task.status === TaskStatus.REVIEW &&
        this.daysSince(task.updatedAt, context.now) >= 2,
    );
    const staleHighPriorityTasks = activeTasks.filter(
      (task) =>
        highPriorityValues.includes(task.priority) &&
        this.daysSince(task.updatedAt, context.now) >= staleTaskDays,
    );
    const urgentTasks = activeTasks.filter(
      (task) => task.priority === TaskPriority.URGENT,
    );
    const focusTasks = [
      ...delayedReviewTasks,
      ...staleHighPriorityTasks,
      ...urgentTasks,
      ...activeTasks,
    ].filter(
      (task, index, tasks) =>
        tasks.findIndex((item) => item.id === task.id) === index,
    );

    if (!focusTasks.length) {
      return this.emptyAnswer(
        context,
        'FOCUS_RECOMMENDATION',
        'No active tasks are available for a focus recommendation yet.',
      );
    }

    return {
      intent: 'FOCUS_RECOMMENDATION',
      mode: 'answer',
      answer:
        'Start with delayed review items, stale high-priority work, and urgent active tasks before expanding the backlog.',
      confidence:
        delayedReviewTasks.length || staleHighPriorityTasks.length ? 82 : 68,
      evidence: [
        {
          label: 'Delayed review tasks',
          value: delayedReviewTasks.length,
        },
        {
          label: 'Stale high-priority tasks',
          value: staleHighPriorityTasks.length,
        },
        {
          label: 'Urgent active tasks',
          value: urgentTasks.length,
        },
      ],
      affected: this.createAffected({
        tasks: focusTasks.slice(0, maxAffectedItems),
      }),
      suggestedActions: [
        this.action('REVIEW_TASK_QUEUE', 'Review focus queue'),
        this.action('ASK_FOR_UPDATE', 'Ask for update on stale focus items'),
      ],
      limitations: [
        'Deadlines and dependencies are not available in the current task schema.',
      ],
    };
  }

  private answerStuckWork(context: AssistantContext): AssistantResult {
    const stuckTasks = context.tasks.filter(
      (task) =>
        task.status !== TaskStatus.COMPLETED &&
        this.daysSince(task.updatedAt, context.now) >= staleTaskDays,
    );

    if (!stuckTasks.length) {
      return this.emptyAnswer(
        context,
        'STUCK_WORK_REVIEW',
        `No active tasks are older than ${staleTaskDays} days without an update.`,
      );
    }

    return {
      intent: 'STUCK_WORK_REVIEW',
      mode: 'answer',
      answer:
        'These tasks look stuck because their status is still active and their update timestamp is old.',
      confidence: 76 + Math.min(14, stuckTasks.length * 3),
      evidence: [
        {
          label: 'Stale active tasks',
          value: stuckTasks.length,
          detail: `No update for at least ${staleTaskDays} days.`,
        },
      ],
      affected: this.createAffected({
        tasks: this.oldestUpdatedFirst(stuckTasks).slice(0, maxAffectedItems),
      }),
      suggestedActions: [
        this.action('ASK_FOR_UPDATE', 'Ask for update on stuck tasks'),
        this.action('MARK_AS_BLOCKED', 'Mark blocked after approval'),
      ],
      limitations: [
        'The current schema does not store explicit blocker reasons.',
      ],
    };
  }

  private answerReviewQueue(context: AssistantContext): AssistantResult {
    const reviewTasks = this.oldestUpdatedFirst(
      context.tasks.filter((task) => task.status === TaskStatus.REVIEW),
    );

    if (!reviewTasks.length) {
      return this.emptyAnswer(
        context,
        'REVIEW_QUEUE',
        'There are no tasks currently in review.',
      );
    }

    return {
      intent: 'REVIEW_QUEUE',
      mode: 'answer',
      answer:
        'The oldest review tasks should be cleared first so completed work can move out of the workflow.',
      confidence: 74 + Math.min(16, reviewTasks.length * 3),
      evidence: [
        {
          label: 'Review tasks',
          value: reviewTasks.length,
        },
        {
          label: 'Oldest review age',
          value: `${this.daysSince(reviewTasks[0].updatedAt, context.now)} days`,
        },
      ],
      affected: this.createAffected({
        tasks: reviewTasks.slice(0, maxAffectedItems),
      }),
      suggestedActions: [
        this.action('NOTIFY_REVIEWER', 'Notify reviewer for review queue'),
      ],
      limitations: [
        'Reviewer assignment is not available yet, so this targets review items rather than a named reviewer.',
      ],
    };
  }

  private answerPriority(context: AssistantContext): AssistantResult {
    const matchedTasks = this.matchTasks(context);
    const priorityTasks = (
      matchedTasks.length ? matchedTasks : context.tasks
    ).filter((task) => task.status !== TaskStatus.COMPLETED);
    const inactiveUrgent = priorityTasks.filter(
      (task) =>
        task.priority === TaskPriority.URGENT &&
        task.status !== TaskStatus.IN_PROGRESS,
    );
    const staleHigh = priorityTasks.filter(
      (task) =>
        highPriorityValues.includes(task.priority) &&
        this.daysSince(task.updatedAt, context.now) >= staleTaskDays,
    );

    if (!priorityTasks.length) {
      return this.emptyAnswer(
        context,
        'PRIORITY_ADJUSTMENT',
        'No active tasks are available for priority analysis.',
      );
    }

    return {
      intent: 'PRIORITY_ADJUSTMENT',
      mode: 'answer',
      answer:
        inactiveUrgent.length || staleHigh.length
          ? 'Priority and workflow status are not fully aligned. Review urgent inactive work and stale high-priority items first.'
          : 'The current priority order does not show urgent inactive or stale high-priority conflicts.',
      confidence: inactiveUrgent.length || staleHigh.length ? 80 : 66,
      evidence: [
        {
          label: 'Urgent inactive tasks',
          value: inactiveUrgent.length,
        },
        {
          label: 'Stale high-priority tasks',
          value: staleHigh.length,
        },
      ],
      affected: this.createAffected({
        tasks: [...inactiveUrgent, ...staleHigh, ...priorityTasks].slice(
          0,
          maxAffectedItems,
        ),
      }),
      suggestedActions: [
        this.action('RAISE_PRIORITY', 'Raise priority after approval'),
        this.action('REVIEW_TASK_QUEUE', 'Review priority queue'),
      ],
      limitations: [
        'Deadlines and dependencies are not available yet, so priority advice uses status, priority, and age.',
      ],
    };
  }

  private answerNotifications(context: AssistantContext): AssistantResult {
    const unreadNotifications = context.notifications.filter(
      (notification) => !notification.read,
    );
    const recentNotifications = context.notifications.filter(
      (notification) =>
        this.hoursSince(new Date(notification.createdAt), context.now) <= 24,
    );

    return {
      intent: 'NOTIFICATION_REVIEW',
      mode: 'answer',
      answer:
        unreadNotifications.length || recentNotifications.length
          ? 'Notification attention should start with unread task and message notifications.'
          : 'There are no unread or recent notifications available for analysis right now.',
      confidence: context.notifications.length ? 70 : 48,
      evidence: [
        {
          label: 'Unread notifications',
          value: unreadNotifications.length,
        },
        {
          label: 'Recent notifications',
          value: recentNotifications.length,
        },
      ],
      affected: this.createAffected({}),
      suggestedActions: [
        this.action('REVIEW_TASK_QUEUE', 'Review notification-driven work'),
      ],
      limitations: [
        'Notifications are currently in-memory, so historical notification analysis is limited.',
      ],
    };
  }

  private answerWorkflow(context: AssistantContext): AssistantResult {
    const activeTasks = context.tasks.filter(
      (task) => task.status !== TaskStatus.COMPLETED,
    );
    const reviewTasks = activeTasks.filter(
      (task) => task.status === TaskStatus.REVIEW,
    );
    const inProgressTasks = activeTasks.filter(
      (task) => task.status === TaskStatus.IN_PROGRESS,
    );
    const staleTasks = activeTasks.filter(
      (task) => this.daysSince(task.updatedAt, context.now) >= staleTaskDays,
    );

    return {
      intent: 'WORKFLOW_OPTIMIZATION',
      mode: 'answer',
      answer:
        'The best workflow improvement is to reduce stale active work and clear review items before starting more tasks.',
      confidence: activeTasks.length ? 72 : 50,
      evidence: [
        {
          label: 'Active tasks',
          value: activeTasks.length,
        },
        {
          label: 'In-progress tasks',
          value: inProgressTasks.length,
        },
        {
          label: 'Review tasks',
          value: reviewTasks.length,
        },
        {
          label: 'Stale active tasks',
          value: staleTasks.length,
        },
      ],
      affected: this.createAffected({
        tasks: this.oldestUpdatedFirst([...reviewTasks, ...staleTasks]).slice(
          0,
          maxAffectedItems,
        ),
      }),
      suggestedActions: [
        this.action(
          'SUGGEST_WORKFLOW_IMPROVEMENT',
          'Suggest finish-first workflow improvement',
        ),
      ],
      limitations: [
        'Workflow movement is inferred from task status and updated timestamps until activity logs are added.',
      ],
    };
  }

  private answerChatSummary(context: AssistantContext): AssistantResult {
    const targetUser =
      context.targetUser ?? this.mostActiveConversationUser(context);
    const messages = targetUser
      ? this.messagesForUser(context.messages, context.userId, targetUser.id)
      : [];
    const recentMessages = [...messages]
      .sort(
        (first, second) =>
          first.createdAt.getTime() - second.createdAt.getTime(),
      )
      .slice(-10);

    if (!targetUser || !messages.length) {
      return this.emptyAnswer(
        context,
        'CHAT_SUMMARY',
        'No persisted conversation messages were found for a source-backed summary.',
      );
    }

    const blockers = this.countKeywordMatches(messages, [
      'blocked',
      'blocker',
      'stuck',
      'waiting',
      'issue',
    ]);
    const actions = this.countKeywordMatches(messages, [
      'action',
      'please',
      'should',
      'todo',
      'need to',
      'will',
    ]);
    const decisions = this.countKeywordMatches(messages, [
      'agreed',
      'approved',
      'confirmed',
      'decided',
      'decision',
    ]);

    return {
      intent: 'CHAT_SUMMARY',
      mode: 'answer',
      answer: `Conversation with ${this.userLabel(
        targetUser,
      )} has ${messages.length} persisted message${
        messages.length === 1 ? '' : 's'
      }. Detected ${decisions} decision signal${
        decisions === 1 ? '' : 's'
      }, ${blockers} blocker signal${blockers === 1 ? '' : 's'}, and ${actions} action signal${
        actions === 1 ? '' : 's'
      } from message text.`,
      confidence: messages.length >= 3 ? 74 : 58,
      evidence: [
        {
          label: 'Messages analyzed',
          value: messages.length,
        },
        {
          label: 'Decision signals',
          value: decisions,
        },
        {
          label: 'Blocker signals',
          value: blockers,
        },
        {
          label: 'Action signals',
          value: actions,
        },
      ],
      affected: this.createAffected({
        messages: recentMessages,
        users: [targetUser],
      }),
      suggestedActions: [
        this.action('SUMMARIZE_THREAD', 'Summarize selected thread'),
      ],
      limitations: [
        'Summary extraction is source-backed and only uses persisted messages.',
      ],
    };
  }

  private answerSourceSearch(context: AssistantContext): AssistantResult {
    const tasks = this.matchTasks(context);
    const messages = this.matchMessages(context);
    const users = this.matchUsers(context);

    if (!tasks.length && !messages.length && !users.length) {
      return this.emptyAnswer(
        context,
        'SOURCE_SEARCH',
        'I could not find source-backed task, message, or user matches for that request.',
      );
    }

    return {
      intent: 'SOURCE_SEARCH',
      mode: 'answer',
      answer: `I found ${tasks.length} task match${
        tasks.length === 1 ? '' : 'es'
      }, ${messages.length} message match${messages.length === 1 ? '' : 'es'}, and ${
        users.length
      } user match${users.length === 1 ? '' : 'es'} related to your request.`,
      confidence: Math.min(
        82,
        54 + (tasks.length + messages.length + users.length) * 4,
      ),
      evidence: [
        {
          label: 'Matched tasks',
          value: tasks.length,
        },
        {
          label: 'Matched messages',
          value: messages.length,
        },
        {
          label: 'Matched users',
          value: users.length,
        },
      ],
      affected: this.createAffected({
        tasks: tasks.slice(0, maxAffectedItems),
        messages: messages.slice(0, maxAffectedItems),
        users: users.slice(0, maxAffectedItems),
      }),
      suggestedActions: [
        this.action('REVIEW_TASK_QUEUE', 'Review matched workspace items'),
      ],
      limitations: [
        'Semantic search is not enabled yet, so matching uses source text from tasks, users, and recent messages.',
      ],
    };
  }

  private emptyAnswer(
    context: AssistantContext,
    intent: AiAssistantIntent,
    answer: string,
  ): AssistantResult {
    return {
      intent,
      mode: 'answer',
      answer,
      confidence: 52,
      evidence: [
        {
          label: 'Tasks available',
          value: context.tasks.length,
        },
        {
          label: 'Messages available',
          value: context.messages.length,
        },
        {
          label: 'Notifications available',
          value: context.notifications.length,
        },
      ],
      affected: this.createAffected({}),
      suggestedActions: [
        this.action('NO_ACTION', 'No immediate action needed'),
      ],
      limitations: [
        'The assistant only answers from available workspace data.',
      ],
    };
  }

  private resolveTargetUser(
    targetUserId: string | undefined,
    prompt: string,
    users: AiAffectedUser[],
  ) {
    if (targetUserId) {
      return users.find((user) => user.id === targetUserId) ?? null;
    }

    return (
      users.find((user) => {
        const name = user.name?.toLowerCase();
        const email = user.email?.toLowerCase();

        return Boolean(
          (name && prompt.includes(name)) || (email && prompt.includes(email)),
        );
      }) ?? null
    );
  }

  private mostActiveConversationUser(context: AssistantContext) {
    const counts = new Map<string, number>();

    for (const message of context.messages) {
      const otherUserId =
        message.senderId === context.userId
          ? message.receiverId
          : message.senderId;
      counts.set(otherUserId, (counts.get(otherUserId) ?? 0) + 1);
    }

    const [mostActiveUserId] =
      [...counts.entries()].sort((first, second) => second[1] - first[1])[0] ??
      [];

    if (!mostActiveUserId) {
      return null;
    }

    return (
      context.teamUsers.find((user) => user.id === mostActiveUserId) ?? null
    );
  }

  private messagesForUser(
    messages: MessageRecord[],
    currentUserId: string,
    otherUserId: string,
  ) {
    return messages.filter(
      (message) =>
        (message.senderId === currentUserId &&
          message.receiverId === otherUserId) ||
        (message.senderId === otherUserId &&
          message.receiverId === currentUserId),
    );
  }

  private matchTasks(context: AssistantContext) {
    const tokens = this.searchTokens(context.normalizedPrompt);

    if (!tokens.length) {
      return [];
    }

    return context.tasks.filter((task) => {
      const searchable =
        `${task.title} ${task.description ?? ''} ${task.status} ${
          task.priority
        }`.toLowerCase();

      return tokens.some((token) => searchable.includes(token));
    });
  }

  private matchMessages(context: AssistantContext) {
    const tokens = this.searchTokens(context.normalizedPrompt);

    if (!tokens.length) {
      return [];
    }

    return context.messages.filter((message) => {
      const searchable =
        `${message.content} ${this.userLabel(message.sender)} ${this.userLabel(
          message.receiver,
        )}`.toLowerCase();

      return tokens.some((token) => searchable.includes(token));
    });
  }

  private matchUsers(context: AssistantContext) {
    const tokens = this.searchTokens(context.normalizedPrompt);

    if (!tokens.length) {
      return [];
    }

    return context.teamUsers.filter((user) => {
      const searchable = `${user.name ?? ''} ${user.email ?? ''}`.toLowerCase();

      return tokens.some((token) => searchable.includes(token));
    });
  }

  private defaultActionTasks(context: AssistantContext) {
    const activeTasks = context.tasks.filter(
      (task) => task.status !== TaskStatus.COMPLETED,
    );

    return this.oldestUpdatedFirst(
      activeTasks.filter(
        (task) =>
          task.status === TaskStatus.REVIEW ||
          highPriorityValues.includes(task.priority) ||
          this.daysSince(task.updatedAt, context.now) >= staleTaskDays,
      ),
    ).slice(0, maxAffectedItems);
  }

  private resolveActionType(prompt: string): AiSuggestedActionType {
    if (this.hasAny(prompt, ['notify', 'remind'])) {
      return 'NOTIFY_REVIEWER';
    }

    if (this.hasAny(prompt, ['raise', 'priority', 'urgent'])) {
      return 'RAISE_PRIORITY';
    }

    if (this.hasAny(prompt, ['blocked', 'blocker', 'mark'])) {
      return 'MARK_AS_BLOCKED';
    }

    if (this.hasAny(prompt, ['summarize', 'summary'])) {
      return 'SUMMARIZE_THREAD';
    }

    if (this.hasAny(prompt, ['update', 'ask'])) {
      return 'ASK_FOR_UPDATE';
    }

    return 'SUGGEST_WORKFLOW_IMPROVEMENT';
  }

  private actionLabel(type: AiSuggestedActionType) {
    const labels: Record<AiSuggestedActionType, string> = {
      NOTIFY_REVIEWER: 'Notify reviewer after approval',
      RAISE_PRIORITY: 'Raise priority after approval',
      MARK_AS_BLOCKED: 'Mark as blocked after approval',
      ASK_FOR_UPDATE: 'Ask for update after approval',
      SUMMARIZE_THREAD: 'Summarize thread',
      SUGGEST_WORKFLOW_IMPROVEMENT: 'Suggest workflow improvement',
      REVIEW_TASK_QUEUE: 'Review task queue',
      NO_ACTION: 'No immediate action needed',
    };

    return labels[type];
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

  private createAffected({
    tasks = [],
    messages = [],
    users = [],
  }: {
    tasks?: TaskRecord[];
    messages?: MessageRecord[];
    users?: AiAffectedUser[];
  }): AiAffectedEntities {
    return {
      tasks: tasks
        .slice(0, maxAffectedItems)
        .map((task) => this.toAffectedTask(task)),
      messages: messages
        .slice(0, maxAffectedItems)
        .map((message) => this.toAffectedMessage(message)),
      users: this.uniqueUsers(users).slice(0, maxAffectedItems),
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

  private searchTokens(prompt: string) {
    return prompt
      .replace(/[^a-z0-9@\s.-]/g, ' ')
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length >= 3 && !stopWords.has(token));
  }

  private countKeywordMatches(messages: MessageRecord[], keywords: string[]) {
    return messages.filter((message) => {
      const content = message.content.toLowerCase();

      return keywords.some((keyword) => content.includes(keyword));
    }).length;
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

  private hasAny(value: string, keywords: string[]) {
    return keywords.some((keyword) => value.includes(keyword));
  }

  private userLabel(user: AiAffectedUser) {
    return user.name?.trim() || user.email?.trim() || 'Workspace user';
  }

  private preview(content: string) {
    const normalized = content.replace(/\s+/g, ' ').trim();

    if (normalized.length <= 140) {
      return normalized;
    }

    return `${normalized.slice(0, 137)}...`;
  }

  private clampConfidence(confidence: number) {
    return Math.max(0, Math.min(100, Math.round(confidence)));
  }

  private createResponseId(prompt: string, generatedAt: string) {
    const slug = prompt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);

    return `assistant-${slug || 'request'}-${Date.parse(generatedAt)}`;
  }
}
