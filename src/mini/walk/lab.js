import * as T from 'three';
import { asset } from '../asset';
import { doorway } from '../academic';
import { frame, site, board } from './sites';
import { student } from './models';

// Business Incubation Center: entrance hall and the GeoScape Analytics Lab,
// furnished after the owner's photographs. Room sizes are estimates.
const W0 = -5, W1 = 16.3, DEPTH = 14.5, LAB = 5.3, BACK = -7, H = 3.5;
export const lab = { name: 'Business Incubation Center', ready: false };
const inner = { name: 'GeoScape Analytics Lab' }, solid = [];
export function prepareLab(data, local) {
  const d = doorway(data.buildings[861].r, 2, 0.58);
  Object.assign(lab, frame(local, d.east, d.north, d.nx, d.ny), { ready: true });
  solid.length = 0;
}
export function labAt(x, z) {
  if (!lab.ready) return;
  const [u, v] = lab.uv(x, z);
  if (v > 0.3 || v < -DEPTH || u < W0 || u > W1 || (v > -0.25 && Math.abs(u) > 1.75)) return;
  return u > LAB && v > BACK ? inner : lab;
}
export function labBlocked(x, z, cam) {
  const [u, v] = lab.uv(x, z), pad = cam ? 0.1 : 0.27;
  if (v > -0.55 - pad && Math.abs(u) > 1.65 - pad) return true;
  if (u < W0 + pad || u > W1 - pad || v < -DEPTH + pad) return true;
  if (v > BACK - pad && Math.abs(u - LAB) < 0.08 + pad) return true;
  // Glass partition, with its door standing open.
  if (u > LAB && Math.abs(v - BACK) < 0.05 + pad && Math.abs(u - 7) > 0.78 - (cam ? 0 : pad * 0.6)) return true;
  if (cam) return false;
  return solid.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + 0.22 && Math.abs(v - b) < d / 2 + 0.22);
}
const canvas = (w, h, paint) => { const el = document.createElement('canvas'); el.width = w; el.height = h; paint(el.getContext('2d'), w, h); const t = new T.CanvasTexture(el); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

export function fitLab(scene) {
  const s = site(scene, lab, 170, { box: 3800, rod: 700, soft: 260, ball: 260, cap: 30 });
  const { box, rod, soft, ball, at, sign } = s, people = [];
  const picture = (map, u, y, v, w, h, turn = 0, lit = true) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new (lit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ map })), [x, z] = lab.point(u, v);
    m.position.set(x, y, z); m.rotation.y = lab.angle + turn; s.group.add(m); return m;
  };
  at(0, 0);
  // ---- Street front: blue panels, an orange band and dark glass to the floor.
  const A = -22.3, E = 16.7, B = 31, mid = (A + E) / 2, blue = '#1547a8', orange = '#f0a11f';
  for (const [a, b] of [[A, -1.75], [1.75, E]]) { box('#202a33', (a + b) / 2, 1.75, 0.16, b - a, 3.5, 0.1); for (let u = a; u <= b; u += 1.45) box('#8d979c', u, 1.75, 0.24, 0.06, 3.5, 0.08); for (const y of [0.1, 2.5]) box('#8d979c', (a + b) / 2, y, 0.24, b - a, 0.07, 0.08); }
  box('#8d979c', 0, 2.95, 0.24, 3.5, 0.1, 0.1); box('#202a33', 0, 3.25, 0.2, 3.5, 0.55, 0.08);
  box(orange, mid, 3.72, 0.42, E - A, 0.46, 0.7); box(blue, mid, 4.85, 0.32, E - A, 1.8, 0.5); box(orange, mid, 5.83, 0.36, E - A, 0.16, 0.62);
  for (let u = A + 1.8; u < E; u += 1.8) box('#0f3a8c', u, 4.85, 0.575, 0.03, 1.8, 0.01);
  for (const u of [-7.2, 7.2]) { box(blue, u, 2.9, 0.5, 1.5, 5.8, 0.75); solid.push([u, 0.5, 0, 0]); }
  box(blue, 0, 5.5, 0.7, 8.6, 3.1, 0.7); box(orange, 0, 7.1, 0.72, 8.9, 0.16, 0.85);
  sign('BIC', 1.1, 5.75, 1.07, 5.2, 2.1, 0, { bg: '', fg: '#ffffff' });
  sign('BUSINESS INCUBATION CENTER  •  UNIVERSITY OF THE PUNJAB', 0, 4.28, 1.07, 8.2, 0.36, 0, { bg: '', fg: '#ffffff' });
  sign('GeoScape Analytics Lab  •  GSAL', 11, 3.05, 0.34, 4.8, 0.48, 0, { bg: '#f3f4f2', fg: '#1b5f93' });
  // Steel reveal round the door and a paved approach from the lane.
  for (const k of [-1, 1]) box('#8d979c', k * 1.68, 1.5, 0, 0.16, 3, 0.62); box('#8d979c', 0, 3.02, 0, 3.5, 0.12, 0.62); box('#1b1c1f', 0, 0.045, -0.1, 3.3, 0.06, 0.8);
  box('#c9bfaa', 0, 0.035, 9.5, 4.4, 0.05, 13); for (let v = 3.6; v < 16; v += 1.2) box('#b3a993', 0, 0.063, v, 4.4, 0.006, 0.03);
  const logo = new T.TextureLoader().load(asset('data/mini/bic.webp')); logo.colorSpace = T.SRGBColorSpace;
  for (const [u, y, v, w] of [[-2.9, 5.75, 1.08, 2], [-0.2, 2.15, -DEPTH + 0.13, 1.9]]) { const m = picture(logo, u, y, v, w, w); m.material.transparent = true; }
  for (let j = 0; j < 3; j++) box('#1b1c1f', 0, 0.02 + j * 0.022, 2.2 - j * 0.55, 9, 0.05, 2.6 - j * 0.8);
  for (const u of [-5.7, -4.3, 4.3, 5.7, 9, 13, -10, -14]) { box('#17181a', u, 0.36, 1.5, 0.66, 0.72, 0.66); for (let j = 0; j < 15; j++) { const g = j * 2.4; box(j % 2 ? '#4f8240' : '#7ca75a', u + 0.16 * Math.sin(g), 1.05 + 0.04 * (j % 3), 1.5 + 0.16 * Math.cos(g), 0.05, 0.02, 0.85, -1.05 + 0.25 * (j % 3), g); } }
  // ---- Hall: black and white tiles, reception and seating.
  const tile = 0.6;
  for (let i = 0; W0 + i * tile < W1; i++) for (let j = 0; j * tile < DEPTH; j++) { const u = W0 + (i + 0.5) * tile, v = -(j + 0.5) * tile; if ((u > LAB && v > BACK) || u > W1) continue; box((i + j) % 2 ? '#17181a' : '#f1f0ec', u, 0.05, v, tile, 0.06, tile); }
  box('#f4f2ec', (W0 + W1) / 2, H + 0.06, -DEPTH / 2, W1 - W0, 0.12, DEPTH);
  box('#ece9df', W0, H / 2, -DEPTH / 2, 0.14, H, DEPTH); box('#ece9df', (W0 + W1) / 2, H / 2, -DEPTH, W1 - W0, H, 0.14); box('#ece9df', W1, H / 2, (BACK - DEPTH) / 2, 0.14, H, DEPTH + BACK);
  for (const [a, b] of [[W0, -1.65], [1.65, LAB]]) { box('#26333b', (a + b) / 2, 1.5, -0.42, b - a, 3, 0.06); box('#dfe9ec', (a + b) / 2, 1.5, -0.47, b - a, 2.9, 0.02); for (let u = a; u <= b + 0.01; u += (b - a) / 3) box('#5b6367', u, 1.5, -0.5, 0.07, 3, 0.08); }
  box('#ece9df', 0, 3.25, -0.45, 10.4, 0.5, 0.12);
  for (const u of [-2.5, 2.5, 8, 13]) for (const v of [-9, -12.3]) { box('#fffdf0', u, H - 0.02, v, 1.2, 0.03, 0.5); } for (const v of [-3, -6]) box('#fffdf0', 0, H - 0.02, v, 1.2, 0.03, 0.5);
  box(blue, -0.2, 0.58, -11.8, 3.4, 1.06, 0.7); box('#f4f2ec', -0.2, 1.13, -11.8, 3.6, 0.06, 0.86); box(orange, -0.2, 0.3, -11.43, 3.4, 0.1, 0.02); solid.push([-0.2, -11.8, 3.6, 0.86]);
  sign('BUSINESS INCUBATION CENTER', -0.2, 0.68, -11.42, 2.9, 0.2, 0, { bg: blue }); box('#20262b', 0.7, 1.4, -11.75, 0.5, 0.32, 0.03); people.push([-0.5, -12.6, Math.PI, 40, 'staff']);
  for (const v of [-5.2, -7.6]) { soft('#284b8c', W0 + 0.6, 0.3, v, 0.85, 0.36, 2); soft('#284b8c', W0 + 0.25, 0.66, v, 0.22, 0.6, 2); solid.push([W0 + 0.55, v, 1, 2]); } people.push([W0 + 0.72, -5, -Math.PI / 2, 18, 'sit']);
  box('#8a5a36', -3.1, 0.36, -6.4, 0.6, 0.05, 1); box('#5b3d29', -3.1, 0.18, -6.4, 0.4, 0.32, 0.7); solid.push([-3.1, -6.4, 0.6, 1]);
  sign('GeoScape Analytics Lab', 11.5, 3.12, BACK - 0.1, 4, 0.36, Math.PI, { bg: '#ffffff', fg: '#1b5f93' });
  // ---- The lab.
  const lime = '#9fc53c', tan = '#a37a55', frameC = '#4a2f22', C = (LAB + W1) / 2, L = W1 - LAB;
  const carpet = canvas(512, 512, (g, w) => { g.fillStyle = '#a5552c'; g.fillRect(0, 0, w, w); for (let i = 0; i < 64; i++) { g.fillStyle = ['#8a4322', '#c0703c', '#6f3820', '#b5622f'][(i * 7) % 4]; g.fillRect(i * 8, 0, 3 + (i % 3), w); } for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? '#3a1d1122' : '#ffcf9a22'; g.fillRect(Math.random() * w, Math.random() * w, 2, 2); } });
  carpet.wrapS = carpet.wrapT = T.RepeatWrapping; carpet.repeat.set(L / 2, 3.4);
  { const m = picture(carpet, C, 0.082, BACK / 2, L, -BACK, 0, false); m.rotation.set(-Math.PI / 2, 0, lab.angle, 'YXZ'); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, lab.angle, 0); }
  box(lime, LAB, H / 2, BACK / 2, 0.16, H, -BACK); box('#ece9df', LAB - 0.09, H / 2, BACK / 2, 0.03, H, -BACK); box(tan, W1, H / 2, BACK / 2, 0.14, H, -BACK);
  // Window wall: daylight, plants outside, notes and certificates on the glass.
  box(lime, C, 0.4, -0.4, L, 0.8, 0.1); box(lime, C, 3.3, -0.4, L, 0.4, 0.1);
  const view = canvas(1024, 256, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#dff0f6'); k.addColorStop(0.55, '#eaf3e4'); k.addColorStop(1, '#8fb06a'); g.fillStyle = k; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = (i * 97) % w, y = h * 0.45 + ((i * 53) % (h * 0.55)); g.fillStyle = ['#5f8d4499', '#7daa5599', '#47733a99', '#a9c77d88'][i % 4]; g.beginPath(); g.ellipse(x, y, 4, 22, Math.sin(i) * 0.9, 0, 7); g.fill(); } });
  picture(view, C, 1.95, -0.44, L, 2.3, Math.PI);
  for (let i = 0; i <= 6; i++) box(frameC, LAB + (L * i) / 6, 1.95, -0.48, 0.09, 2.35, 0.1); for (const y of [0.82, 2.55, 3.1]) box(frameC, C, y, -0.48, L, 0.08, 0.1);
  for (let j = 0; j < 16; j++) { const u = LAB + 0.8 + ((j * 1.37) % (L - 1.4)); box(['#f7e36b', '#f59ab5', '#8fd3ea', '#a7dd83'][j % 4], u, 1.5 + 0.27 * (j % 4), -0.5, 0.13, 0.13, 0.006, 0, 0, 0.1 * Math.sin(j)); } for (const u of [7.2, 9.3, 12.6]) { box('#c59b45', u, 2.15, -0.5, 0.42, 0.32, 0.012); box('#fbf8ec', u, 2.15, -0.51, 0.36, 0.26, 0.012); }
  // Brown framed glass toward the hall.
  for (const [a, b] of [[LAB, 6.2], [7.8, W1]]) { const n = Math.max(1, Math.round((b - a) / 1.25)); for (let i = 0; i <= n; i++) box(frameC, a + ((b - a) * i) / n, 1.5, BACK, 0.08, 3, 0.09); for (const y of [0.1, 1.05, 2.5, 2.98]) box(frameC, (a + b) / 2, y, BACK, b - a, 0.08, 0.09); box('#6a4430', (a + b) / 2, 0.55, BACK, b - a, 0.9, 0.05); }
  box(lime, C, 3.25, BACK, L, 0.5, 0.1); box(frameC, 7, 2.55, BACK, 1.6, 0.1, 0.1);
  const pane = new T.MeshPhongMaterial({ color: '#c3dde0', transparent: true, opacity: 0.22, shininess: 120, specular: 0xffffff });
  for (const [a, b] of [[LAB, 6.2], [7.8, W1]]) { const m = new T.Mesh(new T.PlaneGeometry(b - a, 1.9), pane), [x, z] = lab.point((a + b) / 2, BACK); m.position.set(x, 2, z); m.rotation.y = lab.angle; pane.side = T.DoubleSide; s.group.add(m); }
  at(7.76, BACK, 1.45); for (const q of [0.05, 1.45]) box(frameC, -q, 1.25, 0, 0.09, 2.45, 0.05); for (const y of [0.1, 1.05, 2.45]) box(frameC, -0.75, y, 0, 1.45, 0.09, 0.05); at(0, 0);
  // The long white table, seats down both sides and at the far end.
  const T0 = 8.9, T1 = 14.3, TV = -3.35, M = (T0 + T1) / 2;
  box('#f6f6f3', M, 0.76, TV, T1 - T0, 0.05, 1.5); box('#cfd2d2', M, 0.71, TV, T1 - T0 - 0.06, 0.05, 1.44); for (const u of [T0 + 0.25, M, T1 - 0.25]) { box('#d8dada', u, 0.4, TV, 0.07, 0.66, 1.2); } solid.push([M, TV, T1 - T0, 1.5]);
  const mesh = (u, v, turn) => { at(u, v, turn); soft('#141517', 0, 0.48, 0, 0.5, 0.08, 0.48); box('#22252a', 0, 0.85, 0.24, 0.46, 0.56, 0.035, 0.1); for (let j = 0; j < 5; j++) box('#3a3e44', 0, 0.66 + j * 0.1, 0.225 + j * 0.01, 0.42, 0.012, 0.03); for (const q of [-1, 1]) { box('#141517', q * 0.28, 0.68, 0.02, 0.05, 0.035, 0.3); box('#141517', q * 0.28, 0.58, 0.1, 0.035, 0.2, 0.035); } rod('#55595e', 0, 0.28, 0, 0.05, 0.34, 0.05); for (let j = 0; j < 5; j++) box('#141517', 0.14 * Math.sin(j * 1.257), 0.1, 0.14 * Math.cos(j * 1.257), 0.04, 0.03, 0.3, 0, j * 1.257); at(0, 0); solid.push([u, v, 0.5, 0.5]); };
  const code = canvas(640, 360, (g, w, h) => {
    g.fillStyle = '#1e1f26'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { let x = 16 + 14 * ((i * 5) % 4); for (let j = 0; j < 4; j++) { const l = 14 + ((i * 31 + j * 17) % 52); if (x + l > 290) break; g.fillStyle = ['#c792ea', '#82aaff', '#c3e88d', '#f78c6c', '#8a91a8'][(i + j * 2) % 5]; g.fillRect(x, 14 + i * 13, l, 5); x += l + 8; } }
    const im = g.createImageData(310, 330), ramp = [[38, 84, 150], [60, 160, 170], [110, 180, 90], [225, 210, 110], [190, 110, 60], [240, 236, 230]];
    for (let y = 0; y < 330; y++) for (let x = 0; x < 310; x++) { const q = 0.5 + 0.22 * Math.sin(x / 34 + Math.sin(y / 27)) + 0.2 * Math.cos(y / 41 - x / 80) + 0.06 * Math.sin(x / 7 + y / 9), c = Math.max(0, Math.min(4.99, q * 5)), a = ramp[Math.floor(c)], b = ramp[Math.floor(c) + 1], t = c % 1, o = 4 * (y * 310 + x); for (let k = 0; k < 3; k++) im.data[o + k] = a[k] + (b[k] - a[k]) * t; im.data[o + 3] = 255; }
    g.putImageData(im, 318, 14); g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); for (let x = 320; x < 626; x += 6) g.lineTo(x, 70 + i * 66 + 22 * Math.sin(x / 38 + i)); g.stroke(); } });
  const land = canvas(640, 360, (g, w, h) => { g.fillStyle = '#4c6a3c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.fillStyle = ['#6c8b4a', '#8d9a5a', '#b8a77a', '#3f5d34', '#a89a86'][i % 5]; g.fillRect((i * 71) % w, (i * 43) % h, 20 + (i * 13) % 44, 12 + (i * 7) % 30); } g.strokeStyle = '#4a93c4'; g.lineWidth = 15; g.beginPath(); for (let x = -10; x < w + 20; x += 20) g.lineTo(x, 190 + 70 * Math.sin(x / 110)); g.stroke(); g.fillStyle = '#20262bdd'; g.fillRect(0, 0, 128, h); for (let i = 0; i < 12; i++) { g.fillStyle = ['#e0b84c', '#d9dde0', '#7fc0d8'][i % 3]; g.fillRect(12, 18 + i * 27, 8, 8); g.fillStyle = '#c9ced2'; g.fillRect(28, 19 + i * 27, 50 + (i * 17) % 40, 6); } });
  const screen = (u, v, turn, w, map, h = w * 0.58) => { const c = Math.cos(turn), q = Math.sin(turn); at(u, v, turn); rod('#1a1c1f', 0, 0.8, 0, 0.24, 0.02, 0.18); box('#1a1c1f', 0, 0.9, -0.02, 0.05, 0.22, 0.04); box('#121316', 0, 0.94 + h / 2, 0, w + 0.03, h + 0.03, 0.035); at(0, 0); picture(map, u + 0.02 * q, 0.94 + h / 2, v + 0.02 * c, w, h, turn); };
  const keys = (u, v, turn) => { at(u, v, turn); box('#1b1d20', 0, 0.797, 0, 0.44, 0.02, 0.15); for (let j = 0; j < 4; j++) box('#3b3f45', 0, 0.809, -0.05 + j * 0.033, 0.41, 0.003, 0.024); soft('#1b1d20', 0.32, 0.8, 0.01, 0.065, 0.03, 0.11); at(0, 0); };
  for (const [j, u] of [9.6, 10.95, 12.3, 13.65].entries()) for (const k of [-1, 1]) mesh(u, TV + k * 1.16, k > 0 ? 0.08 * Math.sin(j * 3) : Math.PI + 0.1 * Math.cos(j * 2));
  mesh(15.1, TV, Math.PI / 2); mesh(8.1, -1.4, 0.9);
  screen(10.95, TV + 0.1, 0, 0.78, code); keys(10.95, TV + 0.5, 0); screen(13.65, TV + 0.1, 0, 0.62, land); keys(13.65, TV + 0.5, 0); screen(12.3, TV - 0.12, Math.PI, 0.7, land); keys(12.3, TV - 0.5, Math.PI); keys(9.6, TV - 0.5, Math.PI); screen(9.6, TV - 0.1, Math.PI, 0.6, code);
  at(9.6, TV + 0.42); box('#2b2e33', 0, 0.795, 0, 0.36, 0.018, 0.25); box('#2b2e33', 0, 0.92, -0.14, 0.36, 0.24, 0.014, -0.22); at(0, 0); picture(code, 9.6, 0.925, TV + 0.295, 0.33, 0.2).rotation.set(-0.22, lab.angle, 0, 'YXZ');
  for (const u of [11.65, 14.05]) { box('#f4f4f0', u, 0.86, TV, 0.2, 0.15, 0.06, -0.3); box('#c33d33', u, 0.91, TV + 0.035, 0.18, 0.03, 0.01, -0.3); } for (const u of [10.3, 13]) { box('#fbfaf4', u, 0.79, TV + 0.45, 0.21, 0.01, 0.3, 0, 0.3); rod('#3c7a8c', u + 0.1, 0.89, TV - 0.05, 0.065, 0.2, 0.065); }
  people.push([10.95, TV + 1.1, 0, 21, 'type'], [13.65, TV + 1.1, 0, 9, 'type'], [12.3, TV - 1.1, Math.PI, 32, 'type'], [9.6, TV - 1.1, Math.PI, 3, 'type'], [8.35, -5.5, 2.3, 24, 'stand']);
  // Whiteboard on its stand, and the corner shelf with the wooden trophy.
  at(14.7, -6.15, 0.42); box('#a9afb2', 0, 1.5, 0, 1.75, 1.16, 0.04); for (const k of [-1, 1]) { rod('#8c9396', k * 0.8, 1, -0.03, 0.035, 2, 0.035); box('#8c9396', k * 0.8, 0.12, 0, 0.05, 0.05, 0.55); } at(0, 0); solid.push([14.7, -6.15, 1.7, 0.6]);
  const notes = canvas(700, 448, (g, w, h) => { g.fillStyle = '#fbfcfc'; g.fillRect(0, 0, w, h); g.lineWidth = 4; g.strokeStyle = '#22488f'; g.fillStyle = '#22488f'; g.font = 'bold 34px Comic Sans MS, sans-serif'; g.fillText('DEM  >  slope  >  flow', 40, 60); g.fillText('flood depth', 430, 250); g.strokeStyle = '#b23030'; g.beginPath(); for (let x = 50; x < 380; x += 6) g.lineTo(x, 290 + 80 * Math.sin(x / 60) * Math.exp(-x / 400)); g.stroke(); g.strokeStyle = '#22488f'; for (let i = 0; i < 4; i++) g.strokeRect(50 + i * 155, 100, 110, 52); g.beginPath(); g.moveTo(50, 400); g.lineTo(390, 400); g.moveTo(50, 400); g.lineTo(50, 190); g.stroke(); });
  picture(notes, 14.7 + 0.025 * Math.sin(0.42), 1.5, -6.15 + 0.025 * Math.cos(0.42), 1.66, 1.07, 0.42);
  box('#3d2517', W1 - 0.3, 1, -0.85, 0.42, 0.04, 0.5); for (const y of [0.14, 0.6, 1.45]) box('#3d2517', W1 - 0.3, y, -0.85, 0.42, 0.04, 0.5); for (const a of [-0.2, 0.2]) for (const b of [-0.23, 0.23]) box('#3d2517', W1 - 0.3 + a, 0.75, -0.85 + b, 0.04, 1.42, 0.04); solid.push([W1 - 0.3, -0.85, 0.45, 0.55]);
  box('#8f5c33', W1 - 0.3, 1.5, -0.85, 0.2, 0.06, 0.2); rod('#a46c3c', W1 - 0.3, 1.72, -0.85, 0.07, 0.4, 0.07); rod('#8f5c33', W1 - 0.3, 1.85, -0.85, 0.11, 0.03, 0.11); ball('#a46c3c', W1 - 0.3, 1.96, -0.85, 0.09, 0.11, 0.09); for (let j = 0; j < 7; j++) box(['#2f4a63', '#7d3a34', '#d6cbb2'][j % 3], W1 - 0.3, 1.14, -1.02 + j * 0.05, 0.26, 0.24, 0.042);
  // Walls: poster, clock, paintings, calligraphy and the oscillating fan.
  const poster = canvas(600, 800, (g, w, h) => { g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b5f93'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28); g.translate(300, 300); g.fillStyle = '#16324c'; for (let k = 0; k < 8; k++) { g.save(); g.rotate((k * Math.PI) / 4); g.beginPath(); g.moveTo(0, k % 2 ? -165 : -215); g.lineTo(20, -120); g.lineTo(-20, -120); g.fill(); g.restore(); } const k = g.createRadialGradient(-40, -40, 10, 0, 0, 130); k.addColorStop(0, '#6cc3ea'); k.addColorStop(1, '#1b5f93'); g.fillStyle = k; g.beginPath(); g.arc(0, 0, 122, 0, 7); g.fill(); g.strokeStyle = '#d9f0fa'; g.lineWidth = 3; for (const r of [40, 82]) { g.beginPath(); g.ellipse(0, 0, r, 122, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, 0, 122, r, 0, 0, 7); g.stroke(); } g.fillStyle = '#16324c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 44px Georgia'; for (const [t, x, y] of [['N', 0, -242], ['E', 242, 0], ['W', -242, 0]]) g.fillText(t, x, y); g.font = 'bold 50px Arial'; g.fillText('GEOSCAPE', 0, 300); g.fillText('ANALYTICS LAB', 0, 356); g.fillStyle = '#1b5f93'; g.font = 'bold 62px Arial'; g.fillText('GSAL', 0, 432); });
  const E1 = W1 - 0.1, east = -Math.PI / 2;
  picture(poster, E1, 1.95, -3.3, 1.05, 1.4, east);
  const clock = canvas(256, 256, (g) => { g.fillStyle = '#2b211b'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill(); g.strokeStyle = '#1b1b1b'; for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(128 + 88 * Math.sin(i * 0.5236), 128 - 88 * Math.cos(i * 0.5236)); g.lineTo(128 + 103 * Math.sin(i * 0.5236), 128 - 103 * Math.cos(i * 0.5236)); g.stroke(); } g.lineWidth = 9; g.beginPath(); g.moveTo(84, 104); g.lineTo(128, 128); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(190, 84); g.stroke(); });
  picture(clock, E1, 2.75, -4.85, 0.38, 0.38, east).material.transparent = true;
  const fields = canvas(512, 340, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#8fc4e8'); k.addColorStop(0.4, '#f3dfb8'); g.fillStyle = k; g.fillRect(0, 0, w, h); ['#8aa84a', '#d9b445', '#6e9140', '#c99a3a', '#4f7a36'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 130 + i * 36); g.quadraticCurveTo(w / 2, 100 + i * 44, w, 138 + i * 36); g.lineTo(w, h); g.lineTo(0, h); g.fill(); }); g.fillStyle = '#2f78b8'; g.beginPath(); g.moveTo(290, 128); g.bezierCurveTo(200, 190, 380, 230, 190, h); g.lineTo(330, h); g.bezierCurveTo(430, 230, 260, 190, 302, 128); g.fill(); });
  const west = Math.PI / 2, W = LAB + 0.1; box('#3b2416', W, 1.95, -2.1, 0.03, 0.94, 1.34); picture(fields, W + 0.03, 1.95, -2.1, 1.22, 0.82, west);
  const calligraphy = canvas(512, 360, (g, w, h) => { g.fillStyle = '#123a34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b24c'; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#f0cf72'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 150px "Noto Naskh Arabic", Arial'; g.fillText('اقرأ', w / 2, h / 2); });
  box('#c59b45', W, 1.95, -4.7, 0.03, 0.8, 1.1); picture(calligraphy, W + 0.03, 1.95, -4.7, 1, 0.7, west);
  rod('#dfe3e3', W1 - 0.35, 2.55, -5.6, 0.1, 0.16, 0.1); rod('#c4cacb', W1 - 0.24, 2.55, -5.6, 0.05, 0.3, 0.05, 0, 0, Math.PI / 2); rod('#aeb5b7', W1 - 0.42, 2.55, -5.6, 0.46, 0.05, 0.46, 0, 0, Math.PI / 2); rod('#6e8790', W1 - 0.45, 2.55, -5.6, 0.38, 0.03, 0.38, 0, 0, Math.PI / 2);
  for (const u of [8.3, 13]) for (const v of [-2, -5]) { box('#e4e4de', u, H - 0.01, v, 1.25, 0.05, 0.34); box('#fffdf0', u, H - 0.04, v, 1.15, 0.02, 0.26); }
  s.done();
  for (const [u, v, k, r] of [[11, -3.4, 15, 11], [0, -5, 12, 12], [7, -11, 12, 13]]) { const lamp = new T.PointLight('#fff4e0', k, r, 1.5), [x, z] = lab.point(u, v); lamp.position.set(x, 3.1, z); s.group.add(lamp); }
  void board;
  return { draw(p, t, x, z) {
    if (!s.near(x, z) || (!labAt(x, z) && Math.hypot(lab.x - x, lab.z - z) > 16)) return;
    for (const [u, v, turn, i, mode] of people) { const [a, b] = lab.point(u, v); if (Math.hypot(a - x, b - z) < 0.5) continue; p.place(a, b, lab.angle + turn, 0.075); student(p, i, t * (mode === 'type' ? 6 : 1.3) + i, 0, mode); }
  } };
}
