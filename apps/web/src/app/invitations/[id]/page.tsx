"use client";

import { ArrowRight, CheckCircle2, LogIn, MailCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import api from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/errors";
import type { WorkspaceInvitation } from "@/components/team/invitation-list";

export default function InvitationPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const invitationId = params.id;
  const [invitation, setInvitation] = useState<WorkspaceInvitation | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState("");
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadInvitation() {
      const token = localStorage.getItem("token");
      await Promise.resolve();

      if (cancelled) {
        return;
      }

      if (!token) {
        setHasToken(false);
        setLoading(false);
        return;
      }

      setHasToken(true);

      try {
        const response = await api.get<WorkspaceInvitation>(
          `/invitations/${invitationId}`,
        );

        if (!cancelled) {
          setInvitation(response.data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Could not load invitation"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInvitation();

    return () => {
      cancelled = true;
    };
  }, [invitationId]);

  async function acceptInvitation() {
    setAccepting(true);
    setError("");

    try {
      const response = await api.post<{
        access_token: string;
        user: unknown;
        workspace: unknown;
        invitation: WorkspaceInvitation;
      }>(`/invitations/${invitationId}/accept`);

      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      localStorage.setItem(
        "workspace",
        JSON.stringify(response.data.workspace),
      );

      router.replace("/dashboard");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Could not accept invitation"));
    } finally {
      setAccepting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f7ff] px-4 py-10 text-black">
      <section className="w-full max-w-lg rounded-[32px] border border-white/70 bg-white/80 p-6 shadow-2xl shadow-violet-950/10 backdrop-blur-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
          <MailCheck className="h-5 w-5" />
        </div>

        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          Workspace Invitation
        </h1>

        {!hasToken ? (
          <div className="mt-5">
            <p className="text-sm leading-6 text-zinc-500">
              Sign in with the invited email address to accept this workspace
              invitation.
            </p>

            <button
              type="button"
              onClick={() => router.push("/auth")}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
            >
              <LogIn className="h-4 w-4" />
              Sign in
            </button>
          </div>
        ) : loading ? (
          <p className="mt-5 text-sm font-medium text-zinc-500">
            Loading invitation...
          </p>
        ) : error ? (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {error}
          </div>
        ) : invitation ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-2xl border border-white/70 bg-white/80 p-4">
              <p className="text-sm font-medium text-zinc-500">Workspace</p>
              <p className="mt-1 text-lg font-semibold text-zinc-950">
                {invitation.workspace.name}
              </p>

              <p className="mt-4 text-sm font-medium text-zinc-500">
                Invited by
              </p>
              <p className="mt-1 text-sm font-semibold text-zinc-800">
                {invitation.invitedBy.name || invitation.invitedBy.email}
              </p>
            </div>

            {invitation.status === "PENDING" ? (
              <button
                type="button"
                onClick={acceptInvitation}
                disabled={accepting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ArrowRight className="h-4 w-4" />
                {accepting ? "Accepting..." : "Accept Invitation"}
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Invitation {invitation.status.toLowerCase()}.
              </div>
            )}
          </div>
        ) : null}
      </section>
    </main>
  );
}
