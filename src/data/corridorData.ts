import type {
  ChecklistItem,
  CorridorWaypoint,
  ItineraryDay,
} from "@/types";
import centerlineJson from "@/data/corridorCenterline.json";
import waypointsJson from "@/data/corridorWaypoints.json";

export { DEFAULT_TEAM, FIELD_GROUPS } from "@/data/fieldGroups";

/**
 * Operational segments along the KMZ-derived Takoradi–Nyinahin centerline.
 * Source: Takoradi-Nyinahin.kmz + Railway Corridor WesternLine1.kmz.
 */
export const CORRIDOR_SEGMENTS = [
  { from: "Takoradi", to: "Tarkwa", km: 64 },
  { from: "Tarkwa", to: "Dunkwa", km: 94 },
  { from: "Dunkwa", to: "Awaso", km: 71 },
  { from: "Awaso", to: "Nyinahin", km: 60 },
] as const;

/** KMZ alignment length (Takoradi Port → Nyinahin). */
export const CORRIDOR_TOTAL_KM = Number(
  (centerlineJson.properties as { lengthKm: number }).lengthKm.toFixed(3)
);

/** Station waypoints snapped to the surveyed KMZ alignment. */
export const CORRIDOR_WAYPOINTS: CorridorWaypoint[] =
  waypointsJson as CorridorWaypoint[];

/** Surveyed corridor centerline (lon, lat) from KMZ — used for chainage + maps. */
export const CORRIDOR_LINE: GeoJSON.Feature<GeoJSON.LineString> = {
  type: "Feature",
  properties: {
    name: "Takoradi–Nyinahin Western Corridor",
    lengthKm: CORRIDOR_TOTAL_KM,
    source: "Takoradi-Nyinahin.kmz + Railway-Corridor-WesternLine1.kmz",
    segments: (centerlineJson.properties as { segments?: unknown }).segments,
  },
  geometry: {
    type: "LineString",
    coordinates: centerlineJson.geometry.coordinates as [number, number][],
  },
};

/** Offline static assets bundled for field use / QGIS. */
export const CORRIDOR_DATA_FILES = {
  layers: "/data/corridor-layers.geojson",
  centerline: "/data/corridor-centerline.geojson",
  manifest: "/data/manifest.json",
  kmzWestern: "/data/kmz/Railway-Corridor-WesternLine1.kmz",
  kmzTakoradiNyinahin: "/data/kmz/Takoradi-Nyinahin.kmz",
} as const;

