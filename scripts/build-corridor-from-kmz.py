#!/usr/bin/env python3
"""Rebuild public/data corridor GeoJSON from the bundled KMZ files.

Usage:
  python3 scripts/build-corridor-from-kmz.py

Reads:
  public/data/kmz/Takoradi-Nyinahin.kmz
  public/data/kmz/Railway-Corridor-WesternLine1.kmz

Writes:
  public/data/corridor-layers.geojson
  public/data/corridor-centerline.geojson
  public/data/manifest.json
  src/data/corridorCenterline.json
  src/data/corridorWaypoints.json
"""

from __future__ import annotations

import json
import math
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data"
KMZ_DIR = OUT / "kmz"
SRC_DATA = ROOT / "src" / "data"


def local(tag: str) -> str:
    return tag.split("}")[-1] if "}" in tag else tag


def parse_coords(text: str | None) -> list[list[float]]:
    pts: list[list[float]] = []
    for tok in re.split(r"\s+", (text or "").strip()):
        if not tok:
            continue
        parts = tok.split(",")
        if len(parts) >= 2:
            pts.append([float(parts[0]), float(parts[1])])
    return pts


def haversine_km(a: list[float], b: list[float]) -> float:
    r = 6371.0
    lon1, lat1 = map(math.radians, a)
    lon2, lat2 = map(math.radians, b)
    dlon, dlat = lon2 - lon1, lat2 - lat1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(h)))


def line_len(coords: list[list[float]]) -> float:
    if len(coords) < 2:
        return 0.0
    return sum(haversine_km(coords[i], coords[i + 1]) for i in range(len(coords) - 1))


