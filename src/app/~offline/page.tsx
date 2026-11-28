export default function OfflineFallbackPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-slate-100 px-6 text-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-800">
        GRDA · Ghana Army · RVNL
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        You&apos;re offline
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">
        The field app shell is still available from cache. Reopen Corridor Map,
        Field Log, or Ops — local IndexedDB data remains intact.
      </p>
    </main>
  );
}
