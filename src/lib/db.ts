import Dexie, { type EntityTable } from "dexie";
import {
  DEFAULT_CHECKLIST,
  DEFAULT_ITINERARY,
  DEFAULT_TEAM,
} from "@/data/corridorData";
import type {
  ChecklistItem,
  ItineraryDay,
  LandParcel,
  Observation,
  TeamMember,
} from "@/types";

const SEED_VERSION = "land-parcels-v5";

class GrdaFieldDB extends Dexie {
  observations!: EntityTable<Observation, "id">;
  landParcels!: EntityTable<LandParcel, "id">;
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
    this.version(3).stores({
      observations:
        "id, agency, category, severity, day, createdAt, synced, chainageKm, fieldGroupId",
      landParcels: "id, acquisitionStatus, clearanceStatus, synced, updatedAt",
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
      const checklistCount = await db.checklist.count();
      if (checklistCount === 0) await db.checklist.bulkAdd(DEFAULT_CHECKLIST);

      const seedVersion = await db.meta.get("seedVersion");
      if (seedVersion?.value !== SEED_VERSION) {
        await db.team.clear();
        await db.team.bulkAdd(DEFAULT_TEAM);
        await db.itinerary.clear();
        await db.itinerary.bulkAdd(DEFAULT_ITINERARY);
        await db.meta.put({ key: "seedVersion", value: SEED_VERSION });
        await db.meta.put({ key: "teamSeedVersion", value: SEED_VERSION });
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

export async function addLandParcel(
  parcel: Omit<LandParcel, "id" | "createdAt" | "updatedAt" | "synced">
): Promise<string> {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await db.landParcels.add({
    ...parcel,
    id,
    createdAt: now,
    updatedAt: now,
    synced: false,
  });
  return id;
}

export async function updateLandParcel(
  id: string,
  patch: Partial<LandParcel>
): Promise<void> {
  await db.landParcels.update(id, {
    ...patch,
    updatedAt: new Date().toISOString(),
    synced: false,
  });
}

export async function deleteLandParcel(id: string): Promise<void> {
  await db.landParcels.delete(id);
}

export async function markLandParcelsSynced(ids: string[]): Promise<void> {
  await db.transaction("rw", db.landParcels, async () => {
    for (const id of ids) {
      await db.landParcels.update(id, { synced: true });
    }
  });
}
