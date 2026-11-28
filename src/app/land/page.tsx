import { AppShell } from "@/components/AppShell";
import { LandParcelList } from "@/components/land/LandParcelList";

export default function LandPage() {
  return (
    <AppShell
      title="Land Status"
      subtitle="Acquired · Not acquired · Cleared areas"
    >
      <LandParcelList />
    </AppShell>
  );
}
