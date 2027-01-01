import { frame, site } from './sites';
import { masonry } from './surfaces';
import { vehicle } from './models';
import { FRONTS, palms } from './facades';
import { pave, crest, ashoka, hedge, seat, win } from './kit';

// Centre of Excellence in Solid State Physics: one storey, painted brick, the
// green name board and its front lawn with terraced grass, tuff-tile path and
// garden showers. The bike shed stands where the road meets the underpass.
export function solidState(scene, local, { solid, sites, crowd, keepOut, trees, shed, bikes }) {
  const [e, n, ne, nn, W] = FRONTS.solid, f = frame(local, e, n, ne, nn), s = site(scene, f, 250, { box: 2400, rod: 900, ball: 2600, soft: 260, shade: 20 }), red = '#a63b31', green = '#2f7a43', board = '#1d5a45';
  masonry(s.packs.box.material); s.at(0, 0);
  const H = 4.3, D = -9;
  s.box(red, 0, 1.55, 0.1, W, 3.1, 0.24); s.box('#e4dfd2', 0, 3.7, 0.08, W, 1.2, 0.22); s.box('#8d8a80', 0, H + 0.05, 0.1, W + 0.5, 0.14, 0.7);
  for (let u = -W / 2 + 2; u < W / 2; u += 3.4) { s.box('#ece7da', u - 1.7, 2.1, 0.26, 0.3, 4.2, 0.2); if (Math.abs(u - D) > 3) win(s, u, 3.72, 0.22, 2.4, 0.5, { cols: 3, glass: '#56625f' }); }
  // Entrance: green tiles widening to the ground, blue doors, notices.
  for (let j = 0; j < 12; j++) { const w = 7.6 - j * 0.2; s.box(j % 2 ? green : '#378a4c', D, 0.14 + j * 0.27, 0.36, w, 0.26, 0.2); for (let k = -3; k <= 3; k++) s.box('#256238', D + k * 0.95, 0.14 + j * 0.27, 0.47, 0.03, 0.26, 0.01); }
  s.box('#2f7f98', D, 1.5, 0.5, 3.4, 3, 0.12); s.box('#152326', D - 0.35, 1.25, 0.57, 1.3, 2.5, 0.04); s.box('#25a0b0', D + 1, 1.25, 0.58, 1.1, 2.5, 0.05); s.sign('Centre of Excellence', D - 0.3, 2.75, 0.58, 2.6, 0.4, 0, { bg: '#2a7d95' }); crest(s, D + 1.3, 2.75, 0.6, 0.42); s.sign('NOTICES', D + 0.95, 1.5, 0.62, 0.8, 1.5, 0, { bg: '#eef0ee', fg: '#4a5a60' }); s.box(red, D, 3.75, 0.4, 5.4, 0.9, 0.2); s.sign('SOLID STATE', D, 3.75, 0.52, 3.4, 0.5, 0, { bg: '', fg: '#f3ead8' });
  // Long board on the parapet.
  s.box('#d8d6cc', 7, 5.05, 0.34, 19.4, 1.9, 0.16); s.box(board, 7, 5.05, 0.44, 19.1, 1.7, 0.06); s.sign('Centre of Excellence in|SOLID STATE PHYSICS', 7, 5.05, 0.49, 13.6, 1.6, 0, { bg: '', fg: '#ffffff' }); crest(s, 15.5, 5.05, 0.5, 1.2); s.box('#f0efe8', -1.3, 5.05, 0.49, 1.3, 1.3, 0.01, 0, 0, 0.785); for (const a of [-0.3, 0, 0.3]) for (const b of [-0.3, 0, 0.3]) s.ball(board, -1.3 + a, 5.05 + b, 0.51, 0.16, 0.16, 0.04); for (const u of [-1, 7, 15]) s.rod('#5b6468', u, 4.6, 0.2, 0.08, 1, 0.08);
  for (const u of [1.5, 3.9, 6.2, 9.2, 11.4, 13.7, 16.2, 18.4]) ashoka(s, solid, u, 1.15, 3.5 + 0.4 * Math.sin(u * 3), 1.35); s.box('#7d4437', 9.6, 0.16, 1.1, 20.6, 0.32, 1.1); s.at(0, 0);
  s.box('#cfc9bb', 0, 0.03, 3.4, W + 2, 0.05, 6.4); s.soft('#3f86c9', D + 3.9, 0.45, 1.5, 0.48, 0.06, 0.46); s.soft('#3f86c9', D + 3.9, 0.74, 1.3, 0.46, 0.5, 0.05); for (const k of [-0.2, 0.2]) s.box('#3f86c9', D + 3.9 + k, 0.22, 1.5, 0.05, 0.44, 0.4);
  // White car under the steel porch on the left.
  s.box('#8b8a85', -21, 0.1, 11.6, 6.4, 0.05, 6); shed(s, -21, 11.6, 6, 0, 5.6); s.at(-21, 11.6, 0, 0.12); vehicle(s, 'car', '#eceeea', false); s.at(0, 0); solid.add(f, -21, 11.6, 1.9, 4.3);
  // ---- Lawn to the left of the road. The rooms that stood here are gone.
  const lawn = '#6c9440'; s.box(lawn, -9.5, 0.045, 30, 33, 0.05, 43); for (let v = 10; v < 51; v += 3.4) s.box('#76a048', -9.5, 0.073, v, 33, 0.006, 1.7);
  for (const [u, v, w, d] of [[7.1, 30, 0.3, 43], [-26.1, 30, 0.3, 43], [-9.5, 8.5, 33.4, 0.3], [-9.5, 51.5, 33.4, 0.3]]) s.box('#c9c3b4', u, 0.09, v, w, 0.16, d);
  const path = [[7, 44], [2, 42.5], [-3, 39.5], [-7.2, 35], [-9.6, 29.5], [-10.2, 23.5], [-9.8, 17.5], [-9, 12], [-9, 7]];
  for (let i = 1; i < path.length; i++) { const [a, b] = path[i - 1], [c, d] = path[i], l = Math.hypot(c - a, d - b), turn = Math.atan2(c - a, d - b); pave(s, (a + c) / 2, (b + d) / 2, 2.7, l + 1, { turn, y: 0.085 + 0.002 * (i % 2), tile: 0 }); }
  // Flower rows follow both edges of the path.
  const bloom = ['#d8433a', '#e9b32c', '#e58aa5', '#f2efe4', '#c8502e'];
  for (let i = 1; i < path.length - 1; i++) { const [a, b] = path[i - 1], [c, d] = path[i], l = Math.hypot(c - a, d - b), x = (d - b) / l, y = -(c - a) / l; for (let t = 0.4; t < l; t += 0.62) for (const k of [-1, 1]) { const u = a + ((c - a) * t) / l + x * k * 1.85, v = b + ((d - b) * t) / l + y * k * 1.85; s.ball('#4f7f36', u, 0.2, v, 0.5, 0.36, 0.5); s.ball(bloom[(Math.round(t * 3) + i) % 5], u, 0.4, v, 0.22, 0.17, 0.22); } }
  // Terraced mounds of clipped grass.
  for (const [u, v, r] of [[0.6, 31, 3.6], [-1.6, 22.8, 3.3], [-0.2, 15.4, 2.8]]) { for (let j = 0; j < 3; j++) { const q = r * (1 - j * 0.27); s.rod(j % 2 ? '#5f8a39' : '#548033', u, 0.2 + j * 0.36, v, 2 * q, 0.38, 2 * q); for (let k = 0; k < 18; k++) { const a = (k / 18) * 6.283; s.ball(k % 2 ? '#6b9a41' : '#5c8a38', u + q * Math.cos(a), 0.32 + j * 0.36, v + q * Math.sin(a), q * 0.42, 0.26, q * 0.42); } } for (let k = 0; k < 5; k++) s.ball(bloom[k], u + 0.35 * Math.cos(k * 1.26), 1.35, v + 0.35 * Math.sin(k * 1.26), 0.24, 0.2, 0.24); solid.add(f, u, v, r * 1.7, r * 1.7); }
  for (const [u, v, t] of [[-13, 33, Math.PI / 2], [-13.6, 25, Math.PI / 2], [-13, 16.5, Math.PI / 2], [4.4, 36.6, Math.PI], [-3, 45.5, Math.PI], [-19, 24, 0]]) seat(s, solid, u, v, t);
  hedge(s, solid, -25.6, 10, -25.6, 50, 0.8, 0.8); s.at(0, 0);
  const heads = [[-18.5, 20], [-18.5, 31], [-16, 43], [3.6, 24.5], [-5.6, 12.6], [-6.4, 26.5], [-12.6, 38.5]]; for (const [u, v] of heads) { s.rod('#2f6f9a', u, 0.28, v, 0.06, 0.5, 0.06); s.rod('#c9ced0', u, 0.56, v, 0.14, 0.07, 0.14); }
  palms(s.group, [[-22.5, 18.4, 1.1], [-21.5, 46, 1], [5, 47.5, 1.05]].map(([u, v, h]) => [...f.point(u, v), h])); for (const [u, v] of [[-22.5, 18.4], [-21.5, 46], [5, 47.5]]) solid.add(f, u, v, 0.5, 0.5);
  for (const [u, v, r, h] of [[-22, 38, 4.2, 10.5], [-22, 25, 4, 10], [22.5, 4, 4.4, 11.5], [17, 24, 4.2, 11]]) { const [x, z] = f.point(u, v); trees.push([x, z, r, 2800 + Math.round(u), h]); }
  // ---- Motorcycle parking beside the underpass.
  s.box('#85847f', -4.5, 0.035, 60, 19, 0.05, 13.4); for (const v of [56.6, 63]) { shed(s, -4.5, v, 17); bikes(s, -4.5, v, 16.6, 0, Math.round(v)); } s.at(0, 0);
  for (const k of [4.3, 6.3]) s.rod('#525b60', k, 1.4, 54.2, 0.08, 2.8, 0.08); s.sign('BIKE PARKING', 5.3, 2.5, 54.14, 2.4, 0.6, Math.PI, { bg: '#124a78' }); s.sign('BIKE PARKING', 5.3, 2.5, 54.26, 2.4, 0.6, 0, { bg: '#124a78' });
  crowd.push({ f, u: -13.2, v: 25, turn: Math.PI / 2, id: 14, mode: 'sit' }, { f, u: 4.2, v: 36.7, turn: Math.PI, id: 9, mode: 'sit' }, { f, u: 5, v: 36.7, turn: Math.PI, id: 27, mode: 'sit' }, { f, u: D + 2.6, v: 2.6, turn: 0, id: 33, mode: 'guard' }, { f, u: 2.4, v: 5, turn: 1.1, id: 21, mode: 'stand' }, { f, u: 3.3, v: 5.2, turn: -1.6, id: 36, mode: 'stand' }, { f, u: 4.6, v: 59.8, turn: -1.4, id: 39, mode: 'guard' });
  const zone = (u, v, w, d) => keepOut.push([{ uv: (x, z) => { const [a, b] = f.uv(x, z); return [a - u, b - v]; } }, w, d]); zone(0, 3, 21, 5); zone(-9.5, 30, 17.4, 22.5); zone(-4.5, 60, 10.5, 8);
  sites.push(s.done());
  return {
    draw(p, t, x, z) {
      // Rotating garden showers: two jets falling as fine drops.
      for (const [i, [u, v]] of heads.entries()) {
        const [a, b] = f.point(u, v); if (Math.hypot(a - x, b - z) > 62) continue; p.place(a, b, f.angle);
        for (let k = 0; k < 90; k++) { const q = (t * 0.8 + k * 0.6180) % 1, jet = k % 2, lag = t * 1.5 + i - q * 1.25, g = lag + jet * Math.PI + 0.1 * Math.sin(k * 7), r = (3.4 - 1.1 * ((k * 0.37) % 1)) * q, y = 0.6 + 3.5 * q - 4 * q * q; p.ball('#d6ecf4', r * Math.cos(g), Math.max(0.05, y), r * Math.sin(g), 0.065, 0.13, 0.065); }
      }
    },
  };
}
