import * as T from 'three';
import { frame, site, puBadge } from './sites';
import { masonry } from './surfaces';
import { arcade } from './precinct';
import { man } from './person';

// Fourth review: Chemical Engineering and the Faculty of Engineering, the
// Sheikh Zayed Islamic Center, the Undergraduate main gate, Hostel 1, and
// people praying and making wudu in the Jamia Masjid.
const iron = '#17191c', white = '#f2f0e8';
export function quarter(scene, local, { solid, sites, crowd, keepOut, trees, bikes, hostel, runWall, low }) {
  const rises = [];
  const put = (s, mesh, u, y, v, turn = 0) => { const [x, z] = s.f.point(u, v); mesh.position.set(x, y, z); mesh.rotation.y = s.f.angle + turn; s.group.add(mesh); return mesh; };
  // Barrel canopy: the axis runs along v, w is the span along u.
  const vault = (s, u, v, w, d, y, skin, rim) => {
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * (i + 0.5)) / 7, x = (w / 2) * Math.cos(a), h = 0.75 * Math.sin(a), t = Math.atan2(0.75 * Math.cos(a), (-w / 2) * Math.sin(a)), l = (Math.PI / 7) * Math.hypot((w / 2) * Math.sin(a), 0.75 * Math.cos(a)) * 1.06;
      s.box(skin, u + x, y + h, v, l, 0.05, d, 0, 0, t); for (const k of [-1, 1]) s.box(rim, u + x, y + h - 0.05, v + (k * d) / 2, l, 0.16, 0.05, 0, 0, t);
    }
  };
  const grille = (s, u, v, turn, w, h, n = 12) => { s.at(u, v, turn); for (const y of [0.15, 0.95, h - 0.45, h - 0.1]) s.box(iron, w / 2, y, 0, w, 0.06, 0.05); for (let j = 0; j <= n; j++) s.box(iron, (w * j) / n, h / 2 + 0.05, 0, 0.032, h, 0.032); s.at(0, 0); };
  const panes = (s, u, y, v, w, h, cols, bar = '#d8d6cc') => { s.box('#223039', u, y, v, w, h, 0.06); for (let i = 0; i <= cols; i++) s.box(bar, u - w / 2 + (w * i) / cols, y, v + 0.05, 0.06, h, 0.05); for (const k of [-1, 1]) s.box(bar, u, y + (k * h) / 2, v + 0.05, w, 0.06, 0.06); };

  // ---- Institute of Chemical Engineering & Technology
  {
    const f = frame(local, 4754.8, -1356.1, -0.639, -0.769), s = site(scene, f, 230, { box: 4200, rod: 700, ball: 700, soft: 260, shade: 60 });
    masonry(s.packs.box.material); s.at(0, 0);
    const red = '#bf4f4b', G = -20;
    s.box('#aaa79d', 0, 0.02, -6.2, 105, 0.04, 12.2);
    // Gate block: two arched openings in one brick wall.
    for (const u of [G - 5.3, G, G + 5.3]) { s.box(red, u, 2, -2, 1.1, 4, 3.4); solid.add(f, u, -2, 1.1, 3.4); }
    s.box(red, G, 4.3, -2, 11.7, 1.5, 3.4); s.box('#e8e2d4', G, 5.1, -2, 12, 0.14, 3.7); s.box('#f3efe4', G, 3.5, -2, 9.6, 0.1, 3.3);
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; s.box(white, G + k * 2.65 + a * 1.85, 3.52 - 0.5 * a * a, -0.24, 0.5, 0.44, 0.16, 0, 0, -a * 0.5); }
    s.sign('INSTITUTE OF CHEMICAL ENGINEERING & TECHNOLOGY', G, 4.66, -0.28, 11.2, 0.62, 0, { bg: '', fg: '#0b0b0b' }); s.sign('Est. 1917', G, 4.17, -0.28, 2.6, 0.5, 0, { bg: '', fg: '#141414' });
    grille(s, G - 4.7, -0.6, 0, 2.1, 3.1); grille(s, G - 2.6, -0.6, 0, 2.05, 3.1); solid.add(f, G - 2.65, -0.6, 4.2, 0.25);
    grille(s, G + 0.6, -0.6, 1.2, 2.05, 3.1); grille(s, G + 4.7, -0.6, Math.PI - 1.2, 2.05, 3.1);
    for (const u of [G - 2.6, G + 2.6]) s.box('#fff6d8', u, 3.43, -2, 1, 0.04, 0.2);
    put(s, puBadge(0.9), G, 2.5, -0.27);
    s.box('#7a6248', G + 7.2, 0.45, -1.2, 0.5, 0.06, 0.5); s.box('#7a6248', G + 7.2, 0.8, -1.42, 0.5, 0.55, 0.05); for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) s.box('#2a2622', G + 7.2 + a, 0.22, -1.2 + b, 0.04, 0.44, 0.04);
    crowd.push({ f, u: G + 5.2, v: 0.9, turn: Math.PI, id: 33, mode: 'guard' });
    // Canopied walk and planters with clipped golden shrubs.
    for (let u = -12.4; u < 14; u += 2.9) { vault(s, u, -7, 2.9, 3.6, 2.9, '#e7ead9', '#1f8a4c'); for (const k of [-1.6, 1.6]) s.rod('#4b555b', u - 1.45, 1.5, -7 + k, 0.08, 3, 0.08); }
    s.box(red, 0.6, 0.35, -3.4, 27, 0.7, 1.9); s.box('#4b3a2a', 0.6, 0.71, -3.4, 26.5, 0.04, 1.5); solid.add(f, 0.6, -3.4, 27, 1.9);
    for (let j = 0; j < 12; j++) { const u = -11.6 + j * 2.2; for (let b = 0; b < 9; b++) { const g = b * 2.4; s.ball(['#c9952c', '#7f9a34', '#d8ac3b', '#4f7a35'][(b + j) % 4], u + 0.36 * Math.sin(g), 1.1 + b * 0.2, -3.4 + 0.36 * Math.cos(g), 0.72, 0.6, 0.72); } }
    s.rod('#d7dadb', 3.9, 5, -3.4, 0.09, 10, 0.09); s.box('#0f6b3c', 4.5, 9.3, -3.4, 1.2, 1, 0.03); s.box('#f4f4f0', 4.05, 9.3, -3.4, 0.3, 1.01, 0.035); s.ball('#f4f4f0', 4.66, 9.3, -3.38, 0.4, 0.4, 0.03);
    // Single-storey range behind the court, then the two-storey faculty.
    const B = -12.35;
    for (let u = -52; u < 11; u += 3.5) { s.box(red, u - 1.75, 3.6, B + 0.1, 0.5, 7.2, 0.4); if (Math.abs(u - G) < 2) continue; for (const y of [1.9, 5.3]) panes(s, u, y, B + 0.08, 2.6, 1.6, 3); s.box('#dcd6c8', u, 3.7, B + 0.2, 3, 0.3, 0.5); }
    s.box('#1d282e', G, 1.5, B + 0.1, 3, 3, 0.1); panes(s, G, 1.5, B + 0.12, 2.8, 2.9, 4); s.box('#dcd6c8', G, 3.3, B + 1.2, 5, 0.25, 2.6); s.box('#dcd6c8', -20, 7.45, B + 0.1, 63, 0.3, 0.9);
    const grey = '#a3a5a6';
    for (let j = 0; j <= 5; j++) s.box(grey, 12 + j * 8, 4, B + 0.5, 0.7, 8, 1.1);
    for (const y of [0.2, 4, 7.75]) s.box(grey, 32, y, B + 0.5, 40.6, 0.55, 1.1);
    for (let j = 0; j < 5; j++) for (const y of [0.45, 4.25]) { const u = 16 + j * 8; s.box('#8f3f38', u, y + 1.3, B + 0.35, 7.3, 2.5, 0.3); panes(s, u, y + 2.95, B + 0.45, 7.1, 0.75, 7, '#c9ccca'); if (y < 1) vault(s, u, B + 1.7, 7, 1.6, 3.15, '#2f9a5c', '#1b6b3d'); }
    s.box('#1d6b4a', 32, 8.75, B + 0.6, 26, 1.35, 0.2); s.sign('FACULTY OF ENGINEERING & TECHNOLOGY', 32, 8.75, B + 0.72, 25, 1.1, 0, { bg: '#1d6b4a' });
    // Bike park under green vaults, closed from the lane by a block wall.
    for (let u = 18; u < 50; u += 4) { vault(s, u, -5.6, 4, 4.6, 2.5, '#3aa566', '#1b6b3d'); for (const k of [-2, 2]) s.rod('#3c464b', u - 2, 1.3, -5.6 + k, 0.09, 2.6, 0.09); }
    for (const k of [-2, 2]) s.rod('#3c464b', 50, 1.3, -5.6 + k, 0.09, 2.6, 0.09);
    bikes(s, 34, -5.6, 31, 0, 5); s.at(0, 0);
    s.box('#b9b3a7', 33, 0.4, -0.1, 37, 0.8, 0.26); s.box('#cfc9bc', 33, 0.83, -0.1, 37, 0.08, 0.36); solid.add(f, 33, -0.1, 37, 0.3);
    s.sign('PARKING', 15.4, 2.2, -0.7, 2, 0.5, 0, { bg: '#1d6b4a' }); for (const k of [14.6, 16.2]) s.rod('#525b60', k, 1.2, -0.75, 0.07, 2.4, 0.07);
    crowd.push({ f, u: G - 1, v: -6, turn: 1, id: 21, mode: 'stand' }, { f, u: G, v: -6.3, turn: -1.4, id: 10, mode: 'stand' }, { f, u: 26, v: -9.6, turn: 2, id: 4, mode: 'stand' });
    const at = (u) => [4754.8 + 0.769 * u, -1356.1 - 0.639 * u], run = (a, b) => Array.from({ length: Math.round((b - a) / 2.4) + 1 }, (_, i, l = Math.round((b - a) / 2.4)) => at(a + ((b - a) * i) / l));
    runWall(run(-53, G - 6), 'low', () => true); runWall(run(G + 6, 14), 'low', () => true);
    s.at(0, 0); for (let u = 15; u < 52; u += 0.3) s.box(iron, u, 1.12, -0.1, 0.03, 0.55, 0.03); s.box(iron, 33, 1.38, -0.1, 37, 0.05, 0.05);
    keepOut.push([f, 54, 13]); sites.push(s.done());
  }
  // ---- Sheikh Zayed Islamic Center
  {
    const walls = [[3796.9, -2450.9, 3746.5, -2494.6], [3746.5, -2494.6, 3705, -2446.2], [3755.4, -2402.7, 3796.9, -2450.9]];
    for (const [j, [a, b, c, d]] of walls.entries()) {
      const W = Math.hypot(c - a, d - b), f = frame(local, (a + c) / 2, (b + d) / 2, -(d - b) / W, (c - a) / W), s = site(scene, f, 330, { box: 3600, rod: 240, ball: 700 });
      s.at(0, 0); const n = Math.round(W / 4.5), w = W / n, cream = '#eee0ba', front = j === 0;
      s.box('#cfc9ba', 0, 0.06, 1.9, W + 2, 0.12, 5);
      for (let i = 0; i < n; i++) {
        const u = -W / 2 + w * (i + 0.5), mid = front && Math.abs(u) < 5;
        if (!mid) arcade(s, u, 3.6, w, 4.2, 0, false, 0.1, 0.46);
        arcade(s, u, 2.1, w, 4.9, 0, false, 4.7, 0.3);
        s.box(cream, u, 2.2, 0.16, w, 4.2, 0.1); s.box(cream, u, 7.1, 0.16, w, 4.9, 0.1);
        panes(s, u, 6.3, 0.24, 2.1, 1.7, 3); panes(s, u, 8.6, 0.24, 2.1, 0.6, 3); if (!mid) panes(s, u, 1.9, 0.24, 2.3, 1.9, 3);
        if (!mid) solid.add(f, u - w / 2, 3.6, 0.5, 0.5);
        for (const q of [-1, 1]) s.rod(white, u + q * (w / 2 - 0.1), 6.3, 2.1, 0.36, 3.2, 0.36);
      }
      s.box(white, 0, 4.48, 2.1, W + 1, 0.4, 4.2); for (let u = -W / 2; u < W / 2; u += 0.32) if (!(front && Math.abs(u) < 4.5)) s.box(white, u, 5.1, 3.9, 0.07, 0.7, 0.07); s.box(white, 0, 5.48, 3.9, W + 1, 0.1, 0.16);
      s.box('#f7f5ee', 0, 9.95, 1.4, W + 6, 0.6, 8.4); s.box('#d9d5c9', 0, 9.6, 1.4, W + 5.2, 0.14, 7.6);
      if (front) {
        // Grey marble entrance between two flights of steps.
        s.box('#c3c8ca', 0, 2.3, 3.3, 7.2, 4.5, 1); s.box('#1d282e', 0, 1.6, 3.84, 3.2, 3, 0.08); panes(s, 0, 1.6, 3.86, 3.1, 2.9, 4); solid.add(f, 0, 3.3, 7.2, 1.2);
        for (const k of [-1, 1]) { for (let q = 0; q < 14; q++) s.box('#dcdedb', k * (4 + q * 0.42), 2.25 - q * 0.16, 4.5, 0.44, 4.5 - q * 0.32, 1.5); s.box(white, k * 6.8, 3.4, 5.3, 6.6, 0.12, 0.12, 0, 0, -k * 0.36); solid.add(f, k * 6.8, 4.5, 6.2, 1.6); }
        s.box('#123f7a', 0, 9.95, 5.66, 15, 0.62, 0.06); s.sign('SHEIKH ZAYED ISLAMIC CENTER', 0, 9.95, 5.72, 14, 0.56, 0, { bg: '#123f7a' });
        s.box('#c9c4b6', 0, 0.04, 6.6, 3.6, 0.06, 3);
      }
      for (let u = -W / 2 + 3; u < W / 2 - 2; u += 3.4) { if (front && Math.abs(u) < 9) continue; const kind = Math.round(u) % 3; if (kind === 0) for (const [y, r] of [[0.7, 1.5], [1.4, 1.15], [2.1, 0.8], [2.7, 0.4]]) s.ball('#2f5a34', u, y, 6, r, 0.9, r); else for (let b = 0; b < 4; b++) s.ball(kind === 1 ? '#4f7f36' : '#b9ab35', u - 0.6 + b * 0.4, 0.55, 6, 0.9, 1, 0.9); }
      keepOut.push([f, W / 2 + 3, 9]); sites.push(s.done());
    }
    // Drum and dome over the middle of the block.
    const f = frame(local, 3751, -2448.6, 0.656, -0.755), s = site(scene, f, 620, { box: 260 }); s.at(0, 0);
    for (let k = 0; k < 28; k++) { const a = (k * Math.PI) / 14; s.box('#f3ead0', 10.2 * Math.sin(a), 11.6, 10.2 * Math.cos(a), 2.36, 3.8, 0.5, 0, a); s.box('#26343b', 10.48 * Math.sin(a), 11.8, 10.48 * Math.cos(a), 1.1, 1.7, 0.05, 0, a); s.box(white, 10.6 * Math.sin(a), 13.5, 10.6 * Math.cos(a), 2.5, 0.3, 0.6, 0, a); }
    const shape = [[10.1, 0], [10.7, 1.4], [10.8, 3], [10.2, 4.9], [8.8, 6.6], [6.6, 8.1], [4, 9.1], [1.6, 9.7], [0.3, 10.1], [0, 10.3]].map((q) => new T.Vector2(...q));
    put(s, new T.Mesh(new T.LatheGeometry(shape, 44), new T.MeshLambertMaterial({ color: '#efe3c0', side: T.DoubleSide })), 0, 13.6, 0); s.box('#c9a13f', 0, 24.6, 0, 0.16, 1.7, 0.16);
    sites.push(s.done());
    // Entrance gate with the blue name board on two poles.
    const g = frame(local, 3819.2, -2445.4, 0.754, 0.657), q = site(scene, g, 200, { box: 420, rod: 60, ball: 10 }); q.at(0, 0);
    for (const k of [-1, 1]) {
      q.box('#f0eee6', k * 4.1, 1.5, 0, 1.5, 3, 1); q.box('#dedacd', k * 4.1, 3.06, 0, 1.7, 0.14, 1.2); solid.add(g, k * 4.1, 0, 1.5, 1);
      q.sign('WELCOME', k * 4.1, 1.35, 0.52, 1.1, 0.34, 0, { bg: '#1d6fb0' }); q.box('#1d6fb0', k * 4.1, 1.75, 0.505, 1.15, 2, 0.02); put(q, puBadge(0.9), k * 4.1, 2.2, 0.53);
      q.rod('#1b3f7d', k * 4.9, 3.2, 0, 0.15, 6.4, 0.15); grille(q, k * 3.3, -0.3, k > 0 ? Math.PI - 1.35 : 1.35, 2.9, 2, 13); solid.add(g, k * 3, -1.8, 0.25, 2.8);
      for (const y of [0.3, 1.7]) q.box(iron, k * 6.9, y, 0, 4, 0.06, 0.05); for (let j = 0; j < 20; j++) q.box(iron, k * (5 + j * 0.2), 1, 0, 0.03, 1.9, 0.03); solid.add(g, k * 6.9, 0, 4, 0.25);
    }
    q.box('#1b3f8f', 0, 5.6, 0, 10.4, 1.7, 0.14);
    for (const k of [1, -1]) { q.sign('شیخ زاید اسلامک سنٹر', 0, 5.98, k * 0.09, 6, 0.72, k > 0 ? 0 : Math.PI, { bg: '#1b3f8f' }); q.sign('SHEIKH ZAYED ISLAMIC CENTER', 0, 5.2, k * 0.09, 7.6, 0.62, k > 0 ? 0 : Math.PI, { bg: '#1b3f8f' }); for (const e of [-4.5, 4.5]) put(q, puBadge(1.25), e, 5.6, k * 0.09, k > 0 ? 0 : Math.PI); }
    q.box('#e9cdb4', 6.6, 1.5, -3.2, 2.6, 3, 2.6); q.box('#f4f1e8', 6.6, 3.08, -3.2, 3.2, 0.18, 3.2); q.box('#2b3a42', 5.28, 1.7, -3.2, 0.04, 1, 1.2); solid.add(g, 6.6, -3.2, 2.6, 2.6);
    crowd.push({ f: g, u: 4.3, v: -3, turn: Math.PI, id: 33, mode: 'guard' }); keepOut.push([g, 9, 6]); sites.push(q.done());
  }
  // ---- Undergraduate Centre: main entrance toward CHEP, up three steps.
  {
    const f = frame(local, 4795.05, -1172.3, -0.774, 0.634), s = site(scene, f, 190, { box: 700, rod: 60, ball: 260 }), blue = '#1b5f93';
    masonry(s.packs.box.material); s.at(0, 0);
    s.box('#d2ccbe', 0, 0.225, 2, 12, 0.45, 4); for (let j = 0; j < 2; j++) s.box('#c3bcad', 0, 0.15 - j * 0.075, 4.2 + j * 0.4, 12, 0.3 - j * 0.15, 0.4);
    rises.push((x, z) => { const [u, v] = f.uv(x, z); return Math.abs(u) > 6.05 || v < -0.3 || v > 4.85 ? 0 : v < 4.02 ? 0.45 : v < 4.42 ? 0.3 : 0.15; });
    for (const k of [-1, 1]) { s.box(white, k * 5.4, 2.6, 3.4, 0.7, 4.3, 0.7); s.box('#a9645c', k * 5.4, 0.8, 3.4, 0.86, 0.8, 0.86); solid.add(f, k * 5.4, 3.4, 0.7, 0.7); s.box('#8f9698', k * 2.6, 0.95, 4.3, 0.05, 1, 1, 0.3); }
    s.box(white, 0, 4.9, 2, 12.6, 0.5, 4.6); s.box('#fff6d8', 0, 4.63, 2, 2, 0.04, 0.4);
    s.box('#1d282e', 0, 1.95, 0.2, 6, 3, 0.1); for (const k of [-2, 0, 2]) panes(s, k, 1.95, 0.22, 1.9, 2.9, 2, white); for (const k of [-0.15, 0.15]) s.box('#c9a13f', k, 1.7, 0.34, 0.04, 0.6, 0.05);
    s.box(blue, 0, 5.55, 4.1, 11, 0.95, 0.12); s.sign('CENTRE FOR UNDERGRADUATE STUDIES', 0, 5.55, 4.18, 10.4, 0.72, 0, { bg: blue }); put(s, puBadge(1.5), 0, 6.92, 4.16); s.box(white, 0, 6.4, 4.08, 0.9, 0.9, 0.08);
    const V = 9.3; s.box('#c9bfaa', 0, 0.04, 7.4, 5, 0.06, 5.2);
    for (const k of [-1, 1]) {
      s.box('#a4583f', k * 3.4, 0.95, V, 0.6, 1.9, 0.6); s.box(white, k * 3.4, 1.96, V, 0.76, 0.12, 0.76); s.ball('#fff3cf', k * 3.4, 2.16, V, 0.3, 0.3, 0.3); solid.add(f, k * 3.4, V, 0.6, 0.6);
      s.at(k * 3.05, V - 0.1, k > 0 ? Math.PI - 1.3 : 1.3); for (const y of [0.25, 1.35]) s.box(blue, 1.3, y, 0, 2.6, 0.06, 0.05); for (let j = 0; j <= 11; j++) s.rod(blue, j * 0.236, 0.8, 0, 0.035, 1.25, 0.035); s.at(0, 0);
      for (let j = 0; j < 22; j++) s.ball(j % 2 ? '#3f6a30' : '#55803c', k * (6.8 + j * 0.45), 0.5, 2.2 + 0.2 * Math.sin(j * 7), 0.8, 0.95, 0.9);
    }
    const P = (u) => [4795.05 - 0.774 * V + 0.634 * u, -1172.3 + 0.634 * V + 0.774 * u], row = (a, b) => Array.from({ length: 9 }, (_, i) => P(a + ((b - a) * i) / 8));
    runWall(row(-22, -3.8), 'low', () => true); runWall(row(3.8, 22), 'low', () => true);
    crowd.push({ f, u: -4.2, v: 6.2, turn: 2.4, id: 15, mode: 'stand' }, { f, u: -3.6, v: 6.9, turn: -0.6, id: 24, mode: 'stand' }, { f, u: 2.4, v: V + 0.9, turn: Math.PI, id: 39, mode: 'guard' });
    keepOut.push([f, 12, 11]); sites.push(s.done());
  }
  // ---- Hostel 1: iron fence all round and a belt of trees on its right.
  {
    const f = frame(local, 5158.6, -1555.6, 0.64, 0.768), s = site(scene, f, 190, { box: 420, rod: 40, ball: 20 }); masonry(s.packs.box.material); s.at(0, 0);
    for (const k of [-1, 1]) { s.box('#a4583f', k * 3.1, 1.4, 0, 0.8, 2.8, 0.8); s.box(white, k * 3.1, 2.88, 0, 1, 0.14, 1); solid.add(f, k * 3.1, 0, 0.8, 0.8); grille(s, k * 2.7, -0.2, k > 0 ? Math.PI - 1.3 : 1.3, 2.5, 2.2); }
    s.box('#123f7a', 0, 3.7, 0, 7.2, 1.1, 0.12); for (const k of [-3.1, 3.1]) s.box(iron, k, 3.2, 0, 0.1, 0.9, 0.1);
    for (const k of [1, -1]) s.sign('QUAID-E-AZAM HALL|BOYS HOSTEL NO. 1', 0, 3.7, k * 0.07, 6.6, 0.95, k > 0 ? 0 : Math.PI, { bg: '#123f7a' });
    s.box('#c9bfaa', 0, 0.035, -6, 4.4, 0.05, 11);
    for (const [u, v, turn, id, mode] of [[-2.2, -2.4, Math.PI, 33, 'guard'], [3, -7, 1.2, 9, 'stand'], [2.2, -6.5, -1.9, 31, 'stand'], [-4, -8, 0.4, 5, 'lawn'], [-4.6, -9.2, 2.4, 20, 'lawn'], [-5.4, -8.2, -1.4, 46, 'lawn']]) crowd.push({ f, u, v, turn, id: man(id), mode });
    keepOut.push([f, 5, 12]); sites.push(s.done());
    const edge = [[5140.1, -1540.2], [5209.5, -1598.2], [5202.1, -1609.6], [5153.2, -1668.9], [5128.5, -1651.5], [5082.2, -1613.6], [5140.1, -1540.2]], points = [];
    edge.slice(1).forEach(([c, d], i) => { const [a, b] = edge[i], n = Math.round(Math.hypot(c - a, d - b) / 3); for (let k = 0; k < n; k++) { const p = [a + ((c - a) * k) / n, b + ((d - b) * k) / n]; points.push(Math.hypot(p[0] - 5158.6, p[1] + 1555.6) < 3.9 ? null : p); } });
    points.push(edge[0]); runWall(points, 'hostel', hostel);
    for (let t = 4; t < 92; t += 6.6) for (const o of [-5.4, 0, 5.4]) { const x = 5130.7 - 0.62 * t + 0.785 * o, y = -1529 - 0.785 * t - 0.62 * o, [u, v] = local(x, y); if (hostel([x, y])) trees.push([u, v, 3.9 + 0.5 * Math.sin(t + o), 1300 + Math.round(t * 3 + o), 9.6 + 1.3 * Math.sin(t * 1.3 + o)]); }
  }
  // ---- Jamia Masjid: shoes, wudu and a congregation in rows.
  const mosque = frame(local, 4727.35, -1610.85, 0.99, 0.142), cream = '#d9dee0';
  {
    const s = site(scene, mosque, 130, { box: 900, rod: 120, soft: 220 }); s.at(0, 0);
    const A = -23.6;
    s.box('#4f8f97', A - 1.3, 0.8, -14, 0.3, 1.6, 15); for (let v = -21; v <= -7; v += 0.5) s.box('#cfe6e6', A - 1.14, 0.8, v, 0.01, 1.6, 0.02); for (const y of [0.3, 0.8, 1.3]) s.box('#cfe6e6', A - 1.14, y, -14, 0.01, 0.02, 15);
    s.box(cream, A - 0.85, 0.2, -14, 0.7, 0.24, 15); s.box('#9ccbd6', A - 0.85, 0.325, -14, 0.5, 0.02, 14.8); solid.add(mosque, A - 1, -14, 1.1, 15);
    for (let j = 0; j < 9; j++) { const v = -20.4 + j * 1.6; s.rod('#c9ced0', A - 1.02, 1.02, v, 0.05, 0.24, 0.05, 0, 0, Math.PI / 2); s.rod('#c9ced0', A - 0.9, 0.96, v, 0.04, 0.12, 0.04); s.soft('#e8ebea', A, 0.27, v, 0.42, 0.34, 0.42); solid.add(mosque, A, v, 0.42, 0.42); if (j % 4 !== 2) { s.box('#bfe3ee', A - 0.9, 0.62, v, 0.03, 0.58, 0.03); crowd.push({ f: mosque, u: A + 0.1, v, turn: Math.PI / 2, id: man(3 + j * 8), mode: 'wuzu', y: -0.06, rate: 2.2 }); } }
    s.sign('وضو خانہ  •  WUDU', A - 1.12, 2.1, -14, 4, 0.6, Math.PI / 2, { bg: '#205d56' }); s.box('#205d56', A - 1.2, 2.1, -14, 0.08, 0.7, 4.1);
    // Shoe racks just inside the gate.
    for (const k of [-1, 1]) {
      for (const y of [0.18, 0.55, 0.92, 1.29]) s.box('#8a5a36', k * 9.4, y, -2.5, 5, 0.04, 0.42); for (const q of [-2.5, 0, 2.5]) s.box('#6b4429', k * 9.4 + q, 0.68, -2.5, 0.06, 1.36, 0.44); solid.add(mosque, k * 9.4, -2.5, 5.1, 0.5);
      for (let j = 0; j < 52; j++) { if (j === 20 && k > 0) continue; if (j % 7 === 3) continue; const u = k * 9.4 - 2.3 + (j % 13) * 0.37, y = 0.25 + Math.floor(j / 13) * 0.37; for (const q of [-0.07, 0.07]) s.soft(['#2b2622', '#6b4a33', '#e4e0d6', '#3a3d46', '#8a6a48'][(j * 3 + (k > 0 ? 1 : 0)) % 5], u + q, y, -2.5, 0.1, 0.09, 0.27); }
      s.box('#8a5a36', k * 9.4, 0.46, -4, 3.4, 0.06, 0.42); for (const q of [-1.5, 1.5]) s.box('#6b4429', k * 9.4 + q, 0.22, -4, 0.08, 0.44, 0.36); solid.add(mosque, k * 9.4, -4, 3.4, 0.42);
      s.sign('PLEASE REMOVE YOUR SHOES|جوتے یہاں اتاریں', k * 9.4, 2, -2.3, 3, 0.8, Math.PI, { bg: '#205d56' });
      for (const q of [-0.8, 0.7]) crowd.push({ f: mosque, u: k * 9.4 + q, v: -3.95, turn: Math.PI, id: man(12 + k * 5 + Math.round(q * 9)), mode: 'unlace', rate: 2 });
    }
    sites.push(s.done());
    const rows = low ? 2 : 3, half = low ? 3 : 5;
    for (let r = 0; r < rows; r++) for (let i = -half; i <= half; i++) crowd.push({ f: mosque, u: i * 0.78, v: -55.4 + r * 1.75, turn: 0, id: man(2 + ((r * 17 + (i + 9) * 5) % 60)), pray: 0 });
    crowd.push({ f: mosque, u: 0, v: -57.3, turn: 0, id: man(54), pray: -0.5 });
    for (const [u, v, o] of [[-12, -48, 9], [-9.5, -41, 15], [11, -46, 4], [13.5, -38, 19], [7.5, -33, 12]]) crowd.push({ f: mosque, u, v, turn: 0, id: man(Math.round(20 + o * 2)), pray: o });
  }
  const inMosque = (x, z) => { const [u, v] = mosque.uv(x, z); return Math.abs(u) < 31 && v < -1.5 && v > -98; };
  const hall = local(5140, -1603);
  return {
    rise: (x, z) => rises.reduce((m, f) => Math.max(m, f(x, z)), 0),
    sacred: inMosque,
    men: (x, z) => { const [u, v] = mosque.uv(x, z); return (Math.abs(u) < 33 && v < 7 && v > -98) || Math.hypot(x - hall[0], z - hall[1]) < 76; },
    draw(p, x, z) {
      // The visitor's own shoes wait in the empty place on the rack.
      if (!inMosque(x, z)) return;
      const [a, b] = mosque.point(9.4 - 2.3 + 7 * 0.37, -2.5); p.place(a, b, mosque.angle);
      for (const q of [-0.07, 0.07]) p.soft('#f4f1e8', q, 0.62, 0, 0.1, 0.1, 0.28);
    },
  };
}
// One rak'ah in 26 seconds. Everyone in a row follows the same clock.
export function posture(t) {
  const s = ((t % 26) + 26) % 26;
  return s < 11 ? 'qiyam' : s < 14 ? 'ruku' : s < 15.5 ? 'qiyam' : s < 18.5 ? 'sajda' : s < 20.5 ? 'jalsa' : s < 23.5 ? 'sajda' : 'jalsa';
}
