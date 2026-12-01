"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  FileImage,
  FileJson,
  FileSpreadsheet,
  Layers,
  Printer,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MapExportLoader } from "@/components/export/MapExportLoader";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import {
  exportFullProjectGeoJson,
  exportKmzAndSurveyPack,
  exportLandParcelsCsv,
  exportMapSvg,
  exportObservationsCsv,
  exportQgisLayerPack,
} from "@/lib/export";
import { printElement } from "@/lib/print";
import { CORRIDOR_DATA_FILES } from "@/data/corridorData";

export default function MapExportPage() {
  const observations = useLiveQuery(() => db.observations.toArray(), []) ?? [];
  const landParcels = useLiveQuery(() => db.landParcels.toArray(), []) ?? [];
  const [message, setMessage] = useState<string | null>(null);

  const flash = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 3500);
  };

  return (
    <AppShell
      title="Map Export"
      subtitle="PDF · SVG · QGIS GeoJSON package"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <h2 className="text-sm font-bold tracking-tight">After the recce</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Sync all phones first so this device has everyone&apos;s pins and
            land areas. Then export for management reporting or drop into QGIS.
          </p>
        </div>

        <div id="map-export-print" className="space-y-3">
          <MapExportLoader />
        </div>

        <div className="grid grid-cols-1 gap-2 print:hidden">
          <Button
            size="lg"
            variant="accent"
            onClick={() => {
              printElement("#map-export-print", "GRDA Corridor Map");
              flash("Print dialog — choose Save as PDF.");
            }}
          >
            <Printer className="h-5 w-5" />
            Print / Save Map PDF
          </Button>

          <Button
            size="lg"
            variant="secondary"
            onClick={() => {
              exportMapSvg(observations, landParcels);
              flash("SVG map downloaded.");
            }}
          >
            <FileImage className="h-5 w-5" />
            Download SVG map
          </Button>

          <Button
            size="lg"
            variant="secondary"
            onClick={() => {
              exportFullProjectGeoJson(observations, landParcels);
              flash("Full GeoJSON downloaded — open in QGIS.");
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
              flash("4 QGIS layer files downloading…");
            }}
          >
            <Layers className="h-5 w-5" />
            Download QGIS layer pack (4 files)
          </Button>

          <Button
            size="lg"
            variant="secondary"
            onClick={async () => {
              flash("Downloading KMZ + surveyed GeoJSON…");
              await exportKmzAndSurveyPack();
              flash("KMZ + surveyed layers downloaded for QGIS.");
            }}
          >
            <Layers className="h-5 w-5" />
            Download original KMZ + survey GeoJSON
          </Button>

          <Button
            size="lg"
            variant="ghost"
            onClick={() => {
              exportObservationsCsv(observations);
              exportLandParcelsCsv(landParcels);
              flash("Observation + land CSVs downloaded.");
            }}
          >
            <FileSpreadsheet className="h-5 w-5" />
            Export Excel CSVs
          </Button>
        </div>

        {message && (
          <p className="rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white print:hidden">
            {message}
          </p>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600 print:hidden">
          <p className="font-bold text-slate-900">QGIS quick steps</p>
          <ol className="mt-2 list-decimal space-y-1 pl-4">
            <li>Layer → Add Layer → Add Vector Layer</li>
            <li>
              Prefer <code className="rounded bg-slate-100 px-1">corridor-layers.geojson</code> or the original{" "}
              <code className="rounded bg-slate-100 px-1">.kmz</code> files
            </li>
            <li>
              Style by attribute: observations → <code className="rounded bg-slate-100 px-1">severity</code>,
              land → <code className="rounded bg-slate-100 px-1">acquisitionStatus</code>
            </li>
            <li>
              Filter GeoJSON where <code className="rounded bg-slate-100 px-1">layer</code> = corridor /
              stations / row / design_detail / observations / land
            </li>
          </ol>
          <p className="mt-3 text-slate-500">
            Offline copies also live at{" "}
            <code className="rounded bg-slate-100 px-1">{CORRIDOR_DATA_FILES.kmzTakoradiNyinahin}</code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1">{CORRIDOR_DATA_FILES.kmzWestern}</code>.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
