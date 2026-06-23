"use client";

import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useState,
} from "react";

import api from "@/lib/axios";
import type {
  AiAssistantResponse,
  AiSuggestedAction,
} from "@/types/ai";

type ApiUser = {
  id: string;
  name?: string | null;
  email: string;
};

type Props = {
  members: ApiUser[];
  onResponse?: (
    response: AiAssistantResponse,
  ) => void;
};

const promptChips = [
  "What should I focus on today?",
  "Which tasks look stuck?",
  "What needs review?",
  "Summarize the busiest conversation",
  "Suggest a workflow improvement",
  "Prepare an update request for stale work",
];

function formatIntent(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

function memberLabel(member: ApiUser) {
  return (
    member.name?.trim() ||
    member.email?.trim() ||
    "Team member"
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

export default function AiAssistantPanel({
  members,
  onResponse,
}: Props) {
  const [prompt, setPrompt] = useState("");
  const [
    targetUserId,
    setTargetUserId,
  ] = useState("");
  const [response, setResponse] =
    useState<AiAssistantResponse | null>(
      null,
    );
  const [loading, setLoading] =
    useState(false);
  const [error, setError] =
    useState("");

  async function submitPrompt(
    event?: FormEvent<HTMLFormElement>,
  ) {
    event?.preventDefault();

    const nextPrompt = prompt.trim();

    if (!nextPrompt) {
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result =
        await api.post<AiAssistantResponse>(
          "/ai/assistant",
          {
            prompt: nextPrompt,
            targetUserId:
              targetUserId || undefined,
          },
        );

      setResponse(result.data);
      onResponse?.(result.data);
    } catch (error) {
      console.error(error);
      setError(
        "Could not process this AI request.",
      );
    } finally {
      setLoading(false);
    }
  }

  function applyPromptChip(value: string) {
    setPrompt(value);
  }

  return (
    <section className="overflow-hidden rounded-[32px] border border-white/60 bg-white/75 shadow-xl shadow-violet-950/5 backdrop-blur-2xl">
      <div className="grid gap-px bg-white/60 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="bg-white/75 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-600/20">
              <Sparkles className="h-5 w-5" />
            </div>

            <div>
              <p className="text-sm font-semibold text-violet-600">
                Ask Workspace AI
              </p>
              <h3 className="mt-1 text-xl font-semibold tracking-tight text-zinc-950">
                Command Center
              </h3>
            </div>
          </div>

          <form
            onSubmit={submitPrompt}
            className="mt-5 space-y-4"
          >
            <textarea
              value={prompt}
              onChange={(event) =>
                setPrompt(event.target.value)
              }
              rows={5}
              placeholder="What should I focus on today?"
              className="min-h-32 w-full resize-none rounded-[24px] border border-zinc-200 bg-white/85 px-4 py-4 text-sm leading-6 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-violet-300 focus:ring-4 focus:ring-violet-100"
            />

            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={targetUserId}
                onChange={(event) =>
                  setTargetUserId(
                    event.target.value,
                  )
                }
                className="h-12 min-w-0 flex-1 rounded-2xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 outline-none transition focus:border-violet-300 focus:ring-4 focus:ring-violet-100"
              >
                <option value="">
                  Workspace scope
                </option>
                {members.map((member) => (
                  <option
                    key={member.id}
                    value={member.id}
                  >
                    {memberLabel(member)}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={
                  loading || !prompt.trim()
                }
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition duration-300 hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Ask AI
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {promptChips.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() =>
                  applyPromptChip(item)
                }
                className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-100 transition hover:bg-violet-100"
              >
                {item}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}
        </div>

        <div className="bg-white/65 p-5 sm:p-6">
          {loading ? (
            <AssistantLoading />
          ) : response ? (
            <AssistantResponseView
              response={response}
            />
          ) : (
            <div className="flex min-h-80 items-center justify-center rounded-[28px] border border-dashed border-violet-200 bg-white/50 px-5 text-center">
              <div>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
                  <Target className="h-5 w-5" />
                </div>

                <h4 className="mt-4 text-base font-semibold text-zinc-950">
                  Ready for a workspace request
                </h4>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
                  Responses use available tasks,
                  messages, notifications, and
                  analytics signals.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function AssistantResponseView({
  response,
}: {
  response: AiAssistantResponse;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-[28px] border border-white/70 bg-white/80 p-5 shadow-lg shadow-violet-950/5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-100">
                <Sparkles className="h-3.5 w-3.5" />
                {formatIntent(
                  response.intent,
                )}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                Approval required
              </span>
            </div>

            <h4 className="mt-4 text-lg font-semibold tracking-tight text-zinc-950">
              AI Response
            </h4>
          </div>

          <div className="w-full shrink-0 sm:w-28">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
              <span>Confidence</span>
              <span className="text-zinc-950">
                {response.confidence}%
              </span>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                style={{
                  width: `${response.confidence}%`,
                }}
              />
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm leading-6 text-zinc-700">
          {response.answer}
        </p>
      </div>

      <AssistantEvidence response={response} />

      {response.suggestedActions.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Prepared Actions
          </p>

          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {response.suggestedActions.map(
              (action) => (
                <ActionItem
                  key={`${action.type}-${action.label}`}
                  action={action}
                />
              ),
            )}
          </div>
        </div>
      )}

      {response.limitations.length > 0 && (
        <div className="rounded-[24px] border border-amber-100 bg-amber-50/70 p-4">
          <p className="text-xs font-semibold uppercase text-amber-700">
            Limitations
          </p>

          <div className="mt-2 space-y-1">
            {response.limitations.map(
              (limitation) => (
                <p
                  key={limitation}
                  className="text-sm leading-6 text-amber-800"
                >
                  {limitation}
                </p>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AssistantEvidence({
  response,
}: {
  response: AiAssistantResponse;
}) {
  const taskCount =
    response.affected.tasks.length;
  const messageCount =
    response.affected.messages.length;
  const userCount =
    response.affected.users.length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-[24px] border border-zinc-100 bg-white/75 p-4">
        <p className="text-xs font-semibold uppercase text-zinc-400">
          Evidence
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {response.evidence.map((item) => (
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

      <div className="rounded-[24px] border border-zinc-100 bg-white/75 p-4">
        <p className="text-xs font-semibold uppercase text-zinc-400">
          Affected
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 ring-1 ring-violet-100">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {taskCount} task
            {taskCount === 1 ? "" : "s"}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-50 px-3 py-1.5 text-xs font-medium text-fuchsia-700 ring-1 ring-fuchsia-100">
            <MessageSquare className="h-3.5 w-3.5" />
            {messageCount} message
            {messageCount === 1 ? "" : "s"}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-700 ring-1 ring-cyan-100">
            <Users className="h-3.5 w-3.5" />
            {userCount} user
            {userCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {(taskCount > 0 ||
        messageCount > 0 ||
        userCount > 0) && (
        <div className="space-y-3 lg:col-span-2">
          {response.affected.tasks.length >
            0 && (
            <AffectedGroup title="Tasks">
              {response.affected.tasks.map(
                (task) => (
                  <span
                    key={task.id}
                    className="max-w-full truncate rounded-full bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 ring-1 ring-violet-100"
                    title={task.title}
                  >
                    {task.title} - {task.status}
                  </span>
                ),
              )}
            </AffectedGroup>
          )}

          {response.affected.messages.length >
            0 && (
            <AffectedGroup title="Messages">
              {response.affected.messages.map(
                (message) => (
                  <span
                    key={message.id}
                    className="max-w-full truncate rounded-full bg-fuchsia-50 px-3 py-1.5 text-xs font-medium text-fuchsia-700 ring-1 ring-fuchsia-100"
                    title={message.preview}
                  >
                    {message.preview}
                  </span>
                ),
              )}
            </AffectedGroup>
          )}

          {response.affected.users.length >
            0 && (
            <AffectedGroup title="Users">
              {response.affected.users.map(
                (user) => (
                  <span
                    key={user.id}
                    className="max-w-full truncate rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-700 ring-1 ring-cyan-100"
                    title={user.email ?? undefined}
                  >
                    {userLabel(user)}
                  </span>
                ),
              )}
            </AffectedGroup>
          )}
        </div>
      )}
    </div>
  );
}

function AffectedGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-zinc-400">
        {title}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {children}
      </div>
    </div>
  );
}

function ActionItem({
  action,
}: {
  action: AiSuggestedAction;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-violet-50/70 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-violet-950">
          {action.label}
        </p>
        <p className="mt-1 text-xs font-medium text-violet-600">
          {action.requiresApproval
            ? "Approval required"
            : "Prepared"}
        </p>
      </div>

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700 ring-1 ring-violet-100">
        <Zap className="h-4 w-4" />
      </div>
    </div>
  );
}

function AssistantLoading() {
  return (
    <div className="flex min-h-80 items-center justify-center rounded-[28px] border border-white/70 bg-white/60">
      <div className="text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-violet-600" />
        <p className="mt-3 text-sm font-medium text-zinc-500">
          Analyzing workspace data...
        </p>
      </div>
    </div>
  );
}
