import { AppShell } from "@/components/AppShell";
import { ExportActions } from "@/components/export/ExportActions";
import { SitRepDashboard } from "@/components/export/SitRepDashboard";

export default function ExportPage() {
  return (
    <AppShell
      title="Briefing & Export"
      subtitle="SitRep · CSV · GeoJSON · Print PDF"
    >
      <div className="space-y-4">
        <SitRepDashboard />
        <ExportActions />
      </div>
    </AppShell>
  );
}
