"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { computeChainage, type ChainageResult } from "@/lib/geo";
import type { GpsFix } from "@/types";

interface UseGpsResult {
  fix: GpsFix | null;
  chainage: ChainageResult | null;
  error: string | null;
  watching: boolean;
  start: () => void;
  stop: () => void;
}

export function useGps(autoStart = true): UseGpsResult {
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [chainage, setChainage] = useState<ChainageResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);
  const watchId = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (watchId.current != null && typeof navigator !== "undefined") {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setWatching(false);
  }, []);

  const start = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Geolocation not available on this device.");
      return;
    }

    stop();
    setError(null);
    setWatching(true);

    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next: GpsFix = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          elevation: pos.coords.altitude,
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
          speed: pos.coords.speed,
          timestamp: pos.timestamp,
        };
        setFix(next);
        setChainage(computeChainage(next.lat, next.lng));
      },
      (err) => {
        setError(err.message || "GPS error");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2_000,
        timeout: 15_000,
      }
    );
  }, [stop]);

  useEffect(() => {
    if (autoStart) start();
    return () => stop();
  }, [autoStart, start, stop]);

  return { fix, chainage, error, watching, start, stop };
}
