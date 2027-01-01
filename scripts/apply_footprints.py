"""Fit the campus buildings to the digitised GeoPackage footprints.

    python3 scripts/apply_footprints.py <folder with poligon.gpkg and ROADS.gpkg>

Labelled polygons are buildings or places. Unlabelled ones are paths and green
areas, so those inside a building become open courtyards. Writes
src/mini/footprints.json, applied on top of scene.json when the site loads.
Needs geopandas. Coordinates are the scene grid (metres east, metres north).
"""
import json, math, os, re, sys
import geopandas as gpd, numpy as np
from shapely.affinity import translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import split, transform, unary_union

SRC = sys.argv[1]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W, PX, PY, DX = 256 * 2**15, 5924579, 3419910, 4.0735557724092715
STOREYS = {'Department Of Chemistry': 7.8, 'Institute of Chemical': 7.4, 'Hailey College': 11.4, 'CEES': 7.8, 'Economics': 8.2, 'History Building': 8.2}
HALF = [8, 7, 6, 5, 4, 3, 2.3]


def grid(lon, lat, z=None):
    lon, lat = np.asarray(lon), np.radians(np.asarray(lat))
    return ((lon + 180) / 360 * W - PX) * DX, -((1 - np.log(np.tan(lat) + 1 / np.cos(lat)) / math.pi) / 2 * W - PY) * DX


g = gpd.read_file(os.path.join(SRC, "poligon.gpkg")).to_crs(4326)
# The same empirical shift as the earlier import (see GEODATA.md).
polys = [(i, n.strip() if isinstance(n, str) else "", translate(transform(grid, q), -17.88, -4.74).buffer(0))
         for i, (n, q) in enumerate(zip(g["NAME"], g.geometry)) if q is not None and not q.is_empty]
scene = json.load(open(os.path.join(ROOT, "public/data/mini/scene.json")))
rings = [Polygon(list(zip(b["r"][::2], b["r"][1::2]))).buffer(0) for b in scene["buildings"]]
roads = [(k, e, LineString(list(zip(e["p"][::2], e["p"][1::2])))) for k, e in enumerate(scene["roads"]) if not e["t"] and len(e["p"]) >= 4]

# Shells with hand-made fronts keep their outline, because details hang on their walls.
halls = {1496, 1504, 1483, 1502, 1470, 1523, 1524, 1477, 1657, 1633, 1538, 1537, 1646, 1588, 1642, 1590, 1586, 1625, 1631, 1612, 1549, 881, 1039, 1603, 1617, 905, 1550, 1551, 1431, 1437}
custom = halls | {1313, 1510, 1380, 1317, 1341, 1316, 1340, 1371, 1442, 1367, 1315, 1319, 1713, 1708, 737, 698, 1556, 1396, 1445, 1447, 1448, 1449, 1472, 1333, 498, 638, 1425, 861, 869, 290, 581, 1378}
NOT = re.compile(r"park|road|track|underpass|gate|check|garden|fish|graveyard|club|ground|canal|stop|filter|copy|quaid|transport|shopping|seating|court\b|court\.|corridor|ggh|colony|canteen|hostel|hall|centre|^mosque$|swimming|statistical|cafe|market|bar\.b|dhaba|complex|^jamia|incubation", re.I)
KEEP = re.compile(r"al raazi|examination centre$|south asian|pakistan study|cancer research|undergraduate|mountain|coal|clinical|facilitation|compter|sohail|e-rozgaar|radiology", re.I)


def parts(shape):
    """Simple rings only: a shape with a courtyard is cut through the courtyard."""
    out = []
    for p in getattr(shape, "geoms", [shape]):
        if p.geom_type != "Polygon" or p.area < 14:
            continue
        if not p.interiors:
            out.append(p)
            continue
        c = Polygon(p.interiors[0]).centroid
        q = np.array(p.minimum_rotated_rectangle.exterior.coords)
        d = (q[1] - q[0]) / (np.hypot(*(q[1] - q[0])) or 1)
        out += [r for s in split(p, LineString([(c.x - d[0] * 900, c.y - d[1] * 900), (c.x + d[0] * 900, c.y + d[1] * 900)])).geoms for r in parts(s)]
    return out


