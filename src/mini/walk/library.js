import * as T from 'three';
import { doorway } from '../academic';
import { frame, site } from './sites';
import { student } from './models';
import { masonry } from './surfaces';

// PU Main Library, ground floor. The hall sits inside the mapped footprint,
// behind the north-west portico. Furniture and room sizes are illustrative.
const DEPTH = 34, HALF = 13.2, LOBBY = 10.1, NECK = 3.15;
export const library = { name: 'PU Main Library', open: 0, granted: 0, scan: '', ready: false };
const solid = [];
export function prepareLibrary(data, local) {
  const { east, north, nx, ny } = doorway(data.buildings[1380].r, 16, 0.5);
  Object.assign(library, frame(local, east, north, nx, ny), { open: 0, granted: 0, scan: '', ready: true });
  solid.length = 0;
}
export function libraryAt(x, z) {
  if (!library.ready) return;
  const [u, v] = library.uv(x, z);
  if (v > 0.3 || v < -DEPTH) return;
  if (Math.abs(u) < (v > -LOBBY ? NECK : HALF)) return library;
}
export function libraryBlocked(x, z, cam) {
  const [u, v] = library.uv(x, z), pad = cam ? 0.12 : 0.3;
  if (Math.abs(u) > (v > -LOBBY - 0.1 ? NECK : HALF) - pad || v < -DEPTH + pad) return true;
  if (v > -1.35 && Math.abs(u) > 1.62 - (cam ? 0 : 0.2)) return true;
  if (cam) return false;
  // Glass doors stay shut until a card is read. They always open from inside.
  if (library.open < 0.75 && v > -1.25 && v < -0.65) return true;
  return solid.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + 0.26 && Math.abs(v - b) < d / 2 + 0.26);
}
// '' away from the door, otherwise the state of the card reader.
export function door(x, z, dt) {
  if (!library.ready) return '';
  const [u, v] = library.uv(x, z), at = Math.abs(u) < 3 && v > -3.4 && v < 6.5;
  library.granted = Math.max(0, library.granted - dt);
  if (library.reading > 0) {
    library.reading -= dt;
    if (library.reading <= 0) library.granted = 9;
  }
  if (at && v < -0.95) library.granted = Math.max(library.granted, 1.2);
  const want = library.granted > 0 || (library.open > 0.2 && Math.abs(u) < 1.7 && Math.abs(v + 0.95) < 0.9);
  library.open = Math.min(1, Math.max(0, library.open + dt * (want ? 1.9 : -1.3)));
  return (library.scan = !at || v < -1.2 ? '' : library.reading > 0 ? 'reading' : library.granted > 0 ? 'open' : 'ready');
}
export function scanCard() {
  if (library.scan === 'ready') library.reading = 0.9;
}

