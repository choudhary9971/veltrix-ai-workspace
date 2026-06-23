"use client";

import { useState } from "react";

import api from "@/lib/axios";

import { getApiErrorMessage } from "@/lib/errors";

import { useRouter } from "next/navigation";

export default function SignupForm() {
  const router = useRouter();

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post("/auth/register", {
        name,
        email,
        password,
      });

      localStorage.setItem("token", response.data.access_token);

      localStorage.setItem("user", JSON.stringify(response.data.user));
      localStorage.setItem(
        "workspace",
        JSON.stringify(response.data.workspace),
      );

      setSuccess("Account created successfully.");

      setName("");
      setEmail("");
      setPassword("");

      setTimeout(() => {
        router.push("/dashboard");
      }, 1000);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Signup failed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSignup} className="space-y-5">
      {/* Error */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-600">
          {success}
        </div>
      )}

      {/* Name */}
      <div>
        <label className="mb-2 block text-sm font-medium">Full Name</label>

        <input
          type="text"
          placeholder="John Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-2xl border border-zinc-200 bg-white px-5 py-4 outline-none transition focus:border-violet-500"
          required
        />
      </div>

      {/* Email */}
      <div>
        <label className="mb-2 block text-sm font-medium">Email Address</label>

        <input
          type="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-2xl border border-zinc-200 bg-white px-5 py-4 outline-none transition focus:border-violet-500"
          required
        />
      </div>

      {/* Password */}
      <div>
        <label className="mb-2 block text-sm font-medium">Password</label>

        <input
          type="password"
          placeholder="Create password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-2xl border border-zinc-200 bg-white px-5 py-4 outline-none transition focus:border-violet-500"
          required
        />
      </div>

      {/* Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-2xl bg-violet-600 px-6 py-4 font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
      >
        {loading ? "Creating account..." : "Create Account"}
      </button>
    </form>
  );
}
