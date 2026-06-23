import {
  Sparkles,
  Activity,
  BrainCircuit,
  CheckCircle2,
} from "lucide-react";

import AuthCard from "@/components/auth/auth-card";

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden px-6 pb-32 pt-24">
      {/* Background Glow */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-violet-300/40 blur-3xl" />

        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-blue-200/40 blur-3xl" />

        <div className="absolute right-0 top-1/3 h-[350px] w-[350px] rounded-full bg-pink-200/40 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        {/* Floating Top Cards */}
        <div className="absolute left-0 top-10 hidden xl:block">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-xl backdrop-blur-2xl">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-violet-100 p-3 text-violet-600">
                <BrainCircuit className="h-6 w-6" />
              </div>

              <div>
                <h3 className="font-semibold text-black">
                  AI Automation
                </h3>

                <p className="text-sm text-zinc-500">
                  Smart workflow execution
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute right-0 top-24 hidden xl:block">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-xl backdrop-blur-2xl">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-600">
                <Activity className="h-6 w-6" />
              </div>

              <div>
                <h3 className="font-semibold text-black">
                  Live Analytics
                </h3>

                <p className="text-sm text-zinc-500">
                  Real-time productivity
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Hero */}
        <div className="mx-auto max-w-4xl text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/70 px-5 py-2 text-sm font-medium text-violet-700 shadow-lg backdrop-blur-xl">
            <Sparkles className="h-4 w-4" />
            AI Workspace Operating System
          </div>

          {/* Heading */}
          <h1 className="mt-8 text-6xl font-bold leading-tight tracking-tight text-black md:text-7xl">
            Build smarter workflows with AI collaboration.
          </h1>

          {/* Description */}
          <p className="mx-auto mt-8 max-w-2xl text-lg leading-8 text-zinc-600">
            Veltrix combines AI automation,
            productivity tracking, task
            collaboration, and smart workflows
            into one intelligent workspace.
          </p>
        </div>

        {/* Auth Card */}
        <div className="relative z-10 mx-auto mt-16 max-w-xl">
          <AuthCard />
        </div>

        {/* Floating Bottom Widgets */}
        <div className="relative mt-20 hidden justify-center gap-6 xl:flex">
          {/* Widget 1 */}
          <div className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-xl backdrop-blur-2xl">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-blue-100 p-3 text-blue-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>

              <div>
                <h3 className="font-semibold text-black">
                  Task Automation
                </h3>

                <p className="text-sm text-zinc-500">
                  AI-generated workflows
                </p>
              </div>
            </div>
          </div>

          {/* Widget 2 */}
          <div className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-xl backdrop-blur-2xl">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-pink-100 p-3 text-pink-600">
                <Sparkles className="h-6 w-6" />
              </div>

              <div>
                <h3 className="font-semibold text-black">
                  AI Suggestions
                </h3>

                <p className="text-sm text-zinc-500">
                  Smart productivity insights
                </p>
              </div>
            </div>
          </div>

          {/* Widget 3 */}
          <div className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-xl backdrop-blur-2xl">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-violet-100 p-3 text-violet-600">
                <Activity className="h-6 w-6" />
              </div>

              <div>
                <h3 className="font-semibold text-black">
                  Team Collaboration
                </h3>

                <p className="text-sm text-zinc-500">
                  Real-time workspace sync
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}