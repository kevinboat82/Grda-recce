import { AppShell } from "@/components/AppShell";
import { CorridorSchematic } from "@/components/CorridorSchematic";
import { ExportActions } from "@/components/export/ExportActions";
import { SitRepDashboard } from "@/components/export/SitRepDashboard";

export default function ExportPage() {
  return (
    <AppShell
      title="Briefing & Export"
      subtitle="SitRep · CSV · GeoJSON · Print PDF"
    >
      <div className="space-y-4">
        <CorridorSchematic />
        <SitRepDashboard />
        <ExportActions />
      </div>
    </AppShell>
  );
}
