import Papa from "papaparse";
import {
  CORRIDOR_DATA_FILES,
  CORRIDOR_LINE,
  CORRIDOR_WAYPOINTS,
  MISSION,
} from "@/data/corridorData";
import { FIELD_GROUPS, groupLabel } from "@/data/fieldGroups";
import { buildFullProjectGeoJSON } from "@/lib/geo";
import { acquisitionColor } from "@/lib/land";
import { downloadBlob } from "@/lib/utils";
import type { LandParcel, Observation } from "@/types";

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}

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
  downloadBlob(blob, `GRDA_Observations_${dateStamp()}.csv`);
}

export function exportLandParcelsCsv(parcels: LandParcel[]) {
  const rows = parcels.map((p) => ({
    Name: p.name,
    Acquisition: p.acquisitionStatus,
    Clearance: p.clearanceStatus,
    Geometry: p.geometryType,
    Latitude: p.coordinates[0]?.lat ?? "",
    Longitude: p.coordinates[0]?.lng ?? "",
    Vertices: p.coordinates.length,
    Coordinates: p.coordinates.map((c) => `${c.lat},${c.lng}`).join(" | "),
    ChainageFromKm: p.chainageFromKm ?? "",
    ChainageToKm: p.chainageToKm ?? "",
    Notes: p.notes,
    UpdatedAt: p.updatedAt,
    SyncStatus: p.synced ? "Synced" : "Pending Upload",
  }));
  const csv = Papa.unparse(rows);
  downloadBlob(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
    `GRDA_Land_Status_${dateStamp()}.csv`
  );
}

/** Full project GeoJSON for QGIS (filter layers by property `layer`). */
export function exportFullProjectGeoJson(
  observations: Observation[],
  landParcels: LandParcel[]
) {
  const geojson = buildFullProjectGeoJSON(observations, landParcels);
  const blob = new Blob([JSON.stringify(geojson, null, 2)], {
    type: "application/geo+json",
  });
  downloadBlob(blob, `GRDA_Western_Corridor_FULL_${dateStamp()}.geojson`);
}

export function exportObservationsGeoJson(
  observations: Observation[],
  landParcels: LandParcel[] = []
) {
  exportFullProjectGeoJson(observations, landParcels);
}

/** Separate layer files for cleaner QGIS styling. */
export function exportQgisLayerPack(
  observations: Observation[],
  landParcels: LandParcel[]
) {
  const full = buildFullProjectGeoJSON(observations, landParcels);
  const byLayer = (layer: string) => ({
    type: "FeatureCollection" as const,
    features: full.features.filter(
      (f) => (f.properties as { layer?: string } | null)?.layer === layer
    ),
  });

  const stamp = dateStamp();
  const files: Array<[string, GeoJSON.FeatureCollection]> = [
    [`GRDA_corridor_${stamp}.geojson`, byLayer("corridor")],
    [`GRDA_waypoints_${stamp}.geojson`, byLayer("waypoints")],
    [`GRDA_observations_${stamp}.geojson`, byLayer("observations")],
    [`GRDA_land_${stamp}.geojson`, byLayer("land")],
  ];

  for (const [name, collection] of files) {
    downloadBlob(
      new Blob([JSON.stringify(collection, null, 2)], {
        type: "application/geo+json",
      }),
      name
    );
  }
}

/** Download bundled KMZ / full surveyed GeoJSON for desktop QGIS. */
export async function exportKmzAndSurveyPack() {
  const assets: Array<[string, string]> = [
    [CORRIDOR_DATA_FILES.layers, `GRDA_corridor_layers_${dateStamp()}.geojson`],
    [CORRIDOR_DATA_FILES.centerline, `GRDA_centerline_${dateStamp()}.geojson`],
    [CORRIDOR_DATA_FILES.kmzTakoradiNyinahin, "Takoradi-Nyinahin.kmz"],
    [CORRIDOR_DATA_FILES.kmzWestern, "Railway-Corridor-WesternLine1.kmz"],
  ];

  for (const [url, filename] of assets) {
    const res = await fetch(url);
    if (!res.ok) continue;
    const blob = await res.blob();
    downloadBlob(blob, filename);
    await new Promise((r) => setTimeout(r, 250));
  }
}

