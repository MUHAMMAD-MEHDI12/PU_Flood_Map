import { useRef, useState } from 'react';
import { asset, frameFromArrays, setCustomFrames, type Frame, type FrameStats, type Pond, type StormDef, type StormStats } from './frames';
import type { RainMessage, SnapStats } from './sim/rainWorker';

export interface GridMeta { z: number; px0: number; py0: number; nx: number; ny: number; dx_m: number; coordinates: [number, number][] }
export interface CustomRun { def: StormDef; grid: GridMeta; stats: StormStats; totalMin: number; running: boolean; progress: number; seconds?: number }

interface Model8 { grid: GridMeta & { classes: Record<string, { cn: number; n: number }> }; z: Float32Array; landcover: Uint8Array; buildings: Uint8Array; pu: Uint8Array }
let model8: Promise<Model8> | null = null;
function loadModel8(): Promise<Model8> {
  if (!model8) {
    const bin = (f: string) => fetch(asset(`data/model8/${f}`)).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); });
    model8 = Promise.all([fetch(asset('data/model8/grid.json')).then((r) => r.json()), bin('z.f32'), bin('landcover.u8'), bin('buildings.u8'), bin('pu.u8')]).then(([grid, z, lc, b, pu]) => ({
      grid, z: new Float32Array(z), landcover: new Uint8Array(lc), buildings: new Uint8Array(b), pu: new Uint8Array(pu),
    }));
    model8.catch(() => { model8 = null; });
  }
  return model8;
}

/** steady, or heavier in the middle (the shape of the Lahore IDF curve, alternating blocks) */
function hyeto(mm: number, hours: number, pattern: 'steady' | 'peak', blockMin = 10): number[] {
  const n = Math.max(1, Math.round((hours * 60) / blockMin));
  if (pattern === 'steady') return new Array(n).fill(mm / n);
  const cum = Array.from({ length: n }, (_, i) => { const D = ((i + 1) * blockMin) / 60; return (D / D ** 0.67); });
  const inc = cum.map((c, i) => c - (i ? cum[i - 1] : 0));
  const scale = mm / cum[n - 1];
  const out = new Array(n).fill(0);
  const mid = Math.floor((n - 1) / 2);
  inc.forEach((v, i) => { const off = Math.ceil(i / 2) * (i % 2 ? 1 : -1); out[Math.min(n - 1, Math.max(0, mid + off))] += v * scale; });
  return out;
}

