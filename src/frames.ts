/**
 * Frames of a precomputed PU storm run, and how they are painted.
 *
 * Each frame PNG (RGB, one every 10 minutes) holds, per 4 m grid cell:
 * R = depth code (1..200 = cm; 201..255 = 2 m + (code-200) × 10 cm; 0 = dry),
 * G = speed in 2 cm/s steps.
 * Between two frames depth and speed are interpolated linearly, so playback is smooth.
 */
export const asset = (p: string) => new URL(import.meta.env.BASE_URL + p, window.location.href).href;
const bust = () => `?b=${typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev'}`;

export interface FrameStats {
  t_min: number;
  rain_mm_h: number;
  rain_so_far_mm: number;
  wet5_ha: number;
  flooded15_ha: number;
  deep30_ha: number;
  deep50_ha: number;
  built15_ha: number;
  deepest_m: number;
  deepest_lon: number;
  deepest_lat: number;
  stored_m3: number;
  h1_ha: number; h2_ha: number; h3_ha: number; h4_ha: number; h5_ha: number; h6_ha: number;
}

export interface StormDef {
  id: string;
  group: 'example' | 'project' | 'custom';
  name: string;
  rp?: number;
  duration_h: number;
  hyeto: number[];
  block_min: number;
  total_mm: number;
  has_results?: boolean;
}

export interface Pond { rank: number; area_m2: number; volume_m3: number; max_depth_m: number; lon: number; lat: number }

export interface StormStats {
  storm: StormDef;
  grid: { z: number; nx: number; ny: number; dx_m: number; coordinates: [number, number][] };
  pu: { area_ha: number; building_ha: number; open_ha: number };
  frame_minutes: number;
  image_minutes: number;
  ponds: Pond[];
  mass_balance: { rain_m3: number; runoff_m3: number; stored_m3: number; outflow_m3: number; error_pct: number };
  runtime_s: number;
  frames: FrameStats[];
}

export interface Frame {
  depthCm: Uint16Array;
  speed: Uint8Array;
  box: [number, number, number, number];
}

export type PaintMode = 'depth' | 'hazard' | 'max';

/** ARR 2019 (Book 6, Ch 7) combined hazard class 1..6 from depth (m) and speed (m/s) */
export function hazardClass(d: number, v: number): number {
  if (d < 0.01) return 0;
  const dv = d * v;
  if (dv <= 0.3 && v <= 2 && d <= 0.3) return 1;
  if (dv <= 0.6 && v <= 2 && d <= 0.5) return 2;
  if (dv <= 0.6 && v <= 2 && d <= 1.2) return 3;
  if (dv <= 1.0 && v <= 2 && d <= 2.0) return 4;
  if (dv <= 4.0 && v <= 4 && d <= 4.0) return 5;
  return 6;
}

export const HAZARD = [
  { cls: 1, color: '#f2e46b', label: 'H1', who: 'Generally safe for people, vehicles and buildings' },
  { cls: 2, color: '#f6b24a', label: 'H2', who: 'Unsafe for small vehicles' },
  { cls: 3, color: '#ee8434', label: 'H3', who: 'Unsafe for vehicles, children and the elderly' },
  { cls: 4, color: '#d9472b', label: 'H4', who: 'Unsafe for vehicles and people' },
  { cls: 5, color: '#a3163a', label: 'H5', who: 'Unsafe for all; buildings may be damaged' },
  { cls: 6, color: '#5a0a35', label: 'H6', who: 'Unsafe for all; buildings may fail' },
];
const HAZ_RGB = HAZARD.map((h) => [1, 3, 5].map((i) => parseInt(h.color.slice(i, i + 2), 16)));

export const DEPTH_STOPS = [
  { m: 0.03, color: '#a9dcf2', label: '3 cm' },
  { m: 0.15, color: '#4aa8de', label: '15 cm' },
  { m: 0.3, color: '#2b8bd0', label: '30 cm' },
  { m: 0.5, color: '#1f78c4', label: '50 cm' },
  { m: 1.0, color: '#14559e', label: '1 m+' },
];
const DEPTH_LUT = (() => {
  const lut = new Uint8ClampedArray(301 * 4);
  const pts = DEPTH_STOPS.map((s) => ({ cm: s.m * 100, rgb: [1, 3, 5].map((i) => parseInt(s.color.slice(i, i + 2), 16)) }));
  for (let cm = 0; cm <= 300; cm++) {
    let a = pts[0], b = pts[pts.length - 1];
    for (let i = 0; i < pts.length - 1; i++) if (cm >= pts[i].cm && cm <= pts[i + 1].cm) { a = pts[i]; b = pts[i + 1]; break; }
    const f = cm <= a.cm ? 0 : cm >= b.cm ? 1 : (cm - a.cm) / (b.cm - a.cm);
    for (let c = 0; c < 3; c++) lut[cm * 4 + c] = a.rgb[c] + (b.rgb[c] - a.rgb[c]) * f;
    lut[cm * 4 + 3] = cm < 3 ? 0 : cm < 15 ? 140 + (cm - 3) * 7 : cm < 50 ? 225 + (cm - 15) * 0.5 : 245;
  }
  return lut;
})();

function pixels(img: HTMLImageElement) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return { p: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
}
const codeToCm = (code: number) => (code === 0 ? 0 : code <= 200 ? code : 200 + (code - 200) * 10);

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`missing ${url}`));
    img.src = url;
  });
}

