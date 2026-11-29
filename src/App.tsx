import { useEffect, useMemo, useRef, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import PuMap, { type MapLabel } from './PuMap';
import Timeline from './Timeline';
import AboutData from './AboutData';
import { asset, DEPTH_STOPS, HAZARD, loadFrame, loadMax, paint, paintMax, type Frame, type StormDef, type StormStats } from './frames';

interface GridMeta { z: number; px0: number; py0: number; nx: number; ny: number; dx_m: number; coordinates: [number, number][] }
interface StormIndex { storms: StormDef[]; idf: { citation: string; station: string } }

const fmtT = (m: number) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const rpLabel = (rp?: number) => (rp ? `1 in ${rp} years` : '');
type View = 'depth' | 'hazard' | 'max';

export default function App() {
  const [index, setIndex] = useState<StormIndex | null>(null);
  const [grid, setGrid] = useState<GridMeta | null>(null);
  const [stormId, setStormId] = useState('d10_3h');
  const [stats, setStats] = useState<StormStats | null>(null);
  const [tMin, setTMin] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(5); // simulated minutes per second
  const [view, setView] = useState<View>('depth');
  const [satellite, setSatellite] = useState(false);
  const [b3d, setB3d] = useState(true);
  const [tab, setTab] = useState<'storms' | 'about'>('storms');
  const [version, setVersion] = useState(0);
  const [probe, setProbe] = useState<string | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const puBounds = useRef<[[number, number], [number, number]] | null>(null);
  const canvas = useMemo(() => document.createElement('canvas'), []);

  useEffect(() => {
    fetch(asset('data/storms/index.json')).then((r) => r.json()).then(setIndex).catch(() => setIndex({ storms: [], idf: { citation: '', station: '' } }));
    fetch(asset('data/grid.json')).then((r) => r.json()).then(setGrid);
  }, []);
  const storms = index?.storms ?? [];
  const storm = storms.find((s) => s.id === stormId) ?? null;

  useEffect(() => {
    setStats(null); setTMin(0); setPlaying(false); setProbe(null);
    fetch(asset(`data/storms/${stormId}/stats.json?b=${typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev'}`)).then((r) => (r.ok ? r.json() : null)).then(setStats).catch(() => setStats(null));
  }, [stormId]);

  const total = storm ? (storm.duration_h + 3) * 60 : 0;

  // playback
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTMin((t) => {
        const n = t + dt * speed;
        if (n >= total) { setPlaying(false); return total; }
        return n;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total]);

  // paint the water
  const lastPaint = useRef(0);
  const frameCache = useRef<{ key: string; a: Frame; b: Frame } | null>(null);
  useEffect(() => {
    if (!stats || !grid) return;
    if (canvas.width !== grid.nx) { canvas.width = grid.nx; canvas.height = grid.ny; }
    const ctx = canvas.getContext('2d')!;
    let dead = false;
    const now = performance.now();
    if (playing && now - lastPaint.current < 90) return;
    lastPaint.current = now;
    (async () => {
      const out = ctx.createImageData(grid.nx, grid.ny);
      if (view === 'max') {
        const mx = await loadMax(stormId);
        if (dead) return;
        paintMax(out, mx, false);
      } else {
        const step = stats.image_minutes;
        const nImg = Math.floor(total / step);
        const f0 = Math.min(nImg, Math.floor(tMin / step));
        const f1 = Math.min(nImg, f0 + 1);
        const key = `${stormId}/${f0}/${f1}`;
        let pair = frameCache.current?.key === key ? frameCache.current : null;
        if (!pair) {
          const [a, b] = await Promise.all([loadFrame(stormId, f0), loadFrame(stormId, f1)]);
          pair = { key, a, b };
          frameCache.current = pair;
          loadFrame(stormId, Math.min(nImg, f1 + 1)).catch(() => {});
        }
        if (dead) return;
        paint(out, pair.a, pair.b, f1 === f0 ? 0 : (tMin - f0 * step) / step, view, now / 1000);
      }
      ctx.putImageData(out, 0, 0);
      setVersion((v) => v + 1);
    })().catch(() => {});
    return () => { dead = true; };
  }, [stats, grid, tMin, view, stormId, playing, canvas, total]);

  const fr = useMemo(() => {
    if (!stats) return null;
    const i = Math.min(stats.frames.length - 1, Math.max(0, Math.round(tMin / stats.frame_minutes)));
    return stats.frames[i];
  }, [stats, tMin]);
  const peak = useMemo(() => (stats ? stats.frames.reduce((a, f) => (f.flooded15_ha > a.flooded15_ha ? f : a), stats.frames[0]) : null), [stats]);

  const labels: MapLabel[] = useMemo(() => {
    if (!stats) return [];
    if (view === 'max') return stats.ponds.slice(0, 5).map((p) => ({ lon: p.lon, lat: p.lat, text: `Pool ${p.rank} · ${Math.round(p.max_depth_m * 100)} cm` }));
    if (fr && fr.deepest_m >= 0.15) return [{ lon: fr.deepest_lon, lat: fr.deepest_lat, text: `Deepest now · ${Math.round(fr.deepest_m * 100)} cm` }];
    return [];
  }, [stats, view, fr]);

  const onClickCell = async (lon: number, lat: number) => {
    if (!grid || !stats) return;
    const W = 256 * 2 ** grid.z;
    const x = ((lon + 180) / 360) * W - grid.px0;
    const r = (lat * Math.PI) / 180;
    const y = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * W - grid.py0;
    const i = Math.floor(x), j = Math.floor(y);
    if (i < 0 || j < 0 || i >= grid.nx || j >= grid.ny) { setProbe(null); return; }
    const k = j * grid.nx + i;
    const step = stats.image_minutes;
    const f0 = Math.round(tMin / step);
    const [fa, mx] = await Promise.all([loadFrame(stormId, Math.min(Math.floor(total / step), f0)), loadMax(stormId)]);
    const now = fa.depthCm[k], deepest = mx.depthCm[k], first = mx.first15[k];
    setProbe(`Model depth here at ${fmtT(f0 * step)}: ${now} cm · deepest in this storm: ${deepest} cm · ${first === 255 ? 'never reaches 15 cm' : `reaches 15 cm at ${fmtT(first * 10)}`}`);
  };

  const flyPond = (lon: number, lat: number) => mapRef.current?.flyTo({ center: [lon, lat], zoom: 17.2, pitch: 55, duration: 1500 });
  const openHa = stats?.pu.open_ha ?? 1;

  return (
    <div className="min-h-screen p-2 text-slate-800">
      <div className="grid gap-2 lg:grid-cols-[290px_minmax(0,1fr)_200px]" style={{ minHeight: 'calc(100vh - 16px)' }}>
        {/* ------------ left ------------ */}
        <aside className="flex flex-col gap-2 rounded-lg bg-white p-3 shadow">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">University of the Punjab, Lahore</div>
            <h1 className="text-lg font-bold leading-tight">Rain flood map</h1>
            <div className="mt-1 rounded border border-red-300 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">DEMO – Uncalibrated, not for decisions or emergency use</div>
          </div>
          <div className="flex gap-3 border-b text-sm">
            {(['storms', 'about'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 pb-1 ${tab === t ? 'border-slate-900 font-semibold' : 'border-transparent text-slate-500'}`}>{t === 'storms' ? 'Storms' : 'About data'}</button>
            ))}
          </div>
          {tab === 'storms' ? (
            <div className="flex flex-col gap-1.5 overflow-auto">
              {(['example', 'project'] as const).map((g) => (
                <div key={g} className="flex flex-col gap-1.5">
                  <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{g === 'example' ? 'Design storms (PMD Jail Road IDF)' : 'Project scenarios'}</div>
                  {storms.filter((s) => s.group === g).map((s) => (
                    <button key={s.id} disabled={!s.has_results} onClick={() => setStormId(s.id)}
                      className={`rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-40 ${s.id === stormId ? 'border-blue-500 ring-2 ring-blue-200' : 'border-slate-200 hover:bg-slate-50'}`}>
                      <div>{s.name}{s.rp ? ` (${rpLabel(s.rp)})` : ''}</div>
                      <div className="text-[11px] text-slate-500">{s.total_mm} mm / {s.duration_h} h{!s.has_results && ' · results coming'}</div>
                    </button>
                  ))}
                </div>
              ))}
              {storm && (
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  Rain falls only inside the red PU boundary, the same amount everywhere at each moment. The water then runs over the ground (GEM-15 terrain on a {stats ? stats.grid.dx_m.toFixed(1) : '4'} m grid), around the buildings, and collects in low places. No drains.
                </p>
              )}
            </div>
          ) : (
            <AboutData stats={stats} />
          )}
        </aside>

        {/* ------------ map ------------ */}
        <section className="flex min-w-0 flex-col gap-2">
          <div className="relative min-h-[480px] flex-1 overflow-hidden rounded-lg bg-white shadow">
            {grid && <PuMap canvas={canvas} coordinates={grid.coordinates} version={version} satellite={satellite} buildings3d={b3d} labels={labels} onMap={(m, pb) => { mapRef.current = m; puBounds.current = pb; }} onClickCell={onClickCell} />}
            <div className="pointer-events-none absolute left-2 top-2 rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow">DEMO – Uncalibrated, not for decisions or emergency use</div>
            {storm && (
              <div className="pointer-events-none absolute right-2 top-2 rounded-lg bg-slate-900/85 px-3 py-1.5 text-white shadow">
                <div className="text-[10px] uppercase tracking-wide text-slate-300">{view === 'max' ? 'Deepest water in the whole storm' : 'Time since the rain began'}</div>
                {view !== 'max' && <div className="text-2xl font-bold tabular-nums">{fmtT(tMin)} <span className="text-xs font-normal text-slate-300">h:min</span></div>}
                <div className="text-[11px] text-slate-200">{view === 'max' && storm ? `${storm.total_mm} mm in ${storm.duration_h} h, then ${3} h after` : fr ? (fr.rain_mm_h > 0 ? `Raining ${fr.rain_mm_h} mm/h` : tMin > 0 ? 'Rain has stopped' : 'Ready') : 'Loading…'}</div>
              </div>
            )}
            {probe && (
              <div className="absolute left-2 top-9 max-w-[70%] rounded bg-white/95 px-2 py-1 text-[11px] text-slate-700 shadow">
                {probe} <button className="ml-2 text-slate-400" onClick={() => setProbe(null)}>✕</button>
              </div>
            )}
            {storm && !stats && <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-500">Results for this storm are not ready yet.</div>}
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white px-2 py-1.5 text-[11px] shadow">
            <button aria-label={playing ? 'Pause' : 'Play'} disabled={!stats || view === 'max'} onClick={() => { if (tMin >= total) setTMin(0); setPlaying((p) => !p); }} className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white disabled:opacity-40">{playing ? '❚❚' : '▶'}</button>
            {[2, 5, 10].map((s) => <Chip key={s} on={speed === s} onClick={() => setSpeed(s)}>{s} min/s</Chip>)}
            <span className="mx-1 h-4 w-px bg-slate-200" />
            <Chip on={view === 'depth'} onClick={() => setView('depth')}>Water depth</Chip>
            <Chip on={view === 'hazard'} onClick={() => setView('hazard')}>Hazard</Chip>
            <Chip on={view === 'max'} onClick={() => { setPlaying(false); setView('max'); }}>Where water collects</Chip>
            <span className="mx-1 h-4 w-px bg-slate-200" />
            <Chip on={b3d} onClick={() => setB3d((v) => !v)}>3D buildings &amp; trees</Chip>
            <Chip on={satellite} onClick={() => setSatellite((v) => !v)}>Satellite</Chip>
            <span className="ml-auto" />
            <button className="rounded-full border border-slate-400 px-3 py-1 font-medium" onClick={() => puBounds.current && mapRef.current?.fitBounds(puBounds.current, { padding: 30, pitch: 45, bearing: -20 })}>⌂ Whole campus</button>
            <a href="#details" className="rounded-full border border-slate-300 px-2 py-1 text-slate-700">↓ Chart &amp; details</a>
          </div>
        </section>

        {/* ------------ right ------------ */}
        <aside className="flex flex-col gap-2 rounded-lg bg-white p-3 text-sm shadow">
          {view !== 'max' && fr ? (
            <>
              <Stat label="Raining now" value={fr.rain_mm_h.toFixed(1)} unit="mm/h" />
              <Stat label="Rain so far" value={fr.rain_so_far_mm.toFixed(0)} unit="mm" />
              <Stat label="Flooded ≥ 15 cm" value={fr.flooded15_ha.toFixed(1)} unit={`ha · ${Math.round((fr.flooded15_ha / openHa) * 100)}% of open ground`} />
              <Stat label="Deep water ≥ 50 cm" value={fr.deep50_ha.toFixed(2)} unit="ha" />
              <Stat label="Deepest point" value={fr.deepest_m.toFixed(2)} unit="m" />
            </>
          ) : stats && peak ? (
            <>
              <Stat label="Most flooded (≥ 15 cm)" value={peak.flooded15_ha.toFixed(1)} unit={`ha at ${fmtT(peak.t_min)}`} />
              <Stat label="Deepest anywhere" value={Math.max(...stats.frames.map((f) => f.deepest_m)).toFixed(2)} unit="m" />
              <Stat label="Biggest pool" value={stats.ponds[0] ? String(Math.round(stats.ponds[0].area_m2)) : '0'} unit="m²" />
            </>
          ) : null}
          <div className="mt-1 border-t pt-2">
            {view === 'hazard' ? (
              <div className="flex flex-col gap-1 text-[11px]">
                <div className="font-medium text-slate-600">Hazard (ARR 2019)</div>
                {HAZARD.map((h) => (
                  <div key={h.cls} className="flex items-start gap-1.5"><span className="mt-0.5 h-3 w-3 shrink-0 rounded-sm" style={{ background: h.color }} /><span><b>{h.label}</b> {h.who}</span></div>
                ))}
              </div>
            ) : (
              <div className="text-[11px]">
                <div className="font-medium text-slate-600">{view === 'max' ? 'Deepest water during the storm (model)' : 'Water depth (model)'}</div>
                <div className="mt-1 flex h-3 overflow-hidden rounded">{DEPTH_STOPS.map((s) => <div key={s.m} className="flex-1" style={{ background: s.color }} />)}</div>
                <div className="flex justify-between text-[9px] text-slate-500">{DEPTH_STOPS.map((s) => <span key={s.m}>{s.label}</span>)}</div>
              </div>
            )}
            <div className="mt-2 flex items-center gap-1.5 text-[11px]"><span className="h-0.5 w-5 bg-red-600" /> PU boundary (rain falls only inside)</div>
            <div className="mt-1 text-[10px] text-slate-400">Click anywhere on the map for the model depth there.</div>
          </div>
        </aside>
      </div>

      {/* ------------ details ------------ */}
      <section id="details" className="mt-2 grid gap-2 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="rounded-lg bg-white p-3 shadow">
          <div className="text-sm font-semibold">Rain and flooded area over time <span className="font-normal text-slate-400">— click the chart to jump to that moment</span></div>
          {storm && stats && <Timeline storm={storm} frames={stats.frames} tMin={tMin} onSeek={(t) => { setView((v) => (v === 'max' ? 'depth' : v)); setTMin(t); }} tall />}
        </div>
        <div className="rounded-lg bg-white p-3 text-sm shadow">
          <div className="font-semibold">Where the water collects most</div>
          <div className="text-[11px] text-slate-500">Biggest pools of water ≥ 15 cm at their deepest, inside PU. Click a row to fly there.</div>
          <table className="mt-2 w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th>#</th><th>Deepest</th><th>Area</th><th>Water</th></tr></thead>
            <tbody>
              {stats?.ponds.map((p) => (
                <tr key={p.rank} className="cursor-pointer border-t hover:bg-slate-50" onClick={() => { setView('max'); flyPond(p.lon, p.lat); }}>
                  <td className="py-1">{p.rank}</td><td>{Math.round(p.max_depth_m * 100)} cm</td><td>{p.area_m2.toLocaleString()} m²</td><td>{p.volume_m3.toLocaleString()} m³</td>
                </tr>
              ))}
            </tbody>
          </table>
          {stats && (
            <div className="mt-3 border-t pt-2 text-[11px] text-slate-500">
              Water balance: rain {stats.mass_balance.rain_m3.toLocaleString()} m³, after soaking in {stats.mass_balance.runoff_m3.toLocaleString()} m³; left the campus area {stats.mass_balance.outflow_m3.toLocaleString()} m³; error {stats.mass_balance.error_pct}%. PU area {stats.pu.area_ha} ha, of which buildings {stats.pu.building_ha} ha.
            </div>
          )}
        </div>
      </section>
      <footer className="mt-2 px-1 text-[11px] text-slate-500">
        Research prototype, not an official warning service. For weather warnings follow the Pakistan Meteorological Department and PDMA Punjab.
      </footer>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={`rounded-full border px-2.5 py-1 ${on ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>{children}</button>;
}
function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div>
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="text-xl font-semibold leading-tight tabular-nums">{value} <span className="text-[11px] font-normal text-slate-500">{unit}</span></div>
    </div>
  );
}
