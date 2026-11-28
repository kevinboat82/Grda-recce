"use client";

import { useState } from "react";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addLandParcel, updateLandParcel } from "@/lib/db";
import { parseCoordinateText } from "@/lib/land";
import {
  ACQUISITION_STATUSES,
  CLEARANCE_STATUSES,
  type AcquisitionStatus,
  type ClearanceStatus,
  type LandParcel,
} from "@/types";

interface Props {
  initial?: LandParcel;
  onDone: () => void;
}

export function LandParcelForm({ initial, onDone }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [acquisitionStatus, setAcquisitionStatus] = useState<AcquisitionStatus>(
    initial?.acquisitionStatus ?? "Not Acquired"
  );
  const [clearanceStatus, setClearanceStatus] = useState<ClearanceStatus>(
    initial?.clearanceStatus ?? "Not Cleared"
  );
  const [coordText, setCoordText] = useState(
    initial?.coordinates.map((p) => `${p.lat}, ${p.lng}`).join("\n") ?? ""
  );
  const [chainageFrom, setChainageFrom] = useState(
    initial?.chainageFromKm?.toString() ?? ""
  );
  const [chainageTo, setChainageTo] = useState(
    initial?.chainageToKm?.toString() ?? ""
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    if (!name.trim()) {
      setError("Enter a parcel / sector name.");
      return;
    }
    const parsed = parseCoordinateText(coordText);
    if (parsed.error || parsed.points.length === 0) {
      setError(parsed.error ?? "Coordinates required.");
      return;
    }
    if (parsed.points.length === 2) {
      setError("Use 1 point, or 3+ points for a polygon area.");
      return;
    }

    const geometryType = parsed.points.length === 1 ? "point" : "polygon";
    const chainageFromKm = chainageFrom ? Number(chainageFrom) : undefined;
    const chainageToKm = chainageTo ? Number(chainageTo) : undefined;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        acquisitionStatus,
        clearanceStatus,
        geometryType: geometryType as "point" | "polygon",
        coordinates: parsed.points,
        chainageFromKm: Number.isFinite(chainageFromKm) ? chainageFromKm : undefined,
        chainageToKm: Number.isFinite(chainageToKm) ? chainageToKm : undefined,
        notes: notes.trim(),
      };

      if (initial) {
        await updateLandParcel(initial.id, payload);
      } else {
        await addLandParcel(payload);
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight">
          {initial ? "Edit land area" : "Add land area"}
        </h2>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <label className="block space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
          Name / sector
        </span>
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Tarkwa ROW Lot 12"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
          Acquisition status
        </span>
        <select
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium"
          value={acquisitionStatus}
          onChange={(e) =>
            setAcquisitionStatus(e.target.value as AcquisitionStatus)
          }
        >
          {ACQUISITION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
          Clearance status
        </span>
        <select
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium"
          value={clearanceStatus}
          onChange={(e) => setClearanceStatus(e.target.value as ClearanceStatus)}
        >
          {CLEARANCE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
          Coordinates (one per line: lat, lng)
        </span>
        <textarea
          className="min-h-28 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
          value={coordText}
          onChange={(e) => setCoordText(e.target.value)}
          placeholder={"5.3018, -1.9886\n5.3100, -1.9950\n5.3050, -1.9800"}
        />
        <span className="text-[11px] text-slate-500">
          1 line = point marker · 3+ lines = polygon area on everyone&apos;s map
        </span>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Chainage from (km)
          </span>
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            inputMode="decimal"
            value={chainageFrom}
            onChange={(e) => setChainageFrom(e.target.value)}
            placeholder="66"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Chainage to (km)
          </span>
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            inputMode="decimal"
            value={chainageTo}
            onChange={(e) => setChainageTo(e.target.value)}
            placeholder="72"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
          Notes
        </span>
        <textarea
          className="min-h-20 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Compensation pending, survey ref, community notes…"
        />
      </label>

      {error && <p className="text-sm font-medium text-red-600">{error}</p>}

      <Button size="lg" className="w-full" onClick={save} disabled={saving}>
        <Save className="h-5 w-5" />
        {saving ? "Saving…" : "Save land area"}
      </Button>
    </div>
  );
}
