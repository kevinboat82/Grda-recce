import bbox from "@turf/bbox";
import buffer from "@turf/buffer";
import distance from "@turf/distance";
import { point } from "@turf/helpers";
import length from "@turf/length";
import nearestPointOnLine from "@turf/nearest-point-on-line";
import { CORRIDOR_LINE, CORRIDOR_TOTAL_KM, CORRIDOR_WAYPOINTS } from "@/data/corridorData";
import type { LandParcel, Observation } from "@/types";
import { formatChainage } from "@/lib/utils";

export interface ChainageResult {
  chainageKm: number;
  chainageLabel: string;
  snappedLat: number;
  snappedLng: number;
  distanceFromLineM: number;
  progressPct: number;
}

/** Snap a GPS fix to the corridor polyline and return estimated chainage. */
export function computeChainage(lat: number, lng: number): ChainageResult {
  const pt = point([lng, lat]);
  const snapped = nearestPointOnLine(CORRIDOR_LINE, pt, { units: "kilometers" });
  const location = snapped.properties.location ?? 0;
  const lineLength = length(CORRIDOR_LINE, { units: "kilometers" });
  const ratio = lineLength > 0 ? location / lineLength : 0;
  const chainageKm = Math.min(CORRIDOR_TOTAL_KM, Math.max(0, ratio * CORRIDOR_TOTAL_KM));
  const [snappedLng, snappedLat] = snapped.geometry.coordinates;
  const distanceFromLineM = distance(pt, snapped, { units: "kilometers" }) * 1000;

  return {
    chainageKm,
    chainageLabel: formatChainage(chainageKm),
    snappedLat,
    snappedLng,
    distanceFromLineM,
    progressPct: (chainageKm / CORRIDOR_TOTAL_KM) * 100,
  };
}

export function corridorBoundingBox(paddingKm = 8): [[number, number], [number, number]] {
  const buffered = buffer(CORRIDOR_LINE, paddingKm, { units: "kilometers" });
  const box = bbox(buffered ?? CORRIDOR_LINE);
  return [
    [box[1], box[0]],
    [box[3], box[2]],
  ];
}

export function isNearCorridor(lat: number, lng: number, maxDistanceKm = 15): boolean {
  const { distanceFromLineM } = computeChainage(lat, lng);
  return distanceFromLineM / 1000 <= maxDistanceKm;
}

export function observationsToGeoJSON(observations: Observation[]): GeoJSON.FeatureCollection {
  return buildFullProjectGeoJSON(observations, []);
}

export function landParcelsToFeatures(parcels: LandParcel[]): GeoJSON.Feature[] {
  return parcels.map((parcel) => {
    if (parcel.geometryType === "polygon" && parcel.coordinates.length >= 3) {
      const ring = [
        ...parcel.coordinates.map((p) => [p.lng, p.lat] as [number, number]),
        [parcel.coordinates[0]!.lng, parcel.coordinates[0]!.lat] as [number, number],
      ];
      return {
        type: "Feature" as const,
        properties: {
          layer: "land",
          type: "land_parcel",
          id: parcel.id,
          name: parcel.name,
          acquisitionStatus: parcel.acquisitionStatus,
          clearanceStatus: parcel.clearanceStatus,
          chainageFromKm: parcel.chainageFromKm ?? null,
          chainageToKm: parcel.chainageToKm ?? null,
          notes: parcel.notes,
          createdAt: parcel.createdAt,
        },
        geometry: {
          type: "Polygon" as const,
          coordinates: [ring],
        },
      };
    }

    const pt = parcel.coordinates[0] ?? { lat: 0, lng: 0 };
    return {
      type: "Feature" as const,
      properties: {
        layer: "land",
        type: "land_parcel",
        id: parcel.id,
        name: parcel.name,
        acquisitionStatus: parcel.acquisitionStatus,
        clearanceStatus: parcel.clearanceStatus,
        chainageFromKm: parcel.chainageFromKm ?? null,
        chainageToKm: parcel.chainageToKm ?? null,
        notes: parcel.notes,
        createdAt: parcel.createdAt,
      },
      geometry: {
        type: "Point" as const,
        coordinates: [pt.lng, pt.lat],
      },
    };
  });
}

