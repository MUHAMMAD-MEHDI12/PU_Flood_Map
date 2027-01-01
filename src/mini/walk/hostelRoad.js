import * as T from 'three';
import { Pieces } from '../students';
import { hostelGate } from '../halls';
import { frame, site } from './sites';
import { masonry, crown, leafTexture, worldTexture } from './surfaces';
import { motorbike } from './models';
import { man } from './person';

// Hostel Road, its avenue and the gate of Halls 3, 4, 7 and 8, after the
// owner's photographs of 1 January 2027. Uses the playing-field frame: +u
// runs north-east along the road and +v points to the grounds.
const E0 = 5161.5, N0 = -1695, A = 0.625, B = 0.7806;
const uvOf = (e, n) => [(e - E0) * A + (n - N0) * B, (e - E0) * B - (n - N0) * A];
export const ROAD = -8.5;
// The mapped centre line bends slightly, so nothing here assumes it is straight.
const BENDS = [[-130, -9.6], [-25.5, -8.4], [0.3, -8.6], [54.9, -5.9], [111.3, -6.7], [218.2, -8.4], [660, -8.7]];
const shift = (u) => { let i = 1; while (i < BENDS.length - 1 && BENDS[i][0] < u) i++; const [a, b] = BENDS[i - 1], [c, d] = BENDS[i]; return b + ((d - b) * (Math.max(a, Math.min(c, u)) - a)) / (c - a) - ROAD; };
export function onHostelRoad(a, b, c, d) {
  return [uvOf(a, b), uvOf(c, d)].every(([u, v]) => u > -130 && u < 660 && v > -10.5 && v < -5.2);
}
// Everyone inside the boys' halls is a man.
export const inBoysHalls = (u, v) => u > -10 && u < 430 && v < -19 && v > -205;
const canvas = (w, h, paint) => { const el = document.createElement('canvas'); el.width = w; el.height = h; paint(el.getContext('2d'), w, h); const t = new T.CanvasTexture(el); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// Dry leaves on packed soil. Shared with the jogging track.
export const soil = (fade = 0, litter = 1500) => canvas(512, 512, (g, w) => {
  g.fillStyle = '#8b6f57'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 9000; i++) { g.fillStyle = ['#a88b70', '#6f5744', '#9a7d64', '#b59a80'][i % 4] + '66'; g.fillRect(rnd() * w, rnd() * w, 2 + rnd() * 3, 2); }
  for (let i = 0; i < litter; i++) { g.save(); g.translate(rnd() * w, rnd() * w); g.rotate(rnd() * 6.3); g.fillStyle = '#2b1c1255'; g.beginPath(); g.ellipse(1, 1, 4, 2, 0, 0, 6.3); g.fill(); g.fillStyle = ['#a98a68', '#806048', '#b89c78', '#6d4f3a', '#8f8a55', '#c2ad8c'][i % 6]; g.beginPath(); g.ellipse(0, 0, 2.6 + rnd() * 2.6, 1.1 + rnd(), 0, 0, 6.3); g.fill(); g.restore(); }
  if (fade) { g.globalCompositeOperation = 'destination-in'; const k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, '#000'); k.addColorStop(0.55, '#000'); k.addColorStop(1, '#0000'); g.fillStyle = k; g.fillRect(0, 0, w, w); }
});
// Hanging leaf strings, as on the ashok and peepal trees of the avenue.
const strings = () => canvas(256, 512, (g, w, h) => {
  for (let i = 0; i < 15; i++) {
    const x0 = 10 + (i * (w - 20)) / 14, end = h * (0.55 + 0.45 * rnd()), sway = 8 * (rnd() - 0.5);
    for (let y = 0; y < end; y += 9) for (const s of [-1, 1]) { const tone = 120 + Math.floor(rnd() * 125); g.fillStyle = `rgb(${tone},${tone + 6},${tone - 30})`; g.save(); g.translate(x0 + sway * Math.sin(y / 70) + s * 6, y + 6); g.rotate(s * 0.9 + (rnd() - 0.5) * 0.5 + Math.PI / 2 * s * -0.2); g.beginPath(); g.ellipse(0, 0, 11, 4.2, s * 0.7, 0, 6.3); g.fill(); g.restore(); }
  }
});
const curtain = () => {
  const pos = [], norm = [], uv = [], index = [];
  for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a), b = pos.length / 3; for (const [e, y] of [[-0.62, 0], [0.62, 0], [0.62, -1], [-0.62, -1]]) { const r = y ? 1.02 : 0.8; pos.push(r * c - e * s, y, r * s + e * c); norm.push(c * 0.8, 0.5, s * 0.8); uv.push((e + 0.62) / 1.24, 1 + y); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(norm, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(index); return q;
};
export function bareTree(s, u, v, h, n = 4) {
  let k = u * 7 + v * 3; const r = () => { k = Math.sin(k * 91.7 + 3) * 43758.5; return k - Math.floor(k); };
  s.at(u, v);
  const grow = (a, yaw, tilt, l, w, d) => { const b = [a[0] + l * Math.sin(tilt) * Math.cos(yaw), a[1] + l * Math.cos(tilt), a[2] + l * Math.sin(tilt) * Math.sin(yaw)]; s.link(d > 2 ? '#4d3c31' : '#6b5648', a, b, w, s.rod); if (d) for (let j = 0; j < (d > 2 ? 4 : 3); j++) grow(b, yaw + (j * 6.283) / (d > 2 ? 4 : 3) + r(), Math.min(1.15, tilt * 0.5 + 0.34 + 0.28 * r()), l * (0.62 + 0.16 * r()), w * 0.55, d - 1); };
  grow([0, 0, 0], r() * 6, 0.05, h * 0.27, h * 0.045, n - 1); s.at(0, 0);
}

export function hostelRoad(scene, local, g, { solid, sites, crowd, keepOut, bikes, low, clear }) {
  const inFrame = (u, v) => ({ uv: (x, z) => { const [a, b] = g.uv(x, z); return [a - u, b - v]; } });
  keepOut.push([inFrame(262, -6.5), 395, 11.5]);
  // ---- Ground: soil verges strewn with leaves, and dappled shade on the road.
  const verge = soil(1); verge.wrapT = T.RepeatWrapping;
  const dapple = canvas(512, 512, (c, w) => { c.fillStyle = '#10161a'; for (let i = 0; i < 210; i++) { c.globalAlpha = 0.1 + 0.25 * rnd(); c.beginPath(); c.ellipse(rnd() * w, rnd() * w, 18 + rnd() * 60, 8 + rnd() * 22, rnd() * 3, 0, 6.3); c.fill(); } }); dapple.wrapS = dapple.wrapT = T.RepeatWrapping;
  const plane = (map, u, v, w, l, y, flip = 1, opacity = 1) => {
    const geo = new T.PlaneGeometry(w, l), t = geo.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, flip > 0 ? t.getX(i) : 1 - t.getX(i), (t.getY(i) * l) / 5);
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), [x, z] = g.point(u, v);
    m.position.set(x, y, z); m.rotation.set(-Math.PI / 2, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = g.angle + Math.PI / 2; m.receiveShadow = true; m.renderOrder = 1; scene.add(m); return m;
  };
  // Lengths of road between the side lanes stay covered by soil.
  const cuts = [[-24, 3], [6, 105], [117, 212], [225, 318], [330, 429], [441, 640]];
  const strip = (a, b, off, w, y, flip, map, opacity) => { const n = Math.max(1, Math.round((b - a) / 14)), l = (b - a) / n; for (let i = 0; i < n; i++) { const u0 = a + i * l, u1 = u0 + l, m = plane(map, (u0 + u1) / 2, ROAD + (shift(u0) + shift(u1)) / 2 + off, w, l + 0.1, y, flip, opacity); m.rotation.y -= Math.atan2(shift(u1) - shift(u0), l); } };
  for (const [a, b] of cuts) strip(a, b, -5.5, 5, 0.032, 1, verge, 1);
  strip(-24, 640, 5.5, 5, 0.032, -1, verge, 1);
  strip(-24, 640, 0, 6, 0.06, 1, dapple, 0.5);
  // ---- Avenue
  const barkMap = canvas(128, 256, (c, w, h) => { c.fillStyle = '#f1ede6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? '#8b7c6e55' : '#ffffff66'; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 8 + rnd() * 26); } });
  const leafMat = { map: leafTexture(), alphaTest: 0.42, side: T.DoubleSide, emissive: new T.Color('#0d1507') }, stringMat = { ...leafMat, map: strings(), alphaTest: 0.35 };
  const crownGeo = crown(low ? 11 : 34), stringGeo = curtain(), trunkGeo = new T.CylinderGeometry(0.4, 0.5, 1, 8);
  const groups = [], up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), A1 = new T.Vector3(), B1 = new T.Vector3(), D = new T.Vector3(), I = new T.Matrix4(), M = new T.Matrix4(), tint = new T.Color();
  const greens = ['#4c6f35', '#5c8040', '#6f8f45', '#7f9a44', '#486a3c'], autumn = ['#8f8a3c', '#a3823a', '#77803c', '#9a6a34', '#6c7a3a'];
  const wood = (pack, color, a, b, r) => { A1.set(...a); B1.set(...b); D.subVectors(B1, A1); const l = D.length(); q.setFromUnitVectors(up, D.normalize()); M.compose(A1.add(B1).multiplyScalar(0.5), q, new T.Vector3(r * 2, l + 0.1, r * 2)); pack.setMatrixAt(pack.count, M); pack.setColorAt(pack.count++, tint.set(color)); };
  const list = [];
  for (let u = -22; u < 640; u += 7.4) {
    const k = Math.round(u * 3), j = 0.9 * Math.sin(k);
    const d = shift(u);
    const signs = (u > 284 && u < 300) || (u > 206 && u < 231);
    if (!signs && clear(u + j, d - 14.1)) list.push([u + j, d - 14.1 - 0.5 * Math.sin(k * 2), k % 4 === 0 ? 'tall' : 'weep', k, 1]);
    if (!(u > 249 && u < 263) && clear(u - j, d - 2.3)) list.push([u + 3.2 - j, d - 2.2 + 0.5 * Math.cos(k), Math.round(u / 7.4) % 4 === 1 ? 'arch' : 'tall', k + 1, -1]);
    if (u > 92 && u < 338 && (!low || Math.round(u / 7.4) % 2)) list.push([u + 5, 0.2, 'dry', k + 2, -1]);
  }
  const blocks = new Map();
  for (const t of list) { const b = Math.floor(t[0] / 75); if (!blocks.has(b)) blocks.set(b, []); blocks.get(b).push(t); }
  for (const [b, items] of blocks) {
    const leaves = new Pieces(items.length * 13, crownGeo), hang = new Pieces(items.length * 9, stringGeo), trunks = new Pieces(items.length * 14, trunkGeo), group = new T.Group();
    Object.assign(leaves.material, leafMat); Object.assign(hang.material, stringMat); trunks.material.map = barkMap;
    for (const [u, v, kind, k, side] of items) {
      const P = (a, y, c) => { const [x, z] = g.point(u + a, v + c); return [x, y, z]; }, f = (n) => 0.5 + 0.5 * Math.sin(k * 1.7 + n * 2.3), tones = kind === 'dry' || (kind === 'tall' && k % 3 === 0) ? autumn : greens;
      const puff = (a, y, c, r, n, flat = 0.85) => { const [x, , z] = P(a, 0, c); I.makeTranslation(x, 0, z); leaves.part(I, tones[(k + n) % 5 < 0 ? 0 : (Math.abs(k) + n) % 5], 0, y, 0, r, r * flat, r, 0, n + k, 0); };
      const fall = (a, y, c, r, l, n) => {
        if (low && n % 2) return; const [x, , z] = P(a, 0, c); I.makeTranslation(x, 0, z); hang.part(I, tones[(Math.abs(k) + n) % 5], 0, y, 0, r, l, r, 0, n * 0.7 + k, 0); };
      const bark = kind === 'weep' ? '#a88f78' : kind === 'arch' ? '#54443a' : '#776150';
      // Whitewash and a red band on the hostel side only, as in the photographs.
      if (side > 0) { wood(trunks, '#e8e2d6', P(0, 0, 0), P(0, 1.1, 0), 0.34); wood(trunks, '#8d3b30', P(0, 1.1, 0), P(0, 1.35, 0), 0.335); }
      if (kind === 'arch') {
        // A leaning trunk whose main limb crosses above the road.
        const a = P(0, 0, 0), m = P(0.5, 3, -0.3), n = P(1.2, 5.6, -1.5); wood(trunks, bark, P(0, 0, 0.1), P(0.1, 0.5, 0), 0.72); wood(trunks, bark, a, m, 0.5); wood(trunks, bark, m, n, 0.43);
        const limb = P(2.2, 7.2, -5), tip = P(3.4, 9.4, -8.4); wood(trunks, bark, n, limb, 0.33); wood(trunks, bark, limb, tip, 0.22); wood(trunks, bark, n, P(0.2, 9.2, 0.6), 0.27); wood(trunks, bark, n, P(-2.2, 8.6, -1), 0.2);
        puff(0, 10, 0.8, 3.1, 0); puff(-2.6, 9.4, -0.8, 2.6, 1); puff(3.3, 10.2, -8.2, 2.9, 2, 0.7); puff(1.6, 9.6, -4.4, 2.4, 3, 0.7); puff(4.6, 9.2, -5.6, 2, 4, 0.7); puff(1.2, 8.3, 2.6, 2.2, 5);
        fall(3.2, 9.6, -8.2, 2.1, 2.6, 1); fall(1.6, 9, -4.4, 1.7, 2.2, 2); fall(-2.4, 9, -0.6, 2, 3, 3); fall(0.8, 8.2, 2.2, 1.8, 3, 4);
        solid.add(g, u, v, 0.9, 0.9);
      } else if (kind === 'weep') {
        const h = 9.6 + 2.6 * f(1), lean = 0.9 * (f(2) - 0.4); wood(trunks, bark, P(0, 1.3, 0), P(lean * 0.4, h * 0.5, lean * 0.5), 0.29); wood(trunks, bark, P(lean * 0.4, h * 0.5, lean * 0.5), P(lean, h * 0.86, lean), 0.2);
        puff(lean, h, lean, 2.2, 0, 1.05); puff(lean + 1.3, h - 1.7, lean + 0.6, 2.1, 1); puff(lean - 1.3, h - 1.9, lean - 0.3, 2.2, 2); puff(lean + 0.1, h - 2.6, lean + 1.6, 2, 3);
        fall(lean, h - 0.9, lean, 2.3, 4.4, 0); fall(lean + 1, h - 2.2, lean + 1, 2, 4, 1); fall(lean - 1.2, h - 2.4, lean + 0.3, 2.1, 4, 2); fall(lean + 0.1, h - 3.3, lean + 1.3, 2.5, 3.1, 3);
        solid.add(g, u, v, 0.55, 0.55);
      } else {
        const h = (kind === 'dry' ? 7.4 : 10.6) + 2.4 * f(3), c = 0.8 * (f(4) - 0.5); wood(trunks, bark, P(0, side > 0 ? 1.3 : 0, 0), P(c * 0.5, h * 0.48, c), 0.31); wood(trunks, bark, P(c * 0.5, h * 0.48, c), P(c, h * 0.82, c * 1.6), 0.2);
        for (const s of [-1, 1]) wood(trunks, bark, P(c * 0.5, h * 0.48, c), P(c + s * 2, h * 0.78, c + s * 0.9), 0.14);
        const r = kind === 'dry' ? 2.3 : 2.7; puff(c, h, c * 1.6, r, 0, 0.95); puff(c + 2, h * 0.83, c + 1, r * 0.86, 1); puff(c - 2, h * 0.81, c - 1, r * 0.88, 2); puff(c + 0.4, h * 0.79, c - 2, r * 0.8, 3); puff(c - 0.4, h * 0.76, c + 2.1, r * 0.8, 4);
        if (kind === 'tall') fall(c + 0.3, h * 0.78, c, 2.4, 2.2, 1);
        solid.add(g, u, v, 0.6, 0.6);
      }
    }
    for (const m of [leaves, hang, trunks]) { m.finish(); m.castShadow = !low || m === trunks; m.receiveShadow = true; group.add(m); }
    scene.add(group); groups.push([...g.point(b * 75 + 37, ROAD), group]);
  }
  // ---- Street furniture, in the same 75 m blocks as the trees.
  const yellow = '#dca52e', hostelWall = ROAD - 8.14;
  for (let b = 0; b < 9; b++) {
    const lo = -25 + b * 75, f = { ...g, x: g.point(lo + 37, ROAD)[0], z: g.point(lo + 37, ROAD)[1] }, s = site(scene, { ...g, x: f.x, z: f.z, point: g.point, uv: g.uv }, 260, { box: 1500, rod: 260, ball: 420, soft: 40 });
    masonry(s.packs.box.material, { brick: false }); s.at(0, 0);
    for (let u = lo; u < lo + 75; u += 1) {
      const n = Math.round(u), L = shift(u) - 13.7;
      if (n % 37 === 12 && u < 640) {
        // Lamp post on a whitewashed block, with a curved arm over the road.
        s.box('#eeeae0', u, 0.42, L, 0.82, 0.84, 0.82); s.rod('#8d9698', u, 4.2, L, 0.16, 7.6, 0.16); s.link('#8d9698', [u, 7.9, L], [u, 8.9, L + 0.7], 0.11, s.rod); s.link('#8d9698', [u, 8.9, L + 0.7], [u, 9.25, L + 2.1], 0.1, s.rod); s.box('#d5dada', u, 9.25, L + 2.5, 0.26, 0.13, 0.8); solid.add(g, u, L, 0.84, 0.84);
        if (n % 74 === 12) { s.box('#e9e7de', u + 0.06, 2.6, L + 0.14, 0.04, 1.5, 1.1); s.box('#5f8d3a', u + 0.085, 2.25, L + 0.14, 0.02, 0.5, 1.04); s.box('#8b4a3a', u + 0.085, 2.95, L + 0.14, 0.02, 0.55, 1.04); }
      }
      if (n % 11 === 4 && clear(u, -15.4)) { s.at(u, -15.3 + 0.5 * Math.sin(n)); for (let j = 0; j < 11; j++) { const a = j * 2.4; s.box(j % 2 ? '#4b7a45' : '#6b9455', 0.42 * Math.sin(a), 0.5 + 0.06 * (j % 3), 0.42 * Math.cos(a), 0.2, 0.02, 0.95, -0.6 - 0.14 * (j % 3), a); } s.at(0, 0); }
      if (n % 9 === 2 && clear(u, -15.9)) for (let j = 0; j < 4; j++) s.ball(j % 2 ? '#3d6431' : '#56803f', u + j * 0.7, 0.42, -15.8 + 0.1 * (j % 2), 0.95, 0.84, 0.8);
    }
    sites.push(s.done());
  }
  // Painted speed humps.
  {
    const s = site(scene, g, 9000, { box: 260 }); s.at(0, 0);
    for (const u of [98, 236, 342]) for (let j = 0; j < 12; j++) { const v = ROAD + shift(u) - 2.75 + j * 0.5; s.box(j % 2 ? '#eeeadd' : yellow, u, 0.062, v, 0.9, 0.05, 0.5); for (const k of [-1, 1]) s.box(j % 2 ? '#dcd8ca' : '#c9952a', u + k * 0.68, 0.05, v, 0.48, 0.03, 0.5, 0, 0, -k * 0.09); }
    sites.push(s.done());
  }
  // Lattice power masts on the field side.
  {
    const s = site(scene, g, 9000, { box: 420, rod: 420 }), masts = [-12, 82, 176, 270, 364, 458, 552], V = 1.4; s.at(0, 0);
    for (const [i, u] of masts.entries()) {
      s.box('#8f8c84', u, 0.3, V, 1.2, 0.6, 1.2); solid.add(g, u, V, 1.2, 1.2);
      const w = (y) => 0.48 - y * 0.02, c = '#5f676b'; for (const a of [-1, 1]) for (const d of [-1, 1]) s.link(c, [u + a * 0.48, 0.5, V + d * 0.48], [u + a * 0.22, 13, V + d * 0.22], 0.075, s.rod);
      for (let y = 0.6, n = 0; y < 12.6; y += 1.1, n++) for (const d of [-1, 1]) { const k = n % 2 ? 1 : -1; s.link(c, [u - k * w(y), y, V + d * w(y)], [u + k * w(y + 1.1), y + 1.1, V + d * w(y)], 0.04, s.rod); s.link(c, [u + d * w(y), y, V - k * w(y)], [u + d * w(y), y + 1.1, V + k * w(y)], 0.04, s.rod); }
      s.box(c, u, 12.7, V, 0.1, 0.1, 2.6); if (i) for (const d of [-1.2, 0, 1.2]) s.box('#2b2f33', u - 47, 12.5, V + d, 94, 0.045, 0.045);
    }
    sites.push(s.done());
  }
  // ---- Zone 3 signs for the boys' hostels
  const board = (arrow, names) => canvas(1024, 720, (c) => {
    const plate = (y, h) => { c.fillStyle = '#d9dee2'; c.beginPath(); c.roundRect(4, y, 1016, h, 26); c.fill(); c.fillStyle = '#123f9a'; c.beginPath(); c.roundRect(20, y + 15, 984, h - 30, 16); c.fill(); };
    plate(4, 352); plate(364, 352); c.fillStyle = '#f4f6f8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 116px Arial'; c.fillText('Boys', 500, 112); c.fillText('Hostels', 500, 246);
    c.save(); c.translate(arrow > 0 ? 912 : 112, 180); c.scale(arrow, 1); c.lineWidth = 30; c.lineCap = 'round'; c.strokeStyle = '#f4f6f8'; c.beginPath(); c.moveTo(-58, 0); c.lineTo(46, 0); c.moveTo(4, -46); c.lineTo(52, 0); c.lineTo(4, 46); c.stroke(); c.restore();
    c.save(); c.translate(arrow > 0 ? 84 : 940, 82); c.lineWidth = 5; c.strokeStyle = '#f4f6f8'; c.beginPath(); c.roundRect(-44, -44, 88, 88, 14); c.stroke(); c.font = 'bold 16px Arial'; c.fillText('ZONE', 0, -28); c.font = 'bold 58px Arial'; c.fillText('3', 0, 12); c.restore();
    c.textAlign = 'left'; c.font = 'bold 47px Arial'; names.forEach((n, i) => { c.beginPath(); c.arc(56, 428 + i * 76, 13, 0, 7); c.fill(); c.fillText(n, 84, 430 + i * 76, 900); });
  });
  {
    const s = site(scene, g, 9000, { rod: 20, box: 20 });
    for (const [u, v, turn, arrow, names] of [
      [255, -2.9, Math.PI / 2, 1, ['Allama Iqbal Hall # 3', 'Molana Muhammad Ali Johar Hall # 4', 'Aurangzab Alamgir Hall # 7', 'Sultan Tipu Hall # 8']],
      [297, -13.7, -Math.PI / 2, -1, ['Molana Muhammad Ali Johar Hall # 4', 'Sultan Tipu Hall # 8', 'Liaqat Ali Khan Hall # 9', 'Salahuddin Ayubi Hall # 11']],
    ]) {
      s.at(u, v, turn); for (const k of [-0.62, 0.62]) s.rod('#7f888c', k, 1.45, -0.06, 0.09, 2.9, 0.09); s.box('#9aa2a6', 0, 2.55, -0.03, 2.3, 1.56, 0.03); s.at(0, 0);
      const m = new T.Mesh(new T.PlaneGeometry(2.36, 1.66), new T.MeshBasicMaterial({ map: board(arrow, names), transparent: true })), [x, z] = g.point(u + 0.02 * Math.sin(turn), v); m.position.set(x, 2.55, z); m.rotation.y = g.angle + turn; s.group.add(m); solid.add(g, u, v, 0.2, 1.5);
    }
    sites.push(s.done());
  }
  // ---- The gate: painted brick, spear-topped railings and plain black bars.
  {
    const f = frame(local, hostelGate.east, hostelGate.north, hostelGate.nx, hostelGate.ny), s = site(scene, f, 240, { box: 900, rod: 420, ball: 420, soft: 140, shade: 10 }), iron = '#1b1e22';
    masonry(s.packs.box.material); s.at(0, 0);
    const spear = (a, b, y, v = 0) => { s.box(iron, (a + b) / 2, y + 0.12, v, b - a, 0.05, 0.05); s.box(iron, (a + b) / 2, y + 0.5, v, b - a, 0.04, 0.04); for (let u = a + 0.07; u < b; u += 0.17) { s.box(iron, u, y + 0.36, v, 0.026, 0.72, 0.026); s.box(iron, u, y + 0.76, v, 0.05, 0.09, 0.03, 0, 0, 0.785); } };
    const wall = (a, b, c) => { s.box(c, (a + b) / 2, 1.22, 0, b - a, 2.44, 0.36); s.box('#a69d8f', (a + b) / 2, 2.52, 0, b - a + 0.1, 0.16, 0.5); spear(a, b, 2.6); solid.add(f, (a + b) / 2, 0, b - a, 0.4); };
    wall(-13.6, -4.9, '#96453f'); wall(4.75, 13.6, '#a5765c');
    s.box('#8f8a80', -3.62, 1.35, 0, 0.3, 2.7, 0.3); solid.add(f, -3.62, 0, 0.3, 0.3); s.box('#8f8a80', 4.66, 1.35, 0, 0.16, 2.7, 0.2);
    const leaf = (u, v, turn, w) => { s.at(u, v, turn); for (const y of [0.12, 1.25, 2.3]) s.box(iron, w / 2, y, 0, w, 0.06, 0.05); for (let j = 0; j <= Math.round(w / 0.15); j++) s.box(iron, Math.min(w, j * 0.15), 1.32, 0, 0.03, 2.5, 0.03); s.at(0, 0); };
    leaf(-4.88, 0, 0, 1.14); solid.add(f, -4.3, 0, 1.2, 0.2); leaf(-3.5, -0.05, 1.45, 4); leaf(4.58, -0.05, Math.PI - 1.45, 4); solid.add(f, -3.3, -2.05, 0.3, 4); solid.add(f, 4.35, -2.05, 0.3, 4);
    // Notice on the red wall.
    s.box('#f2c83a', -5.75, 1.62, 0.2, 0.6, 0.78, 0.02); s.box('#1d3f86', -5.75, 1.9, 0.212, 0.56, 0.18, 0.01); s.box('#1d3f86', -5.75, 1.3, 0.212, 0.56, 0.1, 0.01);
    // Clipped hedges either side of the mouth of the lane.
    for (const [a, b, v] of [[-12.6, -5.6, 3.3], [5.7, 12, 3.1]]) { for (let u = a; u < b; u += 0.5) for (const k of [0, 1]) s.ball(['#4c7a38', '#5f9245', '#3e6a32'][Math.abs(Math.round(u * 2 + k)) % 3], u, 0.42, v + k * 0.5, 0.78, 0.85, 0.75); solid.add(f, (a + b) / 2, v + 0.25, b - a, 1.1); }
    for (const [u, v, h] of [[-11.4, 1.6, 1.2], [9.4, 1.5, 1.7], [11.6, 1.6, 1.9]]) for (let j = 0; j < 4; j++) s.ball(j % 2 ? '#4c7a38' : '#6b9845', u + 0.2 * Math.sin(j * 2), h * 0.55 + j * 0.15, v, 1, h * 0.7, 0.9);
    // Guard's chair beneath a red sheet, and a parked motorcycle.
    s.box('#b5382f', 6.1, 1.35, 0.55, 1.7, 0.03, 2.1, 0, 0, -0.95); s.box('#b5382f', 6.55, 0.9, 0.62, 1.2, 0.03, 1.9, 0, 0, -1.3); s.box('#8c2a24', 5.35, 0.42, 1.05, 0.44, 0.06, 0.44); s.box('#8c2a24', 5.35, 0.75, 0.84, 0.44, 0.55, 0.05); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) s.box('#8c2a24', 5.35 + a, 0.2, 1.05 + b, 0.04, 0.4, 0.04); solid.add(f, 6.3, 0.6, 1.4, 1.3);
    s.at(8, 1.5, -1.25, 0.03); motorbike(s, '#a62a2a'); s.at(0, 0); solid.add(f, 8, 1.5, 1.9, 0.8);
    crowd.push({ f, u: 5.35, v: 1.06, turn: Math.PI, id: 33, mode: 'sit', y: -0.02 }, { f, u: 1.9, v: 2.6, turn: 0.2, id: man(20), mode: 'stand' }, { f, u: -2, v: 5.2, turn: 0.3, id: man(44), mode: 'stand' });
    keepOut.push([f, 14, 6]); sites.push(s.done());
  }
  void hostelWall; void bikes; void worldTexture;
  return { stream(x, z) { for (const [a, b, m] of groups) m.visible = Math.hypot(a - x, b - z) < (low ? 150 : 430); } };
}
