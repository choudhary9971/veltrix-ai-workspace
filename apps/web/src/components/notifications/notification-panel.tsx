"use client";

import { Bell, CheckCheck, Inbox } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getSocket, type RealtimeNotification } from "@/lib/socket";
import api from "@/lib/axios";

import NotificationItem from "./notification-item";

type Props = {
  notifications?: RealtimeNotification[];
  onNotificationsChange?: (notifications: RealtimeNotification[]) => void;
  onUnreadChange?: (count: number) => void;
};

const initialNotifications: RealtimeNotification[] = [];

export default function NotificationPanel({
  notifications,
  onNotificationsChange,
  onUnreadChange,
}: Props) {
  const [localItems, setLocalItems] =
    useState<RealtimeNotification[]>(initialNotifications);
  const [loading, setLoading] = useState(true);

  const items = notifications ?? localItems;
  const controlled = notifications !== undefined;

  const updateItems = useCallback(
    (updater: (current: RealtimeNotification[]) => RealtimeNotification[]) => {
      const next = updater(items);

      if (controlled) {
        onNotificationsChange?.(next);
        return;
      }

      setLocalItems(next);
    },
    [controlled, items, onNotificationsChange],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadNotifications() {
      try {
        const response =
          await api.get<RealtimeNotification[]>("/notifications");

        if (cancelled) {
          return;
        }

        if (controlled) {
          onNotificationsChange?.(response.data);
        } else {
          setLocalItems(response.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadNotifications();

    return () => {
      cancelled = true;
    };
  }, [controlled, onNotificationsChange]);

  useEffect(() => {
    const socket = getSocket();

    if (!socket) {
      return;
    }

    function handleNotification(notification: RealtimeNotification) {
      updateItems((current) =>
        current.some((item) => item.id === notification.id)
          ? current
          : [notification, ...current],
      );
    }

    socket.on("notification", handleNotification);

    return () => {
      socket.off("notification", handleNotification);
    };
  }, [updateItems]);

  useEffect(() => {
    onNotificationsChange?.(items);
    onUnreadChange?.(items.filter((item) => !item.read).length);
  }, [items, onNotificationsChange, onUnreadChange]);

  const unread = items.filter((item) => !item.read);
  const earlier = items.filter((item) => item.read);

  async function markAllRead() {
    updateItems((current) =>
      current.map((item) => ({
        ...item,
        read: true,
      })),
    );

    try {
      await api.patch("/notifications/read");
    } catch (error) {
      console.error(error);
    }

    getSocket()?.emit("mark-notifications-read");
  }

  return (
    <section className="rounded-[32px] border border-white/70 bg-white/65 p-4 shadow-lg shadow-violet-950/5 backdrop-blur-2xl sm:p-6">
      <header className="sticky top-20 z-10 -mx-4 -mt-4 flex flex-col gap-4 border-b border-white/70 bg-white/80 px-4 py-4 backdrop-blur-2xl sm:-mx-6 sm:-mt-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-600/20">
            <Bell className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Notification Center
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              {unread.length} unread updates
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={markAllRead}
          disabled={!unread.length}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-violet-200 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCheck className="h-4 w-4" />
          Mark all read
        </button>
      </header>

      {loading ? (
        <div className="flex min-h-[320px] items-center justify-center text-sm font-medium text-zinc-500">
          Loading notifications...
        </div>
      ) : !items.length ? (
        <div className="flex min-h-[320px] items-center justify-center text-center">
          <div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-zinc-400 shadow-sm">
              <Inbox className="h-5 w-5" />
            </div>

            <h3 className="mt-4 text-base font-semibold">No notifications</h3>

            <p className="mt-2 text-sm text-zinc-500">
              Realtime task and team updates will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-7">
          <NotificationGroup title="New" items={unread} />

          <NotificationGroup title="Earlier" items={earlier} />
        </div>
      )}
    </section>
  );
}

function NotificationGroup({
  title,
  items,
}: {
  title: string;
  items: RealtimeNotification[];
}) {
  if (!items.length) {
    return null;
  }

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </h3>

      <div className="space-y-3">
        {items.map((notification) => (
          <NotificationItem key={notification.id} notification={notification} />
        ))}
      </div>
    </div>
  );
}
