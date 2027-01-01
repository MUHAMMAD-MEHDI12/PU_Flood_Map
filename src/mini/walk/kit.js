import * as T from 'three';
import { puBadge } from './sites';

// Small parts shared by the department fronts of the fifth review.
const texture = (w, h, paint) => { const el = document.createElement('canvas'); el.width = w; el.height = h; paint(el.getContext('2d'), w, h); const t = new T.CanvasTexture(el); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
// Interlocking tuff tiles, grey with red bands along both edges.
const surfaces = {};
function tuff(kind) {
  return (surfaces[kind] ??= new T.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: texture(1024, 1024, (g, w) => {
    const n = 20, c = w / n;
    for (let j = 0; j < n * 2; j++) for (let i = -1; i <= n; i++) {
      const x = i * c + (j % 2 ? c / 2 : 0), m = (x + c / 2) / w, t = 13 * Math.sin(i * 7.3 + j * 12.1) + 7 * Math.sin(i * 3 + j), edge = m < 0.17 || m > 0.83;
      const red = kind === 'red' ? !edge || (i + j) % 7 === 0 : kind === 'plain' ? false : edge;
      g.fillStyle = red ? `rgb(${158 + t},${98 + t},${86 + t})` : `rgb(${156 + t},${153 + t},${144 + t})`; g.fillRect(x + 1.5, (j * c) / 2 + 1.5, c - 3, c / 2 - 3);
      g.strokeStyle = '#4f4b45'; g.lineWidth = 2.6; g.strokeRect(x, (j * c) / 2, c, c / 2);
    }
  }) }));
}
export { texture };
export function pave(s, u, v, w, d, { kind = 'edge', y = 0.05, turn = 0, tile = 0 } = {}) {
  const geo = new T.PlaneGeometry(w, d), q = geo.attributes.uv, k = tile || Math.min(w, 4.4);
  for (let i = 0; i < q.count; i++) q.setXY(i, tile ? (q.getX(i) * w) / k : q.getX(i), (q.getY(i) * d) / k);
  const m = new T.Mesh(geo, tuff(kind)), [x, z] = s.f.point(u, v); m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, s.f.angle + turn, 0); m.receiveShadow = true; s.group.add(m); return m;
}
export const put = (s, mesh, u, y, v, turn = 0) => { const [x, z] = s.f.point(u, v); mesh.position.set(x, y, z); mesh.rotation.y = s.f.angle + turn; s.group.add(mesh); return mesh; };
export const crest = (s, u, y, v, size, turn = 0) => put(s, puBadge(size), u, y, v, turn);
// A sliding window with an optional plaster surround.
export function win(s, u, y, v, w, h, { frame = '', cols = 2, glass = '#2f5652', bar = '#b9b7ad' } = {}) {
  if (frame) for (const k of [-1, 1]) { s.box(frame, u + k * (w / 2 + 0.11), y, v, 0.22, h + 0.44, 0.24); s.box(frame, u, y + k * (h / 2 + 0.11), v, w, 0.22, 0.24); }
  s.box(glass, u, y, v, w, h, 0.07);
  for (let i = 0; i <= cols; i++) s.box(bar, u - w / 2 + (w * i) / cols, y, v + 0.045, 0.05, h, 0.05);
  for (const k of [-1, 1]) s.box(bar, u, y + (k * h) / 2, v + 0.045, w, 0.05, 0.05);
}
// Collapsible steel gate across a doorway.
export function shutter(s, u, v, w, h, y = 0, c = '#2b2d2e') {
  s.box('#14191b', u, y + h / 2, v - 0.06, w, h, 0.05);
  const n = Math.round(w / 0.16);
  for (let i = 0; i <= n; i++) s.box(c, u - w / 2 + (i * w) / n, y + h / 2, v, 0.028, h, 0.03);
  for (let r = 1; r * 0.62 < h; r++) s.box(c, u, y + r * 0.62, v + 0.01, w, 0.035, 0.03);
}
export function flag(s, u, v, top, base = 0) {
  s.rod('#d7dadb', u, (top + base) / 2, v, 0.07, top - base, 0.07);
  s.box('#0f6b3c', u + 0.66, top - 0.55, v, 0.9, 0.85, 0.03, 0, 0.12); s.box('#f4f4f0', u + 0.14, top - 0.5, v, 0.28, 0.86, 0.035, 0, 0.12); s.ball('#f4f4f0', u + 0.68, top - 0.55, v, 0.34, 0.34, 0.07); s.ball('#0f6b3c', u + 0.75, top - 0.5, v, 0.28, 0.28, 0.085);
}
export function lamp(s, solid, u, v, c = '#fbf8ee', h = 2.5) { s.rod('#8b9396', u, h / 2, v, 0.07, h, 0.07); s.ball(c, u, h + 0.14, v, 0.36, 0.36, 0.36); solid?.add(s.f, u, v, 0.14, 0.14); }
// Clipped shapes: an umbrella on a stem, a cone of ashoka leaves, a hedge.
const leaf = ['#4b7a33', '#5d8c3c', '#3f6a2d', '#6d9a45'];
export function umbrella(s, solid, u, v, r = 1, h = 1.5) { s.rod('#6a5140', u, h / 2, v, 0.1, h, 0.1); for (let j = 0; j < 9; j++) { const a = j * 2.4; s.ball(leaf[j % 4], u + 0.42 * r * Math.cos(a), h + 0.12 + 0.05 * (j % 3), v + 0.42 * r * Math.sin(a), 0.8 * r, 0.55 * r, 0.8 * r); } solid?.add(s.f, u, v, 0.3, 0.3); }
export function ashoka(s, solid, u, v, h = 4, r = 1.1) { s.rod('#6a5140', u, 0.4, v, 0.12, 0.8, 0.12); for (let j = 0; j < 12; j++) { const t = j / 11, a = j * 2.4, q = r * (1 - 0.82 * t); s.ball(leaf[(j + 2) % 4], u + 0.2 * q * Math.cos(a), 0.7 + t * (h - 0.7), v + 0.2 * q * Math.sin(a), q, 0.95, q); } solid?.add(s.f, u, v, 0.4, 0.4); }
export function hedge(s, solid, u0, v0, u1, v1, h = 0.9, w = 0.9) {
  const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / 0.55));
  for (let i = 0; i <= n; i++) { const t = i / n; s.ball(leaf[(i * 5 + (i % 3)) % 4], u0 + (u1 - u0) * t, h * 0.5, v0 + (v1 - v0) * t, Math.abs(u1 - u0) > Math.abs(v1 - v0) ? 0.95 : w, h * 1.05, Math.abs(u1 - u0) > Math.abs(v1 - v0) ? w : 0.95); }
  solid?.add(s.f, (u0 + u1) / 2, (v0 + v1) / 2, Math.abs(u1 - u0) + 0.5, Math.abs(v1 - v0) + 0.5);
}
export function pot(s, u, v, c = '#d8552f', r = 0.42) { s.rod('#a93228', u, 0.24, v, r, 0.48, r); s.rod('#f0ede4', u, 0.47, v, r * 1.12, 0.07, r * 1.12); for (let j = 0; j < 5; j++) s.ball(j % 2 ? leaf[j % 4] : c, u + 0.13 * Math.cos(j * 2.4), 0.66 + 0.06 * j, v + 0.13 * Math.sin(j * 2.4), 0.34, 0.28, 0.34); }
export function ac(s, u, y, v) { s.box('#d9d7cf', u, y, v + 0.2, 0.9, 0.62, 0.36); s.rod('#5b5f60', u - 0.14, y, v + 0.385, 0.5, 0.02, 0.5, Math.PI / 2); }
export function seat(s, solid, u, v, turn = 0) { s.at(u, v, turn); for (let j = 0; j < 3; j++) { s.box('#b9562f', 0, 0.46, -0.16 + j * 0.16, 1.7, 0.05, 0.13); s.box('#b9562f', 0, 0.68 + j * 0.15, -0.27 - j * 0.03, 1.7, 0.12, 0.05); } for (const k of [-0.75, 0.75]) s.box('#2b2624', k, 0.3, -0.02, 0.1, 0.6, 0.55); s.at(0, 0); solid?.add(s.f, u, v, 1.7, 0.6, turn); }
// One leaf of a black gate, hinged at (u, v).
export function leafGate(s, u, v, turn, w, h, c = '#17191c', arch = 0.3) { s.at(u, v, turn); for (const y of [0.14, h * 0.42, h * 0.86]) s.box(c, w / 2, y, 0, w, 0.06, 0.05); const n = Math.round(w / 0.17); for (let j = 0; j <= n; j++) { const H = h + arch * Math.sin((j / n) * Math.PI); s.box(c, (w * j) / n, H / 2 + 0.06, 0, j % n ? 0.03 : 0.08, H, j % n ? 0.03 : 0.08); } s.at(0, 0); }
