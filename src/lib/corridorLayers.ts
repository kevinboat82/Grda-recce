import { CORRIDOR_DATA_FILES } from "@/data/corridorData";

export type CorridorLayerName =
  | "corridor"
  | "corridor_segment"
  | "stations"
  | "row"
  | "buffer30m"
  | "surveyed_boundary"
  | "design_detail"
  | "chainage_labels"
  | "spur"
  | "reference"
  | "greenfield_full"
  | "branch";

export type CorridorFeature = GeoJSON.Feature<
  GeoJSON.Geometry,
  {
    layer?: CorridorLayerName | string;
    name?: string;
    label?: string;
    onCorridor?: boolean;
    chainageKm?: number | null;
    lengthKm?: number;
    [key: string]: unknown;
  }
>;

export interface CorridorFeatureCollection {
  type: "FeatureCollection";
  properties?: {
    name?: string;
    centerlineLengthKm?: number;
    sourceKmz?: string[];
  };
  features: CorridorFeature[];
}

const CACHE_NAME = "grda-corridor-data-v1";

let memoryCache: CorridorFeatureCollection | null = null;
let inflight: Promise<CorridorFeatureCollection> | null = null;

async function readFromCache(url: string): Promise<Response | undefined> {
  try {
    const cache = await caches.open(CACHE_NAME);
    return cache.match(url);
  } catch {
    return undefined;
  }
}

async function writeToCache(url: string, response: Response) {
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(url, response.clone());
  } catch {
    // Cache API may be unavailable (private mode / SSR)
  }
}

/** Load KMZ-derived corridor layers — Cache API first, then network, keep forever offline. */
export async function loadCorridorLayers(): Promise<CorridorFeatureCollection> {
  if (memoryCache) return memoryCache;
  if (inflight) return inflight;

  inflight = (async () => {
    const url = CORRIDOR_DATA_FILES.layers;
    const cached = await readFromCache(url);
    if (cached) {
      memoryCache = (await cached.json()) as CorridorFeatureCollection;
      return memoryCache;
    }

    const res = await fetch(url, { cache: "force-cache" });
    if (!res.ok) {
      throw new Error(`Failed to load corridor layers (${res.status})`);
    }
    await writeToCache(url, res.clone());
    memoryCache = (await res.json()) as CorridorFeatureCollection;
    return memoryCache;
  })();

  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

/** Prefetch GeoJSON + original KMZs into Cache API for true offline field use. */
export async function prefetchCorridorAssets(
  onProgress?: (done: number, total: number) => void
): Promise<{ cached: number; failed: number }> {
  const urls = [
    CORRIDOR_DATA_FILES.layers,
    CORRIDOR_DATA_FILES.centerline,
    CORRIDOR_DATA_FILES.manifest,
    CORRIDOR_DATA_FILES.kmzWestern,
    CORRIDOR_DATA_FILES.kmzTakoradiNyinahin,
  ];
  const cache = await caches.open(CACHE_NAME);
  let cached = 0;
  let failed = 0;

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i]!;
    try {
      const existing = await cache.match(url);
      if (existing) {
        cached++;
      } else {
        const res = await fetch(url);
        if (res.ok) {
          await cache.put(url, res.clone());
          cached++;
        } else {
          failed++;
        }
      }
    } catch {
      failed++;
    }
    onProgress?.(i + 1, urls.length);
  }

  // Warm in-memory layers
  try {
    await loadCorridorLayers();
  } catch {
    // ignore — map will retry
  }

  return { cached, failed };
}

export function featuresByLayer(
  collection: CorridorFeatureCollection | null | undefined,
  layer: CorridorLayerName | CorridorLayerName[]
): CorridorFeature[] {
  if (!collection) return [];
  const wanted = new Set<string>(Array.isArray(layer) ? layer : [layer]);
  return collection.features.filter((f) =>
    wanted.has(String(f.properties?.layer ?? ""))
  );
}

export function linePositions(
  feature: CorridorFeature
): [number, number][] {
  const g = feature.geometry;
  if (!g) return [];
  if (g.type === "LineString") {
    return (g.coordinates as [number, number][]).map(([lng, lat]) => [lat, lng]);
  }
  return [];
}

export function polygonPositions(
  feature: CorridorFeature
): [number, number][] {
  const g = feature.geometry;
  if (!g || g.type !== "Polygon") return [];
  const ring = g.coordinates[0] ?? [];
  return (ring as [number, number][]).map(([lng, lat]) => [lat, lng]);
}
