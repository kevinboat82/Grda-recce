"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Polygon,
  CircleMarker,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { useLiveQuery } from "dexie-react-hooks";
import {
  HardDriveDownload,
  MapPin,
  Layers,
  Landmark,
  Route,
} from "lucide-react";
import { CORRIDOR_LINE, CORRIDOR_WAYPOINTS } from "@/data/corridorData";
import { getFieldGroup, suggestGroupForChainage } from "@/data/fieldGroups";
import { db } from "@/lib/db";
import { cacheCorridorTiles, corridorBoundingBox } from "@/lib/geo";
import { prefetchCorridorAssets } from "@/lib/corridorLayers";
import { acquisitionColor, centroid } from "@/lib/land";
import { useActiveGroup } from "@/lib/hooks/useActiveGroup";
import { useCorridorLayers } from "@/lib/hooks/useCorridorLayers";
import { useGps } from "@/lib/hooks/useGps";
import { severityColor } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { GpsHud } from "@/components/map/GpsHud";
import { KmzLayerOverlay } from "@/components/map/KmzLayerOverlay";
import { addObservation } from "@/lib/db";
import { missionDayFromDate } from "@/lib/utils";
import type { Severity } from "@/types";
import "leaflet/dist/leaflet.css";

type Basemap = "osm" | "esri";

function FitCorridor() {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(corridorBoundingBox(5), { padding: [24, 24] });
  }, [map]);
  return null;
}

function FollowGps({
  lat,
  lng,
  enabled,
}: {
  lat: number;
  lng: number;
  enabled: boolean;
}) {
  const map = useMap();
  useEffect(() => {
    if (enabled) map.panTo([lat, lng], { animate: true });
  }, [enabled, lat, lng, map]);
  return null;
}

