import * as T from 'three';
import { frame, site } from './sites';
import { masonry } from './surfaces';
import { student } from './models';

// Fronts modelled from the owner's photographs, placed on the digitised
// footprints. [centre east, north, outward east, north, width]
export const FRONTS = {
  chemistry: [4787.9, -1235.3, -0.776, 0.631, 50],
  electrical: [4699.3, -1408.9, -0.777, 0.629, 24],
  hailey: [4561.9, -1781.6, 0.769, -0.64, 47],
  cees: [3797.4, -1786.9, 0.79, -0.613, 40],
  media: [4310.5, -2076.8, -0.68, -0.734, 24.6],
  icet: [4762.8, -1346.5, -0.639, -0.769, 108],
  stc: [4969.8, -1714.8, 0.7934, -0.6085, 192],
  undergrad: [4795.05, -1172.3, -0.774, 0.634, 0],
  bic: [4116.2, -2208.9, 0.69, -0.72, 54],
  lab: [4132.6, -2181.2, 0.71, 0.7, 17],
  ias: [4071.95, -2031.25, 0.68, 0.74, 44.9],
  ubl: [4025.1, -1836.6, -0.695, -0.719, 17.3],
  zoo: [3965.6, -1800.9, -0.675, -0.737, 25.8],
  ieee: [3751, -1853, 0.784, -0.62, 40],
  iscs: [3661, -1954.7, 0.744, -0.668, 9.1],
  dev: [3645.95, -1962.35, 0.782, -0.623, 21.3],
  crim: [3643.85, -1982.25, 0.738, -0.674, 9.3],
  population: [3621.9, -2002.9, 0.793, -0.61, 9.8],
  chief: [3699.2, -2016.4, -0.77, 0.638, 42],
  cimr: [3520.35, -2129.85, 0.693, -0.72, 9],
  polymer: [3467, -2301.8, -0.766, 0.643, 40],
  solid: [4918.1, -1417.8, -0.64, -0.77, 41.3],
  ibit: [4152.85, -1919.85, -0.665, -0.747, 9],
};
// Walls that a modelled front covers, so no ordinary windows show through.
export function covered(a, b) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  return Object.values(FRONTS).some(([e, n, ne, nn, w]) => {
    const v = (mx - e) * ne + (my - n) * nn, u = Math.abs((mx - e) * nn - (my - n) * ne), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return v > -4 && v < 3.5 && u < w / 2 + 1 && Math.abs(((b[0] - a[0]) * ne + (b[1] - a[1]) * nn) / l) < 0.35;
  });
}
function frondTexture() {
  const el = document.createElement('canvas'); el.width = 128; el.height = 512;
  const g = el.getContext('2d');
  g.strokeStyle = '#8d9a4c'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
  for (let i = 0; i < 58; i++) {
    const y = 20 + i * 8.3, r = 62 * Math.sin(Math.min(1, (i + 5) / 22) * 1.57) * (1 - Math.max(0, i - 36) / 30);
    for (const s of [-1, 1]) { g.strokeStyle = ['#5f8a3a', '#4b7531', '#78993f'][i % 3]; g.lineWidth = 4.2; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * r * 0.6, y + 6, 64 + s * r, y + 26); g.stroke(); }
  }
  const t = new T.CanvasTexture(el); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Royal palms: a swollen grey trunk with a painted foot and drooping fronds.
