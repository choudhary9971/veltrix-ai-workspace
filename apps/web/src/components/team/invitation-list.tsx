"use client";

import { MailCheck } from "lucide-react";

import InvitationStatusBadge, {
  type InvitationStatus,
} from "./invitation-status-badge";
import { formatWorkspaceRole } from "./member-card";

export type WorkspaceInvitation = {
  id: string;
  email: string;
  role: "MEMBER" | "ADMIN" | "OWNER";
  status: InvitationStatus;
  createdAt: string;
  acceptedAt?: string | null;
  invitedBy: {
    id: string;
    name?: string | null;
    email: string;
  };
  invitedUser: {
    id: string;
    name?: string | null;
    email: string;
  };
  workspace: {
    id: string;
    name: string;
  };
};

type Props = {
  invitations: WorkspaceInvitation[];
  loading?: boolean;
  canManage?: boolean;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export default function InvitationList({
  invitations,
  loading = false,
  canManage = true,
}: Props) {
  if (!canManage) {
    return null;
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1].map((item) => (
          <div
            key={item}
            className="h-20 animate-pulse rounded-2xl border border-white/70 bg-white/65"
          />
        ))}
      </div>
    );
  }

  if (!invitations.length) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-200 bg-white/60 px-5 py-6 text-sm text-zinc-500">
        No invitations have been sent for this workspace.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {invitations.map((invitation) => (
        <article
          key={invitation.id}
          className="flex flex-col gap-3 rounded-2xl border border-white/70 bg-white/75 p-4 shadow-sm shadow-violet-950/5 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
              <MailCheck className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-950">
                {invitation.email}
              </p>
              <p className="mt-1 truncate text-xs text-zinc-500">
                {formatWorkspaceRole(invitation.role)} invitation sent by{" "}
                {invitation.invitedBy.name || invitation.invitedBy.email}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs font-medium text-zinc-400">
              {formatDate(invitation.createdAt)}
            </span>
            <InvitationStatusBadge status={invitation.status} />
          </div>
        </article>
      ))}
    </div>
  );
}
