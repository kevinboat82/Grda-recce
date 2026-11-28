/**
 * Firebase sync for GRDA field recce.
 * Local IndexedDB remains source of truth offline; cloud syncs when online.
 */

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth } from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDocs,
  collection,
  type Firestore,
} from "firebase/firestore";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  type FirebaseStorage,
} from "firebase/storage";
import {
  db,
  markLandParcelsSynced,
  markObservationsSynced,
} from "@/lib/db";
import type { LandParcel, Observation } from "@/types";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let firestore: Firestore | null = null;
let storage: FirebaseStorage | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  );
}

function getFirebase() {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase env vars are not configured.");
  }
  if (!app) {
    app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);
    auth = getAuth(app);
    firestore = getFirestore(app);
    storage = getStorage(app);
  }
  return { app, auth: auth!, firestore: firestore!, storage: storage! };
}

async function ensureAuth(): Promise<void> {
  const { auth: firebaseAuth } = getFirebase();
  if (firebaseAuth.currentUser) return;
  await signInAnonymously(firebaseAuth);
}

type RemoteObservation = Omit<Observation, "photoBlob"> & {
  photoUrl?: string;
  syncedAt?: string;
};

function toRemotePayload(obs: Observation, photoUrl?: string): RemoteObservation {
  const { photoBlob: _blob, ...rest } = obs;
  void _blob;
  return {
    ...rest,
    synced: true,
    photoUrl: photoUrl || undefined,
    photoMime: obs.photoMime,
  };
}

async function uploadPhotoIfNeeded(obs: Observation): Promise<string | undefined> {
  if (!obs.photoBlob) return undefined;
  const { storage: firebaseStorage } = getFirebase();
  const path = `observations/${obs.id}/photo.${obs.photoMime?.includes("png") ? "png" : "jpg"}`;
  const storageRef = ref(firebaseStorage, path);
  await uploadBytes(storageRef, obs.photoBlob, {
    contentType: obs.photoMime || "image/jpeg",
  });
  return getDownloadURL(storageRef);
}

export async function syncPendingObservations(
  observations?: Observation[]
): Promise<{ uploaded: number; downloaded: number; error?: string }> {
  if (!isFirebaseConfigured()) {
    return {
      uploaded: 0,
      downloaded: 0,
      error: "Firebase not configured.",
    };
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      uploaded: 0,
      downloaded: 0,
      error: "Offline — will sync when signal returns.",
    };
  }

  try {
    await ensureAuth();
    const { firestore: fs } = getFirebase();
    const local = observations ?? (await db.observations.toArray());
    const pending = local.filter((o) => !o.synced);

    let uploaded = 0;
    const uploadedIds: string[] = [];

    for (const obs of pending) {
      const photoUrl = await uploadPhotoIfNeeded(obs);
      const payload = toRemotePayload(obs, photoUrl);
      await setDoc(doc(fs, "observations", obs.id), {
        ...payload,
        syncedAt: new Date().toISOString(),
      });
      uploadedIds.push(obs.id);
      uploaded++;
    }

    if (uploadedIds.length) {
      await markObservationsSynced(uploadedIds);
    }

    const land = await syncLandParcels();
    const downloaded = await pullRemoteObservations();

    return {
      uploaded: uploaded + land.uploaded,
      downloaded: downloaded + land.downloaded,
      error: land.error,
    };
  } catch (err) {
    return {
      uploaded: 0,
      downloaded: 0,
      error: err instanceof Error ? err.message : "Sync failed",
    };
  }
}

/** Merge cloud observations into local IndexedDB (does not overwrite pending local edits). */
export async function pullRemoteObservations(): Promise<number> {
  await ensureAuth();
  const { firestore: fs } = getFirebase();
  const snap = await getDocs(collection(fs, "observations"));
  let downloaded = 0;

  for (const docSnap of snap.docs) {
    const remote = docSnap.data() as RemoteObservation;
    if (!remote.id) remote.id = docSnap.id;

    const local = await db.observations.get(remote.id);
    if (local && !local.synced) continue;

    const next: Observation = {
      id: remote.id,
      agency: remote.agency,
      category: remote.category,
      severity: remote.severity,
      lat: remote.lat,
      lng: remote.lng,
      elevation: remote.elevation ?? null,
      accuracy: remote.accuracy ?? null,
      chainageKm: remote.chainageKm,
      chainageLabel: remote.chainageLabel,
      notes: remote.notes ?? "",
      actions: remote.actions ?? [],
      photoMime: remote.photoMime,
      photoUrl: remote.photoUrl,
      day: remote.day ?? 1,
      fieldGroupId: remote.fieldGroupId,
      observerName: remote.observerName,
      createdAt: remote.createdAt,
      updatedAt: remote.updatedAt ?? remote.createdAt,
      synced: true,
      photoBlob: local?.photoBlob,
    };

    if (!local) {
      await db.observations.add(next);
      downloaded++;
    } else if (local.updatedAt !== next.updatedAt) {
      await db.observations.put(next);
      downloaded++;
    }
  }

  return downloaded;
}

export async function syncLandParcels(): Promise<{
  uploaded: number;
  downloaded: number;
  error?: string;
}> {
  try {
    await ensureAuth();
    const { firestore: fs } = getFirebase();
    const local = await db.landParcels.toArray();
    const pending = local.filter((p) => !p.synced);

    let uploaded = 0;
    const uploadedIds: string[] = [];

    for (const parcel of pending) {
      await setDoc(doc(fs, "landParcels", parcel.id), {
        ...parcel,
        synced: true,
        syncedAt: new Date().toISOString(),
      });
      uploadedIds.push(parcel.id);
      uploaded++;
    }

    if (uploadedIds.length) {
      await markLandParcelsSynced(uploadedIds);
    }

    const downloaded = await pullRemoteLandParcels();
    return { uploaded, downloaded };
  } catch (err) {
    return {
      uploaded: 0,
      downloaded: 0,
      error: err instanceof Error ? err.message : "Land sync failed",
    };
  }
}

async function pullRemoteLandParcels(): Promise<number> {
  await ensureAuth();
  const { firestore: fs } = getFirebase();
  const snap = await getDocs(collection(fs, "landParcels"));
  let downloaded = 0;

  for (const docSnap of snap.docs) {
    const remote = docSnap.data() as LandParcel;
    if (!remote.id) remote.id = docSnap.id;

    const local = await db.landParcels.get(remote.id);
    if (local && !local.synced) continue;

    const next: LandParcel = {
      id: remote.id,
      name: remote.name,
      acquisitionStatus: remote.acquisitionStatus,
      clearanceStatus: remote.clearanceStatus,
      geometryType: remote.geometryType,
      coordinates: remote.coordinates ?? [],
      chainageFromKm: remote.chainageFromKm,
      chainageToKm: remote.chainageToKm,
      notes: remote.notes ?? "",
      createdAt: remote.createdAt,
      updatedAt: remote.updatedAt ?? remote.createdAt,
      synced: true,
    };

    if (!local) {
      await db.landParcels.add(next);
      downloaded++;
    } else if (local.updatedAt !== next.updatedAt) {
      await db.landParcels.put(next);
      downloaded++;
    }
  }

  return downloaded;
}
