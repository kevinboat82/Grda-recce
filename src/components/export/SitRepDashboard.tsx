"use client";

import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CORRIDOR_TOTAL_KM, MISSION } from "@/data/corridorData";
import { FIELD_GROUPS } from "@/data/fieldGroups";
import { db } from "@/lib/db";
import { AGENCIES, CATEGORIES } from "@/types";

export function SitRepDashboard() {
  const observations = useLiveQuery(() => db.observations.toArray(), []);

  const stats = useMemo(() => {
    const rows = observations ?? [];
    const high = rows.filter((o) => o.severity === "High").length;
    const medium = rows.filter((o) => o.severity === "Medium").length;
    const low = rows.filter((o) => o.severity === "Low").length;
    const maxChainage = rows.reduce(
      (max, o) => Math.max(max, o.chainageKm),
      0
    );
    const progressPct = Math.min(100, (maxChainage / CORRIDOR_TOTAL_KM) * 100);
    const byGroup = FIELD_GROUPS.map((g) => ({
      id: g.id,
      label: `${g.shortLabel} · ${g.segmentLabel}`,
      count: rows.filter((o) => o.fieldGroupId === g.id).length,
      color: g.color,
    }));
    const byAgency = AGENCIES.map((a) => ({
      agency: a,
      count: rows.filter((o) => o.agency === a).length,
    }));
    const byCategory = CATEGORIES.map((c) => ({
      category: c,
      count: rows.filter((o) => o.category === c).length,
    })).filter((c) => c.count > 0);

    return {
      total: rows.length,
      high,
      medium,
      low,
      pending: rows.filter((o) => !o.synced).length,
      progressPct,
      byGroup,
      byAgency,
      byCategory,
    };
  }, [observations]);

  return (
    <div className="space-y-3 print:space-y-4">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
          Executive SitRep
        </p>
        <h2 className="mt-1 text-lg font-bold tracking-tight">{MISSION.codename}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {MISSION.title} · {MISSION.startDate} – {MISSION.endDate} ·{" "}
          {MISSION.lengthKm} km · {MISSION.regions.join(", ")} Regions
        </p>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Metric label="Observations" value={String(stats.total)} />
        <Metric label="High Blockers" value={String(stats.high)} accent="red" />
        <Metric label="Medium" value={String(stats.medium)} accent="amber" />
        <Metric label="Pending Upload" value={String(stats.pending)} />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
          Estimated corridor progress
        </p>
        <p className="font-mono text-2xl font-bold tabular-nums">
          {stats.progressPct.toFixed(1)}%
        </p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-slate-900"
            style={{ width: `${stats.progressPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Based on farthest logged chainage along Takoradi–Nyinahyin.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
          By field group
        </p>
        <ul className="space-y-2">
          {stats.byGroup.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between gap-3 text-sm font-semibold"
            >
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: row.color }}
                />
                {row.label}
              </span>
              <span className="font-mono tabular-nums">{row.count}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
          By agency
        </p>
        <ul className="space-y-2">
          {stats.byAgency.map((row) => (
            <li
              key={row.agency}
              className="flex items-center justify-between text-sm font-semibold"
            >
              <span>{row.agency}</span>
              <span className="font-mono tabular-nums">{row.count}</span>
            </li>
          ))}
        </ul>
      </section>

      {stats.byCategory.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            By category
          </p>
          <ul className="space-y-2">
            {stats.byCategory.map((row) => (
              <li
                key={row.category}
                className="flex items-start justify-between gap-3 text-sm"
              >
                <span className="font-medium text-slate-700">{row.category}</span>
                <span className="shrink-0 font-mono font-bold tabular-nums">
                  {row.count}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "red" | "amber";
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p
        className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
          accent === "red"
            ? "text-red-600"
            : accent === "amber"
              ? "text-amber-600"
              : "text-slate-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
