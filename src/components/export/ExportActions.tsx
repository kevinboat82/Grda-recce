"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import {
  CloudUpload,
  Copy,
  FileJson,
  FileSpreadsheet,
  IdCard,
  Printer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { db, markObservationsSynced } from "@/lib/db";
import {
  buildWhatsAppSitRep,
  exportObservationsCsv,
  exportObservationsGeoJson,
} from "@/lib/export";
import { syncPendingObservations } from "@/lib/firebase";

export function ExportActions() {
  const observations = useLiveQuery(() => db.observations.toArray(), []) ?? [];
  const [message, setMessage] = useState<string | null>(null);

  const flash = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 2800);
  };

  const copySitRep = async () => {
    const text = buildWhatsAppSitRep(observations);
    try {
      await navigator.clipboard.writeText(text);
      flash("SitRep copied — paste into WhatsApp command group.");
    } catch {
      flash("Clipboard blocked — open print view and copy manually.");
    }
  };

  const syncCloud = async () => {
    const result = await syncPendingObservations(observations);
    if (result.uploaded > 0) {
      const ids = observations.filter((o) => !o.synced).map((o) => o.id);
      await markObservationsSynced(ids.slice(0, result.uploaded));
      flash(`Uploaded ${result.uploaded} observation(s) to Firebase.`);
    } else {
      flash(result.error ?? "Nothing to sync.");
    }
  };

  return (
    <div className="space-y-3 print:hidden">
      <div className="grid grid-cols-1 gap-2">
        <Link
          href="/field-card"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 text-base font-semibold text-white hover:bg-emerald-800"
        >
          <IdCard className="h-5 w-5" />
          Print Field Card
        </Link>
        <Button
          size="lg"
          variant="accent"
          onClick={() => {
            exportObservationsCsv(observations);
            flash("CSV downloaded (Excel-ready).");
          }}
        >
          <FileSpreadsheet className="h-5 w-5" />
          Export CSV
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => {
            exportObservationsGeoJson(observations);
            flash("GeoJSON downloaded for QGIS / ArcGIS.");
          }}
        >
          <FileJson className="h-5 w-5" />
          Export GeoJSON
        </Button>
        <Button size="lg" variant="secondary" onClick={copySitRep}>
          <Copy className="h-5 w-5" />
          Copy WhatsApp SitRep
        </Button>
        <Button size="lg" variant="secondary" onClick={() => window.print()}>
          <Printer className="h-5 w-5" />
          Print / Save PDF Briefing
        </Button>
        <Button size="lg" variant="ghost" onClick={syncCloud}>
          <CloudUpload className="h-5 w-5" />
          Sync Pending to Firebase
        </Button>
      </div>

      {message && (
        <p className="rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white">
          {message}
        </p>
      )}

      <p className="text-xs leading-relaxed text-slate-500">
        All exports run fully offline from IndexedDB. Firebase sync is optional
        and only activates when{" "}
        <code className="rounded bg-slate-200 px-1">NEXT_PUBLIC_FIREBASE_*</code>{" "}
        env vars are configured.
      </p>
    </div>
  );
}