/** Full multi-layer GeoJSON for QGIS / ArcGIS (filter by `layer` property). */
export function buildFullProjectGeoJSON(
  observations: Observation[],
  landParcels: LandParcel[],
  extraFeatures: GeoJSON.Feature[] = []
): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: [
      {
        ...CORRIDOR_LINE,
        properties: {
          ...CORRIDOR_LINE.properties,
          layer: "corridor",
          type: "corridor_alignment",
        },
      },
      ...CORRIDOR_WAYPOINTS.map((wp) => ({
        type: "Feature" as const,
        properties: {
          layer: "waypoints",
          type: "waypoint",
          name: wp.name,
          chainage: wp.chainageLabel,
          chainageKm: wp.chainageKm,
          description: wp.description,
        },
        geometry: {
          type: "Point" as const,
          coordinates: [wp.lng, wp.lat],
        },
      })),
      ...observations.map((obs) => ({
        type: "Feature" as const,
        properties: {
          layer: "observations",
          type: "observation",
          id: obs.id,
          fieldGroupId: obs.fieldGroupId ?? "",
          observerName: obs.observerName ?? "",
          agency: obs.agency,
          category: obs.category,
          severity: obs.severity,
          chainage: obs.chainageLabel,
          chainageKm: obs.chainageKm,
          elevation: obs.elevation,
          notes: obs.notes,
          actions: obs.actions.join("; "),
          day: obs.day,
          createdAt: obs.createdAt,
          synced: obs.synced,
        },
        geometry: {
          type: "Point" as const,
          coordinates: [obs.lng, obs.lat],
        },
      })),
      ...landParcelsToFeatures(landParcels),
      ...extraFeatures,
    ],
  };
}

/** Rough tile XYZ range for a Leaflet-style bbox at a given zoom. */
export function tileRangeForBbox(
  south: number,
  west: number,
  north: number,
  east: number,
  zoom: number
): { z: number; xMin: number; xMax: number; yMin: number; yMax: number } {
  const latRad = (lat: number) => (lat * Math.PI) / 180;
  const toTileX = (lon: number, z: number) =>
    Math.floor(((lon + 180) / 360) * Math.pow(2, z));
  const toTileY = (lat: number, z: number) => {
    const r = latRad(lat);
    return Math.floor(
      ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * Math.pow(2, z)
    );
  };

  return {
    z: zoom,
    xMin: toTileX(west, zoom),
    xMax: toTileX(east, zoom),
    yMin: toTileY(north, zoom),
    yMax: toTileY(south, zoom),
  };
}

export async function cacheCorridorTiles(
  onProgress?: (done: number, total: number) => void
): Promise<{ cached: number; failed: number }> {
  const box = bbox(CORRIDOR_LINE);
  const [west, south, east, north] = box;
  const pad = 0.15;
  const zooms = [10, 11, 12, 13];
  const urls: string[] = [];

  for (const z of zooms) {
    const range = tileRangeForBbox(south - pad, west - pad, north + pad, east + pad, z);
    for (let x = range.xMin; x <= range.xMax; x++) {
      for (let y = range.yMin; y <= range.yMax; y++) {
        urls.push(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`);
      }
    }
  }

  const cache = await caches.open("grda-map-tiles-v1");
  let cached = 0;
  let failed = 0;
  const total = urls.length;

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i]!;
    try {
      const existing = await cache.match(url);
      if (!existing) {
        const res = await fetch(url, { mode: "cors" });
        if (res.ok) {
          await cache.put(url, res.clone());
          cached++;
        } else {
          failed++;
        }
      } else {
        cached++;
      }
    } catch {
      failed++;
    }
    onProgress?.(i + 1, total);
    if (i % 8 === 0) await new Promise((r) => setTimeout(r, 40));
  }

  return { cached, failed };
}