def dist_point_seg(p: list[float], a: list[float], b: list[float]) -> float:
    lat0 = math.radians((a[1] + b[1] + p[1]) / 3)

    def xy(c: list[float]) -> tuple[float, float]:
        return ((c[0] - a[0]) * math.cos(lat0) * 111320, (c[1] - a[1]) * 111320)

    px, py = xy(p)
    bx, by = xy(b)
    dx, dy = bx, by
    if dx * dx + dy * dy < 1e-12:
        return math.hypot(px, py)
    t = max(0.0, min(1.0, (px * dx + py * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - t * dx, py - t * dy)


def douglas_peucker(coords: list[list[float]], tol_m: float) -> list[list[float]]:
    if len(coords) < 3:
        return coords
    stack = [(0, len(coords) - 1)]
    keep = [False] * len(coords)
    keep[0] = keep[-1] = True
    while stack:
        i, j = stack.pop()
        max_d = -1.0
        idx = None
        a, b = coords[i], coords[j]
        for k in range(i + 1, j):
            d = dist_point_seg(coords[k], a, b)
            if d > max_d:
                max_d = d
                idx = k
        if max_d > tol_m and idx is not None:
            keep[idx] = True
            stack.append((i, idx))
            stack.append((idx, j))
    return [c for c, k in zip(coords, keep) if k]


def round_coords(coords: list[list[float]], nd: int = 6) -> list[list[float]]:
    return [[round(c[0], nd), round(c[1], nd)] for c in coords]


def dedupe_adjacent(coords: list[list[float]], min_m: float = 0.5) -> list[list[float]]:
    if not coords:
        return coords
    out = [coords[0]]
    for c in coords[1:]:
        if haversine_km(out[-1], c) * 1000 >= min_m:
            out.append(c)
    if out[-1] != coords[-1]:
        out.append(coords[-1])
    return out


def reverse_if_needed(coords: list[list[float]], prefer_start: list[float]) -> list[list[float]]:
    if not coords:
        return coords
    if haversine_km(coords[0], prefer_start) <= haversine_km(coords[-1], prefer_start):
        return coords
    return list(reversed(coords))


def closest_idx(coords: list[list[float]], pt: list[float]) -> int:
    return min(range(len(coords)), key=lambda i: haversine_km(coords[i], pt))


def extract_along(coords: list[list[float]], start_pt: list[float], end_pt: list[float]) -> list[list[float]]:
    i0 = closest_idx(coords, start_pt)
    i1 = closest_idx(coords, end_pt)
    lo, hi = sorted([i0, i1])
    return reverse_if_needed(coords[lo : hi + 1], start_pt)


def append_seg(centerline: list[list[float]], coords: list[list[float]], join_tol_km: float = 0.25) -> None:
    if not coords:
        return
    c = list(coords)
    if centerline:
        c = reverse_if_needed(c, centerline[-1])
        gap = haversine_km(centerline[-1], c[0])
        start_i = 1 if gap < join_tol_km else 0
    else:
        start_i = 0
    centerline.extend(c[start_i:])


def read_kml_from_kmz(path: Path) -> str:
    with zipfile.ZipFile(path) as zf:
        name = next(n for n in zf.namelist() if n.lower().endswith(".kml"))
        return zf.read(name).decode("utf-8", errors="replace")


def extract_features(kml_text: str) -> list[dict]:
    root = ET.fromstring(kml_text)
    ns = root.tag.split("}")[0][1:] if root.tag.startswith("{") else ""

    def q(t: str) -> str:
        return f"{{{ns}}}{t}" if ns else t

    features: list[dict] = []

    def walk(el: ET.Element, folder: str = "") -> None:
        tag = local(el.tag)
        if tag == "Folder":
            ne = el.find(q("name"))
            name = (ne.text or "").strip() if ne is not None else ""
            path = f"{folder}/{name}" if folder else name
            for c in list(el):
                walk(c, path)
            return
        if tag == "Document":
            ne = el.find(q("name"))
            name = (ne.text or "").strip() if ne is not None else "Document"
            for c in list(el):
                walk(c, folder or name)
            return
        if tag == "Placemark":
            ne = el.find(q("name"))
            name = (ne.text or "").strip() if ne is not None else ""
            se = el.find(q("styleUrl"))
            style = (se.text or "").strip() if se is not None else ""
            geom = None
            coords: list[list[float]] = []
            for g in ("Point", "LineString", "Polygon"):
                ge = el.find(".//" + q(g))
                if ge is not None:
                    geom = g
                    ce = ge.find(".//" + q("coordinates"))
                    coords = parse_coords(ce.text if ce is not None else "")
                    break
            features.append(
                {"folder": folder, "name": name, "style": style, "geom": geom, "coords": coords}
            )
            return
        for c in list(el):
            walk(c, folder)

    walk(root)
    return features


def first_named(feats: list[dict], name: str, geom: str | None = None, folder_substr: str | None = None):
    for f in feats:
        if f["name"] != name:
            continue
        if geom and f["geom"] != geom:
            continue
        if folder_substr and folder_substr not in f["folder"]:
            continue
        if f["coords"]:
            return f
    return None


def main() -> None:
    tak_kmz = KMZ_DIR / "Takoradi-Nyinahin.kmz"
    wes_kmz = KMZ_DIR / "Railway-Corridor-WesternLine1.kmz"
    if not tak_kmz.exists() or not wes_kmz.exists():
        raise SystemExit(f"Missing KMZ files in {KMZ_DIR}")

    print("Parsing KMZ…")
    tak = extract_features(read_kml_from_kmz(tak_kmz))
    wes = extract_features(read_kml_from_kmz(wes_kmz))

    def pt(name: str, folder: str | None = None) -> list[float]:
        for f in tak:
            if f["name"] == name and f["geom"] == "Point" and f["coords"]:
                if folder and folder not in f["folder"]:
                    continue
                return f["coords"][0]
        raise KeyError(name)

    takoradi = pt("Takoradi")
    kojokrom = pt("Kojokrom")
    manso = pt("Manso")
    huni = pt("Huni Valley")
    dunkwa = pt("Dukwa")
    awaso = pt("Awaso", "stations")
    nyinahin = first_named(tak, "Nyinahin", "Point")["coords"][0]

    western_line = first_named(tak, "Western line", "LineString")["coords"]
    align = {
        "KJK-MSO": first_named(tak, "DD KJK-MSO", "LineString", "alignments")["coords"],
        "MSO-HVL": first_named(tak, "DD MSO-HVL", "LineString", "alignments")["coords"],
        "HVL-DKW": first_named(tak, "SD HVL-DKW", "LineString", "alignments")["coords"],
        "DKW-AWA": first_named(tak, "SD DKW-AWA", "LineString", "alignments")["coords"],
    }
    gf = first_named(tak, "Greenfield Route - Awaso -Nyinahin - Eduadin Line", "LineString")["coords"]
    gf_an = extract_along(gf, awaso, nyinahin)

    tak_koj = extract_along(western_line, takoradi, kojokrom)
    hvl_dkw = reverse_if_needed(list(align["HVL-DKW"]), huni)
    fill_to_dunkwa = extract_along(western_line, hvl_dkw[-1], dunkwa)
    dkw_awa = reverse_if_needed(list(align["DKW-AWA"]), dunkwa)

    centerline: list[list[float]] = []
    segment_meta = []
    parts = [
        ("TAK-KJK", "Takoradi–Kojokrom", tak_koj),
        ("DD KJK-MSO", "Kojokrom–Manso", reverse_if_needed(list(align["KJK-MSO"]), kojokrom)),
        ("DD MSO-HVL", "Manso–Huni Valley", reverse_if_needed(list(align["MSO-HVL"]), manso)),
        ("SD HVL-DKW", "Huni Valley–near Dunkwa", hvl_dkw),
        ("WL fill", "Approach to Dunkwa", fill_to_dunkwa),
        ("SD DKW-AWA", "Dunkwa–Awaso", dkw_awa),
        ("GF AWA-NYI", "Awaso–Nyinahin (greenfield)", reverse_if_needed(list(gf_an), awaso)),
    ]
    for name, label, coords in parts:
        before = line_len(centerline)
        append_seg(centerline, coords)
        after = line_len(centerline)
        segment_meta.append(
            {
                "name": name,
                "label": label,
                "fromKm": round(before, 3),
                "toKm": round(after, 3),
                "lengthKm": round(after - before, 3),
            }
        )
        print(f"+ {name}: {after - before:.2f} km → {after:.2f}")

    centerline = dedupe_adjacent(centerline, 0.3)
    full_len = line_len(centerline)
    cl_map = round_coords(douglas_peucker(centerline, 12))
    cl_chain = round_coords(douglas_peucker(centerline, 5))
    cl_export = round_coords(douglas_peucker(centerline, 2))
    print(f"FINAL {full_len:.3f} km  map={len(cl_map)} chain={len(cl_chain)}")

    western_names = {
        "Takoradi",
        "Sekondi",
        "Kojokrom",
        "Eshiem",
        "Angu",
        "Manso",
        "Amantin",
        "Benso",
        "Esuaso",
        "Bonsawire",
        "Nsuta",
        "Tarkwa",
        "Bompieso",
        "Huni Valley",
        "Kuranti",
        "Insu",
        "Gyimakrom",
        "Opon Valley",
        "Twifu Kyebi",
        "Imbraim",
        "Buabim",
        "Mpeasem",
        "Dukwa",
        "Awaso",
        "Nyinahin",
    }
    stations = []
    seen = set()
    for f in tak:
        if f["geom"] != "Point" or not f["name"]:
            continue
        if "stations" not in f["folder"] and not (
            f["name"] == "Nyinahin" and "My Places" in f["folder"]
        ):
            continue
        key = f["name"]
        if key in seen:
            continue
        if key != "Nyinahin" and "My Places" in f["folder"]:
            continue
        seen.add(key)
        lon, lat = f["coords"][0]
        best_i = closest_idx(centerline, [lon, lat])
        ch_km = line_len(centerline[: best_i + 1])
        dist_m = haversine_km(centerline[best_i], [lon, lat]) * 1000
        on_corridor = key in western_names
        stations.append(
            {
                "type": "Feature",
                "properties": {
                    "layer": "stations",
                    "name": key,
                    "onCorridor": on_corridor,
                    "chainageKm": round(ch_km, 3) if on_corridor and dist_m < 5000 else None,
                    "distToAlignmentM": round(dist_m, 1),
                    "source": "Takoradi-Nyinahin.kmz",
                },
                "geometry": {"type": "Point", "coordinates": [round(lon, 6), round(lat, 6)]},
            }
        )

    def fmt_ch(km: float) -> str:
        return f"KM {int(km)}+{int(round((km % 1) * 1000)):03d}"

    wp = []
    for s in stations:
        p = s["properties"]
        if not p["onCorridor"] or p["chainageKm"] is None:
            continue
        lon, lat = s["geometry"]["coordinates"]
        name = (
            "Dunkwa-on-Offin"
            if p["name"] == "Dukwa"
            else ("Takoradi Port" if p["name"] == "Takoradi" else p["name"])
        )
        wp.append(
            {
                "id": f"wp-{p['name'].lower().replace(' ', '-')}",
                "name": name,
                "chainageKm": p["chainageKm"],
                "chainageLabel": fmt_ch(p["chainageKm"]),
                "lat": lat,
                "lng": lon,
                "description": f"From KMZ station '{p['name']}' on surveyed Western Corridor alignment.",
            }
        )
    wp.sort(key=lambda w: w["chainageKm"])

    # Lightweight companion layers for map toggles
    row_feats = []
    for name in ("ROW01", "ROW02", "ROW03"):
        f = first_named(tak, name, "LineString", "Westline/ROW")
        if not f:
            continue
        simplified = round_coords(douglas_peucker(dedupe_adjacent(f["coords"], 1), 40))
        row_feats.append(
            {
                "type": "Feature",
                "properties": {
                    "layer": "row",
                    "name": name,
                    "lengthKm": round(line_len(f["coords"]), 2),
                    "source": "Takoradi-Nyinahin.kmz",
                },
                "geometry": {"type": "LineString", "coordinates": simplified},
            }
        )

    buffers = []
    for f in wes:
        if "30mbuffer" in f["folder"] and f["geom"] == "Polygon" and len(f["coords"]) > 100:
            simplified = round_coords(douglas_peucker(f["coords"], 25))
            if simplified[0] != simplified[-1]:
                simplified.append(simplified[0])
            buffers.append(
                {
                    "type": "Feature",
                    "properties": {
                        "layer": "buffer30m",
                        "name": "30m buffer Huni–Awaso",
                        "source": "Railway-Corridor-WesternLine1.kmz",
                    },
                    "geometry": {"type": "Polygon", "coordinates": [simplified]},
                }
            )

    survey = []
    seen_bb = set()
    for feats, srcname in ((tak, "Takoradi-Nyinahin.kmz"), (wes, "Railway-Corridor-WesternLine1.kmz")):
        for f in feats:
            if "SURVEYED BOUNDARY" not in f["folder"] or f["geom"] != "Polygon" or len(f["coords"]) < 3:
                continue
            simplified = round_coords(douglas_peucker(f["coords"], 8))
            if simplified[0] != simplified[-1]:
                simplified.append(simplified[0])
            key = (len(simplified), round(simplified[0][0], 4), round(simplified[0][1], 4))
            if key in seen_bb:
                continue
            seen_bb.add(key)
            survey.append(
                {
                    "type": "Feature",
                    "properties": {
                        "layer": "surveyed_boundary",
                        "name": f["name"] or "Surveyed boundary",
                        "source": srcname,
                    },
                    "geometry": {"type": "Polygon", "coordinates": [simplified]},
                }
            )

    design = []
    for f in tak:
        if "/Lines/0" not in f["folder"] or f["geom"] != "LineString":
            continue
        L = line_len(f["coords"])
        if L < 0.2:
            continue
        simplified = round_coords(douglas_peucker(f["coords"], 8))
        if len(simplified) < 2:
            continue
        design.append(
            {
                "type": "Feature",
                "properties": {
                    "layer": "design_detail",
                    "name": f["name"] or "Design line",
                    "style": f["style"],
                    "lengthKm": round(L, 3),
                    "source": "Takoradi-Nyinahin.kmz",
                },
                "geometry": {"type": "LineString", "coordinates": simplified},
            }
        )

    chainage_labels = []
    seen_lbl = set()
    for feats, srcname in ((tak, "Takoradi-Nyinahin.kmz"), (wes, "Railway-Corridor-WesternLine1.kmz")):
        for f in feats:
            if "/Text/0" not in f["folder"] or f["geom"] != "Point":
                continue
            name = f["name"]
            if not re.match(r"^\d+\+\d+$", name or ""):
                continue
            lon, lat = f["coords"][0]
            key = (name, round(lon, 4), round(lat, 4))
            if key in seen_lbl:
                continue
            seen_lbl.add(key)
            km = int(name.split("+")[0]) + int(name.split("+")[1]) / 1000
            chainage_labels.append(
                {
                    "type": "Feature",
                    "properties": {
                        "layer": "chainage_labels",
                        "name": name,
                        "chainageKm": km,
                        "source": srcname,
                    },
                    "geometry": {"type": "Point", "coordinates": [round(lon, 6), round(lat, 6)]},
                }
            )

    other = []
    for name, layer in [
        ("Prestea spur", "spur"),
        ("Dunkwa-Awaso Spur", "spur"),
        ("Western line", "reference"),
        ("Greenfield Route - Awaso -Nyinahin - Eduadin Line", "greenfield_full"),
        ("SD DKW-OBU", "branch"),
        ("FD OBU-EDU", "branch"),
        ("FD EDU-KAA", "branch"),
        ("DD KAA-KUM", "branch"),
    ]:
        f = first_named(tak, name, "LineString")
        if not f:
            continue
        simplified = round_coords(douglas_peucker(f["coords"], 20 if len(f["coords"]) > 500 else 8))
        other.append(
            {
                "type": "Feature",
                "properties": {
                    "layer": layer,
                    "name": name,
                    "lengthKm": round(line_len(f["coords"]), 2),
                    "source": "Takoradi-Nyinahin.kmz",
                },
                "geometry": {"type": "LineString", "coordinates": simplified},
            }
        )

    layers_fc = {
        "type": "FeatureCollection",
        "properties": {
            "name": "GRDA Western Corridor — Takoradi–Nyinahin",
            "sourceKmz": ["Takoradi-Nyinahin.kmz", "Railway-Corridor-WesternLine1.kmz"],
            "centerlineLengthKm": round(full_len, 3),
        },
        "features": [
            {
                "type": "Feature",
                "properties": {
                    "layer": "corridor",
                    "name": "Takoradi–Nyinahin centerline",
                    "lengthKm": round(full_len, 3),
                    "source": "KMZ alignments + greenfield",
                },
                "geometry": {"type": "LineString", "coordinates": cl_map},
            },
            *stations,
            *row_feats,
            *buffers,
            *survey,
            *other,
            *design,
            *chainage_labels,
        ],
    }

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "corridor-layers.geojson").write_text(json.dumps(layers_fc, separators=(",", ":")))
    (OUT / "corridor-centerline.geojson").write_text(
        json.dumps(
            {
                "type": "FeatureCollection",
                "properties": {
                    "name": "Takoradi–Nyinahin centerline",
                    "lengthKm": round(full_len, 3),
                    "segments": segment_meta,
                },
                "features": [
                    {
                        "type": "Feature",
                        "properties": {
                            "layer": "corridor",
                            "name": "Takoradi–Nyinahin centerline",
                            "lengthKm": round(full_len, 3),
                        },
                        "geometry": {"type": "LineString", "coordinates": cl_export},
                    }
                ],
            },
            separators=(",", ":"),
        )
    )
    (SRC_DATA / "corridorCenterline.json").write_text(
        json.dumps(
            {
                "type": "Feature",
                "properties": {
                    "name": "Takoradi–Nyinahin centerline",
                    "lengthKm": round(full_len, 3),
                    "segments": segment_meta,
                    "source": "KMZ",
                },
                "geometry": {"type": "LineString", "coordinates": cl_chain},
            },
            separators=(",", ":"),
        )
    )
    (SRC_DATA / "corridorWaypoints.json").write_text(json.dumps(wp, indent=2))
    (OUT / "manifest.json").write_text(
        json.dumps(
            {
                "centerlineLengthKm": round(full_len, 3),
                "segments": segment_meta,
                "files": {
                    "layers": "/data/corridor-layers.geojson",
                    "centerline": "/data/corridor-centerline.geojson",
                    "kmzWestern": "/data/kmz/Railway-Corridor-WesternLine1.kmz",
                    "kmzTakoradiNyinahin": "/data/kmz/Takoradi-Nyinahin.kmz",
                },
            },
            indent=2,
        )
    )
    print("Done.")


if __name__ == "__main__":
    main()
