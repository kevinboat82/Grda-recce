"use client";

import { useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIELD_GROUPS, groupLabel, suggestGroupForChainage } from "@/data/fieldGroups";
import { addObservation, updateObservation } from "@/lib/db";
import { computeChainage } from "@/lib/geo";
import { useActiveGroup } from "@/lib/hooks/useActiveGroup";
import { useGps } from "@/lib/hooks/useGps";
import { missionDayFromDate } from "@/lib/utils";
import {
  ACTION_CHIPS,
  AGENCIES,
  CATEGORIES,
  SEVERITIES,
  type Agency,
  type ClearanceCategory,
  type FieldGroupId,
  type Observation,
  type Severity,
} from "@/types";

interface Props {
  initial?: Observation;
  onDone: () => void;
}

export function ObservationForm({ initial, onDone }: Props) {
  const { fix, chainage } = useGps(true);
  const { groupId: activeGroupId, observerName: sessionObserver } = useActiveGroup();
  const [agency, setAgency] = useState<Agency>(initial?.agency ?? "GRDA");
  const [fieldGroupId, setFieldGroupId] = useState<FieldGroupId>(
    initial?.fieldGroupId ?? activeGroupId ?? "G1"
  );
  const [observerName, setObserverName] = useState(
    initial?.observerName ?? sessionObserver ?? ""
  );
  const [category, setCategory] = useState<ClearanceCategory>(
    initial?.category ?? CATEGORIES[0]
  );
  const [severity, setSeverity] = useState<Severity>(initial?.severity ?? "Medium");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [actions, setActions] = useState<string[]>(initial?.actions ?? []);
  const [photoBlob, setPhotoBlob] = useState<Blob | undefined>(initial?.photoBlob);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAction = (chip: string) => {
    setActions((prev) =>
      prev.includes(chip) ? prev.filter((a) => a !== chip) : [...prev, chip]
    );
  };

  const onPhoto = async (file: File | null) => {
    if (!file) return;
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.45,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
      });
      setPhotoBlob(compressed);
      setPhotoPreview(URL.createObjectURL(compressed));
    } catch {
      setError("Photo compression failed");
    }
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const lat = initial?.lat ?? fix?.lat;
      const lng = initial?.lng ?? fix?.lng;
      if (lat == null || lng == null) {
        setError("GPS fix required to save observation.");
        setSaving(false);
        return;
      }
      const chain = initial
        ? {
            chainageKm: initial.chainageKm,
            chainageLabel: initial.chainageLabel,
          }
        : computeChainage(lat, lng);

      const resolvedGroup =
        fieldGroupId ||
        activeGroupId ||
        suggestGroupForChainage(chain.chainageKm).id;

      const payload = {
        agency,
        category,
        severity,
        lat,
        lng,
        elevation: initial?.elevation ?? fix?.elevation ?? null,
        accuracy: initial?.accuracy ?? fix?.accuracy ?? null,
        chainageKm: chain.chainageKm,
        chainageLabel: chain.chainageLabel,
        notes,
        actions,
        photoBlob,
        photoMime: photoBlob?.type,
        day: initial?.day ?? missionDayFromDate(),
        fieldGroupId: resolvedGroup,
        observerName: observerName || undefined,
      };

      if (initial) {
        await updateObservation(initial.id, payload);
      } else {
        await addObservation(payload);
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
          {initial ? "Edit Observation" : "Quick Capture"}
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

      <Field label="Field Group">
        <div className="grid grid-cols-3 gap-1.5">
          {FIELD_GROUPS.map((g) => (
            <Chip
              key={g.id}
              active={fieldGroupId === g.id}
              onClick={() => setFieldGroupId(g.id)}
              label={g.shortLabel}
            />
          ))}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          {groupLabel(fieldGroupId)}
        </p>
      </Field>

      <Field label="Logged by (optional)">
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          value={observerName}
          onChange={(e) => setObserverName(e.target.value)}
          placeholder="Your name from the roster"
        />
      </Field>

      <Field label="Agency Tag">
        <div className="grid grid-cols-3 gap-1.5">
          {AGENCIES.map((a) => (
            <Chip
              key={a}
              active={agency === a}
              onClick={() => setAgency(a)}
              label={a === "Ghana Army" ? "Army" : a}
            />
          ))}
        </div>
      </Field>

      <Field label="Clearance Category">
        <select
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium"
          value={category}
          onChange={(e) => setCategory(e.target.value as ClearanceCategory)}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Severity">
        <div className="grid grid-cols-3 gap-1.5">
          {SEVERITIES.map((s) => (
            <Chip
              key={s}
              active={severity === s}
              onClick={() => setSeverity(s)}
              label={s === "High" ? "High (Blocker)" : s}
              tone={s}
            />
          ))}
        </div>
      </Field>

      <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
        Auto · {chainage?.chainageLabel ?? initial?.chainageLabel ?? "—"} ·{" "}
        {fix
          ? `${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)}`
          : initial
            ? `${initial.lat.toFixed(5)}, ${initial.lng.toFixed(5)}`
            : "No GPS"}{" "}
        · Elev {fix?.elevation != null ? `${Math.round(fix.elevation)}m` : "—"}
      </div>

      <Field label="Field Photo">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-sm font-semibold text-slate-700">
          <Camera className="h-5 w-5" />
          {photoBlob || photoPreview ? "Replace Photo" : "Capture Photo"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => onPhoto(e.target.files?.[0] ?? null)}
          />
        </label>
        {photoPreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoPreview}
            alt="Field capture preview"
            className="mt-2 max-h-40 w-full rounded-lg object-cover"
          />
        )}
      </Field>

      <Field label="Notes & Recommended Action">
        <textarea
          className="min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Concise field notes…"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ACTION_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => toggleAction(chip)}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                actions.includes(chip)
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
      </Field>

      {error && <p className="text-sm font-medium text-red-600">{error}</p>}

      <Button size="lg" className="w-full" onClick={save} disabled={saving}>
        <Save className="h-5 w-5" />
        {saving ? "Saving…" : "Save to Field Log"}
      </Button>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function Chip({
  label,
  active,
  onClick,
  tone,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  tone?: Severity;
}) {
  const activeTone =
    tone === "High"
      ? "bg-red-600 text-white"
      : tone === "Medium"
        ? "bg-amber-500 text-white"
        : tone === "Low"
          ? "bg-emerald-600 text-white"
          : "bg-slate-900 text-white";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-2 py-2 text-xs font-bold ${
        active ? activeTone : "bg-slate-100 text-slate-700"
      }`}
    >
      {label}
    </button>
  );
}
