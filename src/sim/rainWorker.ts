/// <reference lib="webworker" />
/**
 * "Your rain": the same local-inertial solver, run in the browser on the 8 m copy
 * of the PU model. Rain falls only inside PU. Streams a snapshot every 10 minutes
 * of simulated time so the water can be drawn while it is computed.
 */
import { LocalInertial, findPonds } from './localInertial';

export interface RainInput {
  nx: number; ny: number; dx: number;
  z: Float32Array; landcover: Uint8Array; buildings: Uint8Array; pu: Uint8Array;
  classes: Record<string, { cn: number; n: number }>;
  hyetoMm: number[]; blockMin: number; totalSeconds: number;
}
export interface SnapStats {
  t_min: number; rain_mm_h: number; rain_so_far_mm: number;
  flooded15_ha: number; deep50_ha: number; deepest_m: number; deepest_k: number;
}
export type RainMessage =
  | { kind: 'snapshot'; t: number; depth: Uint16Array; speed: Uint8Array; stats: SnapStats; progress: number }
  | { kind: 'done'; maxDepth: Uint16Array; first15: Uint8Array; seconds: number; massErrorPct: number; ponds: { cells: number; volume: number; maxDepth: number; maxCell: number }[] }
  | { kind: 'error'; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<RainInput>) => {
  try {
    const p = e.data;
    const n = p.nx * p.ny;
    const cnGrid = new Uint8Array(n);
    const manningGrid = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const c = p.classes[String(p.landcover[k])] ?? p.classes['50'];
      cnGrid[k] = p.buildings[k] || p.landcover[k] === 80 ? 0 : c.cn;
      manningGrid[k] = p.buildings[k] ? 0.015 : p.landcover[k] === 80 ? 0.035 : c.n;
    }
    const total = p.hyetoMm.reduce((a, b) => a + b, 0);
    const started = performance.now();
    const sim = new LocalInertial({
      nx: p.nx, ny: p.ny, dx: p.dx, z: p.z, rainMask: p.pu,
      rainMm: total, rainSeconds: p.hyetoMm.length * p.blockMin * 60,
      hyetoMm: p.hyetoMm, hyetoIntervalSec: p.blockMin * 60,
      cn: null, cnGrid, manning: 0.05, manningGrid,
      totalSeconds: p.totalSeconds, maxDt: 4,
    });
    const peak = new Uint16Array(n);
    const first15 = new Uint8Array(n).fill(255);
    const cellHa = (p.dx * p.dx) / 1e4;
    const step = 600;
    const snap = () => {
      const depth = new Uint16Array(n);
      const speed = new Uint8Array(n);
      let a15 = 0, a50 = 0, deep = 0, deepK = -1;
      for (let k = 0; k < n; k++) {
        const h = sim.h[k];
        if (h < 0.01) continue;
        const cm = Math.min(65535, Math.round(h * 100));
        if (p.buildings[k]) continue;
        depth[k] = cm;
        const [u, v] = sim.velocity(k);
        speed[k] = Math.min(255, Math.round(Math.hypot(u, v) * 50));
        if (!p.pu[k]) continue;
        if (cm > peak[k]) peak[k] = cm;
        if (h >= 0.15) { a15++; if (first15[k] === 255) first15[k] = Math.min(254, Math.round(sim.t / 600)); }
        if (h >= 0.5) a50++;
        if (h > deep && p.landcover[k] !== 80) { deep = h; deepK = k; }
      }
      const stats: SnapStats = {
        t_min: Math.round(sim.t / 60),
        rain_mm_h: Math.round(sim.rainRateMmH(Math.max(0, sim.t - 1)) * 10) / 10,
        rain_so_far_mm: Math.round(sim.cumRainMm(sim.t) * 10) / 10,
        flooded15_ha: Math.round(a15 * cellHa * 100) / 100,
        deep50_ha: Math.round(a50 * cellHa * 100) / 100,
        deepest_m: Math.round(deep * 100) / 100,
        deepest_k: deepK,
      };
      ctx.postMessage({ kind: 'snapshot', t: sim.t, depth, speed, stats, progress: sim.t / p.totalSeconds } satisfies RainMessage, [depth.buffer, speed.buffer]);
    };
    snap();
    for (let t = step; t <= p.totalSeconds + 1e-6; t += step) {
      sim.runTo(Math.min(t, p.totalSeconds));
      snap();
    }
    const st = sim.stats();
    const err = ((st.effectiveRainVolume - st.storedVolume - st.outflowVolume) / Math.max(1, st.effectiveRainVolume)) * 100;
    const pm = new Float32Array(n);
    for (let k = 0; k < n; k++) pm[k] = p.landcover[k] === 80 ? 0 : peak[k] / 100;
    const ponds = findPonds(pm, p.nx, p.ny, p.dx, 0.15, 8).map((q) => ({ cells: q.cells, volume: q.volume, maxDepth: q.maxDepth, maxCell: q.maxCell }));
    ctx.postMessage({ kind: 'done', ponds, maxDepth: peak, first15, seconds: (performance.now() - started) / 1000, massErrorPct: Math.round(err * 1e4) / 1e4 } satisfies RainMessage, [peak.buffer, first15.buffer]);
  } catch (err) {
    ctx.postMessage({ kind: 'error', message: (err as Error).message } satisfies RainMessage);
  }
};
