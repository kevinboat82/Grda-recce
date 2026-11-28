"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LandParcelForm } from "@/components/land/LandParcelForm";
import { db, deleteLandParcel } from "@/lib/db";
import { acquisitionColor } from "@/lib/land";
import { syncPendingObservations } from "@/lib/firebase";
import type { LandParcel } from "@/types";

export function LandParcelList() {
  const parcels =
    useLiveQuery(() => db.landParcels.orderBy("updatedAt").reverse().toArray(), []) ??
    [];
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<LandParcel | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  if (showForm || editing) {
    return (
      <LandParcelForm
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
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-bold tracking-tight">Land status</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Add acquired / not acquired / cleared areas by coordinates. Sync to
          Firebase so every field phone shows them on the corridor map.
        </p>
      </div>

      <Button size="lg" className="w-full" onClick={() => setShowForm(true)}>
        <Plus className="h-5 w-5" />
        Add land area / coordinates
      </Button>

      <Button
        size="lg"
        variant="secondary"
        className="w-full"
        onClick={async () => {
          const result = await syncPendingObservations();
          setMsg(
            result.error ??
              `Synced · ↑${result.uploaded} ↓${result.downloaded}`
          );
          setTimeout(() => setMsg(null), 3000);
        }}
      >
        Sync land + observations to cloud
      </Button>

      {msg && (
        <p className="rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white">
          {msg}
        </p>
      )}

      <p className="text-xs font-semibold text-slate-500">
        {parcels.length} area{parcels.length === 1 ? "" : "s"}
      </p>

      <ul className="space-y-2">
        {parcels.map((p) => (
          <li
            key={p.id}
            className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">{p.name}</p>
                <p className="font-mono text-[11px] text-slate-500">
                  {p.geometryType === "point"
                    ? `Point · ${p.coordinates[0]?.lat.toFixed(5)}, ${p.coordinates[0]?.lng.toFixed(5)}`
                    : `Polygon · ${p.coordinates.length} vertices`}
                  {p.chainageFromKm != null &&
                    ` · KM ${p.chainageFromKm}${
                      p.chainageToKm != null ? `–${p.chainageToKm}` : ""
                    }`}
                </p>
              </div>
              <span
                className="mt-1 h-3 w-3 shrink-0 rounded-full"
                style={{ background: acquisitionColor(p.acquisitionStatus) }}
              />
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge
                className="text-white"
                style={{ background: acquisitionColor(p.acquisitionStatus) }}
              >
                {p.acquisitionStatus}
              </Badge>
              <Badge className="bg-slate-100 text-slate-700">
                {p.clearanceStatus}
              </Badge>
              <Badge
                className={
                  p.synced
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }
              >
                {p.synced ? "Synced" : "Pending Upload"}
              </Badge>
            </div>
            {p.notes && (
              <p className="mb-2 text-sm text-slate-700">{p.notes}</p>
            )}
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setEditing(p)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                onClick={() => {
                  if (confirm("Delete this land area?")) {
                    void deleteLandParcel(p.id);
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </li>
        ))}
        {parcels.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No land areas yet. When you get coordinates, add them here.
          </li>
        )}
      </ul>
    </div>
  );
}
