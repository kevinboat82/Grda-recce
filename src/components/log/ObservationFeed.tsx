"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ObservationForm } from "@/components/log/ObservationForm";
import { FIELD_GROUPS, groupLabel } from "@/data/fieldGroups";
import { db, deleteObservation } from "@/lib/db";
import { severityBg, severityLabel } from "@/lib/utils";
import {
  AGENCIES,
  CATEGORIES,
  SEVERITIES,
  type Agency,
  type ClearanceCategory,
  type FieldGroupId,
  type Observation,
  type Severity,
} from "@/types";

export function ObservationFeed() {
  const observations = useLiveQuery(
    () => db.observations.orderBy("createdAt").reverse().toArray(),
    []
  );
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Observation | null>(null);
  const [query, setQuery] = useState("");
  const [fieldGroup, setFieldGroup] = useState<FieldGroupId | "All">("All");
  const [agency, setAgency] = useState<Agency | "All">("All");
  const [category, setCategory] = useState<ClearanceCategory | "All">("All");
  const [severity, setSeverity] = useState<Severity | "All">("All");
  const [day, setDay] = useState<number | "All">("All");

  const filtered = useMemo(() => {
    const rows = observations ?? [];
    return rows.filter((o) => {
      if (fieldGroup !== "All" && o.fieldGroupId !== fieldGroup) return false;
      if (agency !== "All" && o.agency !== agency) return false;
      if (category !== "All" && o.category !== category) return false;
      if (severity !== "All" && o.severity !== severity) return false;
      if (day !== "All" && o.day !== day) return false;
      if (query) {
        const q = query.toLowerCase();
        const hay = `${o.notes} ${o.category} ${o.chainageLabel} ${o.observerName ?? ""} ${o.actions.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [observations, fieldGroup, agency, category, severity, day, query]);

  if (showForm || editing) {
    return (
      <ObservationForm
        initial={editing ?? undefined}
        onDone={() => {
          setShowForm(false);
          setEditing(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-3">
      <Button size="lg" className="w-full" onClick={() => setShowForm(true)}>
        <Plus className="h-5 w-5" />
        New Field Observation
      </Button>

      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative mb-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm"
            placeholder="Search notes, chainage, actions…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            className="rounded-lg border border-slate-300 px-2 py-2 text-xs font-semibold"
            value={fieldGroup}
            onChange={(e) =>
              setFieldGroup(e.target.value as FieldGroupId | "All")
            }
          >
            <option value="All">All Groups</option>
            {FIELD_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.shortLabel} · {g.segmentLabel}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 px-2 py-2 text-xs font-semibold"
            value={agency}
            onChange={(e) => setAgency(e.target.value as Agency | "All")}
          >
            <option value="All">All Agencies</option>
            {AGENCIES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 px-2 py-2 text-xs font-semibold"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Severity | "All")}
          >
            <option value="All">All Severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 px-2 py-2 text-xs font-semibold"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as ClearanceCategory | "All")
            }
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className="col-span-2 rounded-lg border border-slate-300 px-2 py-2 text-xs font-semibold"
            value={day}
            onChange={(e) =>
              setDay(e.target.value === "All" ? "All" : Number(e.target.value))
            }
          >
            <option value="All">All Days</option>
            {[1, 2, 3, 4].map((d) => (
              <option key={d} value={d}>
                Day {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-xs font-semibold text-slate-500">
        {filtered.length} observation{filtered.length === 1 ? "" : "s"}
      </p>

      <ul className="space-y-2">
        {filtered.map((obs) => (
          <li
            key={obs.id}
            className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-bold">{obs.chainageLabel}</p>
                <p className="text-sm font-semibold text-slate-800">{obs.category}</p>
              </div>
              <Badge className={severityBg(obs.severity)}>
                {severityLabel(obs.severity).split(" / ")[0]}
              </Badge>
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {obs.fieldGroupId && (
                <Badge className="bg-slate-900 text-white">
                  {groupLabel(obs.fieldGroupId)}
                </Badge>
              )}
              <Badge className="bg-slate-100 text-slate-700">{obs.agency}</Badge>
              <Badge className="bg-slate-100 text-slate-700">Day {obs.day}</Badge>
              <Badge
                className={
                  obs.synced
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }
              >
                {obs.synced ? "Synced" : "Pending Upload"}
              </Badge>
            </div>
            {obs.observerName && (
              <p className="mb-1 text-xs font-medium text-slate-500">
                Logged by {obs.observerName}
              </p>
            )}
            {obs.notes && (
              <p className="mb-2 text-sm text-slate-700">{obs.notes}</p>
            )}
            {obs.actions.length > 0 && (
              <p className="mb-2 text-xs text-slate-500">
                {obs.actions.join(" · ")}
              </p>
            )}
            <p className="mb-3 text-[11px] text-slate-400">
              {new Date(obs.createdAt).toLocaleString()} · {obs.lat.toFixed(5)},{" "}
              {obs.lng.toFixed(5)}
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setEditing(obs)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                onClick={() => {
                  if (confirm("Delete this observation?")) {
                    void deleteObservation(obs.id);
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No observations yet. Capture the first field pin.
          </li>
        )}
      </ul>
    </div>
  );
}
