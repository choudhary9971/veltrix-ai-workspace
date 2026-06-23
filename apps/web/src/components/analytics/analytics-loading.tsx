export default function AnalyticsLoading() {
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="min-h-[460px] rounded-[32px] border border-white/60 bg-white/70 p-6 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
          <div className="h-5 w-36 animate-pulse rounded-full bg-violet-100" />
          <div className="mt-4 h-8 w-72 max-w-full animate-pulse rounded-full bg-zinc-100" />
          <div className="mx-auto mt-12 h-72 w-72 max-w-full animate-pulse rounded-full bg-gradient-to-br from-violet-100 via-fuchsia-100 to-cyan-100" />
        </div>

        <div className="rounded-[32px] border border-white/60 bg-white/70 p-6 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
          <div className="h-5 w-32 animate-pulse rounded-full bg-violet-100" />
          <div className="mt-6 space-y-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-2xl bg-zinc-100"
              />
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-40 animate-pulse rounded-[28px] border border-white/60 bg-white/70 shadow-lg shadow-violet-950/5"
          />
        ))}
      </div>
    </div>
  );
}
