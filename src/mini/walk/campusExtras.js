import * as T from 'three';
import { Pieces } from '../students';
import { footprint, gateOffset } from '../survey';
import { doorway } from '../academic';
import { HALF } from '../engine';
import { frame, colliders, site } from './sites';
import { student, motorbike, vehicle } from './models';
import { man } from './person';
import { masonry, crown, leafTexture } from './surfaces';
import { prepareLibrary, fitLibrary } from './library';
import { sportsGrounds } from './sports';
import { facades, palms } from './facades';
import { corridors as walkways, corridorGap } from './corridors';
import { precinct } from './precinct';
import { prepareLab, fitLab } from './lab';
import { quarter, posture } from './quarter';
import { hostelRoad, inBoysHalls } from './hostelRoad';
import { stc } from './stc';
import { west } from './west';
import { pool } from './pool';
import { club } from './club';
import { solidState } from './solidState';
import hostelWalls from './hostelWalls.json';
import directory from './directory.json';
import fit from '../footprints.json';
import { ironFences } from '../footprints';

const dist = (x, y, a, b, c, d) => {
  const p = c - a, q = d - b, t = Math.max(0, Math.min(1, ((x - a) * p + (y - b) * q) / (p * p + q * q || 1)));
  return Math.hypot(x - a - t * p, y - b - t * q);
};
// Places requested by the campus owner. Positions come from the mapped
// polygons, satellite views and the owner's description, in grid metres.
export function campusExtras(scene, data, local, low, { passage, tunnels, over, contains, promenades }) {
  prepareLibrary(data, local);
  prepareLab(data, local);
  const solid = colliders(), trees = [], keepOut = [], sites = [], crowd = [];
  void passage;
  const grounds = sportsGrounds(scene, local, low, solid);
  // ---- Helpers on the grid
  const segs = [];
  data.roads.forEach((e, id) => {
    if (e.t) return;
    for (let i = 0; i + 3 < e.p.length; i += 2) segs.push({ id, c: e.c, w: e.w ?? HALF[e.c], a: e.p[i], b: e.p[i + 1], u: e.p[i + 2], v: e.p[i + 3] });
  });
  const cells = new Map();
  for (const s of segs) {
    const r = 24;
    for (let i = Math.floor((Math.min(s.a, s.u) - r) / 40); i <= Math.floor((Math.max(s.a, s.u) + r) / 40); i++)
      for (let j = Math.floor((Math.min(s.b, s.v) - r) / 40); j <= Math.floor((Math.max(s.b, s.v) + r) / 40); j++) {
        const k = i + ',' + j;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(s);
      }
  }
  const around = (x, y) => cells.get(Math.floor(x / 40) + ',' + Math.floor(y / 40)) || [];
  // Smallest gap between a point and any road edge.
  const roadGap = (x, y, skip) => around(x, y).reduce((m, s) => (skip?.(s) ? m : Math.min(m, dist(x, y, s.a, s.b, s.u, s.v) - s.w)), Infinity);
  const ring = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i], r[2 * i + 1]]);
  const water = data.water.map(ring);
  const shells = data.buildings.filter((b) => !b.gone).map((b) => {
    const r = ring(b.r), xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
    return { r, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
  const inBuilding = (x, y, pad = 0) => shells.some(({ r, box: [a, b, c, d] }) => x > a - pad && x < c + pad && y > b - pad && y < d + pad && contains(r, x, y));

  // ---- Walls. Panels are batched in chunks and hidden when far away.
  const chunks = new Map();
  function chunk(x, z) {
    const k = Math.floor(x / 190) + ',' + Math.floor(z / 190);
    if (!chunks.has(k)) chunks.set(k, { x: (Math.floor(x / 190) + 0.5) * 190, z: (Math.floor(z / 190) + 0.5) * 190, parts: [], fine: [], hedge: [] });
    return chunks.get(k);
  }
  const fenced = new Set();
  const base = new T.Object3D(), dark = '#17191c';
  const mat = (x, z, a) => { base.position.set(x, 0, z); base.rotation.set(0, a, 0); base.updateMatrix(); return base.matrix.clone(); };
  function panel(p, q, style) {
    const [x, z] = local(...p), [u, v] = local(...q), l = Math.hypot(u - x, v - z), a = Math.atan2(u - x, v - z), m = mat((x + u) / 2, (z + v) / 2, a), c = chunk(x, z);
    const add = (...args) => (style === 'low' || style === 'two' ? c.fine : c.parts).push([m, ...args]);
    fenced.add(Math.round(p[0] / 4) + ',' + Math.round(p[1] / 4));
    if (style === 'boundary') {
      add('#a4583f', 0, 0.95, 0, 0.24, 1.9, l + 0.02);
      add('#d9d2c2', 0, 1.95, 0, 0.36, 0.11, l + 0.02);
      add('#a4583f', 0, 1.25, l / 2, 0.42, 2.5, 0.42);
      add('#e2dccd', 0, 2.55, l / 2, 0.54, 0.12, 0.54);
      add('#36424a', 0, 2.16, 0, 0.05, 0.05, l); add('#36424a', 0, 2.44, 0, 0.05, 0.05, l);
      for (let k = -l / 2 + 0.3; k < l / 2 - 0.2; k += 0.52) add('#36424a', 0, 2.3, k, 0.035, 0.66, 0.035);
    } else if (style === 'iron') {
      // Black iron railings with spear heads on a low concrete kerb.
      const black = '#17191c';
      add('#b9b2a4', 0, 0.17, 0, 0.3, 0.34, l + 0.02);
      add(black, 0, 1.12, l / 2, 0.11, 2.1, 0.11); add('#c9a13f', 0, 2.24, l / 2, 0.15, 0.14, 0.15);
      for (const y of [0.5, 1.72]) add(black, 0, y, 0, 0.05, 0.06, l);
      const bars = low ? 9 : 16;
      for (let k = 0; k < bars; k++) { const q = -l / 2 + ((k + 0.5) * l) / bars; add(black, 0, 1.15, q, 0.032, 1.66, 0.032); if (!low) add(black, 0, 2.02, q, 0.055, 0.12, 0.055); }
    } else if (style === 'two') {
      // Two-foot railing in front of a hedge.
      add(dark, 0, 0.34, l / 2, 0.07, 0.68, 0.07);
      for (const y of [0.14, 0.58]) add(dark, 0, y, 0, 0.035, 0.04, l);
      for (let k = 0, n = low ? 6 : 13; k < n; k++) add(dark, 0, 0.34, -l / 2 + ((k + 0.5) * l) / n, 0.022, 0.52, 0.022);
    } else if (style === 'hostel') {
      // Brick compound wall with plastered coping and a strip of wire.
      add('#a4583f', 0, 1.1, 0, 0.25, 2.2, l + 0.02); add('#e2dccd', 0, 2.25, 0, 0.38, 0.12, l + 0.02); add('#c9bda6', 0, 0.2, 0, 0.3, 0.4, l + 0.02);
      add('#a4583f', 0, 1.3, l / 2, 0.44, 2.6, 0.44); add('#e2dccd', 0, 2.65, l / 2, 0.56, 0.12, 0.56);
      for (const y of [2.42, 2.56]) add('#5b6468', 0, y, 0, 0.02, 0.02, l);
    } else if (style === 'high') {
      // Tall plastered wall between the university and Shah di Khoi.
      add('#a4583f', 0, 0.5, 0, 0.3, 1, l + 0.02); add('#cfc5b0', 0, 1.9, 0, 0.24, 1.84, l + 0.02); add('#e6dfd0', 0, 2.88, 0, 0.4, 0.14, l + 0.02); add('#bcb199', 0, 1.5, l / 2, 0.42, 3, 0.42);
      for (const y of [3.1, 3.3]) add('#4b5356', 0, y, 0, 0.02, 0.02, l); add('#4b5356', 0, 3.15, l / 2, 0.05, 0.5, 0.05);
    } else if (style === 'low') {
      // Three-foot railings in front of the institute lawns.
      add(dark, 0, 0.5, l / 2, 0.08, 1, 0.08);
      for (const y of [0.16, 0.88]) add(dark, 0, y, 0, 0.04, 0.045, l);
      for (let k = 0, n = low ? 6 : 12; k < n; k++) add(dark, 0, 0.5, -l / 2 + ((k + 0.5) * l) / n, 0.024, 0.78, 0.024);
    } else {
      // Plastered walls with a brick base beside the canal roads.
      add('#a4583f', 0, 0.4, 0, 0.26, 0.8, l + 0.02);
      add('#d4cbb8', 0, 1.35, 0, 0.2, 1.12, l + 0.02);
      add('#e6dfd0', 0, 1.96, 0, 0.34, 0.11, l + 0.02);
      add('#c3b8a2', 0, 1.06, l / 2, 0.38, 2.12, 0.38);
    }
    solid.add({ x: (x + u) / 2, z: (z + v) / 2, angle: a, point: () => [(x + u) / 2, (z + v) / 2] }, 0, 0, 0.3, l + 0.1);
  }
  const blockedByPassage = (x, z) => {
    const t = tunnels.at(x, z, 10.5);
    return (t && !t.covered) || over.at(x, z, 4.6);
  };
  function runWall(points, style, valid) {
    let last = null, open = [];
    for (const p of points) {
      const ok = p && valid(p);
      if (ok && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 9) panel(last, p, typeof style === 'function' ? style(p) : style);
      else if (ok && !last) open.push(p);
      if (!ok && last) open.push(last);
      last = ok ? p : null;
    }
    return open;
  }
  // 1. The whole campus boundary, nudged inward wherever a road covers it.
  const gatePosts = [];
  {
    const r = ring(footprint), samples = [];
    for (let i = 0; i < r.length; i++) {
      const [a, b] = r[i], [c, d] = r[(i + 1) % r.length], l = Math.hypot(c - a, d - b);
      if (l < 0.1) continue;
      const n = Math.max(1, Math.round(l / 3.6));
      for (let k = 0; k < n; k++) {
        const x = a + ((c - a) * k) / n, y = b + ((d - b) * k) / n;
        let nx = -(d - b) / l, ny = (c - a) / l;
        if (!contains(r, x + nx * 1.5, y + ny * 1.5)) [nx, ny] = [-nx, -ny];
        // Roads that run along the wall push it in. Crossing roads leave a gate.
        const along = (s) => Math.abs(((s.u - s.a) * (c - a) + (s.v - s.b) * (d - b)) / (l * Math.hypot(s.u - s.a, s.v - s.b) || 1)) < 0.8;
        let put = null;
        for (const off of [0, 1.5, 3, 5, 7, 9, 12, 15]) {
          const X = x + nx * off, Y = y + ny * off;
          if (roadGap(X, Y, along) > 1.4) { put = [X, Y]; break; }
        }
        samples.push(put);
      }
    }
    samples.push(samples[0]);
    const ends = runWall(samples, 'boundary', ([x, y]) => {
      const [a, b] = local(x, y);
      return roadGap(x, y) > 1.1 && !inBuilding(x, y, 1) && !water.some((w) => contains(w, x, y)) && !(Math.abs(a) < 21 && Math.abs(b - gateOffset) < 30) && !blockedByPassage(a, b);
    });
    gatePosts.push(...ends);
  }
  // 1b. Iron fence round the IBA ground and the lawn in front of the institute.
  const ibaSide = (x, y) => (x - 4342) * 0.765 - (y + 2223) * 0.644 < 0;
  for (const outline of ironFences) {
    const r = ring(outline), points = [];
    r.forEach(([a, b], i) => {
      const [c, d] = r[(i + 1) % r.length], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 3.3));
      for (let k = 0; k < n; k++) points.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n]);
    });
    points.push(points[0]);
    // A gateway every 90 m or so keeps the grounds open to walkers.
    runWall(points.map((p, i) => (i % 27 === 12 ? null : p)), 'iron', ([x, y]) => dist(x, y, 4116, -2209, 4139, -2233) > 7 && roadGap(x, y) > 1.3 && !inBuilding(x, y, 1));
  }
  // 1c. The rest of the IBA compound, the lawn beside Digital Media and the
  // black fence in front of Hailey College.
  const line = (points, step = 3.2) => points.slice(1).flatMap(([c, d], i) => { const [a, b] = points[i], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / step)); return Array.from({ length: n + (i === points.length - 2 ? 1 : 0) }, (_, k) => [a + ((c - a) * k) / n, b + ((d - b) * k) / n]); });
  const clearOf = ([x, y]) => { const [a, b] = local(x, y); return roadGap(x, y) > 0.9 && !inBuilding(x, y, 0.5) && !blockedByPassage(a, b); };
  runWall(line([[4287.3, -2163.8], [4292, -2167.4]]), 'iron', clearOf);
  // Left of the IBA parking: a wall, then a small gate out to the canal road.
  const wicket = [4240.6, -2217.9];
  runWall(line([[4292, -2167.4], [4193.8, -2263.9]], 2.4).map((p) => (Math.hypot(p[0] - wicket[0], p[1] - wicket[1]) < 1.9 ? null : p)), 'hostel', clearOf);
  runWall(line([[4193.8, -2263.9], [4171.5, -2286]]), 'iron', clearOf);
  runWall(line([[4321, -2131.5], [4371, -2077.2]]), 'iron', clearOf);
  runWall(line([[4273, -2105.8], [4300.5, -2079.4]]), 'iron', (p) => clearOf(p) && Math.hypot(p[0] - 4299, p[1] + 2083) > 6);
  runWall(line([[4300.6, -2139.6], [4285, -2126.5], [4274, -2114.5]]), 'iron', clearOf);
  const paint = ['#a8322b', '#1f2226', '#23508a', '#a8322b', '#3a3d42', '#1f2226', '#8d1f2b', '#c9ccce'];
  function shed(s, u, v, len, turn = 0, deep = 4) {
    s.at(u, v, turn);
    for (let k = -len / 2; k <= len / 2 + 0.01; k += len / Math.ceil(len / 4)) for (const q of [0.5 - deep / 2, deep / 2 - 0.5]) s.rod('#4b555b', k, 1.3, q, 0.09, 2.6 + (q > 0 ? 0.3 : 0), 0.09);
    s.box('#8fa0a4', 0, 2.78, 0, len + 0.8, 0.05, deep, -0.1);
    for (let k = -len / 2; k < len / 2; k += 0.5) s.box('#7d8e92', k, 2.82, 0, 0.06, 0.04, deep, -0.1);
  }
  function bikes(s, u, v, len, turn, seed) {
    const n = Math.floor(len / 0.82);
    for (let k = 0; k < n; k++) {
      if ((k * 7 + seed) % 11 === 0) continue;
      const a = u + (k - (n - 1) / 2) * 0.82 * Math.cos(turn), b = v - (k - (n - 1) / 2) * 0.82 * Math.sin(turn);
      s.at(a, b, turn + 0.05 * Math.sin(k * 5 + seed));
      motorbike(s, paint[(k * 3 + seed) % 8]);
    }
    if (turn) solid.add(s.f, u, v, 2, len); else solid.add(s.f, u, v, len, 2);
  }
  const [ox, oz] = local(0, 0), [ex, ez] = local(1, 0), [nx, nz] = local(0, 1), toGrid = (x, z) => [(x - ox) * (ex - ox) + (z - oz) * (ez - oz), (x - ox) * (nx - ox) + (z - oz) * (nz - oz)];
  let more = { rise: () => 0 };
  // 1d. Tuff-tile footpaths a foot above the road, and low black railings in
  // front of each institute's ground.
  const tiles = new Map(), views = directory.filter((d) => d.view && d.point).map((d) => [...d.view, ...d.point]);
  const tileKey = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4);
  const gateways = [[4109.5, -1964.5, 5], [4078, -1934, 5]];
  function footway(id, sides, style, rise = 0.27) {
    const e = data.roads[id], w = e.w ?? HALF[e.c];
    for (let i = 0; i + 3 < e.p.length; i += 2) {
      const [a, b, c, d] = e.p.slice(i, i + 4), l = Math.hypot(c - a, d - b), dx = (c - a) / l, dy = (d - b) / l, other = (s) => s.id === id && Math.abs(s.a - a) + Math.abs(s.b - b) < 0.01;
      for (const side of sides) {
        const at = (t, off) => [a + dx * t - dy * off * side, b + dy * t + dx * off * side], fence = [], n = Math.round(l / 1.2);
        for (let k = 0; k < n; k++) {
          const p = at(((k + 0.5) * l) / n, w + 1.28), [x, z] = local(...p);
          if (roadGap(...p, other) < 1.5 || inBuilding(...p, 1) || tunnels.at(x, z, 8) || over.at(x, z, 5)) continue;
          const [u, v] = local(p[0] + dx, p[1] + dy), m = mat(x, z, Math.atan2(u - x, v - z)), len = l / n, ch = chunk(x, z);
          ch.parts.push([m, k % 2 ? '#8f5f4e' : '#876a5c', 0, rise * 0.55, 0, 1.76, rise * 1.1, len]);
          for (const q of [-1, 1]) ch.parts.push([m, k % 4 < 2 ? '#e9e6da' : '#2b2d2f', q * 0.94, rise * 0.6, 0, 0.14, rise * 1.2, len]);
          if (!low) for (const q of [-0.44, 0, 0.44]) ch.parts.push([m, '#8a7f73', q, rise * 1.1 + 0.012, 0, 0.025, 0.004, len]);
          const key = tileKey(x, z); if (!tiles.has(key)) tiles.set(key, []); tiles.get(key).push([x, z, u - x, v - z, len, rise]);
        }
        for (let k = 0, m = Math.max(1, Math.round(l / 2.4)); k <= m; k++) {
          const t = (k * l) / m, p = at(t, style === 'iron' ? w + 3.4 : w + 2.85), gate = t % 34 > 15 && t % 34 < 18.5;
          fence.push(style && !gate && gateways.every(([x, y, r]) => Math.hypot(p[0] - x, p[1] - y) > r) && corridorGap(...p) > 3.6 && (style === 'iron' || views.every((q) => dist(...p, ...q) > 2.6)) ? p : null);
        }
        if (style) runWall(fence, style, (p) => roadGap(...p, other) > 1.6 && clearOf(p));
      }
    }
  }
  for (const id of [947, 948, 445, 628, 627, 626, 457, 458, 450]) footway(id, [-1, 1], 'low');
  // Hailey College stands on the west of its road.
  footway(813, [1]); footway(813, [-1], 'iron');
  // Jannat Road: black fence on both sides; on the IBIT side the tuff-tile
  // path stands a foot and a half above the road.
  const jannat = [547, 548, 549, 550, 551, 552, 553, 554];
  for (const id of jannat) { const p = data.roads[id].p, east = p.at(-2) > p[0]; footway(id, [east ? 1 : -1], 'iron', 0.45); footway(id, [east ? -1 : 1], 'iron'); }
  let fifth = { rise: () => 0 };
  const step = (x, z) => {
    let best = Math.max(more.rise(x, z), fifth.rise(x, z));
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, p, q, l, h] of tiles.get(Math.floor(x / 4) + i + ',' + (Math.floor(z / 4) + j)) || []) {
      const along = Math.abs((x - a) * p + (z - b) * q), across = Math.abs((x - a) * q - (z - b) * p);
      if (along < l / 2 + 0.06 && across < 1.2) best = Math.max(best, h * Math.min(1, (1.2 - across) / 0.3));
    }
    return best;
  };
  // 1e. Main gate fronts, Chemical Engineering, the Islamic Center, Hostel 1.
  more = quarter(scene, local, { solid, sites, crowd, keepOut, trees, bikes, low, runWall, hostel: ([x, y]) => roadGap(x, y) > 1.3 && !inBuilding(x, y, 0.5) });
  stc(scene, local, { solid, sites, crowd, keepOut, trees, promenades, low });
  fifth = west(scene, local, { solid, sites, crowd, keepOut, trees, runWall, low });
  const bath = pool(scene, local, { solid, sites, crowd, keepOut, trees, low });
  club(scene, local, { solid, sites, crowd, keepOut, trees, low });
  const physics = solidState(scene, local, { solid, sites, crowd, keepOut, trees, shed, bikes });
  const clearAt = (u, v) => { const [x, z] = grounds.point(u, v), [e, n] = toGrid(x, z); return roadGap(e, n) > 1.2 && !inBuilding(e, n, 0.6); };
  const hostels = hostelRoad(scene, local, grounds.frame, { solid, sites, crowd, keepOut, bikes, low, clear: clearAt });
  // 1e2. Every hostel stands inside its own wall, with a gate at its entrance.
  const free = (p) => { const [x, z] = local(...p); return clearOf(p) && roadGap(...p) > 1.6 && keepOut.every(([o, w, d]) => { const [u, v] = o.uv(x, z); return Math.abs(u) > w || Math.abs(v) > d; }); };
  for (const { name, ring: r, gates } of hostelWalls) {
    if (/Hostel No. 1 \(Q/.test(name)) continue; // walled in quarter.js
    const points = line(ring(r), 2.6).map((p) => (gates.some(([x, y]) => Math.hypot(p[0] - x, p[1] - y) < 3.1) ? null : p));
    runWall(points, 'hostel', free);
    for (const [x, y] of gates) { const near = points.filter((p) => p && Math.hypot(p[0] - x, p[1] - y) < 6.2 && free(p)).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y)).slice(0, 2); if (near.length === 2) gatePosts.push(...near); }
  }
  // 1e3. The wall between Shah di Khoi and the Islamic Center side.
  runWall(line([[3620.3, -2200.6], [3631.6, -2214.2], [3664.1, -2252.5], [3692.5, -2283.7], [3735.3, -2333.8], [3744.7, -2344.4], [3756.3, -2338], [3780.6, -2321.3], [3800.6, -2307.6], [3821.6, -2308.6], [3846.3, -2289.6], [3853, -2293], [3870, -2275], [3866, -2264], [3854, -2238.5], [3873, -2214.5], [3884, -2191]], 3), 'high', clearOf);
  // 1f. Left of the Gate 1 road: a two-foot railing, a hedge too dense to walk
  // through, and tall trees on both sides of the way to the offices.
  {
    const e = data.roads[353], w = HALF[e.c];
    for (let i = 0; i + 3 < e.p.length; i += 2) {
      const [a, b, c, d] = e.p.slice(i, i + 4), l = Math.hypot(c - a, d - b), dx = (c - a) / l, dy = (d - b) / l, same = (s) => s.id === 353;
      for (const k of [-1, 1]) {
        const at = (t, off) => [a + dx * t - dy * off * k, b + dy * t + dx * off * k], rail = [];
        for (let t = 0; t <= l; t += 2.4) rail.push(at(t, w + 2.45));
        runWall(rail, 'two', (p) => roadGap(...p, same) > 1.6 && clearOf(p));
        for (let t = 0.3; t < l; t += 0.62) for (const o of [3.15, 3.75]) {
          const p = at(t, w + o), [x, z] = local(...p);
          if (roadGap(...p, same) < 1.8 || inBuilding(...p, 1)) continue;
          chunk(x, z).hedge.push([x, z, t + o]);
          if (o < 3.5) solid.add({ x, z, angle: 0, point: () => [x, z] }, 0, 0, 0.9, 0.9);
        }
        for (let t = 4; t < l; t += low ? 9 : 6.6) { const p = at(t + 1.5 * k, w + 5.7), [x, z] = local(...p); if (roadGap(...p) > 2 && !inBuilding(...p, 1)) trees.push([x, z, 4.2 + 0.5 * Math.sin(t), 1500 + Math.round(t * 2 + k), 10.8 + 1.5 * Math.sin(t * 1.7)]); }
      }
    }
  }
  // 1g. A low black railing wherever the ground of a department meets a road.
  {
    const named = directory.filter((d) => d.group === 'Departments' || /Islamic|School|College|Undergrad/.test(d.name)), dept = [];
    data.buildings.forEach((b) => {
      if (b.gone || !b.r.length) return;
      const r = ring(b.r), x = r.reduce((m, p) => m + p[0], 0) / r.length, y = r.reduce((m, p) => m + p[1], 0) / r.length;
      if (b.n || named.some((d) => contains(r, ...d.point) || Math.hypot(d.point[0] - x, d.point[1] - y) < 12)) dept.push({ r, x, y, reach: Math.max(...r.map((p) => Math.hypot(p[0] - x, p[1] - y))) });
    });
    const done = new Set([947, 948, 445, 628, 627, 626, 457, 458, 450, 813, 353, ...jannat]);
    data.roads.forEach((e, id) => {
      if (e.t || e.c <= 1 || done.has(id)) return;
      const w = e.w ?? HALF[e.c];
      for (let i = 0; i + 3 < e.p.length; i += 2) {
        const [a, b, c, d] = e.p.slice(i, i + 4), l = Math.hypot(c - a, d - b);
        if (l < 5) continue;
        const dx = (c - a) / l, dy = (d - b) / l, other = (s) => s.id === id && Math.abs(s.a - a) + Math.abs(s.b - b) < 0.01;
        const forced = e.a === 'drive1' || [533, 534, 884, 885, 886].includes(id);
        const close = dept.filter((q) => dist(q.x, q.y, a, b, c, d) < q.reach + 82);
        if (!close.length && !forced) continue;
        for (const k of [-1, 1]) {
          const rail = [], m = Math.max(1, Math.round(l / 2.4));
          for (let j = 0; j <= m; j++) {
            const t = (j * l) / m, at = (off) => [a + dx * t - dy * off * k, b + dy * t + dx * off * k], p = at(w + 2.85), [x, z] = local(...p), gate = (t + 60) % 38 < 3;
            // Both roads past Electrical Engineering are railed on either side.
            let faces = ['drive1'].includes(e.a) || [533, 534, 884, 885, 886].includes(id) && a > 4655 && a < 4790;
            for (let o = w + 5; o < w + 78 && !faces; o += 4) { const q = at(o); if (roadGap(...q, other) < 0) break; faces = close.some((g) => Math.hypot(q[0] - g.x, q[1] - g.y) < g.reach && contains(g.r, ...q)); }
            const near = [-1, 0, 1].some((u) => [-1, 0, 1].some((v) => fenced.has(Math.round(p[0] / 4) + u + ',' + (Math.round(p[1] / 4) + v))) ) && !rail.some((q) => q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 12);
            rail.push(faces && !gate && !near && corridorGap(...p) > 3.6 && !keepOut.some(([o, W, D]) => { const [u, v] = o.uv(x, z); return Math.abs(u) < W - 2 && Math.abs(v) < D - 1; }) && views.every((q) => dist(...p, ...q) > 2.8) ? p : null);
          }
          runWall(rail, 'low', (p) => roadGap(...p, other) > 1.5 && clearOf(p));
        }
      }
    });
  }
  // 2. Both canal roads: walls toward the university and the hostels, with
  // close planting that screens the water from either side.
  const inner = water[0];
  const middle = [];
  for (let i = 0; i < inner.length / 2; i++) { const j = inner.length - 1 - i; middle.push([(inner[i][0] + inner[j][0]) / 2, (inner[i][1] + inner[j][1]) / 2]); }
  const canalGap = (x, y) => middle.slice(1).reduce((m, [c, d], i) => Math.min(m, dist(x, y, ...middle[i], c, d)), Infinity);
  const canal = segs.filter((s) => s.c <= 2 && canalGap((s.a + s.u) / 2, (s.b + s.v) / 2) < 34);
  const isCanal = new Set(canal);
  const plant = (x, y, r, tall) => {
    const [a, b] = local(x, y);
    if (tunnels.at(a, b, 11) || over.at(a, b, 5) || inBuilding(x, y, 1) || roadGap(x, y) < 0.55) return;
    trees.push([a, b, r, trees.length * 7 + 3, tall]);
  };
  for (const s of canal) {
    const l = Math.hypot(s.u - s.a, s.v - s.b), dx = (s.u - s.a) / l, dy = (s.v - s.b) / l;
    if (l < 2) continue;
    const mx = (s.a + s.u) / 2, my = (s.b + s.v) / 2, out = canalGap(mx - dy * 6, my + dx * 6) > canalGap(mx + dy * 6, my - dx * 6) ? 1 : -1;
    const at = (d, off) => [s.a + dx * d - dy * off * out, s.b + dy * d + dx * off * out];
    const points = [];
    for (let d = 0, n = Math.max(1, Math.round(l / 3.4)); d <= n; d++) points.push(at((l * d) / n, s.w + 6.2));
    // The university side of the canal road is railed along the IBA ground.
    runWall(points, ([x, y]) => (x > 4040 && x < 4345 && ibaSide(x, y) ? 'iron' : 'canal'), ([x, y]) => {
      const [a, b] = local(x, y);
      return roadGap(x, y, (o) => isCanal.has(o)) > 3.2 && roadGap(x, y) > 2 && !inBuilding(x, y, 2) && !blockedByPassage(a, b);
    });
    for (let d = 2; d < l; d += low ? 10 : 7.2) {
      const k = Math.sin(d * 3.7 + s.a), tall = 8.4 + 2.2 * Math.abs(k);
      plant(...at(d + k, s.w + 3.4), 3.5 + 0.7 * k, tall);
      plant(...at(d + 3.6, s.w + 10.4 + k), 3.9 + 0.5 * k, tall + 1.2);
      plant(...at(d + 2.4, -(s.w + 1.5)), 3.3 + 0.5 * k, tall - 0.8);
    }
    for (let d = 0; d < l; d += 1.25) {
      const [x, y] = at(d, -(s.w + 1.25)), [a, b] = local(x, y);
      if (roadGap(x, y) < 0.4 || tunnels.at(a, b, 4.5) || over.at(a, b, 3)) continue;
      chunk(a, b).hedge.push([a, b, d + s.a]);
    }
  }
  // ---- Build chunk meshes
  const leaves = crown(low ? 10 : 16), foliage = leafTexture(), brickwork = masonry(new T.MeshLambertMaterial());
  for (const c of chunks.values()) {
    c.group = new T.Group();
    scene.add(c.group);
    const walls = new Pieces(c.parts.length || 1);
    walls.material.dispose(); walls.material = brickwork;
    for (const part of c.parts) walls.part(...part);
    c.near = new Pieces(c.fine.length || 1);
    for (const part of c.fine) c.near.part(...part);
    c.near.finish(); c.near.computeBoundingSphere(); c.near.frustumCulled = true; c.near.visible = false; scene.add(c.near);
    const hedge = new Pieces(c.hedge.length || 1, leaves);
    Object.assign(hedge.material, { map: foliage, alphaTest: 0.42, side: T.DoubleSide });
    for (const [x, z, k] of c.hedge) hedge.part(mat(x, z, k), ['#4d6d35', '#5d7a3c', '#426331'][Math.abs(Math.round(k * 3)) % 3], 0, 0.85, 0, 1.05, 1.05 + 0.15 * Math.sin(k * 5), 1.05);
    for (const m of [walls, hedge]) {
      m.finish(); m.computeBoundingSphere(); m.frustumCulled = true; m.receiveShadow = true; m.castShadow = m === walls;
      if (m.count) c.group.add(m);
    }
    c.parts = c.hedge = c.fine = null;
  }
  // Brick gate pillars where a road passes through the boundary.
  const posts = new Pieces(gatePosts.length * 4 + 4);
  masonry(posts.material);
  for (const [x, y] of gatePosts) {
    const [a, b] = local(x, y), m = mat(a, b, 0);
    posts.part(m, '#a4583f', 0, 1.55, 0, 0.9, 3.1, 0.9); posts.part(m, '#e6dfd0', 0, 3.16, 0, 1.15, 0.16, 1.15); posts.part(m, '#1c4a78', 0, 2.4, 0, 0.93, 0.5, 0.93); posts.part(m, '#fff3cf', 0, 3.42, 0, 0.34, 0.36, 0.34);
    solid.add({ x: a, z: b, angle: 0, point: () => [a, b] }, 0, 0, 0.9, 0.9);
  }
  posts.finish(); posts.castShadow = true; scene.add(posts);

  // ---- 3. Bike parking, on the right of Faisal Auditorium as you face it.
  {
    const f = frame(local, 5006, -969, 0.625, 0.78), s = site(scene, f, 150, { box: 1900, rod: 2400, soft: 260, ball: 130 });
    s.at(0, 0);
    s.box('#8b8a85', 0, 0.02, 0, 25, 0.05, 32);
    for (const v of [-10.5, -3, 4.5, 12]) { shed(s, 0, v, 20); bikes(s, 0, v, 19.5, 0, Math.round(v + 20)); for (const k of [-10, 10]) solid.add(f, k, v, 0.2, 3); }
    s.at(0, 0);
    for (const k of [-11.4, 11.4]) s.rod('#525b60', k, 1.5, 16.2, 0.09, 3, 0.09);
    s.sign('BIKE PARKING|FAISAL AUDITORIUM', 9.4, 2.65, 16.25, 3.9, 1, 0, { bg: '#124a78' });
    s.sign('P', 6.6, 2.65, 16.25, 1, 1, 0, { bg: '#1c63b0' });
    s.box('#e9e4d6', -11.3, 1.15, 15, 1.5, 2.3, 1.5); s.box('#124a78', -11.3, 2.4, 15, 1.9, 0.18, 1.9); s.box('#33454f', -11.3, 1.5, 15.77, 1, 0.8, 0.03); solid.add(f, -11.3, 15, 1.5, 1.5);
    crowd.push({ f, u: -9.6, v: 15.6, turn: Math.PI, id: 33, mode: 'guard' }, { f, u: 2, v: -6.7, turn: 0.4, id: 9, mode: 'stand' }, { f, u: 3.1, v: -6.4, turn: -1.3, id: 21, mode: 'stand' });
    keepOut.push([f, 14.5, 18]); sites.push(s.done());
  }
  // ---- 4. Meezan Bank ATM on the left of the masjid near Faisal Auditorium.
  {
    const f = frame(local, 5047.6, -948.9, 0.66, 0.75), s = site(scene, f, 130, { box: 120 });
    s.at(0, 0);
    s.box('#c9c3b6', 0, 0.07, 0.9, 5, 0.14, 5.6);
    s.box('#f1f0ec', 0, 1.6, -1.35, 3.6, 3.1, 0.18);
    for (const k of [-1, 1]) s.box('#f1f0ec', k * 1.72, 1.6, -0.05, 0.18, 3.1, 2.7);
    s.box('#5b2a78', 0, 3.3, 0.05, 4, 0.62, 3.2); s.box('#3e8a57', 0, 2.94, 0.05, 4.02, 0.09, 3.22);
    s.box('#2b3136', 0, 1.35, -1.02, 0.95, 1.95, 0.5); s.box('#6fb7c9', 0, 1.72, -0.76, 0.46, 0.34, 0.03); s.box('#9aa2a6', 0, 1.36, -0.73, 0.4, 0.05, 0.1); s.box('#c9ced0', 0.3, 1.5, -0.76, 0.14, 0.05, 0.03);
    s.box('#fffbe9', 0, 2.88, -0.2, 1.2, 0.05, 0.4);
    for (const k of [-1, 1]) s.box('#a9c4c9', k * 1.15, 1.5, 1.28, 0.9, 2.7, 0.04);
    s.sign('MEEZAN BANK', 0, 3.32, 1.67, 3.6, 0.5, 0, { bg: '#5b2a78' });
    s.sign('MEEZAN BANK  ATM', -2.02, 3.32, 0.05, 3, 0.48, -Math.PI / 2, { bg: '#5b2a78' });
    s.sign('ATM', 0, 2.48, -1.24, 1.5, 0.42, 0, { bg: '#3e8a57' });
    s.box('#4a5358', 2.9, 1.9, 1.6, 0.12, 3.8, 0.12); s.sign('ATM|24 HOURS', 2.9, 3.5, 1.68, 1.3, 1, 0, { bg: '#3e8a57' });
    solid.add(f, 0, -1.2, 3.8, 0.8); for (const k of [-1, 1]) solid.add(f, k * 1.72, 0, 0.2, 2.7);
    crowd.push({ f, u: 0, v: -0.25, turn: 0, id: 15, mode: 'stand' }, { f, u: -0.2, v: 2.3, turn: 0.1, id: 27, mode: 'stand' }, { f, u: 2.3, v: 0.5, turn: Math.PI, id: 37, mode: 'guard' });
    keepOut.push([f, 4.6, 5.6]); sites.push(s.done());
  }
  // ---- 6. Undergraduate Centre: a low front gate, flowering hedges and the stair tower.
  {
    const d = doorway(data.buildings[1445].r, 3, 0.5), f = frame(local, d.east, d.north, d.nx, d.ny), s = site(scene, f, 190, { box: 900, ball: 900, rod: 200 });
    masonry(s.packs.box.material);
    s.at(0, 0);
    const V = 12.2;
    for (const k of [-1, 1]) {
      s.box('#a4583f', k * 3.5, 0.85, V, 0.56, 1.7, 0.56); s.box('#f0ede3', k * 3.5, 1.76, V, 0.72, 0.12, 0.72); s.ball('#fff3cf', k * 3.5, 1.96, V, 0.3, 0.3, 0.3);
      solid.add(f, k * 3.5, V, 0.56, 0.56);
      // Leaves stand open.
      s.at(k * 3.2, V, k * 1.25);
      for (const y of [0.25, 1.15]) s.box('#1b5f93', -k * 1.3, y, 0, 2.6, 0.06, 0.05);
      for (let j = 0; j <= 10; j++) s.rod('#1b5f93', -k * j * 0.26, 0.7, 0, 0.035, 1.05, 0.035);
      s.at(0, 0);
      s.box('#a4583f', k * 10.3, 0.35, V, 13, 0.7, 0.24); s.box('#f0ede3', k * 10.3, 0.73, V, 13.1, 0.07, 0.34);
      solid.add(f, k * 10.3, V, 13, 0.3);
      for (let j = 0; j < 62; j++) {
        const u = k * (4.4 + j * 0.2), v = V - 0.85 + 0.25 * Math.sin(j * 7);
        s.ball(j % 2 ? '#3f6a30' : '#55803c', u, 0.55 + 0.2 * Math.sin(j * 3), v, 0.75, 0.8, 0.75);
        if (j % 2) s.ball(j % 3 ? '#c8352f' : '#e0574a', u, 0.98 + 0.16 * Math.sin(j * 5), v + 0.28 * Math.cos(j * 3), 0.17, 0.15, 0.17);
      }
    }
    s.sign('CENTRE FOR UNDERGRADUATE STUDIES', 10.3, 1.12, V, 5.6, 0.5, 0, { bg: '#1b5f93' });
    // Open belvedere above the corner stair, as in the owner's photo.
    const X = -35.6, Y = 11.9;
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box('#e9e6dc', X + a * 1.7, Y + 2, -2 + b * 1.7, 0.5, 4, 0.5);
    s.box('#e9e6dc', X, Y + 0.6, -2, 3.9, 1.2, 3.9); s.box('#e9e6dc', X, Y + 3.7, -2, 3.9, 0.8, 3.9); s.box('#d8d4c8', X, Y + 4.2, -2, 4.4, 0.22, 4.4); s.box('#34302c', X, Y + 2.2, -2, 2.7, 2, 2.7);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box('#e9e6dc', X + a * 1.7, Y + 4.55, -2 + b * 1.7, 0.6, 0.5, 0.6);
    // Warm light on the ground-floor corridor.
    for (const k of [-1, 1]) for (let j = 2; j < 8; j++) s.box('#ffc766', k * j * 5.06, 3.56, 1.5, 1.3, 0.06, 0.24);
    s.at(0, 0);
    for (const k of [-1, 1]) for (const u of [13, 24, 34]) {
      s.rod('#8a6b4a', k * u, 1.5, 8.6, 0.28, 3, 0.28);
      for (let j = 0; j < 9; j++) s.box('#4f7a38', k * u + 0.8 * Math.sin(j * 0.7), 3.05 - 0.2 * (j % 2), 8.6 + 0.8 * Math.cos(j * 0.7), 0.16, 0.03, 1.7, 0.35, j * 0.7);
      solid.add(f, k * u, 8.6, 0.3, 0.3);
    }
    keepOut.push([f, 24, 13]); sites.push(s.done());
  }
  // ---- 7. Library parking, to the right of the portico: bikes and cars.
  {
    const f = frame(local, 4739, -1521, 0.62, 0.785), s = site(scene, f, 160, { box: 1800, rod: 1500, soft: 260, ball: 90, shade: 40 });
    s.at(0, 0);
    s.box('#85847f', 0, 0.02, 0, 31, 0.05, 27);
    for (const v of [9.6, 3.2]) { shed(s, -5, v, 18); bikes(s, -5, v, 17.5, 0, Math.round(v)); for (const k of [-14, 4]) solid.add(f, k, v, 0.2, 3); }
    const colors = ['#d9dbd8', '#2c3137', '#8a2b2b', '#c9c5b8', '#3a5675', '#e9e9e5', '#6c7378'];
    shed(s, 0, -8.6, 27, 0, 5.4);
    for (let k = 0; k < 9; k++) {
      const u = -12 + k * 3;
      s.at(0, 0); s.box('#f3f0e4', u - 1.5, 0.055, -8.6, 0.09, 0.012, 5);
      if (k === 3 || k === 7) continue;
      s.at(u, -8.6, k % 2 ? 0 : Math.PI, 0.03); vehicle(s, 'car', colors[k % 7], false); solid.add(f, u, -8.6, 1.9, 4.3);
    }
    s.at(0, 0);
    shed(s, 12, 3.6, 13, Math.PI / 2, 5.4);
    for (let k = 0; k < 3; k++) { s.at(12, 8 - k * 4.4, Math.PI / 2, 0.03); vehicle(s, 'car', colors[(k + 4) % 7], false); solid.add(f, 12, 8 - k * 4.4, 4.3, 1.9); }
    s.at(0, 0);
    for (const k of [7.2, 10.8]) s.rod('#525b60', k, 1.5, 13.4, 0.09, 3, 0.09);
    s.sign('LIBRARY PARKING|CARS  •  BIKES', 9, 2.6, 13.45, 3.9, 1, 0, { bg: '#124a78' });
    crowd.push({ f, u: 6.4, v: 11.8, turn: Math.PI, id: 41, mode: 'guard' }, { f, u: 4.6, v: -4.6, turn: 1, id: 11, mode: 'stand' });
    keepOut.push([f, 17, 15]); sites.push(s.done());
  }
  // ---- 7b. HBL car park opposite Political Science: open ground with bays.
  {
    const f = frame(local, 4911.5, -1076.5, -0.785, 0.62), s = site(scene, f, 170, { box: 1500, rod: 1000, soft: 260, ball: 90, shade: 60 });
    s.at(0, 0);
    s.box('#7f7e7a', 0, 0.022, 0, 62, 0.05, 15.5);
    const colors = ['#e6e6e2', '#2a2f35', '#b9bcbc', '#7f2727', '#dcd6c6', '#33506f', '#8d9296'];
    for (let k = 0; k <= 15; k++) s.box('#f1eee2', -19.5 + k * 2.9, 0.056, 4.9, 0.09, 0.012, 5);
    for (let k = 0; k < 15; k++) { if (k === 4 || k === 9 || k === 13) continue; const u = -18 + k * 2.9; s.at(u, 4.9, k % 3 ? 0 : Math.PI, 0.03); vehicle(s, 'car', colors[(k * 3) % 7], false); solid.add(f, u, 4.9, 1.9, 4.3); }
    shed(s, 2.3, 4.9, 44, 0, 5.4); shed(s, 10, -5.4, 30);
    bikes(s, 10, -5.4, 30, 0, 3);
    s.at(0, 0);
    for (const k of [-22.4, -19.2]) s.rod('#525b60', k, 1.5, -6.9, 0.09, 3, 0.09);
    s.sign('HBL PARKING', -20.8, 2.7, -6.96, 3.5, 0.8, Math.PI, { bg: '#124a78' }); s.sign('HBL PARKING', -20.8, 2.7, -6.84, 3.5, 0.8, 0, { bg: '#124a78' });
    crowd.push({ f, u: -7.6, v: 0.6, turn: 0.5, id: 23, mode: 'stand' }, { f, u: -6.8, v: 1.2, turn: 2.2, id: 29, mode: 'stand' }, { f, u: -17.5, v: -3.5, turn: 0, id: 39, mode: 'guard' });
    keepOut.push([f, 31, 8]); sites.push(s.done());
  }
  // ---- 7c. Every other digitised car and motorcycle park, under steel sheds.
  const cars = ['#e6e6e2', '#2a2f35', '#b9bcbc', '#7f2727', '#dcd6c6', '#33506f', '#8d9296'];
  for (const [n, [e, y, dx, dy, L, W, name]] of fit.parks.entries()) {
    const f = frame(local, e, y, -dy, dx), bike = /bike/i.test(name), gap = bike ? 6.2 : 11, rows = Math.max(1, Math.min(4, Math.floor((W - 4) / gap) + 1)), runs = [];
    const world = (u, v) => { const [x, z] = f.point(u, v), [x0, z0] = local(e, y), [x1, z1] = local(e + 1, y), [x2, z2] = local(e, y + 1); const a = x - x0, b = z - z0; return [e + a * (x1 - x0) + b * (z1 - z0), y + a * (x2 - x0) + b * (z2 - z0)]; };
    const fits = (u, v, deep) => [-4, 0, 4].every((a) => [-deep / 2, deep / 2].every((b) => { const p = world(u + a, v + b); const [x, z] = local(...p); return roadGap(...p) > 2.4 && !inBuilding(...p, 1) && corridorGap(...p) > 4 && !tunnels.at(x, z, 9) && keepOut.every(([o, w, d]) => { const [i, j] = o.uv(x, z); return Math.abs(i) > w || Math.abs(j) > d; }); }));
    for (let r = 0; r < rows; r++) for (let u = -L / 2 + 5.5; u <= L / 2 - 4.5; u += 9) { const v = (r - (rows - 1) / 2) * gap; if (fits(u, v, bike ? 3.4 : 5)) runs.push([u, v]); }
    if (!runs.length) continue;
    const s = site(scene, f, low ? 110 : 150, { box: runs.length * (bike ? 110 : 110) + 20, rod: runs.length * (bike ? 120 : 60) + 20, soft: runs.length * 30 + 10, ball: runs.length * 24 + 10, shade: runs.length * 4 + 4 });
    for (const [i, [u, v]] of runs.entries()) {
      s.at(0, 0); s.box('#7f7e7a', u, 0.012, v, 9, 0.036, bike ? 4.4 : 7.4);
      shed(s, u, v, 8.2, 0, bike ? 4 : 5.4); keepOut.push([{ uv: (x, z) => { const [a, b] = f.uv(x, z); return [a - u, b - v]; } }, 5.2, bike ? 3 : 4]);
      if (bike) bikes(s, u, v, 8, 0, n + i);
      else for (let k = 0; k < 3; k++) { if ((k * 5 + i * 3 + n) % 4 === 0) continue; const a = u - 2.8 + k * 2.8; s.at(a, v, (k + i) % 3 ? 0 : Math.PI, 0.03); vehicle(s, 'car', cars[(k * 3 + i + n) % 7], false); solid.add(f, a, v, 1.9, 4.3); }
    }
    s.at(0, 0); const [u, v] = runs[0]; s.rod('#525b60', u - 4.9, 1.4, v, 0.09, 2.8, 0.09); s.sign('P', u - 4.9, 2.9, v + 0.06, 0.8, 0.8, 0, { bg: '#1c63b0' });
    sites.push(s.done());
  }
  // ---- 8. Tall trees on both sides of the road behind the library.
  {
    const line = [[4788.8, -1592.3], [4805.4, -1572.5], [4871.6, -1492]];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, d] = line[i], l = Math.hypot(c - a, d - b), dx = (c - a) / l, dy = (d - b) / l;
      for (let t = 2; t < l; t += 6.4) for (const k of [-1, 1]) {
        const x = a + dx * t - dy * k * 5.1, y = b + dy * t + dx * k * 5.1, [p, q] = local(x, y);
        if (roadGap(x, y) < 1 || inBuilding(x, y, 1) || tunnels.at(p, q, 9)) continue;
        trees.push([p, q, 4.1 + 0.5 * Math.sin(t), trees.length * 5 + 1, 11.4 + 1.5 * Math.sin(t * 1.7)]);
      }
    }
  }
  // ---- 9. Level crossing above each underpass: a railed deck over the canal,
  // paving round both portals, and footpaths beside the ramps.
  for (const q of tunnels.passages) {
    const f = { x: q.x, z: q.z, angle: q.angle, point: (u, v) => [q.x + u * Math.cos(q.angle) + v * Math.sin(q.angle), q.z - u * Math.sin(q.angle) + v * Math.cos(q.angle)] };
    const s = site(scene, f, 190, { box: 1500, rod: 300 }), E = q.half;
    masonry(s.packs.box.material);
    s.at(0, 0);
    const tile = '#c9bfaa', rail = '#e9e5d8';
    s.box(tile, 0, 0.045, 0, 5.4, 0.07, 2 * E);
    for (let v = -E; v < E; v += 1.2) s.box('#b3a993', 0, 0.083, v, 5.4, 0.006, 0.03);
    // Water span: deck, parapets and lamps between the two canal roads.
    let first = null, last = null;
    for (let v = -E; v <= E; v += 0.5) { const [a, b] = f.point(0, v), c = Math.cos(1); if (data.water.some((r) => contains(ring(r).map(([e, n]) => local(e, n)), a, b))) { first ??= v; last = v; } void c; }
    if (first !== null) {
      const mid = (first + last) / 2, len = last - first + 2.4;
      s.box('#b9ae98', 0, 0.06, mid, 6.2, 0.12, len);
      for (const k of [-1, 1]) {
        s.box('#a4583f', k * 2.95, 0.42, mid, 0.26, 0.72, len); s.box(rail, k * 2.95, 0.82, mid, 0.4, 0.1, len);
        for (const y of [1.02, 1.2]) s.box('#355260', k * 2.95, y, mid, 0.05, 0.05, len);
        for (let v = -len / 2 + 0.2; v <= len / 2; v += 1.5) s.box('#355260', k * 2.95, 1.02, mid + v, 0.06, 0.42, 0.06);
        for (const e of [-1, 1]) { s.box('#a4583f', k * 2.95, 0.8, mid + e * len / 2, 0.5, 1.6, 0.5); s.box(rail, k * 2.95, 1.65, mid + e * len / 2, 0.64, 0.1, 0.64); s.rod('#2c3a40', k * 2.95, 2.9, mid + e * len / 2, 0.08, 2.5, 0.08); s.ball('#fff2cb', k * 2.95, 4.25, mid + e * len / 2, 0.38, 0.38, 0.38); }
        solid.add(f, k * 2.95, mid, 0.4, len);
      }
      // Zebra stripes where the walkway meets each canal road.
      for (const e of [-1, 1]) for (let j = 0; j < 9; j++) s.box('#f4f1e6', 0, 0.09, mid + e * (len / 2 + 1.6 + j * 1.35), 5, 0.012, 0.66);
    }
    for (const e of [-1, 1]) {
      s.box(tile, 0, 0.045, e * (E - 1.9), 19, 0.07, 3);
      for (const k of [-1, 1]) {
        s.box(tile, k * 7.7, 0.045, e * (E + 18), 3, 0.07, 42);
        for (let v = 0; v < 42; v += 1.2) s.box('#b3a993', k * 7.7, 0.083, e * (E - 3 + v), 3, 0.006, 0.03);
        // Rail on the ramp side of each footpath.
        for (const y of [0.98, 1.22]) s.box('#355260', k * 5.34, y, e * (E + 18), 0.05, 0.05, 36);
        for (let v = 0; v <= 36; v += 2) s.box('#355260', k * 5.34, 1.02, e * (E + v), 0.06, 0.46, 0.06);
      }
      for (const y of [0.98, 1.22]) s.box('#355260', 0, y, e * E, 10.9, 0.05, 0.05);
      for (let u = -5; u <= 5; u += 1.25) s.box('#355260', u, 1.02, e * E, 0.06, 0.46, 0.06);
    }
    sites.push(s.done());
  }
  walkways(scene, local, { solid, sites, crowd, promenades });
  precinct(scene, local, { solid, sites, crowd, keepOut, trees, shed, palms, low });
  // Shade trees over the Hailey College footpath.
  { const p = data.roads[813].p, [a, b, c, d] = p, l = Math.hypot(c - a, d - b), dx = (c - a) / l, dy = (d - b) / l;
    for (let t = 5; t < l - 3; t += 7.5) for (const k of [-1, 1]) { const q = k > 0 ? 6.1 : 7.4, x = a + dx * t - dy * k * q, y = b + dy * t + dx * k * q, [u, v] = local(x, y); if (roadGap(x, y) > 1 && !inBuilding(x, y, 1)) trees.push([u, v, 4 + 0.4 * Math.sin(t), 700 + Math.round(t * 3 + k), 8.6 + Math.sin(t)]); } }
  const office = fitLab(scene);
  const fronts = facades(scene, local, { solid, trees, keepOut, sites, crowd });
  return {
    solid, grounds, step, sacred: more.sacred, men: (x, z) => more.men(x, z) || bath.men(x, z) || inBoysHalls(...grounds.frame.uv(x, z)), library: fitLibrary(scene), office,
    trees: [...trees, ...grounds.trees],
    // True when an existing tree can stay.
    keep: (x, z) => grounds.keep(x, z) && !step(x, z) && corridorGap(...toGrid(x, z)) > 3.3 && !tunnels.at(x, z, 10) && keepOut.every(([f, w, d]) => { const [u, v] = f.uv(x, z); return Math.abs(u) > w || Math.abs(v) > d; }),
    onDeck: (x, z) => { const t = tunnels.at(x, z, 2.7); return t?.covered; },
    stream(x, z) {
      hostels.stream(x, z);
      for (const c of chunks.values()) { const d = Math.hypot(c.x - x, c.z - z); c.group.visible = d < (low ? 440 : 680); c.near.visible = d < (low ? 230 : 330); }
      for (const s of sites) s.near(x, z);
      grounds.stream(x, z);
    },
    draw(p, t, x, z) {
      this.library.draw(p, t, x, z);
      office.draw(p, t, x, z);
      for (const c of crowd) {
        const [a, b] = c.f.point(c.u, c.v);
        if (Math.hypot(a - x, b - z) > 60 || Math.hypot(a - x, b - z) < 0.6) continue;
        p.place(a, b, c.f.angle + c.turn, 0.06 + (c.y || 0) + step(a, b));
        p.bare = more.sacred(a, b) && c.mode !== 'unlace';
        student(p, (more.men(a, b) || bath.men(a, b) || inBoysHalls(...grounds.frame.uv(a, b))) ? man(c.id) : c.id, t * (c.rate || 0.9) + c.id, 0, c.pray === undefined ? c.mode : posture(t - c.pray));
        p.bare = false;
      }
      fronts.draw(p, t, x, z);
      more.draw(p, x, z);
      bath.draw(p, t, x, z);
      physics.draw(p, t, x, z);
      grounds.draw(p, t, x, z);
    },
  };
}
