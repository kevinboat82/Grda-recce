"use client";

import { AppShell } from "@/components/AppShell";
import { CorridorMapLoader } from "@/components/map/CorridorMapLoader";
import { CORRIDOR_TOTAL_KM } from "@/data/corridorData";

export default function MapPage() {
  return (
    <AppShell
      title="Corridor Map"
      subtitle={`Takoradi → Nyinahin · ~${Math.round(CORRIDOR_TOTAL_KM)} km KMZ`}
    >
      <CorridorMapLoader />
    </AppShell>
  );
}
