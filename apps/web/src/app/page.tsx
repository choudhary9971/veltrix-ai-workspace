"use client";

import Link from "next/link";

import {
  ArrowRight,
  Sparkles,
  Users,
  Shield,
  Zap,
} from "lucide-react";

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f6f7ff] text-black">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-violet-400/20 blur-3xl" />

        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-fuchsia-500/10 blur-3xl" />

        <div className="absolute right-0 top-1/3 h-[350px] w-[350px] rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/30 bg-white/50 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:py-5">
          {/* Logo */}
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Veltrix
            </h1>

            <p className="hidden text-sm text-zinc-500 sm:block">
              AI Workspace Platform
            </p>
          </div>

          {/* Navigation */}
          <nav className="hidden items-center gap-8 lg:flex">
            {[
              ["Product", "#product-preview"],
              ["Features", "#product-preview"],
              ["Solutions", "#product-preview"],
              ["Pricing", "#product-preview"],
              ["Blog", "#product-preview"],
              ["Contact", "mailto:hello@veltrix.ai"],
            ].map(([item, href]) => (
              <a
                key={item}
                href={href}
                className="text-sm font-medium text-zinc-600 transition hover:text-black"
              >
                {item}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/auth"
              className="rounded-2xl border border-zinc-200 bg-white/70 px-4 py-2 text-sm font-medium backdrop-blur-xl transition hover:bg-white sm:px-5"
            >
              Login
            </Link>

            <Link
              href="/auth"
              className="rounded-2xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 sm:px-5"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative px-4 pb-20 pt-12 sm:px-6 sm:pb-28 sm:pt-16 lg:pt-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
          {/* LEFT */}
          <div>
            {/* Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/70 px-5 py-2 text-sm font-medium text-violet-700 shadow-lg backdrop-blur-xl">
              <Sparkles className="h-4 w-4" />
              AI Powered Workspace
            </div>

            {/* Heading */}
            <h1 className="mt-8 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl">
              AI Productivity Tools That Help You{" "}
              <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
                Get Things Done
              </span>
            </h1>

            {/* Description */}
            <p className="mt-8 max-w-xl text-lg leading-8 text-zinc-600">
              Veltrix combines AI intelligence,
              smart automation and team
              collaboration to boost your
              productivity 10x.
            </p>

            {/* CTA */}
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/auth"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-7 py-4 font-medium text-white shadow-xl transition hover:bg-violet-500 sm:w-auto"
              >
                Start for Free

                <ArrowRight className="h-5 w-5" />
              </Link>

              <a
                href="#product-preview"
                className="inline-flex w-full items-center justify-center rounded-2xl border border-zinc-200 bg-white/70 px-7 py-4 font-medium backdrop-blur-xl transition hover:bg-white sm:w-auto"
              >
                Watch Demo
              </a>
            </div>

            {/* Stats */}
            <div className="mt-12 grid gap-5 sm:grid-cols-3 lg:mt-16 lg:gap-8">
              {(
                [
                  [Users, "10K+", "Active Users"],
                  [Shield, "99.9%", "Uptime"],
                  [Zap, "1M+", "Tasks Automated"],
                ] as Array<[typeof Users, string, string]>
              ).map(([Icon, value, label], index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 sm:block lg:flex lg:gap-4"
                >
                  <div className="rounded-2xl bg-white p-3 shadow-lg sm:inline-flex lg:p-4">
                    <Icon className="h-6 w-6 text-violet-600" />
                  </div>

                  <div>
                    <h3 className="text-2xl font-bold lg:text-3xl">
                      {value}
                    </h3>

                    <p className="mt-1 text-sm text-zinc-500">
                      {label}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

       

            {/* Main Dashboard */}
            <div
              id="product-preview"
              className="rounded-[28px] border border-white/60 bg-white/70 p-4 shadow-2xl backdrop-blur-3xl sm:rounded-[40px] sm:p-8"
            >
              {/* Top */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold">
                    Workspace Dashboard
                  </h3>

                  <p className="mt-2 text-zinc-500">
                    AI-powered productivity
                    overview
                  </p>
                </div>

              </div>

              {/* Stats */}
              <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
                {[
                  ["1248", "Tasks"],
                  ["342", "In Progress"],
                  ["906", "Completed"],
                  ["92%", "AI Score"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-white/60 bg-white/70 p-4 sm:rounded-3xl sm:p-6"
                  >
                    <p className="text-sm text-zinc-500">
                      {label}
                    </p>

                    <h3 className="mt-3 text-2xl font-bold sm:text-4xl">
                      {value}
                    </h3>
                  </div>
                ))}
              </div>

              {/* Graph */}
              <div className="mt-8 rounded-[24px] bg-gradient-to-br from-violet-500 to-fuchsia-500 p-5 text-white sm:rounded-[32px] sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-violet-100">
                      Productivity Overview
                    </p>

                    <h3 className="mt-2 text-4xl font-bold sm:text-5xl">
                      +48%
                    </h3>
                  </div>

                  <Sparkles className="h-10 w-10" />
                </div>

                <div className="mt-10 flex items-end gap-4">
                  {[30, 50, 40, 70, 60, 90].map(
                    (item, index) => (
                      <div
                        key={index}
                        className="flex-1 rounded-t-3xl bg-white/30"
                        style={{
                          height: `${item * 2}px`,
                        }}
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        
      </section>
    </main>
  );
}
