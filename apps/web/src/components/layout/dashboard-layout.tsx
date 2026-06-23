"use client";

import { ReactNode } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  MessageSquare,
  BarChart3,
  Settings,
  Bell,
  Search,
  Users,
  Sparkles,
} from "lucide-react";

const sidebarItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Projects",
    icon: FolderKanban,
  },
  {
    title: "Team",
    icon: Users,
  },
  {
    title: "AI Assistant",
    icon: MessageSquare,
  },
  {
    title: "Analytics",
    icon: BarChart3,
  },
  {
    title: "Settings",
    icon: Settings,
  },
];

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#09090B] text-white">
      {/* Sidebar */}
      <aside className="hidden w-72 flex-col border-r border-white/10 bg-[#0F1117] lg:flex">
        {/* Logo */}
        <div className="flex h-20 items-center border-b border-white/10 px-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-lg shadow-violet-500/30">
                <Sparkles className="h-5 w-5" />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Veltrix
                </h1>

                <p className="text-xs text-zinc-400">
                  AI Workspace
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-2 p-4">
          {sidebarItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.title}
                className="group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-zinc-300 transition-all hover:bg-white/5 hover:text-white"
              >
                <Icon className="h-5 w-5 text-zinc-500 transition group-hover:text-violet-400" />

                <span>{item.title}</span>
              </button>
            );
          })}
        </nav>

        {/* Upgrade Card */}
        <div className="p-4">
          <div className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-500/20 to-indigo-500/10 p-5 backdrop-blur-xl">
            <h3 className="text-lg font-semibold">
              Veltrix Pro
            </h3>

            <p className="mt-2 text-sm text-zinc-300">
              Unlock AI automation, analytics and enterprise collaboration.
            </p>

            <button className="mt-4 w-full rounded-xl bg-violet-600 px-4 py-2 font-medium transition hover:bg-violet-500">
              Upgrade
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col">
        {/* Navbar */}
        <header className="sticky top-0 z-50 flex h-20 items-center justify-between border-b border-white/10 bg-[#09090B]/80 px-6 backdrop-blur-xl">
          <div className="hidden w-full max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 md:flex">
            <Search className="h-4 w-4 text-zinc-400" />

            <input
              placeholder="Search tasks, AI, users..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-500"
            />
          </div>

          <div className="ml-auto flex items-center gap-4">
            <button className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 transition hover:bg-white/10">
              <Bell className="h-5 w-5 text-zinc-300" />
            </button>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 font-semibold">
                S
              </div>

              <div className="hidden md:block">
                <p className="text-sm font-medium">
                  Shoaib
                </p>

                <p className="text-xs text-zinc-400">
                  Full Stack Developer
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}