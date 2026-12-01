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
  Map,
  Printer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import {
  buildWhatsAppSitRep,
  exportFullProjectGeoJson,
  exportKmzAndSurveyPack,
  exportLandParcelsCsv,
  exportMapSvg,
  exportObservationsCsv,
  exportQgisLayerPack,
} from "@/lib/export";
import { isFirebaseConfigured, syncPendingObservations } from "@/lib/firebase";

export function ExportActions() {
  const observations = useLiveQuery(() => db.observations.toArray(), []) ?? [];
  const landParcels = useLiveQuery(() => db.landParcels.toArray(), []) ?? [];
  const [message, setMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const pending =
    observations.filter((o) => !o.synced).length +
    landParcels.filter((p) => !p.synced).length;
  const firebaseOn = isFirebaseConfigured();

  const flash = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 3200);
  };

  const copySitRep = async () => {
    const text = buildWhatsAppSitRep(observations, landParcels);
    try {
      await navigator.clipboard.writeText(text);
      flash("SitRep copied — paste into WhatsApp command group.");
    } catch {
      flash("Clipboard blocked — open print view and copy manually.");
    }
  };

  const syncCloud = async () => {
    setSyncing(true);
    try {
      const result = await syncPendingObservations(observations);
      if (result.error) {
        flash(result.error);
      } else {
        flash(
          `Cloud sync done · uploaded ${result.uploaded}, downloaded ${result.downloaded}`
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-3 print:hidden">
      <div className="grid grid-cols-1 gap-2">
        <Link
          href="/map-export"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 text-base font-semibold text-white hover:bg-emerald-800"
        >
          <Map className="h-5 w-5" />
          Map PDF / SVG / QGIS Export
        </Link>
        <Link
          href="/field-card"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-base font-semibold text-slate-900 hover:bg-slate-50"
        >
          <IdCard className="h-5 w-5" />
          Print Field Card
        </Link>
        <Button
          size="lg"
          variant="accent"
          onClick={() => {
            exportObservationsCsv(observations);
            exportLandParcelsCsv(landParcels);
            flash("Observation + land CSVs downloaded.");
          }}
        >
          <FileSpreadsheet className="h-5 w-5" />
          Export Excel CSVs
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => {
            exportFullProjectGeoJson(observations, landParcels);
            flash("Full GeoJSON downloaded for QGIS.");
          }}
        >
          <FileJson className="h-5 w-5" />
          Export full GeoJSON (QGIS)
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => {
            exportQgisLayerPack(observations, landParcels);
            flash("QGIS layer pack downloading…");
          }}
        >
          <FileJson className="h-5 w-5" />
          QGIS layer pack (4 files)
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={async () => {
            flash("Downloading KMZ + surveyed GeoJSON…");
            await exportKmzAndSurveyPack();
            flash("KMZ + surveyed layers ready for QGIS.");
          }}
        >
          <FileJson className="h-5 w-5" />
          Download original KMZ files
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => {
            exportMapSvg(observations, landParcels);
            flash("SVG map downloaded.");
          }}
        >
          <Map className="h-5 w-5" />
          Download SVG map
        </Button>
        <Button size="lg" variant="secondary" onClick={copySitRep}>
          <Copy className="h-5 w-5" />
          Copy WhatsApp SitRep
        </Button>
        <Button size="lg" variant="secondary" onClick={() => window.print()}>
          <Printer className="h-5 w-5" />
          Print / Save PDF Briefing
        </Button>
        <Button
          size="lg"
          variant="ghost"
          onClick={syncCloud}
          disabled={!firebaseOn || syncing}
        >
          <CloudUpload className="h-5 w-5" />
          {syncing
            ? "Syncing…"
            : firebaseOn
              ? `Sync to Firebase${pending ? ` (${pending} pending)` : ""}`
              : "Firebase not configured"}
        </Button>
      </div>

      {message && (
        <p className="rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white">
          {message}
        </p>
      )}

      <p className="text-xs leading-relaxed text-slate-500">
        After return: sync all phones → open Map Export → PDF for management,
        SVG for slides, GeoJSON for QGIS/ArcGIS/Civil 3D.
      </p>
    </div>
  );
}