drop, added = set(), []
green = [q for _, n, q in polys if not n and q.area > 45]
accepted, courts = [], []
for i, n, q in polys:
    if not n or (NOT.search(n) and not KEEP.search(n)) or not 60 < q.area < 9500:
        continue
    near = [k for k, r in enumerate(rings) if r.intersects(q) and r.intersection(q).area > 12]
    if any(k in custom and rings[k].intersection(q).area > 0.3 * min(q.area, rings[k].area) for k in near):
        continue
    cover = unary_union([rings[k] for k in near]).intersection(q).area if near else 0
    if cover < 0.35 * q.area:
        continue  # a site or compound, not one building
    if len(near) == 1 and rings[near[0]].intersection(q).area / rings[near[0]].union(q).area > 0.84 and near[0] not in (1453, 1454):
        continue  # already matches
    court = [c for c in green if c.intersection(q).area > 0.6 * c.area and c.area < 0.6 * q.area]
    shape = q.difference(unary_union(court)) if court else q
    if n == 'CEES':  # the polygon includes the approach path in front of the building
        e, o, a, b = 3797.4, -1786.9, 0.79, -0.613
        shape = shape.intersection(Polygon([(e + a * v + b * u, o + b * v - a * u) for u, v in ((-90, -0.3), (90, -0.3), (90, -190), (-90, -190))]))
    accepted.append((n, q, shape, near))
    courts += court

# Courtyards seen on the satellite view but not digitised.
yards = {
    "Institute of Chemical": [(4723, -1268), (4738, -1262), (4758, -1271), (4763, -1282), (4741, -1307), (4717, -1287)],
    "Department Of Chemistry": [(4816, -1254), (4826, -1249), (4838, -1266), (4823, -1284), (4808, -1272)],
    "Hailey College": [(4537, -1754), (4551, -1766), (4539, -1781), (4525, -1769)],
}
union = unary_union([a[1] for a in accepted])
for n, q, shape, near in accepted:
    for key, yard in yards.items():
        if n.startswith(key):
            shape = shape.difference(Polygon(yard))
    b = scene["buildings"][max(near, key=lambda k: rings[k].intersection(q).area)]
    for p in parts(shape):
        added.append([p, next((h for key, h in STOREYS.items() if n.startswith(key)), b["h"]), 1 if any(n.startswith(k) for k in STOREYS) else b["c"], n])
for k, r in enumerate(rings):
    if k not in custom and r.intersection(union).area > 0.5 * r.area:
        drop.add(k)


def strip(ring, wall, depth):
    """One straight wing behind an existing front wall, listed first."""
    a, b = np.array(ring[wall]), np.array(ring[(wall + 1) % len(ring)])
    d = (b - a) / np.hypot(*(b - a))
    inward = np.array([d[1], -d[0]]) * depth
    return [a, b, b + inward, a + inward]


replace = {}
pts = lambda k: list(zip(scene["buildings"][k]["r"][::2], scene["buildings"][k]["r"][1::2]))
# Department avenue and Geography: the front wings keep their doors and signs.
for k, wall, depth in ((1453, 22, 12.3), (1454, 0, 9.2)):
    drop.discard(k)
    s = strip(pts(k), wall, depth)
    replace[k] = s
    wing = Polygon(s)
    added = [[p, h, c, n] for shape, h, c, n in added for p in parts(shape.difference(wing.buffer(0.3)))]

# Nothing stands in a car park, and small unlabelled sheds leave the academic core.
lots = unary_union([q for _, n, q in polys if re.search("parking", n, re.I)])
named = unary_union([q for _, n, q in polys if n and q.area < 12000])
core = box(4680, -1560, 5110, -980)
for k, r in enumerate(rings):
    if k in custom or k in replace:
        continue
    if r.intersection(lots).area > 0.4 * r.area:
        drop.add(k)
    if core.contains(r) and r.area < 420 and r.intersection(named).area < 0.3 * r.area and k not in (1463, 1464, 1465):
        drop.add(k)