const gpsIcon = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#059669;border:3px solid white;box-shadow:0 0 0 2px #059669"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export function CorridorMap() {
  const { fix, chainage, error, watching, start } = useGps(true);
  const { groupId, group, observerName } = useActiveGroup();
  const { layers } = useCorridorLayers();
  const observations = useLiveQuery(() => db.observations.toArray(), []) ?? [];
  const landParcels = useLiveQuery(() => db.landParcels.toArray(), []) ?? [];
  const [basemap, setBasemap] = useState<Basemap>("osm");
  const [follow, setFollow] = useState(true);
  const [showLand, setShowLand] = useState(true);
  const [showRow, setShowRow] = useState(false);
  const [showBuffer, setShowBuffer] = useState(false);
  const [showDesign, setShowDesign] = useState(false);
  const [showBranches, setShowBranches] = useState(false);
  const [showChainageLabels, setShowChainageLabels] = useState(false);
  const [cacheMsg, setCacheMsg] = useState<string | null>(null);
  const [caching, setCaching] = useState(false);
  const [dropMsg, setDropMsg] = useState<string | null>(null);

  const fallbackLine = useMemo(
    () =>
      (CORRIDOR_LINE.geometry.coordinates as [number, number][]).map(
        ([lng, lat]) => [lat, lng] as [number, number]
      ),
    []
  );

  const dropPin = async () => {
    if (!fix || !chainage) {
      setDropMsg("Waiting for GPS fix…");
      return;
    }
    const fieldGroupId =
      groupId ?? suggestGroupForChainage(chainage.chainageKm).id;
    const fieldGroup = getFieldGroup(fieldGroupId);
    await addObservation({
      agency: "GRDA",
      category: "Security / Access Road",
      severity: "Medium",
      lat: fix.lat,
      lng: fix.lng,
      elevation: fix.elevation,
      accuracy: fix.accuracy,
      chainageKm: chainage.chainageKm,
      chainageLabel: chainage.chainageLabel,
      notes: `Quick pin · ${fieldGroup.shortLabel} ${fieldGroup.segmentLabel}`,
      actions: [],
      day: missionDayFromDate(),
      fieldGroupId,
      observerName: observerName || undefined,
    });
    setDropMsg(`${fieldGroup.shortLabel} pin saved at ${chainage.chainageLabel}`);
    setTimeout(() => setDropMsg(null), 2500);
  };

  const cacheTiles = async () => {
    setCaching(true);
    setCacheMsg("Caching KMZ layers + corridor tiles…");
    try {
      const data = await prefetchCorridorAssets((done, total) => {
        setCacheMsg(`Caching corridor data ${done}/${total}…`);
      });
      const tiles = await cacheCorridorTiles((done, total) => {
        setCacheMsg(`Caching map tiles ${done}/${total}…`);
      });
      setCacheMsg(
        `Offline ready · data ${data.cached} · tiles ${tiles.cached} (${tiles.failed} tile fails)`
      );
    } catch {
      setCacheMsg("Offline cache failed — try again with connectivity.");
    } finally {
      setCaching(false);
    }
  };

  return (
    <div className="space-y-3">
      <GpsHud fix={fix} chainage={chainage} error={error} />

      {group && (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
          <span
            className="mr-2 inline-block h-2 w-2 rounded-full"
            style={{ background: group.color }}
          />
          Logging as <strong className="text-slate-900">{group.shortLabel}</strong>
          {" · "}
          {group.startChainage} → {group.endChainage}
          {observerName ? ` · ${observerName}` : ""}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-[52vh] min-h-[320px] w-full">
          <MapContainer
            center={[5.7, -2.0]}
            zoom={8}
            className="h-full w-full"
            zoomControl={false}
          >
            {basemap === "osm" ? (
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />
            ) : (
              <TileLayer
                attribution="Tiles &copy; Esri"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                maxZoom={19}
              />
            )}
            <FitCorridor />
            {fix && (
              <FollowGps lat={fix.lat} lng={fix.lng} enabled={follow && watching} />
            )}

            {!layers && (
              <Polyline
                positions={fallbackLine}
                pathOptions={{ color: "#0F172A", weight: 4, opacity: 0.9 }}
              />
            )}

            <KmzLayerOverlay
              layers={layers}
              visibility={{
                showRow,
                showBuffer,
                showDesign,
                showBranches,
                showChainageLabels,
              }}
            />

            {showLand &&
              landParcels.map((parcel) => {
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
                        fillOpacity: 0.28,
                      }}
                    >
                      <Popup>
                        <strong>{parcel.name}</strong>
                        <br />
                        {parcel.acquisitionStatus} · {parcel.clearanceStatus}
                        {parcel.notes ? (
                          <>
                            <br />
                            {parcel.notes}
                          </>
                        ) : null}
                      </Popup>
                    </Polygon>
                  );
                }
                const center =
                  parcel.coordinates[0] ?? centroid(parcel.coordinates);
                return (
                  <CircleMarker
                    key={parcel.id}
                    center={[center.lat, center.lng]}
                    radius={10}
                    pathOptions={{
                      color: "#fff",
                      weight: 2,
                      fillColor: color,
                      fillOpacity: 0.95,
                    }}
                  >
                    <Popup>
                      <strong>{parcel.name}</strong>
                      <br />
                      {parcel.acquisitionStatus} · {parcel.clearanceStatus}
                    </Popup>
                  </CircleMarker>
                );
              })}
            {CORRIDOR_WAYPOINTS.map((wp) => (
              <CircleMarker
                key={wp.id}
                center={[wp.lat, wp.lng]}
                radius={7}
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
                radius={8}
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
                  {obs.fieldGroupId
                    ? getFieldGroup(obs.fieldGroupId).shortLabel
                    : "No group"}{" "}
                  · {obs.agency}
                  <br />
                  {obs.category}
                </Popup>
              </CircleMarker>
            ))}
            {fix && (
              <Marker position={[fix.lat, fix.lng]} icon={gpsIcon}>
                <Popup>Your position</Popup>
              </Marker>
            )}
          </MapContainer>

          <div className="absolute right-3 top-3 z-[1000] flex max-h-[48vh] flex-col gap-2 overflow-y-auto">
            <Button
              size="sm"
              variant="secondary"
              className="shadow-md"
              onClick={() => setBasemap((b) => (b === "osm" ? "esri" : "osm"))}
            >
              <Layers className="h-4 w-4" />
              {basemap === "osm" ? "Imagery" : "Streets"}
            </Button>
            <Button
              size="sm"
              variant={follow ? "accent" : "secondary"}
              className="shadow-md"
              onClick={() => {
                setFollow((f) => !f);
                if (!watching) start();
              }}
            >
              Follow GPS
            </Button>
            <Button
              size="sm"
              variant={showLand ? "accent" : "secondary"}
              className="shadow-md"
              onClick={() => setShowLand((v) => !v)}
            >
              Land
            </Button>
            <Button
              size="sm"
              variant={showRow ? "accent" : "secondary"}
              className="shadow-md"
              onClick={() => setShowRow((v) => !v)}
            >
              ROW
            </Button>
            <Button
              size="sm"
              variant={showBuffer ? "accent" : "secondary"}
              className="shadow-md"
              onClick={() => setShowBuffer((v) => !v)}
            >
              Buffer
            </Button>
            <Button
              size="sm"
              variant={showDesign ? "accent" : "secondary"}
              className="shadow-md"
              onClick={() => setShowDesign((v) => !v)}
            >
              Design
            </Button>
            <Button
              size="sm"
              variant={showBranches ? "accent" : "secondary"}
              className="shadow-md"
              onClick={() => setShowBranches((v) => !v)}
            >
              Branches
            </Button>
            <Button
              size="sm"
              variant={showChainageLabels ? "accent" : "secondary"}
              className="shadow-md"
              onClick={() => setShowChainageLabels((v) => !v)}
            >
              KM labels
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button size="lg" variant="accent" onClick={dropPin}>
          <MapPin className="h-5 w-5" />
          Drop Pin at Current GPS
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={cacheTiles}
          disabled={caching}
        >
          <HardDriveDownload className="h-5 w-5" />
          Cache KMZ + Map Offline
        </Button>
        <Link
          href="/land"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 sm:col-span-2"
        >
          <Landmark className="h-5 w-5" />
          Manage land acquisition areas
        </Link>
      </div>

      {(dropMsg || cacheMsg) && (
        <p className="rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white">
          {dropMsg || cacheMsg}
        </p>
      )}

      <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
        <Route className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Map uses surveyed KMZ alignment (Takoradi–Nyinahin). Cache once online so
        centerline, ROW, design layers, and tiles work offline.
      </p>

      <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
        <LegendDot color="#059669" label="Acquired" />
        <LegendDot color="#DC2626" label="Not Acquired" />
        <LegendDot color="#D97706" label="Partial / ROW" />
        <LegendDot color="#2563EB" label="Under Negotiation" />
        <LegendDot color="#0F172A" label="KMZ stations" />
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ background: color }}
      />
      {label}
    </span>
  );
}