export function palms(parent, spots) {
  const geo = new T.PlaneGeometry(1.25, 3.7, 2, 7).translate(0, 1.85, 0), p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), t = y / 3.7;
    p.setXYZ(i, x, 3.1 * Math.sin(t * 1.25) * 0.62 - t * t * 1.5 - Math.abs(x) * 0.42, 3.4 * t * (1 - 0.16 * t));
  }
  geo.computeVertexNormals();
  const N = 15, fronds = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ map: frondTexture(), alphaTest: 0.4, side: T.DoubleSide, emissive: '#101a08' }), spots.length * N);
  const trunk = new T.InstancedMesh(new T.LatheGeometry([[0.3, 0], [0.27, 0.5], [0.2, 1.6], [0.23, 2.6], [0.17, 4], [0.13, 5], [0.11, 5.6]].map(([a, b]) => new T.Vector2(a, b)), 12), new T.MeshLambertMaterial({ color: '#a79c8a' }), spots.length);
  const foot = new T.InstancedMesh(new T.CylinderGeometry(0.285, 0.305, 0.6, 12), new T.MeshLambertMaterial({ color: '#a9573a' }), spots.length);
  const o = new T.Object3D();
  spots.forEach(([x, z, h = 1], i) => {
    o.rotation.set(0, i, 0); o.scale.set(1, h, 1); o.position.set(x, 0, z); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
    o.scale.setScalar(1); o.position.y = 0.3; o.updateMatrix(); foot.setMatrixAt(i, o.matrix);
    for (let k = 0; k < N; k++) {
      const ring = k % 3;
      o.position.set(x, 5.55 * h, z); o.rotation.set([-0.5, 0.05, 0.5][ring] + 0.1 * Math.sin(k * 5), k * 2.4 + i, 0, 'YXZ'); o.scale.setScalar(0.88 + 0.16 * Math.sin(k * 3 + i));
      o.updateMatrix(); fronds.setMatrixAt(i * N + k, o.matrix);
    }
    o.rotation.order = 'XYZ';
  });
  for (const m of [fronds, trunk, foot]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); }
}

