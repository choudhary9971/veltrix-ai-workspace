"use client";

import {
  Activity,
  Bell,
  CheckSquare,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Mail,
  Plus,
  Search,
  Settings,
  Sparkles,
  UserPen,
  Users,
  type LucideProps,
} from "lucide-react";
import { useRouter } from "next/navigation";
import type { ComponentType } from "react";
import { useEffect, useMemo, useState } from "react";

import KanbanBoard from "@/components/tasks/kanban-board";
import TeamChatPanel from "@/components/chat/team-chat-panel";
import NotificationPanel from "@/components/notifications/notification-panel";
import AnalyticsOverview from "@/components/analytics/analytics-overview";
import AiWorkspaceDashboard from "@/components/ai/ai-workspace-dashboard";
import TeamManagementPanel from "@/components/team/team-management-panel";
import { formatWorkspaceRole } from "@/components/team/member-card";
import { disconnectSocket, type RealtimeNotification } from "@/lib/socket";
import api from "@/lib/axios";

type TabId =
  | "dashboard"
  | "tasks"
  | "teams"
  | "notifications"
  | "ai-tools"
  | "analytics";

type NavItem = {
  id: TabId;
  label: string;
  icon: ComponentType<LucideProps>;
};

type StoredUser = {
  id?: string;
  name?: string;
  email?: string;
  workEmail?: string;
  role?: string;
};

const navItems: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "tasks",
    label: "Tasks",
    icon: CheckSquare,
  },
  {
    id: "teams",
    label: "Team",
    icon: Users,
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: Bell,
  },
  {
    id: "ai-tools",
    label: "AI Tools",
    icon: Sparkles,
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: Activity,
  },
];