/* "Your rain" results live in memory, not in files */
const custom: { frames: Frame[]; max: MaxLayer | null } = { frames: [], max: null };
export function setCustomFrames(frames: Frame[], max: MaxLayer | null) { custom.frames = frames; custom.max = max; }
export function frameFromArrays(depthCm: Uint16Array, speed: Uint8Array, nx: number): Frame {
  let i0 = nx, i1 = -1, j0 = Infinity, j1 = -1;
  for (let k = 0; k < depthCm.length; k++) {
    if (!depthCm[k]) continue;
    const j = (k / nx) | 0, i = k - j * nx;
    if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
  }
  return { depthCm, speed, box: [i0, j0 === Infinity ? 0 : j0, i1, j1] };
}

const cache = new Map<string, Promise<Frame>>();
export function loadFrame(stormId: string, f: number): Promise<Frame> {
  if (stormId === 'custom') {
    const fr = custom.frames[Math.min(f, custom.frames.length - 1)];
    return fr ? Promise.resolve(fr) : Promise.reject(new Error('no frame yet'));
  }
  const key = `${stormId}/${f}`;
  if (!cache.has(key)) {
    const pr = loadImg(asset(`data/storms/${stormId}/f${String(f).padStart(3, '0')}.png${bust()}`)).then((img) => {
      const { p, w, h } = pixels(img);
      const n = w * h;
      const depthCm = new Uint16Array(n);
      const speed = new Uint8Array(n);
      let i0 = w, i1 = -1, j0 = h, j1 = -1;
      for (let k = 0, o = 0; k < n; k++, o += 4) {
        const code = p[o];
        if (code === 0) continue;
        depthCm[k] = codeToCm(code);
        speed[k] = p[o + 1];
        const j = (k / w) | 0, i = k - j * w;
        if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
      }
      return { depthCm, speed, box: [i0, j0, i1, j1] as [number, number, number, number] };
    });
    pr.catch(() => cache.delete(key));
    cache.set(key, pr);
  }
  return cache.get(key)!;
}

export interface MaxLayer { depthCm: Uint16Array; hazard: Uint8Array; first15: Uint8Array }
const maxCache = new Map<string, Promise<MaxLayer>>();
/** deepest water, worst hazard and first time ≥ 15 cm (10-minute steps; 255 = never), inside PU */
export function loadMax(stormId: string): Promise<MaxLayer> {
  if (stormId === 'custom') return custom.max ? Promise.resolve(custom.max) : Promise.reject(new Error('not finished'));
  if (!maxCache.has(stormId)) {
    const pr = loadImg(asset(`data/storms/${stormId}/max.png${bust()}`)).then((img) => {
      const { p, w, h } = pixels(img);
      const n = w * h;
      const out = { depthCm: new Uint16Array(n), hazard: new Uint8Array(n), first15: new Uint8Array(n) };
      for (let k = 0, o = 0; k < n; k++, o += 4) {
        out.depthCm[k] = codeToCm(p[o]);
        out.hazard[k] = p[o + 1];
        out.first15[k] = p[o + 2];
      }
      return out;
    });
    pr.catch(() => maxCache.delete(stormId));
    maxCache.set(stormId, pr);
  }
  return maxCache.get(stormId)!;
}

/** Paint the water at a blend between two frames. */
export function paint(out: ImageData, a: Frame, b: Frame, w: number, mode: 'depth' | 'hazard', phase: number) {
  const d = out.data;
  const nx = out.width;
  const i0 = Math.min(a.box[0], b.box[0]), j0 = Math.min(a.box[1], b.box[1]);
  const i1 = Math.max(a.box[2], b.box[2]), j1 = Math.max(a.box[3], b.box[3]);
  d.fill(0);
  if (i1 < i0) return;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0, k = j * nx + i0; i <= i1; i++, k++) {
      const cm = a.depthCm[k] + (b.depthCm[k] - a.depthCm[k]) * w;
      if (cm < 3) continue;
      const o = k * 4;
      if (mode === 'hazard') {
        const v = (a.speed[k] + (b.speed[k] - a.speed[k]) * w) / 50;
        const hc = hazardClass(cm / 100, v);
        if (!hc) continue;
        const rgb = HAZ_RGB[hc - 1];
        d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = cm < 15 ? 150 : 225;
        continue;
      }
      const li = Math.min(300, cm | 0) * 4;
      let r = DEPTH_LUT[li], g = DEPTH_LUT[li + 1], bl = DEPTH_LUT[li + 2];
      const v = (a.speed[k] + (b.speed[k] - a.speed[k]) * w) / 50;
      if (v > 0.05) {
        // moving water: light ripples that travel faster where the model water is faster (colour only)
        const s = Math.sin(i * 0.9 + j * 0.7 - phase * (2 + v * 6)) * Math.sin(i * 0.35 - j * 0.55 + phase * 1.3);
        const lift = Math.max(0, s) * Math.min(1, v * 1.5) * 70;
        r = Math.min(255, r + lift); g = Math.min(255, g + lift); bl = Math.min(255, bl + lift * 0.6);
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = bl; d[o + 3] = DEPTH_LUT[li + 3];
    }
  }
}

/** Paint the deepest water of the whole storm (or its worst hazard). */
export function paintMax(out: ImageData, m: MaxLayer, hazard: boolean) {
  const d = out.data;
  d.fill(0);
  for (let k = 0; k < m.depthCm.length; k++) {
    const cm = m.depthCm[k];
    if (cm < 3) continue;
    const o = k * 4;
    if (hazard) {
      const hc = m.hazard[k];
      if (!hc) continue;
      const rgb = HAZ_RGB[hc - 1];
      d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = cm < 15 ? 150 : 225;
      continue;
    }
    const li = Math.min(300, cm) * 4;
    d[o] = DEPTH_LUT[li]; d[o + 1] = DEPTH_LUT[li + 1]; d[o + 2] = DEPTH_LUT[li + 2]; d[o + 3] = DEPTH_LUT[li + 3];
  }
}
