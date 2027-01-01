import * as T from 'three';
import { frame, site } from './sites';
import { masonry } from './surfaces';
import { motorbike } from './models';
import { soil } from './hostelRoad';

// Student Teacher Centre, the shopping centre opposite Boys Hostel 1. One
// covered walk of about 190 m, mapped as "Shopping Center Track". The look is
// from the owner's photographs; shop names and their order are illustrative.
const L = 192.6, teal = '#2f9f92', white = '#f0eee6', BAY = L / 48;
const NAMES = [['BOOK CENTRE', '#8f2430'], ['PHOTOCOPY & COMPOSING', '#1d4f86'], ['TUCK SHOP', '#b3422c'], ['STATIONERY', '#1f6b62'], ['JUICE & SHAKES', '#c0611f'], ['GENERAL STORE', '#2a5b9a'], ['TAILORS', '#5b3a78'], ['MOBILE REPAIR', '#23486b'], ['BAKERS', '#9a3b2a'], ['BARBER SHOP', '#22252b'], ['LAUNDRY', '#2b7394'], ['TEA STALL', '#7a4a24']];
const texture = (w, h, paint) => { const el = document.createElement('canvas'); el.width = w; el.height = h; paint(el.getContext('2d'), w, h); const t = new T.CanvasTexture(el); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
export function stc(scene, local, { solid, sites, crowd, keepOut, trees, promenades, low }) {
  const f = frame(local, 5033.3, -1642.2, 0.6085, 0.7934), flat = (map, u, v, w, d, y, rw, rd) => {
    const geo = new T.PlaneGeometry(w, d), q = geo.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, (q.getX(i) * w) / rw, (q.getY(i) * d) / rd);
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), [x, z] = f.point(u, v); m.position.set(x, y, z); m.rotation.set(-Math.PI / 2, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = f.angle; m.receiveShadow = true; scene.add(m); return m;
  };
  // Grey pavers in basket weave, with red patches, lead in from the road.
  const pavers = texture(1024, 1024, (g, w) => {
    const c = w / 32, red = (i, j) => { const a = Math.floor(i / 4), b = Math.floor(j / 4); return (a + b) % 2 === 0 && (a * 5 + b * 3) % 4 !== 1; };
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) for (let k = 0; k < 2; k++) { const r = red(i, j), t = 12 * Math.sin(i * 7 + j * 13 + k * 5), flip = (i + j) % 2; g.fillStyle = r ? `rgb(${196 + t},${104 + t},${112 + t})` : `rgb(${176 + t},${172 + t},${162 + t})`; const x = i * 2 * c + (flip ? k * c : 0), y = j * 2 * c + (flip ? 0 : k * c); g.fillRect(x + 1.5, y + 1.5, (flip ? 1 : 2) * c - 3, (flip ? 2 : 1) * c - 3); g.strokeStyle = '#5f5b53'; g.lineWidth = 3; g.strokeRect(x, y, (flip ? 1 : 2) * c, (flip ? 2 : 1) * c); }
  });
  flat(pavers, 3.2, 11.3, 8.8, 21.8, 0.05, 6.4, 6.4);
  // Buff terrazzo squares divided by dark strips.
  const floor = texture(512, 512, (g, w) => { g.fillStyle = '#cdb593'; g.fillRect(0, 0, w, w); for (let i = 0; i < 26000; i++) { g.fillStyle = ['#a98d6a55', '#f0dfc455', '#7d674b44'][i % 3]; g.fillRect(Math.random() * w, Math.random() * w, 2, 2); } g.fillStyle = '#6b675f'; for (const k of [0, 256]) { g.fillRect(k, 0, 13, w); g.fillRect(0, k, w, 13); } });
  flat(floor, 2.95, -L / 2 + 0.3, 6.5, L + 0.8, 0.07, 1.9, 1.9);
  flat(soil(0, 420), -9.6, -24, 18, 46, 0.045, 5, 5);
  const signs = NAMES.map(([t, bg]) => new T.MeshBasicMaterial({ map: texture(768, 150, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff22'; g.fillRect(0, 0, w, 12); g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 78px Arial'; g.fillText(t, w / 2, h / 2 + 4, w * 0.92); }) }));
  const gaps = (v) => ((-v + 3) % 16) < 2.6, board = new T.PlaneGeometry(BAY * 0.94, 0.66);
  // Four culled lengths of walk, twelve bays each.
  for (let part = 0; part < 4; part++) {
    const mid = -L * (part + 0.5) / 4, [x, z] = f.point(3, mid), s = site(scene, { ...f, x, z }, low ? 150 : 260, { box: 1500, rod: 200, soft: 60, ball: 60, shade: 8 });
    masonry(s.packs.box.material, { brick: false }); s.at(0, 0);
    for (let j = 0; j < 12; j++) {
      const n = part * 12 + j, v = -(n + 0.5) * BAY, edge = -n * BAY, k = (n * 7) % 12;
      // Folded concrete roof on slim painted posts.
      for (const q of [-1, 1]) s.box(q > 0 ? '#e3dfd6' : '#d5d1c7', 2.75, 3.72, v + (q * BAY) / 4, 7.7, 0.13, BAY / 2 + 0.04, q * 0.1);
      s.box('#c9c4b8', 2.75, 3.58, edge, 7.7, 0.28, 0.26); s.box('#bdb8ab', -1.08, 3.72, v, 0.16, 0.32, BAY);
      s.rod(teal, -0.2, 1.85, edge, 0.12, 3.6, 0.12); s.rod('#a85a3c', -0.2, 0.75, edge, 0.123, 0.24, 0.123);
      s.rod(teal, 5.72, 1.8, edge, 0.09, 3.5, 0.09);
      if (!gaps(v)) { s.box('#a9a294', -0.35, 0.2, v, 0.42, 0.4, BAY); solid.add(f, -0.35, v, 0.42, BAY); } else s.box('#b8b0a0', -0.35, 0.04, v, 0.5, 0.06, BAY);
      if (n % 2) s.box('#fff8dc', 2.7, 3.48, v, 0.24, 0.05, 1.2);
      if (n % 4 === 2) { s.rod('#e9e6dd', 3, 3.3, v, 0.03, 0.5, 0.03); for (let b = 0; b < 3; b++) s.box('#6f5a48', 3 + 0.36 * Math.sin(b * 2.094), 3.05, v + 0.36 * Math.cos(b * 2.094), 0.12, 0.015, 0.62, 0, b * 2.094); }
      // Shop front: masonry jamb, sign, then goods, glass or a closed shutter.
      const U = 5.98; s.box('#d9cfbb', U, 1.9, edge, 0.34, 3.8, 0.34); s.box('#26292b', U + 0.06, 1.5, v, 0.1, 3, BAY - 0.3);
      const m = new T.Mesh(board, signs[k]), [a, b] = f.point(U - 0.16, v); m.position.set(a, 3.08, b); m.rotation.y = f.angle - Math.PI / 2; s.group.add(m); s.box('#3a3d40', U - 0.06, 3.08, v, 0.16, 0.72, BAY * 0.96);
      if (n % 7 === 5) { for (let y = 0.15; y < 2.7; y += 0.16) s.box(y % 0.32 < 0.16 ? teal : '#38ab9d', U - 0.04, y, v, 0.05, 0.15, BAY - 0.5); continue; }
      if (k === 1 || k === 7 || k === 9) { for (const q of [-1, 0, 1]) { s.box('#5f8790', U - 0.02, 1.45, v + q * 1.15, 0.03, 2.4, 1.05); s.box('#c9cdcb', U - 0.05, 1.45, v + q * 1.15 - 0.57, 0.06, 2.6, 0.06); } s.box('#f4f2ea', U - 0.05, 1.9, v + 1.1, 0.02, 0.5, 0.38); s.box('#c0392f', U - 0.05, 1.2, v - 1.1, 0.02, 0.6, 0.44); }
      else {
        s.box('#8a5f3c', U - 0.34, 0.5, v, 0.6, 1, BAY * 0.7); s.box('#e8dcc0', U - 0.34, 1.02, v, 0.68, 0.05, BAY * 0.73); solid.add(f, U - 0.34, v, 0.6, BAY * 0.7);
        for (let r = 0; r < 3; r++) for (let q = 0; q < 9; q++) s.box(['#d9a62c', '#bd2f38', '#efe3c6', '#3f8f74', '#2a7fa8', '#d9702c'][(q * 5 + r * 3 + n) % 6], U - 0.03, 1.5 + r * 0.42, v - 1.4 + q * 0.35, 0.06, 0.3, 0.26);
        if (n % 2 === 0) crowd.push({ f, u: U - 1.25, v: v + 0.5, turn: -Math.PI / 2, id: 9 + n * 3, mode: 'stand' });
      }
      if (n % 5 === 1) { s.box('#b02530', 5.2, 0.95, edge - 0.9, 0.05, 1.5, 0.75, 0, 0, 0.1); s.box('#f4efe2', 5.17, 1.15, edge - 0.9, 0.05, 0.6, 0.62, 0, 0, 0.1); }
    }
    sites.push(s.done());
  }
  // ---- Entrance: deep concrete fascia, white pillars, bollards and hedges.
  {
    const s = site(scene, f, 300, { box: 700, rod: 160, ball: 900, soft: 220 }); masonry(s.packs.box.material, { brick: false }); s.at(0, 0);
    s.box('#bdb7a9', 3.1, 4.05, 0.7, 9.8, 0.16, 2); s.box('#a8a294', 3.1, 3.62, 1.42, 9.6, 0.86, 0.14, 0.24); for (let u = -1.5; u < 7.8; u += 0.24) s.box('#c8c2b4', u, 3.62, 1.5, 0.1, 0.84, 0.06, 0.24); s.box('#8f897b', 3.1, 3.18, 1.32, 9.7, 0.07, 0.12);
    for (const u of [-0.95, 7.15]) { s.box(white, u, 1.65, 0.75, 0.42, 3.3, 0.42); s.box('#dcd8cc', u, 0.1, 0.75, 0.56, 0.2, 0.56); solid.add(f, u, 0.75, 0.42, 0.42); s.box('#31586e', u, 1.9, 0.965, 0.3, 0.42, 0.01); s.box('#d8cfae', u, 1.4, 0.965, 0.26, 0.34, 0.01); }
    s.box('#252b2f', 3.3, 3.98, 1.62, 0.5, 0.36, 0.1); s.box('#5d7d93', 3.3, 3.98, 1.68, 0.42, 0.28, 0.01);
    for (let j = 0; j < 11; j++) { const u = -0.35 + j * 0.69; s.rod('#7fae8f', u, 0.38, 0.95, 0.085, 0.76, 0.085); s.rod('#e0cf74', u, 0.62, 0.95, 0.088, 0.12, 0.088); }
    for (const [u, v] of [[7.9, 1.6], [-1.3, -22]]) { s.box('#1c63a8', u, 0.62, v, 0.52, 0.9, 0.52); s.box('#154b82', u, 1.28, v, 0.7, 0.05, 0.7, 0.3); for (const k of [-0.24, 0.24]) s.box('#154b82', u + k, 1.1, v, 0.04, 0.4, 0.04); solid.add(f, u, v, 0.5, 0.5); }
    for (const k of [-1, 1]) { const u = 3.2 + k * 5.15; for (let v = 2.6; v < 21; v += 0.55) for (const [a, y] of [[0, 0.4], [0.35, 0.95], [-0.3, 0.9]]) s.ball(['#5f9440', '#6fa64a', '#4f8236'][Math.abs(Math.round(v * 3 + y * 7)) % 3], u + a, y, v, 0.85, 0.85, 0.85); solid.add(f, u, 11.8, 1.1, 19); s.box('#b8b1a2', 3.2 + k * 4.45, 0.08, 11.3, 0.14, 0.16, 21.6); }
    // A name board beside the road, added so the place is easy to find.
    for (const u of [9.4, 12.6]) s.rod('#525b60', u, 1.5, 16.86, 0.1, 3, 0.1); s.box('#12487a', 11, 2.55, 16.95, 4.4, 1.3, 0.06); s.sign('STC|SHOPPING CENTRE', 11, 2.55, 17, 4.2, 1.2, 0, { bg: '#12487a' }); solid.add(f, 11, 17, 3.4, 0.2);
    s.at(5, -1.9, 0.35, 0.06); motorbike(s, '#23262b'); s.at(0, 0);
    sites.push(s.done());
  }
  // ---- Red plastic chairs under the trees, and a few tables in the walk.
  {
    const [x, z] = f.point(-8, -24), s = site(scene, { ...f, x, z }, 170, { soft: 620, box: 600, rod: 160 });
    const chair = (u, v, t, c) => { s.at(u, v, t); s.soft(c, 0, 0.44, 0, 0.44, 0.05, 0.43); s.soft(c, 0, 0.74, 0.2, 0.43, 0.5, 0.045, 0.14); for (const a of [-0.19, 0.19]) for (const b of [-0.18, 0.18]) s.box(c, a, 0.21, b, 0.045, 0.44, 0.045); for (const a of [-0.22, 0.22]) s.box(c, a, 0.62, 0.02, 0.04, 0.035, 0.38); s.at(0, 0); };
    const modes = ['eat', 'sit', 'read', 'sit']; let id = 3;
    for (const [n, [u, v, red]] of [[-4.6, -6, 1], [-8.8, -8.4, 1], [-13.4, -6.6, 1], [-5.2, -14.2, 1], [-10.2, -15.6, 1], [-14.6, -17.4, 0], [-4.8, -23, 1], [-9.6, -24.6, 1], [-13.8, -28, 1], [-5.4, -32.4, 1], [-10.6, -35, 0], [-6, -41, 1], [1.3, -27, 0], [1.3, -61, 0], [1.3, -104, 0]].entries()) {
      const inside = u > 0, c = red ? '#c8242c' : '#2b4f8f'; s.rod(red ? '#f1efe8' : '#c8242c', u, 0.72, v, 0.9, 0.045, 0.9); s.rod('#d8d6ce', u, 0.36, v, 0.09, 0.7, 0.09); s.rod('#d8d6ce', u, 0.04, v, 0.5, 0.05, 0.5); solid.add(f, u, v, 0.9, 0.9);
      for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.4 + n, r = 0.88, p = u + r * Math.sin(a), q = v + r * Math.cos(a); chair(p, q, a, c); if ((n * 3 + k * 2) % 5 < 3 && !(low && k > 1)) crowd.push({ f, u: p, v: q, turn: a, id: (id += 5), mode: modes[(n + k) % 4], y: inside ? 0 : -0.02 }); }
      s.rod('#e8e2d2', u + 0.15, 0.79, v, 0.07, 0.1, 0.07); s.box('#d9a62c', u - 0.16, 0.765, v + 0.1, 0.22, 0.03, 0.16);
    }
    sites.push(s.done());
  }
  // White-stemmed trees over the seats.
  for (const [u, v, r, tall] of [[-3.4, -10.6, 3.6, 10], [-11.8, -11.6, 3.9, 11], [-7.4, -19.4, 3.8, 11.4], [-16.4, -23, 3.7, 10.2], [-12.6, -21.6, 3.2, 9.4], [-3.6, -28.4, 3.5, 10.6], [-9.4, -30.2, 3.8, 11.2], [-15.4, -36, 3.8, 10.4], [-4, -37.6, 3.5, 10]]) { const [x, z] = f.point(u, v); trees.push([x, z, r, 1700 + Math.round(u * 3 - v), tall]); }
  const a = f.point(2.6, -L / 2), b = f.point(2.6, -L / 2 + 1);
  promenades.push({ start: new T.Vector3(a[0], 0, a[1]), dir: new T.Vector3(b[0] - a[0], 0, b[1] - a[1]), width: L / 2 - 3, covered: true });
  const c = f.point(3.2, 11), d = f.point(3.2, 12); promenades.push({ start: new T.Vector3(c[0], 0, c[1]), dir: new T.Vector3(d[0] - c[0], 0, d[1] - c[1]), width: 9 });
  const box = (u, v, w, h) => keepOut.push([{ uv: (x, z) => { const [p, q] = f.uv(x, z); return [p - u, q - v]; } }, w, h]);
  box(3, -L / 2, 5, L / 2 + 1); box(3.2, 11, 6.6, 11.5); box(-9.6, -24, 9.5, 24);
}
