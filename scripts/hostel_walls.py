"""Draw a boundary wall round every hostel: python3 scripts/hostel_walls.py

Each wall is the hostel's own block, pushed out from the building and kept
clear of roads. Openings face the hostel's entrance and places inside. Writes
src/mini/walk/hostelWalls.json (rings and gates, scene grid metres)."""
import json, math, os, re
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
load = lambda p: json.load(open(os.path.join(ROOT, p)))
scene, fit, places = load("public/data/mini/scene.json"), load("src/mini/footprints.json"), load("src/mini/walk/directory.json")
HALF = [8, 7, 6, 5, 4, 3, 2.3]
poly = lambda r: Polygon(list(zip(r[::2], r[1::2]))).buffer(0)
gone = set(fit["drop"])
blocks = [poly(fit["replace"].get(str(k), b["r"])) for k, b in enumerate(scene["buildings"]) if k not in gone] + [poly(a["r"]) for a in fit["add"]]
roads = unary_union([LineString(list(zip(e["p"][::2], e["p"][1::2]))).buffer(HALF[e["c"]] + 2.6) for e in scene["roads"] if not e["t"] and len(e["p"]) > 3])
sites = []
for d in places:
    if d["group"] != "Hostels" or "outline" not in d or re.search("maintenance|Islamic", d["name"]):
        continue
    q = poly(d["outline"]); q = unary_union([q] + [b for b in blocks if b.intersection(q).area > 0.3 * b.area])
    sites.append((d["name"], q.minimum_rotated_rectangle.buffer(5, join_style=2), d))
out, taken = [], Polygon()
for name, box, d in sites:
    yard = box.difference(roads).difference(taken)
    yard = max(getattr(yard, "geoms", [yard]), key=lambda p: p.area).buffer(0)
    taken = unary_union([taken, yard.buffer(0.3, join_style=2)])
    ring = LineString(yard.exterior.coords)
    # The gate opens toward a road, clear of the building and of corners, as
    # near as possible to the mapped entrance.
    spots = [ring.interpolate(t) for t in np.arange(0, ring.length, 1.5)]
    solid = unary_union([b for b in blocks if b.distance(yard) < 12])
    fits = [p for p in spots if p.distance(roads) < 9 and p.distance(solid) > 4.2 and min(p.distance(Point(c)) for c in yard.simplify(0.4).exterior.coords) > 4]
    gates = [min(fits or spots, key=lambda p: p.distance(Point(d["view"])))]
    out.append(dict(name=name, ring=[round(float(v), 1) for p in yard.simplify(0.4).exterior.coords for v in p], gates=[[round(p.x, 1), round(p.y, 1)] for p in gates]))
json.dump(out, open(os.path.join(ROOT, "src/mini/walk/hostelWalls.json"), "w"), separators=(",", ":"))
print(len(out), [o["name"][:30] for o in out])
