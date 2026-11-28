# GRDA Western Corridor Field Recce

Offline-first Progressive Web App for the joint **GRDA · Ghana Army (48 Engineer Regiment) · RVNL** Western Corridor route reconnaissance and way-clearance operation (**1–4 December 2026**, Takoradi → Nyinahyin, ~268 km).

## Stack

- Next.js 15 (App Router) + TypeScript (strict)
- Tailwind CSS + Lucide icons
- Leaflet / react-leaflet + Turf.js
- Dexie (IndexedDB) offline persistence
- Serwist service worker (PWA)
- Optional Firebase sync
- Papa Parse CSV + GeoJSON export

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Install to home screen on Android/iOS for field use.

Production build:

```bash
npm run build
npm start
```

## Modules

| Tab | Route | Purpose |
| --- | --- | --- |
| Corridor Map | `/` | Live GPS, chainage HUD, corridor polyline, drop pin, offline tile cache |
| Field Log | `/log` | Quick-capture observations, filters, photo compression |
| 4-Day Ops | `/ops` | Itinerary, tri-service roster, pre-deployment checklist |
| Briefing | `/export` | SitRep metrics, CSV / GeoJSON / WhatsApp / print PDF |

## Offline behaviour

- All observations, itinerary, roster, and checklist live in IndexedDB via Dexie.
- Service worker precaches the app shell; map tiles cache on demand and via **Cache Map Area Offline**.
- Firebase sync is optional — set `NEXT_PUBLIC_FIREBASE_*` in `.env.local` (see `.env.example`).

## Field notes

- Grant location permission for high-accuracy GPS / chainage.
- Pre-cache tiles over hotel Wi‑Fi before entering no-coverage sectors.
- Exports work with zero connectivity from local data.
