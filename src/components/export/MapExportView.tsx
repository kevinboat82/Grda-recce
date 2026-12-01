"use client";

import { useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Polygon,
  CircleMarker,
  Popup,
} from "react-leaflet";
import { useLiveQuery } from "dexie-react-hooks";
import { CORRIDOR_LINE, CORRIDOR_WAYPOINTS } from "@/data/corridorData";
import { db } from "@/lib/db";
import { corridorBoundingBox } from "@/lib/geo";
import { useCorridorLayers } from "@/lib/hooks/useCorridorLayers";
import { KmzLayerOverlay } from "@/components/map/KmzLayerOverlay";
import { acquisitionColor } from "@/lib/land";
import { severityColor } from "@/lib/utils";
import type { Severity } from "@/types";
import "leaflet/dist/leaflet.css";

export function MapExportView() {
  const observations = useLiveQuery(() => db.observations.toArray(), []) ?? [];
  const landParcels = useLiveQuery(() => db.landParcels.toArray(), []) ?? [];
  const { layers } = useCorridorLayers();

  const fallbackLine = useMemo(
    () =>
      (CORRIDOR_LINE.geometry.coordinates as [number, number][]).map(
        ([lng, lat]) => [lat, lng] as [number, number]
      ),
    []
  );

  const bounds = corridorBoundingBox(6);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-3">
        <h3 className="text-sm font-bold tracking-tight">Annotated corridor map</h3>
        <p className="text-xs text-slate-500">
          KMZ alignment · {observations.length} observations ·{" "}
          {landParcels.length} land areas · print this page to PDF
        </p>
      </div>
      <div className="h-[55vh] min-h-[360px] w-full print:h-[70vh]">
        <MapContainer
          bounds={bounds}
          className="h-full w-full"
          zoomControl={false}
          scrollWheelZoom={false}
          dragging={true}
        >
          <TileLayer
            attribution="Tiles &copy; Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={19}
          />

          {!layers && (
            <>
              <Polyline
                positions={fallbackLine}
                pathOptions={{ color: "#F8FAFC", weight: 5, opacity: 0.95 }}
              />
              <Polyline
                positions={fallbackLine}
                pathOptions={{ color: "#0F172A", weight: 2.5, opacity: 1 }}
              />
            </>
          )}

          <KmzLayerOverlay
            layers={layers}
            visibility={{
              showRow: true,
              showBuffer: true,
              showDesign: false,
              showBranches: false,
              showChainageLabels: false,
            }}
          />

          {landParcels.map((parcel) => {
            const color = acquisitionColor(parcel.acquisitionStatus);
            if (parcel.geometryType === "polygon" && parcel.coordinates.length >= 3) {
              return (
                <Polygon
                  key={parcel.id}
                  positions={parcel.coordinates.map(
                    (p) => [p.lat, p.lng] as [number, number]
                  )}
                  pathOptions={{
                    color,
                    weight: 2,
                    fillColor: color,
                    fillOpacity: 0.35,
                  }}
                >
                  <Popup>
                    <strong>{parcel.name}</strong>
                    <br />
                    {parcel.acquisitionStatus} · {parcel.clearanceStatus}
                  </Popup>
                </Polygon>
              );
            }
            const c = parcel.coordinates[0];
            if (!c) return null;
            return (
              <CircleMarker
                key={parcel.id}
                center={[c.lat, c.lng]}
                radius={9}
                pathOptions={{
                  color: "#fff",
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 1,
                }}
              >
                <Popup>
                  <strong>{parcel.name}</strong>
                  <br />
                  {parcel.acquisitionStatus}
                </Popup>
              </CircleMarker>
            );
          })}

          {CORRIDOR_WAYPOINTS.map((wp) => (
            <CircleMarker
              key={wp.id}
              center={[wp.lat, wp.lng]}
              radius={6}
              pathOptions={{
                color: "#fff",
                weight: 2,
                fillColor: "#0F172A",
                fillOpacity: 1,
              }}
            >
              <Popup>
                <strong>{wp.chainageLabel}</strong>
                <br />
                {wp.name}
              </Popup>
            </CircleMarker>
          ))}

          {observations.map((obs) => (
            <CircleMarker
              key={obs.id}
              center={[obs.lat, obs.lng]}
              radius={7}
              pathOptions={{
                color: "#fff",
                weight: 2,
                fillColor: severityColor(obs.severity as Severity),
                fillOpacity: 1,
              }}
            >
              <Popup>
                <strong>{obs.chainageLabel}</strong> · {obs.severity}
                <br />
                {obs.category}
                <br />
                {obs.notes}
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      <div className="grid gap-2 border-t border-slate-100 px-4 py-3 text-[11px] font-semibold text-slate-600 sm:grid-cols-2">
        <p>
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red-600" />
          High blocker ·{" "}
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
          Medium ·{" "}
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Low / Acquired
        </p>
        <p>
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
          ROW ·{" "}
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-sky-500" />
          30 m buffer ·{" "}
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-slate-900" />
          KMZ stations
        </p>
      </div>
    </div>
  );
}
