"use client";

import { useState } from "react";

import LoginForm from "@/components/auth/login-form";
import SignupForm from "@/components/auth/signup-form";

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState<
    "login" | "signup"
  >("login");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f7ff] px-6 py-16">
      {/* Background */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-0 top-0 h-[400px] w-[400px] rounded-full bg-violet-300/20 blur-3xl" />

        <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-blue-300/20 blur-3xl" />
      </div>

      {/* Main Container */}
      <div className="grid w-full max-w-7xl overflow-hidden rounded-[40px] border border-white/60 bg-white/60 shadow-2xl backdrop-blur-3xl lg:grid-cols-2">
        {/* LEFT ILLUSTRATION */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-violet-500 via-fuchsia-500 to-blue-500 lg:flex">
          {/* Glow */}
          <div className="absolute left-10 top-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />

          <div className="absolute bottom-0 right-0 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

          {/* Content */}
          <div className="relative z-10 flex flex-col justify-between p-12 text-white">
            {/* Logo */}
            <div>
              <h1 className="text-3xl font-bold">
                Veltrix
              </h1>

              <p className="mt-2 text-violet-100">
                AI Workspace Platform
              </p>
            </div>

            {/* Illustration */}
            <div className="flex flex-1 items-center justify-center">
              <div className="relative">
                {/* Main Card */}
                <div className="rounded-[40px] border border-white/20 bg-white/10 p-10 backdrop-blur-2xl">
                  <div className="space-y-6">
                    <div className="h-4 w-40 rounded-full bg-white/40" />

                    <div className="grid grid-cols-2 gap-4">
                      <div className="h-24 rounded-3xl bg-white/20" />

                      <div className="h-24 rounded-3xl bg-white/20" />
                    </div>

                    <div className="h-40 rounded-[32px] bg-white/20" />

                    <div className="grid grid-cols-3 gap-3">
                      <div className="h-20 rounded-2xl bg-white/20" />

                      <div className="h-20 rounded-2xl bg-white/20" />

                      <div className="h-20 rounded-2xl bg-white/20" />
                    </div>
                  </div>
                </div>

                {/* Floating Elements */}
                <div className="absolute -left-10 top-10 h-20 w-20 rounded-3xl bg-white/20 backdrop-blur-2xl" />

                <div className="absolute -right-8 bottom-16 h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-2xl" />

                <div className="absolute right-10 top-0 h-10 w-10 rounded-full bg-yellow-300" />
              </div>
            </div>

            {/* Bottom Text */}
            <div>
              <h2 className="text-4xl font-bold leading-tight">
                AI productivity tools for
                modern teams.
              </h2>

              <p className="mt-6 max-w-md text-lg leading-8 text-violet-100">
                Manage tasks, automate
                workflows and collaborate with
                AI-powered productivity systems.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT AUTH */}
        <div className="flex items-center justify-center p-8 lg:p-16">
          <div className="w-full max-w-md">
            {/* Logo Mobile */}
            <div className="mb-8 text-center lg:hidden">
              <h1 className="text-3xl font-bold">
                Veltrix
              </h1>

              <p className="mt-2 text-zinc-500">
                AI Workspace Platform
              </p>
            </div>

            {/* Tabs */}
            <div className="flex rounded-2xl border border-zinc-200 bg-zinc-100 p-1">
              <button
                onClick={() =>
                  setActiveTab("login")
                }
                className={`flex-1 rounded-xl px-5 py-3 text-sm font-medium transition ${
                  activeTab === "login"
                    ? "bg-white shadow-md"
                    : "text-zinc-500"
                }`}
              >
                Login
              </button>

              <button
                onClick={() =>
                  setActiveTab("signup")
                }
                className={`flex-1 rounded-xl px-5 py-3 text-sm font-medium transition ${
                  activeTab === "signup"
                    ? "bg-white shadow-md"
                    : "text-zinc-500"
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Auth Card */}
            <div className="mt-8 rounded-[32px] border border-white/60 bg-white/80 p-8 shadow-xl backdrop-blur-2xl">
              {/* Heading */}
              <div className="text-center">
                <h2 className="text-3xl font-bold">
                  {activeTab === "login"
                    ? "Welcome Back"
                    : "Create Account"}
                </h2>

                <p className="mt-3 text-zinc-500">
                  {activeTab === "login"
                    ? "Login to continue your journey."
                    : "Start building with Veltrix."}
                </p>
              </div>

              {/* Social */}
              <div className="mt-8 grid grid-cols-2 gap-4">
                <button className="rounded-2xl border border-zinc-200 bg-white px-5 py-4 font-medium transition hover:bg-zinc-50">
                  Google
                </button>

                <button className="rounded-2xl border border-zinc-200 bg-white px-5 py-4 font-medium transition hover:bg-zinc-50">
                  GitHub
                </button>
              </div>

              {/* Divider */}
              <div className="my-8 flex items-center gap-4">
                <div className="h-px flex-1 bg-zinc-200" />

                <span className="text-sm text-zinc-400">
                  continue with email
                </span>

                <div className="h-px flex-1 bg-zinc-200" />
              </div>

              {/* Forms */}
              {activeTab === "login" ? (
                <LoginForm />
              ) : (
                <SignupForm />
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
