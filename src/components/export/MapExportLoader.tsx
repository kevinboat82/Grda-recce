"use client";

import dynamic from "next/dynamic";

export const MapExportLoader = dynamic(
  () =>
    import("@/components/export/MapExportView").then((m) => m.MapExportView),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading annotated map…
      </div>
    ),
  }
);
