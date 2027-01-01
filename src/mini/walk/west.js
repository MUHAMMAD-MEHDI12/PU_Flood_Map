import { frame, site, board } from './sites';
import { masonry } from './surfaces';
import { vehicle, motorbike } from './models';
import { FRONTS, palms } from './facades';
import { pave, put, crest, win, shutter, flag, lamp, umbrella, ashoka, hedge, pot, ac, seat, leafGate } from './kit';

// Fifth review: departments on the west of the campus, along Jannat Road and
// the PU Main Road, modelled from the owner's video stills. Positions follow
// the digitised footprints. Energy & Environmental Engineering is newer than
// the mapping and stands where the video passes it, so its place is estimated.
const brick = '#9a4536', iron = '#17191c', white = '#f1efe7';
export function west(scene, local, { solid, sites, crowd, keepOut, trees, runWall, low }) {
  const rises = [];
  const open = (key, { plain, ...caps }, reach = 230) => {
    const [e, n, ne, nn, W] = FRONTS[key], f = frame(local, e, n, ne, nn), s = site(scene, f, low ? reach * 0.8 : reach, { box: 1500, rod: 160, ball: 700, soft: 40, shade: 6, ...caps });
    masonry(s.packs.box.material, { brick: !plain }); s.at(0, 0);
    const grid = (u, v) => { const [x, z] = f.point(u, v), [o, q] = local(0, 0), [a, b] = local(1, 0), [c, d] = local(0, 1); return [(x - o) * (a - o) + (z - q) * (b - q), (x - o) * (c - o) + (z - q) * (d - q)]; };
    return { s, f, W, grid, row: (a, b, v) => Array.from({ length: Math.round(Math.abs(b - a) / 2.4) + 1 }, (_, i, l = Math.round(Math.abs(b - a) / 2.4)) => grid(a + ((b - a) * i) / l, v)) };
  };
  const tree = (f, u, v, r, tall) => { const [x, z] = f.point(u, v); trees.push([x, z, r, 2100 + Math.round(u * 3 + v), tall]); };
  const close = (s, w, d) => { keepOut.push([s.f, w, d]); sites.push(s.done()); };

  // ---- Institute of Administrative Sciences: a concrete frame filled with brick.
  {
    const { s, f, W } = open('ias', { box: 2100 }), grey = '#cdbfa8', n = 9, b = W / n, H = 7.6;
    s.box(brick, 0, H / 2, 0.06, W, H, 0.2);
    for (let i = 0; i <= n; i++) s.box(grey, -W / 2 + i * b, H / 2 + 0.35, 0.34, 0.5, H + 0.7, 0.62);
    for (const y of [3.75, 6.7]) s.box(grey, 0, y, 0.3, W, 0.42, 0.5); s.box('#7d3a2f', 0, 7.35, 0.25, W, 0.85, 0.3); s.box(grey, 0, 7.82, 0.3, W + 0.6, 0.12, 0.5);
    for (let i = 0; i < n; i++) { const u = -W / 2 + (i + 0.5) * b; win(s, u - 0.3, 5.3, 0.2, 2.1, 1.7, { cols: 2 }); if (i % 2) win(s, u + 1.4, 5.3, 0.2, 0.5, 1.7, { cols: 1 }); if (i === 3 || i === 4) continue; win(s, u, 1.9, 0.2, 2.2, 1.4); s.box(grey, u, 2.9, 0.5, 2.6, 0.4, 0.5); if (i % 3 === 2) ac(s, u - 1.7, 3.1, 0.2); }
    const U = -W / 2 + 4 * b; s.box(grey, U, 3.55, 1.1, 2 * b + 0.3, 1.1, 1.9); shutter(s, U, 1, 2 * b - 0.6, 3, 0, '#8f8a7c');
    s.sign('INSTITUTE OF ADMINISTRATIVE SCIENCES|IAS', U, 3.56, 2.07, 8.4, 0.92, 0, { bg: '', fg: '#6b5842' });
    pave(s, U, 9, 5, 14, {}); pave(s, 0, 3.4, W, 3.4, { kind: 'plain', tile: 4 });
    for (const [u, v, t] of [[-16, 6.4, 0], [-11.5, 6.6, 0], [4, 6.4, 0], [9, 6.6, 0], [14, 6.4, 0]]) seat(s, solid, u, v, t);
    for (const [u, v] of [[-14, 11], [6.5, 11.5]]) { s.rod('#b9562f', u, 0.72, v, 1.5, 0.09, 1.5); s.rod('#8c3f22', u, 0.35, v, 0.4, 0.7, 0.4); for (let k = 0; k < 4; k++) s.box('#b9562f', u + 1.35 * Math.cos(k * 1.571), 0.42, v + 1.35 * Math.sin(k * 1.571), k % 2 ? 1.2 : 0.4, 0.08, k % 2 ? 0.4 : 1.2); solid.add(f, u, v, 1.5, 1.5); }
    for (const u of [-19, -9.5, 2.4, 12, 18]) ashoka(s, solid, u, 3.1, 4.2, 1.4); lamp(s, solid, -2.5, 6, '#d8ab90', 3.2); lamp(s, solid, 11, 8, '#d8ab90', 3.2);
    solid.add(f, U - b, 1.1, 0.5, 2); solid.add(f, U + b, 1.1, 0.5, 2);
    crowd.push({ f, u: -16.3, v: 6.5, turn: 0, id: 14, mode: 'sit' }, { f, u: 4.4, v: 6.5, turn: 0, id: 22, mode: 'sit' }, { f, u: 7, v: 8.6, turn: 2, id: 9, mode: 'stand' }, { f, u: 7.9, v: 8.8, turn: -1.4, id: 31, mode: 'stand' });
    tree(f, -20.5, 8.6, 4.2, 10.5); tree(f, 17, 13.5, 4.4, 10); close(s, W / 2, 14);
  }
  // ---- The GSAL end of the incubation centre: brick between worn concrete
  // pilasters, a porch with a balcony, and the tuff-tile path along the front.
  {
    const { s, f, W } = open('lab', { box: 900, ball: 1300, rod: 60 }, 200), grey = '#c9c2b2', H = 9.9, side = frame(local, 4133.45, -2192.2, 0.69, -0.72);
    const face = (at, l, n, door) => {
      const b = l / n, place = (u, v, turn = 0) => { const [x, z] = at.point(u, v), [p, q] = f.uv(x, z); s.at(p, q, at.angle - f.angle + turn); };
      place(0, 0); s.box(brick, 0, H / 2, 0.06, l, H, 0.24); s.box('#6a2f26', 0, H - 0.3, 0.16, l + 0.2, 0.7, 0.4); s.box(grey, 0, H - 1, 0.24, l, 0.55, 0.4); s.box('#ddd5c0', 0, 4.7, 0.24, l, 0.5, 0.4); s.box('#9a948a', 0, 0.3, 0.2, l, 0.6, 0.34);
      for (let i = 0; i <= n; i++) s.box(i % 2 ? '#d8d1c0' : grey, -l / 2 + i * b, H / 2 - 0.3, 0.42, 0.62, H - 0.6, 0.72);
      for (let i = 0; i < n; i++) { const u = -l / 2 + (i + 0.5) * b; if (door && i === Math.floor(n / 2)) continue; if (door && i % 4) continue; win(s, u, 2.3, 0.24, 1.9, 2.2, { glass: '#3d6a74', bar: '#4b5356' }); for (const k of [-1, 1]) s.box(grey, u + k * 0.6, 3.68, 0.6, 1.3, 0.16, 0.9, 0, 0, -k * 0.14); }
      s.at(0, 0);
    };
    face(f, W, 5, true); face(side, 14.3, 4, false);
    for (const k of [-1, 1]) for (const v of [0.9, 4.2]) { s.box('#ddd7c8', k * 2.6, 4.6, v, 0.5, 9.2, 0.5); solid.add(f, k * 2.6, v, 0.5, 0.5); }
    s.box(grey, 0, 4.9, 2.4, 5.8, 0.4, 4.2); s.box(grey, 0, 5.8, 4.3, 5.7, 1.5, 0.2); for (const k of [-1, 1]) s.box(grey, k * 2.75, 5.8, 2.5, 0.2, 1.5, 3.6); s.box(grey, 0, 9.3, 2.4, 5.8, 0.6, 4.2); s.box('#7d3a2f', 0, 9.9, 2.4, 6, 0.7, 4.4);
    s.box('#efece3', 0, 1.9, 0.24, 1.9, 3.3, 0.1); s.box('#22302f', 0, 3.2, 0.3, 1.7, 0.5, 0.05); for (const k of [-1, 1]) { s.box('#dcdad2', k * 1.75, 2, 0.24, 0.8, 0.7, 0.05); } s.sign('GSAL', 1.75, 2.75, 0.26, 0.8, 0.4, 0, { bg: '#dfe8ee', fg: '#1b5f93' });
    for (let j = 0; j < 4; j++) s.box('#e4ddd2', 0, 0.07 + j * 0.13, 3.9 - j * 0.4, 6.4, 0.14, 4.4 - j * 0.8); rises.push((x, z) => { const [u, v] = f.uv(x, z); return Math.abs(u) > 3.2 || v < 0 || v > 6.1 ? 0 : 0.53 * Math.min(1, (6.1 - v) / 1.6); });
    for (const u of [-7.4, 6.6]) umbrella(s, solid, u, 7.2, 1.5, 1.5); seat(s, solid, 6.4, 3.4, 0);
    s.at(8.4, 9.6, 0.2); for (const k of [-0.62, 0.62]) s.rod('#b9bec0', k, 0.75, 0, 0.06, 1.5, 0.06); s.box('#aab2b6', 0, 1.1, 0.02, 1.2, 0.9, 0.05); s.at(0, 0);
    // The path: grey with red edges, hedged shrubs on the wall side, big trees opposite.
    const o = { ...s, f: side, at: (u, v) => { const [x, z] = side.point(u, v), [p, q] = f.uv(x, z); s.at(p, q, side.angle - f.angle); } }; pave(o, -14, 7.2, 3.4, 62, { turn: Math.PI / 2 }); pave(s, 0, 9.3, 3, 7, {});
    for (let u = -5.5; u < 6.5; u += 2.9) { o.at(u, 3.4); for (let j = 0; j < 8; j++) s.ball(['#4b7a33', '#5d8c3c', '#3f6a2d'][j % 3], 0.5 * Math.cos(j * 2.4), 0.6 + 0.07 * j, 0.45 * Math.sin(j * 2.4), 0.95, 0.9, 0.95); } s.at(0, 0);
    for (let u = -40; u < 12; u += 8.5) if (Math.abs(u + 21) > 5) { const [x, z] = side.point(u, 11.6); trees.push([x, z, 4.4, 2200 + Math.round(u), 10.6]); }
    close(s, W / 2, 9); keepOut.push([side, 40, 9]);
  }
  // ---- United Bank: blue band over dark red walls and a lit entrance porch.
  {
    const { s, f, W } = open('ubl', { plain: true, box: 900, rod: 120, ball: 120 }), blue = '#1f7bd2', red = '#8e3a34', H = 5.6;
    const ring = [[4049.2, -1831.1], [4038.5, -1842.3], [4031.3, -1842.6], [4018.9, -1830.6], [4033.4, -1815.8]];
    ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % 5], l = Math.hypot(c - a, d - b), [x, z] = local((a + c) / 2, (b + d) / 2), [u, v] = f.uv(x, z), [p, q] = local(a, b), [m, o] = local(c, d), turn = Math.atan2(-(o - q), m - p) - f.angle; s.at(u, v, turn); s.box(blue, 0, 5.05, 0, l + 0.5, 1.15, 0.5); s.box(red, 0, 4, 0, l + 0.3, 0.95, 0.36); s.box('#dcd8cc', 0, 3.45, 0, l + 0.3, 0.2, 0.5); if (i !== 2) { s.box(red, 0, 1.7, 0, l, 3.4, 0.24); for (let k = -l / 2 + 2; k < l / 2 - 1; k += 3) s.box('#1f5a41', k, 1.75, 0, 1, 1.9, 0.34); } s.at(0, 0); });
    s.box('#dcd8cc', 0, 3.3, 1.5, W, 0.42, 3.4); for (const u of [-7.6, -2.6, 2.6, 7.6]) { s.box('#e5e1d5', u, 1.75, 2.9, 0.55, 3.1, 0.55); s.box('#8a5a42', u, 0.9, 2.9, 0.6, 1, 0.6); solid.add(f, u, 2.9, 0.55, 0.55); }
    s.box('#17242c', 0, 1.7, 0.1, W - 0.6, 3.1, 0.1); for (const u of [-5.2, 0]) win(s, u, 1.75, 0.18, 3.6, 2.9, { cols: 3, glass: '#20343d', bar: '#c8cac6' }); s.sign('WELCOME TO UBL', 5, 1.8, 0.2, 2.8, 2.6, 0, { bg: '#223f8f' }); s.sign('ATM', 7.7, 2.2, 0.2, 0.9, 0.9, 0, { bg: '#1f7bd2' });
    for (let j = 0; j < 14; j++) s.box('#fff4cf', -7.8 + j * 1.2, 3.07, 1.1 + (j % 2) * 1.1, 0.34, 0.04, 0.34);
    for (let j = 0; j < 4; j++) s.box('#8c6a5c', 0, 0.06 + j * 0.09, 4.1 - j * 0.34, W - 1, 0.1 + j * 0.02, 1.4 - j * 0.1);
    rises.push((x, z) => { const [u, v] = f.uv(x, z); return Math.abs(u) > W / 2 - 0.5 || v < 0 || v > 4.8 ? 0 : 0.38 * Math.min(1, (4.8 - v) / 1.3); });
    for (const k of [0, 1.1]) s.rod('#c9ced0', 8 + k * 0.1, 0.95, 4 + k, 0.05, 2.6, 0.05, Math.PI / 2 - 0.16);
    s.sign('UBL', 0, 5.06, 0.28, 3.4, 1, 0, { bg: '', fg: '#f4f7fb' }); s.sign('UBL', 8.35, 2.85, 2.2, 1, 0.5, 0, { bg: '#f4f7fb', fg: '#1f5fae' });
    pave(s, 0, 11.5, 22, 15, { kind: 'plain', tile: 5 });
    for (const k of [-1, 1]) { const u = k * 4.2; s.box(iron, u, 1.3, 18.6, 0.14, 2.6, 0.14); leafGate(s, u, 18.6, k > 0 ? 1.9 : 1.25, 1.9, 1.9, '#3a322c'); for (let j = 0; j < 14; j++) s.box('#3a322c', u + k * (0.4 + j * 0.3), 1.35, 18.6, 0.03, 1.5, 0.03); s.box('#8f8775', u + k * 2.3, 0.3, 18.6, 4.4, 0.6, 0.3); s.box('#3a322c', u + k * 2.3, 1.9, 18.6, 4.4, 0.05, 0.05); solid.add(f, u + k * 2.3, 18.6, 4.4, 0.3); }
    crowd.push({ f, u: 3.6, v: 5.4, turn: 0, id: 33, mode: 'guard' }, { f, u: -3, v: 7.5, turn: 2.8, id: 12, mode: 'stand' });
    close(s, 12, 20);
  }
  // ---- Zoological Museum: two storeys of glass between white columns.
  {
    const { s, f, W } = open('zoo', { box: 900, ball: 900 }), n = 5, b = W / n, H = 10.8;
    s.box(brick, 0, 8.6, 0.06, W, 4.6, 0.3); s.box('#3b2a25', 0, H + 0.1, 0.1, W + 0.3, 0.14, 0.5);
    s.box('#1a2529', 0, 3.3, 0.02, W, 6, 0.06);
    for (let i = 0; i < n; i++) {
      const u = -W / 2 + (i + 0.5) * b; s.box('#8fb0b4', u, 4.9, 0.12, b - 0.5, 2.6, 0.03); s.box('#2c4a4e', u, 1.8, 0.12, b - 0.5, 2.7, 0.03);
      for (const q of [-0.9, 0.9]) s.box('#d6dedd', u + q, 3.3, 0.16, 0.035, 5.8, 0.03); for (let k = 0; k < 4; k++) s.box('#a98a62', u - 1.5 + k, 1.9, 0.15, 0.7, 0.55, 0.01);
      s.box('#e9e3d2', u, 3.3, 0.3, b, 0.34, 0.3); for (const q of [-0.9, 0.9]) for (const t of [-0.78, 0.78]) s.box('#8f9698', u + q, 3.3, 0.47, 0.05, 0.42, 0.03, 0, 0, t);
      win(s, u, 8, 0.24, 1.7, 1.6, { frame: '#e4dcc8', cols: 2, glass: '#4f7f78' });
    }
    for (let i = 0; i <= n; i++) s.box('#e9e3d2', -W / 2 + i * b, 3.2, 0.34, 0.55, 6.3, 0.5);
    s.sign('ZOOLOGICAL MUSEUM', 4, 9.9, 0.26, 9.6, 0.95, 0, { bg: '', fg: '#f5f2ea' });
    hedge(s, null, -W / 2, 7.4, -2, 7.4, 1.2, 1.1); hedge(s, null, 2, 7.4, W / 2, 7.4, 1.2, 1.1); palms(s.group, [[-7, 3.6, 0.5], [6, 3.8, 0.45]].map(([u, v, h]) => [...f.point(u, v), h]));
    for (const [u, t] of [[-10, 2.4], [-4, 1.9], [3, 2.6], [10, 2.1]]) for (let j = 0; j < 10; j++) s.ball(['#5f8a3a', '#4b7531'][j % 2], u + 0.8 * Math.cos(j * 2.4), 0.8 + (j / 10) * t, 4 + 0.7 * Math.sin(j * 2.4), 0.9, 0.5, 0.9);
    pave(s, 0, 5, 3.4, 10, {}); s.box('#5b3a2a', 0, 1.2, 0.2, 2, 2.3, 0.08); crowd.push({ f, u: 1.6, v: 3.4, turn: Math.PI, id: 18, mode: 'stand' });
    close(s, W / 2 + 1, 8.5);
  }
  // ---- Energy & Environmental Engineering: a brick portal with a lattice.
  {
    const { s, f, W, row } = open('ieee', { box: 1500, ball: 500 }, 300), teal = '#3b9aa6', cream = '#d8cdb8', grey = '#dcd6c8';
    for (const k of [-1, 1]) {
      s.box(brick, k * 7, 5.4, 2.4, 1.9, 10.8, 5); solid.add(f, k * 7, 2.4, 1.9, 5);
      for (const q of [3.7, 4.9]) { s.box(grey, k * q, 5.2, 4.3, 0.5, 10.4, 0.6); solid.add(f, k * q, 4.3, 0.5, 0.6); }
      for (let i = 0; i < 2; i++) { const u = k * (11 + i * 6.4); s.box(brick, u, 4.2, 0.12, 6.4, 8.4, 0.3); s.box(cream, u, 10.6, 0.1, 6.4, 4.4, 0.26); s.box(grey, u, 8.45, 0.3, 6.5, 0.22, 0.5); for (const y of [2, 5.6]) { win(s, u - k * 0.4, y, 0.3, 3.4, 1.9, { cols: 3, glass: '#27333a' }); for (const t of [-1.2, 1.2]) s.box(grey, u, y + t, 0.5, 5.6, 0.2, 0.7); } win(s, u - k * 0.4, 10.4, 0.26, 3.2, 1.8, { cols: 3, glass: '#39464d' }); }
      s.box('#26282b', k * 9.3, 0.5, 6.2, 5.4, 1, 1.3); for (let j = 0; j < 9; j++) s.ball(j % 2 ? '#4b7a33' : '#5d8c3c', k * (7 + j * 0.55), 1.2, 6.2, 0.7, 0.6, 0.9); solid.add(f, k * 9.3, 6.2, 5.4, 1.3);
    }
    s.box(brick, 0, 12, 2.4, 16, 2.6, 5); s.box(teal, 0, 11.9, 4.98, 15.2, 2.7, 0.14);
    s.sign('INSTITUTE OF ENERGY|&|ENVIRONMENTAL ENGINEERING', 0.3, 11.9, 5.07, 11, 2.4, 0, { bg: teal }); crest(s, 6.6, 11.9, 5.08, 1.7); s.ball('#efe9da', -6.5, 11.9, 5.02, 1.6, 1.6, 0.12); s.ball('#4b7f4d', -6.5, 11.9, 5.06, 1.15, 1.15, 0.12);
    for (let j = 0; j < 4; j++) s.box(grey, 0, 7.1 + j * 0.85, 4.45, 12.4, 0.32, 0.5);
    s.box(cream, 0, 5.2, 0.1, 12, 10.4, 0.2); for (const u of [-3.2, 0, 3.2]) for (const y of [1.9, 5.4]) win(s, u, y, 0.25, 1.9, 3, { cols: 2, glass: '#222c31' });
    for (let j = 0; j < 4; j++) s.box('#2a2c2f', 0, 0.07 + j * 0.12, 6 - j * 0.38, 12, 0.14, 2.6 - j * 0.5); rises.push((x, z) => { const [u, v] = f.uv(x, z); return Math.abs(u) > 6 || v < 0 || v > 7.2 ? 0 : 0.5 * Math.min(1, (7.2 - v) / 1.9); });
    pave(s, 0, 9.5, 34, 4.6, { kind: 'plain', tile: 4.4 }); pave(s, 0, 15.5, 5, 9, {});
    for (const u of [-15, -11, -7, 7, 11, 15]) umbrella(s, solid, u, 14, 0.8, 1.1);
    runWall(row(-22, -3.2, 20), 'iron', () => true); runWall(row(3.2, 22, 20), 'iron', () => true);
    crowd.push({ f, u: -1.4, v: 8.8, turn: 1, id: 6, mode: 'stand' }, { f, u: -0.5, v: 9, turn: -1.5, id: 25, mode: 'stand' }, { f, u: 3.8, v: 18.6, turn: Math.PI, id: 39, mode: 'guard' });
    close(s, 22, 20);
  }
  // ---- Social & Cultural Studies: brick porte-cochère with the name on it.
  {
    const { s, f } = open('iscs', { box: 420, soft: 40, rod: 60, shade: 6, ball: 260 }), D = 10;
    for (const u of [-5.3, 5.3]) for (const v of [1.2, D]) { s.box(brick, u, 2, v, 1.1, 4, 1.1); solid.add(f, u, v, 1.1, 1.1); }
    s.box(brick, 0, 4.75, D, 11.7, 1.9, 1.1); for (const k of [-1, 1]) s.box(brick, k * 5.3, 4.75, D / 2, 1.1, 1.9, D); s.box('#e7e3d8', 0, 4, D / 2, 10, 0.14, D); s.box('#6a2f26', 0, 5.75, D / 2, 11.9, 0.14, D + 1.3); for (const v of [3, 6, 8.6]) for (const u of [-2.5, 2.5]) s.box('#f6f3e6', u, 3.9, v, 1.3, 0.06, 0.14);
    s.sign('ISCS|INSTITUTE OF SOCIAL & CULTURAL STUDIES', 0, 4.85, D + 0.58, 10.6, 1.4, 0, { bg: '', fg: '#eceae3' });
    s.box('#1a2226', 1.4, 1.75, 0.15, 3, 2.9, 0.1); for (const k of [0, 1.4]) win(s, 0.7 + k, 1.75, 0.22, 1.35, 2.8, { cols: 1, glass: '#1f2c30' }); for (let j = 0; j < 3; j++) s.box('#c4a68a', 1.4, 0.07 + j * 0.12, 1.7 - j * 0.35, 4, 0.13, 2 - j * 0.6);
    s.rod('#cfcfc8', 5.95, 2.9, D - 0.2, 0.16, 5.6, 0.16); pave(s, 0, 6.5, 11, 13, { kind: 'plain', tile: 5, y: 0.04 }); pave(s, 0, 15.4, 6, 5, { kind: 'red' });
    s.at(-2.6, 5.2, 1.2, 0.03); vehicle(s, 'rickshaw', '#c7682a', false); s.at(0, 0); solid.add(f, -2.6, 5.2, 2.6, 1.7);
    crowd.push({ f, u: 2.6, v: 6.4, turn: 2.2, id: 20, mode: 'stand' }, { f, u: 3.3, v: 7, turn: -0.8, id: 46, mode: 'stand' }); tree(f, -9.6, 11, 4.2, 10); close(s, 7, 17);
  }
  // ---- Development Studies, Criminology and Population in one brick court.
  const plain = (s, W, H, w0 = 0) => { s.box(brick, w0, H / 2, 0.08, W, H, 0.26); s.box(brick, w0, H - 0.55, 0.3, W, 1.15, 0.3); s.box('#4a2620', w0, H + 0.06, 0.2, W + 0.2, 0.12, 0.6); };
  {
    const { s, f, W } = open('dev', { box: 620, ball: 900 }), H = 7.8; plain(s, W, H); s.box('#e1dccf', 0, 3.75, 0.3, W, 0.26, 0.5);
    for (const [u, w] of [[-8.3, 2.6], [-3, 1.9], [1.2, 1.9], [5.6, 2.2], [9, 1.6]]) { win(s, u, 5.4, 0.26, w, 1.4, { glass: '#3e6f6b', bar: '#7a746a' }); win(s, u, 1.9, 0.26, w, 1.5, { glass: '#1d2b2c', bar: '#7a746a' }); }
    for (const u of [-5.4, 7.5]) s.rod('#d8d5cb', u, 3.6, 0.5, 0.14, 7.2, 0.14); ac(s, -4.2, 3.1, 0.3); ac(s, 7.1, 2.6, 0.3); ac(s, 3.3, 3, 0.3);
    s.sign('DEVELOPMENT STUDIES', 0.5, H - 0.52, 0.47, 8.8, 0.82, 0, { bg: '', fg: '#efece4' });
    for (const [u, r, h] of [[-9, 1.2, 1.7], [-1, 1.2, 1.9], [4, 1, 1.5], [8.8, 1.2, 1.8]]) umbrella(s, solid, u, 3, r, h);
    hedge(s, solid, -W / 2, 7.5, W / 2 - 4, 7.5, 1.05, 1); s.box('#8f8777', 0, 0.12, 1.2, W, 0.24, 1.6); tree(f, -6, 5.2, 2.6, 6.2); tree(f, 1.6, 5, 2.8, 6.8); close(s, W / 2, 8.5);
  }
  {
    const { s, f, W } = open('crim', { box: 320, ball: 420 }), H = 8.4; plain(s, W, H); s.sign('CRIMINOLOGY', -0.9, H - 0.62, 0.47, 4.9, 0.86, 0, { bg: '', fg: '#efece4' });
    const X = -2.6; for (const a of [-1, 1]) for (const b of [-1, 1]) s.box('#a9a79f', X + a * 1.5, H + 1.3, -4 + b * 1.5, 0.5, 2.6, 0.5); s.box('#a9a79f', X, H + 0.5, -4, 3.4, 1, 3.4); s.box('#a9a79f', X, H + 2.4, -4, 3.5, 0.8, 3.5); s.box('#2c2b29', X, H + 1.5, -4, 2.6, 1.2, 2.6);
    for (const [u, r, h] of [[-3.9, 0.9, 1.9], [-1.6, 0.9, 2]]) umbrella(s, solid, u, 2.6, r, h); for (const u of [0.9, 3.2]) umbrella(s, solid, u, 2.4, 1.1, 0.8); s.box('#8f8777', 0, 0.16, 1, W, 0.32, 1.5); hedge(s, solid, -W / 2, 6.4, W / 2, 6.4, 1.05, 1); close(s, W / 2, 7.5);
  }
  {
    const { s, f, W } = open('population', { box: 160, ball: 260 }), H = 8.2; plain(s, W, H); s.sign('POPULATION', 0.4, H - 0.6, 0.47, 4.6, 0.84, 0, { bg: '', fg: '#efece4' }); for (const u of [-3.4, 0, 3.4]) umbrella(s, solid, u, 2.6, 1, 1.7); close(s, W / 2, 5);
  }
  // ---- Office of the Chief Engineer behind its lawn.
  {
    const { s, f, W } = open('chief', { box: 760, ball: 900, rod: 60 }), H = 7.4, teal = '#3aa0ab', sand = '#e0d3b4';
    for (const k of [-1, 1]) { s.box(brick, k * 13.6, H / 2, 0.1, 15, H, 0.3); s.box(brick, k * 5.6, H / 2, 0.7, 2.2, H, 0.3, 0, k * 0.55); for (const q of [9, 13.6, 18.2]) { s.box(sand, k * q, 3.1, 0.32, 2.7, 5.9, 0.2); win(s, k * q, 4.7, 0.45, 2, 1.5, { glass: '#3e6f6b' }); win(s, k * q, 1.6, 0.45, 2, 1.6, { glass: '#2b3f43' }); } }
    s.box(brick, 0, H / 2 + 0.25, 1.25, 9.4, H + 0.5, 0.4); s.box('#6a2f26', 0, H + 0.5, 0.6, 9.6, 0.14, 1.8); for (const u of [-2.6, 2.6]) { s.box(sand, u, 4.4, 1.5, 2.3, 2, 0.16); win(s, u, 4.4, 1.6, 1.7, 1.4, { glass: '#3e6f6b' }); }
    s.box(teal, 0, 6.55, 1.5, 7.4, 1.55, 0.12); s.sign('OFFICE OF THE CHIEF ENGINEER', 0, 6.22, 1.57, 7, 0.66, 0, { bg: '', fg: '#ffffff' }); crest(s, 0, 6.92, 1.58, 0.72); flag(s, 0.8, 0.6, H + 5.4, H);
    s.box('#1d282c', 0, 1.5, 1.5, 3, 2.9, 0.1); win(s, 0, 1.5, 1.56, 2.8, 2.8, { cols: 3, glass: '#22343a' }); s.box(sand, 0, 3.1, 2.3, 4.4, 0.2, 2); for (let j = 0; j < 2; j++) s.box('#c4bdae', 0, 0.06 + j * 0.1, 2.5 - j * 0.3, 4.4, 0.12, 2 - j * 0.6);
    pave(s, 0, 7, W, 3.2, { kind: 'plain', tile: 3.2 }); pave(s, 0, 4, 3.4, 4, {});
    for (const [u, v] of [[-14, 10], [-6, 10.4], [6, 10.2], [14, 10]]) ashoka(s, solid, u, v, 3.8, 1.5); for (const u of [-10, 1.6, 10]) { umbrella(s, solid, u, 12.4, 1.5, 1.7); for (let j = 0; j < 8; j++) s.ball('#416b2f', u + 0.5 * Math.cos(j * 2.4), 0.5, 12.4 + 0.5 * Math.sin(j * 2.4), 0.8, 0.9, 0.8); }
    solid.add(f, 0, 0.9, 9.4, 1.2); crowd.push({ f, u: 1.5, v: 6.2, turn: 2, id: 36, mode: 'stand' }, { f, u: 2.4, v: 6.5, turn: -1.2, id: 51, mode: 'stand' }); close(s, W / 2, 13.5);
  }
  // ---- Integrated Mountain Research: stepped blue frame in a white portal.
  {
    const { s, f } = open('cimr', { plain: true, box: 420, rod: 60, ball: 120 }), blue = '#1b58b8', pale = '#e9e5da', D = 3.4;
    for (const k of [-1, 1]) { s.box(pale, k * 5.1, 3.6, D / 2, 1.7, 7.2, D); s.box(pale, k * 5.1, 7.5, D / 2, 1, 0.9, 1.2); for (let j = 0; j < 3; j++) s.box(j % 2 ? '#164a9e' : blue, k * (4.05 - j * 0.34), 2.95 + 0.45 - j * 0.17, D - 0.12 - j * 0.22, 0.36, 5.9 - j * 0.34, 0.3); solid.add(f, k * 4.7, D / 2, 2.4, D); s.box(pale, k * 3.1, 2.7, 1.1, 0.5, 5, 2); }
    s.box(pale, 0, 6.85, D / 2, 11.9, 1, D); for (let j = 0; j < 3; j++) s.box(j % 2 ? '#164a9e' : blue, 0, 6.2 - j * 0.34, D - 0.12 - j * 0.22, 8.4 - j * 0.68, 0.36, 0.3); s.box('#f6f3ea', 0, 5.35, D / 2, 6.6, 0.1, D);
    s.box('#173f8c', 0, 4.1, 0.3, 5.9, 2, 0.1); s.sign('CENTRE FOR INTEGRATED|MOUNTAIN RESEARCH', 0.1, 3.85, 0.37, 4.1, 1.15, 0, { bg: '#173f8c' }); crest(s, -2.45, 3.9, 0.38, 1); s.ball('#f0ece2', 2.45, 3.9, 0.36, 0.95, 0.95, 0.08); s.ball('#a92a34', 2.45, 3.9, 0.39, 0.5, 0.6, 0.06);
    shutter(s, 0, 0.35, 5.3, 2.7, 0.45, '#26282a');
    for (let j = 0; j < 4; j++) s.box('#d5cbb8', 0, 0.08 + j * 0.11, 2.9 + 0.9 - j * 0.45, 9.4, 0.12, 4.4 - j * 0.9); rises.push((x, z) => { const [u, v] = f.uv(x, z); return Math.abs(u) > 4.7 || v < 0 || v > 6 ? 0 : 0.47 * Math.min(1, (6 - v) / 1.8); });
    s.box('#3a2a20', -2.3, 1.3, 1.6, 1.2, 0.07, 0.6, 0.3); s.box('#3a2a20', -2.3, 0.9, 1.5, 0.9, 0.8, 0.4);
    pave(s, 0, 12.5, 8, 13, { kind: 'plain', tile: 5 }); for (const u of [-6.6, 6.6]) for (let j = 0; j < 3; j++) pot(s, u, 5 + j * 1.1, ['#d8552f', '#e0a52b'][j % 2]);
    crowd.push({ f, u: 1.2, v: 7.4, turn: 2.6, id: 11, mode: 'stand' }, { f, u: 0.3, v: 7.7, turn: -0.7, id: 38, mode: 'stand' }); close(s, 7, 19);
  }
  // ---- Polymer & Textile Engineering: plaster piers with terracotta bands.
  {
    const { s, f } = open('polymer', { box: 620, rod: 80, ball: 260 }), clay = '#c9805c', tan = '#cbbda8', D = 4.4;
    for (const k of [-1, 1]) {
      s.box(tan, k * 8, 3.7, D / 2, 2.6, 7.4, D + 1); for (const y of [2.2, 2.75, 7.1]) s.box(clay, k * 8, y, D / 2, 2.72, 0.42, D + 1.12); s.box('#6b3d31', k * 8, 0.45, D / 2, 2.74, 0.9, D + 1.14); solid.add(f, k * 8, D / 2, 2.6, D + 1);
      s.box(tan, k * 15, 4.3, 1.6, 11.2, 0.5, 0.4); for (let j = 0; j < 12; j++) s.box(tan, k * (9.8 + j * 0.95), 4.1, 1, 0.16, 0.3, 2); for (const q of [12, 16, 19.4]) { s.box(tan, k * q, 2.1, 1.6, 0.4, 4.2, 0.4); win(s, k * (q - 0.9), 1.9, 0.2, 1.5, 1.9, { glass: '#1d272b' }); solid.add(f, k * q, 1.6, 0.4, 0.4); }
      for (let j = 0; j < 4; j++) pot(s, k * (6 - j * 0.1), 5.6 + j * 0.55, ['#d8552f', '#e07a6a'][j % 2]);
    }
    for (let j = 0; j < 4; j++) s.box(j % 2 ? '#a9664a' : clay, 0, 5.55 + j * 0.5, D + 0.15 - 0.09 * (j % 2), 13.6, 0.5, 0.5); s.box(tan, 0, 5.1, D, 13.6, 0.5, 0.7); s.box('#e3ddd0', 0, 5.3, D / 2, 13.6, 0.12, D); for (const u of [-4, 0, 4]) s.ball('#fff3d0', u, 5.2, 2.4, 0.4, 0.08, 0.4);
    s.sign('INSTITUTE OF', -1.2, 7.05, D + 0.43, 4.6, 0.52, 0, { bg: '', fg: '#f2f3f2' }); s.sign('POLYMER & TEXTILE ENGINEERING', 0, 6.1, D + 0.43, 13, 1, 0, { bg: '', fg: '#f2f3f2' });
    s.box(brick, 0, 2.6, 0.12, 13.6, 5.2, 0.24); win(s, 0, 1.95, 0.3, 4, 3, { cols: 3, glass: '#2a3a3a' }); for (const u of [-4.9, 4.9]) win(s, u, 2.1, 0.3, 1.5, 2.9, { cols: 2, glass: '#1c2629' });
    for (let j = 0; j < 4; j++) s.box('#d3c6b2', 0, 0.07 + j * 0.1, D + 1 - j * 0.42, 13, 0.12, 3.4 - j * 0.7); rises.push((x, z) => { const [u, v] = f.uv(x, z); return Math.abs(u) > 6.5 || v < 0 || v > D + 2.7 ? 0 : 0.42 * Math.min(1, (D + 2.7 - v) / 1.8); });
    pave(s, 0, 10.5, 24, 7, { kind: 'plain', tile: 5 }); crowd.push({ f, u: -2, v: 8, turn: 1, id: 30, mode: 'stand' }, { f, u: -1.1, v: 8.3, turn: -1.6, id: 44, mode: 'stand' }); close(s, 21, 14);
  }
  // ---- IBIT: black fascia with gold letters, and the long hedged walk.
  {
    const { s, f } = open('ibit', { box: 1100, ball: 1900, rod: 160 }, 260), gold = '#d8a521', L = 46;
    for (const u of [-5.4, 5.4]) for (const v of [0.8, 5.4]) { s.box(gold, u, 1.9, v, 0.9, 3.8, 0.9); for (const y of [0.9, 1.9, 2.9]) s.box('#8f6a10', u, y, v, 0.92, 0.03, 0.92); solid.add(f, u, v, 0.9, 0.9); }
    s.box('#15161a', 0, 4.35, 3.1, 12.4, 1.35, 6.2); s.box('#ece8dd', 0, 3.66, 3.1, 11.6, 0.06, 5.6); s.sign('IBIT', 0, 4.36, 6.24, 7.4, 1.5, 0, { bg: '', fg: '#e5b52d', font: 'Georgia' });
    for (const u of [-4.6, 0, 4.6]) flag(s, u, 5.4, 7.2, 5); shutter(s, 0, 0.5, 10, 3.4, 0, '#26282a'); s.box('#9fb2b4', 0, 1.5, 0.56, 2.2, 2.9, 0.04); s.sign('WELCOME TO|IBIT|ALL STUDENTS', -2.85, 1.9, 0.66, 2.3, 3, 0, { bg: '#f4ead8', fg: '#7f1f2c' }); s.sign('ORIENTATION|IBIT', 2.85, 1.9, 0.66, 2.3, 3, 0, { bg: '#1e2b4f', fg: '#ffe9b0' });
    solid.add(f, 0, 0.2, 10, 0.6); pot(s, 2.2, 1.6, '#4b7a33', 0.6); pot(s, -5, 6.8, '#4b7a33', 0.6);
    pave(s, 0, 7.6, 17, 7, { kind: 'red', tile: 4.4 }); pave(s, 0, 11 + L / 2, 5, L, { kind: 'red' });
    for (const k of [-1, 1]) { hedge(s, solid, k * 3.3, 12, k * 3.3, 10 + L, 0.95, 1); for (let v = 14; v < 10 + L; v += 6) lamp(s, solid, k * 4.4, v, '#fbf8ee', 2); for (let v = 17; v < 8 + L; v += 7.5) ashoka(s, solid, k * 5.6, v, 3, 0.95); for (let j = 0; j < 5; j++) ashoka(s, solid, k * (8.6 + j * 2.1), 6.4, 3.2, 1); }
    const V = 12 + L; for (const k of [-1, 1]) { s.box(iron, k * 3.3, 1.35, V, 0.22, 2.7, 0.22); solid.add(f, k * 3.3, V, 0.3, 0.3); leafGate(s, k * 3.2, V - 0.1, k > 0 ? Math.PI - 1.25 : 1.25, 2.9, 2); }
    s.sign('IBIT', 5.2, 2.2, V + 0.1, 2.6, 0.8, 0, { bg: '#15161a', fg: '#e5b52d' }); for (const u of [4.1, 6.3]) s.rod('#525b60', u, 1.3, V, 0.07, 2.6, 0.07);
    crowd.push({ f, u: -1.4, v: 9.4, turn: 1, id: 13, mode: 'stand' }, { f, u: -0.5, v: 9.8, turn: -1.3, id: 21, mode: 'stand' }, { f, u: 1.6, v: 8.8, turn: 2.7, id: 40, mode: 'stand' }, { f, u: 4, v: V - 1.4, turn: Math.PI, id: 33, mode: 'guard' });
    keepOut.push([f, 17, 11]); keepOut.push([{ uv: (x, z) => { const [u, v] = f.uv(x, z); return [u, v - 11 - L / 2]; } }, 6.5, L / 2 + 2]); sites.push(s.done());
  }
  // ---- Botanical Garden: blue arch, GATE 01 and the orange gate office.
  {
    const f = frame(local, 4396, -1275.3, 0.583, 0.812), s = site(scene, f, 230, { box: 700, rod: 90, ball: 700 }), blue = '#3f83b8', orange = '#d57b45';
    masonry(s.packs.box.material); s.at(0, 0); const R = 4.6;
    for (let j = 0; j < 22; j++) { const a = (Math.PI * (j + 0.5)) / 22; s.box(blue, R * Math.cos(a), 2.5 + 2.5 * Math.sin(a), 0, 0.72, 0.62, 0.16, 0, 0, Math.atan2(2.5 * Math.cos(a), -R * Math.sin(a))); }
    const word = 'BOTANICAL GARDEN'; for (const side of [1, -1]) [...word].forEach((c, j) => { if (c === ' ') return; const a = Math.PI * (0.86 - (0.72 * j) / (word.length - 1)), m = board(c, 0.5, 0.5, { bg: '', fg: '#f3f6f8' }); put(s, m, side * R * Math.cos(a), 2.5 + 2.5 * Math.sin(a), side * 0.1, side > 0 ? 0 : Math.PI); m.rotateZ((Math.PI / 2 - a) * -0.72); });
    for (const k of [-1, 1]) { s.box(blue, k * R, 1.3, 0, 0.3, 2.6, 0.3); s.box(brick, k * 5.3, 1, 0, 1.1, 2, 0.9); s.box(brick, k * 7.9, 0.6, 0, 4.4, 1.2, 0.3); s.box('#d8a02f', k * 7.9, 1.25, 0, 4.5, 0.12, 0.42); solid.add(f, k * 7.2, 0, 5.4, 0.9); leafGate(s, k * 4.4, -0.1, k > 0 ? Math.PI - 1.3 : 1.3, 4.2, 1.7, blue, 0); solid.add(f, k * 3.9, -2, 0.3, 3.8); }
    s.sign('GATE 01', 6.9, 0.72, 0.17, 2, 0.6, 0, { bg: '', fg: '#9fd0f2' });
    pave(s, 0, -9, 8, 24, { kind: 'plain', tile: 4.4 }); s.box('#d7cdb4', 2.6, 4.9, -0.6, 0.8, 0.7, 0.6);
    // Office with a yellow slab roof, a shutter and a blue pillar by the road.
    const U = 15.5; s.box(orange, U, 1.9, -4.5, 9, 3.8, 6); s.box('#d9a31e', U, 3.95, -3.9, 10.4, 0.55, 8); s.box('#e9e4d6', U, 3.64, -3.9, 10, 0.08, 7.6); solid.add(f, U, -4.5, 9, 6); s.box('#d9a31e', U - 4.2, 1.9, -1.1, 0.5, 3.7, 0.5); s.box('#d9a31e', U + 4.2, 1.9, -1.1, 0.5, 3.7, 0.5); shutter(s, U, -1.42, 5.4, 2.9, 0, '#4a4f55'); s.sign('نباتاتی باغ|پنجاب یونیورسٹی', U, 3.3, -1.3, 2.8, 0.75, 0, { bg: '#2a78ae' });
    s.box('#8f8b80', U, 0.04, 0.6, 9, 0.06, 4); s.box(orange, U - 7, 0.7, -0.6, 4.4, 1.4, 0.3); s.box('#2c6496', U - 5.3, 1, 0, 1.2, 2, 1.2); s.box('#d9a31e', U - 5.3, 2.1, 0, 1.4, 0.24, 1.4); solid.add(f, U - 5.3, 0, 1.2, 1.2); solid.add(f, U - 7, -0.6, 4.4, 0.3);
    for (const [u, v] of [[-7.5, -4], [7.4, -5], [-9, -9]]) { palms(s.group, [[...f.point(u, v), 0.8]]); solid.add(f, u, v, 0.4, 0.4); } for (const u of [-12, -8.5]) hedge(s, null, u, 1, u + 2.6, 1, 0.8); umbrella(s, solid, 9.5, -3.2, 1.2, 1.2);
    for (const k of [-1, 1]) { s.rod('#b9bec0', U + 4 + k * 0.25, 5, -10, 0.07, 10, 0.07); } for (let y = 0.6; y < 10; y += 0.7) s.box('#b9bec0', U + 4, y, -10, 0.6, 0.05, 0.05, 0, 0, 0.5);
    crowd.push({ f, u: U - 2, v: 0.8, turn: 0, id: 33, mode: 'guard' }, { f, u: -1, v: 2.4, turn: Math.PI, id: 8, mode: 'stand' }, { f, u: 0.1, v: 2.6, turn: Math.PI, id: 26, mode: 'stand' });
    tree(f, -11, -7, 4.4, 11); tree(f, 8.6, -12, 4.2, 10.4); close(s, 21, 21);
  }
  // ---- Gate on the canal road beside the transport yard.
  {
    const f = frame(local, 4097.4, -2374.4, 0.75, -0.66), s = site(scene, f, 190, { box: 700, rod: 120, ball: 20, soft: 60 }); s.at(0, 0);
    for (const k of [-1, 1]) {
      s.box(iron, k * 4.1, 1.5, 0, 0.3, 3, 0.3); solid.add(f, k * 4.1, 0, 0.4, 0.4); leafGate(s, k * 4, -0.1, k > 0 ? Math.PI - 1.2 : 1.2, 3.7, 2.5, iron, 0.5); solid.add(f, k * 3.5, -1.9, 0.3, 3.3);
      for (const y of [0.2, 1.1, 2]) s.box(iron, k * 6.4, y, 0, 4.4, 0.06, 0.05); for (let j = 0; j < 22; j++) s.box(iron, k * (4.4 + j * 0.2), 1.15, 0, 0.03, 2.2, 0.03); solid.add(f, k * 6.4, 0, 4.4, 0.3); s.box('#8d8674', k * 6.6, 0.25, 0.1, 4.6, 0.5, 0.36);
    }
    // Guard post under a tarpaulin, and the red water-filled barrier.
    for (const [u, v] of [[6, -1], [9.6, -1], [6, -4], [9.6, -4]]) s.rod('#33383a', u, 1.25, v, 0.08, 2.5, 0.08); s.box('#3b4238', 7.8, 2.55, -2.5, 4.4, 0.06, 3.9, 0.06); s.box('#6b4429', 7.6, 0.45, -3.2, 1.6, 0.08, 0.5); s.sign('GATE', 7, 1.7, 0.1, 1.3, 0.6, 0, { bg: '#1e7fb0' });
    for (const [v, t] of [[4.2, 0.1], [6.3, -0.05]]) { s.at(3.9, v, t); s.soft('#c3332c', 0, 0.45, 0, 0.55, 0.9, 1.9); s.soft('#a92a24', 0, 0.95, 0, 0.36, 0.2, 1.8); for (const q of [-0.45, 0.45]) s.box('#5b1512', 0.28, 0.45, q, 0.02, 0.4, 0.2); s.at(0, 0); solid.add(f, 3.9, v, 0.6, 1.9); }
    s.at(8.6, -1.8, 1.4); motorbike(s, '#1f2226'); s.at(6.9, 1.8, 1.9); motorbike(s, '#a8322b'); s.at(0, 0);
    crowd.push({ f, u: 5.1, v: -2, turn: -1.2, id: 33, mode: 'guard' }, { f, u: -5, v: -1.6, turn: 1.2, id: 39, mode: 'guard' }, { f, u: 7.6, v: -3, turn: 0, id: 45, mode: 'guard' }); close(s, 11, 7);
  }
  // ---- Blue road sign and the small observatory beside the PU Main Road.
  {
    const f = frame(local, 3568.5, -2116.6, 0.63, 0.777), s = site(scene, f, 200, { box: 60, rod: 20 }); s.at(0, 0);
    for (const u of [5.6, 7]) { s.rod('#5d6f86', u, 1.6, 0, 0.1, 3.2, 0.1); solid.add(f, u, 0, 0.16, 0.16); } s.box('#e9eef4', 6.3, 3.35, -0.02, 3.3, 1.06, 0.04); s.sign('CIMR|Meteorological Observatory  →', 6.3, 3.35, 0.04, 3.2, 0.96, 0, { bg: '#1c3f9a' }); s.sign('CIMR', 6.3, 3.35, -0.06, 3.2, 0.96, Math.PI, { bg: '#1c3f9a' }); sites.push(s.done());
    const g = frame(local, 3496.5, -2185.2, 0.77, -0.64), o = site(scene, g, 150, { box: 420, rod: 60, ball: 20 }); o.at(0, 0);
    o.box('#7fa04f', 0, 0.05, 0, 15, 0.05, 12); for (const [a, b, w, d] of [[0, -6, 15, 0], [-7.5, 0, 0, 12], [7.5, 0, 0, 12], [-4.6, 6, 5.8, 0], [4.6, 6, 5.8, 0]]) { const l = w || d, n = Math.round(l / 0.3); for (const y of [0.35, 1]) o.box('#f3f2ec', a, y, b, w || 0.05, 0.05, d || 0.05); for (let j = 0; j <= n; j++) o.box('#f3f2ec', a + (w ? -w / 2 + (j * w) / n : 0), 0.62, b + (d ? -d / 2 + (j * d) / n : 0), 0.04, 1.2, 0.04); solid.add(g, a, b, w || 0.15, d || 0.15); }
    for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) o.box('#f3f2ec', -3 + a, 0.55, -1 + b, 0.07, 1.1, 0.07); for (let j = 0; j < 7; j++) o.box('#fbfaf5', -3, 1.15 + j * 0.13, -1, 1.1, 0.05, 1.1); o.box('#f3f2ec', -3, 2.1, -1, 1.3, 0.08, 1.3); solid.add(g, -3, -1, 1.1, 1.1);
    o.rod('#cfd4d6', 2.5, 4, -2, 0.1, 8, 0.1); o.box('#cfd4d6', 2.5, 7.6, -2, 1.4, 0.05, 0.05); for (const k of [-0.7, 0.7]) for (let j = 0; j < 3; j++) o.ball('#2b2f33', 2.5 + k + 0.16 * Math.cos(j * 2.09), 7.75, -2 + 0.16 * Math.sin(j * 2.09), 0.12, 0.12, 0.12); solid.add(g, 2.5, -2, 0.3, 0.3); o.rod('#b6bcbf', 4.6, 0.4, 2, 0.34, 0.8, 0.34); o.rod('#b6bcbf', 0, 0.35, 2.4, 1.3, 0.35, 1.3);
    o.sign('METEOROLOGICAL OBSERVATORY', -4.6, 1.5, 6.08, 4.6, 0.56, 0, { bg: '#1c3f9a' }); keepOut.push([g, 8, 7]); sites.push(o.done());
  }
  // ---- CEES: the black sliding gate on its approach.
  {
    const f = frame(local, 3797.4, -1786.9, 0.79, -0.613), s = site(scene, f, 190, { box: 260, ball: 200 }), V = 24.4; s.at(0, 0);
    for (const k of [-1, 1]) { s.box(iron, k * 3.6, 1.25, V, 0.24, 2.5, 0.24); solid.add(f, k * 3.6, V, 0.3, 0.3); }
    for (const y of [0.15, 1.75, 2.05]) s.box(iron, 7.3, y, V - 0.3, 7, 0.08, 0.06); for (let j = 0; j <= 28; j++) s.box(iron, 3.8 + j * 0.25, 1.2, V - 0.3, 0.035, 2.3, 0.035); s.box(iron, 7.3, 0.95, V - 0.28, 7.2, 0.06, 0.05, 0, 0, 0.22); solid.add(f, 7.3, V - 0.3, 7, 0.3); for (const u of [5, 9.6]) s.rod('#555', u, 0.1, V - 0.3, 0.2, 0.08, 0.2, Math.PI / 2);
    pave(s, 0, 15, 7, 19, { kind: 'plain', tile: 3.5, y: 0.1 }); pave(s, 0, 15, 2.2, 19, { kind: 'red', tile: 2.2, y: 0.11 }); for (const k of [-1, 1]) for (let j = 0; j < 9; j++) pot(s, k * 4, 7 + j * 1.5, ['#e3b52c', '#e09b2a'][j % 2], 0.34);
    palms(s.group, [[-10, 11, 0.8], [-6.5, 9, 0.62], [9.5, 11, 0.8]].map(([u, v, h]) => [...f.point(u, v), h])); for (const [u, v] of [[-10, 11], [-6.5, 9], [9.5, 11]]) solid.add(f, u, v, 0.4, 0.4); flag(s, 2.4, 1, 13, 8); sites.push(s.done());
  }
  return { rise: (x, z) => rises.reduce((m, f) => Math.max(m, f(x, z)), 0) };
}
