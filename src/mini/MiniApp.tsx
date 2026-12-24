import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Mini, type SceneData } from './engine';
import { asset } from './asset';
import Moon from './Moon';
import { Finder } from './Finder';
import { highlight } from './locate';
import type { Destination } from './destinations';
import Stars from './Stars';

const Walk = lazy(() => import('./walk/Walk'));
const lowPowerGuess = () =>
  (navigator.hardwareConcurrency || 8) <= 4 ||
  ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ||
  window.innerWidth < 700;

/** Punjab University as a 3D miniature: the map only, by day or by night. */
export default function MiniApp() {
  const el = useRef<HTMLDivElement | null>(null);
  const mini = useRef<Mini | null>(null);
  const [loading, setLoading] = useState('Loading the campus…');
  const [night, setNight] = useState(false);
  const [opt, setOpt] = useState({ tilt: true, traffic: true, birds: true, students: true });
  const [walk, setWalk] = useState<HTMLAudioElement | null>(null);
  const [finder, showFinder] = useState(false);
  const [selected, select] = useState<Destination | null>(null);
  const [wide, setWide] = useState(false);
  const [start, setStart] = useState<Destination | null>(null);
  const pin = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mini.current && pin.current && selected)
      return highlight(mini.current, selected, pin.current, wide);
  }, [selected, wide]);
  function reset() {
    select(null);
    mini.current?.home();
  }
  function enter(destination: Destination | null = null) {
    setStart(destination);
    if (!mini.current || walk) return;
    const audio = new Audio(asset('data/mini/breeze.mp3'));
    audio.loop = true;
    audio.volume = 0.21;
    void audio.play().catch(() => {});
    mini.current.walking = true;
    setWalk(audio);
  }
  function leave() {
    walk?.pause();
    if (mini.current) mini.current.walking = false;
    setWalk(null);
  }
  const [panel, setPanel] = useState(true);

  useEffect(() => {
    let dead = false;
    const lp = lowPowerGuess();
    (async () => {
      const [data, hImg, gTex] = await Promise.all([
        fetch(asset('data/mini/scene.json')).then((r) => r.json()) as Promise<SceneData>,
        new Promise<HTMLImageElement>((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = asset('data/mini/height.webp');
        }),
        new THREE.TextureLoader().loadAsync(asset('data/mini/ground.webp')),
      ]);
      if (dead || !el.current) {
        gTex.dispose();
        return;
      }
      setLoading('Building the 3D model…');
      await new Promise((r) => setTimeout(r, 30));
      if (dead || !el.current) {
        gTex.dispose();
        return;
      }
      mini.current = new Mini(el.current, data, hImg, gTex, lp);
      (window as unknown as { __mini?: Mini }).__mini = mini.current;
      setLoading('');
    })().catch((e) => setLoading(`Could not load the 3D model (${(e as Error).message ?? e}).`));
    return () => {
      dead = true;
      mini.current?.dispose();
      mini.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mini.current;
    if (!m) return;
    m.options.tilt = opt.tilt;
    m.options.traffic = opt.traffic;
    m.options.birds = opt.birds;
    m.options.students = opt.students;
    m.nightTarget = night ? 1 : 0;
  }, [opt, night, loading]);

  const Btn = ({ on, k, children }: { on: boolean; k: keyof typeof opt; children: React.ReactNode }) => (
    <button
      onClick={() => setOpt((o) => ({ ...o, [k]: !o[k] }))}
      className={`rounded-full border px-2.5 py-1 text-[11px] ${on ? 'border-sky-500 bg-sky-50 text-sky-800' : 'border-slate-300 bg-white/80 text-slate-600'}`}
    >
      {children}
    </button>
  );
  const ink = night ? 'text-slate-100' : 'text-slate-900';

  return (
    <div className="fixed inset-0 select-none font-sans text-slate-800">
      <div inert={!!walk} className="absolute inset-0">
        {/* the sky, behind the transparent 3D canvas: day blue-grey, night deep blue with stars and the full moon */}
        <div
          aria-hidden
          className="absolute inset-0 transition-[background] duration-[1500ms]"
          style={{
            background: night
              ? 'linear-gradient(#050a18, #0b1426 55%, #141d33)'
              : 'linear-gradient(#4f9fe0, #8cc4ef 55%, #cfe6f7)',
          }}
        />
        {/* soft white clouds drifting across the day sky (display only) */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-[1500ms]"
          style={{ opacity: night ? 0 : 1 }}
        >
          {[
            [6, 8, 260, 0],
            [38, 4, 200, -18],
            [64, 13, 300, -36],
            [20, 22, 180, -50],
            [82, 26, 220, -9],
          ].map(([l, t, w, d], i) => (
            <div
              key={i}
              className="mini-cloud"
              style={{ left: `${l}%`, top: `${t}%`, width: w, height: w * 0.32, animationDelay: `${d}s` }}
            />
          ))}
        </div>
        <Stars on={night} />
        {/* full moon in the night sky (display only) */}
        <div
          aria-hidden
          className={`pointer-events-none absolute left-[62%] top-[11%] transition-opacity duration-[1500ms] ${night ? 'opacity-100' : 'opacity-0'}`}
        >
          <div
            className="absolute -inset-16 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(220,230,255,0.28) 0%, rgba(160,180,230,0.12) 35%, rgba(0,0,0,0) 70%)',
            }}
          />
          <Moon size={typeof window !== 'undefined' && window.innerWidth < 700 ? 84 : 104} />
        </div>
        <div ref={el} className="absolute inset-0" />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#dfe8f0] text-sm text-slate-600">
            {loading}
          </div>
        )}

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
          <div
            className={`text-[11px] font-semibold uppercase tracking-wider drop-shadow-sm ${night ? 'text-slate-300' : 'text-slate-600'}`}
          >
            University of the Punjab, Lahore
          </div>
          <div className={`text-2xl font-black leading-none tracking-tight drop-shadow-sm ${ink}`}>
            PU in Miniature
          </div>
          <div
            className={`mt-1 w-fit rounded px-2 py-0.5 text-[11px] font-medium shadow ${night ? 'bg-white/15 text-slate-100' : 'bg-white/80 text-slate-700'}`}
          >
            Illustrative 3D map – building heights, colours, lights, traffic, students and birds are not
            real
          </div>
        </div>

        {!loading && (
          <div className="pu-map-actions">
            <button type="button" onClick={() => enter()}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffda93"
                strokeWidth="2.1"
                strokeLinecap="round"
              >
                <circle cx="14" cy="4" r="1.65" />
                <path d="M6 13l2-4 5-2 2 4 4 1M13 7l-2 7 4 3 1 5M11 14l-2 4-4 3" />
              </svg>
              Campus walk
            </button>
            <button onClick={() => showFinder(true)}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
              </svg>
              Find department
            </button>
          </div>
        )}
        {finder && (
          <Finder
            onClose={() => showFinder(false)}
            onPick={(d) => {
              showFinder(false);
              setWide(false);
              select(d);
            }}
          />
        )}
        {selected && (
          <>
            <div className="pu-pin" ref={pin}>
              {selected.name}
            </div>
            <aside className="pu-detail">
              <button onClick={reset} aria-label="Clear destination">
                ×
              </button>
              <strong>{selected.name}</strong>
              Approx. {selected.metres.toLocaleString('en-US')} m from Gate 1 ·{' '}
              <a href={selected.source} target="_blank" rel="noreferrer">
                Source
              </a>
              <div>
                <button onClick={() => setWide(!wide)}>{wide ? 'Zoom to building' : 'Gate 1 route'}</button>
                <button onClick={() => enter(selected)}>Walk here</button>
              </div>
            </aside>
          </>
        )}
        {panel ? (
          <div className="absolute bottom-3 left-3 right-3 mx-auto flex max-w-2xl flex-wrap items-center gap-1.5 rounded-2xl bg-white/85 px-3 py-2 shadow-xl backdrop-blur">
            <div className="flex overflow-hidden rounded-full border border-slate-300 text-[12px]">
              <button
                onClick={() => setNight(false)}
                className={`px-3 py-1 ${!night ? 'bg-amber-100 font-semibold text-amber-900' : 'text-slate-600'}`}
              >
                ☀ Day
              </button>
              <button
                onClick={() => setNight(true)}
                className={`px-3 py-1 ${night ? 'bg-indigo-900 font-semibold text-white' : 'text-slate-600'}`}
              >
                ☾ Night
              </button>
            </div>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <Btn on={opt.traffic} k="traffic">
              Traffic
            </Btn>
            <Btn on={opt.birds} k="birds">
              Birds
            </Btn>
            <Btn on={opt.students} k="students">
              Students
            </Btn>
            <Btn on={opt.tilt} k="tilt">
              Tilt-shift
            </Btn>
            <button
              onClick={reset}
              className="ml-auto rounded-full border border-slate-400 px-2.5 py-1 text-[11px] font-medium"
            >
              ⌂ Whole campus
            </button>
            <button
              onClick={() => setPanel(false)}
              className="text-[11px] text-slate-400"
              aria-label="Hide controls"
            >
              ▾
            </button>
            <div className="w-full text-[9px] leading-tight text-slate-500 sm:hidden">
              GEM-15, ESA WorldCover, Overture Maps (heights assumed), © OpenStreetMap
            </div>
          </div>
        ) : (
          <button
            onClick={() => setPanel(true)}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-3 py-1 text-[11px] shadow"
          >
            ▴ Controls
          </button>
        )}

        <div
          className={`pointer-events-none absolute right-3 top-3 hidden max-w-[240px] lg:block text-right text-[10px] leading-snug drop-shadow-sm ${night ? 'text-slate-400' : 'text-slate-600'}`}
        >
          Ground: GEM-15, ESA WorldCover. Buildings: Overture Maps (heights assumed). Roads, canal: ©
          OpenStreetMap. Drag to move, scroll to zoom, right-drag to turn.
        </div>
      </div>
      {walk && mini.current && (
        <Suspense
          fallback={
            <button onClick={leave} className="absolute inset-0 bg-slate-900/75 text-white">
              Opening campus walk… · Cancel
            </button>
          }
        >
          <Walk start={start} mini={mini.current} leave={leave} audio={walk} />
        </Suspense>
      )}
    </div>
  );
}
