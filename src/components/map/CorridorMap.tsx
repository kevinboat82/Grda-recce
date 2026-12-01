"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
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
  Crosshair,
  Expand,
  HardDriveDownload,
  Landmark,
  Layers,
  MapPin,
  Minimize2,
  Navigation,
  Route,
  X,
} from "lucide-react";
import {
  CORRIDOR_LINE,
  CORRIDOR_TOTAL_KM,
  CORRIDOR_WAYPOINTS,
} from "@/data/corridorData";
import { FIELD_GROUPS, getFieldGroup, suggestGroupForChainage } from "@/data/fieldGroups";
import { db, addObservation } from "@/lib/db";
import { cacheCorridorTiles, corridorBoundingBox } from "@/lib/geo";
import { prefetchCorridorAssets } from "@/lib/corridorLayers";
import { acquisitionColor, centroid } from "@/lib/land";
import { useActiveGroup } from "@/lib/hooks/useActiveGroup";
import { useCorridorLayers } from "@/lib/hooks/useCorridorLayers";
import { useGps } from "@/lib/hooks/useGps";
import { missionDayFromDate, severityColor } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { GpsHud } from "@/components/map/GpsHud";
import { KmzLayerOverlay } from "@/components/map/KmzLayerOverlay";
import type { CorridorWaypoint, Severity } from "@/types";
import "leaflet/dist/leaflet.css";

type Basemap = "osm" | "esri";

type FlyTarget =
  | { kind: "bounds"; bounds: [[number, number], [number, number]]; padding?: number }
  | { kind: "point"; lat: number; lng: number; zoom?: number }
  | null;

const KEY_PLACES = [
  "Takoradi Port",
  "Kojokrom",
  "Manso",
  "Tarkwa",
  "Huni Valley",
  "Dunkwa-on-Offin",
  "Awaso",
  "Nyinahin",
] as const;

function FitCorridor({ enabled }: { enabled: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!enabled) return;
    map.fitBounds(corridorBoundingBox(5), { padding: [24, 24] });
  }, [map, enabled]);
  return null;
}

function MapEffects({
  follow,
  fix,
  flyTo,
  onFlyDone,
  fullscreen,
}: {
  follow: boolean;
  fix: { lat: number; lng: number } | null;
  flyTo: FlyTarget;
  onFlyDone: () => void;
  fullscreen: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    const t = window.setTimeout(() => map.invalidateSize(), 80);
    return () => window.clearTimeout(t);
  }, [map, fullscreen]);

  useEffect(() => {
    if (follow && fix) map.panTo([fix.lat, fix.lng], { animate: true });
  }, [follow, fix, map]);

  useEffect(() => {
    if (!flyTo) return;
    if (flyTo.kind === "bounds") {
      map.fitBounds(flyTo.bounds, { padding: [flyTo.padding ?? 40, flyTo.padding ?? 40] });
    } else {
      map.flyTo([flyTo.lat, flyTo.lng], flyTo.zoom ?? 13, { duration: 0.8 });
    }
    onFlyDone();
  }, [flyTo, map, onFlyDone]);

  return null;
}

const gpsIcon = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#059669;border:3px solid white;box-shadow:0 0 0 2px #059669"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm transition ${
        active
          ? "border-emerald-700 bg-emerald-700 text-white"
          : "border-slate-200 bg-white/95 text-slate-800 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

