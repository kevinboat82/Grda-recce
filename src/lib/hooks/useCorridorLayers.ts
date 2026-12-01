"use client";

import { useEffect, useState } from "react";
import {
  loadCorridorLayers,
  type CorridorFeatureCollection,
} from "@/lib/corridorLayers";

export function useCorridorLayers() {
  const [layers, setLayers] = useState<CorridorFeatureCollection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadCorridorLayers()
      .then((data) => {
        if (!cancelled) {
          setLayers(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Layer load failed");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { layers, error, loading };
}
