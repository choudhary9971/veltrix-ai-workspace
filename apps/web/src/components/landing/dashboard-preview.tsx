import {
  BrainCircuit,
  CheckCircle2,
  Activity,
  Bell,
  Users,
  Sparkles,
} from "lucide-react";

export default function DashboardPreview() {
  return (
    <section className="relative px-6 pb-32">
      {/* Background Glow */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/3 top-20 h-[400px] w-[400px] rounded-full bg-violet-200/40 blur-3xl" />

        <div className="absolute bottom-0 right-0 h-[350px] w-[350px] rounded-full bg-blue-200/40 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-16 text-center">
          <h2 className="text-5xl font-bold tracking-tight text-black">
            Your AI Workspace Operating System
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
            Manage tasks, automate workflows,
            collaborate with teams, and scale
            productivity using AI-powered
            workspace intelligence.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* LEFT COLUMN */}
          <div className="space-y-6">
            {/* Analytics */}
            <div className="rounded-[32px] border border-white/60 bg-white/70 p-6 shadow-xl backdrop-blur-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-500">
                    Productivity
                  </p>

                  <h3 className="mt-2 text-4xl font-bold text-black">
                    92%
                  </h3>
                </div>

                <div className="rounded-2xl bg-violet-100 p-4 text-violet-600">
                  <Activity className="h-6 w-6" />
                </div>
              </div>

              {/* Progress */}
              <div className="mt-8">
                <div className="h-3 overflow-hidden rounded-full bg-zinc-200">
                  <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" />
                </div>

                <div className="mt-3 flex justify-between text-sm text-zinc-500">
                  <span>Workspace Score</span>

                  <span>Excellent</span>
                </div>
              </div>
            </div>

            {/* Team */}
            <div className="rounded-[32px] border border-white/60 bg-white/70 p-6 shadow-xl backdrop-blur-2xl">
              <div className="flex items-center gap-4">
                <div className="rounded-2xl bg-blue-100 p-4 text-blue-600">
                  <Users className="h-6 w-6" />
                </div>

                <div>
                  <h3 className="text-xl font-semibold text-black">
                    Team Collaboration
                  </h3>

                  <p className="mt-1 text-zinc-500">
                    24 active members online
                  </p>
                </div>
              </div>

              {/* Users */}
              <div className="mt-6 flex -space-x-3">
                {[1, 2, 3, 4, 5].map(
                  (item) => (
                    <div
                      key={item}
                      className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-violet-400 to-blue-400 text-sm font-bold text-white"
                    >
                      {item}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* CENTER COLUMN */}
          <div className="space-y-6">
            {/* AI Assistant */}
            <div className="rounded-[32px] border border-white/60 bg-black p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-semibold text-white">
                    AI Assistant
                  </h3>

                  <p className="mt-2 text-zinc-400">
                    Smart workflow optimization
                  </p>
                </div>

                <div className="rounded-2xl bg-violet-500/20 p-4 text-violet-400">
                  <BrainCircuit className="h-6 w-6" />
                </div>
              </div>

              {/* Messages */}
              <div className="mt-8 space-y-4">
                <div className="rounded-2xl bg-white/10 p-4 text-sm text-zinc-300">
                  AI detected productivity drop in
                  Team Dashboard project.
                </div>

                <div className="rounded-2xl bg-violet-500 p-4 text-sm text-white">
                  Suggested automation workflow
                  generated successfully.
                </div>

                <div className="rounded-2xl bg-white/10 p-4 text-sm text-zinc-300">
                  Weekly analytics report is now
                  available.
                </div>
              </div>
            </div>

            {/* Tasks */}
            <div className="rounded-[32px] border border-white/60 bg-white/70 p-6 shadow-xl backdrop-blur-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-black">
                  Active Tasks
                </h3>

                <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {[
                  "Design AI dashboard",
                  "Build workspace APIs",
                  "Optimize analytics",
                ].map((task) => (
                  <div
                    key={task}
                    className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white/80 p-4"
                  >
                    <div className="h-3 w-3 rounded-full bg-violet-500" />

                    <p className="font-medium text-black">
                      {task}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            {/* Notifications */}
            <div className="rounded-[32px] border border-white/60 bg-white/70 p-6 shadow-xl backdrop-blur-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-black">
                    Notifications
                  </h3>

                  <p className="mt-1 text-zinc-500">
                    Real-time workspace updates
                  </p>
                </div>

                <div className="rounded-2xl bg-pink-100 p-3 text-pink-600">
                  <Bell className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {[
                  "New AI workflow generated",
                  "Project deadline updated",
                  "New team member joined",
                ].map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-zinc-200 bg-white/80 p-4"
                  >
                    <p className="font-medium text-black">
                      {item}
                    </p>

                    <p className="mt-1 text-sm text-zinc-500">
                      Just now
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Metrics */}
            <div className="rounded-[32px] border border-white/60 bg-gradient-to-br from-violet-500 to-fuchsia-500 p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-violet-100">
                    AI Generated
                  </p>

                  <h3 className="mt-2 text-5xl font-bold text-white">
                    1.2K
                  </h3>
                </div>

                <div className="rounded-2xl bg-white/20 p-4 text-white">
                  <Sparkles className="h-6 w-6" />
                </div>
              </div>

              <p className="mt-8 text-violet-100">
                AI automations executed this
                month.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}