export function facades(scene, local, { solid, trees, keepOut, sites, crowd }) {
  const moving = [];
  const open = (key, caps, reach = 210) => {
    const [e, n, ne, nn, w] = FRONTS[key], f = frame(local, e, n, ne, nn), s = site(scene, f, reach, caps);
    masonry(s.packs.box.material);
    s.at(0, 0);
    return [s, f, w];
  };
  const glass = (s, x, y, v, w, h, cols = 3, rows = 2, bar = '#d9d8cf') => {
    s.box('#26343b', x, y, v, w, h, 0.06);
    for (let i = 0; i <= cols; i++) s.box(bar, x - w / 2 + (w * i) / cols, y, v + 0.045, 0.055, h, 0.05);
    for (let j = 0; j <= rows; j++) s.box(bar, x, y - h / 2 + (h * j) / rows, v + 0.045, w, 0.05, 0.05);
  };
  const bench = (s, u, v, turn = 0) => {
    s.at(u, v, turn);
    s.box('#b5665a', 0, 0.46, 0, 1.9, 0.1, 0.5); s.box('#b5665a', 0, 0.82, -0.24, 1.9, 0.4, 0.09, -0.16);
    for (const k of [-0.75, 0.75]) s.box('#9c5348', k, 0.22, 0, 0.16, 0.44, 0.5);
    s.at(0, 0);
  };
  const bush = (s, u, v, r, colors, h = 1) => { for (let j = 0; j < 9; j++) s.ball(colors[j % colors.length], u + r * 0.5 * Math.cos(j * 2.4), r * h * (0.45 + 0.07 * j), v + r * 0.5 * Math.sin(j * 2.4), r * 0.95, r * 0.9 * h, r * 0.95); };

  // ---- School of Chemistry, across the road from Biochemistry & Biotechnology.
  {
    const [s, f, W] = open('chemistry', { box: 1900, rod: 260, ball: 900 });
    const white = '#dcdbd4', brick = '#a4493f', deep = '#7f332e', n = 11, b = W / n, V = 2.7;
    s.box('#b9b3a6', 0, 0.09, V / 2, W, 0.18, V + 0.5);
    s.box(deep, 0, 1.85, 0.08, W, 3.6, 0.16);
    for (let i = 0; i < n; i++) {
      const u = -W / 2 + b * (i + 0.5), entry = i === 2;
      if (entry) { s.box('#2d5f86', u, 1.45, 0.22, 2.2, 2.7, 0.08); for (const k of [-0.55, 0.55]) s.box('#8fb7c9', u + k, 1.5, 0.28, 0.86, 2.2, 0.04); }
      else if (i === 0) { s.box('#c9c7be', u, 1.5, 0.2, 0.5, 3, 0.1); s.box('#e8e6dc', u + 1.1, 1.6, 0.2, 1, 0.8, 0.05); }
      else glass(s, u, 1.95, 0.2, b - 0.75, 1.95, 4, 3, '#c9c6ba');
      s.box(brick, u, 5.05, V - 0.05, b - 0.3, 1.9, 0.2);
      glass(s, u, 6.4, V - 0.02, b - 0.42, 0.72, 3, 1, '#d8cfae');
      if (i % 3 === 1) s.rod('#1d1f22', u + b / 2 - 0.35, 3.6, V + 0.18, 0.11, 7.1, 0.11);
    }
    for (let i = 0; i <= n; i++) {
      const u = -W / 2 + b * i;
      s.box(white, u, 1.85, V, 0.36, 3.7, 0.42); s.box(white, u, 5.4, V + 0.03, 0.3, 3, 0.3);
      solid.add(f, u, V, 0.36, 0.42);
    }
    s.box(white, 0, 3.86, V / 2 + 0.15, W + 0.3, 0.44, V + 0.45);
    s.box(white, 0, 7.4, V / 2 + 0.1, W + 0.3, 1.24, V + 0.4);
    for (let i = 0; i < n; i++) s.box('#fff6df', -W / 2 + b * (i + 0.5), 3.61, 1.3, 1.1, 0.05, 0.2);
    s.sign('SCHOOL OF CHEMISTRY', 9.5, 7.35, V + 0.42, 14.5, 1.3, 0, { bg: '#1f6c70' });
    s.sign('INFORMATION DESK|INSTITUTE OF CHEMISTRY|UNIVERSITY OF THE PUNJAB', -W / 2 + b * 2.5, 4.55, V + 0.26, 3.4, 1.5, 0, { bg: '#58b6dc', fg: '#a3202c' });
    // Lawn, hedge, topiary and the tiled fountain.
    const F = [4767, -1229], [fu, fv] = f.uv(...local(...F));
    s.at(fu, fv);
    const tile = '#5fb4bf';
    for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; s.box(k % 2 ? tile : '#70c0c9', 3.5 * Math.cos(a), 0.5, 3.5 * Math.sin(a), 0.3, 1, 0.94, 0, -a); s.box('#8fd0d4', 3.5 * Math.cos(a), 1.03, 3.5 * Math.sin(a), 0.5, 0.09, 0.98, 0, -a); }
    s.rod('#3f97a8', 0, 0.68, 0, 6.8, 0.04, 6.8);
    for (const [y, r, h] of [[0.9, 0.5, 1.2], [1.55, 1.9, 0.12], [1.9, 0.34, 0.7], [2.3, 1.2, 0.1], [2.6, 0.24, 0.6], [2.95, 0.55, 0.1]]) s.rod('#ebe3cf', 0, y, 0, r, h, r);
    s.at(0, 0);
    solid.add(f, fu, fv, 7.1, 7.1);
    for (const u of [-23.5, -20.5, -14.5, -8]) { s.rod('#6a5140', u, 0.5, V + 5, 0.1, 1, 0.1); for (const [y, r] of [[1.15, 0.95], [1.6, 0.8], [2, 0.55], [2.3, 0.3]]) s.ball('#3f6a30', u, y, V + 5, r, r * 0.95, r); }
    for (let k = 0; k < 40; k++) s.ball(k % 2 ? '#416b2f' : '#52803a', -24.5 + k * 0.42, 0.55, V + 3.2, 0.7, 1, 0.8);
    bench(s, -5.5, V + 3.4); bench(s, 3, V + 3.4);
    palms(s.group, [[-13.5, V + 4.2, 1.12], [1.2, V + 4.6, 0.86], [18.4, V + 5, 1], [23.4, V + 4.4, 0.92]].map(([u, v, h]) => [...f.point(u, v), h]));
    for (const u of [-13.5, 1.2, 18.4, 23.4]) solid.add(f, u, V + 4.4, 0.4, 0.4);
    moving.push({ kind: 'fountain', f, u: fu, v: fv });
    crowd.push({ f, u: -5.8, v: V + 3.35, turn: Math.PI, id: 14, mode: 'sit' }, { f, u: -5, v: V + 3.35, turn: Math.PI, id: 26, mode: 'sit' }, { f, u: -9.6, v: 1.6, turn: 2.4, id: 47, mode: 'stand' });
    keepOut.push([f, 25, 15]);
    sites.push(s.done());
  }
  // ---- Institute of Electrical, Electronics & Computer Engineering, facing the
  // drive beside the library lawn.
  {
    const [s, f, W] = open('electrical', { box: 620, rod: 120, ball: 500 });
    const brick = '#934434', cream = '#e9e1c6', H = 7.7;
    s.box(brick, 0, H / 2, -3.5, W, H, 6.4);
    for (const k of [-1, 1]) {
      s.box(brick, k * 8.6, H / 2, 0.05, 6.8, H, 1.1); s.box(cream, k * 8.6, H + 0.12, 0.1, 7, 0.3, 1.3);
      // Canted walls lead back to the entrance.
      s.box(brick, k * 4.35, H / 2, -0.55, 2.3, H, 0.4, 0, k * 0.72);
      for (const y of [1.95, 5.35]) { s.box(cream, k * 8.6, y, 0.66, 2.7, 2.5, 0.2); glass(s, k * 8.6, y, 0.74, 1.75, 1.6, 2, 1, '#4b4640'); }
      // Tapered cream columns
      for (const u of [1.9, 5]) { s.box(cream, k * u, 2.65, 2.3, 0.62, 5.3, 0.72); s.box(cream, k * u, 0.16, 2.3, 0.86, 0.32, 0.95); solid.add(f, k * u, 2.3, 0.62, 0.72); }
      s.box('#8f8b80', k * 8, 0.6, 2.1, 4.6, 0.06, 0.06); s.box('#8f8b80', k * 8, 0.95, 2.1, 4.6, 0.06, 0.06); for (let j = 0; j < 5; j++) s.rod('#8f8b80', k * (6 + j), 0.5, 2.1, 0.05, 1, 0.05);
    }
    s.box(cream, 0, H + 0.12, -0.9, 10.6, 0.3, 1.2);
    s.box(cream, 0, 5.35, 0.85, 11.4, 0.3, 4);
    s.box('#1c2a30', 0, 1.7, -0.22, 4.6, 3.3, 0.1); for (const k of [-1.5, 0, 1.5]) glass(s, k, 1.7, -0.14, 1.4, 3, 2, 2, '#8c938f');
    s.box('#26343b', 0, 6.4, -0.22, 5, 1.2, 0.1);
    for (let j = 0; j < 3; j++) s.box('#c4bdae', 0, 0.08 + 0.13 * j, 2 - j * 0.45, 11.6 - j * 0.3, 0.15, 3 - j * 0.9);
    s.box('#1f6f80', 0, 6.1, 2.84, 12.2, 1.55, 0.14);
    s.sign('INSTITUTE OF ELECTRICAL|ELECTRONICS & COMPUTER ENGINEERING', 0.7, 6.1, 2.93, 10.6, 1.35, 0, { bg: '#1f6f80' });
    s.ball('#f2e8c9', -5.4, 6.1, 2.93, 0.95, 1.1, 0.06); s.ball('#27517a', -5.4, 6.1, 2.97, 0.62, 0.76, 0.05);
    for (let j = -3; j <= 3; j++) s.rod('#d8d8d4', j * 1.5, 9.1, 1.2, 0.05, 2.9 - 0.12 * Math.abs(j), 0.05);
    for (const u of [-9.5, 9.5, 0]) { bush(s, u, 4.5, u ? 1.3 : 1.5, ['#47702f', '#3c6229', '#5a8138'], 1.15); for (let j = 0; j < 22; j++) s.ball(j % 3 ? '#e58aa5' : '#f0a9bc', u + 1.05 * Math.cos(j * 2.4), 0.7 + 0.075 * j, 4.5 + 1.05 * Math.sin(j * 2.4), 0.2, 0.17, 0.2); solid.add(f, u, 4.5, 1.5, 1.5); }
    solid.add(f, 0, -3.2, W, 5.6); for (const k of [-1, 1]) solid.add(f, k * 8.6, 0, 6.8, 1.2);
    crowd.push({ f, u: -2.9, v: 3.5, turn: 2.6, id: 51, mode: 'stand' }, { f, u: -3.7, v: 4, turn: -0.9, id: 8, mode: 'stand' });
    keepOut.push([f, 13, 9]);
    sites.push(s.done());
  }
  // ---- Hailey College of Commerce, Anis Block.
  {
    const [s, f, W] = open('hailey', { box: 2600, rod: 260, ball: 460, cap: 20 });
    const clay = '#a5503a', pale = '#d8b488', H = 11.4, n = 13, b = W / n, V = 0.9;
    s.box('#b7aea0', 0, 0.1, 1.6, W, 0.2, 4.4);
    for (let i = 0; i < n; i++) {
      const u = -W / 2 + b * (i + 0.5), jali = i < 2 || i > n - 3;
      for (let level = 0; level < 3; level++) {
        const y = level * 3.7 + 0.15;
        if (jali && level) {
          s.box(clay, u, y + 1.85, V - 0.15, b, 3.7, 0.5);
          s.box('#4b2d24', u, y + 1.9, V + 0.11, 1.7, 2, 0.05);
          for (let k = -4; k <= 4; k++) { s.box(clay, u + k * 0.2, y + 1.9, V + 0.15, 0.06, 2, 0.08); s.box(clay, u, y + 1.9 + k * 0.23, V + 0.15, 1.7, 0.06, 0.08); }
          continue;
        }
        // An open corridor behind a flat pointed arch.
        s.box('#c7b8a0', u, y + 1.6, -0.55, b, 3.2, 0.1); glass(s, u, y + 1.75, -0.46, b - 1.1, 1.5, 3, 2, '#dcd8cc');
        s.box('#d9d2c4', u, y + 3.45, 0.1, b, 0.12, 1.5);
        for (const k of [-1, 1]) { s.box(clay, u + k * (b / 2 - 0.3), y + 1.85, V - 0.15, 0.6, 3.7, 0.5); s.box(clay, u + k * (b / 4 - 0.02), y + 2.98, V - 0.15, b / 2 - 0.45, 0.42, 0.5, 0, 0, -k * 0.24); }
        s.box(clay, u, y + 3.42, V - 0.15, b, 0.58, 0.5);
        if (level) { s.box(clay, u, y + 0.42, V - 0.1, b - 0.5, 0.84, 0.3); }
      }
      // Diamond patterns in pale brick.
      for (const y of [3.72, 7.42, 10.95]) for (let k = -3; k <= 3; k++) s.box(pale, u, y + k * 0.085, V + 0.12, 1.05 * (1 - Math.abs(k) / 3.6), 0.07, 0.03);
    }
    s.box(clay, 0, H + 0.25, V - 0.15, W, 0.7, 0.5); s.box('#7f3c2c', 0, H + 0.64, V - 0.12, W + 0.3, 0.14, 0.66);
    s.box(clay, 0, H + 0.95, V - 0.15, 12.4, 0.8, 0.5);
    s.sign('HAILEY COLLEGE OF COMMERCE', 0, H + 0.72, V + 0.3, 11.6, 0.82, 0, { bg: '', fg: '#fbf6e8' });
    s.sign('ANIS BLOCK', 0, 6.95, V + 0.3, 3.6, 0.56, 0, { bg: '', fg: '#fbf6e8' });
    for (const k of [-1, 1]) {
      const u = k * (W / 2 - b * 2.5);
      for (const q of [-1, 1]) { s.box(clay, u + q * 2.9, 2.2, 3, 0.9, 4.4, 4); solid.add(f, u + q * 2.9, 3, 0.9, 4); for (let j = 0; j < 2; j++) s.box('#3b221b', u + q * (2.9 + 0.46), 1.4, 2.3 + j * 1.5, 0.03, 1.7, 0.7); }
      s.box(clay, u, 4, 3, 6.7, 0.9, 4); for (const q of [-1, 1]) s.box(clay, u + q * 1.35, 3.28, 4.85, 2.3, 0.5, 0.3, 0, 0, -q * 0.3);
      for (let j = -3; j <= 3; j++) s.box(pale, u, 4.05 + j * 0.07, 5.03, 1 * (1 - Math.abs(j) / 3.6), 0.06, 0.03);
      s.box('#2f6b56', k * (W / 2 - 2.3), 3.5, 2.2, 5, 0.5, 2.4);
    }
    s.sign('RECEPTION AND INFORMATION', W / 2 - 2.3, 3.5, 3.43, 4.6, 0.42, 0, { bg: '#2f6b56' });
    for (let j = 0; j < 9; j++) { const u = -W / 2 + 3 + (j * (W - 6)) / 8; s.rod('#4b4f52', u, H + 1.6, V - 0.1, 0.05, 1.7, 0.05); s.box('#2c6a4f', u + 0.34, H + 2.15, V - 0.1, 0.62, 0.4, 0.02, 0, 0.3, 0.1); }
    // Festival pennants, flower pots, umbrellas and clipped trees.
    const flags = ['#c5283d', '#1d6fa5', '#e0b023', '#c02a7c', '#d2452b'];
    for (let j = 0; j < 14; j++) { const u = -W / 2 + 2 + (j * (W - 4)) / 13; s.rod('#77695a', u, 1.3, 6, 0.045, 2.6, 0.045); s.box(flags[j % 5], u + 0.17, 1.75, 6, 0.32, 1.5, 0.02); }
    for (let j = 0; j < 34; j++) { const u = -W / 2 + 1 + (j * (W - 2)) / 33; s.rod('#b5342c', u, 0.3, 5.4, 0.42, 0.5, 0.42); s.ball('#4b7a35', u, 0.7, 5.4, 0.5, 0.42, 0.5); s.ball(['#e9a52b', '#d9486b', '#f2e6d8'][j % 3], u, 0.9, 5.4, 0.26, 0.2, 0.26); }
    for (const u of [-11, -4.5, 8]) { s.rod('#8c3a30', u, 1.3, 8.1, 0.07, 2.6, 0.07); s.cap('#6fb3da', u, 2.75, 8.1, 3.7, 0.95, 3.7); }
    for (const u of [-16, 6, 17]) { s.rod('#8a7a66', u, 0.5, 8.4, 0.1, 1, 0.1); s.ball('#a5a23a', u, 1.35, 8.4, 1.5, 1.2, 1.5); solid.add(f, u, 8.4, 0.3, 0.3); }
    bench(s, -8, 8.7, Math.PI); bench(s, 1.5, 8.7, Math.PI);
    solid.add(f, 0, 0.3, W, 1);
    crowd.push({ f, u: -8.3, v: 8.72, turn: 0, id: 19, mode: 'sit' }, { f, u: -4.9, v: 6.9, turn: 0.4, id: 33, mode: 'stand' }, { f, u: -4, v: 7.1, turn: 1.9, id: 10, mode: 'stand' }, { f, u: 13, v: 7.2, turn: 2.8, id: 55, mode: 'stand' });
    keepOut.push([f, 24, 11]);
    sites.push(s.done());
  }
  // ---- College of Earth & Environmental Sciences on its mapped footprint.
  {
    const [s, f, W] = open('cees', { box: 1400, rod: 120, ball: 300 });
    const clay = '#c7b196', cream = '#ddd0bb', n = 9, b = W / n, H = 7.8;
    for (let i = 0; i < n; i++) {
      const u = -W / 2 + b * (i + 0.5), door = i === 4;
      s.box(clay, u, H / 2, 0.3, b, H, 0.3);
      for (const y of [2, 5.7]) { if (door && y < 3) continue; s.box(cream, u, y, 0.48, b - 1, 2.3, 0.14); glass(s, u, y, 0.57, b - 1.5, 1.8, 3, 2); s.box(cream, u, y + 1.3, 0.85, b - 0.7, 0.12, 0.9); }
      s.box(cream, u - b / 2, H / 2, 0.7, 0.3, H, 1);
    }
    s.box(cream, W / 2, H / 2, 0.7, 0.3, H, 1);
    for (const y of [3.85, H]) s.box(cream, 0, y, 0.7, W + 0.3, 0.34, 1.1);
    s.box('#1f2d33', 0, 1.6, 0.5, 3.2, 3.1, 0.1); for (const k of [-0.8, 0.8]) glass(s, k, 1.6, 0.58, 1.5, 3, 2, 3);
    s.box(cream, 0, 3.75, 3, 8, 0.4, 4.6); for (const k of [-3.5, 3.5]) { s.box(cream, k, 1.8, 4.9, 0.5, 3.6, 0.5); solid.add(f, k, 4.9, 0.5, 0.5); }
    s.sign('COLLEGE OF EARTH &|ENVIRONMENTAL SCIENCES', 0, 4.75, 5.34, 8.6, 1.5, 0, { bg: '#22403f' });
    s.box('#22403f', 0, 4.75, 5.2, 8.8, 1.64, 0.2);
    s.box('#c9bfaa', 0, 0.05, 14, 5, 0.08, 24); for (let v = 3; v < 26; v += 1.2) s.box('#b3a993', 0, 0.095, v, 5, 0.006, 0.03);
    // Solar panels on the roof, as on the satellite view.
    for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { if (i === 7 || i === 8) continue; s.box('#1b2c4a', -W / 2 + 2.4 + i * 2.35, H + 0.8, -2.6 - r * 3.4, 2.2, 0.06, 1.9, 0.35); s.box('#9aa0a4', -W / 2 + 2.4 + i * 2.35, H + 0.4, -3 - r * 3.4, 0.07, 0.8, 0.07); }
    for (const k of [-1, 1]) for (let j = 0; j < 8; j++) { s.ball('#486f33', k * (3.6 + j * 0.9), 0.5, 7.2, 0.95, 0.9, 0.85); if (j % 2) s.ball('#d8763a', k * (3.6 + j * 0.9), 0.95, 7.2, 0.2, 0.18, 0.2); }
    solid.add(f, 0, 0.3, W, 1);
    crowd.push({ f, u: 1.7, v: 7.5, turn: 2.9, id: 20, mode: 'stand' }, { f, u: 0.8, v: 8.1, turn: -0.4, id: 6, mode: 'stand' });
    keepOut.push([f, 8, 26]);
    sites.push(s.done());
  }
  // ---- Department of Digital Media: a white block behind a wide porch of
  // terracotta slats on two grey columns.
  {
    const [s, f, W] = open('media', { box: 1300, rod: 120, ball: 260, disc: 6 });
    const white = '#eceae3', grey = '#8f9294', slat = '#b9523a', H = 10.8, V = 4.4;
    s.box(white, 0, H / 2, 0.15, W, H, 0.3); s.box('#d5d2c8', 0, H + 0.15, 0.2, W + 0.3, 0.3, 0.7);
    for (const k of [-1, 1]) for (const y of [1.9, 5.4, 9]) for (const u of [8.4, 10.9]) { if (y < 3 && u < 8.5) continue; glass(s, k * u, y, 0.34, 1.7, 1.75, 2, 1, '#f5f4ef'); s.box('#d5d2c8', k * u, y - 0.98, 0.42, 1.95, 0.1, 0.3); }
    for (const k of [-1, 1]) {
      s.box(grey, k * 4.3, 2.4, V - 0.6, 1.15, 4.8, 1.15); s.box('#6d7072', k * 4.3, 0.15, V - 0.6, 1.3, 0.3, 1.3); solid.add(f, k * 4.3, V - 0.6, 1.15, 1.15);
      s.box('#9c4937', k * 6.8, 2.4, V / 2, 0.7, 4.8, V); solid.add(f, k * 6.8, V / 2, 0.7, V);
    }
    s.box(white, 0, 4.9, V / 2, 14.6, 0.24, V + 0.3);
    for (let j = 0; j < 17; j++) { s.box(j % 2 ? slat : '#cf6a4d', 0, 5.15 + j * 0.25, V + 0.12, 14.6, 0.2, 0.16); for (const k of [-1, 1]) s.box(slat, k * 7.25, 5.15 + j * 0.25, V / 2, 0.14, 0.2, V); }
    s.box('#7a3123', 0, 7.1, V, 14.4, 4.3, 0.08); s.box('#dcd8cd', 0, 9.36, V / 2 + 0.05, 14.8, 0.16, V + 0.5);
    s.sign('DEPARTMENT OF|DIGITAL MEDIA', 0, 7.15, V + 0.24, 12.6, 3.5, 0, { bg: '', fg: '#0d0e10' });
    s.rod('#fffbe6', 0, 4.77, 2.2, 1.9, 0.05, 1.9); s.rod('#a9aaa6', 0, 4.79, 2.2, 2.2, 0.04, 2.2);
    s.box('#1d262c', 0, 1.7, 0.35, 5.8, 3.3, 0.08); for (const k of [-2, 0, 2]) glass(s, k, 1.7, 0.42, 1.85, 3.2, 2, 2, '#9aa0a2');
    for (let j = 0; j < 3; j++) s.box('#3b3d40', 0, 0.03 + j * 0.03, V + 1.5 - j * 0.5, 13, 0.06, 2.6 - j * 0.9);
    s.box('#c9bfaa', 0, 0.04, V + 7, 4.4, 0.06, 9);
    for (const k of [-1, 1]) for (let j = 0; j < 9; j++) { s.ball(j % 2 ? '#48702f' : '#5b843a', k * (3.2 + j * 0.9), 0.48, V + 3.6, 0.95, 0.85, 0.85); if (j % 3 === 1) s.ball('#d9546b', k * (3.2 + j * 0.9), 0.92, V + 3.6, 0.18, 0.16, 0.18); }
    crowd.push({ f, u: 2, v: V + 2.4, turn: 2.6, id: 17, mode: 'stand' }, { f, u: 1.2, v: V + 3, turn: -0.5, id: 28, mode: 'stand' }, { f, u: -5.6, v: 1.6, turn: 2.9, id: 45, mode: 'stand' });
    keepOut.push([f, 12.5, 11]); sites.push(s.done());
  }
  // ---- Right of the Main Library: a small lawn with trees before the car park.
  {
    const f = frame(local, 4738.5, -1486, 0.62, 0.785), s = site(scene, f, 130, { box: 260, rod: 60, ball: 420 });
    masonry(s.packs.box.material);
    s.at(0, 0);
    s.box('#7d9a4e', 0, 0.035, 0, 14, 0.03, 15);
    for (const [u, v, w, d] of [[-7.2, 0, 0.3, 15], [7.2, 0, 0.3, 15], [0, -7.6, 14.7, 0.3]]) s.box('#a4583f', u, 0.2, v, w, 0.4, d);
    for (const k of [-1, 1]) for (let j = 0; j < 17; j++) s.ball(j % 2 ? '#486f33' : '#5a833d', k * 6.6, 0.5, -7 + j * 0.86, 0.8, 0.75, 0.85);
    bench(s, -4, -5.8); bench(s, 3.5, -5.8);
    s.sign('LIBRARY LAWN', 5.2, 0.95, 7.3, 2, 0.42, 0, { bg: '#1f4f4b' }); for (const k of [4.4, 6]) s.rod('#525b60', k, 0.4, 7.26, 0.06, 0.8, 0.06);
    for (const k of [-1, 1]) solid.add(f, k * 7, 0, 0.8, 15);
    solid.add(f, 0, -7.6, 14.7, 0.3);
    crowd.push({ f, u: -4.4, v: -5.85, turn: Math.PI, id: 31, mode: 'sit' }, { f, u: -3.5, v: -5.85, turn: Math.PI, id: 41, mode: 'sit' }, { f, u: 1, v: 1.5, turn: 1.9, id: 5, mode: 'stand' }, { f, u: 2, v: 1.9, turn: -1.2, id: 16, mode: 'stand' });
    keepOut.push([f, 8.5, 9]);
    sites.push(s.done());
    for (const [u, v, h] of [[-9.6, -7, 9], [-9.8, 0, 8.4], [-9.5, 7, 9.4], [9.4, -6.5, 8.6], [-4, -10.2, 8.8], [3, -10.4, 9.3], [-16, -9, 9], [-16.5, -1, 8.6]]) { const [x, z] = f.point(u, v); trees.push([x, z, 3.7, 900 + Math.round(u * 7 + v), h]); }
  }
  return {
    draw(p, t, x, z) {
      for (const m of moving) {
        const [a, b] = m.f.point(m.u, m.v);
        if (Math.hypot(a - x, b - z) > 90) continue;
        p.place(a, b, 0);
        // Falling water from the upper bowls.
        for (let k = 0; k < 54; k++) {
          const q = (t * 0.9 + k * 0.618) % 1, a2 = k * 2.4, r = 0.25 + 0.95 * q;
          p.ball('#dff2f6', r * Math.cos(a2), 3.1 + 1.1 * q - 3.1 * q * q, r * Math.sin(a2), 0.05, 0.13, 0.05);
        }
      }
    },
  };
}