export function fitLibrary(scene) {
  const s = site(scene, library, 62, { box: 7000, rod: 900, soft: 420, ball: 120 });
  const { box, rod, soft, ball, at, sign } = s;
  masonry(s.packs.box.material, { brick: false });
  const oak = '#9a6a41', dark = '#5b3d29', cream = '#ece5d5', steel = '#59636a', teal = '#2f5f5c';
  const readers = [], covers = ['#7d3a34', '#2f4a63', '#b98f4a', '#4b6a55', '#d6cbb2', '#5d4a69', '#35373f', '#a8603f'];
  at(0, 0);
  // Floors, ceilings and walls.
  box('#cfc6b4', 0, 0.03, -LOBBY / 2, 2 * NECK, 0.09, LOBBY);
  box('#c3b9a5', 0, 0.03, -(DEPTH + LOBBY) / 2, 2 * HALF, 0.09, DEPTH - LOBBY);
  for (let u = -HALF + 1.2; u < HALF; u += 1.2) box('#a79d8a', u, 0.077, -(DEPTH + LOBBY) / 2, 0.012, 0.004, DEPTH - LOBBY);
  for (let v = 0.6; v < DEPTH; v += 1.2) box('#a79d8a', 0, 0.077, -v, v > LOBBY ? 2 * HALF : 2 * NECK, 0.004, 0.012);
  box('#f1eee4', 0, 4.6, -LOBBY / 2, 2 * NECK, 0.14, LOBBY);
  box('#f1eee4', 0, 4.6, -(DEPTH + LOBBY) / 2, 2 * HALF, 0.14, DEPTH - LOBBY);
  for (const k of [-1, 1]) {
    box(cream, k * NECK, 2.3, -LOBBY / 2, 0.16, 4.6, LOBBY);
    box(cream, k * (HALF + NECK) / 2, 2.3, -LOBBY, HALF - NECK, 4.6, 0.16);
    box(cream, k * HALF, 2.3, -(DEPTH + LOBBY) / 2, 0.16, 4.6, DEPTH - LOBBY);
    box(dark, k * (HALF - 0.1), 0.16, -(DEPTH + LOBBY) / 2, 0.06, 0.2, DEPTH - LOBBY);
    box(cream, k * 2.4, 2.3, -0.16, 1.55, 4.6, 0.16);
  }
  box(cream, 0, 3.95, -0.16, 3.4, 1.4, 0.16);
  box(cream, 0, 2.3, -DEPTH, 2 * HALF, 4.6, 0.16);
  // Concrete columns, ceiling lights and fans.
  for (const u of [-6.6, 6.6]) for (const v of [-14, -21, -28]) {
    box('#ddd5c3', u, 2.3, v, 0.5, 4.6, 0.5);
    box(teal, u, 0.55, v, 0.54, 1.1, 0.54);
    solid.push([u, v, 0.5, 0.5]);
  }
  for (const v of [-2.6, -6.4]) { box('#fffdf2', 0, 4.5, v, 1.3, 0.06, 0.3); }
  for (const u of [-10, -3.3, 3.3, 10]) for (let v = -12; v > -33; v -= 4.6) {
    box('#c9ccca', u, 4.49, v, 1.5, 0.08, 0.36); box('#fffdf0', u, 4.44, v, 1.38, 0.03, 0.26);
    rod('#d9d8d2', u, 4.2, v - 2.2, 0.03, 0.66, 0.03); rod('#efede6', u, 3.87, v - 2.2, 0.24, 0.12, 0.24);
    for (let b = 0; b < 3; b++) box('#e7e4db', u + 0.4 * Math.sin(b * 2.094), 3.87, v - 2.2 + 0.4 * Math.cos(b * 2.094), 0.13, 0.015, 0.72, 0, b * 2.094);
  }
  // Entrance: fixed glass, card readers, security gates and the guard's desk.
  box('#4c5459', 0, 3.2, -0.95, 3.5, 0.1, 0.12);
  for (const k of [-1, 1]) {
    box('#4c5459', k * 1.68, 1.6, -0.95, 0.09, 3.2, 0.12);
    box(steel, k * 1.95, 0.62, 0.62, 0.15, 1.16, 0.15);
    box('#15191c', k * 1.95, 1.27, 0.66, 0.2, 0.28, 0.1, -0.35);
    box(k > 0 ? '#3ccf74' : '#3b8fd0', k * 1.95, 1.3, 0.72, 0.13, 0.05, 0.02, -0.35);
    box('#dfe3e1', k * 1.02, 0.78, -3.2, 0.08, 1.5, 0.62);
    box('#4b86b5', k * 1.02, 1.2, -3.2, 0.09, 0.3, 0.4);
    solid.push([k * 1.02, -3.2, 0.1, 0.62]);
  }
  sign('SCAN STUDENT CARD', 1.95, 1.64, 0.63, 0.95, 0.2, 0, { bg: '#143a5f' });
  sign('SCAN STUDENT CARD', -1.95, 1.64, 0.63, 0.95, 0.2, 0, { bg: '#143a5f' });
  sign('SILENCE PLEASE', 0, 3.72, -LOBBY + 0.1, 3.6, 0.42, 0, { bg: '#1f4f4b' });
  for (const k of [-1, 1]) {
    box(oak, k * 2.98, 1.9, -6.2, 0.09, 1.3, 2.6);
    for (let j = 0; j < 8; j++) box(['#f4f0e2', '#dce7ec', '#f3e1b9'][j % 3], k * 2.92, 2.2 - 0.6 * (j % 2), -5.3 - 0.58 * Math.floor(j / 2), 0.02, 0.46, 0.36);
  }
  box(oak, 2.35, 0.55, -4.9, 1.1, 1.0, 0.6); box(dark, 2.35, 1.07, -4.9, 1.2, 0.05, 0.7);
  box('#f3efe2', 2.25, 1.11, -4.85, 0.4, 0.03, 0.3);
  solid.push([2.35, -4.9, 1.2, 0.7]);
  readers.push([2.35, -5.6, Math.PI, 31, 'guard']);
  // Issue counter with staff, on the right of the hall.
  const C = 9.3;
  box(oak, C, 0.56, -12.6, 6.6, 1.04, 0.7); box(dark, C, 1.1, -12.6, 6.8, 0.06, 0.86);
  for (let j = 0; j < 11; j++) box('#b98758', C - 3 + j * 0.6, 0.56, -12.96, 0.5, 0.86, 0.03);
  solid.push([C, -12.6, 6.7, 0.8]);
  sign('CIRCULATION DESK', C, 3.3, -10.3, 4.4, 0.5, Math.PI, { bg: '#1f4f4b' });
  for (const [j, u] of [C - 2.1, C, C + 2.1].entries()) {
    box('#22272b', u + 0.45, 1.36, -12.5, 0.5, 0.32, 0.03, 0.12); rod('#22272b', u + 0.45, 1.17, -12.5, 0.05, 0.14, 0.05);
    box('#7fb0c4', u + 0.45, 1.36, -12.48, 0.45, 0.27, 0.012, 0.12);
    for (let b = 0; b < 4; b++) box(covers[(b + j * 3) % 8], u - 0.5, 1.15 + b * 0.045, -12.6, 0.3, 0.04, 0.22, 0, b * 0.2);
    readers.push([u, -11.75, 0, 40 + j * 3, 'staff']);
  }
  readers.push([C - 1.9, -13.75, Math.PI, 12, 'stand'], [C + 1.1, -13.8, Math.PI, 18, 'stand']);
  // Catalogue computers on the left.
  for (let j = 0; j < 4; j++) {
    const u = -5 - j * 1.95;
    table(u, -11.6, 1.7, 0.7, true);
    box('#20262b', u, 1.16, -11.76, 0.54, 0.34, 0.035); box('#86b7c9', u, 1.16, -11.74, 0.49, 0.29, 0.012);
    rod('#20262b', u, 0.94, -11.76, 0.05, 0.14, 0.05); box('#c9ccc9', u, 0.845, -11.46, 0.42, 0.02, 0.14);
    if (j !== 2) { chair(u, -10.85, 0); readers.push([u, -10.9, 0, 50 + j, 'type']); }
  }
  sign('CATALOGUE', -7.9, 3.2, -10.3, 3, 0.42, Math.PI, { bg: '#1f4f4b' });
  function table(u, v, w, d, plain) {
    box(oak, u, 0.79, v, w, 0.055, d);
    box(dark, u, 0.72, v, w - 0.1, 0.08, d - 0.1);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(dark, u + a * (w / 2 - 0.08), 0.4, v + b * (d / 2 - 0.08), 0.07, 0.72, 0.07);
    solid.push([u, v, w, d]);
    if (!plain) { box('#3f4b50', u, 1.06, v, w - 0.3, 0.05, 0.16); for (const a of [-1, 0, 1]) rod('#3f4b50', u + a * w * 0.3, 0.93, v, 0.03, 0.24, 0.03); box('#fff6d8', u, 1.03, v, w - 0.4, 0.02, 0.12); }
  }
  function chair(u, v, turn) {
    at(u, v, turn);
    soft('#6b4a33', 0, 0.45, 0.02, 0.44, 0.05, 0.42);
    soft('#6b4a33', 0, 0.78, 0.22, 0.42, 0.32, 0.04);
    for (const a of [-1, 1]) { rod(dark, a * 0.18, 0.22, -0.15, 0.035, 0.44, 0.035); rod(dark, a * 0.18, 0.46, 0.21, 0.035, 0.92, 0.035); }
    at(0, 0);
  }
  // Six long reading tables. Most seats are taken, some are empty.
  let id = 2;
  for (const u of [-9.9, -3.3, 3.3]) for (const v of [-16.4, -20.6]) {
    table(u, v, 4.4, 1.25);
    for (const a of [-1.5, 0, 1.5]) for (const b of [-1, 1]) {
      id++;
      const V = v + b * 0.98, turn = b > 0 ? 0 : Math.PI;
      chair(u + a, V, turn);
      solid.push([u + a, V, 0.5, 0.5]);
      if (id % 5 === 0) continue;
      const laptop = id % 4 === 1;
      readers.push([u + a, V - b * 0.04, turn, id, laptop ? 'type' : 'read']);
      at(u + a, v + b * 0.42, turn);
      if (laptop) { box('#7b848a', 0, 0.83, 0.02, 0.36, 0.018, 0.25); box('#50585d', 0, 0.94, -0.12, 0.36, 0.23, 0.014, -0.2); box('#9cc3d2', 0, 0.94, -0.11, 0.33, 0.2, 0.006, -0.2); }
      else for (const k of [-1, 1]) { box('#f4eedd', k * 0.11, 0.835, 0.02, 0.21, 0.02, 0.28, 0, 0, k * 0.07); for (let q = 0; q < 6; q++) box('#8b8a86', k * 0.11, 0.848, -0.08 + q * 0.038, 0.16, 0.003, 0.007); }
      for (let q = 0; q < id % 4; q++) box(covers[(id + q) % 8], 0.34, 0.835 + q * 0.035, -0.06, 0.17, 0.033, 0.24, 0, q * 0.2);
      if (id % 3 === 0) rod('#4f8fa0', -0.33, 0.92, -0.05, 0.065, 0.21, 0.065);
      at(0, 0);
    }
  }
  // Journal corner: sofas beside the counter.
  for (const v of [-17.2, -20.4]) { soft('#566a5f', 10.9, 0.3, v, 0.9, 0.36, 2.3); soft('#566a5f', 11.35, 0.68, v, 0.24, 0.62, 2.3); solid.push([11, v, 1.1, 2.3]); for (const k of [-0.6, 0.6]) readers.push([10.72, v + k, Math.PI / 2, 60 + k * 5 + v | 0, 'sit']); }
  box(oak, 9.2, 0.38, -18.8, 0.7, 0.05, 1.3); box(dark, 9.2, 0.2, -18.8, 0.5, 0.34, 1); solid.push([9.2, -18.8, 0.7, 1.3]);
  // Book stacks: double sided, five shelves, every spine modelled at a glance.
  function stack(u, v, len, turn) {
    at(u, v, turn);
    box(dark, 0, 1.12, 0, len, 2.24, 0.05);
    for (const k of [-1, 0, 1]) box(steel, k * len / 2, 1.14, 0, 0.05, 2.3, 0.62);
    for (let y = 0; y < 6; y++) box(oak, 0, 0.14 + y * 0.42, 0, len, 0.035, 0.6);
    for (let y = 0; y < 5; y++) for (const k of [-1, 1]) for (let q = 0, a = -len / 2 + 0.1; a < len / 2 - 0.14; q++) {
      const w = 0.09 + 0.1 * Math.abs(Math.sin(q * 5.3 + y * 3 + u)), h = 0.25 + 0.08 * Math.abs(Math.sin(q * 2.7 + y + v));
      if ((q + y * 3) % 17 !== 5) box(covers[(q * 5 + y * 3 + (k > 0 ? 2 : 0)) % 8], a + w / 2, 0.16 + y * 0.42 + h / 2, k * 0.16, w * 0.92, h, 0.22);
      a += w;
    }
    at(0, 0);
    solid.push(turn ? [u, v, 0.66, len] : [u, v, len, 0.66]);
  }
  for (const v of [-25.6, -27.9, -30.2]) for (const u of [-9.2, -2.9, 3.4, 9.7]) stack(u, v, 4.6, 0);
  ['Geography', 'History', 'Physics', 'Literature'].forEach((t, i) => sign(t, [-9.2, -2.9, 3.4, 9.7][i], 2.62, -25.25, 1.7, 0.3, 0, { bg: '#1f4f4b' }));
  // Staff shelving returns from a trolley, readers browsing.
  box(steel, -6, 0.62, -24.3, 0.9, 0.04, 0.45); box(steel, -6, 0.32, -24.3, 0.9, 0.04, 0.45);
  for (let j = 0; j < 8; j++) box(covers[j], -6.35 + j * 0.1, 0.78, -24.3, 0.08, 0.28, 0.2);
  solid.push([-6, -24.3, 0.9, 0.5]);
  readers.push([-7.6, -24.75, 0, 44, 'shelve'], [2.6, -27.05, 0, 9, 'stand'], [-3.4, -29.35, 0, 26, 'shelve'], [9.2, -29.3, 0, 35, 'stand']);
  // Daylight from the inner courtyard at the back.
  for (const u of [-10, -5, 0, 5, 10]) {
    box('#eef6f8', u, 2.5, -DEPTH + 0.12, 3.2, 2.7, 0.04);
    for (const k of [-1.6, 0, 1.6]) box('#6c6a62', u + k, 2.5, -DEPTH + 0.17, 0.08, 2.8, 0.08);
    for (const y of [1.15, 2.9, 3.85]) box('#6c6a62', u, y, -DEPTH + 0.17, 3.28, 0.08, 0.08);
  }
  for (const u of [-12.5, 12.5]) { rod('#9c5a3e', u, 0.3, -10.8, 0.5, 0.5, 0.5); ball('#4d6f3c', u, 1, -10.8, 0.9, 1, 0.9); }
  s.done();
  for (const v of [-5, -15, -25]) {
    const lamp = new T.PointLight('#fff1d8', v === -5 ? 14 : 42, v === -5 ? 12 : 21, 1.5), [x, z] = library.point(0, v);
    lamp.position.set(x, 3.9, z);
    s.group.add(lamp);
  }
  // Two sliding leaves.
  const glass = new T.MeshPhongMaterial({ color: '#b9d6dc', transparent: true, opacity: 0.34, shininess: 120, specular: 0xffffff });
  const leaves = [-1, 1].map((k) => {
    const g = new T.Group(), pane = new T.Mesh(new T.BoxGeometry(1.6, 3.1, 0.04), glass);
    const rail = new T.MeshLambertMaterial({ color: '#4c5459' });
    g.add(pane);
    for (const [x, y, w, h] of [[-0.78, 0, 0.06, 3.1], [0.78, 0, 0.06, 3.1], [0, 1.52, 1.6, 0.07], [0, -1.5, 1.6, 0.12], [0, -0.35, 1.6, 0.05]]) {
      const b = new T.Mesh(new T.BoxGeometry(w, h, 0.07), rail); b.position.set(x, y, 0); g.add(b);
    }
    s.group.add(g);
    return { g, k };
  });
  return {
    draw(p, t, x, z) {
      if (!s.near(x, z)) return;
      for (const { g, k } of leaves) {
        const [a, b] = library.point(k * (0.82 + 1.5 * library.open), -0.95 + (library.open > 0 ? 0.06 : 0));
        g.position.set(a, 1.62, b); g.rotation.y = library.angle;
      }
      const indoors = !!libraryAt(x, z);
      if (!indoors && Math.hypot(library.x - x, library.z - z) > 20) return;
      // Through the glass a third of the seats is enough.
      for (const [n, [u, v, turn, i, mode]] of readers.entries()) {
        if (!indoors && n % 3) continue;
        p.place(...library.point(u, v), library.angle + turn, 0.075);
        student(p, i, t * (mode === 'type' ? 6 : 1.5) + i, 0, mode);
      }
    },
  };
}
