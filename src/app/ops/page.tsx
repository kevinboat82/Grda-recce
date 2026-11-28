"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CorridorSchematic } from "@/components/CorridorSchematic";
import { ChecklistPanel } from "@/components/ops/ChecklistPanel";
import { ItineraryPanel } from "@/components/ops/ItineraryPanel";
import { TeamRoster } from "@/components/ops/TeamRoster";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "itinerary", label: "Itinerary" },
  { id: "team", label: "Team" },
  { id: "checklist", label: "Checklist" },
  { id: "map", label: "Schematic" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function OpsPage() {
  const [tab, setTab] = useState<TabId>("itinerary");

  return (
    <AppShell
      title="4-Day Ops"
      subtitle="1–4 Dec 2026 · Schedule, roster & readiness"
    >
      <div className="mb-3 grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-lg py-2 text-[11px] font-bold sm:text-xs",
              tab === t.id
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-50"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "itinerary" && <ItineraryPanel />}
      {tab === "team" && <TeamRoster />}
      {tab === "checklist" && <ChecklistPanel />}
      {tab === "map" && <CorridorSchematic />}
    </AppShell>
  );
}
