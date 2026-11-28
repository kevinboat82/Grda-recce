import { ROSTER_PHONES, ROSTER_WHATSAPP } from "@/data/rosterPhones";
import type { FieldGroup, FieldGroupId, TeamMember } from "@/types";

/**
 * Operational field groups from GRDA “RECCE WITH GHANA ARMY & RVNL – GROUPS”.
 * Chainage aligned to official Western Corridor schematic segments.
 *
 * G1 Takoradi→Dunkwa: 150 km (incl. Tarkwa 66)
 * G2 Dunkwa→Awaso: 98 km (schematic)
 * G3 Awaso→Nyinahin: 108 km (Awaso–Bibiani 80 + Bibiani–Nyinahin 28)
 */
export const FIELD_GROUPS: FieldGroup[] = [
  {
    id: "G1",
    number: 1,
    name: "Dunkwa – Takoradi",
    shortLabel: "Group 1",
    segmentLabel: "Dunkwa → Takoradi",
    startKm: 0,
    endKm: 150,
    startChainage: "KM 0+000",
    endChainage: "KM 150+000",
    color: "#0F766E",
  },
  {
    id: "G2",
    number: 2,
    name: "Awaso – Dunkwa",
    shortLabel: "Group 2",
    segmentLabel: "Awaso → Dunkwa",
    startKm: 150,
    endKm: 248,
    startChainage: "KM 150+000",
    endChainage: "KM 248+000",
    color: "#B45309",
  },
  {
    id: "G3",
    number: 3,
    name: "Nyinahin – Awaso",
    shortLabel: "Group 3",
    segmentLabel: "Nyinahin → Awaso",
    startKm: 248,
    endKm: 356,
    startChainage: "KM 248+000",
    endChainage: "KM 356+000",
    color: "#1D4ED8",
  },
];

type RosterSeed = {
  name: string;
  role: string;
  isLead?: boolean;
  isMapReader?: boolean;
};

const G1_ROSTER: RosterSeed[] = [
  { name: "Dir. Al-Amin Al-Hassan", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Mr. John Apagya Quayson", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Mr. Ebenezer Djardo", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Mr. Anthony Owusu", role: "Map Reader", isMapReader: true },
  { name: "Mrs. Anita Disu", role: "Field Officer" },
  { name: "Dr. Divine Okutu", role: "Field Officer" },
  { name: "Ms. Mary Awubawuni", role: "Field Officer" },
  { name: "Mr. George Bosomtwi Sam", role: "Field Officer" },
  { name: "Mr. Michael Odoom", role: "Field Officer" },
  { name: "Ms. Gloria Ligay", role: "Field Officer" },
  { name: "Mr. Sheriff Yusif", role: "Field Officer" },
  { name: "Ms. Abenaa Bour", role: "Field Officer" },
];

const G2_ROSTER: RosterSeed[] = [
  { name: "Ing. Nana Owusu-Ansah", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Mr. Ronald Larkai", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Kofi Boamah", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Kelvin Boateng", role: "Map Reader", isMapReader: true },
  { name: "Mr. Kwasi Addomah-Gyabaah", role: "Field Officer" },
  { name: "Dr. Prince Eyi-Mensah", role: "Field Officer" },
  { name: "Mr. Godwin Gadikor", role: "Field Officer" },
  { name: "Mr. Benjamin Frimpong", role: "Field Officer" },
  { name: "Mrs. Lomoki Nartey Tei", role: "Field Officer" },
  { name: "Mr. Godson Simpri", role: "Field Officer" },
  { name: "Ms. Deborah Teinor", role: "Field Officer" },
  { name: "Mr. Samuel Kwawu", role: "Field Officer" },
  { name: "Ms. Jennifer Opoku", role: "Field Officer" },
];

const G3_ROSTER: RosterSeed[] = [
  { name: "Mr. Jewel Nartey", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Abdul-Rashid Mohammed", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Mr. Michael Sarpong", role: "Group Lead / Map Reader", isLead: true, isMapReader: true },
  { name: "Kasim Jabir", role: "Map Reader", isMapReader: true },
  { name: "Dr. Prince Asamoah", role: "Field Officer" },
  { name: "Mr. Augustine Baidoo", role: "Field Officer" },
  { name: "Mr. Huudu Abu Mohammed", role: "Field Officer" },
  { name: "Mrs. Perpetual Lamptey", role: "Field Officer" },
  { name: "Mr. Francis Dodoo", role: "Field Officer" },
  { name: "Mr. Eugene Ampau", role: "Field Officer" },
  { name: "Mr. Emmanuel Nortey", role: "Field Officer" },
  { name: "Mr. Emmanuel Agyapong", role: "Field Officer" },
  { name: "Mr. Joseph Yemo", role: "Field Officer" },
];

function buildTeam(groupId: FieldGroupId, roster: RosterSeed[], startIndex: number): TeamMember[] {
  return roster.map((person, i) => {
    const phone = ROSTER_PHONES[person.name] ?? "";
    const whatsapp = ROSTER_WHATSAPP[person.name] || phone || undefined;
    return {
      id: `tm-${groupId.toLowerCase()}-${String(i + 1).padStart(2, "0")}`,
      name: person.name,
      role: person.role,
      agency: "GRDA" as const,
      group: groupId,
      isLead: Boolean(person.isLead),
      isMapReader: Boolean(person.isMapReader),
      phone,
      whatsapp,
      sortOrder: startIndex + i,
    };
  });
}

/** Full GRDA field roster — 38 personnel across 3 geographic groups. */
export const DEFAULT_TEAM: TeamMember[] = [
  ...buildTeam("G1", G1_ROSTER, 0),
  ...buildTeam("G2", G2_ROSTER, 100),
  ...buildTeam("G3", G3_ROSTER, 200),
];

export function getFieldGroup(id: FieldGroupId): FieldGroup {
  return FIELD_GROUPS.find((g) => g.id === id) ?? FIELD_GROUPS[0]!;
}

export function suggestGroupForChainage(chainageKm: number): FieldGroup {
  for (const group of FIELD_GROUPS) {
    if (chainageKm >= group.startKm && chainageKm <= group.endKm) {
      return group;
    }
  }
  if (chainageKm < FIELD_GROUPS[0]!.startKm) return FIELD_GROUPS[0]!;
  return FIELD_GROUPS[FIELD_GROUPS.length - 1]!;
}

export function groupLabel(id?: FieldGroupId): string {
  if (!id) return "Unassigned";
  const g = getFieldGroup(id);
  return `${g.shortLabel} · ${g.segmentLabel}`;
}
