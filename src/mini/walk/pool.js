import * as T from 'three';
import { frame, site } from './sites';
import { masonry } from './surfaces';
import { man } from './person';
import { texture, pave, lamp } from './kit';

// University swimming pool opposite the STC, walled on all sides. Diving
// tower, covered stand and lanes follow the owner's photographs.
const A = [-14, 7], B = [-33, 17]; // basin across and along
export function pool(scene, local, { solid, sites, crowd, keepOut, trees, low }) {
  const f = frame(local, 5042.5, -1734.6, -0.798, 0.602), s = site(scene, f, low ? 210 : 280, { box: 2600, rod: 520, ball: 900, cap: 320, soft: 40 });
  masonry(s.packs.box.material); s.at(0, 0);
  const blue = '#38a3d6', concrete = '#8d8b84', red = '#8f3b33';
  const flat = (map, u, v, w, d, y, rw, rd, extra = {}) => { const g = new T.PlaneGeometry(w, d), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, (q.getX(i) * w) / rw, (q.getY(i) * d) / rd); const m = new T.Mesh(g, new T.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...extra })), [x, z] = f.point(u, v); m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, f.angle, 0); s.group.add(m); return m; };
  // Green matting round the water, grey tiles behind the tower.
  const mat = texture(256, 256, (g) => { g.fillStyle = '#2f7d68'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { g.fillStyle = (i + j) % 2 ? '#27705c' : '#3a8c75'; g.fillRect(i * 4, j * 4, 3, 3); } });
  flat(mat, -1.4, -9, 35.6, 66, 0.045, 2, 2); pave(s, -1.4, 29, 35.6, 10, { kind: 'plain', tile: 5 });
  const w = A[1] - A[0], d = B[1] - B[0], cu = (A[0] + A[1]) / 2, cv = (B[0] + B[1]) / 2;
  const floor = texture(1024, 1024, (g, W) => { const G = g.createLinearGradient(0, 0, 0, W); G.addColorStop(0, '#2f93c8'); G.addColorStop(1, '#5cc4e2'); g.fillStyle = G; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; for (let i = 0; i < W; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, W); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } g.fillStyle = 'rgba(18,55,110,.55)'; for (let k = 0; k < 8; k++) g.fillRect(((k + 0.5) * W) / 8 - 6, 60, 12, W - 120); });
  flat(floor, cu, cv, w, d, 0.06, w, d);
  const caustic = texture(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 26; i++) { const x = (i * 67) % 256, y = (i * 101) % 256, r = 18 + (i % 5) * 7; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { g.lineWidth = 1 + (i % 3); g.beginPath(); g.ellipse(x + a, y + b, r, r * 0.6, i, 0, 6.3); g.stroke(); } } });
  const waves = flat(caustic, cu, cv, w, d, 0.085, 7, 7, { transparent: true, opacity: 0.3, depthWrite: false, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const shine = flat(caustic.clone(), cu, cv, w, d, 0.09, 11, 11, { transparent: true, opacity: 0.2, depthWrite: false, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  for (const [u, v, W, D] of [[A[0] - 0.4, cv, 0.8, d + 1.6], [A[1] + 0.4, cv, 0.8, d + 1.6], [cu, B[0] - 0.4, w, 0.8], [cu, B[1] + 0.4, w, 0.8]]) { s.box('#d6ebf3', u, 0.11, v, W, 0.16, D); s.box('#4aa9d3', u, 0.196, v, W * 0.72, 0.01, D - 0.2); }
  solid.add(f, cu, cv, w + 0.3, d + 0.3);
  for (let k = 1; k < 8; k++) { const u = A[0] + (k * w) / 8; for (let v = B[0] + 0.4; v < 8; v += low ? 1.1 : 0.62) s.ball(Math.floor(v / 2.5) % 2 ? '#e24b3b' : '#f2f2ee', u, 0.11, v, 0.13, 0.13, low ? 0.8 : 0.5); }
  for (let k = 0; k < 8; k++) { const u = A[0] + ((k + 0.5) * w) / 8; s.box('#e8eef0', u, 0.4, B[0] - 1.1, 0.6, 0.6, 0.6); s.box('#2f84bd', u, 0.72, B[0] - 1.05, 0.62, 0.05, 0.66, 0.1); solid.add(f, u, B[0] - 1.1, 0.6, 0.6); }
  for (const [u, v, side] of [[A[1], -20, 1], [A[1], 4, 1], [A[0], -20, -1], [A[0], 6, -1]]) for (const q of [-0.28, 0.28]) { s.rod('#cfd5d7', u + side * 0.55, 0.55, v + q, 0.05, 0.9, 0.05); s.rod('#cfd5d7', u, 1, v + q, 0.05, 1.15, 0.05, 0, 0, Math.PI / 2); s.rod('#cfd5d7', u - side * 0.5, 0.5, v + q, 0.05, 1, 0.05); }
  // Brick wall on every side with painted blue panels inside.
  const gate = 2.6, wall = (u, v, W, D) => { s.box(red, u, 1.35, v, W, 2.7, D); s.box('#e9e6dc', u, 2.76, v, W > 1 ? W : 0.5, 0.14, D > 1 ? D : 0.5); solid.add(f, u, v, W, D); };
  wall(-19.4, 0, 0.35, 90); wall(16.5, 0, 0.35, 90); wall(-1.45, -45, 36, 0.35);
  for (const k of [-1, 1]) wall(k < 0 ? -11 : 9.55, 45, k < 0 ? 16.8 : 13.9, 0.35);
  for (let v = -40; v < 30; v += 9) { s.box('#4fb0dd', -19.2, 1.3, v, 0.04, 1.7, 5.2); s.box('#e9e6dc', -19.2, 2.25, v + 4.5, 0.04, 0.7, 3.4); } for (let u = -15; u < 9; u += 8) s.box('#4fb0dd', u, 1.3, -44.8, 5.4, 1.7, 0.04);
  for (let v = -42; v < 44; v += 4) for (const u of [-19.4, 16.5]) s.box(red, u, 1.45, v, 0.5, 2.9, 0.5);
  // Entrance block: changing rooms either side of a passage toward the STC.
  for (const [u, W] of [[-10.6, 15.9], [9.55, 13.8]]) { s.box('#d7d2c5', u, 1.8, 39.6, W, 3.6, 8.2); s.box('#b8b2a4', u, 3.7, 39.6, W + 0.5, 0.22, 8.8); solid.add(f, u, 39.6, W, 8.2); for (const k of [-4, 0, 4]) { s.box('#4f9fc4', u + k, 2.4, 43.75, 1.5, 0.7, 0.06); s.box('#4f9fc4', u + k, 2.4, 35.46, 1.5, 0.7, 0.06); } }
  s.box('#b8b2a4', 0, 3.72, 40, 5.3, 0.2, 9.4); s.box('#1c67a5', 0, 4.35, 44.7, 13, 1.1, 0.16); s.sign('PUNJAB UNIVERSITY SWIMMING POOL', 0, 4.35, 44.8, 12.4, 0.86, 0, { bg: '#1c67a5' });
  for (const k of [-1, 1]) { s.box(red, k * gate, 1.6, 45, 0.6, 3.2, 0.6); solid.add(f, k * gate, 45, 0.6, 0.6); s.at(k * (gate - 0.35), 44.7, k > 0 ? Math.PI - 1.4 : 1.4); for (let j = 0; j < 11; j++) s.box(blue, j * 0.2, 1.15, 0, 0.03, 2.1, 0.03); for (const y of [0.2, 1.2, 2.15]) s.box(blue, 1, y, 0, 2, 0.05, 0.05); s.at(0, 0); }
  s.sign('MEN · TIMINGS AT OFFICE', 2.3, 1.9, 35.4, 1.9, 0.5, Math.PI, { bg: '#1c67a5' }); pave(s, 0, 40, 4.4, 9, { kind: 'plain' });
  // Covered stand along the south-west side: concrete steps, deep dark roof.
  const S = -8, L = 56; for (let j = 0; j < 7; j++) { s.box(j % 2 ? '#a6a39a' : '#98958c', 11 + j * 0.75, 0.35 + j * 0.2, S, 0.78, 0.7 + j * 0.4, L); } s.box('#3a94c4', 10.5, 0.55, S, 0.14, 1.1, L); solid.add(f, 13.4, S, 6, L);
  for (let v = S - L / 2 + 2; v <= S + L / 2; v += 5.2) { s.box(concrete, 15.9, 2.7, v, 0.5, 5.4, 0.6); s.box(concrete, 12.6, 5.15, v, 7.2, 0.5, 0.35, 0, 0, 0.1); }
  s.box('#55534e', 12.4, 5.45, S, 8.4, 0.24, L + 1, 0, 0, 0.1); s.box('#3b3936', 8.3, 5, S, 0.2, 0.5, L + 1); for (let v = S - 26; v < S + 27; v += 1.5) if (v % 6 > 1.5) s.box(['#c9483a', '#2f6fa8', '#e0b23a', '#e9e6dc'][Math.abs(Math.round(v)) % 4], 10.42, 0.95, v, 0.03, 0.42, 0.42);
  // Diving tower over the deep end: a leaning fin with four platforms.
  const X = -6.5, V = 22.4; s.box('#a8a69d', X, 5.2, V + 0.6, 1.1, 10.4, 1.7, -0.07); s.box('#4fa0c6', X, 1.2, V + 0.5, 1.5, 2.4, 2.4); solid.add(f, X, V + 0.5, 1.5, 2.4);
  for (const [y, side, len] of [[3, 1, 5.6], [5, -1, 5.6], [7.5, 1, 5.8], [10.2, 0, 6.6]]) {
    const u = X + side * 1.5; s.box('#96948b', u, y, V - 1.4, 2.5, 0.28, len, 0.03); s.box('#807e76', u, y - 0.3, V - 0.4, 1.5, 0.4, len - 2.4, 0.1);
    for (const k of [-1.15, 1.15]) { for (const t of [0.6, 1.05]) s.rod('#cfd5d7', u + k, y + t, V - 0.6, 0.05, len - 1.6, 0.05, Math.PI / 2); for (let j = 0; j < 4; j++) s.rod('#cfd5d7', u + k, y + 0.55, V - 2.4 + j * 1.25, 0.05, 1.1, 0.05); }
  }
  for (let y = 0.4; y < 10.4; y += 0.34) s.box('#cfd5d7', X + 0.85, y, V + 1.6, 0.5, 0.04, 0.04); for (const k of [0.6, 1.1]) s.rod('#cfd5d7', X + k, 5.4, V + 1.6, 0.05, 10.8, 0.05);
  for (const [u, y] of [[0.8, 3], [3.6, 1.1]]) { s.rod('#3f9fd0', u, y / 2, V - 1.4, 0.3, y, 0.3); s.box('#7fc0de', u, y + 0.07, V - 3.4, 0.5, 0.07, 5); for (const k of [-0.3, 0.3]) { s.rod('#cfd5d7', u + k, y * 0.5 + 0.5, V + 0.3, 0.05, y + 1, 0.05); s.rod('#cfd5d7', u + k, y + 0.9, V - 1, 0.05, 2.4, 0.05, Math.PI / 2); } for (let t = 0.3; t < y; t += 0.34) s.box('#cfd5d7', u, t, V + 0.3, 0.6, 0.04, 0.08); solid.add(f, u, V - 0.8, 0.7, 2.4); }
  // Light blue railing between the tiles and the water, with two openings.
  for (const [a, b] of [[-19, -10.5], [-3.6, 0], [1.6, 3], [4.4, 7]]) { const n = Math.round((b - a) / 0.15); for (const y of [0.25, 0.95]) s.box(blue, (a + b) / 2, y, 23.6, b - a, 0.05, 0.05); for (let j = 0; j <= n; j++) s.box(blue, a + ((b - a) * j) / n, 0.62, 23.6, 0.03, 1.1, 0.03); solid.add(f, (a + b) / 2, 23.6, b - a, 0.15); }
  // Pennants across the water.
  const tint = ['#d8433a', '#2f8a57', '#e9c437', '#f0eee6', '#3d7fc0', '#dc7a2e']; for (const v of [12, -3, -26]) { for (const u of [-17.5, 9.4]) s.rod('#d4d8da', u, 1.5, v, 0.07, 3, 0.07); const n = low ? 34 : 54; for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; s.cap(tint[j % 6], -17.5 + 26.9 * t, 2.72 - 1.5 * t * (1 - t), v, 0.34, 0.4, 0.03, Math.PI); } for (let j = 0; j < 12; j++) { const t = (j + 0.5) / 12, e = -1.5 * (1 - 2 * t) / 26.9; s.rod('#e9e6dc', -17.5 + 26.9 * t, 2.93 - 1.5 * t * (1 - t), v, 0.02, 2.3, 0.02, 0, 0, Math.PI / 2 + e); } }
  for (const [u, v] of [[-16.6, -14], [-16.6, 10], [8.8, -30]]) { s.rod('#d9dcdc', u, 1.2, v, 0.05, 2.4, 0.05); s.cap('#e9e9e4', u, 2.5, v, 2.9, 0.7, 2.9); s.cap('#3f6fb5', u, 2.58, v, 2.2, 0.56, 2.2); for (const k of [-0.8, 0.8]) { s.box('#f1f0ea', u + k, 0.35, v, 0.6, 0.06, 1.5); s.box('#f1f0ea', u + k, 0.62, v + 0.8, 0.6, 0.6, 0.06, 0.4); } solid.add(f, u, v, 2.2, 1.7); }
  for (const u of [-17, 8.6]) lamp(s, solid, u, 30, '#fbf8ee', 3.4);
  const guard = (u, v, turn, id, mode) => crowd.push({ f, u, v, turn, id: man(id), mode });
  guard(3.6, 43.4, 0, 33, 'guard'); guard(-16, 2, Math.PI / 2, 15, 'stand'); guard(-15.9, -9, Math.PI / 2, 27, 'stand'); guard(8.6, -4, -Math.PI / 2, 9, 'stand'); guard(-2, 27.5, 2.8, 45, 'stand'); guard(-1, 27.9, -2.4, 20, 'stand');
  for (const [v, id] of [[-27, 6], [-24, 18], [-10, 31], [-8.8, 52], [3, 11], [9, 40]]) crowd.push({ f, u: 11.55, v, turn: -Math.PI / 2, id: man(id), mode: 'sit', y: 0.42 });
  for (const [u, v, r] of [[-22.5, -30, 4.4], [-22.8, -14, 4.6], [-22.4, 4, 4.2], [-22.6, 20, 4.5], [-12, -48.5, 4.4], [4, -48.6, 4.6]]) { const [x, z] = f.point(u, v); trees.push([x, z, r, 2600 + Math.round(u + v * 3), 11]); }
  keepOut.push([f, 20, 46], [{ uv: (x, z) => { const [u, v] = f.uv(x, z); return [u, v - 56]; } }, 3.4, 14]); sites.push(s.done());
  // Swimmers: [across, along, heading, stroke]. Bodies stay under the water.
  const swim = Array.from({ length: low ? 12 : 24 }, (_, i) => ({ u: A[0] + 1.3 + ((i * 5.3) % (w - 2.6)), v: -28 + ((i * 11.7) % 40), k: i % 3, i })), skin = ['#b07a55', '#9a6746', '#c08c66', '#8a5a3c'];
  return {
    f,
    men: (x, z) => { const [u, v] = f.uv(x, z); return Math.abs(u) < 19.6 && Math.abs(v) < 46; },
    draw(p, t, x, z) {
      waves.material.map.offset.set(t * 0.018, t * 0.011); shine.material.map.offset.set(-t * 0.013, t * 0.02);
      const [a, b] = f.uv(x, z); if (Math.hypot(a, b) > 95) return;
      for (const q of swim) {
        const lane = q.k === 0, go = lane ? ((t * 0.9 + q.i * 9) % 88) : 0, back = go > 44, v = lane ? -31 + (back ? 88 - go : go) : q.v + 0.3 * Math.sin(t * 0.3 + q.i), u = lane ? A[0] + ((Math.floor(q.i / 3) % 8) + 0.5) * (w / 8) : q.u, [X, Z] = f.point(u, v), turn = lane ? (back ? 0 : Math.PI) : q.i * 1.7 + 0.4 * Math.sin(t * 0.4 + q.i), c = skin[q.i % 4];
        p.place(X, Z, f.angle + turn, 0.02 + 0.03 * Math.sin(t * 1.6 + q.i));
        if (lane) { p.orb('#1b1714', 0, 0.14, -0.55, 0.2, 0.21, 0.24); p.orb(c, 0, 0.08, -0.1, 0.42, 0.2, 0.95); for (const e of [0, Math.PI]) { const s2 = e ? 1 : -1, r = t * 3.4 + e, y = Math.sin(r); if (y > -0.1) p.link(c, [s2 * 0.2, 0.1, -0.4], [s2 * 0.26, 0.1 + 0.4 * y, -0.4 - 0.5 * Math.cos(r)], 0.09); } p.orb('#e8f5f9', 0, 0.1, 0.9, 0.3, 0.12 + 0.06 * Math.sin(t * 9), 0.4); }
        else { p.orb(c, 0, 0.42, 0, 0.19, 0.25, 0.22); p.orb('#1b1714', 0, 0.48, 0.02, 0.2, 0.2, 0.22); p.orb(c, 0, 0.14, 0, 0.46, 0.34, 0.26); const g = 0.2 * Math.sin(t * 1.4 + q.i); for (const s2 of [-1, 1]) p.link(c, [s2 * 0.22, 0.17, 0], [s2 * 0.5, 0.1, -0.25 + g * s2], 0.09); }
      }
    },
  };
}
