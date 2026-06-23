"use client";

import { Crown, ShieldCheck, UserRound } from "lucide-react";

export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER";

export type WorkspaceMember = {
  membershipId: string;
  id: string;
  name?: string | null;
  email: string;
  avatar?: string | null;
  role: WorkspaceRole;
  joinedAt: string;
};

type Props = {
  member: WorkspaceMember;
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function formatWorkspaceRole(role?: string) {
  if (role === "OWNER") {
    return "Owner";
  }

  if (role === "ADMIN") {
    return "Admin";
  }

  return "Member";
}

function formatJoinedDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function RoleIcon({ role }: { role: WorkspaceRole }) {
  if (role === "OWNER") {
    return <Crown className="h-4 w-4" />;
  }

  if (role === "ADMIN") {
    return <ShieldCheck className="h-4 w-4" />;
  }

  return <UserRound className="h-4 w-4" />;
}

export default function MemberCard({ member }: Props) {
  const displayName = member.name?.trim() || member.email;

  return (
    <article className="grid gap-4 rounded-2xl border border-white/70 bg-white/75 p-4 shadow-sm shadow-violet-950/5 backdrop-blur-xl sm:grid-cols-[auto_1fr_auto] sm:items-center">
      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-semibold text-white shadow-lg shadow-violet-600/20">
        {member.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.avatar}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          initials(displayName)
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-zinc-950">
            {displayName}
          </h3>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 ring-1 ring-violet-100">
            <RoleIcon role={member.role} />
            {formatWorkspaceRole(member.role)}
          </span>
        </div>

        <p className="mt-1 truncate text-sm text-zinc-500">{member.email}</p>
      </div>

      <div className="text-left sm:text-right">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
          Joined
        </p>
        <p className="mt-1 text-sm font-medium text-zinc-700">
          {formatJoinedDate(member.joinedAt)}
        </p>
      </div>
    </article>
  );
}
