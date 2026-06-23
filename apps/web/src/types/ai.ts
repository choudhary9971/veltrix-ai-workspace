export type AiInsightType =
  | "WORKFLOW_BOTTLENECK"
  | "STUCK_TASK"
  | "PRIORITY_CONFLICT"
  | "LOW_COMPLETION_MOMENTUM"
  | "REVIEW_DELAY"
  | "MESSAGE_ACTIVITY_SPIKE"
  | "NOTIFICATION_SURGE"
  | "WORKSPACE_TREND"
  | "PRODUCTIVITY_RISK"
  | "PRIORITY_RECOMMENDATION";

export type AiInsightSeverity =
  | "low"
  | "medium"
  | "high";

export type AiSuggestedActionType =
  | "NOTIFY_REVIEWER"
  | "RAISE_PRIORITY"
  | "MARK_AS_BLOCKED"
  | "ASK_FOR_UPDATE"
  | "SUMMARIZE_THREAD"
  | "SUGGEST_WORKFLOW_IMPROVEMENT"
  | "REVIEW_TASK_QUEUE"
  | "NO_ACTION";

export type AiEvidence = {
  label: string;
  value: string | number;
  detail?: string;
};

export type AiAffectedTask = {
  id: string;
  title: string;
  status: string;
  priority: string;
  ageDays: number;
  updatedAt: string;
};

export type AiAffectedMessage = {
  id: string;
  preview: string;
  senderId: string;
  receiverId: string;
  createdAt: string;
};

export type AiAffectedUser = {
  id: string;
  name?: string | null;
  email?: string | null;
};

export type AiAffectedEntities = {
  tasks: AiAffectedTask[];
  messages: AiAffectedMessage[];
  users: AiAffectedUser[];
};

export type AiSuggestedAction = {
  type: AiSuggestedActionType;
  label: string;
  requiresApproval: true;
};

export type AiInsight = {
  id: string;
  type: AiInsightType;
  severity: AiInsightSeverity;
  title: string;
  insight: string;
  recommendation: string;
  confidence: number;
  evidence: AiEvidence[];
  affected: AiAffectedEntities;
  suggestedAction: AiSuggestedAction;
  createdAt: string;
};

export type AiWorkspaceMetrics = {
  totalTasks: number;
  activeTasks: number;
  completedTasks: number;
  completionRate: number;
  staleTaskCount: number;
  reviewTaskCount: number;
  highPriorityActiveCount: number;
  recentMessageCount: number;
  notificationCount: number;
  unreadNotificationCount: number;
  onlineUserCount: number;
};

export type AiWorkspaceInsightsResponse = {
  generatedAt: string;
  summary: string;
  metrics: AiWorkspaceMetrics;
  insights: AiInsight[];
  suggestedActions: AiSuggestedAction[];
};

export type AiProductivityAnalysisResponse = {
  generatedAt: string;
  summary: string;
  metrics: AiWorkspaceMetrics;
  insights: AiInsight[];
};

export type AiPriorityRecommendationsResponse = {
  generatedAt: string;
  recommendations: AiInsight[];
};

export type AiChatSummaryResponse = {
  generatedAt: string;
  conversationWith: AiAffectedUser | null;
  messageCount: number;
  dateRange: {
    from: string | null;
    to: string | null;
  };
  summary: string;
  decisions: string[];
  blockers: string[];
  followUps: string[];
  actionItems: string[];
  affected: AiAffectedEntities;
  evidence: AiEvidence[];
};

export type AiAssistantIntent =
  | "FOCUS_RECOMMENDATION"
  | "STUCK_WORK_REVIEW"
  | "REVIEW_QUEUE"
  | "PRIORITY_ADJUSTMENT"
  | "CHAT_SUMMARY"
  | "NOTIFICATION_REVIEW"
  | "WORKFLOW_OPTIMIZATION"
  | "SOURCE_SEARCH"
  | "ACTION_REQUEST";

export type AiAssistantMode =
  | "answer"
  | "action_plan";

export type AiAssistantResponse = {
  id: string;
  generatedAt: string;
  prompt: string;
  intent: AiAssistantIntent;
  mode: AiAssistantMode;
  answer: string;
  confidence: number;
  evidence: AiEvidence[];
  affected: AiAffectedEntities;
  suggestedActions: AiSuggestedAction[];
  approvalRequired: true;
  limitations: string[];
};
