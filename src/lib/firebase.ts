/**
 * Optional Firebase sync layer.
 * Works when NEXT_PUBLIC_FIREBASE_* env vars are present.
 * Primary persistence remains Dexie/IndexedDB for full offline operation.
 */

import type { Observation } from "@/types";

export function isFirebaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
}

export async function syncPendingObservations(
  observations: Observation[]
): Promise<{ uploaded: number; error?: string }> {
  const pending = observations.filter((o) => !o.synced);
  if (pending.length === 0) return { uploaded: 0 };

  if (!isFirebaseConfigured()) {
    return {
      uploaded: 0,
      error: "Firebase not configured — data kept safely in IndexedDB.",
    };
  }

  try {
    const { initializeApp, getApps } = await import("firebase/app");
    const { getFirestore, enableIndexedDbPersistence, doc, setDoc } =
      await import("firebase/firestore");

    const config = {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    };

    const app = getApps().length ? getApps()[0]! : initializeApp(config);
    const firestore = getFirestore(app);

    try {
      await enableIndexedDbPersistence(firestore);
    } catch {
      // Persistence may already be enabled or unsupported in multi-tab.
    }

    let uploaded = 0;
    for (const obs of pending) {
      const payload = { ...obs };
      delete payload.photoBlob;
      await setDoc(doc(firestore, "observations", obs.id), {
        ...payload,
        syncedAt: new Date().toISOString(),
      });
      uploaded++;
    }

    return { uploaded };
  } catch (err) {
    return {
      uploaded: 0,
      error: err instanceof Error ? err.message : "Sync failed",
    };
  }
}
