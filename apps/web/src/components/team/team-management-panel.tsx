"use client";

import {
  AlertTriangle,
  CheckCircle2,
  MailPlus,
  RefreshCw,
  UsersRound,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import api from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/errors";

import InvitationList, { type WorkspaceInvitation } from "./invitation-list";
import InviteMemberModal from "./invite-member-modal";
import MemberList from "./member-list";
import type { WorkspaceMember } from "./member-card";

type Props = {
  inviteRequest?: number;
};

const inviteMissingUserMessage =
  "This email is not registered with Veltrix. Please ask the user to create an account before sending an invitation.";

export default function TeamManagementPanel({ inviteRequest = 0 }: Props) {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [canManageInvitations, setCanManageInvitations] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [warningOpen, setWarningOpen] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");

  const loadTeam = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }

    setError("");

    const [membersResult, invitationsResult] = await Promise.allSettled([
      api.get<WorkspaceMember[]>("/workspaces/members"),
      api.get<WorkspaceInvitation[]>("/workspaces/invitations"),
    ]);

    if (membersResult.status === "fulfilled") {
      setMembers(membersResult.value.data);
    } else {
      setError(
        getApiErrorMessage(
          membersResult.reason,
          "Could not load workspace members",
        ),
      );
    }

    if (invitationsResult.status === "fulfilled") {
      setCanManageInvitations(true);
      setInvitations(invitationsResult.value.data);
    } else {
      setCanManageInvitations(false);
      setInvitations([]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialTeam() {
      await Promise.resolve();

      if (!cancelled) {
        void loadTeam();
      }
    }

    void loadInitialTeam();

    return () => {
      cancelled = true;
    };
  }, [loadTeam]);

  useEffect(() => {
    if (inviteRequest <= 0) {
      return;
    }

    let cancelled = false;

    async function openInviteModal() {
      await Promise.resolve();

      if (!cancelled) {
        setInviteOpen(true);
      }
    }

    void openInviteModal();

    return () => {
      cancelled = true;
    };
  }, [inviteRequest]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setToastMessage("");
    }, 3500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [toastMessage]);

  async function inviteMember(email: string) {
    try {
      const response = await api.post<WorkspaceInvitation>(
        "/workspaces/invitations",
        {
          email,
        },
      );

      setInvitations((current) => [response.data, ...current]);
      setToastMessage("Invitation sent successfully.");
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, "Could not send invitation");

      if (message === inviteMissingUserMessage) {
        setWarningMessage(message);
        setWarningOpen(true);
        return;
      }

      throw error;
    }
  }

  return (
    <section className="rounded-[32px] border border-white/70 bg-white/65 p-4 shadow-lg shadow-violet-950/5 backdrop-blur-2xl sm:p-6">
      <header className="flex flex-col gap-4 border-b border-white/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-600/20">
            <UsersRound className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Team Members
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {members.length} workspace{" "}
              {members.length === 1 ? "member" : "members"}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => void loadTeam()}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-violet-200 hover:text-violet-700"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>

          {canManageInvitations && (
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
            >
              <MailPlus className="h-4 w-4" />
              Invite Member
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      <div
        className={`mt-5 grid gap-6 ${
          canManageInvitations
            ? "xl:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]"
            : ""
        }`}
      >
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Members
          </h3>
          <MemberList members={members} loading={loading} />
        </div>

        {canManageInvitations && (
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Invitations
            </h3>
            <InvitationList
              invitations={invitations}
              loading={loading}
              canManage={canManageInvitations}
            />
          </div>
        )}
      </div>

      <InviteMemberModal
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onInvite={inviteMember}
      />

      {toastMessage && (
        <div className="fixed right-4 top-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-emerald-200 bg-white/95 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {toastMessage}
        </div>
      )}

      <Dialog open={warningOpen} onOpenChange={setWarningOpen}>
        <DialogContent className="max-w-md border border-amber-200 bg-white p-5 text-black shadow-2xl shadow-amber-950/10">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <DialogTitle className="text-lg">Invitation not sent</DialogTitle>
            </div>
          </DialogHeader>

          <p className="mt-2 text-sm leading-6 text-zinc-600">
            {warningMessage}
          </p>

          <button
            type="button"
            onClick={() => setWarningOpen(false)}
            className="mt-4 inline-flex w-full items-center justify-center rounded-2xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Close
          </button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
