"use client";

import { AppShell } from "@/components/AppShell";
import { CorridorMapLoader } from "@/components/map/CorridorMapLoader";

export default function MapPage() {
  return (
    <AppShell
      title="Corridor Map"
      subtitle="Takoradi → Nyinahyin · KM 0+000–268+000"
    >
      <CorridorMapLoader />
    </AppShell>
  );
}
