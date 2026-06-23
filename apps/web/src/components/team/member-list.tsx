"use client";

import { UsersRound } from "lucide-react";

import MemberCard, { type WorkspaceMember } from "./member-card";

type Props = {
  members: WorkspaceMember[];
  loading?: boolean;
};

export default function MemberList({ members, loading = false }: Props) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-24 animate-pulse rounded-2xl border border-white/70 bg-white/65"
          />
        ))}
      </div>
    );
  }

  if (!members.length) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-dashed border-violet-200 bg-white/60 p-6 text-center">
        <div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-violet-500 shadow-sm">
            <UsersRound className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-zinc-950">
            No members found
          </h3>
          <p className="mt-2 max-w-sm text-sm text-zinc-500">
            Workspace members will appear here after invitations are accepted.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {members.map((member) => (
        <MemberCard key={member.membershipId} member={member} />
      ))}
    </div>
  );
}