const initialNotifications: RealtimeNotification[] = [];

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function parseStoredUser() {
  try {
    const rawUser = localStorage.getItem("user");

    if (!rawUser) {
      return null;
    }

    return JSON.parse(rawUser) as StoredUser;
  } catch {
    return null;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("tasks");
  const [createTaskRequest, setCreateTaskRequest] = useState(0);
  const [inviteMemberRequest, setInviteMemberRequest] = useState(0);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [notificationsState, setNotificationsState] =
    useState(initialNotifications);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(
    initialNotifications.filter((notification) => !notification.read).length,
  );

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.replace("/auth");
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(parseStoredUser());
    setAuthChecked(true);
  }, [router]);

  useEffect(() => {
    if (!authChecked) {
      return;
    }

    let cancelled = false;

    async function loadUnreadNotifications() {
      try {
        const response = await api.get<{ count: number }>(
          "/notifications/unread-count",
        );

        if (!cancelled) {
          setNotificationUnreadCount(response.data.count);
        }
      } catch (error) {
        console.error(error);
      }
    }

    void loadUnreadNotifications();

    return () => {
      cancelled = true;
    };
  }, [authChecked]);

  const activeItem = useMemo(
    () => navItems.find((item) => item.id === activeTab) ?? navItems[1],
    [activeTab],
  );

  const displayName = user?.name?.trim() || "Workspace User";
  const workEmail =
    user?.workEmail?.trim() || user?.email?.trim() || "work email not set";
  const role = formatWorkspaceRole(user?.role?.trim());

  function openMembers() {
    setActiveTab("teams");
  }

  function openInviteMember() {
    setActiveTab("teams");
    setInviteMemberRequest((request) => request + 1);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("workspace");
    disconnectSocket();
    router.replace("/auth");
  }

  function addNotification(notification: RealtimeNotification) {
    setNotificationsState((current) => {
      if (current.some((item) => item.id === notification.id)) {
        return current;
      }

      if (!notification.read) {
        setNotificationUnreadCount((count) => count + 1);
      }

      return [notification, ...current];
    });
  }

  if (!authChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7ff] px-4 text-black">
        <div className="rounded-[32px] border border-white/70 bg-white/75 px-8 py-6 text-sm font-medium text-zinc-500 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
          Loading workspace...
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen bg-[#f6f7ff] text-black">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/60 bg-white/70 p-5 backdrop-blur-2xl lg:flex xl:w-72">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Veltrix</h1>

          <p className="mt-1 text-sm text-zinc-500">AI Workspace Platform</p>
        </div>

        <nav className="mt-8 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = activeTab === item.id;
            const badgeCount =
              item.id === "teams"
                ? chatUnreadCount
                : item.id === "notifications"
                  ? notificationUnreadCount
                  : 0;

            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm transition ${
                    selected
                      ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
                      : "text-zinc-600 hover:bg-white hover:text-black"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-medium">{item.label}</span>

                  {badgeCount > 0 && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        selected
                          ? "bg-white/20 text-white"
                          : "bg-fuchsia-600 text-white"
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>

                {item.id === "teams" && (
                  <div className="ml-8 mt-1 grid gap-1">
                    <button
                      type="button"
                      onClick={openMembers}
                      className="rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-500 transition hover:bg-white hover:text-violet-700"
                    >
                      Members
                    </button>
                    <button
                      type="button"
                      onClick={openInviteMember}
                      className="rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-500 transition hover:bg-white hover:text-violet-700"
                    >
                      Invite Member
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto rounded-[28px] bg-gradient-to-br from-violet-500 to-fuchsia-500 p-5 text-white shadow-xl shadow-violet-500/20">
          <h3 className="text-lg font-semibold">Veltrix Pro</h3>

          <p className="mt-2 text-sm leading-6 text-violet-100">
            Unlock advanced AI automation and analytics.
          </p>

          <button className="mt-5 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-black transition hover:bg-zinc-100">
            Upgrade
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-white/60 bg-white/70 px-4 py-3 backdrop-blur-2xl md:px-6 lg:px-8">
          <div className="lg:hidden">
            <h1 className="text-lg font-semibold tracking-tight">Veltrix</h1>

            <p className="text-xs text-zinc-500">Workspace</p>
          </div>

          <div className="hidden w-full max-w-xl items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-sm md:flex">
            <Search className="h-5 w-5 text-zinc-400" />

            <input
              placeholder="Search tasks, teams, notifications..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
            />
          </div>

          <div className="relative ml-auto">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              className="flex items-center gap-3 rounded-2xl bg-white px-2.5 py-2 text-left shadow-sm transition hover:shadow-md sm:px-3"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-semibold text-white">
                {getInitials(displayName)}
              </div>

              <div className="hidden sm:block">
                <h3 className="max-w-36 truncate text-sm font-semibold">
                  {displayName}
                </h3>

                <p className="max-w-40 truncate text-xs text-zinc-500">
                  {role}
                </p>
              </div>

              <ChevronDown className="h-4 w-4 text-zinc-400" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-3 w-72 rounded-[24px] border border-white/70 bg-white/95 p-3 shadow-2xl shadow-violet-950/10 backdrop-blur-2xl">
                <div className="border-b border-zinc-100 px-3 pb-3">
                  <p className="truncate text-sm font-semibold">
                    {displayName}
                  </p>

                  <p className="mt-1 truncate text-xs text-zinc-500">
                    {workEmail}
                  </p>
                </div>

                <div className="mt-2 space-y-1">
                  <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-violet-50 hover:text-violet-700">
                    <UserPen className="h-4 w-4" />
                    Edit Profile
                  </button>

                  <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-violet-50 hover:text-violet-700">
                    <Mail className="h-4 w-4" />
                    Work Email
                  </button>

                  <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-violet-50 hover:text-violet-700">
                    <Settings className="h-4 w-4" />
                    Settings
                  </button>

                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-white/60 bg-white/70 px-4 py-2 backdrop-blur-xl lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = activeTab === item.id;
            const badgeCount =
              item.id === "teams"
                ? chatUnreadCount
                : item.id === "notifications"
                  ? notificationUnreadCount
                  : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                  selected ? "bg-violet-600 text-white" : "text-zinc-600"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {badgeCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      selected
                        ? "bg-white/20 text-white"
                        : "bg-fuchsia-600 text-white"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <section className="px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium text-violet-600">
                {activeItem.label}
              </p>

              <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                {activeTab === "tasks" ? "Tasks Workspace" : activeItem.label}
              </h1>
            </div>

            {activeTab === "tasks" && (
              <button
                type="button"
                onClick={() => setCreateTaskRequest((request) => request + 1)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                Create Task
              </button>
            )}

            {activeTab === "teams" && (
              <button
                type="button"
                onClick={openInviteMember}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                Invite Member
              </button>
            )}
          </div>

          {activeTab === "dashboard" && (
            <DashboardWorkspace
              name={displayName}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === "tasks" && (
            <KanbanBoard
              createTaskRequest={createTaskRequest}
              showCreateButton={false}
            />
          )}

          {activeTab === "teams" && (
            <div className="space-y-5">
              <TeamManagementPanel inviteRequest={inviteMemberRequest} />
              <TeamChatPanel
                user={user}
                onNotification={addNotification}
                onUnreadChange={setChatUnreadCount}
              />
            </div>
          )}

          {activeTab === "notifications" && (
            <NotificationPanel
              notifications={notificationsState}
              onNotificationsChange={setNotificationsState}
              onUnreadChange={setNotificationUnreadCount}
            />
          )}

          {activeTab === "ai-tools" && <AiWorkspaceDashboard />}

          {activeTab === "analytics" && <AnalyticsOverview />}
        </section>
      </div>
    </main>
  );
}

function DashboardWorkspace({
  name,
  setActiveTab,
}: {
  name: string;
  setActiveTab: (tab: TabId) => void;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="rounded-[32px] border border-white/70 bg-white/75 p-6 shadow-lg shadow-violet-950/5 backdrop-blur-2xl xl:col-span-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          Welcome back, {name}
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-500">
          Your workspace is focused on tasks, team updates, and AI assistance.
          Start from the active board or review messages from your team.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("tasks")}
            className="rounded-2xl bg-violet-600 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
          >
            Open Tasks
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("teams")}
            className="rounded-2xl border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-700 transition hover:border-violet-200 hover:text-violet-700"
          >
            View Team
          </button>
        </div>
      </div>

      <div className="rounded-[32px] border border-white/70 bg-white/75 p-6 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
        <h3 className="text-lg font-semibold">Workspace Focus</h3>

        <div className="mt-5 space-y-3">
          {[
            "Review active tasks",
            "Respond to team messages",
            "Use AI tools for planning",
          ].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-zinc-100 bg-white/80 px-4 py-3 text-sm font-medium text-zinc-700"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
