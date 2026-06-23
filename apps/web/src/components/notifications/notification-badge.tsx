import { Bell } from "lucide-react";

type Props = {
  count: number;
  label?: string;
};

export default function NotificationBadge({
  count,
  label = "Notifications",
}: Props) {
  return (
    <span className="relative inline-flex items-center gap-2">
      <Bell className="h-4 w-4" />
      <span>{label}</span>
      {count > 0 && (
        <span className="ml-auto rounded-full bg-fuchsia-600 px-2 py-0.5 text-[11px] font-semibold leading-5 text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </span>
  );
}
