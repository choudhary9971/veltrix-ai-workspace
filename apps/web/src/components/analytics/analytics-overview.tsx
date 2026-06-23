"use client";

import {
  CheckCircle2,
  ClipboardList,
  Loader2,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import api from "@/lib/axios";

import AnalyticsCard from "./analytics-card";
import AnalyticsChart, {
  type AnalyticsChartDatum,
} from "./analytics-chart";
import AnalyticsLoading from "./analytics-loading";

type TaskAnalytics = {
  todo: number;
  inProgress: number;
  review: number;
  completed: number;
  total: number;
  completionRate: number;
};

const emptyAnalytics: TaskAnalytics = {
  todo: 0,
  inProgress: 0,
  review: 0,
  completed: 0,
  total: 0,
  completionRate: 0,
};

function formatNumber(value: number) {
  return new Intl.NumberFormat(
    "en-US",
  ).format(value);
}

export default function AnalyticsOverview() {
  const [analytics, setAnalytics] =
    useState<TaskAnalytics | null>(null);
  const [loading, setLoading] =
    useState(true);
  const [refreshing, setRefreshing] =
    useState(false);
  const [error, setError] =
    useState("");

  const fetchAnalytics = useCallback(
    async (showRefreshState = false) => {
      try {
        if (showRefreshState) {
          setRefreshing(true);
        }

        const response =
          await api.get<TaskAnalytics>(
            "/tasks/analytics",
          );

        setError("");
        setAnalytics(response.data);
      } catch (error) {
        console.error(error);
        setError(
          "Could not load analytics. Login again if your session expired.",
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
        fetchAnalytics();
      }, 0);

    const interval = window.setInterval(
      () => fetchAnalytics(),
      30000,
    );
    const handleFocus = () => {
      fetchAnalytics();
    };

    window.addEventListener(
      "focus",
      handleFocus,
    );

    return () => {
      window.clearTimeout(initialFetch);
      window.clearInterval(interval);
      window.removeEventListener(
        "focus",
        handleFocus,
      );
    };
  }, [fetchAnalytics]);

  const data = analytics ?? emptyAnalytics;
  const activeTasks =
    data.todo +
    data.inProgress +
    data.review;

  const chartData =
    useMemo<AnalyticsChartDatum[]>(
      () => [
        {
          key: "todo",
          label: "Pending",
          value: data.todo,
          color: "#8b5cf6",
          softColor: "bg-violet-50",
          description: "Queued work",
        },
        {
          key: "inProgress",
          label: "In Progress",
          value: data.inProgress,
          color: "#06b6d4",
          softColor: "bg-cyan-50",
          description: "Currently moving",
        },
        {
          key: "review",
          label: "Review",
          value: data.review,
          color: "#f59e0b",
          softColor: "bg-amber-50",
          description: "Waiting for signoff",
        },
        {
          key: "completed",
          label: "Completed",
          value: data.completed,
          color: "#ec4899",
          softColor: "bg-fuchsia-50",
          description: "Finished work",
        },
      ],
      [data],
    );

  const summaryCards = [
    {
      title: "Total Tasks",
      value: formatNumber(data.total),
      detail:
        data.total === 0
          ? "No tasks have been created yet."
          : "All tasks in your personal workspace.",
      icon: ClipboardList,
      accent:
        "from-violet-500 to-fuchsia-500 shadow-violet-600/20",
    },
    {
      title: "Completion Rate",
      value: `${data.completionRate}%`,
      detail:
        data.total === 0
          ? "Completion rate starts after your first task."
          : `${formatNumber(
              data.completed,
            )} of ${formatNumber(
              data.total,
            )} tasks are complete.`,
      icon: TrendingUp,
      accent:
        "from-fuchsia-500 to-rose-500 shadow-fuchsia-600/20",
    },
    {
      title: "Active Tasks",
      value: formatNumber(activeTasks),
      detail:
        activeTasks === 0
          ? "No pending, active, or review work right now."
          : "Pending, in-progress, and review work combined.",
      icon: Target,
      accent:
        "from-cyan-500 to-blue-500 shadow-cyan-600/20",
    },
    {
      title: "Completed Tasks",
      value: formatNumber(data.completed),
      detail:
        data.completed === 0
          ? "Completed work will appear here."
          : "Finished tasks across your workspace.",
      icon: CheckCircle2,
      accent:
        "from-emerald-500 to-teal-500 shadow-emerald-600/20",
    },
  ];

  if (loading) {
    return <AnalyticsLoading />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-[32px] border border-white/60 bg-white/65 p-5 shadow-lg shadow-violet-950/5 backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-violet-600">
            Analytics
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
            Real-time productivity dashboard
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-500">
            Live task distribution from your
            authenticated workspace data.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchAnalytics(true)}
          disabled={refreshing}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/70 bg-white/80 px-4 text-sm font-semibold text-zinc-700 shadow-lg shadow-violet-950/5 transition duration-300 hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-[24px] border border-rose-100 bg-rose-50/80 px-5 py-4 text-sm font-medium text-rose-700 shadow-lg shadow-rose-950/5">
          {error}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <AnalyticsChart
          data={chartData}
          total={data.total}
          completionRate={
            data.completionRate
          }
        />

        <section className="rounded-[32px] border border-white/60 bg-white/75 p-6 shadow-2xl shadow-violet-950/10 backdrop-blur-2xl">
          <p className="text-sm font-semibold text-violet-600">
            Completion insights
          </p>

          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
            Workflow health
          </h2>

          <div className="mt-6 space-y-4">
            {chartData.map((item) => {
              const percentage =
                data.total === 0
                  ? 0
                  : Math.round(
                      (item.value /
                        data.total) *
                        100,
                    );

              return (
                <div
                  key={item.key}
                  className={`rounded-2xl ${item.softColor} p-4`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs font-medium uppercase text-zinc-500">
                        {item.description}
                      </p>
                    </div>

                    <p className="text-lg font-semibold text-zinc-950">
                      {formatNumber(
                        item.value,
                      )}
                    </p>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/80">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor:
                          item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <AnalyticsCard
            key={card.title}
            {...card}
          />
        ))}
      </div>
    </div>
  );
}
