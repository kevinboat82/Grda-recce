"use client";

import { CircleMarker, Polygon, Polyline, Popup } from "react-leaflet";
import type { CorridorFeatureCollection } from "@/lib/corridorLayers";
import {
  featuresByLayer,
  linePositions,
  polygonPositions,
} from "@/lib/corridorLayers";

export interface KmzLayerVisibility {
  showRow: boolean;
  showBuffer: boolean;
  showDesign: boolean;
  showBranches: boolean;
  showChainageLabels: boolean;
}

interface Props {
  layers: CorridorFeatureCollection | null;
  visibility: KmzLayerVisibility;
}

export function KmzLayerOverlay({ layers, visibility }: Props) {
  if (!layers) return null;

  const segments = featuresByLayer(layers, "corridor_segment");
  const corridor = featuresByLayer(layers, "corridor");
  const row = visibility.showRow ? featuresByLayer(layers, "row") : [];
  const buffers = visibility.showBuffer
    ? featuresByLayer(layers, "buffer30m")
    : [];
  const surveyed = visibility.showBuffer
    ? featuresByLayer(layers, "surveyed_boundary")
    : [];
  const design = visibility.showDesign
    ? featuresByLayer(layers, "design_detail")
    : [];
  const branches = visibility.showBranches
    ? featuresByLayer(layers, ["branch", "spur", "greenfield_full", "reference"])
    : [];
  const labels = visibility.showChainageLabels
    ? featuresByLayer(layers, "chainage_labels")
    : [];
  const otherStations = visibility.showBranches
    ? featuresByLayer(layers, "stations").filter((f) => !f.properties?.onCorridor)
    : [];

  const segmentColors = [
    "#0F766E",
    "#0369A1",
    "#B45309",
    "#7C3AED",
    "#BE123C",
    "#15803D",
    "#1D4ED8",
  ];

  return (
    <>
      {branches.map((f, i) => {
        const positions = linePositions(f);
        if (positions.length < 2) return null;
        return (
          <Polyline
            key={`br-${i}-${f.properties?.name}`}
            positions={positions}
            pathOptions={{
              color: "#94A3B8",
              weight: 2,
              opacity: 0.7,
              dashArray: "6 6",
            }}
          >
            <Popup>{f.properties?.name ?? "Branch / spur"}</Popup>
          </Polyline>
        );
      })}

      {row.map((f, i) => {
        const positions = linePositions(f);
        if (positions.length < 2) return null;
        return (
          <Polyline
            key={`row-${i}`}
            positions={positions}
            pathOptions={{ color: "#F59E0B", weight: 2, opacity: 0.55 }}
          >
            <Popup>ROW · {f.properties?.name}</Popup>
          </Polyline>
        );
      })}

      {buffers.map((f, i) => {
        const positions = polygonPositions(f);
        if (positions.length < 3) return null;
        return (
          <Polygon
            key={`buf-${i}`}
            positions={positions}
            pathOptions={{
              color: "#0EA5E9",
              weight: 1,
              fillColor: "#0EA5E9",
              fillOpacity: 0.12,
            }}
          >
            <Popup>{f.properties?.name ?? "30 m buffer"}</Popup>
          </Polygon>
        );
      })}

      {surveyed.map((f, i) => {
        const positions = polygonPositions(f);
        if (positions.length < 3) return null;
        return (
          <Polygon
            key={`sv-${i}`}
            positions={positions}
            pathOptions={{
              color: "#7C3AED",
              weight: 2,
              fillColor: "#7C3AED",
              fillOpacity: 0.15,
            }}
          >
            <Popup>{f.properties?.name ?? "Surveyed boundary"}</Popup>
          </Polygon>
        );
      })}

      {design.map((f, i) => {
        const positions = linePositions(f);
        if (positions.length < 2) return null;
        return (
          <Polyline
            key={`des-${i}`}
            positions={positions}
            pathOptions={{ color: "#64748B", weight: 1.5, opacity: 0.55 }}
          />
        );
      })}

      {(segments.length > 0 ? segments : corridor).map((f, i) => {
        const positions = linePositions(f);
        if (positions.length < 2) return null;
        return (
          <Polyline
            key={`seg-${i}-${f.properties?.name}`}
            positions={positions}
            pathOptions={{
              color: segmentColors[i % segmentColors.length],
              weight: segments.length ? 5 : 4,
              opacity: 0.95,
            }}
          >
            <Popup>
              <strong>
                {f.properties?.label ?? f.properties?.name ?? "Corridor"}
              </strong>
              {typeof f.properties?.lengthKm === "number" ? (
                <>
                  <br />
                  {f.properties.lengthKm.toFixed(1)} km
                </>
              ) : null}
            </Popup>
          </Polyline>
        );
      })}

      {labels.map((f, i) => {
        const g = f.geometry;
        if (!g || g.type !== "Point") return null;
        const [lng, lat] = g.coordinates as [number, number];
        return (
          <CircleMarker
            key={`ch-${i}`}
            center={[lat, lng]}
            radius={3}
            pathOptions={{
              color: "#fff",
              weight: 1,
              fillColor: "#334155",
              fillOpacity: 0.9,
            }}
          >
            <Popup>{f.properties?.name}</Popup>
          </CircleMarker>
        );
      })}

      {otherStations.map((f, i) => {
        const g = f.geometry;
        if (!g || g.type !== "Point") return null;
        const [lng, lat] = g.coordinates as [number, number];
        return (
          <CircleMarker
            key={`os-${i}`}
            center={[lat, lng]}
            radius={5}
            pathOptions={{
              color: "#fff",
              weight: 1,
              fillColor: "#94A3B8",
              fillOpacity: 1,
            }}
          >
            <Popup>{f.properties?.name} (network)</Popup>
          </CircleMarker>
        );
      })}
    </>
  );
}
