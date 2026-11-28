import Dexie, { type EntityTable } from "dexie";
import {
  DEFAULT_CHECKLIST,
  DEFAULT_ITINERARY,
  DEFAULT_TEAM,
} from "@/data/corridorData";
import type {
  ChecklistItem,
  ItineraryDay,
  Observation,
  TeamMember,
} from "@/types";

const TEAM_SEED_VERSION = "field-groups-v2";

class GrdaFieldDB extends Dexie {
  observations!: EntityTable<Observation, "id">;
  itinerary!: EntityTable<ItineraryDay, "id">;
  team!: EntityTable<TeamMember, "id">;
  checklist!: EntityTable<ChecklistItem, "id">;
  meta!: EntityTable<{ key: string; value: string }, "key">;

  constructor() {
    super("grda-western-corridor-recce");
    this.version(1).stores({
      observations: "id, agency, category, severity, day, createdAt, synced, chainageKm",
      itinerary: "id, day",
      team: "id, agency, group",
      checklist: "id, category, checked",
      meta: "key",
    });
    this.version(2).stores({
      observations:
        "id, agency, category, severity, day, createdAt, synced, chainageKm, fieldGroupId",
      itinerary: "id, day",
      team: "id, agency, group, sortOrder",
      checklist: "id, category, checked",
      meta: "key",
    });
  }
}

export const db = new GrdaFieldDB();

export async function seedDatabase(): Promise<void> {
  await db.transaction(
    "rw",
    db.itinerary,
    db.team,
    db.checklist,
    db.meta,
    async () => {
      const itineraryCount = await db.itinerary.count();
      if (itineraryCount === 0) await db.itinerary.bulkAdd(DEFAULT_ITINERARY);

      const checklistCount = await db.checklist.count();
      if (checklistCount === 0) await db.checklist.bulkAdd(DEFAULT_CHECKLIST);

      const teamVersion = await db.meta.get("teamSeedVersion");
      if (teamVersion?.value !== TEAM_SEED_VERSION) {
        await db.team.clear();
        await db.team.bulkAdd(DEFAULT_TEAM);
        await db.meta.put({ key: "teamSeedVersion", value: TEAM_SEED_VERSION });
      }

      await db.meta.put({ key: "seeded", value: "1" });
    }
  );
}

export async function addObservation(
  observation: Omit<Observation, "id" | "createdAt" | "updatedAt" | "synced"> & {
    photoBlob?: Blob;
    photoMime?: string;
  }
): Promise<string> {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await db.observations.add({
    ...observation,
    id,
    createdAt: now,
    updatedAt: now,
    synced: false,
  });
  return id;
}

export async function updateObservation(
  id: string,
  patch: Partial<Observation>
): Promise<void> {
  await db.observations.update(id, {
    ...patch,
    updatedAt: new Date().toISOString(),
    synced: false,
  });
}

export async function deleteObservation(id: string): Promise<void> {
  await db.observations.delete(id);
}

export async function markObservationsSynced(ids: string[]): Promise<void> {
  await db.transaction("rw", db.observations, async () => {
    for (const id of ids) {
      await db.observations.update(id, { synced: true });
    }
  });
}
