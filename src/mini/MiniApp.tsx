import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Mini, type SceneData } from './engine';
import RainSky from '../RainSky';
import { asset, type StormDef, type StormStats } from '../frames';

const bust = () => `?b=${typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev'}`;
const fmtT = (m: number) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

/** one model frame as R = depth code, G = speed (2 cm/s steps) */
const frameCache = new Map<string, Promise<Uint8Array>>();
function loadRG(id: string, f: number): Promise<Uint8Array> {
  const key = `${id}/${f}`;
  if (!frameCache.has(key)) {
    const p = new Promise<Uint8Array>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const x = c.getContext('2d', { willReadFrequently: true })!;
        x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        const out = new Uint8Array(c.width * c.height * 2);
        for (let k = 0, o = 0; k < c.width * c.height; k++, o += 4) { out[k * 2] = d[o]; out[k * 2 + 1] = d[o + 1]; }
        resolve(out);
      };
      img.onerror = () => reject(new Error('frame'));
      img.src = asset(`data/storms/${id}/f${String(f).padStart(3, '0')}.png${bust()}`);
    });
    p.catch(() => frameCache.delete(key));
    frameCache.set(key, p);
  }
  return frameCache.get(key)!;
}

const lowPowerGuess = () => ((navigator.hardwareConcurrency || 8) <= 4) || (((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8) <= 4) || window.innerWidth < 700;

export default function MiniApp() {
  const el = useRef<HTMLDivElement | null>(null);
  const mini = useRef<Mini | null>(null);
  const [loading, setLoading] = useState('Loading the campus…');
  const [storms, setStorms] = useState<StormDef[]>([]);
  const [stormId, setStormId] = useState('d10_3h');
  const [stats, setStats] = useState<StormStats | null>(null);
  const [tMin, setTMin] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [opt, setOpt] = useState({ tilt: true, traffic: true, birds: true, flood: true, rain: true, lightning: true });
  const [panel, setPanel] = useState(true);

  // build the scene
  useEffect(() => {
    let dead = false;
    const lp = lowPowerGuess();
    (async () => {
      const [data, hImg, gTex] = await Promise.all([
        fetch(asset('data/mini/scene.json')).then((r) => r.json()) as Promise<SceneData>,
        new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = asset('data/mini/height.png'); }),
        new THREE.TextureLoader().loadAsync(asset('data/mini/ground.webp')),
      ]);
      if (dead || !el.current) return;
      setLoading('Building the 3D model…');
      await new Promise((r) => setTimeout(r, 30));
      mini.current = new Mini(el.current, data, hImg, gTex, lp);
      (window as unknown as { __mini?: Mini }).__mini = mini.current;
      setLoading('');
    })().catch((e) => setLoading(`Could not load the 3D model (${(e as Error).message ?? e}).`));
    fetch(asset('data/storms/index.json')).then((r) => r.json()).then((j) => setStorms((j.storms as StormDef[]).filter((s) => s.has_results))).catch(() => {});
    return () => { dead = true; mini.current?.dispose(); mini.current = null; };
  }, []);

  useEffect(() => {
    setStats(null); setTMin(0); setPlaying(false);
    fetch(asset(`data/storms/${stormId}/stats.json${bust()}`)).then((r) => r.json()).then(setStats).catch(() => setStats(null));
  }, [stormId]);
  const storm = storms.find((s) => s.id === stormId);
  useEffect(() => { if (storms.length && !storms.some((s) => s.id === stormId)) setStormId(storms[0].id); }, [storms, stormId]);
  const total = storm ? (storm.duration_h + 3) * 60 : 0;

  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      setTMin((t) => { const n = t + dt * speed; if (n >= total) { setPlaying(false); return total; } return n; });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total]);

  // water frames → GPU
  useEffect(() => {
    const m = mini.current;
    if (!m || !stats) return;
    let dead = false;
    const step = stats.image_minutes, nImg = Math.floor(total / step);
    const f0 = Math.min(nImg, Math.floor(tMin / step)), f1 = Math.min(nImg, f0 + 1);
    Promise.all([loadRG(stormId, f0), loadRG(stormId, f1)]).then(([a, b]) => {
      if (dead) return;
      m.setFlood({ nx: stats.grid.nx, ny: stats.grid.ny, a, b, w: f1 === f0 ? 0 : (tMin - f0 * step) / step });
      loadRG(stormId, Math.min(nImg, f1 + 1)).catch(() => {});
    }).catch(() => {});
    return () => { dead = true; };
  }, [tMin, stats, stormId, total, loading]);

  useEffect(() => {
    const m = mini.current;
    if (!m) return;
    m.options.tilt = opt.tilt; m.options.traffic = opt.traffic; m.options.birds = opt.birds; m.options.flood = opt.flood;
    const fl = m.scene.getObjectByName('flood');
    if (fl) fl.visible = opt.flood;
  }, [opt, loading]);

  const fr = useMemo(() => (stats ? stats.frames[Math.min(stats.frames.length - 1, Math.max(0, Math.round(tMin / stats.frame_minutes)))] : null), [stats, tMin]);
  const rain = fr && (playing || tMin > 0) ? fr.rain_mm_h : 0;
  const end = storm ? storm.duration_h * 60 : 0;
  const wet = tMin <= 0 ? 0 : tMin <= end ? Math.min(1, tMin / 20) : Math.max(0, 1 - (tMin - end) / 60);
  const Btn = ({ on, k, children }: { on: boolean; k: keyof typeof opt; children: React.ReactNode }) => (
    <button onClick={() => setOpt((o) => ({ ...o, [k]: !o[k] }))} className={`rounded-full border px-2.5 py-1 text-[11px] ${on ? 'border-sky-500 bg-sky-50 text-sky-800' : 'border-slate-300 bg-white/80 text-slate-600'}`}>{children}</button>
  );

  return (
    <div className="fixed inset-0 select-none font-sans text-slate-800">
      <div ref={el} className="absolute inset-0" />
      {opt.rain && <RainSky rateMmH={rain} lightning={opt.lightning} wetness={wet} />}
      {loading && <div className="absolute inset-0 flex items-center justify-center bg-[#dfe8f0] text-sm text-slate-600">{loading}</div>}

      <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 drop-shadow-sm">University of the Punjab</div>
        <div className="text-2xl font-black leading-none tracking-tight text-slate-900 drop-shadow-sm">PU in Miniature</div>
        <div className="mt-1 w-fit rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow">DEMO – Uncalibrated, not for decisions or emergency use</div>
      </div>

      {storm && (
        <div className="pointer-events-none absolute right-3 top-3 rounded-xl bg-slate-900/80 px-4 py-2 text-white shadow-lg backdrop-blur">
          <div className="text-[10px] uppercase tracking-wide text-slate-300">Time since the rain began</div>
          <div className="text-3xl font-bold tabular-nums">{fmtT(tMin)}</div>
          <div className="text-[11px] text-slate-200">{fr ? (tMin <= 0 && !playing ? 'Press ▶ to start the storm' : fr.rain_mm_h > 0 ? `Raining ${fr.rain_mm_h} mm/h` : 'Rain has stopped') : ''}</div>
          {fr && <div className="mt-1 text-[11px] text-sky-200">Flooded ≥ 15 cm: <b>{fr.flooded15_ha.toFixed(1)} ha</b> · deepest {Math.round(fr.deepest_m * 100)} cm</div>}
        </div>
      )}

      {panel ? (
        <div className="absolute bottom-3 left-3 right-3 mx-auto flex max-w-4xl flex-wrap items-center gap-1.5 rounded-2xl bg-white/85 px-3 py-2 shadow-xl backdrop-blur">
          <button aria-label={playing ? 'Pause' : 'Play'} disabled={!stats} onClick={() => { if (tMin >= total) setTMin(0); setPlaying((p) => !p); }} className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-600 text-white shadow disabled:opacity-40">{playing ? '❚❚' : '▶'}</button>
          <select value={stormId} onChange={(e) => setStormId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[12px]">
            {storms.map((s) => <option key={s.id} value={s.id}>{s.name}{s.rp ? ` (1 in ${s.rp} yr)` : ''} · {s.total_mm} mm / {s.duration_h} h</option>)}
          </select>
          <input type="range" min={0} max={total} step={1} value={tMin} onChange={(e) => { setPlaying(false); setTMin(Number(e.target.value)); }} className="w-40 accent-sky-600" aria-label="Time" />
          {[2, 5, 10].map((s) => <button key={s} onClick={() => setSpeed(s)} className={`rounded-full border px-2 py-1 text-[11px] ${speed === s ? 'border-sky-500 bg-sky-50 text-sky-800' : 'border-slate-300'}`}>{s} min/s</button>)}
          <span className="mx-1 h-4 w-px bg-slate-300" />
          <Btn on={opt.flood} k="flood">Flood water</Btn>
          <Btn on={opt.traffic} k="traffic">Traffic</Btn>
          <Btn on={opt.birds} k="birds">Birds</Btn>
          <Btn on={opt.rain} k="rain">Rain</Btn>
          <Btn on={opt.lightning} k="lightning">Lightning</Btn>
          <Btn on={opt.tilt} k="tilt">Tilt-shift</Btn>
          <button onClick={() => mini.current?.home()} className="rounded-full border border-slate-400 px-2.5 py-1 text-[11px] font-medium">⌂ Whole campus</button>
          <a href="./index.html" className="ml-auto rounded-full bg-slate-900 px-3 py-1 text-[11px] font-medium text-white">Flood dashboard →</a>
          <button onClick={() => setPanel(false)} className="text-[11px] text-slate-400" aria-label="Hide controls">▾</button>
        </div>
      ) : (
        <button onClick={() => setPanel(true)} className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-3 py-1 text-[11px] shadow">▴ Controls</button>
      )}

      <div className="pointer-events-none absolute right-3 top-32 max-w-[230px] text-right text-[10px] leading-snug text-slate-600 drop-shadow-sm">
        Water: PU rain-flood model (4 m, uncalibrated, no drains). Ground: GEM-15, ESA WorldCover. Buildings: Overture Maps (heights assumed). Roads, canal: © OpenStreetMap. Traffic, birds, colours: illustrative.
      </div>
    </div>
  );
}
