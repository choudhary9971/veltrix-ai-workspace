import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react";

type AnalyticsCardProps = {
  title: string;
  value: string;
  detail: string;
  icon: ComponentType<LucideProps>;
  accent: string;
};

export default function AnalyticsCard({
  title,
  value,
  detail,
  icon: Icon,
  accent,
}: AnalyticsCardProps) {
  return (
    <article className="group rounded-[28px] border border-white/60 bg-white/75 p-5 shadow-lg shadow-violet-950/5 backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-950/10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-zinc-500">
            {title}
          </p>

          <p className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950">
            {value}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-white shadow-lg transition duration-300 group-hover:scale-105`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-5 text-sm leading-6 text-zinc-500">
        {detail}
      </p>
    </article>
  );
}
