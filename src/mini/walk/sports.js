import * as T from 'three';
import { Pieces } from '../students';
import { frame, site } from './sites';
import { student } from './models';
import { masonry, worldTexture } from './surfaces';

// The playing fields between Hostel Road and Usmani Road. Centres follow the
// satellite view. +u runs north-east along Hostel Road and +v away from it.
const ORIGIN = [5161.5, -1695, 0.7806, -0.625];
const hash = (n) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
export const fields = {
  hockey: { u: 117, v: 66 }, cricket: { u: 301, v: 86, r: 61 }, nets: { u: 452, v: 80, r: 57 },
  oval: { u: 497, v: 203, r: 70 }, rugby: { u: 240, v: 222 }, football: { u: 92, v: 273 },
};
export function sportsGrounds(scene, local, low, solid) {
  const g = frame(local, ...ORIGIN), { point } = g;
  const grain = document.createElement('canvas'); grain.width = grain.height = 256;
  const c = grain.getContext('2d'); c.fillStyle = '#d9dccb'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24000; i++) { c.fillStyle = ['#8f9a7055', '#ffffff40', '#5f6b4555'][i % 3]; c.fillRect(Math.random() * 256, Math.random() * 256, 1.2, 2.4); }
  const map = new T.CanvasTexture(grain); map.wrapS = map.wrapT = T.RepeatWrapping; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const turf = new Pieces(620); turf.material.map = map; worldTexture(turf.material, 5);
  const lines = new Pieces(1500, new T.BoxGeometry(), false);
  const o = new T.Object3D();
  const base = (u, v, a = 0) => { const [x, z] = point(u, v); o.position.set(x, 0, z); o.rotation.y = g.angle + a; o.updateMatrix(); return o.matrix; };
  const white = '#f6f5ee', lush = ['#6c8f45', '#7ea052'];
  function rect(u, v, w, d, step, tones = lush, pad = 4) {
    const m = base(u, v), n = Math.round((d + 2 * pad) / step);
    for (let k = 0; k < n; k++) turf.part(m, tones[k % 2], 0, 0.03, (k + 0.5) * step - (n * step) / 2, w + 2 * pad, 0.02, step);
  }
  function disc(u, v, r, tones = lush) {
    const m = base(u, v);
    for (let k = -Math.floor(r / 5); k <= Math.floor(r / 5); k++) { const y = k * 5; if (Math.abs(y) + 2.5 < r + 2) turf.part(m, tones[Math.abs(k) % 2], 0, 0.03, y, 2 * Math.sqrt(Math.max(4, r * r - y * y)), 0.02, 5); }
  }
  const line = (u, v, x, z, w, d, paint = white) => lines.part(base(u, v), paint, x, 0.05, z, w, 0.014, d);
  const frameLines = (u, v, w, d, t = 0.12) => { for (const k of [-1, 1]) { line(u, v, (k * w) / 2, 0, t, d); line(u, v, 0, (k * d) / 2, w, t); } };
  const arc = (u, v, x, z, r, from, to, t = 0.12, paint = white) => { const n = Math.ceil((Math.abs(to - from) * r) / 1.1); for (let j = 0; j < n; j++) { const a = from + ((to - from) * (j + 0.5)) / n; lines.part(base(u, v), paint, x + r * Math.cos(a), 0.05, z + r * Math.sin(a), t, 0.014, ((to - from) * r) / n + 0.06, 0, -a); } };
  const { hockey: H, cricket: C, nets: N, oval: O, rugby: R, football: F } = fields;
  // Hockey, 91.4 x 55 m.
  rect(H.u, H.v, 55, 91.4, 5.7, ['#5b7f4c', '#678b56'], 5); frameLines(H.u, H.v, 55, 91.4, 0.1);
  for (const k of [0, -22.9, 22.9]) line(H.u, H.v, 0, k, 55, 0.1);
  for (const k of [-1, 1]) { arc(H.u, H.v, 0, k * 45.7, 14.63, k > 0 ? Math.PI : 0, k > 0 ? 2 * Math.PI : Math.PI, 0.1); line(H.u, H.v, 0, k * 39.3, 0.2, 0.2); }
  // Cricket: main square and a second ground.
  for (const q of [C, N, O]) {
    disc(q.u, q.v, q.r);
    turf.part(base(q.u, q.v), '#8fa35c', 0, 0.042, 0, 21, 0.012, 27);
    turf.part(base(q.u, q.v), '#cdb98b', 0, 0.05, 0, 3.05, 0.012, 22.5);
    for (const k of [-1, 1]) { line(q.u, q.v, 0, k * 8.84, 3.6, 0.08); line(q.u, q.v, 0, k * 10.06, 2.64, 0.06); for (const s of [-1, 1]) line(q.u, q.v, s * 1.32, k * 9.5, 0.06, 2.4); }
    arc(q.u, q.v, 0, 0, q.r - 2, 0, Math.PI * 2, 0.16); if (q === C) arc(q.u, q.v, 0, 0, 27.4, 0, Math.PI * 2, 0.07);
  }
  // Rugby, 100 x 66 m.
  rect(R.u, R.v, 100, 66, 6.6); frameLines(R.u, R.v, 100, 66); for (const k of [0, -28, 28, -40, 40, -10, 10]) line(R.u, R.v, k, 0, 0.12, 66);
  // Football, 100 x 64 m.
  rect(F.u, F.v, 64, 100, 5.5); frameLines(F.u, F.v, 64, 100); line(F.u, F.v, 0, 0, 64, 0.12); arc(F.u, F.v, 0, 0, 9.15, 0, 6.2832);
  for (const k of [-1, 1]) { line(F.u, F.v, 0, k * 33.5, 40.3, 0.12); line(F.u, F.v, 0, k * 44.5, 18.3, 0.12); for (const s of [-1, 1]) { line(F.u, F.v, s * 20.15, k * 41.75, 0.12, 16.5); line(F.u, F.v, s * 9.15, k * 47.25, 0.12, 5.5); } }
  for (const m of [turf, lines]) { m.finish(); m.receiveShadow = true; scene.add(m); }

  // ---- Fixed equipment
  const sites = [], at = (q) => ({ ...g, x: point(q.u, q.v)[0], z: point(q.u, q.v)[1], point: (u, v) => point(q.u + u, q.v + v), uv: (x, z) => { const [a, b] = g.uv(x, z); return [a - q.u, b - q.v]; } });
  function goal(s, v, turn, w, h, d, post) {
    s.at(0, v, turn);
    for (const k of [-1, 1]) { s.rod(post, (k * w) / 2, h / 2, 0, 0.12, h, 0.12); s.link(post, [(k * w) / 2, h, 0], [(k * w) / 2, 0.05, d], 0.06, s.rod); for (let j = 0; j <= 5; j++) s.box('#dfe2e0', (k * w) / 2, h / 2, (j * d) / 6, 0.015, h * (1 - j / 7), 0.015); }
    s.rod(post, 0, h, 0, 0.12, w + 0.12, 0.12, 0, 0, Math.PI / 2);
    for (let j = 1; j < 10; j++) s.box('#dfe2e0', 0, h - (j * h) / 10, d * (j / 10), w, 0.015, 0.015);
    for (let j = 1; j < w * 3; j++) s.link('#dfe2e0', [j / 3 - w / 2, h, 0], [j / 3 - w / 2, 0.05, d], 0.015, s.box);
  }
  {
    const s = site(scene, at(H), 300, { box: 420, rod: 90 });
    for (const k of [-1, 1]) { goal(s, k * 45.8, k > 0 ? 0 : Math.PI, 3.66, 2.14, 1.2, '#f2f1ea'); s.at(0, k * 47, 0); s.box('#1f5d8c', 0, 0.23, 0, 3.66, 0.46, 0.06); }
    s.at(-31, -46); for (const k of [-2, 2]) s.rod('#525b60', k, 1.5, 0, 0.1, 3, 0.1); s.sign('HOCKEY GROUND|UNIVERSITY OF THE PUNJAB', -31, 2.6, -46.08, 5, 1.2, Math.PI, { bg: '#124a78' });
    sites.push(s.done());
  }
  {
    const s = site(scene, at(F), 320, { box: 420, rod: 90 });
    for (const k of [-1, 1]) goal(s, k * 50, k > 0 ? 0 : Math.PI, 7.32, 2.44, 1.8, '#f6f5ee');
    for (const a of [-32, 32]) for (const b of [-50, 50]) { s.at(a, b); s.rod('#e9d34c', 0, 0.75, 0, 0.04, 1.5, 0.04); s.box('#d2402f', 0.2, 1.35, 0, 0.36, 0.26, 0.02); }
    s.at(0, 0); for (const k of [-37, -33]) s.rod('#525b60', k, 1.5, -52, 0.1, 3, 0.1); s.sign('FOOTBALL GROUND', -35, 2.6, -52.08, 4.6, 0.8, Math.PI, { bg: '#124a78' });
    sites.push(s.done());
  }
  {
    const s = site(scene, at(R), 320, { box: 60, rod: 60 });
    for (const k of [-1, 1]) { s.at(k * 50, 0); for (const b of [-2.8, 2.8]) { s.rod('#f6f5ee', 0, 5, b, 0.16, 10, 0.16); s.rod('#1f5d8c', 0, 0.95, b, 0.42, 1.9, 0.42); } s.rod('#f6f5ee', 0, 3, 0, 0.14, 5.7, 0.14, Math.PI / 2); }
    s.at(0, 0); for (const k of [-4, 0]) s.rod('#525b60', k - 20, 1.5, -36, 0.1, 3, 0.1); s.sign('RUGBY GROUND', -22, 2.6, -36.08, 4.2, 0.8, Math.PI, { bg: '#124a78' });
    sites.push(s.done());
  }
  for (const q of [C, N]) {
    const s = site(scene, at(q), 320, { box: 260, rod: 140, ball: 20 });
    s.at(0, 0);
    for (const k of [-1, 1]) { for (const a of [-0.11, 0, 0.11]) s.rod('#e8d3a0', a, 0.36, k * 10.06, 0.036, 0.72, 0.036); s.box('#e8d3a0', 0, 0.735, k * 10.06, 0.25, 0.02, 0.03); s.box('#f3f2ec', 0, 2.1, k * (q.r + 3), 7, 4, 0.1); for (const a of [-3.3, 3.3]) s.rod('#525b60', a, 2.1, k * (q.r + 3.15), 0.12, 4.2, 0.12); solid.add(s.f, 0, k * (q.r + 3), 7, 0.4); }
    // Scoreboard and players' benches by the road.
    s.box('#22382e', 30, 2.6, -q.r + 4, 6.4, 2.9, 0.16); for (const a of [27.4, 32.6]) s.rod('#525b60', a, 1.3, -q.r + 4.2, 0.14, 2.6, 0.14); solid.add(s.f, 30, -q.r + 4, 6.4, 0.4);
    if (q === C) { s.sign('PU CRICKET GROUND|BATTING  142 / 3|OVERS  16.4     TARGET  181', 30, 2.6, -q.r + 4.1, 6.1, 2.6, 0, { bg: '#22382e', fg: '#f7f3dc' }); s.sign('PU CRICKET GROUND', 30, 2.8, -q.r + 3.9, 6.1, 1.2, Math.PI, { bg: '#124a78' }); }
    for (const a of [-20, -14, -8]) { s.box('#8a5f3c', a, 0.45, -q.r + 2, 4, 0.06, 0.42); for (const k of [-1.7, 1.7]) s.box('#525b60', a + k, 0.22, -q.r + 2, 0.08, 0.44, 0.36); solid.add(s.f, a, -q.r + 2, 4, 0.5); }
    sites.push(s.done());
  }
  // Water tanks from the owner's photo: a ribbed shaft and a round overhead tank.
  const tanks = { u: 52, v: 78 };
  {
    const s = site(scene, at(tanks), 900, { box: 260, rod: 120 });
    masonry(s.packs.box.material, { brick: false });
    s.at(2, 20);
    s.box('#7f9ab4', 0, 1.7, 0, 3.9, 3.4, 3.9); s.box('#9a9488', 0, 12, 0, 4.3, 17.4, 4.3);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box('#8a8478', a * 2.05, 12, b * 2.05, 0.5, 17.6, 0.5);
    for (let y = 4; y < 20; y += 2.1) { s.box('#7a7468', 0, y, 0, 4.5, 0.22, 4.5); for (let q = 0; q < 4; q++) { s.at(2, 20, (q * Math.PI) / 2); for (const a of [-0.9, 0.9]) s.box('#4f4a42', a, y + 1.1, 2.17, 0.7, 1.1, 0.03); } s.at(2, 20); }
    s.box('#a39d90', 0, 21.2, 0, 5.3, 1.2, 5.3); s.box('#8b857a', 0, 21.95, 0, 4.7, 0.4, 4.7); s.box('#4a5960', 0, 1.3, 2, 1.1, 2.3, 0.08);
    solid.add(s.f, 2, 20, 4.3, 4.3);
    s.at(-4, -20);
    for (let k = 0; k < 8; k++) { const a = k * 0.7854; s.rod('#9b958a', 3.6 * Math.cos(a), 6.7, 3.6 * Math.sin(a), 0.5, 13.4, 0.5); solid.add(s.f, -4 + 3.6 * Math.cos(a), -20 + 3.6 * Math.sin(a), 0.5, 0.5); for (const y of [4, 8.3, 12.2]) s.box('#8c867b', 3.33 * Math.cos(a + 0.3927), y, 3.33 * Math.sin(a + 0.3927), 0.28, 0.34, 2.8, 0, -a - 0.3927); }
    s.rod('#8d877c', 0, 6.5, 0, 0.9, 13, 0.9);
    const shell = new T.Mesh(new T.LatheGeometry([[0, 12.8], [2.6, 12.9], [4.4, 14.1], [5.2, 15.4], [5.2, 17.6], [5.4, 17.8], [5.3, 18], [3, 18.8], [0, 19.2]].map(([a, b]) => new T.Vector2(a, b)), 16), masonry(new T.MeshLambertMaterial({ color: '#a19b8f', side: T.DoubleSide, flatShading: true }), { brick: false }));
    const [x, z] = s.f.point(-4, -20); shell.position.set(x, 0, z); shell.castShadow = true; s.group.add(shell);
    for (let k = 0; k < 16; k++) { const a = k * 0.3927; s.box('#8b857a', 5.2 * Math.cos(a), 16.5, 5.2 * Math.sin(a), 0.2, 2.3, 0.26, 0, -a); }
    s.link('#6d777b', [1.1, 0.1, 4.2], [0.6, 13.2, 4], 0.1, s.rod); s.link('#6d777b', [1.6, 0.1, 4.2], [1.1, 13.2, 4], 0.1, s.rod);
    for (let y = 0.5; y < 13; y += 0.45) s.box('#6d777b', 1.35 - y * 0.038, y, 4.2 - y * 0.015, 0.5, 0.05, 0.05);
    sites.push(s.done());
  }
  // ---- Tree belts between the grounds, as on the satellite view
  const trees = [], tree = (u, v, tall, r = 4) => { const [x, z] = point(u, v); trees.push([x, z, r + 0.5 * Math.sin(u + v), 400 + trees.length * 3, tall + 1.2 * Math.sin(u * 1.3 + v)]); };
  for (let v = 12; v < 150; v += 7.5) { const low = Math.abs(v - 58) < 17; if (Math.abs(v - 40) > 7) tree(68 + 2 * Math.sin(v), v, low ? 5.4 : 8.5, low ? 2.8 : 4); if (!low) tree(60 + 2 * Math.cos(v), v + 4, 7.6); }
  for (let u = 74; u < 430; u += 9) tree(u, 157 + 2 * Math.sin(u), 7.8);
  for (let u = 20; u < 420; u += 9) tree(u, 342 + 2 * Math.sin(u), 8.2);
  for (let v = 166; v < 262; v += 9) tree(172 + 2 * Math.sin(v), v, 7.8);

  // ---- Play. Every position is a function of time, so nothing can drift.
  const kits = {
    green: { top: '#1f7a4d', legs: '#1f7a4d', cap: '#1f5f40' }, blue: { top: '#2a568f', legs: '#2a568f', cap: '#1f3f6c' },
    red: { top: '#b3352e', legs: '#f0efe8', shorts: true, socks: '#b3352e' }, white: { top: '#f0efe8', legs: '#23303f', shorts: true, socks: '#f0efe8' },
    gold: { top: '#d09a2c', legs: '#22262d', shorts: true, socks: '#22262d' }, navy: { top: '#27406a', legs: '#27406a', shorts: true, socks: '#d8dce2' },
  };
  kits.bat = { ...kits.green, helmet: '#1d4a36', pads: true, gloves: '#e9e6da' };
  kits.keeper = { ...kits.blue, pads: true, gloves: '#d9b548' };
  const home = [[-4, 34], [25, 27], [-29, 21], [38, 4], [-42, -4], [20, -20], [-19, -24], [6, -43], [36, 40]];
  const face = (a, b) => Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  function put(p, q, pos, turn, id, mode, phase, kit, pace = 0) {
    p.place(...point(q.u + pos[0], q.v + pos[1]), g.angle + turn, 0.045);
    student(p, id, phase, pace, mode, false, kit);
  }
  function ballAt(p, q, pos, y, size, paint = '#a3232a', oval = 1) { p.place(...point(q.u + pos[0], q.v + pos[1]), g.angle); p.orb(paint, 0, Math.max(size / 2 + 0.05, y), 0, size, size, size * oval); }
  // A limited-overs game: run-up, delivery, stroke, chase, throw and reset.
  const sound = {};
  function cricket(p, q, t, seed, full) {
    const span = 11.5, k = Math.floor(t / span) + seed * 31, s = t % span, W = 8.95, S = -9;
    const aim = hash(k) * Math.PI * 2, far = 20 + 31 * hash(k + 5), land = [Math.sin(aim) * far, W + Math.cos(aim) * far * 0.8 - 8];
    const r = Math.hypot(...land); if (r > q.r - 7) { land[0] *= (q.r - 7) / r; land[1] *= (q.r - 7) / r; }
    const release = 2.7, hit = 3.25, stop = hit + 1.7, sent = stop + 0.55, back = sent + 1.05;
    let chaser = 0; home.forEach((h, i) => { if (Math.hypot(h[0] - land[0], h[1] - land[1]) < Math.hypot(home[chaser][0] - land[0], home[chaser][1] - land[1])) chaser = i; });
    // Bowler
    const start = [-1.5, -28], crease = [-0.75, S - 0.2];
    if (s < release) put(p, q, mix(start, crease, s / release), Math.PI, 12 + seed, s > 2.3 ? 'bowl' : 'run', s > 2.3 ? Math.PI * 1.1 + ((s - 2.3) / 0.4) * 2.4 : s * 11, kits.blue, 1.15);
    else if (s < back) put(p, q, [-0.75, S + 0.9], Math.PI, 12 + seed, 'field', 0, kits.blue);
    else { const w = clamp((s - back) / (span - back - 0.3)); put(p, q, mix([-0.75, S + 0.9], start, w), w < 1 ? 0 : Math.PI, 12 + seed, w < 1 ? 'walk' : 'field', s * 7, kits.blue, 1); }
    // Batters. They cross when the ball goes deep.
    const run = far > 30 ? clamp((s - hit - 0.3) / 3.1) : 0, walkBack = clamp((s - back) / 3.4), swing = s < hit - 0.22 ? 0.25 : s < hit + 0.25 ? 0.25 - 2.3 * Math.sin(clamp((s - hit + 0.22) / 0.47) * Math.PI) : 0.1;
    const A = [-0.42, W], B = [1.5, S + 0.4], runA = [-1.3, S + 0.6], runB = [1.6, W - 0.6], moving = run > 0 && run < 1, returning = run >= 1 && walkBack > 0 && walkBack < 1;
    const posA = run ? (walkBack ? mix(runA, A, walkBack) : mix(A, runA, run)) : A, posB = run ? (walkBack ? mix(runB, B, walkBack) : mix(B, runB, run)) : B;
    put(p, q, posA, moving ? 0 : returning ? Math.PI : run >= 1 ? 0 : -0.9, 5 + seed, moving ? 'run' : returning ? 'walk' : 'bat', moving || returning ? s * 10 : swing, kits.bat, 1);
    put(p, q, posB, moving ? Math.PI : returning ? 0 : run >= 1 ? Math.PI : Math.PI, 17 + seed, moving ? 'run' : returning ? 'walk' : 'stand', moving || returning ? s * 10 : 0, kits.bat, 1);
    put(p, q, [0, W + (s > sent - 0.4 && s < back + 0.5 ? 1.6 : 5.2)], 0, 23 + seed, 'keeper', 0, kits.keeper);
    put(p, q, [2.6, S - 2.2], Math.PI, 70, 'umpire', 0); if (full) put(p, q, [17, W - 0.5], face([17, W], [0, W]), 73, 'umpire', 0);
    home.forEach((h, i) => {
      if (!full && i % 2) return;
      let pos = h, mode = 'field', phase = 0, turn = face(h, [0, W]);
      if (i === chaser) {
        if (s > hit && s < stop) { pos = mix(h, land, clamp((s - hit - 0.15) / (stop - hit - 0.15))); mode = 'run'; phase = s * 12; turn = face(h, land); }
        else if (s >= stop && s < back) { pos = land; mode = s < sent ? 'field' : 'bowl'; phase = Math.PI + (s - sent) * 3; turn = face(land, [0, W]); }
        else if (s >= back) { const w = clamp((s - back) / 4.6); pos = mix(land, h, w); mode = w < 1 ? 'walk' : 'field'; phase = s * 6; turn = w < 1 ? face(land, h) : turn; }
      }
      put(p, q, pos, turn, 30 + i + seed * 9, mode, phase, kits.blue, 1);
    });
    if (full && s > hit && sound.k !== k) { const [u, v] = point(q.u, q.v + W); Object.assign(sound, { k, u, v }); }
    // Ball
    const hand = [-0.95, S + 0.4], bounce = [-0.25, W - 4.2], bat = [-0.1, W - 0.5];
    if (s > release && s < hit) { const w = (s - release) / (hit - release), b = 0.72; w < b ? ballAt(p, q, mix(hand, bounce, w / b), 2.25 * (1 - w / b) + 0.05, 0.1) : ballAt(p, q, mix(bounce, bat, (w - b) / (1 - b)), 0.62 * ((w - b) / (1 - b)), 0.1); }
    else if (s >= hit && s < stop) { const w = (s - hit) / (stop - hit), high = hash(k + 2) > 0.5 ? 9 : 1; ballAt(p, q, mix(bat, land, 1 - (1 - w) ** 1.5), 0.5 * (1 - w) + high * 4 * w * (1 - w), 0.1); }
    else if (s >= sent && s < back) { const w = (s - sent) / (back - sent); ballAt(p, q, mix(land, [0, W + 1.2], w), 1.7 + 5 * w * (1 - w) - 0.8 * w, 0.1); }
  }
  // Two sides chase one ball. The same routine serves three sports.
  function match(p, q, t, { n, w, d, one, two, mode, ball, seed, tint, oval }) {
    const path = (s) => [w * 0.36 * Math.sin(s * 0.31 + seed) + w * 0.09 * Math.sin(s * 1.13), d * 0.36 * Math.sin(s * 0.23 + seed * 2) + d * 0.08 * Math.cos(s * 0.91)];
    const spot = (i, s) => { const b = path(s), side = i % 2 ? 1 : -1, r = 0.34 + 0.2 * hash(i + seed), h = [(hash(i * 3 + seed) - 0.5) * w * 0.82, (hash(i * 5 + seed) - 0.5) * d * 0.55 + side * d * 0.14]; return [h[0] + (b[0] - h[0]) * r + 2.2 * Math.sin(s * 0.5 + i), h[1] + (b[1] - h[1]) * r + 2.2 * Math.cos(s * 0.43 + i * 2)]; };
    const b = path(t);
    for (let i = 0; i < n; i++) {
      // The nearest pair shadow the ball itself.
      const near = i < 2, pos = near ? [path(t - 0.25 - i * 0.3)[0] + (i ? 1.1 : -0.35), path(t - 0.25 - i * 0.3)[1] + (i ? 0.7 : 0.2)] : spot(i, t), old = near ? [path(t - 0.35 - i * 0.3)[0] + (i ? 1.1 : -0.35), path(t - 0.35 - i * 0.3)[1] + (i ? 0.7 : 0.2)] : spot(i, t - 0.1);
      const speed = Math.hypot(pos[0] - old[0], pos[1] - old[1]) * 10;
      put(p, q, pos, speed > 0.5 ? face(old, pos) : face(pos, b), 80 + i + seed * 40, mode || (speed > 2.3 ? 'run' : 'walk'), t * (speed > 2.3 ? 9.5 : 6) + i, i % 2 ? one : two, Math.min(1, speed * 0.55));
    }
    for (const k of [-1, 1]) put(p, q, [Math.max(-2.4, Math.min(2.4, b[0] * 0.12)), k * (d / 2 - 1.2)], k > 0 ? 0 : Math.PI, 95 + seed * 3 + k, mode ? 'keeper' : 'field', 0, mode ? { ...kits.gold, pads: true, helmet: '#2b3442', gloves: '#d9d4c6' } : kits.gold);
    ballAt(p, q, b, 0.05, ball, tint, oval);
  }
  const bench = [[-21, 4], [-20, 9], [-19, 15], [-14.6, 22], [-13.4, 27], [-8.4, 31], [-7.3, 38]];
  const box = [[H, 34, 54], [R, 58, 40], [F, 38, 58]], rings = [C, N, O];
  return {
    trees, frame: g, point, sound,
    keep(x, z) {
      const [u, v] = g.uv(x, z);
      if (box.some(([q, w, d]) => Math.abs(u - q.u) < w && Math.abs(v - q.v) < d) || rings.some((q) => Math.hypot(u - q.u, v - q.v) < q.r + 5)) return false;
      if (Math.hypot(u - tanks.u - 2, v - tanks.v - 20) < 6 || Math.hypot(u - tanks.u + 4, v - tanks.v + 20) < 8) return false;
      return true;
    },
    stream(x, z) { for (const s of sites) s.near(x, z); const [a, b] = point(260, 160); turf.visible = lines.visible = Math.hypot(a - x, b - z) < 900; },
    draw(p, t, x, z) {
      const reach = low ? 95 : 165, away = (q) => { const [a, b] = point(q.u, q.v); return Math.hypot(a - x, b - z); };
      // Draw the two nearest games to keep the crowd within budget.
      const games = [
        [C, () => { cricket(p, C, t, 0, true); bench.forEach(([a, id], i) => put(p, C, [a, -C.r + 1.95], Math.PI, id, 'sit', 0, i % 3 ? null : kits.green)); [[4, 41], [5.2, 42], [6.6, 43]].forEach(([a, id]) => put(p, C, [a, -C.r - 0.5], Math.PI, id, Math.sin(t * 0.7 + id) > 0.4 ? 'cheer' : 'stand', t * 6)); }],
        [N, () => cricket(p, N, t + 4, 1, false)],
        [H, () => match(p, H, t, { n: 16, w: 55, d: 91.4, one: kits.red, two: kits.white, mode: 'hockey', ball: 0.09, tint: '#fbfaf4', seed: 1 })],
        [F, () => match(p, F, t, { n: 16, w: 64, d: 100, one: kits.navy, two: kits.red, ball: 0.24, tint: '#f6f5ee', seed: 2 })],
        [R, () => match(p, R, t, { n: 16, w: 88, d: 60, one: kits.navy, two: kits.white, ball: 0.24, tint: '#8a4b2f', oval: 1.5, seed: 3 })],
      ].map(([q, play]) => [away(q), play]).filter(([d]) => d < reach).sort((a, b) => a[0] - b[0]);
      games.slice(0, low ? 1 : 2).forEach(([, play]) => play());
    },
  };
}
