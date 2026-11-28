"use client";

import { AppShell } from "@/components/AppShell";
import { CorridorMapLoader } from "@/components/map/CorridorMapLoader";

export default function MapPage() {
  return (
    <AppShell
      title="Corridor Map"
      subtitle="Takoradi → Nyinahin · KM 0+000–356+000"
    >
      <CorridorMapLoader />
    </AppShell>
  );
}
