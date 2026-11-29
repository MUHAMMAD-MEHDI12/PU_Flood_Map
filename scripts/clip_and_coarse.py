"""1) Clip the map layers to the PU boundary (nothing outside PU is drawn).
2) A thin band just outside the boundary, for the light 3D boundary wall.
3) An 8 m copy of the model (2 x 2 cells) for "Your rain", which runs in the browser.

    python3 scripts/clip_and_coarse.py
"""
import gzip, json, math, os
import numpy as np
from shapely.geometry import shape, mapping
from shapely.ops import transform

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
L = os.path.join(ROOT, "public/data/layers")
pu = shape(json.load(open(os.path.join(ROOT, "public/data/pu_boundary.geojson")))["features"][0]["geometry"])
lat0 = pu.centroid.y
kx, ky = 111320 * math.cos(math.radians(lat0)), 110574
to_m = lambda g: transform(lambda x, y, z=None: ((np.asarray(x) - pu.centroid.x) * kx, (np.asarray(y) - lat0) * ky), g)
to_ll = lambda g: transform(lambda x, y, z=None: (np.asarray(x) / kx + pu.centroid.x, np.asarray(y) / ky + lat0), g)


def rnd(cs):
    if isinstance(cs[0], (int, float)):
        return [round(cs[0], 6), round(cs[1], 6)]
    return [rnd(x) for x in cs]


# ---- 1) clip layers (keeps the full originals in layers/full/ for re-running) ----
os.makedirs(os.path.join(L, "full"), exist_ok=True)
for name in ["buildings", "trees", "parks", "greens", "roads"]:
    src = os.path.join(L, "full", f"{name}.geojson")
    if not os.path.exists(src):
        os.replace(os.path.join(L, f"{name}.geojson"), src)
    fc = json.load(open(src))
    out = []
    for f in fc["features"]:
        g = shape(f["geometry"])
        if not g.intersects(pu):
            continue
        if name in ("trees", "buildings"):
            # whole objects: keep a building or tree if its centre is inside PU
            if not pu.contains(g.representative_point()):
                continue
        else:
            g = g.intersection(pu)
            if g.is_empty or g.geom_type == "GeometryCollection":
                continue
        gj = mapping(g)
        out.append({"type": "Feature", "properties": f["properties"], "geometry": {"type": gj["type"], "coordinates": rnd(gj["coordinates"])}})
    json.dump({"type": "FeatureCollection", "features": out}, open(os.path.join(L, f"{name}.geojson"), "w"), separators=(",", ":"))
    print(name, len(fc["features"]), "->", len(out), round(os.path.getsize(os.path.join(L, f"{name}.geojson")) / 1e6, 2), "MB")

# ---- 2) the boundary wall: a 4 m band just outside PU ----
pm = to_m(pu)
band = to_ll(pm.buffer(4, join_style=2).difference(pm))
json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {}, "geometry": {"type": mapping(band)["type"], "coordinates": rnd(mapping(band)["coordinates"])}}]},
          open(os.path.join(L, "pu_wall.geojson"), "w"), separators=(",", ":"))

# ---- 3) 8 m model for the browser ----
g = json.load(open(os.path.join(ROOT, "model/grid.json")))
nx, ny = g["nx"], g["ny"]
ld = lambda n, t: np.frombuffer(gzip.open(os.path.join(ROOT, f"model/{n}.bin.gz")).read(), t).reshape(ny, nx)
ground, lc, bld, pum = ld("ground", np.float32), ld("landcover", np.uint8), ld("buildings", np.uint8), ld("pu", np.uint8)
cx, cy = nx // 2, ny // 2
blk = lambda a: a[: cy * 2, : cx * 2].reshape(cy, 2, cx, 2)
z8 = blk(ground).mean(axis=(1, 3))
b8 = (blk(bld).sum(axis=(1, 3)) >= 2).astype(np.uint8)
pu8 = (blk(pum).sum(axis=(1, 3)) >= 2).astype(np.uint8)
# land cover: the most common class of the 4 cells
l4 = blk(lc).transpose(0, 2, 1, 3).reshape(cy, cx, 4)
lc8 = np.zeros((cy, cx), np.uint8)
for v in np.unique(l4):
    cnt = (l4 == v).sum(axis=2)
    better = cnt > (l4 == lc8[..., None]).sum(axis=2)
    lc8[better] = v
zm8 = (z8 + b8 * g["building_raise_m"]).astype(np.float32)
D = os.path.join(ROOT, "public/data/model8")
os.makedirs(D, exist_ok=True)
zm8.tofile(os.path.join(D, "z.f32"))
lc8.tofile(os.path.join(D, "landcover.u8"))
b8.tofile(os.path.join(D, "buildings.u8"))
pu8.tofile(os.path.join(D, "pu.u8"))
W = 256 * 2 ** g["z"]
px2lon = lambda x: x / W * 360 - 180
px2lat = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / W))))
px0, py0, px1, py1 = g["px0"], g["py0"], g["px0"] + cx * 2, g["py0"] + cy * 2
runoff = json.load(open(os.path.join(ROOT, "model/runoff.json")))
json.dump({
    "nx": cx, "ny": cy, "dx_m": g["dx_m"] * 2, "z": g["z"] - 1, "px0": px0 // 2, "py0": py0 // 2,
    "coordinates": [[px2lon(px0), px2lat(py0)], [px2lon(px1), px2lat(py0)], [px2lon(px1), px2lat(py1)], [px2lon(px0), px2lat(py1)]],
    "classes": {str(c["code"]): {"cn": c["cn_c"], "n": c["manning_n"]} for c in runoff["land_cover"]["classes"]},
    "note": "2 x 2 blocks of the 4 m model: mean ground, building if 2+ of 4 cells are building (raised 3 m), land cover by majority.",
}, open(os.path.join(D, "grid.json"), "w"))
print("model8", cx, cy, cx * cy, "cells")
