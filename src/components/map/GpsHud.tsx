"use client";

import type { ChainageResult } from "@/lib/geo";
import { formatCoord } from "@/lib/utils";
import type { GpsFix } from "@/types";
import { Crosshair, Navigation } from "lucide-react";

export function GpsHud({
  fix,
  chainage,
  error,
}: {
  fix: GpsFix | null;
  chainage: ChainageResult | null;
  error: string | null;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
          <Navigation className="h-3.5 w-3.5 text-emerald-700" />
          Live GPS Telemetry
        </div>
        <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
          {chainage?.chainageLabel ?? "KM —+—"}
        </span>
      </div>

      {error ? (
        <p className="text-sm font-medium text-red-600">{error}</p>
      ) : !fix ? (
        <p className="text-sm text-slate-500">Acquiring high-accuracy fix…</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          <div>
            <dt className="text-[10px] font-bold uppercase text-slate-400">Latitude</dt>
            <dd className="font-mono font-semibold">{formatCoord(fix.lat)}° N</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase text-slate-400">Longitude</dt>
            <dd className="font-mono font-semibold">
              {formatCoord(Math.abs(fix.lng))}° W
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase text-slate-400">Elevation</dt>
            <dd className="font-mono font-semibold">
              {fix.elevation != null ? `${Math.round(fix.elevation)} m` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase text-slate-400">Accuracy</dt>
            <dd className="font-mono font-semibold">
              {fix.accuracy != null ? `±${Math.round(fix.accuracy)} m` : "—"}
            </dd>
          </div>
          <div className="col-span-2 flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5">
            <Crosshair className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-xs text-slate-600">
              {chainage
                ? `${chainage.progressPct.toFixed(1)}% corridor · ${Math.round(chainage.distanceFromLineM)} m from alignment`
                : "Computing chainage…"}
            </span>
          </div>
        </dl>
      )}
    </div>
  );
}
