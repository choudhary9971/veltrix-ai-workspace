import { MessageSquare } from "lucide-react";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  email: string;
  online: boolean;
  unread: number;
};

type Props = {
  member: TeamMember;
  selected: boolean;
  onSelect: (member: TeamMember) => void;
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function TeamMemberCard({
  member,
  selected,
  onSelect,
}: Props) {
  return (
    <button
      type="button"
      onClick={() => onSelect(member)}
      className={`group flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition ${
        selected
          ? "border-violet-200 bg-violet-50/80 shadow-lg shadow-violet-950/5"
          : "border-transparent hover:border-white/70 hover:bg-white/70"
      }`}
    >
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-semibold text-white shadow-md shadow-violet-600/20">
        {initials(member.name)}
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
            member.online
              ? "bg-emerald-500"
              : "bg-zinc-300"
          }`}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-zinc-900">
            {member.name}
          </p>

          {member.unread > 0 && (
            <span className="ml-auto rounded-full bg-fuchsia-600 px-2 py-0.5 text-xs font-semibold text-white">
              {member.unread}
            </span>
          )}
        </div>

        <p className="mt-1 truncate text-xs text-zinc-500">
          {member.role}
        </p>
      </div>

      <MessageSquare className="h-4 w-4 text-zinc-300 transition group-hover:text-violet-500" />
    </button>
  );
}
