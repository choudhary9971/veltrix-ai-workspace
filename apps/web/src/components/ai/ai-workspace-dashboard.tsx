"use client";

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import api from "@/lib/axios";
import type {
  AiAssistantResponse,
  AiChatSummaryResponse,
  AiInsight,
  AiPriorityRecommendationsResponse,
  AiProductivityAnalysisResponse,
  AiSuggestedAction,
  AiWorkspaceInsightsResponse,
} from "@/types/ai";

import AiAssistantPanel from "./ai-assistant-panel";
import AiInsightCard from "./ai-insight-card";

type ApiUser = {
  id: string;
  name?: string | null;
  email: string;
};

const bottleneckTypes = new Set([
  "WORKFLOW_BOTTLENECK",
  "STUCK_TASK",
  "REVIEW_DELAY",
]);

const workspaceSignalTypes = new Set([
  "MESSAGE_ACTIVITY_SPIKE",
  "NOTIFICATION_SURGE",
  "WORKSPACE_TREND",
]);

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(
    value,
  );
}

function formatDate(value: string | null) {
  if (!value) {
    return "No activity";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function memberLabel(member: ApiUser) {
  return (
    member.name?.trim() ||
    member.email?.trim() ||
    "Team member"
  );
}

function uniqueActions(
  insights: AiInsight[],
  extraActions: AiSuggestedAction[] = [],
) {
  const actions = [
    ...extraActions,
    ...insights.map(
      (insight) => insight.suggestedAction,
    ),
  ];
  const seen = new Set<string>();

  return actions.filter((action) => {
    const key = `${action.type}-${action.label}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

export default function AiWorkspaceDashboard() {
  const [
    workspaceInsights,
    setWorkspaceInsights,
  ] =
    useState<AiWorkspaceInsightsResponse | null>(
      null,
    );
  const [
    productivityAnalysis,
    setProductivityAnalysis,
  ] =
    useState<AiProductivityAnalysisResponse | null>(
      null,
    );
  const [
    priorityRecommendations,
    setPriorityRecommendations,
  ] =
    useState<AiPriorityRecommendationsResponse | null>(
      null,
    );
  const [teamMembers, setTeamMembers] =
    useState<ApiUser[]>([]);
  const [
    selectedUserId,
    setSelectedUserId,
  ] = useState<string | null>(null);
  const [chatSummary, setChatSummary] =
    useState<AiChatSummaryResponse | null>(
      null,
    );
  const [
    assistantResponse,
    setAssistantResponse,
  ] =
    useState<AiAssistantResponse | null>(
      null,
    );
  const [loading, setLoading] =
    useState(true);
  const [refreshing, setRefreshing] =
    useState(false);
  const [chatLoading, setChatLoading] =
    useState(false);
  const [error, setError] =
    useState("");
  const [chatError, setChatError] =
    useState("");

  const fetchDashboard = useCallback(
    async (showRefreshState = false) => {
      try {
        if (showRefreshState) {
          setRefreshing(true);
        }

        const [
          workspaceResponse,
          productivityResponse,
          priorityResponse,
          teamResponse,
        ] = await Promise.all([
          api.get<AiWorkspaceInsightsResponse>(
            "/ai/workspace-insights",
          ),
          api.get<AiProductivityAnalysisResponse>(
            "/ai/productivity-analysis",
          ),
          api.get<AiPriorityRecommendationsResponse>(
            "/ai/priority-recommendations",
          ),
          api.get<ApiUser[]>("/users/team"),
        ]);

        setWorkspaceInsights(
          workspaceResponse.data,
        );
        setProductivityAnalysis(
          productivityResponse.data,
        );
        setPriorityRecommendations(
          priorityResponse.data,
        );
        setTeamMembers(teamResponse.data);
        setSelectedUserId(
          (current) =>
            current ??
            teamResponse.data[0]?.id ??
            null,
        );
        setError("");
      } catch (error) {
        console.error(error);
        setError(
          "Could not load AI workspace intelligence. Login again if your session expired.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    const initialFetch =
      window.setTimeout(() => {
        void fetchDashboard();
      }, 0);

    return () => {
      window.clearTimeout(initialFetch);
    };
  }, [fetchDashboard]);

  useEffect(() => {
    if (!selectedUserId) {
      const clearSummary =
        window.setTimeout(() => {
          setChatSummary(null);
        }, 0);

      return () => {
        window.clearTimeout(clearSummary);
      };
    }

    if (typeof window === "undefined") {
      return;
    }

    let cancelled = false;

    async function fetchChatSummary() {
      try {
        setChatLoading(true);
        const response =
          await api.get<AiChatSummaryResponse>(
            `/ai/chat-summary/${selectedUserId}`,
          );

        if (cancelled) {
          return;
        }

        setChatSummary(response.data);
        setChatError("");
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setChatError(
            "Could not summarize this conversation.",
          );
          setChatSummary(null);
        }
      } finally {
        if (!cancelled) {
          setChatLoading(false);
        }
      }
    }

    void fetchChatSummary();

    return () => {
      cancelled = true;
    };
  }, [selectedUserId]);

  const workspaceSignals = useMemo(
    () =>
      workspaceInsights?.insights.filter(
        (insight) =>
          workspaceSignalTypes.has(insight.type),
      ) ?? [],
    [workspaceInsights],
  );

  const bottleneckInsights = useMemo(
    () =>
      workspaceInsights?.insights.filter(
        (insight) =>
          bottleneckTypes.has(insight.type),
      ) ?? [],
    [workspaceInsights],
  );

  const prioritySignals =
    priorityRecommendations?.recommendations ?? [];
  const productivitySignals =
    productivityAnalysis?.insights ?? [];
  const allInsights = [
    ...workspaceSignals,
    ...bottleneckInsights,
    ...productivitySignals,
    ...prioritySignals,
  ];
  const actions = uniqueActions(
    allInsights,
    [
      ...(workspaceInsights?.suggestedActions ??
        []),
      ...(assistantResponse?.suggestedActions ??
        []),
    ],
  );
  const metrics = workspaceInsights?.metrics;

  if (loading) {
    return <AiDashboardLoading />;
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[32px] border border-white/60 bg-white/70 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
        <div className="border-b border-white/70 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600">
                <Sparkles className="h-4 w-4" />
                AI Workspace
              </p>

              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
                Workspace Intelligence
              </h2>

              <p className="mt-3 text-sm leading-6 text-zinc-600">
                {workspaceInsights?.summary ??
                  "Structured intelligence will appear after workspace data is available."}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                fetchDashboard(true)
              }
              disabled={refreshing}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/70 bg-white/85 px-4 text-sm font-semibold text-zinc-700 shadow-lg shadow-violet-950/5 transition duration-300 hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {refreshing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </button>
          </div>
        </div>

        {metrics && (
          <div className="grid gap-px bg-white/60 sm:grid-cols-2 xl:grid-cols-4">
            <MetricTile
              label="Completion"
              value={`${metrics.completionRate}%`}
              detail={`${formatNumber(
                metrics.completedTasks,
              )} of ${formatNumber(
                metrics.totalTasks,
              )} tasks complete`}
              icon={CheckCircle2}
            />
            <MetricTile
              label="Active Work"
              value={formatNumber(
                metrics.activeTasks,
              )}
              detail={`${formatNumber(
                metrics.staleTaskCount,
              )} stale active tasks`}
              icon={Target}
            />
            <MetricTile
              label="Review Load"
              value={formatNumber(
                metrics.reviewTaskCount,
              )}
              detail={`${formatNumber(
                metrics.highPriorityActiveCount,
              )} high-priority active`}
              icon={ClipboardList}
            />
            <MetricTile
              label="Coordination"
              value={formatNumber(
                metrics.recentMessageCount,
              )}
              detail={`${formatNumber(
                metrics.unreadNotificationCount,
              )} unread notifications`}
              icon={MessageSquare}
            />
          </div>
        )}
      </section>

      {error && (
        <div className="flex items-center gap-3 rounded-[24px] border border-rose-100 bg-rose-50/80 px-5 py-4 text-sm font-medium text-rose-700 shadow-lg shadow-rose-950/5">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      <AiAssistantPanel
        members={teamMembers}
        onResponse={setAssistantResponse}
      />

      <InsightSection
        title="Workspace Insights"
        description="Current workspace trends from tasks, notifications, and message activity."
        insights={workspaceSignals}
        emptyTitle="No workspace trend signals"
        emptyDescription="The available workspace data does not show message spikes, notification surges, or trend risks."
      />

      <InsightSection
        title="Workflow Bottlenecks"
        description="Bottlenecks from task status, task age, review load, and workflow movement."
        insights={bottleneckInsights}
        emptyTitle="No bottlenecks detected"
        emptyDescription="Active tasks are not showing stale movement or review pressure right now."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <InsightSection
          title="Productivity Analysis"
          description={
            productivityAnalysis?.summary ??
            "Productivity signals from task momentum and coordination data."
          }
          insights={productivitySignals}
          emptyTitle="No productivity risks"
          emptyDescription="Current data does not show stale work, review overload, or coordination risk."
        />

        <InsightSection
          title="Priority Recommendations"
          description="Priority recommendations based on active status, age, and declared urgency."
          insights={prioritySignals}
          emptyTitle="No priority recommendation"
          emptyDescription="Create active tasks or priority changes to unlock recommendations."
        />
      </div>

      <ChatSummaryPanel
        members={teamMembers}
        selectedUserId={selectedUserId}
        onSelectUser={setSelectedUserId}
        summary={chatSummary}
        loading={chatLoading}
        error={chatError}
      />

      <SuggestedActionsPanel
        actions={actions}
      />
    </div>
  );
}

function MetricTile({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
}) {
  return (
    <div className="bg-white/65 px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-zinc-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold text-zinc-950">
            {value}
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-600/20">
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-3 text-sm text-zinc-500">
        {detail}
      </p>
    </div>
  );
}

function InsightSection({
  title,
  description,
  insights,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  description: string;
  insights: AiInsight[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold tracking-tight text-zinc-950">
          {title}
        </h3>
        <p className="mt-1 text-sm leading-6 text-zinc-500">
          {description}
        </p>
      </div>

      {insights.length ? (
        <div className="grid gap-4">
          {insights.map((insight) => (
            <AiInsightCard
              key={insight.id}
              insight={insight}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
        />
      )}
    </section>
  );
}

function ChatSummaryPanel({
  members,
  selectedUserId,
  onSelectUser,
  summary,
  loading,
  error,
}: {
  members: ApiUser[];
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  summary: AiChatSummaryResponse | null;
  loading: boolean;
  error: string;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold tracking-tight text-zinc-950">
          Chat Summaries
        </h3>
        <p className="mt-1 text-sm leading-6 text-zinc-500">
          Source-backed summaries from persisted team conversations.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <div className="rounded-[32px] border border-white/60 bg-white/75 p-4 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
          <div className="flex items-center gap-2 px-1 text-sm font-semibold text-zinc-950">
            <Users className="h-4 w-4 text-violet-600" />
            Conversations
          </div>

          <div className="mt-4 space-y-2">
            {members.length ? (
              members.map((member) => {
                const selected =
                  selectedUserId === member.id;

                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() =>
                      onSelectUser(member.id)
                    }
                    className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${
                      selected
                        ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
                        : "bg-white/70 text-zinc-700 ring-1 ring-zinc-100 hover:bg-white"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ${
                        selected
                          ? "bg-white/20 text-white"
                          : "bg-violet-50 text-violet-700"
                      }`}
                    >
                      {memberLabel(member)
                        .split(" ")
                        .map(
                          (part) => part[0],
                        )
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {memberLabel(member)}
                      </p>
                      <p
                        className={`truncate text-xs ${
                          selected
                            ? "text-violet-100"
                            : "text-zinc-500"
                        }`}
                      >
                        {member.email}
                      </p>
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="rounded-2xl bg-zinc-50 px-4 py-4 text-sm text-zinc-500 ring-1 ring-zinc-100">
                No team conversations are available yet.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-[32px] border border-white/60 bg-white/75 p-5 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
          {loading ? (
            <div className="flex min-h-64 items-center justify-center text-sm font-medium text-zinc-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Summarizing conversation...
            </div>
          ) : error ? (
            <div className="flex min-h-64 items-center justify-center gap-2 text-sm font-medium text-rose-700">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          ) : summary ? (
            <div>
              <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-sm font-semibold text-violet-600">
                    {summary.conversationWith
                      ?.name ||
                      summary.conversationWith
                        ?.email ||
                      "Conversation"}
                  </p>
                  <h4 className="mt-1 text-xl font-semibold tracking-tight text-zinc-950">
                    Conversation Summary
                  </h4>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-600 ring-1 ring-zinc-200">
                    {summary.messageCount} messages
                  </span>
                  <span className="rounded-full bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-600 ring-1 ring-zinc-200">
                    {formatDate(
                      summary.dateRange.to,
                    )}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-zinc-600">
                {summary.summary}
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <SummaryList
                  title="Decisions"
                  items={summary.decisions}
                  icon={ShieldCheck}
                  emptyText="No explicit decisions detected."
                />
                <SummaryList
                  title="Blockers"
                  items={summary.blockers}
                  icon={AlertCircle}
                  emptyText="No explicit blockers detected."
                />
                <SummaryList
                  title="Follow-ups"
                  items={summary.followUps}
                  icon={RefreshCw}
                  emptyText="No explicit follow-ups detected."
                />
                <SummaryList
                  title="Action Items"
                  items={summary.actionItems}
                  icon={CheckCircle2}
                  emptyText="No explicit action items detected."
                />
              </div>
            </div>
          ) : (
            <EmptyState
              title="No summary selected"
              description="Choose a team conversation to generate a source-backed summary."
            />
          )}
        </div>
      </div>
    </section>
  );
}

function SummaryList({
  title,
  items,
  icon: Icon,
  emptyText,
}: {
  title: string;
  items: string[];
  icon: typeof Activity;
  emptyText: string;
}) {
  return (
    <div className="rounded-[24px] border border-zinc-100 bg-white/70 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
        <Icon className="h-4 w-4 text-violet-600" />
        {title}
      </div>

      <div className="mt-3 space-y-2">
        {items.length ? (
          items.map((item) => (
            <p
              key={item}
              className="text-sm leading-6 text-zinc-600"
            >
              {item}
            </p>
          ))
        ) : (
          <p className="text-sm leading-6 text-zinc-400">
            {emptyText}
          </p>
        )}
      </div>
    </div>
  );
}

function SuggestedActionsPanel({
  actions,
}: {
  actions: AiSuggestedAction[];
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold tracking-tight text-zinc-950">
          Suggested Actions
        </h3>
        <p className="mt-1 text-sm leading-6 text-zinc-500">
          AI recommendations are advisory and require human approval before execution.
        </p>
      </div>

      {actions.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {actions.map((action) => (
            <div
              key={`${action.type}-${action.label}`}
              className="flex items-center justify-between gap-3 rounded-[24px] border border-white/60 bg-white/75 px-4 py-4 shadow-lg shadow-violet-950/5 backdrop-blur-2xl"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-950">
                  {action.label}
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-500">
                  {action.requiresApproval
                    ? "Approval required"
                    : "Review action"}
                </p>
              </div>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
                <Zap className="h-4 w-4" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No suggested actions"
          description="No approval-required AI actions are currently recommended."
        />
      )}
    </section>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-[32px] border border-dashed border-violet-200 bg-white/55 px-5 py-8 text-center shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
        <Sparkles className="h-5 w-5" />
      </div>

      <h4 className="mt-4 text-base font-semibold text-zinc-950">
        {title}
      </h4>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
        {description}
      </p>
    </div>
  );
}

function AiDashboardLoading() {
  return (
    <div className="space-y-5">
      <div className="rounded-[32px] border border-white/60 bg-white/65 p-6 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
        <div className="h-5 w-40 animate-pulse rounded-full bg-violet-100" />
        <div className="mt-4 h-9 w-72 max-w-full animate-pulse rounded-full bg-zinc-100" />
        <div className="mt-4 h-4 w-full max-w-2xl animate-pulse rounded-full bg-zinc-100" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-[32px] border border-white/60 bg-white/65 p-5 shadow-lg shadow-violet-950/5 backdrop-blur-2xl"
          >
            <div className="h-4 w-24 animate-pulse rounded-full bg-zinc-100" />
            <div className="mt-4 h-6 w-56 animate-pulse rounded-full bg-zinc-100" />
            <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-zinc-100" />
            <div className="mt-2 h-4 w-3/4 animate-pulse rounded-full bg-zinc-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