export function CorridorMap() {
  const { fix, chainage, error, watching, start } = useGps(true);
  const { groupId, group, observerName } = useActiveGroup();
  const { layers } = useCorridorLayers();
  const observations = useLiveQuery(() => db.observations.toArray(), []) ?? [];
  const landParcels = useLiveQuery(() => db.landParcels.toArray(), []) ?? [];

  const [basemap, setBasemap] = useState<Basemap>("osm");
  const [follow, setFollow] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [showPlaces, setShowPlaces] = useState(false);
  const [flyTo, setFlyTo] = useState<FlyTarget>(null);
  const [initialFit, setInitialFit] = useState(true);

  const [showStations, setShowStations] = useState(true);
  const [showObs, setShowObs] = useState(true);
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

  const keyWaypoints = useMemo(
    () =>
      KEY_PLACES.map((name) => CORRIDOR_WAYPOINTS.find((w) => w.name === name)).filter(
        (w): w is CorridorWaypoint => Boolean(w)
      ),
    []
  );

  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [fullscreen]);

  const jumpToWaypoint = (wp: CorridorWaypoint) => {
    setFollow(false);
    setInitialFit(false);
    setFlyTo({ kind: "point", lat: wp.lat, lng: wp.lng, zoom: 13 });
    setShowPlaces(false);
  };

  const jumpToGroup = (id: "G1" | "G2" | "G3") => {
    const g = getFieldGroup(id);
    const pts = CORRIDOR_WAYPOINTS.filter(
      (w) => w.chainageKm >= g.startKm && w.chainageKm <= g.endKm
    );
    if (pts.length === 0) return;
    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);
    setFollow(false);
    setInitialFit(false);
    setFlyTo({
      kind: "bounds",
      bounds: [
        [Math.min(...lats) - 0.05, Math.min(...lngs) - 0.05],
        [Math.max(...lats) + 0.05, Math.max(...lngs) + 0.05],
      ],
      padding: 36,
    });
    setShowPlaces(false);
  };

  const fitFullCorridor = () => {
    setFollow(false);
    setInitialFit(false);
    setFlyTo({ kind: "bounds", bounds: corridorBoundingBox(5), padding: 28 });
    setShowPlaces(false);
  };

  const jumpToMe = () => {
    if (!fix) {
      start();
      setDropMsg("Waiting for GPS fix…");
      setTimeout(() => setDropMsg(null), 2000);
      return;
    }
    setFollow(true);
    setInitialFit(false);
    setFlyTo({ kind: "point", lat: fix.lat, lng: fix.lng, zoom: 14 });
  };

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

  const mapPane = (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-[2000] flex flex-col bg-slate-950"
          : "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      }
    >
      {fullscreen && (
        <div className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 text-white">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">Corridor map · fullscreen</p>
            <p className="truncate text-[11px] text-slate-300">
              {chainage?.chainageLabel ?? "KM —"} · {CORRIDOR_TOTAL_KM} km KMZ
              {group ? ` · ${group.shortLabel}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-bold text-slate-900"
          >
            <Minimize2 className="h-4 w-4" />
            Exit
          </button>
        </div>
      )}

      <div
        className={
          fullscreen
            ? "relative min-h-0 flex-1"
            : "relative h-[min(72vh,720px)] min-h-[420px] w-full"
        }
      >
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
          <FitCorridor enabled={initialFit && !flyTo} />
          <MapEffects
            follow={follow && watching}
            fix={fix}
            flyTo={flyTo}
            onFlyDone={() => setFlyTo(null)}
            fullscreen={fullscreen}
          />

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
                    </Popup>
                  </Polygon>
                );
              }
              const center = parcel.coordinates[0] ?? centroid(parcel.coordinates);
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

          {showStations &&
            CORRIDOR_WAYPOINTS.map((wp) => (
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

          {showObs &&
            observations.map((obs) => (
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

        {/* Top-right: view controls */}
        <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
          {!fullscreen && (
            <Button
              size="sm"
              variant="secondary"
              className="shadow-md"
              onClick={() => setFullscreen(true)}
            >
              <Expand className="h-4 w-4" />
              Full screen
            </Button>
          )}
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
            <Navigation className="h-4 w-4" />
            Follow GPS
          </Button>
          <Button size="sm" variant="secondary" className="shadow-md" onClick={jumpToMe}>
            <Crosshair className="h-4 w-4" />
            My location
          </Button>
        </div>

        {/* Bottom toolbar: places + layers */}
        <div className="absolute inset-x-0 bottom-0 z-[1000] space-y-2 p-3">
          <div className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Chip active={showPlaces} onClick={() => {
              setShowPlaces((v) => !v);
              setShowLayers(false);
            }}>
              Places
            </Chip>
            <Chip
              active={showLayers}
              onClick={() => {
                setShowLayers((v) => !v);
                setShowPlaces(false);
              }}
            >
              Layers
            </Chip>
            {keyWaypoints.map((wp) => (
              <Chip key={wp.id} onClick={() => jumpToWaypoint(wp)}>
                {wp.name.replace(" Port", "").replace("-on-Offin", "")}
              </Chip>
            ))}
            <Chip onClick={fitFullCorridor}>Full corridor</Chip>
            {FIELD_GROUPS.map((g) => (
              <Chip key={g.id} onClick={() => jumpToGroup(g.id)}>
                {g.shortLabel}
              </Chip>
            ))}
          </div>

          {showPlaces && (
            <div className="max-h-[40vh] overflow-y-auto rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Jump to place
                </p>
                <button type="button" onClick={() => setShowPlaces(false)} aria-label="Close">
                  <X className="h-4 w-4 text-slate-500" />
                </button>
              </div>
              <div className="mb-3 flex flex-wrap gap-2">
                <Chip onClick={fitFullCorridor}>Entire corridor</Chip>
                {FIELD_GROUPS.map((g) => (
                  <Chip key={g.id} onClick={() => jumpToGroup(g.id)}>
                    {g.shortLabel}: {g.startChainage}–{g.endChainage}
                  </Chip>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {CORRIDOR_WAYPOINTS.map((wp) => (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => jumpToWaypoint(wp)}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:bg-slate-50"
                  >
                    <span className="text-sm font-semibold text-slate-900">{wp.name}</span>
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {wp.chainageLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {showLayers && (
            <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Show on map
                </p>
                <button type="button" onClick={() => setShowLayers(false)} aria-label="Close">
                  <X className="h-4 w-4 text-slate-500" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Chip active={showStations} onClick={() => setShowStations((v) => !v)}>
                  Stations
                </Chip>
                <Chip active={showObs} onClick={() => setShowObs((v) => !v)}>
                  Observations
                </Chip>
                <Chip active={showLand} onClick={() => setShowLand((v) => !v)}>
                  Land areas
                </Chip>
                <Chip active={showRow} onClick={() => setShowRow((v) => !v)}>
                  ROW
                </Chip>
                <Chip active={showBuffer} onClick={() => setShowBuffer((v) => !v)}>
                  30 m buffer
                </Chip>
                <Chip active={showDesign} onClick={() => setShowDesign((v) => !v)}>
                  Design lines
                </Chip>
                <Chip active={showBranches} onClick={() => setShowBranches((v) => !v)}>
                  Branches / spurs
                </Chip>
                <Chip
                  active={showChainageLabels}
                  onClick={() => setShowChainageLabels((v) => !v)}
                >
                  KM labels
                </Chip>
                <Chip
                  active={basemap === "esri"}
                  onClick={() => setBasemap((b) => (b === "osm" ? "esri" : "osm"))}
                >
                  Satellite
                </Chip>
              </div>
            </div>
          )}
        </div>
      </div>

      {fullscreen && (
        <div className="grid grid-cols-2 gap-2 bg-slate-900 p-3">
          <Button size="lg" variant="accent" onClick={dropPin}>
            <MapPin className="h-5 w-5" />
            Drop pin
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => {
              setShowPlaces(true);
              setShowLayers(false);
            }}
          >
            Places
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-3">
      {!fullscreen && (
        <>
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
        </>
      )}

      {mapPane}

      {!fullscreen && (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button size="lg" variant="accent" onClick={dropPin}>
              <MapPin className="h-5 w-5" />
              Drop Pin at Current GPS
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => setFullscreen(true)}
            >
              <Expand className="h-5 w-5" />
              Open full-screen map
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
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50"
            >
              <Landmark className="h-5 w-5" />
              Manage land areas
            </Link>
          </div>

          {(dropMsg || cacheMsg) && (
            <p className="rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white">
              {dropMsg || cacheMsg}
            </p>
          )}

          <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
            <Route className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Bigger map by default. Use <strong>Full screen</strong>, swipe the place chips
            (Tarkwa, Dunkwa, Awaso…), or open <strong>Places / Layers</strong>.
          </p>

          <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
            <LegendDot color="#059669" label="Acquired" />
            <LegendDot color="#DC2626" label="Not Acquired" />
            <LegendDot color="#D97706" label="Partial / ROW" />
            <LegendDot color="#2563EB" label="Under Negotiation" />
            <LegendDot color="#0F172A" label="Stations" />
          </div>
        </>
      )}

      {fullscreen && (dropMsg || cacheMsg) && (
        <p className="fixed bottom-20 left-3 right-3 z-[2100] rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white">
          {dropMsg || cacheMsg}
        </p>
      )}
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
