"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export type AnalyticsChartDatum = {
  key: string;
  label: string;
  value: number;
  color: string;
  softColor: string;
  description: string;
};

type AnalyticsChartProps = {
  data: AnalyticsChartDatum[];
  total: number;
  completionRate: number;
};

type TooltipContentProps = {
  active?: boolean;
  payload?: Array<{
    payload: AnalyticsChartDatum;
  }>;
};

type PieLabelProps = {
  cx?: number;
  cy?: number;
  midAngle?: number;
  outerRadius?: number;
  percent?: number;
  value?: number;
};

const RADIAN = Math.PI / 180;

function AnalyticsTooltip({
  active,
  payload,
}: TooltipContentProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0].payload;

  return (
    <div className="rounded-2xl border border-white/70 bg-white/95 px-4 py-3 shadow-xl shadow-violet-950/10 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <p className="text-sm font-semibold text-zinc-900">
          {item.label}
        </p>
      </div>

      <p className="mt-1 text-sm text-zinc-500">
        {item.value}{" "}
        {item.value === 1 ? "task" : "tasks"}
      </p>
    </div>
  );
}

function renderPieLabel({
  cx = 0,
  cy = 0,
  midAngle = 0,
  outerRadius = 0,
  percent = 0,
  value = 0,
}: PieLabelProps) {
  if (value === 0 || percent < 0.06) {
    return null;
  }

  const radius = outerRadius + 22;
  const x =
    cx +
    radius *
      Math.cos(-midAngle * RADIAN);
  const y =
    cy +
    radius *
      Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#3f3f46"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      className="text-xs font-semibold"
    >
      {`${Math.round(percent * 100)}%`}
    </text>
  );
}

export default function AnalyticsChart({
  data,
  total,
  completionRate,
}: AnalyticsChartProps) {
  const hasTasks = total > 0;

  return (
    <section className="rounded-[32px] border border-white/60 bg-white/75 p-6 shadow-2xl shadow-violet-950/10 backdrop-blur-2xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-violet-600">
            Productivity distribution
          </p>

          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
            Task status analytics
          </h2>
        </div>

        <div className="rounded-2xl border border-white/70 bg-white/80 px-4 py-3 shadow-lg shadow-violet-950/5">
          <p className="text-xs font-medium uppercase text-zinc-400">
            Completion
          </p>
          <p className="text-2xl font-semibold text-zinc-950">
            {completionRate}%
          </p>
        </div>
      </div>

      <div className="relative mt-8 h-[360px] min-h-[360px]">
        {hasTasks ? (
          <>
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius="48%"
                  outerRadius="74%"
                  paddingAngle={3}
                  cornerRadius={12}
                  isAnimationActive
                  animationDuration={900}
                  label={renderPieLabel}
                  labelLine={false}
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      stroke="rgba(255,255,255,0.9)"
                      strokeWidth={3}
                    />
                  ))}
                </Pie>

                <Tooltip
                  content={<AnalyticsTooltip />}
                  cursor={false}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-white/70 bg-white/85 text-center shadow-xl shadow-violet-950/10 backdrop-blur-xl">
                <span className="text-4xl font-semibold tracking-tight text-zinc-950">
                  {total}
                </span>
                <span className="mt-1 text-xs font-medium uppercase text-zinc-400">
                  total tasks
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="flex h-64 w-64 max-w-full flex-col items-center justify-center rounded-full border border-dashed border-violet-200 bg-gradient-to-br from-white via-violet-50 to-fuchsia-50 text-center shadow-inner shadow-violet-950/5">
              <span className="text-4xl font-semibold tracking-tight text-zinc-950">
                0
              </span>
              <span className="mt-2 max-w-36 text-sm leading-6 text-zinc-500">
                Create tasks to unlock status analytics.
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {data.map((item) => {
          const percentage =
            total === 0
              ? 0
              : Math.round(
                  (item.value / total) * 100,
                );

          return (
            <div
              key={item.key}
              className="rounded-2xl border border-white/60 bg-white/70 p-4 transition duration-300 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-lg hover:shadow-violet-950/5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 rounded-full shadow-sm"
                    style={{
                      backgroundColor: item.color,
                    }}
                  />
                  <p className="text-sm font-semibold text-zinc-900">
                    {item.label}
                  </p>
                </div>

                <p className="text-sm font-semibold text-zinc-950">
                  {percentage}%
                </p>
              </div>

              <p className="mt-2 text-sm text-zinc-500">
                {item.value}{" "}
                {item.value === 1
                  ? "task"
                  : "tasks"}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
