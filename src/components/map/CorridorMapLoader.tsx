"use client";

import dynamic from "next/dynamic";

const CorridorMap = dynamic(
  () =>
    import("@/components/map/CorridorMap").then((mod) => mod.CorridorMap),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
        Loading corridor map…
      </div>
    ),
  }
);

export function CorridorMapLoader() {
  return <CorridorMap />;
}