drop |= {k for k, r in enumerate(rings) if k not in custom and core.contains(r) and Point(4940, -1022).distance(r) < 12}
# Electrical Engineering: room for the mapped drive in front of the entrance.
ee = (4697.0, -1407.0, -0.777, 0.629)
far = Polygon([(ee[0] + ee[2] * v - ee[3] * u, ee[1] + ee[3] * v + ee[2] * u) for u, v in ((-60, -3), (60, -3), (60, -140), (-60, -140))])
replace[1378] = list(rings[1378].intersection(far).simplify(0.2).exterior.coords)[:-1]
# Covered corridors, along the strips between the digitised courtyards.
corridors = {
    "geology": [(4994.7, -1174.6), (5044.0, -1213.9)], "physics": [(4970.8, -1204.5), (5055.0, -1271.7)],
    "archaeology": [(5006.0, -1141.0), (5068.2, -1186.4)], "spine": [(4950.5, -1230.0), (5014.5, -1149.8)],
    "maths": [(4948.0, -1234.2), (5036.0, -1299.5)], "arabic": [(5006.5, -1137.0), (5045.5, -1087.5)],
    "economics": [(4956.0, -1113.0), (4988.0, -1139.0)],
}
tubes = {k: LineString(v).buffer(2.2, cap_style=2) for k, v in corridors.items()}
drop |= {1750}  # the covered stand, modelled in walk/sports.js
drop |= {1455, 1456, 1457, 1458}
DEPT = re.compile(r"arab|archaeo|oriental|physics|geolog|geograph|information man|mathem|gemston|history|economics|compter", re.I)
wings = [(p, h) for p, h, c, n in added if DEPT.search(n)] + [(Polygon(replace[1454]), 10.8)]
bridges = []
for key, (a, b) in corridors.items():
    line, L = LineString([a, b]), math.dist(a, b)
    d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    spans = []
    for w, h in wings:
        if w.distance(line) > 3.4:
            continue
        t = [(x - a[0]) * d[0] + (y - a[1]) * d[1] for x, y in w.exterior.coords]
        lo, hi = max(0, min(t)), min(L, max(t))
        if 3 < hi - lo and max(t) - min(t) < 17:
            spans.append([lo, hi, min(h, 10.8)])
    spans.sort()
    for q in spans:
        if bridges and bridges[-1]["k"] == key and q[0] < bridges[-1]["to"]:
            bridges[-1]["to"] = round(max(bridges[-1]["to"], q[1]), 2)
        else:
            bridges.append(dict(k=key, **{"from": round(q[0], 2), "to": round(q[1], 2)}, h=q[2]))
cutter = unary_union(list(tubes.values()))
geo = parts(Polygon(replace[1454]).difference(cutter))
geo.sort(key=lambda p: -p.area)
replace[1454] = list(geo[0].exterior.coords)[:-1]
added = [[p, h, c, n] for shape, h, c, n in added for p in parts(shape.difference(cutter) if DEPT.search(n) else shape)] + [[p, 17.8, 0, "Institute of Geography wing"] for p in geo[1:]]
# Chemical Engineering: the strip beside the lane is its forecourt (gate block,
# canopy and bike shed), so the two-storey range starts 12.5 m behind the railings.
ICET, IA, IN = (4754.8, -1356.1), (0.769, -0.639), (-0.639, -0.769)
yard = Polygon([(ICET[0] + IA[0] * u + IN[0] * v, ICET[1] + IA[1] * u + IN[1] * v) for u, v in ((-56, 6), (53, 6), (53, -12.5), (-56, -12.5))])
added = [[p, h, c, n] for shape, h, c, n in added for p in parts(shape.difference(yard) if "Chemical Eng" in n else shape)]
hostel = next(q for i, n, q in polys if i == 761)
# STC: open the covered walk (6.2 m) along the south-east side of the block.
# Only two corners move, so the wall numbers used by the shop fronts stay valid.
stc = scene["buildings"][1510]["r"]
stc = list(zip(stc[::2], stc[1::2]))
for i in (2, 3):
    stc[i] = (round(stc[i][0] - 0.7934 * 6.2, 2), round(stc[i][1] + 0.6085 * 6.2, 2))
