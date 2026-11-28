import type {
  ChecklistItem,
  CorridorWaypoint,
  ItineraryDay,
} from "@/types";

export { DEFAULT_TEAM, FIELD_GROUPS } from "@/data/fieldGroups";

/**
 * Official Western Corridor schematic segment lengths (km).
 * Source: GRDA corridor map — Takoradi–Nyinahin blue alignment.
 */
export const CORRIDOR_SEGMENTS = [
  { from: "Takoradi", to: "Tarkwa", km: 66 },
  { from: "Tarkwa", to: "Dunkwa", km: 84 },
  { from: "Dunkwa", to: "Awaso", km: 98 },
  { from: "Awaso", to: "Bibiani", km: 80 },
  { from: "Bibiani", to: "Nyinahin", km: 28 },
] as const;

/** Sum of schematic mainline segments. */
export const CORRIDOR_TOTAL_KM = CORRIDOR_SEGMENTS.reduce((sum, s) => sum + s.km, 0);

/** Key corridor waypoints along Takoradi–Nyinahin (schematic-aligned). */
export const CORRIDOR_WAYPOINTS: CorridorWaypoint[] = [
  {
    id: "wp-0",
    name: "Takoradi Port / Kojokrom Junction",
    chainageKm: 0,
    chainageLabel: "KM 0+000",
    lat: 4.9389,
    lng: -1.7511,
    description: "Western Corridor origin — port interface & Kojokrom junction.",
  },
  {
    id: "wp-manso",
    name: "Manso Amenfi / Nsuaem Sector",
    chainageKm: 38,
    chainageLabel: "KM 38+000",
    lat: 5.1667,
    lng: -1.8333,
    description: "Agricultural / forest fringe — vegetation & farm encroachment risk.",
  },
  {
    id: "wp-tarkwa",
    name: "Tarkwa Junction & Mining Zone",
    chainageKm: 66,
    chainageLabel: "KM 66+000",
    lat: 5.3018,
    lng: -1.9886,
    description: "Mining belt — galamsey pits, haul roads, utility conflicts. Schematic segment 66 km from Takoradi.",
  },
  {
    id: "wp-huni",
    name: "Huni Valley Junction",
    chainageKm: 108,
    chainageLabel: "KM 108+000",
    lat: 5.4667,
    lng: -1.9167,
    description: "Historic rail junction — alignment verification & access roads.",
  },
  {
    id: "wp-opon",
    name: "Opon Manso Mining Sector",
    chainageKm: 130,
    chainageLabel: "KM 130+000",
    lat: 5.55,
    lng: -2.05,
    description: "Mining icon sector on schematic — encroachment / haul-road conflict risk.",
  },
  {
    id: "wp-dunkwa",
    name: "Dunkwa-on-Offin & Offin River Crossing",
    chainageKm: 150,
    chainageLabel: "KM 150+000",
    lat: 5.9656,
    lng: -1.78,
    description: "Major river crossing & Group 1/2 handoff. Bridge/culvert & floodplain assessment.",
  },
  {
    id: "wp-awaso",
    name: "Awaso Railhead & Bauxite Terminal",
    chainageKm: 248,
    chainageLabel: "KM 248+000",
    lat: 6.24,
    lng: -2.263,
    description: "Bauxite railhead — Group 2/3 handoff. Schematic Dunkwa–Awaso 98 km.",
  },
  {
    id: "wp-bibiani",
    name: "Bibiani Forest & Steep Gradient Sector",
    chainageKm: 328,
    chainageLabel: "KM 328+000",
    lat: 6.4633,
    lng: -2.3194,
    description: "Forest & steep gradient. Schematic Awaso–Bibiani 80 km.",
  },
  {
    id: "wp-nyinahin",
    name: "Nyinahin Bauxite Plateau Terminal",
    chainageKm: CORRIDOR_TOTAL_KM,
    chainageLabel: `KM ${CORRIDOR_TOTAL_KM}+000`,
    lat: 6.5975,
    lng: -2.1389,
    description: "Corridor terminus. Schematic Bibiani–Nyinahin 28 km.",
  },
];

