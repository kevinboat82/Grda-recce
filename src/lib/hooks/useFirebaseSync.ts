"use client";

import { useCallback, useEffect, useState } from "react";
import { isFirebaseConfigured, syncPendingObservations } from "@/lib/firebase";

export function useFirebaseSync(enabled = true) {
  const [syncing, setSyncing] = useState(false);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const configured = isFirebaseConfigured();

  const runSync = useCallback(async () => {
    if (!configured || !navigator.onLine) return;
    setSyncing(true);
    try {
      const result = await syncPendingObservations();
      if (result.error) {
        setLastMessage(result.error);
      } else if (result.uploaded || result.downloaded) {
        setLastMessage(
          `Synced ↑${result.uploaded} ↓${result.downloaded}`
        );
      } else {
        setLastMessage("Cloud up to date");
      }
    } catch (err) {
      setLastMessage(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }, [configured]);

  useEffect(() => {
    if (!enabled || !configured) return;

    const onOnline = () => {
      void runSync();
    };

    window.addEventListener("online", onOnline);
    // Initial attempt shortly after mount.
    const t = window.setTimeout(() => {
      if (navigator.onLine) void runSync();
    }, 2500);

    return () => {
      window.removeEventListener("online", onOnline);
      window.clearTimeout(t);
    };
  }, [enabled, configured, runSync]);

  return { configured, syncing, lastMessage, runSync };
}
