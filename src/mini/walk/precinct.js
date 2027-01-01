import * as T from 'three';
import { frame, site } from './sites';
import { masonry } from './surfaces';
import { vehicle } from './models';

// Grounds the owner described in the third review: the IBA compound, the
// auditorium lawn with its hanging chain, and the court of the Jamia Masjid.
const dark = '#17191c';
const grass = (s, u, v, w, d) => { s.box('#73924a', u, 0.05, v, w, 0.07, d); for (let k = 0; k < w; k += 1.6) s.box(k % 3.2 ? '#6c8b45' : '#7d9b52', u - w / 2 + k + 0.8, 0.087, v, 1.6, 0.004, d); };

// A pointed arch of stepped masonry. `back` closes it with ochre plaster.
export function arcade(s, u, v, w, h, turn, back, y0 = 0, slim = 0.42) {
  s.at(u, v, turn, y0);
  const spring = h * 0.6, half = w / 2 - 0.2, rise = h * 0.27, n = w > 6 ? 18 : 8;
  if (back) s.box(back === true ? '#d09a4c' : back, 0, h / 2, -0.55, w, h, 0.08);
  for (const k of [-1, 1]) {
    s.box('#f4f1e8', k * (w / 2 - 0.1), h / 2, 0, slim, h, 0.5);
    for (let j = 0; j < n; j++) { const a = (j + 0.5) / n, y = spring + rise * Math.sin(Math.min(1, a * 1.02) * 1.3) / Math.sin(1.3); s.box('#f4f1e8', k * half * (1 - a), (y + h) / 2, 0, half / n + 0.01, h - y, 0.46); }
  }
  s.at(0, 0);
}
export function precinct(scene, local, { solid, sites, crowd, keepOut, trees, shed, palms, low }) {
  // ---- IBA: a black gate off Jannat Road, with covered parking on the left.
  {
    const f = frame(local, 4282, -2158.5, 0.7, 0.714), s = site(scene, f, 190, { box: 1500, rod: 500, ball: 160, soft: 60, shade: 20 });
    masonry(s.packs.box.material); s.at(0, 0);
    for (const k of [-1, 1]) {
      s.box('#a4503c', k * 4.3, 1.7, 0, 1.1, 3.4, 1.1); s.box('#e6dfd0', k * 4.3, 3.48, 0, 1.4, 0.18, 1.4); s.ball('#fff2cb', k * 4.3, 3.78, 0, 0.42, 0.42, 0.42);
      s.box('#e6dfd0', k * 4.3, 0.3, 0, 1.2, 0.14, 1.2); solid.add(f, k * 4.3, 0, 1.1, 1.1);
      // Each leaf stands open against the inner side of its pillar.
      s.at(...[k * 3.72, -0.2], k * 1.32);
      for (const y of [0.22, 1.1, 2.15]) s.box(dark, -k * 1.75, y, 0, 3.5, 0.07, 0.06);
      for (let j = 0; j <= 17; j++) { const h = 2.3 + 0.35 * Math.sin((j / 17) * 1.57); s.box(dark, -k * j * 0.206, h / 2 + 0.06, 0, 0.032, h, 0.032); s.box('#c9a13f', -k * j * 0.206, h + 0.12, 0, 0.055, 0.14, 0.055); }
      s.at(0, 0); solid.add(f, k * 3.3, -1.9, 0.25, 3.4);
      // Railings tie the pillars to the boundary fence.
      for (const y of [0.4, 1.7]) s.box(dark, k * 6.2, y, 0, 2.8, 0.06, 0.05); for (let j = 0; j < 13; j++) s.box(dark, k * (4.95 + j * 0.22), 1.05, 0, 0.032, 1.9, 0.032); solid.add(f, k * 6.2, 0, 2.8, 0.25);
    }
    // No board over the gate: two blue boards on the left pillar, 1.5 m up.
    for (const u of [-5.25, -3.35]) s.box('#f3f2ee', u, 1.75, 0.68, 0.08, 3.5, 0.08); for (const y of [1.5, 2.5, 3.46]) s.box('#f3f2ee', -4.3, y, 0.68, 1.95, 0.07, 0.08);
    s.box('#1b57ad', -4.3, 2.98, 0.66, 1.84, 0.9, 0.05); s.sign('IBA', -4.3, 3.16, 0.7, 1.2, 0.46, 0, { bg: '#1b57ad', fg: '#ffd454' }); s.sign('Institute of Business Administration|University of the Punjab', -4.3, 2.76, 0.7, 1.74, 0.36, 0, { bg: '#1b57ad' });
    s.box('#1b57ad', -4.3, 2, 0.66, 1.84, 0.9, 0.05); s.sign('BIC', -4.3, 2.18, 0.7, 1.2, 0.46, 0, { bg: '#1b57ad', fg: '#ffffff' }); s.sign('Business Incubation Center|University of the Punjab', -4.3, 1.78, 0.7, 1.74, 0.36, 0, { bg: '#1b57ad' });
    s.box('#f0ece0', 6.2, 1.15, -3.4, 1.7, 2.3, 1.7); s.box('#123c6b', 6.2, 2.4, -3.4, 2.1, 0.16, 2.1); s.box('#33454f', 5.34, 1.5, -3.4, 0.03, 0.8, 1); solid.add(f, 6.2, -3.4, 1.7, 1.7);
    crowd.push({ f, u: 4.6, v: -2.6, turn: Math.PI, id: 33, mode: 'guard' });
    sites.push(s.done()); keepOut.push([f, 8, 7]);
    // Left on the way in, between the lane and the boundary railings.
    const q = frame(local, 4266.5, -2187.4, -0.7, 0.714), p = site(scene, q, 170, { box: 1300, rod: 700, soft: 240, ball: 120, shade: 60 });
    p.at(0, 0); p.box('#7f7e7a', 0, 0.012, 0.5, 34, 0.036, 7);
    shed(p, 0, 0, 32, 0, 5.4);
    const paint = ['#e6e6e2', '#2a2f35', '#b9bcbc', '#7f2727', '#dcd6c6', '#33506f', '#8d9296'];
    for (let k = 0; k < 11; k++) { const u = -14.5 + k * 2.9; p.at(0, 0); p.box('#f1eee2', u - 1.45, 0.035, 0, 0.09, 0.012, 4.8); if (k === 2 || k === 7) continue; p.at(u, 0, k % 3 ? 0 : Math.PI, 0.03); vehicle(p, 'car', paint[(k * 3) % 7], false); solid.add(q, u, 0, 1.9, 4.3); }
    p.at(0, 0); for (const k of [-15.2, -12]) p.rod('#525b60', k, 1.7, 3.6, 0.09, 3.4, 0.09); p.sign('IBA PARKING', -13.6, 3, 3.66, 3.4, 0.7, 0, { bg: '#123c6b' });
    sites.push(p.done()); keepOut.push([q, 17.5, 4.5]);
    // The small way out through the wall, past the end of the parking.
    const w = frame(local, 4240.6, -2217.9, 0.7, -0.714), g = site(scene, w, 150, { box: 60, rod: 4, ball: 4 }); g.at(0, 0);
    for (const k of [-1, 1]) { g.box('#a4583f', k * 1.35, 1.35, 0, 0.5, 2.7, 0.5); g.box('#e6dfd0', k * 1.35, 2.76, 0, 0.66, 0.12, 0.66); solid.add(w, k * 1.35, 0, 0.5, 0.5); }
    g.box(dark, 0, 2.5, 0, 2.3, 0.08, 0.08); g.at(1.1, -0.15, Math.PI - 1.35); for (const y of [0.2, 1.1, 1.95]) g.box(dark, 0.8, y, 0, 1.6, 0.06, 0.05); for (let j = 0; j <= 9; j++) g.box(dark, j * 0.178, 1.1, 0, 0.032, 2, 0.032); g.at(0, 0);
    g.box('#c9bfaa', 0, 0.04, 0, 2, 0.05, 8); g.sign('EXIT', 0, 2.72, -0.06, 0.9, 0.3, Math.PI, { bg: '#123c6b' }); crowd.push({ f: w, u: -2.2, v: -1, turn: Math.PI, id: 39, mode: 'guard' }); sites.push(g.done()); keepOut.push([w, 3, 5]);
  }
  // ---- Faisal Auditorium lawn: hanging chain, palms, twin lamps and students.
  {
    const f = frame(local, 5068, -994.5, -0.785, 0.62), s = site(scene, f, 190, { box: 700, rod: 900, ball: 1500, soft: 80 }), L = 19, W = 8.2;
    s.at(0, 0); grass(s, 0, 0, 2 * L, 2 * W);
    for (const k of [-1, 1]) { s.box('#c9c2b2', k * (L + 0.1), 0.09, 0, 0.24, 0.18, 2 * W + 0.4); s.box('#c9c2b2', 0, 0.09, k * (W + 0.1), 2 * L + 0.4, 0.18, 0.24); }
    // White posts joined by a sagging chain. Two gaps lead onto the grass.
    const ringline = (a, b, n, gaps = []) => {
      for (let i = 0; i <= n; i++) {
        const u = a[0] + ((b[0] - a[0]) * i) / n, v = a[1] + ((b[1] - a[1]) * i) / n;
        s.rod('#f2f0e8', u, 0.45, v, 0.13, 0.9, 0.13); s.rod('#1f2225', u, 0.14, v, 0.15, 0.28, 0.15); s.ball('#f2f0e8', u, 0.94, v, 0.2, 0.2, 0.2); solid.add(f, u, v, 0.14, 0.14);
        if (i === n || gaps.includes(i)) continue;
        const U = (b[0] - a[0]) / n, V = (b[1] - a[1]) / n, l = Math.hypot(U, V), links = low ? 9 : 17;
        for (let j = 0; j < links; j++) { const t = (j + 0.5) / links, y = 0.82 - 1.5 * t * (1 - t); s.ball(j % 2 ? '#2b2f33' : '#4a5055', u + U * t, y, v + V * t, Math.abs(U) > Math.abs(V) ? (l / links) * 1.12 : 0.045 + 0.03 * (j % 2), 0.06 + 0.03 * (j % 2), Math.abs(U) > Math.abs(V) ? 0.045 + 0.03 * (j % 2) : (l / links) * 1.12); }
        solid.add(f, u + U / 2, v + V / 2, Math.abs(U) > 0.1 ? l : 0.12, Math.abs(V) > 0.1 ? l : 0.12);
      }
    };
    ringline([-L, W], [L, W], 15, [7]); ringline([-L, -W], [L, -W], 15, [4, 11]); ringline([-L, -W], [-L, W], 7); ringline([L, -W], [L, W], 7, [3]);
    for (const [u, v] of [[-14, 5.6], [13.5, -5.4]]) { s.rod('#6f777b', u, 3.7, v, 0.15, 7.4, 0.15); for (const k of [-1, 1]) { s.rod('#6f777b', u + k * 0.75, 7.45, v, 0.07, 1.6, 0.07, 0, 0, Math.PI / 2 + k * 0.12); s.box('#dfe3e3', u + k * 1.65, 7.5, v, 0.75, 0.11, 0.28); s.box('#fff6d6', u + k * 1.65, 7.43, v, 0.6, 0.03, 0.2); } solid.add(f, u, v, 0.3, 0.3); }
    for (const [u, v, r] of [[-17, -6.3, 1.1], [-9.8, -6.9, 0.9], [-1.4, -7, 1], [7.4, -6.9, 1.1], [17.2, 6.4, 1.2], [16.9, -6.6, 1], [-17, 6.5, 0.9]]) { for (let j = 0; j < 9; j++) s.ball(['#47702f', '#5a8138', '#3c6229'][j % 3], u + r * 0.5 * Math.cos(j * 2.4), r * (0.4 + 0.06 * j), v + r * 0.5 * Math.sin(j * 2.4), r * 0.9, r * 0.85, r * 0.9); for (let j = 0; j < 7; j++) s.ball(j % 2 ? '#e58aa5' : '#e9b83a', u + r * 0.6 * Math.cos(j), r * 0.95, v + r * 0.6 * Math.sin(j), 0.16, 0.13, 0.16); }
    const spots = [[-6, 6.3, 0.5], [3.4, -5.8, 0.55], [10.2, 6.2, 0.45]]; palms(s.group, spots.map(([u, v, h]) => [...f.point(u, v), h])); for (const [u, v] of spots) solid.add(f, u, v, 0.4, 0.4);
    // Study circles on the grass, with open books and bags between them.
    const colors = ['#7d3a34', '#2f4a63', '#b98f4a', '#4b6a55'];
    for (const [g, [u, v, n]] of [[-10.5, 0.8, 5], [-2.6, -1.6, 4], [5.2, 1.8, 5], [11.6, -1.2, 3], [-15.3, -2.4, 2]].entries()) {
      for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + g, r = 1.15; crowd.push({ f, u: u + r * Math.sin(a), v: v + r * Math.cos(a), turn: a, id: 5 + g * 9 + k * 3, mode: 'lawn' }); s.at(u + 0.62 * Math.sin(a), v + 0.62 * Math.cos(a), a); if ((k + g) % 3) { for (const q of [-1, 1]) s.box('#f4eedd', q * 0.11, 0.115, 0, 0.21, 0.025, 0.28, 0, 0, q * 0.06); } else { s.box('#727a80', 0, 0.11, 0, 0.34, 0.02, 0.24); s.box('#8fbccb', 0, 0.22, -0.12, 0.33, 0.21, 0.012, -0.2); } s.at(0, 0); }
      for (let k = 0; k < 2; k++) s.soft(colors[(g + k) % 4], u + 1.9 * Math.cos(g + k * 2), 0.25, v + 1.9 * Math.sin(g + k * 2), 0.3, 0.38, 0.22);
    }
    // Friends posing with the blue auditorium behind them.
    for (const [u, v, turn, id] of [[0.6, 4.4, 0.25, 11], [15, 2.4, -0.4, 26]]) crowd.push({ f, u, v, turn: turn + Math.PI, id, mode: 'selfie' }, { f, u: u + 0.5, v: v + 0.25, turn: turn + Math.PI - 0.15, id: id + 7, mode: 'stand' }, { f, u: u - 0.48, v: v + 0.28, turn: turn + Math.PI + 0.2, id: id + 13, mode: 'stand' });
    sites.push(s.done()); keepOut.push([f, L + 1, W + 1]);
  }
  // ---- Jamia Masjid: polished court, white arcades, teal gate and minaret.
  {
    const f = frame(local, 4727.35, -1610.85, 0.99, 0.142), s = site(scene, f, 420, { box: 3600, rod: 120, ball: 40 });
    s.at(0, 0);
    s.box('#9fb0ba', 0, 0.105, -29.8, 53, 0.05, 58);
    for (let v = 1.6; v < 58; v += 1.25) s.box('#5f7480', 0, 0.132, -v, 52.4, 0.004, 0.09);
    for (let u = -26; u <= 26; u += 5.2) s.box('#c5d0d6', u, 0.133, -29.8, 0.12, 0.004, 57.6);
    const arch = (u, v, w, h, turn, back) => {
      s.at(u, v, turn);
      const spring = h * 0.6, half = w / 2 - 0.2, rise = h * 0.27, n = w > 6 ? 18 : 8;
      if (back) s.box('#d09a4c', 0, h / 2, -0.55, w, h, 0.08);
      for (const k of [-1, 1]) {
        s.box('#f4f1e8', k * (w / 2 - 0.1), h / 2, 0, 0.42, h, 0.5); s.box('#dcd6c6', k * (w / 2 - 0.1), 0.3, 0, 0.54, 0.6, 0.62);
        // Two arcs meet in a point: each step fills the wall above the curve.
        for (let j = 0; j < n; j++) { const a = (j + 0.5) / n, y = spring + rise * Math.sin(Math.min(1, a * 1.02) * 1.3) / Math.sin(1.3); s.box('#f4f1e8', k * half * (1 - a), (y + h) / 2, 0, half / n + 0.01, h - y, 0.46); }
      }
      s.box('#ffffff', 0, h + 0.14, 0, w + 0.05, 0.28, 0.62); s.at(0, 0);
    };
    for (const k of [-1, 1]) for (let i = 0; i < 12; i++) arch(k * 26.9, -2.6 - i * 4.64, 4.64, 4.9, -k * Math.PI / 2, true);
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) arch(k * (8.2 + i * 4.9), -1.3, 4.9, 4.9, Math.PI, true);
    // Entrance portal.
    for (const k of [-1, 1]) { s.box('#f4f1e8', k * 4.7, 5.1, 0.6, 2.1, 10.2, 2.4); s.box('#a9523e', k * 4.7, 4.6, 1.84, 1.3, 7.4, 0.06); for (let j = 0; j < 9; j++) s.box('#f4f1e8', k * 4.7, 1.3 + j * 0.82, 1.88, 1.3, 0.08, 0.05); for (const q of [-0.4, 0, 0.4]) s.box('#f4f1e8', k * 4.7 + q, 4.6, 1.88, 0.07, 7.4, 0.05); solid.add(f, k * 4.7, 0.6, 2.1, 2.4); }
    arch(0, 0.9, 7.6, 9.4, 0, false); s.box('#f4f1e8', 0, 9.95, 0.6, 11.5, 0.6, 2.4); s.box('#205d56', 0, 9.95, 1.83, 9, 0.5, 0.05);
    s.sign('جامع مسجد', 0, 9.95, 1.88, 7.6, 0.48, 0, { bg: '#205d56', fg: '#fff4d4' });
    for (const k of [-1, 1]) {
      s.at(k * 3.3, 0.5, k * 1.28);
      for (let j = 0; j < 13; j++) s.box('#1e6a78', -k * (0.12 + j * 0.25), 2.25, 0, 0.05, 4.2, 0.05); for (const y of [0.3, 1.5, 2.7, 4.2]) s.box('#1e6a78', -k * 1.62, y, 0, 3.2, 0.12, 0.08); s.box('#2b8a96', -k * 1.62, 0.9, 0, 3.1, 1.05, 0.05); for (const q of [0.8, 2.4]) s.box('#c9a13f', -k * q, 2.1, 0.02, 0.5, 0.5, 0.06, 0, 0, 0.785);
      s.at(0, 0); solid.add(f, k * 2.95, -0.9, 0.3, 2.9);
    }
    for (let j = 0; j < 3; j++) s.box('#c3ccd0', 0, 0.05 + j * 0.025, 3.2 - j * 0.5, 13, 0.1, 2.4 - j * 0.6);
    // A tall square minaret of cream lattice, with a balcony and small dome.
    const M = [-22.5, 3.6], H = 31; s.at(...M);
    s.box('#e7ddc4', 0, 1.6, 0, 4.2, 3.2, 4.2); solid.add(f, ...M, 4.2, 4.2);
    s.box('#8f8064', 0, H / 2, 0, 2.3, H, 2.3);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box('#f0e7d0', a * 1.45, H / 2, b * 1.45, 0.5, H, 0.5);
    for (let y = 3.6; y < H; y += 0.9) for (let q = 0; q < 4; q++) s.box('#efe5cc', (q < 2 ? (q ? 1 : -1) : 0) * 1.45, y, (q > 1 ? (q > 2 ? 1 : -1) : 0) * 1.45, q < 2 ? 0.14 : 2.6, 0.16, q < 2 ? 2.6 : 0.14);
    for (const q of [-0.5, 0, 0.5]) for (const k of [-1, 1]) { s.box('#efe5cc', q, H / 2, k * 1.45, 0.11, H, 0.12); s.box('#efe5cc', k * 1.45, H / 2, q, 0.12, H, 0.11); }
    s.box('#f5efdf', 0, H, 0, 4.7, 0.4, 4.7); for (const k of [-1, 1]) { s.box('#f5efdf', k * 2.2, H + 0.7, 0, 0.16, 1, 4.5); s.box('#f5efdf', 0, H + 0.7, k * 2.2, 4.5, 1, 0.16); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box('#f0e7d0', a * 1.1, H + 2.3, b * 1.1, 0.36, 4, 0.36); s.box('#f5efdf', 0, H + 4.4, 0, 3.1, 0.35, 3.1);
    const dome = new T.Mesh(new T.LatheGeometry([[0, 0], [1.2, 0], [1.42, 0.6], [1.35, 1.3], [0.85, 2.1], [0.3, 2.7], [0, 3.2]].map((q) => new T.Vector2(...q)), 20), new T.MeshLambertMaterial({ color: '#f8f4e9', side: T.DoubleSide })), [x, z] = f.point(...M); dome.position.set(x, H + 4.55, z); s.group.add(dome);
    s.rod('#d5a748', 0, H + 8.3, 0, 0.1, 1.6, 0.1); s.at(0, 0);
    crowd.push({ f, u: -4, v: -18, turn: 0, id: 52, mode: 'stand' }, { f, u: 1.3, v: -18, turn: 0, id: 43, mode: 'stand' }, { f, u: 5.4, v: 4.6, turn: 1.2, id: 47, mode: 'stand' });
    sites.push(s.done()); keepOut.push([f, 31, 7]);
  }
}