export function buildWhatsAppSitRep(
  observations: Observation[],
  landParcels: LandParcel[] = []
): string {
  const high = observations.filter((o) => o.severity === "High");
  const medium = observations.filter((o) => o.severity === "Medium");
  const low = observations.filter((o) => o.severity === "Low");
  const pending = observations.filter((o) => !o.synced).length;
  const acquired = landParcels.filter((p) => p.acquisitionStatus === "Acquired").length;
  const notAcquired = landParcels.filter(
    (p) => p.acquisitionStatus === "Not Acquired"
  ).length;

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
    `• Land areas: ${landParcels.length} (Acquired ${acquired} / Not acquired ${notAcquired})`,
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

/** Vector SVG overview map for reports (opens cleanly in browsers / Illustrator). */
export function exportMapSvg(
  observations: Observation[],
  landParcels: LandParcel[]
) {
  const width = 1200;
  const height = 900;
  const pad = 60;

  const lineCoords = CORRIDOR_LINE.geometry.coordinates as [number, number][];
  const allLng = [
    ...lineCoords.map(([lng]) => lng),
    ...CORRIDOR_WAYPOINTS.map((w) => w.lng),
    ...observations.map((o) => o.lng),
    ...landParcels.flatMap((p) => p.coordinates.map((c) => c.lng)),
  ];
  const allLat = [
    ...lineCoords.map(([, lat]) => lat),
    ...CORRIDOR_WAYPOINTS.map((w) => w.lat),
    ...observations.map((o) => o.lat),
    ...landParcels.flatMap((p) => p.coordinates.map((c) => c.lat)),
  ];

  const minLng = Math.min(...allLng) - 0.05;
  const maxLng = Math.max(...allLng) + 0.05;
  const minLat = Math.min(...allLat) - 0.05;
  const maxLat = Math.max(...allLat) + 0.05;

  const project = (lng: number, lat: number) => {
    const x = pad + ((lng - minLng) / (maxLng - minLng)) * (width - pad * 2);
    const y = pad + ((maxLat - lat) / (maxLat - minLat)) * (height - pad * 2 - 80);
    return { x, y };
  };

  const corridorPts = lineCoords.map(([lng, lat]) => project(lng, lat));
  const corridorPath = corridorPts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const landShapes = landParcels
    .map((parcel) => {
      const color = acquisitionColor(parcel.acquisitionStatus);
      if (parcel.geometryType === "polygon" && parcel.coordinates.length >= 3) {
        const pts = parcel.coordinates.map((c) => project(c.lng, c.lat));
        const d = pts
          .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(" ") + " Z";
        return `<path d="${d}" fill="${color}" fill-opacity="0.28" stroke="${color}" stroke-width="2"/>
          <text x="${pts[0]!.x.toFixed(1)}" y="${(pts[0]!.y - 6).toFixed(1)}" font-size="11" font-family="IBM Plex Sans, sans-serif" fill="#0f172a">${escapeXml(parcel.name)}</text>`;
      }
      const c = parcel.coordinates[0];
      if (!c) return "";
      const p = project(c.lng, c.lat);
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="7" fill="${color}" stroke="#fff" stroke-width="2"/>
        <text x="${(p.x + 10).toFixed(1)}" y="${(p.y + 4).toFixed(1)}" font-size="11" font-family="IBM Plex Sans, sans-serif" fill="#0f172a">${escapeXml(parcel.name)}</text>`;
    })
    .join("\n");

  const severityFill = (s: string) =>
    s === "High" ? "#DC2626" : s === "Medium" ? "#D97706" : "#059669";

  const obsShapes = observations
    .map((o) => {
      const p = project(o.lng, o.lat);
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${severityFill(o.severity)}" stroke="#fff" stroke-width="1.5"/>
        <text x="${(p.x + 8).toFixed(1)}" y="${(p.y - 6).toFixed(1)}" font-size="9" font-family="IBM Plex Mono, monospace" fill="#334155">${escapeXml(o.chainageLabel)}</text>`;
    })
    .join("\n");

  const wpShapes = CORRIDOR_WAYPOINTS.map((w) => {
    const p = project(w.lng, w.lat);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#0f172a" stroke="#fff" stroke-width="1.5"/>
      <text x="${(p.x + 8).toFixed(1)}" y="${(p.y + 3).toFixed(1)}" font-size="10" font-family="IBM Plex Sans, sans-serif" fill="#0f172a">${escapeXml(w.chainageLabel)}</text>`;
  }).join("\n");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#f8fafc"/>
  <text x="${pad}" y="36" font-size="22" font-weight="700" font-family="IBM Plex Sans, sans-serif" fill="#0f172a">${escapeXml(MISSION.codename)} — Map Export</text>
  <text x="${pad}" y="58" font-size="13" font-family="IBM Plex Sans, sans-serif" fill="#64748b">${escapeXml(MISSION.title)} · ${MISSION.startDate} → ${MISSION.endDate} · ${MISSION.lengthKm} km</text>
  <path d="${corridorPath}" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${landShapes}
  ${wpShapes}
  ${obsShapes}
  <g transform="translate(${pad}, ${height - 70})">
    <text font-size="12" font-weight="700" font-family="IBM Plex Sans, sans-serif" fill="#0f172a">Legend</text>
    <circle cx="10" cy="28" r="5" fill="#DC2626"/><text x="22" y="32" font-size="11" fill="#334155">High / Blocker</text>
    <circle cx="130" cy="28" r="5" fill="#D97706"/><text x="142" y="32" font-size="11" fill="#334155">Medium</text>
    <circle cx="220" cy="28" r="5" fill="#059669"/><text x="232" y="32" font-size="11" fill="#334155">Low / Acquired</text>
    <circle cx="360" cy="28" r="5" fill="#DC2626"/><text x="372" y="32" font-size="11" fill="#334155">Not Acquired</text>
    <rect x="500" y="22" width="18" height="12" fill="#0f172a"/><text x="526" y="32" font-size="11" fill="#334155">Corridor</text>
  </g>
  <text x="${pad}" y="${height - 18}" font-size="10" font-family="IBM Plex Sans, sans-serif" fill="#94a3b8">Exported ${dateStamp()} · ${observations.length} observations · ${landParcels.length} land areas · QGIS: use GeoJSON pack for full GIS</text>
</svg>`;

  downloadBlob(
    new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
    `GRDA_Western_Corridor_Map_${dateStamp()}.svg`
  );
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
