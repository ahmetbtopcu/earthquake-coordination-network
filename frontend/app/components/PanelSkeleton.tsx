"use client";

export default function PanelSkeleton() {
  return (
    <div className="min-h-screen bg-[#0c1929]">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center justify-between">
          <div className="h-6 w-32 rounded bg-cyan-800/50 animate-pulse" />
          <div className="h-8 w-20 rounded bg-cyan-800/50 animate-pulse" />
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 space-y-8">
        <div className="h-6 w-48 rounded bg-cyan-800/50 animate-pulse" />
        <div className="p-4 bg-[#0f172a]/90 border border-cyan-800/50 rounded-lg space-y-3">
          <div className="h-10 w-full rounded bg-cyan-800/50 animate-pulse" />
          <div className="h-10 w-full rounded bg-cyan-800/50 animate-pulse" />
          <div className="h-10 w-3/4 rounded bg-cyan-800/50 animate-pulse" />
        </div>
        <div className="space-y-3">
          <div className="h-6 w-56 rounded bg-cyan-800/50 animate-pulse" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-lg bg-[#0f172a]/90 border border-cyan-800/50">
              <div className="h-5 w-2/3 rounded bg-cyan-800/50 animate-pulse mb-2" />
              <div className="h-4 w-full rounded bg-cyan-800/40 animate-pulse" />
              <div className="h-4 w-1/2 rounded bg-cyan-800/40 animate-pulse mt-2" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
