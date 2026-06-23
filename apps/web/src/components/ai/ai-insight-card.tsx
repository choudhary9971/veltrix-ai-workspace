"use client";

import {
  CheckCircle2,
  Clock3,
  FileText,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

import type { AiInsight } from "@/types/ai";

type Props = {
  insight: AiInsight;
};

const severityStyles = {
  low: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  medium: "bg-amber-50 text-amber-700 ring-amber-200",
  high: "bg-rose-50 text-rose-700 ring-rose-200",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatStatus(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

function userLabel(user: {
  name?: string | null;
  email?: string | null;
}) {
  return (
    user.name?.trim() ||
    user.email?.trim() ||
    "Workspace user"
  );
}

export default function AiInsightCard({
  insight,
}: Props) {
  const affectedTaskCount =
    insight.affected.tasks.length;
  const affectedUserCount =
    insight.affected.users.length;
  const affectedMessageCount =
    insight.affected.messages.length;

  return (
    <article className="group rounded-[32px] border border-white/60 bg-white/75 p-5 shadow-lg shadow-violet-950/5 backdrop-blur-2xl transition duration-300 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-xl hover:shadow-violet-950/10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                severityStyles[
                  insight.severity
                ]
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {formatStatus(
                insight.severity,
              )}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">
              <Sparkles className="h-3.5 w-3.5" />
              {formatStatus(insight.type)}
            </span>
          </div>

          <h3 className="mt-4 text-lg font-semibold tracking-tight text-zinc-950">
            {insight.title}
          </h3>

          <p className="mt-2 text-sm leading-6 text-zinc-600">
            {insight.insight}
          </p>
        </div>

        <div className="w-full shrink-0 sm:w-28">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>Confidence</span>
            <span className="text-zinc-950">
              {insight.confidence}%
            </span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-700"
              style={{
                width: `${insight.confidence}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-zinc-100 pt-4">
        <p className="text-xs font-semibold uppercase text-zinc-400">
          Recommendation
        </p>
        <p className="mt-1 text-sm leading-6 text-zinc-700">
          {insight.recommendation}
        </p>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Evidence
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            {insight.evidence.map((item) => (
              <span
                key={`${item.label}-${item.value}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200"
                title={item.detail}
              >
                <FileText className="h-3.5 w-3.5 text-zinc-400" />
                <span className="truncate">
                  {item.label}: {item.value}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Affected
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
              {affectedTaskCount} task
              {affectedTaskCount === 1
                ? ""
                : "s"}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200">
              <MessageSquare className="h-3.5 w-3.5 text-fuchsia-500" />
              {affectedMessageCount} message
              {affectedMessageCount === 1
                ? ""
                : "s"}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200">
              <Users className="h-3.5 w-3.5 text-cyan-500" />
              {affectedUserCount} user
              {affectedUserCount === 1
                ? ""
                : "s"}
            </span>
          </div>
        </div>
      </div>

      {insight.affected.tasks.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Tasks
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            {insight.affected.tasks.map((task) => (
              <span
                key={task.id}
                className="max-w-full truncate rounded-full bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 ring-1 ring-violet-100"
                title={task.title}
              >
                {task.title} -{" "}
                {formatStatus(task.status)} -{" "}
                {task.priority}
              </span>
            ))}
          </div>
        </div>
      )}

      {insight.affected.users.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Users
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            {insight.affected.users.map((user) => (
              <span
                key={user.id}
                className="max-w-full truncate rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-700 ring-1 ring-cyan-100"
                title={user.email ?? undefined}
              >
                {userLabel(user)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 border-t border-zinc-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500">
          <Clock3 className="h-3.5 w-3.5" />
          {formatDate(insight.createdAt)}
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-600/20">
          <Sparkles className="h-3.5 w-3.5" />
          {insight.suggestedAction.label}
          {insight.suggestedAction
            .requiresApproval && (
            <span className="rounded-full bg-white/20 px-2 py-0.5">
              Approval required
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
