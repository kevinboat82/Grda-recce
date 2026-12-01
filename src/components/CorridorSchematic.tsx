"use client";

import { useState } from "react";
import { Expand, MapIcon } from "lucide-react";
import { CORRIDOR_SEGMENTS, CORRIDOR_TOTAL_KM, MISSION } from "@/data/corridorData";
import { FIELD_GROUPS } from "@/data/fieldGroups";

export function CorridorSchematic({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
              <MapIcon className="h-3.5 w-3.5" />
              KMZ + schematic
            </div>
            <h3 className="mt-0.5 text-sm font-bold tracking-tight text-slate-900">
              Western Corridor · Takoradi → Nyinahin
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {CORRIDOR_TOTAL_KM} km surveyed KMZ centerline · field map uses live alignment
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Expand className="h-3.5 w-3.5" />
            Enlarge
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="block w-full bg-slate-50"
          aria-label="Open corridor schematic fullscreen"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={MISSION.schematicPath}
            alt="GRDA Western Corridor schematic map showing Takoradi to Nyinahin alignment"
            className={`w-full object-contain object-top ${compact ? "max-h-48" : "max-h-72"}`}
          />
        </button>

        <div className="space-y-3 px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Schematic segments
          </p>
          <ul className="space-y-1.5">
            {CORRIDOR_SEGMENTS.map((seg) => (
              <li
                key={`${seg.from}-${seg.to}`}
                className="flex items-center justify-between text-sm"
              >
                <span className="font-medium text-slate-700">
                  {seg.from} → {seg.to}
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                  {seg.km} km
                </span>
              </li>
            ))}
          </ul>

          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Field group coverage
          </p>
          <ul className="space-y-1.5">
            {FIELD_GROUPS.map((g) => (
              <li
                key={g.id}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: g.color }}
                  />
                  {g.shortLabel}
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-500">
                  {g.startChainage}–{g.endChainage}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {open && (
        <div
          className="fixed inset-0 z-[80] flex flex-col bg-slate-950/90 p-3 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Corridor schematic"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-white">
              Western Corridor schematic
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-slate-900"
            >
              Close
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto rounded-xl bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={MISSION.schematicPath}
              alt="GRDA Western Corridor schematic map fullscreen"
              className="mx-auto h-auto w-full max-w-4xl object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
