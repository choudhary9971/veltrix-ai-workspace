"use client";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";

type Props = {
  status: InvitationStatus;
};

const statusStyles: Record<InvitationStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  ACCEPTED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  DECLINED: "bg-zinc-100 text-zinc-600 ring-zinc-200",
  EXPIRED: "bg-red-50 text-red-700 ring-red-200",
};

function label(status: InvitationStatus) {
  return status.toLowerCase().replace(/^\w/, (match) => match.toUpperCase());
}

export default function InvitationStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusStyles[status]}`}
    >
      {label(status)}
    </span>
  );
}
