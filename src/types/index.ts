export type Agency = "GRDA" | "Ghana Army" | "RVNL";

export type ClearanceCategory =
  | "Encroachment / Structures"
  | "Heavy Vegetation / Forest Clearing"
  | "River / Bridge / Culvert Crossing"
  | "Topography / Cut & Fill"
  | "Security / Access Road"
  | "Utility / Road / Rail Crossing";

export type Severity = "High" | "Medium" | "Low";

export type SyncStatus = "synced" | "pending";

export type TaskStatus = "Pending" | "In Progress" | "Completed";

/** Geographic field groups from GRDA/Army/RVNL recce roster. */
export type FieldGroupId = "G1" | "G2" | "G3";

export type TeamGroup = FieldGroupId;

export interface FieldGroup {
  id: FieldGroupId;
  number: 1 | 2 | 3;
  name: string;
  shortLabel: string;
  segmentLabel: string;
  startKm: number;
  endKm: number;
  startChainage: string;
  endChainage: string;
  color: string;
}

export interface CorridorWaypoint {
  id: string;
  name: string;
  chainageKm: number;
  chainageLabel: string;
  lat: number;
  lng: number;
  description: string;
}

export interface Observation {
  id: string;
  agency: Agency;
  category: ClearanceCategory;
  severity: Severity;
  lat: number;
  lng: number;
  elevation: number | null;
  accuracy: number | null;
  chainageKm: number;
  chainageLabel: string;
  notes: string;
  actions: string[];
  photoBlob?: Blob;
  photoMime?: string;
  /** Cloud Storage download URL after Firebase sync. */
  photoUrl?: string;
  day: number;
  /** Which geographic field group logged this pin. */
  fieldGroupId?: FieldGroupId;
  /** Person who logged the observation (optional). */
  observerName?: string;
  createdAt: string;
  updatedAt: string;
  synced: boolean;
}

export interface ItineraryDay {
  id: string;
  day: number;
  date: string;
  title: string;
  summary: string;
  tasks: ItineraryTask[];
  notes: string;
}

export interface ItineraryTask {
  id: string;
  label: string;
  status: TaskStatus;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  agency: Agency;
  group: FieldGroupId;
  isLead?: boolean;
  isMapReader?: boolean;
  phone: string;
  whatsapp?: string;
  sortOrder?: number;
}

export interface ChecklistItem {
  id: string;
  label: string;
  category: string;
  checked: boolean;
}

export interface GpsFix {
  lat: number;
  lng: number;
  elevation: number | null;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

export const AGENCIES: Agency[] = ["GRDA", "Ghana Army", "RVNL"];

export const FIELD_GROUP_IDS: FieldGroupId[] = ["G1", "G2", "G3"];

export const CATEGORIES: ClearanceCategory[] = [
  "Encroachment / Structures",
  "Heavy Vegetation / Forest Clearing",
  "River / Bridge / Culvert Crossing",
  "Topography / Cut & Fill",
  "Security / Access Road",
  "Utility / Road / Rail Crossing",
];

export const SEVERITIES: Severity[] = ["High", "Medium", "Low"];

export const ACTION_CHIPS = [
  "Needs Drone Survey",
  "Army Engineering Clearance",
  "Compensation Valuation",
  "Bridge Span Design",
  "Vegetation Clearing Team",
  "Community Liaison",
  "Geotech Borehole",
  "Security Escort Required",
] as const;

/** Right-of-way / land acquisition status along the corridor. */
export type AcquisitionStatus =
  | "Acquired"
  | "Not Acquired"
  | "Partial"
  | "Under Negotiation";

export type ClearanceStatus =
  | "Cleared"
  | "Not Cleared"
  | "In Progress"
  | "Not Applicable";

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface LandParcel {
  id: string;
  name: string;
  acquisitionStatus: AcquisitionStatus;
  clearanceStatus: ClearanceStatus;
  geometryType: "point" | "polygon";
  /** One point, or 3+ ring points for a polygon. */
  coordinates: LatLngPoint[];
  chainageFromKm?: number;
  chainageToKm?: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  synced: boolean;
}

export const ACQUISITION_STATUSES: AcquisitionStatus[] = [
  "Acquired",
  "Not Acquired",
  "Partial",
  "Under Negotiation",
];

export const CLEARANCE_STATUSES: ClearanceStatus[] = [
  "Cleared",
  "Not Cleared",
  "In Progress",
  "Not Applicable",
];