export const DEFAULT_ITINERARY: ItineraryDay[] = [
  {
    id: "day-1",
    day: 1,
    date: "2026-12-01",
    title: "Accra → Takoradi / Kojokrom → Tarkwa",
    summary:
      "Depart Accra 06:00. Port & Kojokrom sector briefing, then Manso–Tarkwa alignment check on KMZ centerline (~KM 64). Night at Tarkwa.",
    notes: "",
    tasks: [
      { id: "d1-t1", label: "Depart Accra (06:00 convoy)", status: "Pending" },
      { id: "d1-t2", label: "Takoradi Port & Kojokrom Sector Briefing", status: "Pending" },
      { id: "d1-t3", label: "Manso Amenfi / Nsuaem alignment walk", status: "Pending" },
      { id: "d1-t4", label: "Tarkwa mining zone visual recce (≈KM 64)", status: "Pending" },
      { id: "d1-t5", label: "Night halt — Tarkwa (secure lodging)", status: "Pending" },
    ],
  },
  {
    id: "day-2",
    day: 2,
    date: "2026-12-02",
    title: "Tarkwa → Huni Valley → Dunkwa",
    summary:
      "Tarkwa to Huni Valley / Opon Valley, then Dunkwa-on-Offin river crossing (Group 1 terminus ≈KM 158). Night at Dunkwa.",
    notes: "",
    tasks: [
      { id: "d2-t1", label: "Depart Tarkwa (07:00)", status: "Pending" },
      { id: "d2-t2", label: "Huni Valley Junction alignment verification", status: "Pending" },
      { id: "d2-t3", label: "Opon Valley / Twifu sector check", status: "Pending" },
      { id: "d2-t4", label: "Offin River crossing site survey (Dunkwa)", status: "Pending" },
      { id: "d2-t5", label: "Night halt — Dunkwa-on-Offin", status: "Pending" },
    ],
  },
  {
    id: "day-3",
    day: 3,
    date: "2026-12-03",
    title: "Dunkwa → Awaso → Bibiani approach",
    summary:
      "Dunkwa to Awaso railhead on surveyed SD DKW-AWA (~71 km). Night toward Bibiani / Awaso sector.",
    notes: "",
    tasks: [
      { id: "d3-t1", label: "Depart Dunkwa (07:00)", status: "Pending" },
      { id: "d3-t2", label: "Awaso railhead & bauxite terminal interface", status: "Pending" },
      { id: "d3-t3", label: "Greenfield Awaso–Nyinahin start reconnaissance", status: "Pending" },
      { id: "d3-t4", label: "Cut-fill / forest fringe photography", status: "Pending" },
      { id: "d3-t5", label: "Night halt — Awaso / Bibiani sector", status: "Pending" },
    ],
  },
  {
    id: "day-4",
    day: 4,
    date: "2026-12-04",
    title: "Awaso → Nyinahin → Accra",
    summary:
      "Awaso to Nyinahin on KMZ greenfield alignment (~60 km), joint debrief, return to Accra.",
    notes: "",
    tasks: [
      { id: "d4-t1", label: "Depart Awaso sector (07:00)", status: "Pending" },
      { id: "d4-t2", label: "Nyinahin plateau terminal survey", status: "Pending" },
      { id: "d4-t3", label: "Joint GRDA–Army–RVNL debrief", status: "Pending" },
      { id: "d4-t4", label: "Export CSV / GeoJSON / KMZ / SitRep package", status: "Pending" },
      { id: "d4-t5", label: "Return convoy to Accra", status: "Pending" },
    ],
  },
];

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "cl-01", label: "GPS handhelds charged & spare batteries", category: "Navigation", checked: false },
  { id: "cl-02", label: "Offline maps downloaded (corridor tiles + KMZ layers)", category: "Navigation", checked: false },
  { id: "cl-03", label: "Power banks (20,000 mAh+) × team", category: "Power", checked: false },
  { id: "cl-04", label: "Vehicle inverters / cigarette chargers", category: "Power", checked: false },
  { id: "cl-05", label: "Rain gear / ponchos", category: "PPE", checked: false },
  { id: "cl-06", label: "Reflective PPE / high-vis vests", category: "PPE", checked: false },
  { id: "cl-07", label: "Safety boots & hard hats", category: "PPE", checked: false },
  { id: "cl-08", label: "First-aid kits (vehicle + personal)", category: "Medical", checked: false },
  { id: "cl-09", label: "Snake-bite / trauma pack", category: "Medical", checked: false },
  { id: "cl-10", label: "Emergency contacts printed & on phone", category: "Comms", checked: false },
  { id: "cl-11", label: "WhatsApp joint command group confirmed", category: "Comms", checked: false },
  { id: "cl-12", label: "Satellite messenger / radio (Army)", category: "Comms", checked: false },
  { id: "cl-13", label: "Field notebooks & waterproof markers", category: "Survey", checked: false },
  { id: "cl-14", label: "Measuring tape / ranging rods", category: "Survey", checked: false },
  { id: "cl-15", label: "Drone battery set (if authorised)", category: "Survey", checked: false },
  { id: "cl-16", label: "Fuel contingency & spare tyre", category: "Logistics", checked: false },
  { id: "cl-17", label: "Drinking water (4L+/person/day)", category: "Logistics", checked: false },
  { id: "cl-18", label: "Lodging confirmations (Tarkwa/Dunkwa/Bibiani)", category: "Logistics", checked: false },
];

export const MISSION = {
  title: "Western Corridor Route Reconnaissance & Way-Clearance",
  codename: "GRDA–Army–RVNL Recce",
  startDate: "2026-12-01",
  endDate: "2026-12-04",
  origin: "Takoradi Port / Kojokrom",
  terminus: "Nyinahin Bauxite Plateau",
  lengthKm: CORRIDOR_TOTAL_KM,
  regions: ["Western", "Central", "Ashanti", "Western North"],
  schematicPath: "/briefing/western-corridor-schematic.jpg",
  alignmentSource: "KMZ surveyed alignment (Takoradi–Nyinahin)",
} as const;