export default function YourRain({ run, onUpdate }: { run: CustomRun | null; onUpdate: (r: CustomRun | null) => void }) {
  const [mm, setMm] = useState(50);
  const [hours, setHours] = useState(2);
  const [after, setAfter] = useState(2);
  const [pattern, setPattern] = useState<'steady' | 'peak'>('peak');
  const [error, setError] = useState<string | null>(null);
  const worker = useRef<Worker | null>(null);
  const running = !!run?.running;

  const start = async () => {
    setError(null);
    worker.current?.terminate();
    let m: Model8;
    try { m = await loadModel8(); } catch { setError('Could not load the model files.'); return; }
    const g = m.grid;
    const h = hyeto(mm, hours, pattern);
    const totalMin = Math.round((hours + after) * 60);
    const def: StormDef = { id: 'custom', group: 'custom', name: 'Your rain', duration_h: hours, hyeto: h.map((v) => Math.round(v * 100) / 100), block_min: 10, total_mm: mm };
    let puCells = 0, built = 0;
    for (let k = 0; k < m.pu.length; k++) if (m.pu[k]) { puCells++; if (m.buildings[k]) built++; }
    const ha = (c: number) => Math.round(((c * g.dx_m * g.dx_m) / 1e4) * 100) / 100;
    const W = 256 * 2 ** g.z;
    const lonOf = (k: number) => Math.round((((g.px0 + (k % g.nx) + 0.5) / W) * 360 - 180) * 1e6) / 1e6;
    const latOf = (k: number) => Math.round(((Math.atan(Math.sinh(Math.PI * (1 - (2 * (g.py0 + Math.floor(k / g.nx) + 0.5)) / W))) * 180) / Math.PI) * 1e6) / 1e6;
    const frames: Frame[] = [];
    const fstats: FrameStats[] = [];
    const base: StormStats = {
      storm: def, grid: { z: g.z, nx: g.nx, ny: g.ny, dx_m: Math.round(g.dx_m * 100) / 100, coordinates: g.coordinates },
      pu: { area_ha: ha(puCells), building_ha: ha(built), open_ha: ha(puCells - built) },
      frame_minutes: 10, image_minutes: 10, ponds: [],
      mass_balance: { rain_m3: 0, runoff_m3: 0, stored_m3: 0, outflow_m3: 0, error_pct: 0 }, runtime_s: 0, frames: fstats,
    };
    setCustomFrames([], null);
    const w = new Worker(new URL('./sim/rainWorker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    const t0 = performance.now();
    w.onmessage = (e: MessageEvent<RainMessage>) => {
      const msg = e.data;
      if (msg.kind === 'snapshot') {
        frames.push(frameFromArrays(msg.depth, msg.speed, g.nx));
        const s: SnapStats = msg.stats;
        fstats.push({
          t_min: s.t_min, rain_mm_h: s.rain_mm_h, rain_so_far_mm: s.rain_so_far_mm, wet5_ha: 0, flooded15_ha: s.flooded15_ha, deep30_ha: 0, deep50_ha: s.deep50_ha,
          built15_ha: 0, deepest_m: s.deepest_m, deepest_lon: s.deepest_k >= 0 ? lonOf(s.deepest_k) : 0, deepest_lat: s.deepest_k >= 0 ? latOf(s.deepest_k) : 0, stored_m3: 0,
          h1_ha: 0, h2_ha: 0, h3_ha: 0, h4_ha: 0, h5_ha: 0, h6_ha: 0,
        });
        setCustomFrames(frames, null);
        onUpdate({ def, grid: base.grid as GridMeta & { px0: number; py0: number }, stats: { ...base, frames: fstats.slice() }, totalMin, running: true, progress: msg.progress });
      } else if (msg.kind === 'done') {
        const ponds: Pond[] = msg.ponds.map((p, i) => ({ rank: i + 1, area_m2: Math.round(p.cells * g.dx_m * g.dx_m), volume_m3: Math.round(p.volume), max_depth_m: Math.round(p.maxDepth * 100) / 100, lon: lonOf(p.maxCell), lat: latOf(p.maxCell) }));
        setCustomFrames(frames, { depthCm: msg.maxDepth, hazard: new Uint8Array(msg.maxDepth.length), first15: msg.first15 });
        onUpdate({ def, grid: base.grid as GridMeta, stats: { ...base, ponds, frames: fstats.slice(), runtime_s: Math.round((performance.now() - t0) / 1000), mass_balance: { ...base.mass_balance, error_pct: msg.massErrorPct } }, totalMin, running: false, progress: 1, seconds: msg.seconds });
        w.terminate();
      } else {
        setError(msg.message);
        w.terminate();
      }
    };
    w.postMessage({ nx: g.nx, ny: g.ny, dx: g.dx_m, z: m.z, landcover: m.landcover, buildings: m.buildings, pu: m.pu, classes: g.classes, hyetoMm: h, blockMin: 10, totalSeconds: totalMin * 60 });
    onUpdate({ def, grid: { z: g.z, px0: g.px0, py0: g.py0, nx: g.nx, ny: g.ny, dx_m: g.dx_m, coordinates: g.coordinates }, stats: { ...base, frames: [] }, totalMin, running: true, progress: 0 });
  };

  const stop = () => { worker.current?.terminate(); worker.current = null; if (run) onUpdate({ ...run, running: false }); };
  const rate = mm / hours;

  return (
    <div className="flex flex-col gap-2 text-[12px]">
      <p className="text-slate-600">Choose a rain amount and run the same flood model in your browser. Rain falls only inside PU. To stay quick it runs on an <b>8 m</b> copy of the model (the ready storms use 4 m).</p>
      <div className="grid grid-cols-3 gap-2">
        <label className="flex flex-col gap-0.5">Rain (mm)<input type="number" min={5} max={300} value={mm} onChange={(e) => setMm(Math.max(5, Math.min(300, Number(e.target.value) || 0)))} className="rounded border px-2 py-1" /></label>
        <label className="flex flex-col gap-0.5">Over (hours)<input type="number" min={0.5} max={6} step={0.5} value={hours} onChange={(e) => setHours(Math.max(0.5, Math.min(6, Number(e.target.value) || 0)))} className="rounded border px-2 py-1" /></label>
        <label className="flex flex-col gap-0.5">Then watch (h)<input type="number" min={0.5} max={3} step={0.5} value={after} onChange={(e) => setAfter(Math.max(0.5, Math.min(3, Number(e.target.value) || 0)))} className="rounded border px-2 py-1" /></label>
      </div>
      <div className="flex gap-1">
        {(['peak', 'steady'] as const).map((p) => (
          <button key={p} onClick={() => setPattern(p)} className={`flex-1 rounded border px-2 py-1 ${pattern === p ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-300'}`}>{p === 'peak' ? 'Heavier in the middle' : 'Steady'}</button>
        ))}
      </div>
      <div className="text-[11px] text-slate-500">Average {rate.toFixed(1)} mm/h{pattern === 'peak' ? ', with a burst in the middle (shape of the Lahore IDF curve)' : ', the same every 10 minutes'}. For scale: the 1-in-10-year Lahore storm is 74 mm in 3 h.</div>
      {!running ? (
        <button onClick={start} className="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white">🌧 Make it rain on PU</button>
      ) : (
        <div className="flex flex-col gap-1">
          <div className="h-2 overflow-hidden rounded bg-slate-200"><div className="h-full bg-blue-600 transition-all" style={{ width: `${Math.round((run?.progress ?? 0) * 100)}%` }} /></div>
          <div className="flex items-center justify-between text-[11px] text-slate-600"><span>Computing… {Math.round((run?.progress ?? 0) * 100)}% — the map shows the water as it is computed</span><button onClick={stop} className="rounded border px-2 py-0.5">Stop</button></div>
        </div>
      )}
      {run && !run.running && run.seconds != null && (
        <div className="rounded bg-emerald-50 px-2 py-1 text-[11px] text-emerald-800">Done in {Math.round(run.seconds)} s. Press ▶ to replay it, or try "Where water collects". Water balance error {run.stats.mass_balance.error_pct}%.</div>
      )}
      {error && <div className="rounded bg-red-50 px-2 py-1 text-[11px] text-red-700">{error}</div>}
      <p className="text-[11px] text-slate-400">Same assumptions as the ready storms: no drains, uncalibrated. Results stay in this browser tab only.</p>
    </div>
  );
}
