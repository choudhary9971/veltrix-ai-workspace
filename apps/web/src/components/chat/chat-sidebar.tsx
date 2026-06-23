import TeamMemberCard, {
  type TeamMember,
} from "./team-member-card";

type Props = {
  members: TeamMember[];
  activeMember: TeamMember | null;
  onSelectMember: (member: TeamMember) => void;
};

export default function ChatSidebar({
  members,
  activeMember,
  onSelectMember,
}: Props) {
  const onlineCount = members.filter(
    (member) => member.online,
  ).length;

  return (
    <aside className="rounded-[32px] border border-white/70 bg-white/70 p-4 shadow-lg shadow-violet-950/5 backdrop-blur-2xl lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)]">
      <div className="flex items-start justify-between gap-3 px-1">
        <div>
          <h2 className="text-lg font-semibold">
            Team
          </h2>

          <p className="mt-1 text-xs text-zinc-500">
            {onlineCount} online now
          </p>
        </div>

        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
          Live
        </span>
      </div>

      <div className="mt-4 space-y-2 overflow-y-auto pr-1">
        {members.length ? (
          members.map((member) => (
            <TeamMemberCard
              key={member.id}
              member={member}
              selected={
                activeMember?.id === member.id
              }
              onSelect={onSelectMember}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-zinc-200 bg-white/70 px-4 py-6 text-sm text-zinc-500">
            No workspace members yet.
          </div>
        )}
      </div>
    </aside>
  );
}
