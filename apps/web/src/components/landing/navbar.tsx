export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-white/60 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        {/* Logo */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">
            Veltrix
          </h1>

          <p className="text-sm text-zinc-500">
            AI Workspace OS
          </p>
        </div>

        {/* Navigation */}
        <nav className="hidden items-center gap-8 lg:flex">
          <button className="text-sm text-zinc-600 transition hover:text-black">
            Features
          </button>

          <button className="text-sm text-zinc-600 transition hover:text-black">
            Solutions
          </button>

          <button className="text-sm text-zinc-600 transition hover:text-black">
            Enterprise
          </button>

          <button className="text-sm text-zinc-600 transition hover:text-black">
            Pricing
          </button>
        </nav>

        {/* Right */}
        <div className="flex items-center gap-3">
          <button className="rounded-2xl border border-zinc-200 px-5 py-2 text-sm font-medium transition hover:bg-zinc-100">
            Login
          </button>

          <button className="rounded-2xl bg-violet-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-violet-500">
            Start Free
          </button>
        </div>
      </div>
    </header>
  );
}