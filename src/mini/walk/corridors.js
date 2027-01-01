import * as T from 'three';
import fit from '../footprints.json';
import { frame, site } from './sites';
import { masonry } from './surfaces';

// Covered walkways that join the departments, as in the owner's photographs of
// Geography, Geology and Mathematics: pale tiles with brown borders, white
// posts and a flat roof, passing below the upper floors of every wing.
const lines = Object.entries(fit.corridors).map(([k, [a, b, c, d]]) => ({ k, a: [a, b], b: [c, d], l: Math.hypot(c - a, d - b) }));
const gap = (x, y, { a, b }) => {
  const p = b[0] - a[0], q = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * p + (y - a[1]) * q) / (p * p + q * q)));
  return Math.hypot(x - a[0] - t * p, y - a[1] - t * q);
};
export const corridorGap = (x, y) => Math.min(...lines.map((l) => gap(x, y, l)));
const NAMES = {
  geology: [['INSTITUTE OF GEOLOGY', 'start'], ['INSTITUTE OF GEOGRAPHY', 'end']],
  physics: [['DEPARTMENT OF PHYSICS', 'start'], ['INSTITUTE OF MATHEMATICS|UNIVERSITY OF THE PUNJAB|Quaid-e-Azam Campus, Lahore', 62], ['INSTITUTE OF MATHEMATICS', 'end']],
  archaeology: [['DEPARTMENT OF ARCHAEOLOGY', 'start'], ['INSTITUTE OF INFORMATION MANAGEMENT', 'end']],
  arabic: [['DEPARTMENT OF ARABIC', 'start'], ['ORIENTAL LANGUAGES', 'end']],
  maths: [['INSTITUTE OF MATHEMATICS', 'end']], economics: [['HISTORY  •  ECONOMICS', 'start']], spine: [['GEOLOGY  •  PHYSICS', 'start'], ['GEOLOGY  •  PHYSICS', 'end']],
};
export function corridors(scene, local, { solid, sites, crowd, promenades }) {
  for (const line of lines) {
    const { a, b, l, k } = line, ne = (b[0] - a[0]) / l, nn = (b[1] - a[1]) / l, others = lines.filter((o) => o !== line);
    const f = frame(local, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ne, nn), s = site(scene, f, l / 2 + 130, { box: 2400, rod: 260, ball: 620, soft: 20 });
    masonry(s.packs.box.material);
    const spans = fit.bridges.filter((q) => q.k === k).map((q) => [q.from - l / 2, q.to - l / 2, q.h]);
    const grid = (u, v) => [(a[0] + b[0]) / 2 + ne * v + nn * u * 1, (a[1] + b[1]) / 2 + nn * v - ne * u * 1];
    const open = (v) => others.some((o) => gap(...grid(0, v), o) < 3.1);
    const beneath = (v, pad = 0) => spans.find(([p, q]) => v > p - pad && v < q + pad);
    s.at(0, 0);
    s.box('#ded7c6', 0, 0.045, 0, 2.7, 0.07, l); for (const q of [-1, 1]) s.box('#6e5146', q * 1.58, 0.046, 0, 0.5, 0.072, l);
    for (let v = -l / 2 + 0.6; v < l / 2; v += 0.9) s.box('#c4bba8', 0, 0.083, v, 2.7, 0.004, 0.02);
    s.box('#eeece4', 0, 3.24, 0, 4.5, 0.2, l + 0.6); for (const q of [-1, 1]) s.box('#f4f2ea', q * 2.2, 3.05, 0, 0.16, 0.5, l + 0.6);
    const maths = k === 'physics' || k === 'maths';
    for (let v = -l / 2 + 0.25, j = 0; v <= l / 2; v += 3.5, j++) {
      if (j % 2) s.box('#fffdf0', 0, 3.12, v, 0.24, 0.05, 1.2);
      if (j % 4 === 2) { s.rod('#e9e6dd', 0, 2.98, v, 0.03, 0.4, 0.03); s.rod('#8a6a4a', 0, 2.78, v, 0.2, 0.1, 0.2); for (let b = 0; b < 3; b++) s.box('#7c5c40', 0.36 * Math.sin(b * 2.094), 2.78, 0.36 * Math.cos(b * 2.094) + v, 0.12, 0.015, 0.62, 0, b * 2.094); }
      if (open(v)) continue;
      const wing = beneath(v, 0.2);
      for (const q of [-1, 1]) {
        s.box(wing ? '#d9d1bf' : '#f2f0e8', q * 1.98, 1.58, v, 0.26, 3.1, 0.26);
        solid.add(f, q * 1.98, v, 0.26, 0.26);
        if (wing) continue;
        // Planters between posts, with a low mesh or hedge behind them.
        if ((j + (q > 0)) % 2) {
          const c = maths ? '#b3302a' : '#6f7b84';
          if (maths) s.rod(c, q * 1.72, 0.27, v + 1.1, 0.4, 0.42, 0.4); else s.box(c, q * 1.7, 0.3, v + 1.1, 0.46, 0.5, 0.46);
          for (let e = 0; e < 9; e++) { const g = e * 2.4; s.box(e % 2 ? '#4c7a38' : '#628f45', q * 1.72 + 0.17 * Math.sin(g), 0.86 + 0.05 * (e % 3), v + 1.1 + 0.17 * Math.cos(g), 0.055, 0.02, 0.72, -0.95 + 0.2 * (e % 3), g); }
          solid.add(f, q * 1.72, v + 1.1, 0.42, 0.42);
        }
        if (v + 3.5 < l / 2 && !beneath(v + 3.5, 0.5) && !open(v + 1.75) && !open(v + 3.5)) {
          if (maths) { for (const y of [0.25, 0.95]) s.box('#59605f', q * 2.05, y, v + 1.75, 0.04, 0.04, 3.3); for (let e = 0; e < 11; e++) s.box('#747c7a', q * 2.05, 0.6, v + 0.2 + e * 0.32, 0.015, 0.7, 0.015); }
          for (let e = 0; e < 5; e++) s.ball(e % 2 ? '#476f33' : '#5a833e', q * 2.75, 0.5, v + 0.3 + e * 0.72, 0.8, 0.95, 0.85);
        }
      }
    }
    // Upper floors continue above the passage.
    for (const [p, q, h] of spans) {
      const v = (p + q) / 2, d = q - p, top = Math.min(10.8, Math.round(h / 3.6) * 3.6);
      s.box('#cbc1ab', 0, (3.4 + top) / 2, v, 4.9, top - 3.4, d);
      for (const e of [-1, 1]) for (let y = 3.6; y < top - 0.5; y += 3.6) {
        s.box('#dcd4c3', 0, y, v + e * (d / 2 + 0.06), 4.9, 0.3, 0.2);
        s.box('#8f8672', 0, y + 1.8, v + e * (d / 2 + 0.03), 4.3, 2.5, 0.06);
        for (let g = -6; g <= 6; g++) s.box('#e0d8c4', g * 0.34, y + 1.8, v + e * (d / 2 + 0.07), 0.07, 2.5, 0.08);
        for (let g = -4; g <= 4; g++) s.box('#e0d8c4', 0, y + 1.8 + g * 0.3, v + e * (d / 2 + 0.07), 4.3, 0.06, 0.08);
      }
    }
    for (const [text, where] of NAMES[k] || []) {
      const edge = where === 'start' ? -l / 2 : where === 'end' ? l / 2 : where - l / 2, out = where === 'end' ? 1 : -1, tall = text.includes('|') ? 1.05 : 0.55;
      s.box('#174d75', 0, 3.02 + tall / 2, edge + out * 0.36, 4.3, tall + 0.08, 0.06);
      s.sign(text, 0, 3.02 + tall / 2, edge + out * 0.4, 4.2, tall, out > 0 ? 0 : Math.PI, { bg: k === 'geology' && where === 'start' ? '#4b6f86' : '#174d75', font: maths ? 'Georgia' : 'Arial' });
    }
    if (k === 'geology') {
      // The Geography entrance from the street: wide blue sign, lower name beam and potted palms.
      const v = l / 2;
      for (const q of [-1, 1]) { s.box('#b9c0c4', q * 2.75, 2.1, v + 0.75, 0.5, 4.2, 0.55); solid.add(f, q * 2.75, v + 0.75, 0.5, 0.55); }
      s.box('#b9c0c4', 0, 4.05, v + 0.7, 6, 0.5, 0.6); s.box('#1469a8', 0, 5.15, v + 0.95, 6.6, 1.75, 0.14);
      s.sign('INSTITUTE OF GEOGRAPHY', 0, 5.02, v + 1.04, 6.2, 0.85, 0, { bg: '#1469a8' }); s.sign('Established 1944', 0, 4.48, v + 1.04, 2.5, 0.26, 0, { bg: '#1469a8' });
      for (const q of [-2.5, 0, 2.5]) { s.ball('#f3efe2', q, 5.72, v + 1.03, 0.44, 0.44, 0.05); s.ball('#2a6fb0', q, 5.72, v + 1.06, 0.32, 0.32, 0.04); }
      for (const q of [-1, 1]) for (const d of [1.6, 3]) { s.rod('#c9ccc8', q * 3.3, 0.3, v + d, 0.55, 0.6, 0.55); s.rod('#8a7458', q * 3.3, 1.1, v + d, 0.07, 1.1, 0.07); for (let e = 0; e < 14; e++) { const g = e * 2.4; s.box(e % 2 ? '#5d8a3f' : '#7ba552', q * 3.3 + 0.42 * Math.sin(g), 1.75 + 0.1 * (e % 3), v + d + 0.42 * Math.cos(g), 0.06, 0.02, 0.95, -0.25 - 0.3 * (e % 3), g); } solid.add(f, q * 3.3, v + d, 0.5, 0.5); }
    }
    sites.push(s.done());
    const [x, z] = f.point(0, 0), [x2, z2] = f.point(0, 1);
    promenades.push({ start: new T.Vector3(x, 0, z), dir: new T.Vector3(x2 - x, 0, z2 - z), width: l / 2 - 1.5, covered: true });
    for (let v = -l / 2 + 9; v < l / 2 - 6; v += 21) crowd.push({ f, u: -1.1, v, turn: 1.9, id: 12 + Math.round(v + l), mode: 'stand' }, { f, u: -0.2, v: v + 0.5, turn: -1.2, id: 30 + Math.round(v + l), mode: 'stand' });
  }
}
