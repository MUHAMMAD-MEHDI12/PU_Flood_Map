/**
 * Punjab University rain-flood simulation.
 *
 *   npx tsx scripts/run.ts <stormId|all>
 *
 * Local-inertial solver (Bates et al. 2010, the LISFLOOD-FP scheme) on the ~4 m
 * grid made by scripts/prepare_inputs.py. Rain falls ONLY inside the PU boundary;
 * the 300 m margin around it gets no rain, so water can run out of the campus.
 * Buildings are raised 3 m above the ground so water flows round them (rain on a
 * roof runs off its edge). No drains or sewers.
 *
 * Writes public/data/storms/<id>/:
 *   fNNN.png   every 10 minutes: R = depth code (1..200 cm, then 10 cm steps), G = speed (2 cm/s steps)
 *   max.png    R = deepest water, G = worst hazard class (1..6), B = first time ≥ 15 cm (in 10 min steps, 255 = never)
 *   stats.json totals inside PU every 5 minutes, ponds, mass balance
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PNG } from 'pngjs';
import { LocalInertial, findPonds } from '../src/sim/localInertial';
import { STORMS } from './storms.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const grid = JSON.parse(fs.readFileSync(path.join(ROOT, 'model/grid.json'), 'utf8'));
const { nx, ny, dx_m: dx, z, px0, py0 } = grid;
const N = nx * ny;
const load = (n: string) => zlib.gunzipSync(fs.readFileSync(path.join(ROOT, `model/${n}.bin.gz`)));
const f32 = (b: Buffer) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const zModel = f32(load('zmodel'));
const lc = new Uint8Array(load('landcover'));
const bld = new Uint8Array(load('buildings'));
const pu = new Uint8Array(load('pu'));
const WORLD = 256 * 2 ** z;
const pxToLon = (x: number) => (x / WORLD) * 360 - 180;
const pxToLat = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / WORLD))) * 180) / Math.PI;

/** ARR 2019 (Book 6, Ch 7) combined hazard class 1..6 from depth (m) and speed (m/s) */
function hazardClass(d: number, v: number): number {
  if (d < 0.01) return 0;
  const dv = d * v;
  if (dv <= 0.3 && v <= 2 && d <= 0.3) return 1;
  if (dv <= 0.6 && v <= 2 && d <= 0.5) return 2;
  if (dv <= 0.6 && v <= 2 && d <= 1.2) return 3;
  if (dv <= 1.0 && v <= 2 && d <= 2.0) return 4;
  if (dv <= 4.0 && v <= 4 && d <= 4.0) return 5;
  return 6;
}
function depthCode(m: number): number {
  const cm = Math.round(m * 100);
  if (cm < 1) return 0;
  if (cm <= 200) return cm;
  return Math.min(255, 200 + Math.round((cm - 200) / 10));
}
function writePng(file: string, fill: (o: number, k: number, d: Buffer) => void) {
  const png = new PNG({ width: nx, height: ny, colorType: 6 });
  for (let k = 0; k < N; k++) fill(k * 4, k, png.data);
  fs.writeFileSync(file, PNG.sync.write(png, { deflateLevel: 9, colorType: 2, inputHasAlpha: true }));
}

const runoff = JSON.parse(fs.readFileSync(path.join(ROOT, 'model/runoff.json'), 'utf8'));
const byCode = new Map<number, { cn: number; n: number }>();
for (const c of runoff.land_cover.classes) byCode.set(c.code, { cn: c.cn_c, n: c.manning_n });
const cnGrid = new Uint8Array(N);
const manningGrid = new Float32Array(N);
for (let k = 0; k < N; k++) {
  const c = byCode.get(lc[k]) ?? byCode.get(50)!;
  // roofs: all rain runs off; open water: all rain runs off
  cnGrid[k] = bld[k] || lc[k] === 80 ? 0 : c.cn;
  manningGrid[k] = bld[k] ? 0.015 : lc[k] === 80 ? 0.035 : c.n;
}
let puCells = 0, puBuilt = 0;
for (let k = 0; k < N; k++) if (pu[k]) { puCells++; if (bld[k]) puBuilt++; }
const ha = (cells: number) => Math.round(((cells * dx * dx) / 1e4) * 100) / 100;

