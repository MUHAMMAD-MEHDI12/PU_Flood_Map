"""Model inputs and map layers for the Punjab University rain-flood map.

    python3 scripts/prepare_inputs.py <terrain tile dir> <worldcover.tif> <layers dir>

  <terrain tile dir>  GEM-15 terrarium tiles, zoom 13 (from the Lahore portal: public/data/terrain)
  <worldcover.tif>    ESA WorldCover 2021 (10 m) covering Lahore
  <layers dir>        buildings/trees/greens/parks/roads .pmtiles (Lahore portal, layers-3d branch)

Grid: the Web-Mercator pixels of zoom 15 (about 4.1 m at Lahore) over the PU
boundary plus a 300 m margin, so water can run out of the campus.
Writes model/ (inputs for scripts/run.ts) and public/data/layers/ (map layers).
"""
import gzip, json, math, os, sys
import numpy as np
import rasterio
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import Affine
from shapely.geometry import shape, mapping, box, Polygon, MultiPolygon, LineString, MultiLineString
from shapely.ops import unary_union
import mapbox_vector_tile
from pmtiles.reader import Reader, MmapSource

TERR, WC, LAYERS = sys.argv[1], sys.argv[2], sys.argv[3]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
Z = 15
WORLD = 256 * 2 ** Z
MARGIN_M = 300
BUILDING_RAISE_M = 3.0  # buildings stand this far above the ground in the model (obstacle; assumed)

lon2px = lambda lon: (lon + 180) / 360 * WORLD
lat2px = lambda lat: (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * WORLD
px2lon = lambda x: x / WORLD * 360 - 180
px2lat = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / WORLD))))

pu = shape(json.load(open(os.path.join(ROOT, "public/data/pu_boundary.geojson")))["features"][0]["geometry"])
lat0 = pu.centroid.y
dlon = MARGIN_M / (111320 * math.cos(math.radians(lat0)))
dlat = MARGIN_M / 110574
w, s, e, n = pu.bounds
w, s, e, n = w - dlon, s - dlat, e + dlon, n + dlat
px0, px1 = int(math.floor(lon2px(w))), int(math.ceil(lon2px(e)))
py0, py1 = int(math.floor(lat2px(n))), int(math.ceil(lat2px(s)))
nx, ny = px1 - px0, py1 - py0
dx = 40075016.686 * math.cos(math.radians(lat0)) / WORLD
print("grid", nx, ny, nx * ny, "cells, dx", round(dx, 2), "m")

# pixel-space transform for rasterizing lon/lat shapes: project to px first
def to_px(geom):
    from shapely.ops import transform
    return transform(lambda x, y, z=None: (np.vectorize(lambda v: lon2px(v) - px0)(x), np.vectorize(lambda v: lat2px(v) - py0)(y)), geom)

IDT = Affine.identity()

def raster(geoms, fill=0, value=1, dtype="uint8", all_touched=False):
    shapes = [(to_px(g), value) for g in geoms if g is not None and not g.is_empty]
    if not shapes:
        return np.full((ny, nx), fill, dtype)
    return rasterize(shapes, out_shape=(ny, nx), transform=IDT, fill=fill, dtype=dtype, all_touched=all_touched)

# cell centres
ii, jj = np.meshgrid(np.arange(nx) + 0.5, np.arange(ny) + 0.5)
lons = (px0 + ii) / WORLD * 360 - 180
lats = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (py0 + jj) / WORLD))))

