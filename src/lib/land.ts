import type { AcquisitionStatus, ClearanceStatus, LatLngPoint } from "@/types";

export function acquisitionColor(status: AcquisitionStatus): string {
  switch (status) {
    case "Acquired":
      return "#059669";
    case "Not Acquired":
      return "#DC2626";
    case "Partial":
      return "#D97706";
    case "Under Negotiation":
      return "#2563EB";
  }
}

export function clearanceLabel(status: ClearanceStatus): string {
  return status;
}

/**
 * Parse pasted coordinates.
 * Accepts lines like: "5.3018, -1.9886" or "5.3018 -1.9886" or "5.3018,-1.9886"
 */
export function parseCoordinateText(text: string): {
  points: LatLngPoint[];
  error?: string;
} {
  const lines = text
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { points: [], error: "Paste at least one lat, lng pair." };
  }

  const points: LatLngPoint[] = [];
  for (const line of lines) {
    const cleaned = line.replace(/[()]/g, "").trim();
    const parts = cleaned.split(/[\s,]+/).filter(Boolean);
    if (parts.length < 2) {
      return { points: [], error: `Could not parse: "${line}"` };
    }
    const lat = Number(parts[0]);
    const lng = Number(parts[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { points: [], error: `Invalid numbers in: "${line}"` };
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return { points: [], error: `Out of range: "${line}"` };
    }
    points.push({ lat, lng });
  }

  return { points };
}

export function centroid(points: LatLngPoint[]): LatLngPoint {
  if (points.length === 0) return { lat: 0, lng: 0 };
  const sum = points.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
    { lat: 0, lng: 0 }
  );
  return { lat: sum.lat / points.length, lng: sum.lng / points.length };
}
