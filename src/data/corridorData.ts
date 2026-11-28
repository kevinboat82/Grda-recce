import type {
  ChecklistItem,
  CorridorWaypoint,
  ItineraryDay,
} from "@/types";

export { DEFAULT_TEAM, FIELD_GROUPS } from "@/data/fieldGroups";

/** Key corridor waypoints along Takoradi–Nyinahyin (~268 km). */
export const CORRIDOR_WAYPOINTS: CorridorWaypoint[] = [
  {
    id: "wp-0",
    name: "Takoradi Port / Kojokrom Junction",
    chainageKm: 0,
    chainageLabel: "KM 0+000",
    lat: 4.9389,
    lng: -1.7511,
    description: "Western Corridor origin — port interface & Kojokrom junction briefing point.",
  },
  {
    id: "wp-385",
    name: "Manso Amenfi / Nsuaem Sector",
    chainageKm: 38.5,
    chainageLabel: "KM 38+500",
    lat: 5.1667,
    lng: -1.8333,
    description: "Agricultural / forest fringe sector — vegetation & farm encroachment risk.",
  },
  {
    id: "wp-640",
    name: "Tarkwa Junction & Mining Zone",
    chainageKm: 64,
    chainageLabel: "KM 64+000",
    lat: 5.3018,
    lng: -1.9886,
    description: "Mining belt — galamsey pits, haul roads, and utility conflicts.",
  },
  {
    id: "wp-920",
    name: "Huni Valley Junction",
    chainageKm: 92,
    chainageLabel: "KM 92+000",
    lat: 5.4667,
    lng: -1.9167,
    description: "Historic rail junction — alignment verification & access roads.",
  },
  {
    id: "wp-1480",
    name: "Dunkwa-on-Offin & Offin River Crossing",
    chainageKm: 148,
    chainageLabel: "KM 148+000",
    lat: 5.9656,
    lng: -1.78,
    description: "Major river crossing — bridge/culvert & floodplain assessment.",
  },
  {
    id: "wp-2050",
    name: "Awaso Railhead & Bauxite Terminal",
    chainageKm: 205,
    chainageLabel: "KM 205+000",
    lat: 6.24,
    lng: -2.263,
    description: "Existing bauxite railhead — terminal interface & spur connectivity.",
  },
  {
    id: "wp-2320",
    name: "Bibiani Forest & Steep Gradient Sector",
    chainageKm: 232,
    chainageLabel: "KM 232+000",
    lat: 6.4633,
    lng: -2.3194,
    description: "Forest & steep gradient — cut/fill, rock outcrops, encroachment audit.",
  },
  {
    id: "wp-2680",
    name: "Nyinahyin Bauxite Plateau Terminal",
    chainageKm: 268,
    chainageLabel: "KM 268+000",
    lat: 6.5975,
    lng: -2.1389,
    description: "Corridor terminus — plateau terminal survey & joint debrief point.",
  },
];

/** GeoJSON LineString of the proposed corridor (lon, lat). */
export const CORRIDOR_LINE: GeoJSON.Feature<GeoJSON.LineString> = {
  type: "Feature",
  properties: {
    name: "Takoradi–Nyinahyin Western Corridor",
    lengthKm: 268,
  },
  geometry: {
    type: "LineString",
    coordinates: CORRIDOR_WAYPOINTS.map((wp) => [wp.lng, wp.lat]),
  },
};

export const CORRIDOR_TOTAL_KM = 268;

export const DEFAULT_ITINERARY: ItineraryDay[] = [
  {
    id: "day-1",
    day: 1,
    date: "2026-12-01",
    title: "Accra → Takoradi / Kojokrom → Tarkwa",
    summary:
      "Depart Accra 06:00. Port & Kojokrom sector briefing, then Manso–Tarkwa alignment check. Night at Tarkwa.",
    notes: "",
    tasks: [
      { id: "d1-t1", label: "Depart Accra (06:00 convoy)", status: "Pending" },
      { id: "d1-t2", label: "Takoradi Port & Kojokrom Sector Briefing", status: "Pending" },
      { id: "d1-t3", label: "Manso Amenfi / Nsuaem alignment walk", status: "Pending" },
      { id: "d1-t4", label: "Tarkwa mining zone visual recce", status: "Pending" },
      { id: "d1-t5", label: "Night halt — Tarkwa (secure lodging)", status: "Pending" },
    ],
  },
  {
    id: "day-2",
    day: 2,
    date: "2026-12-02",
    title: "Tarkwa → Huni Valley → Dunkwa",
    summary:
      "Tarkwa to Huni Valley junction check, then Dunkwa-on-Offin river crossing assessment. Night at Dunkwa.",
    notes: "",
    tasks: [
      { id: "d2-t1", label: "Depart Tarkwa (07:00)", status: "Pending" },
      { id: "d2-t2", label: "Huni Valley Junction alignment verification", status: "Pending" },
      { id: "d2-t3", label: "Offin River crossing site survey", status: "Pending" },
      { id: "d2-t4", label: "Floodplain / bridge span notes for RVNL", status: "Pending" },
      { id: "d2-t5", label: "Night halt — Dunkwa-on-Offin", status: "Pending" },
    ],
  },
  {
    id: "day-3",
    day: 3,
    date: "2026-12-03",
    title: "Dunkwa → Awaso → Bibiani",
    summary:
      "Dunkwa to Awaso railhead, then Bibiani forest gradient & encroachment audit. Night at Bibiani.",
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
    title: "Bibiani → Nyinahyin → Accra",
    summary:
      "Bibiani to Nyinahyin terminal plateau survey, joint debrief, return to Accra.",
    notes: "",
    tasks: [
      { id: "d4-t1", label: "Depart Bibiani (07:00)", status: "Pending" },
      { id: "d4-t2", label: "Nyinahyin plateau terminal survey", status: "Pending" },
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
  terminus: "Nyinahyin Bauxite Plateau",
  lengthKm: 268,
  regions: ["Western", "Central", "Ashanti"],
} as const;
