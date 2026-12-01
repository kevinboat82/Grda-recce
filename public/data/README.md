# Corridor GIS assets (offline-first)

Bundled from:

- `kmz/Takoradi-Nyinahin.kmz`
- `kmz/Railway-Corridor-WesternLine1.kmz`

| File | Purpose |
|------|---------|
| `corridor-layers.geojson` | Map layers (centerline, stations, ROW, buffer, design, labels) |
| `corridor-centerline.geojson` | Higher-res centerline for QGIS |
| `manifest.json` | Length, segments, file index |

The PWA caches `/data/*` via CacheFirst. Tap **Cache KMZ + Map Offline** on the map before field departure.
