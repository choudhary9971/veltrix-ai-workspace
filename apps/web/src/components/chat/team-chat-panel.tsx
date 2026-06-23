"use client";

import { MessageSquare, Wifi, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import {
  getSocket,
  type ChatMessage,
  type RealtimeNotification,
  type RealtimeUser,
} from "@/lib/socket";
import api from "@/lib/axios";

import ChatSidebar from "./chat-sidebar";
import MessageInput from "./message-input";
import MessageList from "./message-list";
import type { TeamMember } from "./team-member-card";

type StoredUser = {
  id?: string;
  name?: string;
  email?: string;
};

type Props = {
  user: StoredUser | null;
  onNotification?: (notification: RealtimeNotification) => void;
  onUnreadChange?: (count: number) => void;
};

const baseMembers: TeamMember[] = [];

function currentUserId(user: StoredUser | null) {
  return user?.id ?? user?.email ?? "current-user";
}

type ApiUser = {
  id: string;
  name?: string | null;
  email: string;
  role?: "OWNER" | "ADMIN" | "MEMBER";
};

function formatRole(role?: string) {
  if (role === "OWNER") {
    return "Owner";
  }

  if (role === "ADMIN") {
    return "Admin";
  }

  return "Team member";
}

function memberFromUser(user: ApiUser): TeamMember {
  return {
    id: user.id,
    name: user.name ?? user.email,
    role: formatRole(user.role),
    email: user.email,
    online: false,
    unread: 0,
  };
}

function belongsToConversation(
  message: ChatMessage,
  currentUserIdValue: string,
  otherUserId: string,
) {
  return (
    (message.senderId === currentUserIdValue &&
      message.receiverId === otherUserId) ||
    (message.senderId === otherUserId &&
      message.receiverId === currentUserIdValue)
  );
}

export default function TeamChatPanel({
  user,
  onNotification,
  onUnreadChange,
}: Props) {
  const userId = currentUserId(user);
  const [members, setMembers] = useState(baseMembers);
  const [activeMember, setActiveMember] = useState<TeamMember | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<RealtimeUser[]>([]);
  const [connected, setConnected] = useState(false);
  const [typingName, setTypingName] = useState<string | null>(null);

  useEffect(() => {
    onUnreadChange?.(
      members.reduce((total, member) => total + member.unread, 0),
    );
  }, [members, onUnreadChange]);

  useEffect(() => {
    let cancelled = false;

    async function loadTeam() {
      try {
        const [usersResponse, unreadResponse] = await Promise.all([
          api.get<ApiUser[]>("/users/team"),
          api.get<Record<string, number>>("/messages/unread-counts"),
        ]);

        if (cancelled) {
          return;
        }

        const unreadCounts = unreadResponse.data;
        const nextMembers = usersResponse.data.map((item) => ({
          ...memberFromUser(item),
          unread: unreadCounts[item.id] ?? 0,
        }));

        if (!nextMembers.length) {
          setMembers([]);
          setActiveMember(null);
          return;
        }

        setMembers(nextMembers);
        setActiveMember(
          (current) =>
            nextMembers.find((member) => member.id === current?.id) ??
            nextMembers[0],
        );
      } catch (error) {
        console.error(error);
      }
    }

    void loadTeam();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeMember?.id) {
      return;
    }

    const selectedMemberId = activeMember.id;
    let cancelled = false;

    async function loadConversation() {
      setLoadingMessages(true);

      try {
        const response = await api.get<ChatMessage[]>(
          `/messages/conversation/${selectedMemberId}`,
        );

        if (cancelled) {
          return;
        }

        setMessages(response.data);
        setMembers((current) =>
          current.map((member) =>
            member.id === selectedMemberId
              ? {
                  ...member,
                  unread: 0,
                }
              : member,
          ),
        );
        getSocket()?.emit("mark-read", {
          userId: selectedMemberId,
        });
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setLoadingMessages(false);
        }
      }
    }

    void loadConversation();

    return () => {
      cancelled = true;
    };
  }, [activeMember?.id]);

  useEffect(() => {
    const token = localStorage.getItem("token") ?? undefined;
    const socket = getSocket(token);

    if (!socket) {
      return;
    }

    socket.emit("join");

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConnected(socket.connected);

    function handleConnect() {
      setConnected(true);
      socket?.emit("join");
    }

    function handleDisconnect() {
      setConnected(false);
    }

    function handleOnlineUsers(users: RealtimeUser[]) {
      setOnlineUsers(users);
      const onlineIds = new Set(users.map((item) => item.id));

      setMembers((current) =>
        current.map((member) => ({
          ...member,
          online: onlineIds.has(member.id),
        })),
      );
    }

    function handleMessage(message: ChatMessage) {
      setMessages((current) => {
        if (current.some((item) => item.id === message.id)) {
          return current;
        }

        if (
          !activeMember?.id ||
          !belongsToConversation(message, userId, activeMember.id)
        ) {
          return current;
        }

        return [...current, message];
      });

      if (
        message.senderId !== userId &&
        message.senderId !== activeMember?.id
      ) {
        setMembers((current) =>
          current.map((member) =>
            member.id === message.senderId
              ? {
                  ...member,
                  unread: member.unread + 1,
                }
              : member,
          ),
        );
      }
    }

    function handleTypingStart(payload: {
      receiverId: string;
      userId: string;
      name: string;
    }) {
      if (payload.userId !== userId && payload.userId === activeMember?.id) {
        setTypingName(payload.name);
      }
    }

    function handleTypingStop(payload: { receiverId: string; userId: string }) {
      if (payload.userId !== userId && payload.userId === activeMember?.id) {
        setTypingName(null);
      }
    }

    function handleNotification(notification: RealtimeNotification) {
      onNotification?.(notification);
    }

    function handleUnreadCounts(payload: { counts: Record<string, number> }) {
      setMembers((current) =>
        current.map((member) => ({
          ...member,
          unread: payload.counts[member.id] ?? 0,
        })),
      );
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("online-users", handleOnlineUsers);
    socket.on("receive-message", handleMessage);
    socket.on("typing-start", handleTypingStart);
    socket.on("typing-stop", handleTypingStop);
    socket.on("notification", handleNotification);
    socket.on("message-unread-counts", handleUnreadCounts);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("online-users", handleOnlineUsers);
      socket.off("receive-message", handleMessage);
      socket.off("typing-start", handleTypingStart);
      socket.off("typing-stop", handleTypingStop);
      socket.off("notification", handleNotification);
      socket.off("message-unread-counts", handleUnreadCounts);
    };
  }, [activeMember?.id, onNotification, userId]);

  function selectMember(member: TeamMember) {
    setActiveMember(member);
    setMembers((current) =>
      current.map((item) =>
        item.id === member.id
          ? {
              ...item,
              unread: 0,
            }
          : item,
      ),
    );
    getSocket()?.emit("mark-read", {
      userId: member.id,
    });
  }

  function sendMessage(content: string) {
    if (!activeMember?.id) {
      return;
    }

    const socket = getSocket();

    socket?.emit("send-message", {
      content,
      receiverId: activeMember.id,
    });
  }

  function typingStart() {
    if (!activeMember?.id) {
      return;
    }

    getSocket()?.emit("typing-start", {
      receiverId: activeMember.id,
    });
  }

  function typingStop() {
    if (!activeMember?.id) {
      return;
    }

    getSocket()?.emit("typing-stop", {
      receiverId: activeMember.id,
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
      <ChatSidebar
        members={members}
        activeMember={activeMember}
        onSelectMember={selectMember}
      />

      <section className="min-w-0 rounded-[32px] border border-white/70 bg-white/65 p-4 shadow-lg shadow-violet-950/5 backdrop-blur-2xl sm:p-5">
        <header className="sticky top-20 z-10 -mx-4 -mt-4 flex flex-col gap-3 border-b border-white/70 bg-white/80 px-4 py-4 backdrop-blur-2xl sm:-mx-5 sm:-mt-5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          {activeMember ? (
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-semibold text-white shadow-lg shadow-violet-600/20">
                {activeMember.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">
                  {activeMember.name}
                </h2>

                <p className="truncate text-sm text-zinc-500">
                  {activeMember.role} - {activeMember.email}
                </p>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-lg font-semibold">Team chat</h2>

              <p className="text-sm text-zinc-500">
                Select a workspace member to start messaging.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ${
                connected
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-zinc-100 text-zinc-600 ring-zinc-200"
              }`}
            >
              {connected ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              {connected ? "Realtime connected" : "Reconnecting"}
            </span>

            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200">
              <MessageSquare className="h-3.5 w-3.5" />
              {onlineUsers.length} online
            </span>
          </div>
        </header>

        <div className="max-h-[calc(100vh-21rem)] min-h-[420px] overflow-y-auto px-1 py-5">
          {!activeMember ? (
            <div className="flex min-h-[360px] items-center justify-center rounded-[28px] border border-dashed border-violet-200 bg-white/50 px-6 text-center text-sm text-zinc-500">
              Add another workspace member to start a tenant-scoped
              conversation.
            </div>
          ) : loadingMessages ? (
            <div className="flex min-h-[360px] items-center justify-center text-sm font-medium text-zinc-500">
              Loading conversation...
            </div>
          ) : (
            <MessageList
              messages={messages}
              currentUserId={userId}
              typingName={typingName}
            />
          )}
        </div>

        <MessageInput
          disabled={!connected || !activeMember}
          onSend={sendMessage}
          onTypingStart={typingStart}
          onTypingStop={typingStop}
        />
      </section>
    </div>
  );
}
