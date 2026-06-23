import {
  Bell,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  SquareCheck,
} from "lucide-react";

import type { RealtimeNotification } from "@/lib/socket";

type Props = {
  notification: RealtimeNotification;
};

function formatTime(value: string) {
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  const minutes = Math.max(
    1,
    Math.round(diff / 60000),
  );

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function NotificationTypeIcon({
  type,
}: {
  type: RealtimeNotification["type"];
}) {
  if (type === "Task") {
    return <SquareCheck className="h-4 w-4" />;
  }

  if (type === "Message") {
    return (
      <MessageSquare className="h-4 w-4" />
    );
  }

  if (type === "Mention") {
    return <Sparkles className="h-4 w-4" />;
  }

  return <Bell className="h-4 w-4" />;
}

export default function NotificationItem({
  notification,
}: Props) {
  return (
    <article
      className={`rounded-[24px] border p-4 shadow-lg shadow-violet-950/5 backdrop-blur-2xl transition hover:-translate-y-0.5 hover:shadow-xl ${
        notification.read
          ? "border-white/70 bg-white/75"
          : "border-violet-200 bg-violet-50/85"
      }`}
    >
      <div className="flex gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
            notification.read
              ? "bg-white text-zinc-500 ring-1 ring-zinc-100"
              : "bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-600/20"
          }`}
        >
          {notification.read ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <NotificationTypeIcon
              type={notification.type}
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-zinc-900">
              {notification.title}
            </h3>

            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-violet-700 ring-1 ring-violet-100">
              {notification.type}
            </span>
          </div>

          <p className="mt-2 text-sm leading-6 text-zinc-500">
            {notification.description}
          </p>

          <time className="mt-3 block text-xs font-medium text-zinc-400">
            {formatTime(notification.createdAt)}
          </time>
        </div>
      </div>
    </article>
  );
}
