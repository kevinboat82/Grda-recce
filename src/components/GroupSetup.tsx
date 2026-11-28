"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIELD_GROUPS } from "@/data/fieldGroups";
import { db } from "@/lib/db";
import { useActiveGroup } from "@/lib/hooks/useActiveGroup";
import type { FieldGroupId } from "@/types";

/** First-launch / change-group picker — each phone selects which field group it belongs to. */
export function GroupSetup({ onComplete }: { onComplete?: () => void }) {
  const { groupId, observerName, setGroupId, setObserverName } = useActiveGroup();
  const team = useLiveQuery(() => db.team.toArray(), []) ?? [];
  const membersForGroup = team
    .filter((m) => m.group === groupId)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return (
    <div className="space-y-4 py-2">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-1 flex items-center gap-2 text-emerald-800">
          <Users className="h-5 w-5" />
          <p className="text-[10px] font-bold uppercase tracking-[0.14em]">
            Field assignment
          </p>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Select your recce group
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">
          Pins and observations on this device will be tagged to the group you
          choose. Match the GRDA / Army / RVNL roster sheet.
        </p>
      </div>

      <div className="space-y-2">
        {FIELD_GROUPS.map((g) => {
          const active = groupId === g.id;
          const count = team.filter((m) => m.group === g.id).length;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupId(g.id)}
              className={`w-full rounded-xl border p-4 text-left transition ${
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">
                    {g.shortLabel} · {g.segmentLabel}
                  </p>
                  <p
                    className={`mt-0.5 font-mono text-xs ${
                      active ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {g.startChainage} → {g.endChainage}
                  </p>
                  <p
                    className={`mt-1 text-xs ${
                      active ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {count} personnel on roster
                  </p>
                </div>
                <span
                  className="mt-1 h-3 w-3 shrink-0 rounded-full"
                  style={{ background: g.color }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {groupId && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="block space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Who is logging on this device? (optional)
            </span>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium"
              value={observerName}
              onChange={(e) => setObserverName(e.target.value)}
            >
              <option value="">— Select name —</option>
              {membersForGroup.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                  {m.isLead ? " (Lead)" : m.isMapReader ? " (Map Reader)" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <Button
        size="lg"
        className="w-full"
        disabled={!groupId}
        onClick={() => onComplete?.()}
      >
        Continue as {groupId ? labelFor(groupId) : "…"}
      </Button>
    </div>
  );
}

function labelFor(id: FieldGroupId) {
  return FIELD_GROUPS.find((g) => g.id === id)?.shortLabel ?? id;
}

/** Compact header chip to show / change active group. */
export function ActiveGroupChip({ onChange }: { onChange: () => void }) {
  const { group, observerName, hydrated } = useActiveGroup();
  if (!hydrated || !group) return null;

  return (
    <button
      type="button"
      onClick={onChange}
      className="inline-flex max-w-[9.5rem] flex-col items-end rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-right"
    >
      <span className="truncate text-[10px] font-bold uppercase tracking-wide text-slate-900">
        {group.shortLabel}
      </span>
      <span className="truncate text-[10px] text-slate-500">
        {observerName || group.segmentLabel}
      </span>
    </button>
  );
}
