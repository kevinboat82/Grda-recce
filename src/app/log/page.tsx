import { AppShell } from "@/components/AppShell";
import { ObservationFeed } from "@/components/log/ObservationFeed";

export default function LogPage() {
  return (
    <AppShell
      title="Field Log"
      subtitle="Way-clearance & terrain observations"
    >
      <ObservationFeed />
    </AppShell>
  );
}
