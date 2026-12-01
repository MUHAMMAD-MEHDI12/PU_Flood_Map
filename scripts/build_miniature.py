"""Scene data for the 3D miniature of PU (public/data/mini/).

    python3 scripts/build_miniature.py <Lahore portal traffic tiles dir: public/data/traffic> <osm_water.geojsonseq>

Everything is laid out on the flood model's own grid (Web-Mercator zoom 15, ~4.07 m),
so the flood water drawn from the model frames lines up exactly with the ground.
Local metres: x east, y north, origin at the grid's top-left corner.

  ground.webp   stylised ground at 2 cells per model cell (~2 m): land cover colours,
                roads with markings, water; transparent outside PU
  height.webp   ground height at half resolution, grey value = decimetres above the lowest point
  scene.json    buildings (with display heights: ASSUMED from footprint size), trees,
                road graph for traffic (OpenStreetMap, one-way kept), bird spots
"""
import gzip, json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import shape, Point, Polygon
from shapely.prepared import prep

TRAFFIC, OSMWATER = sys.argv[1], sys.argv[2]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "public/data/mini")
os.makedirs(OUT, exist_ok=True)
random.seed(7)

g = json.load(open(os.path.join(ROOT, "model/grid.json")))
nx, ny, Z, px0, py0 = g["nx"], g["ny"], g["z"], g["px0"], g["py0"]
W = 256 * 2 ** Z
lat_c = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (py0 + ny / 2) / W))))
dx = 40075016.686 * math.cos(math.radians(lat_c)) / W  # metres per cell (true scale at the centre)
lon2px = lambda lon: (lon + 180) / 360 * W - px0
lat2px = lambda lat: (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * W - py0
# local metres: x east, y north (y = -row)
to_xy = lambda lon, lat: (lon2px(lon) * dx, -lat2px(lat) * dx)

ld = lambda n, t: np.frombuffer(gzip.open(os.path.join(ROOT, f"model/{n}.bin.gz")).read(), t).reshape(ny, nx)
ground, lc, pu = ld("ground", np.float32), ld("landcover", np.uint8), ld("pu", np.uint8)
pu_poly = shape(json.load(open(os.path.join(ROOT, "public/data/pu_boundary.geojson")))["features"][0]["geometry"])
pu_xy = Polygon([to_xy(*c) for c in pu_poly.exterior.coords])
pu_prep = prep(pu_xy)

# ---- height map: half resolution (~8 m), 10 cm steps, 8-bit (small to download) ----
zmin = float(np.nanmin(ground))
hcm = np.clip(np.round((ground - zmin) * 100), 0, 65535)
hh, ww = (ny // 2) * 2, (nx // 2) * 2
half = hcm[:hh, :ww].reshape(ny // 2, 2, nx // 2, 2).mean(axis=(1, 3))
Image.fromarray(np.clip(np.round(half / 10), 0, 255).astype(np.uint8), "L").save(os.path.join(OUT, "height.webp"), "WEBP", lossless=True)

# ---- ground texture (2 px per cell) ----
S = 2
TW, TH = nx * S, ny * S
pal = {  # stylised, miniature-like colours (display only)
    10: (88, 150, 70), 20: (126, 170, 88), 30: (138, 190, 92), 40: (158, 182, 96), 50: (205, 198, 182),
    60: (214, 196, 156), 80: (58, 138, 160), 90: (110, 160, 120), 95: (90, 140, 100), 100: (200, 200, 190),
}
base = np.zeros((ny, nx, 3), np.uint8)
for code, col in pal.items():
    base[lc == code] = col
base[(lc == 0)] = pal[50]
img = Image.fromarray(base).resize((TW, TH), Image.NEAREST)
arr = np.asarray(img).astype(np.int16)
# a little texture so it doesn't look flat (display only)
rng = np.random.default_rng(3)
noise = rng.integers(-9, 10, size=(TH // 2, TW // 2, 1))
noise = np.repeat(np.repeat(noise, 2, 0), 2, 1)[:TH, :TW]
arr = np.clip(arr + noise, 0, 255).astype(np.uint8)
img = Image.fromarray(arr).filter(ImageFilter.SMOOTH)
draw = ImageDraw.Draw(img)

# roads from the traffic network (OpenStreetMap)
idx = json.load(open(os.path.join(TRAFFIC, "index.json")))
edges = []
for k in idx["tiles"]:
    for e in json.load(open(os.path.join(TRAFFIC, "14", f"{k}.json")))["e"]:
        ax, ay, bx, by, cls, ow, lvl, lanes, tun, inner = e
        pts = [(ax / 1e6, ay / 1e6)]
        x, y = ax, ay
        for i in range(0, len(inner), 2):
            x += inner[i]; y += inner[i + 1]
            pts.append((x / 1e6, y / 1e6))
        pts.append((bx / 1e6, by / 1e6))
        xy = [to_xy(*p) for p in pts]
        mid = xy[len(xy) // 2]
        if not pu_xy.buffer(60).contains(Point(mid)):
            continue
        edges.append({"a": f"{ax},{ay}", "b": f"{bx},{by}", "c": cls, "o": ow, "l": lvl, "n": lanes, "t": tun, "p": [round(v, 1) for p in xy for v in p]})
print("road edges", len(edges))
WIDTH = {0: 16, 1: 14, 2: 12, 3: 10, 4: 8, 5: 6, 6: 4.5}
to_px = lambda x, y: (x / dx * S, -y / dx * S)
# the Lahore Branch Canal and drains (OpenStreetMap lines; widths assumed: canal 18 m, drains 3 m)
from shapely.geometry import LineString, mapping
from shapely.ops import unary_union
waters = []
for line in open(OSMWATER, encoding="utf8"):
    line = line.strip().lstrip("\x1e")
    if not line:
        continue
    f = json.loads(line)
    ww = f["properties"].get("waterway")
    if ww not in ("canal", "drain", "ditch", "river", "stream"):
        continue
    gm = shape(f["geometry"])
    lines = [gm] if gm.geom_type == "LineString" else list(getattr(gm, "geoms", []))
    for ln in lines:
        if ln.geom_type != "LineString":
            continue
        xy = LineString([to_xy(*c) for c in ln.coords])
        if not xy.intersects(pu_xy.buffer(30)):
            continue
        waters.append(xy.buffer(9 if ww in ("canal", "river") else 1.5, cap_style=2).intersection(pu_xy))
water_poly = unary_union([w for w in waters if not w.is_empty]) if waters else None
water_rings = []
if water_poly is not None and not water_poly.is_empty:
    geoms = [water_poly] if water_poly.geom_type == "Polygon" else list(water_poly.geoms)
    for wp in geoms:
        wp = wp.simplify(0.8)
        if wp.area < 4:
            continue
        # canal banks: a strip of darker grass (display only)
        bank = [to_px(x, y) for x, y in wp.buffer(4).exterior.coords]
        draw.polygon(bank, fill=(98, 150, 74))
    for wp in geoms:
        wp = wp.simplify(0.8)
        if wp.area < 4:
            continue
        draw.polygon([to_px(x, y) for x, y in wp.exterior.coords], fill=(52, 128, 150))
        water_rings.append([round(v, 1) for p in list(wp.exterior.coords)[:-1] for v in p])
print("water polygons", len(water_rings))

for case in (True, False):
    for e in sorted(edges, key=lambda e: -e["c"]):
        p = e["p"]
        pts = [to_px(p[i], p[i + 1]) for i in range(0, len(p), 2)]
        w = WIDTH[e["c"]] / dx * S * (1 + 0.25 * min(e["n"], 4) / 4)
        if case:
            draw.line(pts, fill=(176, 170, 160), width=max(2, int(round(w + 2.5))), joint="curve")
        else:
            draw.line(pts, fill=(92, 96, 104) if e["c"] <= 4 else (120, 122, 128), width=max(1, int(round(w))), joint="curve")
# centre dashes on the main roads
for e in edges:
    if e["c"] > 3 or e["o"]:
        continue
    p = e["p"]
    pts = [to_px(p[i], p[i + 1]) for i in range(0, len(p), 2)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0)
        n = int(L // 8)
        for k in range(n):
            if k % 2:
                continue
            t0, t1 = k * 8 / L, min(1, (k * 8 + 4) / L)
            draw.line([(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0), (x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1)], fill=(240, 236, 220), width=1)
rgba = np.dstack([np.asarray(img), np.zeros((TH, TW), np.uint8)])
mask = np.repeat(np.repeat(pu, S, 0), S, 1)
rgba[..., 3] = mask * 255
Image.fromarray(rgba, "RGBA").save(os.path.join(OUT, "ground.webp"), "WEBP", quality=82, method=6)

# ---- buildings: footprints in PU, display heights ASSUMED from footprint area ----
bld = json.load(open(os.path.join(ROOT, "data/layers/buildings.geojson")))
buildings = []
for f in bld["features"]:
    gm = shape(f["geometry"])
    polys = [gm] if gm.geom_type == "Polygon" else list(gm.geoms)
    for poly in polys:
        if poly.area <= 0:
            continue
        ring = [to_xy(*c) for c in poly.exterior.coords][:-1]
        pxy = Polygon(ring)
        if pxy.area < 12:
            continue
        a = pxy.area
        if a < 80: h = 3.5 + random.random() * 2
        elif a < 400: h = 6 + random.random() * 4
        elif a < 2000: h = 9 + random.random() * 6
        else: h = 13 + random.random() * 8
        c = (f["properties"].get("c", int(random.random() * 5))) % 5
        buildings.append({"r": [round(v, 1) for p in ring for v in p], "h": round(h, 1), "c": c})
print("buildings", len(buildings))

# ---- trees: crown centre, radius, base, top, colour ----
tr = json.load(open(os.path.join(ROOT, "data/layers/trees.geojson")))
trees = []
for f in tr["features"]:
    p = f["properties"]
    if p.get("p") != "c":
        continue
    gm = shape(f["geometry"])
    c = gm.centroid
    x, y = to_xy(c.x, c.y)
    gxy = Polygon([to_xy(*q) for q in (gm.exterior.coords if gm.geom_type == "Polygon" else max(gm.geoms, key=lambda q: q.area).exterior.coords)])
    r = max(1.2, math.sqrt(gxy.area / math.pi))
    trees.append([round(x, 1), round(y, 1), round(r, 1), p.get("b", 2), p.get("t", 8), p.get("g", 0)])
print("trees", len(trees))

# ---- bird spots: open grass inside PU, away from buildings ----
grass = (lc == 30) & (pu == 1)
spots = []
ys, xs = np.nonzero(grass[::12, ::12])
cand = list(zip(xs * 12, ys * 12))
random.shuffle(cand)
for i, j in cand:
    if len(spots) >= 24:
        break
    x, y = (i + 0.5) * dx, -(j + 0.5) * dx
    if all(math.hypot(x - a, y - b) > 250 for a, b in spots):
        spots.append((round(x, 1), round(y, 1)))
print("bird spots", len(spots))

json.dump({
    "grid": {"nx": nx, "ny": ny, "dx": dx, "texture_scale": S, "zmin": zmin, "zrange_cm": int(hcm.max())},
    "pu": [round(v, 1) for p in list(pu_xy.exterior.coords)[:-1] for v in p],
    "buildings": buildings, "trees": trees, "roads": edges, "birds": spots, "water": water_rings,
    "notes": {
        "buildings": "Overture footprints; heights ASSUMED from footprint size, display only (the flood model uses 3 m blocks)",
        "trees": "positions from WorldCover tree cover and OSM; sizes assumed",
        "roads": "OpenStreetMap drivable roads (one-way, bridges and tunnels kept)",
        "ground": "ESA WorldCover classes in a stylised palette (display only)",
        "water": "Lahore Branch Canal and drains from OpenStreetMap lines; widths assumed (canal 18 m, drains 3 m); not in the flood model",
    },
}, open(os.path.join(OUT, "scene.json"), "w"), separators=(",", ":"))
for f in os.listdir(OUT):
    print(f, round(os.path.getsize(os.path.join(OUT, f)) / 1e6, 2), "MB")