const which = process.argv[2] ?? 'S1';
const list = which === 'all' ? STORMS : STORMS.filter((s: { id: string }) => s.id === which);
if (!list.length) throw new Error(`unknown storm ${which}`);
for (const storm of list) {
  const t0 = Date.now();
  const out = path.join(ROOT, `public/data/storms/${storm.id}`);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const simHours = storm.duration_h + 3;
  const sim = new LocalInertial({
    nx, ny, dx, z: zModel, rainMask: pu,
    rainMm: storm.total_mm, rainSeconds: storm.duration_h * 3600,
    hyetoMm: storm.hyeto, hyetoIntervalSec: storm.block_min * 60,
    cn: null, cnGrid, manning: 0.05, manningGrid,
    totalSeconds: simHours * 3600, maxDt: 2,
  });
  const frameSec = 300;
  const nFrames = (simHours * 3600) / frameSec + 1;
  const maxD = new Float32Array(N);
  const maxHaz = new Uint8Array(N);
  const first15 = new Uint8Array(N).fill(255);
  const frames: Record<string, number>[] = [];
  for (let f = 0; f < nFrames; f++) {
    sim.runTo(f * frameSec);
    const h = sim.h;
    let a5 = 0, a15 = 0, a30 = 0, a50 = 0, deep = 0, deepK = -1, vol = 0, roads15 = 0;
    const haz = [0, 0, 0, 0, 0, 0, 0];
    const img = f % 2 === 0 ? Buffer.alloc(N * 4) : null;
    for (let k = 0; k < N; k++) {
      const hk = h[k];
      if (img) img[k * 4 + 3] = 255;
      if (hk < 0.01) continue;
      const [u, w] = sim.velocity(k);
      const sp = Math.hypot(u, w);
      if (img && !bld[k]) { img[k * 4] = depthCode(hk); img[k * 4 + 1] = Math.min(255, Math.round(sp * 50)); }
      if (!pu[k] || bld[k]) continue;
      vol += hk;
      if (hk > maxD[k]) maxD[k] = hk;
      const hc = hazardClass(hk, sp);
      haz[hc]++;
      if (hc > maxHaz[k]) maxHaz[k] = hc;
      if (hk >= 0.05) a5++;
      if (hk >= 0.15) { a15++; if (first15[k] === 255) first15[k] = Math.min(254, Math.round((f * 5) / 10)); if (lc[k] === 50) roads15++; }
      if (hk >= 0.3) a30++;
      if (hk >= 0.5) a50++;
      if (hk > deep && lc[k] !== 80) { deep = hk; deepK = k; }
    }
    if (img) {
      const png = new PNG({ width: nx, height: ny, colorType: 6 });
      img.copy(png.data);
      fs.writeFileSync(path.join(out, `f${String(f / 2).padStart(3, '0')}.png`), PNG.sync.write(png, { deflateLevel: 9, colorType: 2, inputHasAlpha: true }));
    }
    frames.push({
      t_min: f * 5,
      rain_mm_h: Math.round(sim.rainRateMmH(f * frameSec) * 10) / 10,
      rain_so_far_mm: Math.round(sim.cumRainMm(f * frameSec) * 10) / 10,
      wet5_ha: ha(a5), flooded15_ha: ha(a15), deep30_ha: ha(a30), deep50_ha: ha(a50),
      built15_ha: ha(roads15),
      deepest_m: Math.round(deep * 100) / 100,
      deepest_lon: deepK >= 0 ? Math.round(pxToLon(px0 + (deepK % nx) + 0.5) * 1e6) / 1e6 : 0,
      deepest_lat: deepK >= 0 ? Math.round(pxToLat(py0 + Math.floor(deepK / nx) + 0.5) * 1e6) / 1e6 : 0,
      stored_m3: Math.round(vol * dx * dx),
      ...Object.fromEntries(haz.slice(1).map((c, i) => [`h${i + 1}_ha`, ha(c)])),
    });
    process.stdout.write(`\r${storm.id} ${f + 1}/${nFrames} t=${f * 5} min flooded≥15cm ${frames[f].flooded15_ha} ha  `);
  }
  writePng(path.join(out, 'max.png'), (o, k, d) => {
    const ok = pu[k] && !bld[k];
    d[o] = ok ? depthCode(maxD[k]) : 0; d[o + 1] = ok ? maxHaz[k] : 0; d[o + 2] = ok ? first15[k] : 255; d[o + 3] = 255;
  });
  // the biggest pools at the deepest moment of the storm (inside PU)
  const masked = new Float32Array(N);
  for (let k = 0; k < N; k++) masked[k] = pu[k] && !bld[k] && lc[k] !== 80 ? maxD[k] : 0;
  const ponds = findPonds(masked, nx, ny, dx, 0.15, 8).map((p, i) => ({
    rank: i + 1,
    area_m2: Math.round(p.cells * dx * dx),
    volume_m3: Math.round(p.volume),
    max_depth_m: Math.round(p.maxDepth * 100) / 100,
    lon: Math.round(pxToLon(px0 + (p.maxCell % nx) + 0.5) * 1e6) / 1e6,
    lat: Math.round(pxToLat(py0 + Math.floor(p.maxCell / nx) + 0.5) * 1e6) / 1e6,
  }));
  const st = sim.stats();
  fs.writeFileSync(path.join(out, 'stats.json'), JSON.stringify({
    storm,
    grid: { z, nx, ny, dx_m: Math.round(dx * 100) / 100, coordinates: grid.coordinates },
    pu: { area_ha: ha(puCells), building_ha: ha(puBuilt), open_ha: ha(puCells - puBuilt) },
    frame_minutes: 5, image_minutes: 10,
    depth_code: '1..200 = cm; 201..255 = 2 m + (code-200) x 10 cm; 0 = under 1 cm. Speed (G) in 2 cm/s steps.',
    ponds,
    mass_balance: {
      rain_m3: Math.round(st.rainVolume), runoff_m3: Math.round(st.effectiveRainVolume),
      stored_m3: Math.round(st.storedVolume), outflow_m3: Math.round(st.outflowVolume),
      error_pct: Math.round(((st.effectiveRainVolume - st.storedVolume - st.outflowVolume) / Math.max(1, st.effectiveRainVolume)) * 1e6) / 1e4,
    },
    runtime_s: Math.round((Date.now() - t0) / 1000),
    frames,
  }));
  console.log(`\n${storm.id} done in ${Math.round((Date.now() - t0) / 1000)} s`);
}
