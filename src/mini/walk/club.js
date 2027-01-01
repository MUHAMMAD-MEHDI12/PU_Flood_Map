import { frame, site } from './sites';
import { masonry } from './surfaces';
import { pave, flag, lamp, pot, umbrella } from './kit';

// Punjab University Club: the drive-through, the green name board on its
// lawn, the blue gate and the terrace stair, as in the owner's video.
// +u runs along the road toward the gate, +v toward the road.
export function club(scene, local, { solid, sites, crowd, keepOut, trees, low }) {
  {
    const f = frame(local, 4300, -987.1, 0.604, 0.797), s = site(scene, f, low ? 200 : 280, { box: 1700, rod: 420, ball: 1900, soft: 40, cap: 10 }); masonry(s.packs.box.material); s.at(0, 0);
    const buff = '#c9b391', stone = '#a9705c', grass = '#6f9246';
    s.box(grass, -41, 0.06, -8.6, 26, 0.05, 8.4); s.box(grass, 3, 0.07, -10, 16, 0.07, 9.4);
    pave(s, -17, -8.8, 22, 9.4, { kind: 'plain', tile: 4.4 }); pave(s, 17.4, -8.4, 13, 9, { kind: 'plain', tile: 4.4 });
    for (let j = 0; j < 9; j++) s.box(['#efeee8', '#e0a63c', '#efeee8', '#e6cf45'][j % 4], 12 + j * 1.2, 0.075, -5.4, 0.62, 0.012, 2.9, 0, 0.35);
    // Long wall with brass lights and red canopies showing above it.
    for (const [a, b] of [[-54, -7]]) { const u = (a + b) / 2, l = b - a; s.box(buff, u, 1.35, -14, l, 2.7, 0.35); s.box('#8d7a5f', u, 2.74, -14, l, 0.1, 0.5); solid.add(f, u, -14, l, 0.5); for (let k = a + 2; k < b; k += 4.6) { s.box(stone, k, 1.4, -13.9, 0.8, 2.8, 0.5); s.rod('#3b2c1c', k + 2.2, 1.7, -13.75, 0.12, 0.34, 0.12); s.ball('#ffcf6a', k + 2.2, 1.95, -13.72, 0.16, 0.16, 0.1); s.ball('#ffcf6a', k + 2.2, 1.45, -13.72, 0.16, 0.16, 0.1); } }
    for (const [u, w] of [[-44, 12], [-28, 14], [-13, 9]]) { s.box('#a93a36', u, 3.3, -16.4, w, 0.12, 3.6, 0.24); s.box('#8c2c2a', u, 2.95, -14.7, w, 0.3, 0.1); for (const k of [-1, 1]) s.rod('#4b4540', u + (k * w) / 2.2, 1.5, -15.2, 0.1, 3, 0.1); }
    // Drive-through: striped posts on chains and the two lit signs.
    const posts = [[-28, -6], [-28, -12.2], [-24, -12.6], [-19, -12.6], [-14, -12.4], [-10, -12], [-22, -5.2], [-17, -5.2], [-12, -5.2], [-7.4, -6.4], [-7.4, -11.4]];
    for (const [u, v] of posts) { s.box('#b92a24', u, 0.06, v, 0.42, 0.12, 0.42); for (let j = 0; j < 6; j++) s.rod(j % 2 ? '#f2f0ea' : '#c9352c', u, 0.2 + j * 0.16, v, 0.15, 0.16, 0.15); solid.add(f, u, v, 0.24, 0.24); }
    const chain = (a, b, y = 0.92, c = '#d8d6cf', dip = 0.34) => { const n = low ? 7 : 13; for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; s.ball(c, a[0] + (b[0] - a[0]) * t, y - dip * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t, Math.abs(b[0] - a[0]) / n + 0.05, 0.05, Math.abs(b[1] - a[1]) / n + 0.05); } };
    for (let j = 1; j < 6; j++) chain(posts[j], posts[j + 1] ?? posts[j]); for (const j of [6, 7]) chain(posts[j], posts[j + 1]);
    for (const [u, t] of [[-29.6, 'DRIVE THRU|→ EXIT'], [-5.6, 'DRIVE THRU|← IN']]) { s.box('#d9d5c9', u, 0.3, -6, 1.9, 0.6, 0.9); s.box('#1a1b1e', u - 0.55, 1.5, -6, 0.5, 1.8, 0.4); s.box('#1a1b1e', u, 2.2, -6, 1.7, 0.4, 0.4); for (const k of [1, -1]) s.sign(t, u + 0.2, 1.35, -6 + k * 0.22, 1.4, 1.3, k > 0 ? 0 : Math.PI, { bg: '#c4231d' }); s.box('#c4231d', u + 0.2, 1.35, -6, 1.42, 1.34, 0.36); solid.add(f, u, -6, 1.9, 0.9); }
    for (const [u, c] of [[-52, '#f4f3ee'], [-44, '#f4f3ee'], [-36, '#f4f3ee'], [-31, '#f4f3ee'], [-3.6, '#e58bd8'], [0.4, '#9a8cf0'], [4.4, '#63d6a0'], [8.4, '#8f7df2']]) lamp(s, solid, u, -5.2, c, 2.2); for (const [a, b] of [[-52, -44], [-44, -36], [-36, -31], [-3.6, 0.4], [0.4, 4.4], [4.4, 8.4]]) chain([a, -5.2], [b, -5.2], 1.5, '#dcd9d0', 0.5);
    // The name board on its stone plinth.
    s.box(stone, 2.4, 0.55, -11.6, 12.2, 1.1, 0.9); s.box('#8d5b49', 2.4, 1.12, -11.6, 12.4, 0.1, 1); s.box('#dfe3df', 2.4, 2.15, -11.5, 11.9, 2, 0.34); s.box('#17462a', 2.4, 2.15, -11.33, 11.7, 1.84, 0.04); s.sign('THE UNIVERSITY CLUB', 3, 2.15, -11.3, 10, 1.3, 0, { bg: '', fg: '#c9dc6a', font: 'Georgia' }); s.sign('THE UNIVERSITY CLUB', 2.4, 2.15, -11.69, 10, 1.3, Math.PI, { bg: '#17462a', fg: '#c9dc6a', font: 'Georgia' }); s.box('#c9dc6a', -2.75, 2.15, -11.3, 0.7, 0.9, 0.01); solid.add(f, 2.4, -11.6, 12.3, 1);
    for (let j = 0; j < 7; j++) pot(s, -4 + j * 1.9, -6.2, ['#d8552f', '#5d8c3c', '#e2622c'][j % 3]); for (let j = 0; j < 9; j++) pot(s, 9.9 + 0.5 * Math.sin(j * 0.45), -6.6 - j * 0.85, ['#d8552f', '#4b7a33'][j % 2], 0.5);
    for (let j = 0; j < 10; j++) s.ball(['#4b7a33', '#7a2f3a', '#5d8c3c'][j % 3], 9.2 + 0.35 * Math.cos(j * 2), 0.5 + 0.1 * (j % 4), -12.2 - 0.25 * j, 0.9, 1, 0.9);
    // Blue gate standing open between red pillars.
    for (const u of [11.6, 23.6]) { s.box('#a92d2c', u, 0.95, -13.4, 0.9, 1.9, 0.9); s.box('#8c2422', u, 1.94, -13.4, 1.05, 0.12, 1.05); pot(s, u, -13.4, '#5d8c3c', 0.01); for (let j = 0; j < 6; j++) s.ball(j % 2 ? '#d8552f' : '#4b7a33', u + 0.2 * Math.cos(j * 2), 2.2 + 0.05 * j, -13.4 + 0.2 * Math.sin(j * 2), 0.4, 0.34, 0.4); solid.add(f, u, -13.4, 0.9, 0.9); }
    for (const [u, t] of [[12.1, 1.15], [23.1, Math.PI - 1.15]]) { s.at(u, -13.5, t); for (const y of [0.15, 1, 1.6]) s.box('#2f6fc0', 2.3, y, 0, 4.6, 0.06, 0.05); for (let j = 0; j < 27; j++) s.box('#d5dbe2', j * 0.177, 0.88, 0, 0.03, 1.5, 0.03); for (const k of [0, 4.6]) s.box('#2f6fc0', k, 0.95, 0, 0.09, 1.8, 0.09); s.at(0, 0); }
    solid.add(f, 13.1, -15.6, 0.3, 4); solid.add(f, 22.1, -15.6, 0.3, 4); pave(s, 17.4, -24, 11, 22, { kind: 'plain', tile: 4.4 });
    s.box('#a92d2c', 10.2, 0.8, -15.4, 0.3, 1.6, 3.4); for (let j = 0; j < 5; j++) pot(s, 10.9, -17.4 - j, ['#e0a52b', '#d8552f'][j % 2]);
    // Red-tiled guard room, bushes and the menu stand.
    s.box('#c9a764', 26, 1.5, -11, 3.1, 3, 3); for (const u of [25.2, 26.8]) s.box('#242a2c', u, 1.6, -9.46, 1.1, 1.5, 0.06); s.box('#242a2c', 24.43, 1.6, -11, 0.06, 1.5, 1.6); for (const k of [-1, 1]) s.box('#a5332f', 26 + k * 1.05, 3.5, -11, 2.5, 0.16, 4, 0, 0, -k * 0.5); s.box('#8c2825', 26, 4.1, -11, 0.3, 0.16, 4.1); solid.add(f, 26, -11, 3.1, 3);
    for (let j = 0; j < 26; j++) s.ball(['#3f6a2d', '#4b7a33', '#2f5526', '#d9873a'][j % 7 === 3 ? 3 : j % 3], 25 + j * 0.42, 0.5 + 0.2 * Math.sin(j * 3), -8.2 + 0.3 * Math.sin(j * 7), j % 7 === 3 ? 0.2 : 1, j % 7 === 3 ? 0.2 : 1.1, j % 7 === 3 ? 0.2 : 1);
    s.sign('CLUB NOTICE|MEMBERS & GUESTS ONLY', 22.8, 1.05, -11.6, 1, 1.9, 0, { bg: '#eef1f1', fg: '#1c5f7a' }); s.box('#a92d2c', 22.8, 2.05, -11.64, 1, 0.2, 0.05);
    flag(s, 8, -24, 13); for (const k of [-0.25, 0.25]) s.rod('#b9bec0', -2 + k, 8, -26, 0.07, 16, 0.07); for (let y = 0.6; y < 16; y += 0.8) s.box('#b9bec0', -2, y, -26, 0.6, 0.05, 0.05, 0, 0, 0.5);
    umbrella(s, solid, -33.5, -8.6, 2, 1.9); umbrella(s, solid, -47, -9, 2, 1.8);
    crowd.push({ f, u: 21.3, v: -12.6, turn: 0, id: 33, mode: 'guard' }, { f, u: 15.6, v: -9.5, turn: Math.PI, id: 45, mode: 'stand' }, { f, u: 17, v: -9.3, turn: Math.PI, id: 51, mode: 'stand' }, { f, u: -18, v: -12, turn: 0.3, id: 39, mode: 'guard' });
    for (const [u, v, r, h] of [[-31, -11.6, 3.6, 10.5], [-50, -11, 4, 10], [-6, -22, 4.6, 12], [3, -27, 4.8, 12.5]]) { const [x, z] = f.point(u, v); trees.push([x, z, r, 2700 + Math.round(u), h]); }
    keepOut.push([{ uv: (x, z) => { const [u, v] = f.uv(x, z); return [u + 14, v + 17]; } }, 43, 13.5]); sites.push(s.done());
  }
  // Inner court: terrace wing, steel stair and the block lit in colour.
  {
    const f = frame(local, 4258.7, -992.85, 0.758, -0.652), s = site(scene, f, low ? 190 : 260, { box: 1100, rod: 260, ball: 200 }); masonry(s.packs.box.material, { brick: false }); s.at(0, 0);
    const cream = '#dcd3bd', R = 4; // +u toward the road
    s.box(cream, 0, R / 2, 0.14, 37.4, R, 0.3); s.box('#cfc6b0', 0, R, 0.5, 37.8, 0.26, 1.3); s.box('#8c2b2b', 14, 1.7, 0.4, 8, 3.2, 0.3); for (const u of [12, 15.6]) s.box('#1f2628', u, 1.7, 0.57, 2, 1.7, 0.05);
    for (const u of [3, 7.6]) { s.box('#1f2628', u, 1.9, 0.32, 1.6, 1.4, 0.05); }
    // Canvas screens round the roof terrace.
    for (let j = 0; j < 9; j++) { const u = -1 + j * 2.35; s.box(j % 2 ? '#b98f62' : '#a97f55', u, R + 1.5, 0.1 + 0.08 * (j % 3), 2.4, 2.3, 0.07, 0.03 * ((j % 3) - 1)); s.rod('#26282a', u + 1.2, R + 1.5, 0.4, 0.08, 3, 0.08); s.box('#26282a', u, R + 0.6, 0.45, 2.35, 0.05, 0.05); s.box('#26282a', u, R + 1.1, 0.45, 2.35, 0.05, 0.05); } s.box('#26282a', 9, R + 3, 0.4, 22, 0.06, 0.06); for (const u of [-2, 18]) s.box('#a97f55', u, R + 1.5, -6, 0.07, 2.3, 12);
    // Stair up to the terrace, rising away from the road.
    for (let j = 0; j < 20; j++) { const t = j / 19; s.box('#a58a72', 9.4 - t * 9, 0.14 + t * (R - 0.2), 1.9, 0.56, 0.12, 1.4); } for (const v of [1.15, 2.65]) { s.box(cream, 4.9, R / 2 - 0.05, v, 9.9, 0.34, 0.12, 0, 0, -Math.atan2(R - 0.2, 9)); s.box('#26282a', 4.9, R / 2 + 1, v, 9.9, 0.06, 0.06, 0, 0, -Math.atan2(R - 0.2, 9)); for (let j = 0; j < 18; j++) s.box('#26282a', 9.2 - j * 0.5, 0.6 + (j / 18) * (R - 0.2), v, 0.04, 0.95, 0.04); } solid.add(f, 4.9, 1.9, 9.6, 1.7);
    s.box(cream, -1.6, R - 0.2, 1.9, 3.4, 0.3, 2); s.box(cream, -3, R / 2, 2.6, 0.3, R, 0.3); solid.add(f, -3, 2.6, 0.3, 0.3); for (const k of [-3.2, 0]) s.box('#26282a', k, R + 0.55, 2.8, 0.05, 0.9, 0.05); s.box('#26282a', -1.6, R + 1, 2.8, 3.3, 0.06, 0.06); s.box('#0f1512', -1.6, R - 0.75, 2.95, 1.7, 0.6, 0.06); s.sign('OPEN', -1.6, R - 0.75, 3, 1.5, 0.5, 0, { bg: '#0f1512', fg: '#39f08a' });
    // White block with coloured bays and a strip of warm light.
    s.box('#e9e7df', -11.4, 5.2, -4, 14, 3.2, 9); s.box('#e9e7df', -11.4, 7, -3.2, 15, 0.5, 11); for (const y of [6.72, 7.26]) s.box('#ffd75a', -11.4, y, 2.34, 15.1, 0.07, 0.06); for (const k of [-1, 1]) s.box('#ffd75a', -11.4 + k * 7.5, 7, 2.34, 0.07, 0.56, 0.06);
    for (const [j, c] of ['#58c774', '#5a4ee0', '#7b53e6', '#c35ad6'].entries()) { const u = -16.5 + j * 3.4; s.box(c, u, 5.3, 0.56, 3, 2.2, 0.05); s.box('#f1efe7', u + 1.7, 5.3, 1.1, 0.3, 2.6, 1.3); s.ball('#f6f4ff', u, 4.35, 0.7, 0.5, 0.2, 0.1); } for (let j = 0; j < 6; j++) { s.box('#f1efe7', -17.6 + j * 2.5, 2, 1.1, 0.34, 4, 0.9); solid.add(f, -17.6 + j * 2.5, 1.1, 0.34, 0.9); } s.box('#f1efe7', -11.4, 4, 1, 14.4, 0.3, 1.5);
    for (let j = 0; j < 12; j++) pot(s, -18 + j * 1.5, 3.6, ['#e0a52b', '#d8552f', '#5d8c3c'][j % 3]); for (const [u, v] of [[10.6, 5.2], [-6, 5.2]]) { s.soft('#d9a91f', u, 0.45, v, 1.5, 0.12, 0.6); s.soft('#d9a91f', u, 0.8, v - 0.28, 1.5, 0.6, 0.1); for (const k of [-0.65, 0.65]) s.box('#d9a91f', u + k, 0.22, v, 0.08, 0.44, 0.5); solid.add(f, u, v, 1.5, 0.6); }
    crowd.push({ f, u: 0.6, v: 5.4, turn: 0.4, id: 29, mode: 'stand' }, { f, u: -0.2, v: 6, turn: 2, id: 41, mode: 'stand' }); keepOut.push([f, 19, 8]); sites.push(s.done());
  }
}
