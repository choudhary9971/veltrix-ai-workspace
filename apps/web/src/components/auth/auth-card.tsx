"use client";

import { useState } from "react";

import LoginForm from "./login-form";
import SignupForm from "./signup-form";

export default function AuthCard() {
  const [activeTab, setActiveTab] = useState<
    "login" | "signup"
  >("login");

  return (
    <div className="rounded-[32px] border border-white/60 bg-white/80 p-8 shadow-xl backdrop-blur-2xl">
      <div className="flex rounded-2xl border border-zinc-200 bg-zinc-100 p-1">
        <button
          type="button"
          onClick={() => setActiveTab("login")}
          className={`flex-1 rounded-xl px-5 py-3 text-sm font-medium transition ${
            activeTab === "login"
              ? "bg-white shadow-md"
              : "text-zinc-500"
          }`}
        >
          Login
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("signup")}
          className={`flex-1 rounded-xl px-5 py-3 text-sm font-medium transition ${
            activeTab === "signup"
              ? "bg-white shadow-md"
              : "text-zinc-500"
          }`}
        >
          Sign Up
        </button>
      </div>

      <div className="mt-8">
        {activeTab === "login" ? (
          <LoginForm />
        ) : (
          <SignupForm />
        )}
      </div>
    </div>
  );
}
