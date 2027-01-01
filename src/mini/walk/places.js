import { classroomAt, fitTeaching } from './teaching';
import { inscription } from '../inscription';
import {gateOffset} from '../survey';
import { entrance } from './entrance';
import { libraryAt } from './library';
import { labAt } from './lab';
import * as T from 'three';
import { painter, student, scooter } from './models';
// Interior fit-outs sit within the existing Overture shells, in the Gate 1 frame.
// u is measured across a room, v toward the public side of its facade.
export const rooms = [
  { name: 'Main Cafeteria', x: -398.7, z: -237.5, angle: Math.PI / 2, ids: [1317, 1341], wall: 4 },
  { name: 'Administration Block', x: -205, z: -268, angle: 0, ids: [1313], wall: 16 },
];
export const corridors = [];
export const roomAt = (x, z) =>
  corridors.find((r) => r.inside(x, z)) ||
  classroomAt(x, z) ||
  libraryAt(x, z) ||
  labAt(x, z) ||
  rooms.find((r) => {
    const [u, v] = relative(r, x, z);
    return Math.abs(u) < 10.55 && v > -7.25 && v < 8.55;
  });
export const inside = (x, z) => !!roomAt(x, z);
export function relative(r, x, z) {
  return r.angle ? [r.z - z, x - r.x] : [x - r.x, z - r.z];
}
function fit(r, u, v) {
  return r.angle ? [r.x + v, r.z - u] : [r.x + u, r.z + v];
}
export const stops = [['Gate 1', -2.04, gateOffset+16.9, 0], ...rooms.map((r) => [r.name, ...fit(r, 0, 15), r.angle])];
export function texture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function landmarks(scene, obstacles) {
  const p = painter(scene),
    { place, box, soft, rod, ball, cap } = p;
  const people = [],
    trees = [],
    racks = [];
  const navy = '#123c71',
    cream = '#f1efe6',
    blue = '#145393',
    wood = '#bb7946',
    dark = '#293843',
    teal = '#085d5d';
  let offset=gateOffset;
  const block = (x, z, w, d) => obstacles.push([x - w / 2, offset+z - d / 2, x + w / 2, offset+z + d / 2]);
  function panel(x, y, z, w, h, a, paint) {
    const size = w > 4 ? 1536 : w > 1.8 ? 512 : w > 1 ? 384 : 192;
    const map = texture(size, Math.round((size * h) / w), paint);
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.25 }),
    );
    m.position.set(x, y, z+offset);
    m.rotation.y = a;
    scene.add(m);
    return m;
  }
  function sign(x, y, z, w, h, a, label, bg, fg = cream) {
    return panel(x, y, z, w, h, a, (g, W, H) => {
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);
      }
      g.fillStyle = fg;
      g.font = 'bold ' + H * 0.61 + 'px Georgia';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, W / 2, H * 0.52, W * 0.94);
    });
  }
  function planter(x, z) {
    rod('#af7351', x, 0.36, z, 1.04, 0.64, 1.04);
    rod(cream, x, 0.673, z, 1.14, 0.14, 1.14);
    ball('#477739', x, 0.79, z, 1.02, 0.51, 1.02);
    for (let k = 0; k < 12; k++)
      ball(
        ['#ffb32f', '#ee5340', '#ffe489'][k % 3],
        x + 0.365 * Math.cos(k * 2.39),
        0.93 + 0.088 * Math.sin(k),
        z + 0.365 * Math.sin(k * 2.39),
        0.21,
        0.21,
        0.21,
      );
    block(x, z, 1, 1);
  }
  place(0, offset);
  for (const s of [-1, 1]) {
    const x = s * 8.18;
    box(cream, x, 3.12, 0, 1.78, 6.24, 1.61);
    block(x, 0, 1.78, 1.61);
    box('#d0c7b2', x, 0.27, 0, 1.951, 0.54, 1.77);
    box(navy, s * 15, 1.87, 0, 12, 3.74, 0.73);
    block(s * 15, 0, 12, 0.73);
    for (let j = 0; j <= 6; j++) box(blue, s * (9 + j * 2), 1.94, 0, 0.32, 3.88, 0.94);
    for (const xx of s < 0 ? [s * 6.34, 0] : [s * 6.34]) {
      box(navy, xx, 1.59, 0, 0.54, 3.18, 0.78);
      block(xx, 0, 0.54, 0.78);
    }
    panel(x, 2.29, 0.815, 1.32, 1.32, 0, (g, w, h) => {
      g.strokeStyle = g.fillStyle = navy;
      g.scale(w / 1536, h / 1536);
      w = h = 1536;
      g.lineWidth = 50;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.47, 0, 7);
      g.stroke();
      g.textAlign = 'center';
      g.font = 'bold 320px Georgia';
      g.fillText('GATE', w / 2, h * 0.434);
      g.font = 'bold 680px Georgia';
      g.fillText('1', w / 2, h * 0.834);
    });
    planter(s * 7.16, 1.52);
    planter(s * 10.18, 1.82);
    for (let i = 0; i < 10; i++) {
      const z = -9 - i * 10.6;
      for (const side of [0, 1])
        trees.push([
          s * ((i < 3 ? 15 : 10) + side * 6 + 0.5 * Math.sin(i * 3.87)),
          z + side * 6,
          4.4 + (i % 3) * 0.5,
          i * 3 + (s + 1) + side,
        ]);
    }
  }
  entrance(p, panel, sign, block);
  box(cream, 0, 6.95, 0, 18.19, 2.08, 1.68);
  box(blue, 0, 6.064, 0, 18.37, 0.205, 1.89);
  box(navy, 0, 7.98, 0, 18.76, 0.486, 2.02);
  box(blue, 0, 8.29, 0, 19.04, 0.18, 2.21);
  sign(0, 7, 0.848, 16.69, 1.212, 0, 'UNIVERSITY OF THE PUNJAB', null, navy);
  sign(0, 6.366, 0.849, 2.95, 0.4, 0, 'ESTD. 1882', null, navy);
  panel(0, 6.95, -0.852, 17.82, 1.58, Math.PI, inscription);
  // Crown and ornamental scrollwork over the lintel
  panel(0, 9.122, 0.05, 6.24, 1.535, 0, (g, w, h) => {
    g.translate(w / 2, h);
    g.lineWidth = 14;
    g.strokeStyle = navy;
    g.fillStyle = navy;
    for (let j = 0; j < 2; j++) {
      g.beginPath();
      g.moveTo(75, 0);
      g.bezierCurveTo(295, -42, 234, -239, 359, -191);
      g.bezierCurveTo(458, -159, 332, -63, 327, -150);
      g.stroke();
      g.beginPath();
      g.moveTo(217, -70);
      g.bezierCurveTo(498, 2, 510, -174, 665, -10);
      g.stroke();
      g.scale(-1, 1);
    }
    g.beginPath();
    g.moveTo(-133, -261);
    g.lineTo(0, -363);
    g.lineTo(133, -261);
    g.quadraticCurveTo(136, -93, 0, -21);
    g.quadraticCurveTo(-136, -93, -133, -261);
    g.fill();
    g.fillStyle = cream;
    g.font = 'bold 118px Georgia';
    g.textAlign = 'center';
    g.fillText('PU', 0, -155);
  });
  offset=0;
  // Scooter parking along the entrance path.
  for (let i = 0; i < 4; i++) {
    const z = -13 - 1.35 * i;
    place(-7, z, -0.96, 0.07);
    scooter(p);
    racks.push([-7, z]);
  }
  const table = (x, z, activity, outside, id) => {
    place(x, z);
    rod(dark, 0, 0.428, 0, 0.109, 0.78, 0.109);
    rod(dark, 0, 0.12, 0, 0.61, 0.082, 0.61);
    soft('#d9ab72', 0, 0.786, 0, 1.625, 0.092, 1.08);
    block(x, z, 1.69, 2.24);
    for (const s of [-1, 1]) {
      soft(teal, 0, 0.466, 0.82 * s, 0.574, 0.124, 0.535);
      soft(teal, 0, 0.748, 1.092 * s, 0.559, 0.582, 0.095);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) rod(dark, 0.189 * i, 0.271, s * 0.82 + j * 0.188, 0.041, 0.41, 0.041);
    }
    if (activity === 'type') {
      box('#9daab6', 0, 0.85, 0.26, 0.59, 0.038, 0.344);
      box(dark, 0, 1.025, 0.078, 0.593, 0.363, 0.035, -0.179);
      box('#8bd9ea', 0, 1.025, 0.097, 0.522, 0.302, 0.011, -0.179);
    } else if (activity === 'read') {
      for (const s of [-1, 1]) {
        box(cream, s * 0.135, 0.86, 0.287, 0.267, 0.049, 0.308, 0, 0, s * 0.133);
        for (let j = 0; j < 5; j++)
          box('#6f7f94', s * 0.135, 0.887, 0.2 + j * 0.045, 0.204, 0.004, 0.009, 0, 0, s * 0.133);
      }
    } else {
      rod(cream, 0, 0.85, 0.245, 0.408, 0.039, 0.408);
      for (let i = 0; i < 4; i++)
        ball(
          i % 2 ? '#c78030' : '#e69a45',
          0.107 * Math.sin(i * 1.58),
          0.9,
          0.248 + 0.107 * Math.cos(i * 1.58),
          0.144,
          0.107,
          0.151,
        );
    }
    rod('#fbebcb', 0.417, 0.946, 0.27, 0.149, 0.23, 0.149);
    rod('#62361c', 0.417, 1.065, 0.27, 0.132, 0.01, 0.132);
    people.push({ x, z: z + 0.82, id, mode: activity, outside });
    if (activity === 'eat') {
      people.push({ x, z: z - 0.82, id: id + 5, mode: 'eat', yaw: Math.PI });
      rod(cream, 0, 0.852, -0.25, 0.411, 0.038, 0.411);
      for (let a = 0; a < 5; a++)
        ball(
          a % 2 ? '#d98733' : '#f6b449',
          0.116 * Math.sin(a * 1.26),
          0.908,
          -0.249 + 0.108 * Math.cos(a * 1.26),
          0.142,
          0.105,
          0.126,
        );
      rod('#c75938', -0.4, 0.95, -0.24, 0.161, 0.208, 0.161);
      rod('#643821', -0.4, 1.057, -0.24, 0.141, 0.01, 0.141);
    }
    if (outside) {
      rod(wood, -0.65, 1.45, 0, 0.066, 2.8, 0.066);
      cap(id % 2 ? '#c56540' : teal, -0.65, 2.94, 0, 3.98, 0.861, 3.98);
    }
  };
  for (const [i, r] of rooms.entries()) {
    const { x, z, angle } = r;
    const barrier = (u, v, w, d) => block(...fit(r, u, v), angle ? d : w, angle ? w : d);
    place(x, z, angle);
    const wall = i ? '#b77558' : '#d9bd94';
    const ceiling = i ? 5.46 : 4.29;
    const lintel = i ? 3.86 : 3.08;
    const fascia = lintel + 0.73;
    box('#f4e4ca', 0, 0.016, 0, 21.4, 0.112, 14.7);
    box(wall, 0, ceiling / 2, -7.42, 21.5, ceiling, 0.23);
    barrier(0, -7.42, 21.5, 0.25);
    box('#f0d8ad', 0, ceiling, 0, 21.7, 0.339, 14.9);
    for (let j = -10; j <= 10; j += 2) box(wood, j, ceiling - 0.24, 0, 0.086, 0.182, 14.72);
    for (const s of [-1, 1]) {
      box(wall, 10.72 * s, ceiling / 2, 0, 0.24, ceiling, 14.84);
      barrier(10.72 * s, 0, 0.3, 14.84);
      barrier(6.15 * s, 7.39, 9.14, 0.26);
      box(wall, 6.15 * s, ceiling / 2, 7.39, 9.14, ceiling, 0.21);
      for (let k = -8; k <= 8; k += 4) box('#ffffed', k, ceiling - 0.24, 3 * s, 1.44, 0.145, 0.663);
      box(teal, s * 1.65, lintel / 2, 7.94, 0.22, lintel, 1.54);
    }
    // Continuous tiled path through the open entrance and seating area.
    for (let row = 0; row < 18; row++) {
      const span = row < 4 || !i ? 10 : 2;
      for (let k = -span; k < span; k++) {
        const tint = ['#c4ae92', '#d3c4aa', '#d4bfa1', '#cdb695'][(k + 20 + row * 7 + Math.abs(k * row)) % 4];
        box(tint, k + 0.5, 0.029, 7.85 + row * 0.74, 0.991, 0.052, 0.733);
      }
    }
    for (const s of [-1, 1]) {
      box(cream, 2.06 * s, lintel / 2, 8.15, 0.37, lintel, 0.89);
      box('#96765d', 2.06 * s, 0.3, 8.15, 0.51, 0.6, 1);
      box('#1e4141', s * 1.48, lintel / 2, 8.22, 0.075, lintel, 1.41);
      for (let j = 0; j < 3; j++) box('#718d91', s * 1.44, 0.68 + 0.84 * j, 8.22, 0.04, 0.75, 1.15);
      rod('#c29654', s * 1.355, 1.35, 8.71, 0.048, 0.58, 0.048);
      const u = s * 3.28;
      rod('#a95638', u, 0.41, 9.38, 0.86, 0.75, 0.86);
      rod('#d78754', u, 0.76, 9.38, 0.97, 0.14, 0.97);
      ball('#476b37', u, 1.03, 9.38, 1.22, 0.73, 1.22);
      for (let k = 0; k < 10; k++)
        ball(
          k % 3 ? '#efa536' : '#fff3ca',
          u + 0.46 * Math.sin(k * 2.4),
          1.28 + 0.09 * Math.cos(k),
          9.38 + 0.39 * Math.cos(k * 2.4),
          0.18,
          0.18,
          0.18,
        );
      barrier(u, 9.38, 0.9, 0.9);
    }
    box('#604e42', 0, lintel, 8.27, 13.22, 0.2, 1.79);
    box(cream, 0, fascia, 8.62, 13, 1.27, 0.29);
    const [frontX, frontZ] = fit(r, 0, 8.78);
    sign(frontX, fascia, frontZ, 11.5, 1.05, angle, i ? 'ADMINISTRATION' : 'MAIN CAFETERIA', cream, navy);
    box(teal, 0, 0.604, -5.51, 17, 1.1, 1.42);
    box(cream, 0, 1.16, -5.51, 17.27, 0.114, 1.52);
    // Timber panels and shelves along the service desk.
    for (let k = -8; k <= 8; k += 0.4) box(i ? '#ae7850' : '#d29454', k, 0.61, -4.782, 0.29, 1, 0.052);
    for (const s of [-1, 1]) {
      box(wood, 10.51 * s, 1.17, -0.5, 0.22, 2.35, 12);
      for (let k = -5; k <= 5; k += 2) {
        box(cream, 10.36 * s, 3.19, k, 0.12, 1.46, 1.41);
        box(k % 3 ? '#467b77' : '#d69f54', 10.25 * s, 3.19, k, 0.115, 1.24, 1.17);
      }
      for (let k = 0; k < 3; k++) {
        box(wood, 7.41 * s, 1.95 + k * 0.8, -7.07, 3.99, 0.108, 0.71);
        for (let j = 0; j < 12; j++)
          box(
            ['#eeb658', '#44756e', '#e48159', '#dfded1'][(j + k) % 4],
            7.41 * s + j * 0.273 - 1.5,
            2.27 + k * 0.8,
            -7.07,
            0.228,
            0.52,
            0.41,
          );
      }
    }
    for (let k = -10; k < 11; k += 1.5) box('#dac9ac', k, 0.074, 0, 0.014, 0.003, 14.7);
    for (let k = -7; k < 8; k += 1.5) box('#dac9ac', 0, 0.074, k, 21.3, 0.003, 0.014);
    const light = new T.PointLight('#ffdfb6', 17, 17, 1.57);
    light.position.set(x, ceiling - 0.65, z);
    scene.add(light);
    barrier(0, -5.51, 17, 1.65);
    const [sx, sz] = fit(r, 0, -7.27);
    sign(
      sx,
      3.42,
      sz,
      9,
      1.26,
      angle,
      i ? 'STUDENT SERVICES' : 'CHAI     •     SAMOSAS     •     LASSI',
      teal,
    );
    for (let k = -7; k <= 7; k += 2) {
      if (i) {
        box(dark, k, 1.51, -5.31, 1, 0.61, 0.096);
        rod(dark, k, 1.213, -5.32, 0.088, 0.31, 0.088);
      } else {
        rod(cream, k, 1.239, -5.48, 0.85, 0.099, 0.85);
        for (let a = -2; a <= 2; a++)
          ball(k < 0 ? '#df7733' : '#79a843', k + a * 0.14, 1.348, -5.51, 0.17, 0.19, 0.18);
      }
    }
    for (const n of [-6, 5]) {
      const [a, b] = fit(r, n, -6.68);
      people.push({ x: a, z: b, id: Math.abs(n) + i, mode: 'staff', yaw: angle + Math.PI });
    }
    for (const n of [-9, 9]) {
      ball('#538438', n, 1.36, 6, 1.45, 1.7, 1.45);
      rod(wood, n, 0.465, 6, 0.88, 0.9, 0.88);
    }
    for (const n of [-8, -4, 4, 8])
      for (const v of [-1, 3.6]) {
        table(...fit(r, n, v), i ? 'type' : 'eat', false, Math.abs(n + 18) + i);
      }
  }
  for (const [j, z] of [-244, -230].entries())
    for (let k = 0; k < 2; k++) table(-386 + 4.6 * k, z, ['eat', 'read', 'type'][j + k], true, 5 + j * 3 + k);
  place(0, 0);
  for (let j = 0; j < 8; j++) {
    const z = -9 - j * 13.35;
    if (j === 3 || j === 6) {
      for (const side of [-1, 1]) {
        box(teal, side * 6.51, 2.79, z, 1.54, 0.16, 4.12);
        for (const end of [-1, 1]) {
          box(dark, side * 7, 1.38, z + 1.93 * end, 0.1, 2.76, 0.1);
          block(side * 7, z + 1.93 * end, 0.1, 0.1);
        }
      }
      continue;
    }
    for (const s of [-1, 1]) {
      const x = s * 6.38;
      for (let k = 0; k < 5; k++) box(wood, x + 0.124 * k * s, 0.494, z, 0.11, 0.07, 2.64);
      for (let k = 0; k < 3; k++) box(wood, x + 0.497 * s, 0.728 + 0.131 * k, z, 0.089, 0.1, 2.64);
      for (const side of [-1, 1]) {
        box(dark, x + 0.25 * s, 0.269, z + side * 1, 0.42, 0.42, 0.1);
        box(dark, x + 0.49 * s, 0.679, z + side * 1, 0.064, 0.69, 0.086);
      }
      block(x + 0.27 * s, z, 0.54, 2.64);
    }
  }
  const drawTeaching = fitTeaching(scene, sign);
  p.finish();
  return {
    trees,
    racks,
    draw(q, t, px, pz) {
      drawTeaching(q, t, px, pz);
      for (const { x, z, id, mode, yaw = 0 } of people) {
        if (Math.hypot(x - px, z - pz) > 40) continue;
        q.place(x, z, yaw, 0.079);
        student(q, id, 2.12 * t + id, 0, mode);
      }
    },
  };
}
