import { useEffect, useRef } from 'react';

/** Small twinkling stars in the night sky, behind the campus (display only). */
export default function Stars({ on }: { on: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !on) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars: { x: number; y: number; r: number; a: number; ph: number; sp: number; tint: string }[] = [];
    const setup = () => {
      c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr);
      const n = Math.round((c.clientWidth * c.clientHeight) / 4200);
      let seed = 42;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      stars = Array.from({ length: n }, () => {
        const big = rnd() < 0.08;
        return {
          x: rnd() * c.width,
          y: Math.pow(rnd(), 1.4) * c.height, // more stars higher up
          r: (big ? 1.3 + rnd() * 0.9 : 0.5 + rnd() * 0.7) * dpr,
          a: big ? 0.9 : 0.35 + rnd() * 0.5,
          ph: rnd() * Math.PI * 2,
          sp: 0.6 + rnd() * 2.2,
          tint: rnd() < 0.15 ? '255,236,210' : rnd() < 0.3 ? '210,225,255' : '255,255,255',
        };
      });
    };
    setup();
    const x = c.getContext('2d')!;
    let raf = 0, last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 80) return; // ~12 updates a second is enough for a twinkle
      last = t;
      x.clearRect(0, 0, c.width, c.height);
      for (const s of stars) {
        const tw = 0.65 + 0.35 * Math.sin(t / 1000 * s.sp + s.ph);
        x.fillStyle = `rgba(${s.tint},${(s.a * tw).toFixed(3)})`;
        x.beginPath(); x.arc(s.x, s.y, s.r, 0, Math.PI * 2); x.fill();
        if (s.r > 1.6 * dpr) { // a soft cross on the brightest
          x.fillStyle = `rgba(${s.tint},${(0.25 * tw).toFixed(3)})`;
          x.fillRect(s.x - s.r * 3, s.y - 0.4 * dpr, s.r * 6, 0.8 * dpr);
          x.fillRect(s.x - 0.4 * dpr, s.y - s.r * 3, 0.8 * dpr, s.r * 6);
        }
      }
    };
    raf = requestAnimationFrame(draw);
    window.addEventListener('resize', setup);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', setup); };
  }, [on]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-[1500ms] ${on ? 'opacity-100' : 'opacity-0'}`} />;
}