replace[1510] = stc
# Every digitised car park, as a centre, a long axis and a size.
parks = []
for i, n, q in polys:
    if re.search("parking", n, re.I) and i not in (269, 244, 243, 476):
        c = np.array(q.minimum_rotated_rectangle.exterior.coords)
        e1, e2 = c[1] - c[0], c[2] - c[1]
        if np.hypot(*e1) < np.hypot(*e2):
            e1, e2 = e2, e1
        l, w = np.hypot(*e1), np.hypot(*e2)
        m = q.representative_point() if q.area < 0.6 * l * w else q.centroid
        k = min(1, q.area / (l * w) + 0.12)
        parks.append([round(float(v), 2) for v in (m.x, m.y, e1[0] / l, e1[1] / l, l * k, w * k)] + [n])
# Keep every wall clear of the carriageway and its kerb.
def clear(shape, margin=0.9):
    cut = [l.buffer(HALF[e["c"]] + margin, cap_style=2, join_style=2) for _, e, l in roads if l.distance(shape) < HALF[e["c"]] + margin]
    return shape.difference(unary_union(cut)) if cut else shape
narrow = {}
for k, r in enumerate(rings):
    if k in drop:
        continue
    if k in custom or k in replace:
        q = Polygon(replace[k]) if k in replace else r
        for j, e, l in roads:
            d = l.distance(q)
            if d < HALF[e["c"]] + 0.5:
                narrow[j] = round(min(narrow.get(j, 99), max(0, d - 0.5)), 2)
        continue
    s = clear(r)
    if s.area > r.area - 0.5:
        continue
    big = max(getattr(s, "geoms", [s]), key=lambda p: p.area) if s.area else None
    if big is None or big.area < max(16, 0.42 * r.area) or big.interiors:
        drop.add(k)
    else:
        replace[k] = list(big.simplify(0.2).exterior.coords)[:-1]
fixed = []
for p, h, c, n in added:
    for q in parts(clear(p)):
        fixed.append([q.simplify(0.25), h, c, n])

def ring(points, clockwise):
    p = Polygon(points)
    points = list(points)
    return [round(float(v), 1) for q in (points if p.exterior.is_ccw != clockwise else points[::-1]) for v in q]

cw = not Polygon(pts(1380)).exterior.is_ccw
# A few shade trees in each courtyard, clear of the walls.
courts += [q for _, n, q in polys if not n and q.within(box(4940, -1260, 5100, -1040)) and 300 < q.area < 2600]
courts += [Polygon(y) for y in yards.values()]
walls = unary_union([Polygon(s) for s in replace.values()] + [p for p, *_ in fixed] + [r for k, r in enumerate(rings) if k not in drop and k not in replace])
rng, shade = np.random.default_rng(4), []
for c in courts:
    inner = c.buffer(-3.4)
    if inner.is_empty:
        continue
    a, b, d, e = inner.bounds
    tries = 0
    while tries < 60 and sum(Point(t[:2]).within(c) for t in shade) < min(7, c.area / 150):
        tries += 1
        x, y = rng.uniform(a, d), rng.uniform(b, e)
        if Point(x, y).within(inner) and Point(x, y).distance(walls) > 3 and all(math.dist((x, y), t[:2]) > 7 for t in shade):
            shade.append([round(x, 1), round(y, 1), round(rng.uniform(2.3, 3.4), 1)])
out = dict(
    trees=shade,
    corridors={k: [v for q in c for v in q] for k, c in corridors.items()},
    bridges=bridges,
    parks=parks,
    hostel=[round(float(v), 1) for q in hostel.simplify(0.5).exterior.coords for v in q],
    drop=sorted(drop),
    replace={k: [round(float(v), 1) for q in s for v in q] if k in (1453, 1510) else ring(s, cw) for k, s in replace.items()},
    add=[dict(r=ring(list(p.exterior.coords)[:-1], cw), h=h, c=c, n=n) for p, h, c, n in fixed],
    narrow=narrow,
    iron=[ring(list(q.simplify(0.6).exterior.coords)[:-1], cw) for i, _, q in polys for q in getattr(q, 'geoms', [q]) if i in (483, 492)],
)
json.dump(out, open(os.path.join(ROOT, "src/mini/footprints.json"), "w"), separators=(",", ":"))
print({k: len(v) for k, v in out.items()}, "narrow", narrow)
print(sorted({a[3] for a in fixed}))
