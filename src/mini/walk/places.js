import * as T from 'three';
import { painter, student, scooter } from './models';
export const rooms = [-49, -91];
export const inside = (x, z) => x > -32 && x < -16 && rooms.some((k) => Math.abs(z - k) < 12);
export const stops = [
  ['Gate 1', -2.88, 16.9, -0.046],
  ['Canteen', -9, -49, Math.PI / 2],
  ['Office', -9, -91, Math.PI / 2],
  ['Study lawn', 8.7, -49, -Math.PI / 2],
];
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
    cream = '#fff5dd',
    blue = '#145393',
    wood = '#bb7946',
    dark = '#293843',
    teal = '#085d5d';
  const block = (x, z, w, d) => obstacles.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  function panel(x, y, z, w, h, a, paint) {
    const map = texture(1536, Math.round((1536 * h) / w), paint);
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.25 }),
    );
    m.position.set(x, y, z);
    m.rotation.y = a;
    scene.add(m);
  }
  function sign(x, y, z, w, h, a, label, bg, fg = cream) {
    panel(x, y, z, w, h, a, (g, W, H) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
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
  place(0, 0);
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
      cap(blue, xx, 3.3, 0, 0.94, 0.34, 0.94);
      ball('#e4b353', xx, 3.56, 0, 0.194, 0.194, 0.194);
      for (let k = 1; k < 12; k++) rod(navy, xx, 1.26, -k * 0.231, 0.054, 2.53, 0.054);
      for (const y of [0.27, 1.2, 2.414]) box(navy, xx, y, -1.397, 0.114, 0.09, 2.8);
      block(xx, -1.45, 0.13, 2.8);
    }
    panel(x, 2.29, 0.815, 1.32, 1.32, 0, (g, w, h) => {
      g.strokeStyle = g.fillStyle = navy;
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
    for (let i = 0; i < 9; i++) {
      const z = -8 - i * 14 - (i === 3 || i === 6 ? 4.8 : 0),
        x = s * 7.64;
      rod(dark, x, 2.27, z, 0.112, 4.54, 0.112);
      rod(dark, x, 0.507, z, 0.235, 0.92, 0.235);
      ball('#fff0b1', x, 4.63, z, 0.466, 0.648, 0.466);
      cap(dark, x, 5, z, 0.617, 0.312, 0.617);
      box(teal, x + 0.414 * s, 3.49, z, 0.782, 1.413, 0.05);
      sign(x + 0.414 * s, 3.62, z + 0.032, 0.725, 0.43, 0, 'PU', teal);
      box('#deb15a', x + 0.414 * s, 2.85, z + 0.035, 0.782, 0.088, 0.04);
      if (i % 2 === 0) planter(x, z + 0.88);
      for (const side of [0, 1])
        trees.push([s * (10 + side * 6), z + side * 6, 3.8 + (i % 3) * 0.37, i * 3 + (s + 1) + side]);
    }
  }
  box(cream, 0, 6.95, 0, 18.19, 2.08, 1.68);
  box(blue, 0, 6.064, 0, 18.37, 0.205, 1.89);
  box(navy, 0, 7.98, 0, 18.76, 0.486, 2.02);
  box(blue, 0, 8.29, 0, 19.04, 0.18, 2.21);
  for (const a of [0, Math.PI]) {
    sign(0, 7, Math.cos(a) * 0.848, 16.69, 1.212, a, 'UNIVERSITY OF THE PUNJAB', cream, navy);
    sign(0, 6.366, Math.cos(a) * 0.849, 2.95, 0.4, a, 'ESTD. 1882', cream, navy);
  }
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
  // Paved forecourt, racks and garden seating
  box('#ded3b6', -17, 0.008, -70, 23, 0.095, 73);
  box('#e5d7b8', 16, 0.004, -50, 17, 0.09, 22);
  box('#dfcaa8', 15, 0.008, -50, 18, 0.083, 3.6);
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
    if (outside) {
      rod(wood, -0.65, 1.45, 0, 0.066, 2.8, 0.066);
      cap(id % 2 ? '#c56540' : teal, -0.65, 2.94, 0, 3.98, 0.861, 3.98);
    }
  };
  for (const [i, z] of rooms.entries()) {
    place(-24, z, Math.PI / 2);
    const wall = i ? '#b77558' : '#d9bd94';
    box('#f4e4ca', 0, 0.016, 0, 24, 0.112, 16);
    box(wall, 0, 2.73, -8, 24, 5.46, 0.23);
    block(-32, z, 0.3, 24);
    box('#f0d8ad', 0, 5.47, 0.65, 25, 0.339, 18.5);
    box(teal, 0, 5.65, 9.82, 25, 0.52, 0.17);
    for (let j = -11; j <= 11; j += 2) box(wood, j, 5.227, 0, 0.086, 0.182, 16);
    for (const s of [-1, 1]) {
      box(wall, 12 * s, 2.74, 0, 0.24, 5.46, 16);
      block(-24, z + s * 12, 16, 0.24);
      block(-16, z + s * 6.88, 0.24, 10.24);
      box(wall, s * 7, 0.436, 8, 10, 0.82, 0.31);
      for (let k = 2; k <= 12; k += 2) box(dark, s * k, 2.75, 8, 0.102, 5.5, 0.15);
      const win = new T.Mesh(
        new T.BoxGeometry(0.04, 3.39, 9.94),
        new T.MeshPhongMaterial({ color: '#a4dbf1', transparent: true, opacity: 0.22, depthWrite: false }),
      );
      win.position.set(-16, 2.5, z + 7 * s);
      scene.add(win);
      for (let k = -8; k <= 8; k += 4) box('#ffffed', k, 5.224, 3 * s, 1.44, 0.145, 0.663);
    }
    box(cream, 0, 4.752, 8, 24, 1.11, 0.36);
    sign(-15.79, 4.748, z, 11, 0.99, Math.PI / 2, i ? 'CAMPUS OFFICE' : 'PU  •  CANTEEN', cream, navy);
    box(teal, 0, 0.604, -5.51, 17, 1.1, 1.42);
    box(cream, 0, 1.16, -5.51, 17.27, 0.114, 1.52);
    // Timber panels and shelves along the service desk.
    for (let k = -8; k <= 8; k += 0.4) box(i ? '#ae7850' : '#d29454', k, 0.61, -4.782, 0.29, 1, 0.052);
    for (const s of [-1, 1]) {
      box(wood, 11.82 * s, 1.17, -0.5, 0.22, 2.35, 12);
      for (let k = -5; k <= 5; k += 2) {
        box(cream, 11.67 * s, 3.45, k, 0.12, 1.46, 1.41);
        box(k % 3 ? '#467b77' : '#d69f54', 11.56 * s, 3.45, k, 0.115, 1.24, 1.17);
      }
      for (let k = 0; k < 3; k++) {
        box(wood, 7.41 * s, 1.95 + k * 0.8, -7.61, 3.99, 0.108, 0.71);
        for (let j = 0; j < 12; j++)
          box(
            ['#eeb658', '#44756e', '#e48159', '#dfded1'][(j + k) % 4],
            7.41 * s + j * 0.273 - 1.5,
            2.27 + k * 0.8,
            -7.61,
            0.228,
            0.52,
            0.41,
          );
      }
    }
    for (let k = -11; k < 12; k += 1.5) box('#dac9ac', k, 0.074, 0, 0.014, 0.003, 16);
    for (let k = -7; k < 8; k += 1.5) box('#dac9ac', 0, 0.074, k, 24, 0.003, 0.014);
    const light = new T.PointLight('#ffdbaf', 39, 17, 1.57);
    light.position.set(-24, 4.2, z);
    scene.add(light);
    block(-29.51, z, 1.65, 17);
    sign(
      -31.84,
      3.42,
      z,
      9,
      1.26,
      Math.PI / 2,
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
    for (const n of [-6, 5]) people.push({ x: -30.88, z: z + n, id: Math.abs(n) + i, mode: 'staff' });
    for (const n of [-9, 9]) {
      ball('#538438', n, 1.36, 6, 1.45, 1.7, 1.45);
      rod(wood, n, 0.465, 6, 0.88, 0.9, 0.88);
    }
    for (const n of [-8, -4, 4, 8])
      for (const x of [-25, -20])
        table(x, z + n, i ? 'type' : x === -25 ? 'eat' : 'read', false, Math.abs(n + x) + i);
  }
  for (const [j, x] of [-11, 15, 21].entries())
    for (const [k, z] of [-43, -55].entries()) table(x, z, ['eat', 'read', 'type'][j], true, 5 + j * 3 + k);
  place(0, 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -14 - i * 13,
        x = 28 * s;
      if (s < 0 && i > 0) continue;
      soft('#c9b48a', x, 0.24, z, 2.55, 0.44, 9.1);
      for (let j = 0; j < 10; j++) {
        ball(j % 2 ? '#698e39' : '#597932', x, 0.65, z + j * 0.83 - 3.7, 2.38, 1.02, 1.66);
        for (let k = 0; k < 4; k++)
          ball(
            ['#ee8447', '#ffca2e', '#df5040', '#f2de9b'][(i + j + k) % 4],
            x + 0.47 * k - 0.72,
            1.065 + 0.13 * Math.sin(k),
            z + j * 0.83 - 3.7 + 0.27 * Math.cos(k),
            0.305,
            0.27,
            0.295,
          );
      }
      trees.push([x + s * 5, z, 3.47 + i * 0.21, i + 3]);
    }
  }
  for (let j = 0; j < 21; j++) trees.push([40 + (j % 3) * 5, -12 - j * 4, 3.5 + (j % 4) * 0.45, j]);
  for (let j = 0; j < 8; j++) {
    const z = -9 - j * 13.35;
    if (j === 3 || j === 6) continue;
    for (const s of [-1, 1]) {
      const x = s * 6.83;
      for (let k = 0; k < 5; k++) box(wood, x + 0.124 * k * s, 0.494, z, 0.11, 0.07, 2.64);
      for (let k = 0; k < 3; k++) box(wood, x + 0.497 * s, 0.728 + 0.131 * k, z, 0.089, 0.1, 2.64);
      for (const side of [-1, 1]) {
        box(dark, x + 0.25 * s, 0.269, z + side * 1, 0.42, 0.42, 0.1);
        box(dark, x + 0.49 * s, 0.679, z + side * 1, 0.064, 0.69, 0.086);
      }
      block(x + 0.27 * s, z, 0.54, 2.64);
    }
  }
  p.finish();
  return {
    trees,
    racks,
    draw(q, t) {
      for (const { x, z, id, mode } of people) {
        q.place(x, z, mode === 'staff' ? -Math.PI / 2 : 0, 0.061);
        student(q, id, 2.12 * t + id, 0, mode);
      }
    },
  };
}
