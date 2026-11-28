import Papa from "papaparse";
import { MISSION } from "@/data/corridorData";
import { FIELD_GROUPS, groupLabel } from "@/data/fieldGroups";
import { observationsToGeoJSON } from "@/lib/geo";
import { downloadBlob } from "@/lib/utils";
import type { Observation } from "@/types";

export function exportObservationsCsv(observations: Observation[]) {
  const rows = observations.map((o) => ({
    FieldGroup: o.fieldGroupId ? groupLabel(o.fieldGroupId) : "",
    FieldGroupId: o.fieldGroupId ?? "",
    Observer: o.observerName ?? "",
    Chainage: o.chainageLabel,
    ChainageKm: o.chainageKm.toFixed(3),
    Latitude: o.lat,
    Longitude: o.lng,
    Elevation_m: o.elevation ?? "",
    Accuracy_m: o.accuracy ?? "",
    Agency: o.agency,
    Category: o.category,
    Severity: o.severity,
    Notes: o.notes,
    Actions: o.actions.join("; "),
    Day: o.day,
    Timestamp: o.createdAt,
    SyncStatus: o.synced ? "Synced" : "Pending Upload",
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  downloadBlob(blob, `GRDA_Western_Corridor_Observations_${dateStamp()}.csv`);
}

export function exportObservationsGeoJson(observations: Observation[]) {
  const geojson = observationsToGeoJSON(observations);
  const blob = new Blob([JSON.stringify(geojson, null, 2)], {
    type: "application/geo+json",
  });
  downloadBlob(blob, `GRDA_Western_Corridor_${dateStamp()}.geojson`);
}

export function buildWhatsAppSitRep(observations: Observation[]): string {
  const high = observations.filter((o) => o.severity === "High");
  const medium = observations.filter((o) => o.severity === "Medium");
  const low = observations.filter((o) => o.severity === "Low");
  const pending = observations.filter((o) => !o.synced).length;

  const byGroup = FIELD_GROUPS.map(
    (g) =>
      `• ${g.shortLabel} (${g.segmentLabel}): ${
        observations.filter((o) => o.fieldGroupId === g.id).length
      }`
  ).join("\n");

  const byAgency = ["GRDA", "Ghana Army", "RVNL"]
    .map((a) => `• ${a}: ${observations.filter((o) => o.agency === a).length}`)
    .join("\n");

  const blockers = high
    .slice(0, 8)
    .map(
      (o) =>
        `• [${o.chainageLabel}] ${o.fieldGroupId ?? "?"} · ${o.category} — ${o.agency}\n  ${o.notes || "(no notes)"}`
    )
    .join("\n");

  return [
    `*${MISSION.codename} — SITREP*`,
    `${MISSION.title}`,
    `Window: ${MISSION.startDate} → ${MISSION.endDate} | ${MISSION.lengthKm} km`,
    ``,
    `*Summary*`,
    `• Total observations: ${observations.length}`,
    `• High (Blockers): ${high.length}`,
    `• Medium: ${medium.length}`,
    `• Low: ${low.length}`,
    `• Pending upload: ${pending}`,
    ``,
    `*By Field Group*`,
    byGroup,
    ``,
    `*By Agency*`,
    byAgency,
    ``,
    `*Top Blockers*`,
    blockers || "• None logged yet",
    ``,
    `_Generated offline from field PWA_`,
  ].join("\n");
}

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}