# ---- terrain: GEM-15 terrarium tiles at z13, bilinear to the z15 cell centres ----
meta = json.load(open(os.path.join(TERR, "terrain.json")))
off = meta.get("datum_offset_m", 0)
TZ = 13
gx = lons * 0 + (lon2px(0) * 0)  # placeholder to keep shapes
fx = (lons + 180) / 360 * 256 * 2 ** TZ - 0.5
fy = np.vectorize(lambda la: (1 - math.log(math.tan(math.radians(la)) + 1 / math.cos(math.radians(la))) / math.pi) / 2 * 256 * 2 ** TZ)(lats) - 0.5
X0, Y0 = int(np.floor(fx.min())) - 2, int(np.floor(fy.min())) - 2
X1, Y1 = int(np.ceil(fx.max())) + 2, int(np.ceil(fy.max())) + 2
mosaic = np.full((Y1 - Y0, X1 - X0), np.nan, np.float32)
for tx in range(X0 // 256, X1 // 256 + 1):
    for ty in range(Y0 // 256, Y1 // 256 + 1):
        f = os.path.join(TERR, str(TZ), str(tx), f"{ty}.png")
        if not os.path.exists(f):
            continue
        a = np.asarray(Image.open(f).convert("RGBA")).astype(np.float64)
        el = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768 + off
        el[a[..., 3] == 0] = np.nan
        ox, oy = tx * 256 - X0, ty * 256 - Y0
        sx0, sy0 = max(0, -ox), max(0, -oy)
        dx0, dy0 = max(0, ox), max(0, oy)
        wv = min(256 - sx0, mosaic.shape[1] - dx0)
        hv = min(256 - sy0, mosaic.shape[0] - dy0)
        if wv > 0 and hv > 0:
            mosaic[dy0:dy0 + hv, dx0:dx0 + wv] = el[sy0:sy0 + hv, sx0:sx0 + wv]
u, v = fx - X0, fy - Y0
i0, j0 = np.floor(u).astype(int), np.floor(v).astype(int)
fu, fv = u - i0, v - j0
zg = (mosaic[j0, i0] * (1 - fu) * (1 - fv) + mosaic[j0, i0 + 1] * fu * (1 - fv)
      + mosaic[j0 + 1, i0] * (1 - fu) * fv + mosaic[j0 + 1, i0 + 1] * fu * fv).astype(np.float32)
print("terrain", np.nanmin(zg), np.nanmax(zg), "nan", int(np.isnan(zg).sum()))

# ---- land cover: WorldCover class at each cell centre ----
with rasterio.open(WC) as src:
    r, c = rasterio.transform.rowcol(src.transform, lons.ravel(), lats.ravel())
    r, c = np.asarray(r), np.asarray(c)
    win = rasterio.windows.Window(c.min(), r.min(), c.max() - c.min() + 1, r.max() - r.min() + 1)
    arr = src.read(1, window=win)
    lc = arr[r - r.min(), c - c.min()].reshape(ny, nx).astype(np.uint8)
print("landcover classes", {int(k): int(v) for k, v in zip(*np.unique(lc, return_counts=True))})

# ---- vector layers from the Lahore portal's PMTiles ----
def read_layer(name, z):
    rd = Reader(MmapSource(open(os.path.join(LAYERS, f"{name}.pmtiles"), "rb")))
    n2 = 2 ** z
    tx0, tx1 = int((w + 180) / 360 * n2), int((e + 180) / 360 * n2)
    tyf = lambda la: int((1 - math.log(math.tan(math.radians(la)) + 1 / math.cos(math.radians(la))) / math.pi) / 2 * n2)
    ty0, ty1 = tyf(n), tyf(s)
    out = []
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            data = rd.get(z, tx, ty)
            if not data:
                continue
            if data[:2] == b"\x1f\x8b":
                data = gzip.decompress(data)
            dec = mapbox_vector_tile.decode(data, default_options={"y_coord_down": True})
            for lname, layer in dec.items():
                ext = layer.get("extent", 4096)
                for f in layer["features"]:
                    def conv(pt):
                        X = (tx + pt[0] / ext) / n2
                        Y = (ty + pt[1] / ext) / n2
                        return (X * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * Y)))))
                    g = f["geometry"]
                    def walk(cs):
                        if isinstance(cs[0], (int, float)):
                            return conv(cs)
                        return [walk(x) for x in cs]
                    geom = {"type": g["type"], "coordinates": walk(g["coordinates"])}
                    try:
                        sh = shape(geom).buffer(0) if "Polygon" in g["type"] else shape(geom)
                    except Exception:
                        continue
                    sh = sh.intersection(box(w, s, e, n))
                    if not sh.is_empty:
                        out.append((sh, f.get("properties", {})))
    return out

bld = read_layer("buildings", 15)
print("building pieces", len(bld))
bmask = raster([g for g, _ in bld])
print("building cells", int(bmask.sum()), "share", round(float(bmask.mean()), 3))

rainmask = raster([pu])
inside = rainmask.copy()

zmodel = zg.copy()
zmodel[bmask == 1] += BUILDING_RAISE_M

os.makedirs(os.path.join(ROOT, "model"), exist_ok=True)
def save(name, a):
    with gzip.open(os.path.join(ROOT, "model", name + ".bin.gz"), "wb", compresslevel=9) as fh:
        fh.write(np.ascontiguousarray(a).tobytes())
save("ground", zg.astype(np.float32))
save("zmodel", zmodel.astype(np.float32))
save("landcover", lc)
save("buildings", bmask.astype(np.uint8))
save("pu", inside.astype(np.uint8))
json.dump({
    "z": Z, "px0": px0, "py0": py0, "nx": nx, "ny": ny, "dx_m": dx,
    "coordinates": [[px2lon(px0), px2lat(py0)], [px2lon(px1), px2lat(py0)], [px2lon(px1), px2lat(py1)], [px2lon(px0), px2lat(py1)]],
    "margin_m": MARGIN_M, "building_raise_m": BUILDING_RAISE_M,
    "sources": {
        "terrain": "GEM-15 v1 DTM (Google, CC-BY 4.0), tilt-corrected against Copernicus GLO-30, from the Lahore portal tiles (zoom 13), bilinear to the 4 m grid",
        "landcover": "ESA WorldCover 2021 v200 (10 m, CC-BY 4.0)",
        "buildings": "Overture Maps buildings (Google Open Buildings, Microsoft, OpenStreetMap)",
        "boundary": "university_boundary.geojson supplied by the user",
    },
}, open(os.path.join(ROOT, "model/grid.json"), "w"), indent=1)

# ---- map layers (GeoJSON, small area) ----
L = os.path.join(ROOT, "public/data/layers")
os.makedirs(L, exist_ok=True)
def fc(items, props=lambda p: p, simplify=0):
    feats = []
    for g, p in items:
        if simplify:
            g = g.simplify(simplify)
        if g.is_empty:
            continue
        gj = mapping(g)
        def rnd(cs):
            if isinstance(cs[0], (int, float)):
                return [round(cs[0], 6), round(cs[1], 6)]
            return [rnd(x) for x in cs]
        gj = {"type": gj["type"], "coordinates": rnd(gj["coordinates"])}
        feats.append({"type": "Feature", "properties": props(p), "geometry": gj})
    return {"type": "FeatureCollection", "features": feats}

def keep(d, keys):
    return {k: d[k] for k in keys if k in d}

json.dump(fc(bld, lambda p: keep(p, ["h", "c"])), open(os.path.join(L, "buildings.geojson"), "w"), separators=(",", ":"))
for name, z, keys in [("trees", 15, ["p", "b", "t", "g"]), ("parks", 15, []), ("greens", 14, []), ("roads", 15, ["hw"])]:
    try:
        items = read_layer(name, z)
    except Exception as ex:
        print("skip", name, ex)
        continue
    json.dump(fc(items, lambda p, keys=keys: keep(p, keys)), open(os.path.join(L, f"{name}.geojson"), "w"), separators=(",", ":"))
    print(name, len(items))
print("done")