/** GeoJSON LineString of the proposed corridor (lon, lat). */
export const CORRIDOR_LINE: GeoJSON.Feature<GeoJSON.LineString> = {
  type: "Feature",
  properties: {
    name: "Takoradi–Nyinahin Western Corridor",
    lengthKm: CORRIDOR_TOTAL_KM,
    source: "GRDA Western Corridor schematic",
  },
  geometry: {
    type: "LineString",
    coordinates: CORRIDOR_WAYPOINTS.map((wp) => [wp.lng, wp.lat]),
  },
};

export const DEFAULT_ITINERARY: ItineraryDay[] = [
  {
    id: "day-1",
    day: 1,
    date: "2026-12-01",
    title: "Accra → Takoradi / Kojokrom → Tarkwa",
    summary:
      "Depart Accra 06:00. Port & Kojokrom sector briefing, then Manso–Tarkwa alignment check (schematic 66 km). Night at Tarkwa.",
    notes: "",
    tasks: [
      { id: "d1-t1", label: "Depart Accra (06:00 convoy)", status: "Pending" },
      { id: "d1-t2", label: "Takoradi Port & Kojokrom Sector Briefing", status: "Pending" },
      { id: "d1-t3", label: "Manso Amenfi / Nsuaem alignment walk", status: "Pending" },
      { id: "d1-t4", label: "Tarkwa mining zone visual recce (KM 66)", status: "Pending" },
      { id: "d1-t5", label: "Night halt — Tarkwa (secure lodging)", status: "Pending" },
    ],
  },
  {
    id: "day-2",
    day: 2,
    date: "2026-12-02",
    title: "Tarkwa → Huni Valley → Dunkwa",
    summary:
      "Tarkwa to Huni Valley / Opon Manso, then Dunkwa-on-Offin river crossing (Group 1 terminus KM 150). Night at Dunkwa.",
    notes: "",
    tasks: [
      { id: "d2-t1", label: "Depart Tarkwa (07:00)", status: "Pending" },
      { id: "d2-t2", label: "Huni Valley Junction alignment verification", status: "Pending" },
      { id: "d2-t3", label: "Opon Manso mining sector check", status: "Pending" },
      { id: "d2-t4", label: "Offin River crossing site survey (Dunkwa)", status: "Pending" },
      { id: "d2-t5", label: "Night halt — Dunkwa-on-Offin", status: "Pending" },
    ],
  },
  {
    id: "day-3",
    day: 3,
    date: "2026-12-03",
    title: "Dunkwa → Awaso → Bibiani",
    summary:
      "Dunkwa to Awaso railhead (schematic 98 km), then Bibiani forest gradient (schematic 80 km). Night at Bibiani.",
    notes: "",
    tasks: [
      { id: "d3-t1", label: "Depart Dunkwa (07:00)", status: "Pending" },
      { id: "d3-t2", label: "Awaso railhead & bauxite terminal interface", status: "Pending" },
      { id: "d3-t3", label: "Bibiani forest corridor transect", status: "Pending" },
      { id: "d3-t4", label: "Steep gradient / cut-fill photography", status: "Pending" },
      { id: "d3-t5", label: "Night halt — Bibiani", status: "Pending" },
    ],
  },
  {
    id: "day-4",
    day: 4,
    date: "2026-12-04",
    title: "Bibiani → Nyinahin → Accra",
    summary:
      "Bibiani to Nyinahin plateau (schematic 28 km), joint debrief, return to Accra.",
    notes: "",
    tasks: [
      { id: "d4-t1", label: "Depart Bibiani (07:00)", status: "Pending" },
      { id: "d4-t2", label: "Nyinahin plateau terminal survey", status: "Pending" },
      { id: "d4-t3", label: "Joint GRDA–Army–RVNL debrief", status: "Pending" },
      { id: "d4-t4", label: "Export CSV / GeoJSON / SitRep package", status: "Pending" },
      { id: "d4-t5", label: "Return convoy to Accra", status: "Pending" },
    ],
  },
];

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "cl-01", label: "GPS handhelds charged & spare batteries", category: "Navigation", checked: false },
  { id: "cl-02", label: "Offline maps downloaded (corridor tiles)", category: "Navigation", checked: false },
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
} as const;
