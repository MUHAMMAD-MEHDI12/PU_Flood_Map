import { useEffect, useRef } from 'react';

/**
 * A full moon drawn on a canvas: the dark "maria" in their real places on the near side
 * (Imbrium, Serenitatis, Tranquillitatis, Crisium, Fecunditatis, Nectaris, Nubium, Humorum,
 * Oceanus Procellarum, Frigoris), bright Tycho with its rays, Copernicus and Kepler,
 * and a little limb darkening. Display only.
 */
export default function Moon({ size = 96 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3); // full phone-screen sharpness
    const S = Math.round(size * dpr);
    c.width = S; c.height = S;
    const x = c.getContext('2d')!;
    const R = S / 2;
    const P = (u: number, v: number): [number, number] => [R + u * R * 0.98, R + v * R * 0.98];
    x.save();
    x.beginPath(); x.arc(R, R, R * 0.98, 0, Math.PI * 2); x.clip();
    // bright highlands
    const base = x.createRadialGradient(R * 0.92, R * 0.9, R * 0.1, R, R, R);
    base.addColorStop(0, '#fbf8ee'); base.addColorStop(0.7, '#ece8dc'); base.addColorStop(1, '#cfcabd');
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    // fine speckle of small craters
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 140; i++) {
      const [px, py] = P(rnd() * 2 - 1, rnd() * 2 - 1);
      const r = (0.006 + rnd() * 0.018) * S;
      x.fillStyle = `rgba(150,146,138,${0.12 + rnd() * 0.14})`;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    // maria: soft-edged grey patches
    x.filter = `blur(${Math.max(0.5, S / 200)}px)`; // just soften the edges a little
    const mare = (u: number, v: number, a: number, b: number, rot = 0, alpha = 0.55) => {
      const [px, py] = P(u, v);
      x.fillStyle = `rgba(108,110,120,${Math.min(0.85, alpha * 1.3)})`;
      x.beginPath(); x.ellipse(px, py, a * R, b * R, rot, 0, Math.PI * 2); x.fill();
    };
    // Oceanus Procellarum (large, irregular, west)
    mare(-0.52, -0.02, 0.2, 0.36, 0.2, 0.42); mare(-0.42, 0.2, 0.16, 0.2, 0, 0.4); mare(-0.6, -0.25, 0.12, 0.16, 0, 0.38);
    mare(-0.3, -0.38, 0.24, 0.2, -0.2, 0.55);   // Imbrium
    mare(0.16, -0.38, 0.14, 0.13, 0, 0.58);     // Serenitatis
    mare(0.33, -0.06, 0.19, 0.15, 0.3, 0.55);   // Tranquillitatis
    mare(0.66, -0.3, 0.09, 0.07, 0, 0.62);      // Crisium
    mare(0.56, 0.16, 0.1, 0.15, 0.2, 0.48);     // Fecunditatis
    mare(0.34, 0.26, 0.07, 0.07, 0, 0.5);       // Nectaris
    mare(-0.14, 0.36, 0.16, 0.12, 0, 0.45);     // Nubium
    mare(-0.47, 0.38, 0.08, 0.08, 0, 0.5);      // Humorum
    mare(0.02, -0.12, 0.1, 0.12, 0, 0.4);       // Vaporis / Sinus Medii
    mare(-0.05, -0.68, 0.38, 0.06, 0.05, 0.42); // Frigoris
    x.filter = 'none';
    // Tycho: bright crater with rays (south)
    const [tx, ty] = P(-0.14, 0.72);
    x.strokeStyle = 'rgba(255,255,250,0.33)';
    x.lineWidth = Math.max(1, S / 140);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2, L = (0.35 + rnd() * 0.55) * R;
      x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + Math.cos(a) * L, ty + Math.sin(a) * L); x.stroke();
    }
    const crater = (u: number, v: number, r: number, glow: number) => {
      const [px, py] = P(u, v);
      const g = x.createRadialGradient(px, py, 0, px, py, r * R * 2.2);
      g.addColorStop(0, `rgba(255,255,252,${glow})`); g.addColorStop(1, 'rgba(255,255,252,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r * R * 2.2, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,250,0.95)'; x.beginPath(); x.arc(px, py, r * R, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(120,118,110,0.6)'; x.lineWidth = Math.max(1, S / 200);
      x.beginPath(); x.arc(px + r * R * 0.2, py + r * R * 0.2, r * R, 0, Math.PI * 2); x.stroke();
    };
    crater(-0.14, 0.72, 0.035, 0.8); // Tycho
    crater(-0.3, -0.06, 0.03, 0.6);  // Copernicus
    crater(-0.52, -0.06, 0.02, 0.5); // Kepler
    crater(-0.7, -0.38, 0.018, 0.55); // Aristarchus
    // limb darkening
    const limb = x.createRadialGradient(R, R, R * 0.55, R, R, R);
    limb.addColorStop(0, 'rgba(0,0,0,0)'); limb.addColorStop(1, 'rgba(70,72,90,0.35)');
    x.fillStyle = limb; x.fillRect(0, 0, S, S);
    x.restore();
  }, [size]);
  return <canvas ref={ref} style={{ width: size, height: size, borderRadius: '50%', boxShadow: '0 0 18px 3px rgba(235,240,255,0.45), 0 0 80px 24px rgba(170,190,240,0.18)' }} />;
}
