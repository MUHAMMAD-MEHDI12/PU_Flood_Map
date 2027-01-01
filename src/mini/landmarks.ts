import { halls as hallPlans, hostelGate } from './halls';
import { avenue, departments, doorway } from './academic';
import * as T from 'three';
import type { SceneData } from './engine';
import { Pieces } from './students';
import { masonry } from './walk/surfaces';

// Positions in the original scene grid (east, north, metres). The last pair is
// the focus, not a replacement footprint. MPPL is an estimate from the PU guide.
export const views: [string, number, number, number, number][] = [
  ['PU Main Library', 4738.5, -1438.6, 4755.85, -1452.65],
  ['Faisal Auditorium', 5041.42, -959.06, 5052.7, -1013.35],
  ['Education & Research', 5065.57, -986.43, 5090.71, -1006.87],
  ['Main Cafeteria', 4969.02, -1001.08, 4980.9, -1010.2],
  ['Habib Bank', 4955.44, -1017.33, 4939.65, -1005.05],
  ['History', 4959.19, -1052.92, 4974.85, -1065.37],
  ['Political Science', 4921.6, -1100.2, 4937.25, -1112.65],
  ['CHEP', 4782.8, -1148.8, 4767.2, -1141],
  ['GeoScape Analytics Lab', 4128.4, -2222.1, 4115.98, -2209.05],
  ['University bus', 4349.63, -2150.22, 4347.53, -2162.62],
  ['Girls Cafeteria', 4828, -1152.7, 4840.2, -1138.1],
  ['School of Biochemistry & Biotechnology', 4723.8, -1190.55, 4704.8, -1186.5],
  ['Undergraduate Studies', 4853.85, -1161.28, 4839.85, -1178.25],
  ['Department avenue', 4977.8, -1047.1, 4910.5, -1127.7],
  ['IBA', 4230, -2168.4, 4213.4, -2184.25],
  ['Jamia Masjid', 4712, -1613, 4660, -1620.5],
  ['Examination Centre', 4965.05, -877.05, 4967.95, -893.8],
  ['Masjid Near Faisal Auditorium', 5041.53, -930.53, 5034.1, -939.95],
  ['PU Health Centre', 5315.05, -1132.28, 5326.55, -1135.7],
  ['Examination Halls', 3698.7, -794.5, 3692.5, -819.84],
  ['Space Science', 3578, -2084, 3564.55, -2072.2],
  ['Faculty of Agricultural Sciences', 3968.85, -1888.55, 3954.65, -1902.63],
  ['Geography', 5056.2, -1223.2, 5043.2, -1213.3],
  ['Sir Syed Hostel', 5075.3, -1475.98, 5067.05, -1486.05],
  ['Quaid-e-Azam Hostel', 5107.9, -1651.3, 5118.05, -1638.9],
  ['Library underpass', 4848.5, -1454, 4922.4, -1516.75],
  ['South underpass', 4406.2, -1991.9, 4485.45, -2057.8],
  ['Hostel Road', 5141.5, -1706.6, 5158, -1689.3],
  ['Gate 1 · Inside', 4806, -584, 4819.4, -566.57],
  ['Hostel Gate · Halls 4 & 8', 5291.3, -1519.4, 5283.2, -1512.73],
  ['Muhammad Ali Johar Hall 4', 5131.06, -1389.86, 5138.45, -1380.41],
  ['Sultan Tipu Shaheed Hall 8', 5258.08, -1493.72, 5265.37, -1484.18],
  ['Allama Muhammad Iqbal Hall 3', 5137.78, -1400.13, 5130.1, -1409.35],
  ['Aurangzeb Alamgir Hall 7', 5238.35, -1481.02, 5230.8, -1490.35],
  ['Liaqat Ali Khan Hall 9', 5300.89, -1391.64, 5308.3, -1382.2],
  ['Salah-Ul-Din Ayubi Hall 11', 5220.83, -1326.16, 5228.15, -1316.65],
  ['Hostel Shopping Market', 4919.83, -1705.09, 4909.25, -1718.3],
  ['Hostel Shopping Center', 4974.14, -1649.78, 4986.96, -1660.99],
  ['Hall 4 lawn', 5159.41, -1353.64, 5161.3, -1339.88],
  ['Hall 8 lawn', 5286.02, -1457.17, 5287.75, -1443.39],
  ['Hostel corridor', 5096.65, -1623.99, 5116.78, -1640.45],
  ['Center for Civility & Integrity Development (CCID)', 4888.17, -1168.01, 4897.5, -1175.56],
  ['Skill Development Centre', 4884.49, -1172.56, 4893.82, -1180.11],
  ['Confucius Institute', 4881.34, -1176.45, 4890.67, -1184],
  ['Institute of Zoology', 4901.9, -1200.18, 4900.03, -1202.37],
  ['Institute of Botany', 4949.32, -1236.44, 4945.33, -1241.11],
];
export function openView(x: number, y: number, r: number) {
  if(Math.hypot(x-4747,y+1445)<14)return false;
  // Keep the covered passage and tiled forecourt free of tree trunks.
  const alongScience = (x - 4894.8) * 0.76 - (y + 1197.9) * 0.65;
  const offset = (x - 4894.8) * 0.65 + (y + 1197.9) * 0.76;
  if (alongScience > -2 && alongScience < 94 && offset >= -1 && offset < 7.2) return false;
  if (Math.hypot(x - 4887, y + 1175) < 12) return false;
  const east = x - 5166.9,
    north = y + 1417;
  const along = -0.818 * east + 0.575 * north;
  if (along >= -1 && along <= 58 && Math.abs(0.575 * east + 0.818 * north) < 6.3) return false;
  if (Math.hypot(x - 5161.5, y + 1695) < 6) return false;
  if (Math.hypot(x - 4966, y + 881) < 10) return false;
  if (Math.hypot(x - 4347.53, y + 2162.62) < 12) return false;
  for (const [, a, b, u, v] of views) {
    const dx = u - a,
      dy = v - b,
      t = T.MathUtils.clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), -0.32, 1.06);
    if (Math.hypot(x - a - t * dx, y - b - t * dy) < Math.min(r, 5) + 3.6) return false;
  }
  return true;
}
// OSM residential hall relations 16671568–81, 16671674–75 and named halls.
const halls = new Set([
  1496, 1504, 1483, 1502, 1470, 1523, 1524, 1477, 1657, 1633, 1538, 1537, 1646, 1588, 1642, 1590, 1586, 1625,
  1631, 1612, 1549, 881, 1039, 1603, 1617, 905, 1550, 1551, 1431, 1437,
]);
const heights: Record<number, number> = {
  1510: 4.5,
  1380: 10.8,
  1317: 4.5,
  1341: 4.5,
  1316: 4.3,
  1340: 4.3,
  1371: 9.1,
  1442: 4.92,
  1367: 6.4,
  1315: 8.97,
  1319: 6.5,
  1713: 7.2,
  1708: 10.8,
  737: 5.9,
  698: 5.6,
  1556: 5.9,
  1396: 5.3,
  1445: 11.76,
  1447: 10.8,
  1448: 4.1,
  1449: 10.5,
  1472: 15.2,
  1333: 14.6,
  498: 5.1,
  638: 4.95,
  1425: 0.13,
  861: 5.7,
  775: 9.8,
  869: 8.4,
  290: 12.6,
  581: 11.7,
};
// Single-storey cafés and shops curving round the old cricket oval.
const market = (id: number) => id >= 1751 && id <= 1762;
// Single-storey bungalows of the staff colony, right of the Gate 1 road.
export function bungalow(b: SceneData['buildings'][number], id: number) {
  if (id > 1310 || !b.r.length) return false;
  const n = b.r.length / 2;
  let x = 0, y = 0, area = 0;
  for (let i = 0; i < n; i++) {
    const [p, q] = [b.r[2 * i], b.r[2 * i + 1]], [u, v] = [b.r[(2 * i + 2) % (2 * n)], b.r[(2 * i + 3) % (2 * n)]];
    x += p / n; y += q / n; area += (p * v - u * q) / 2;
  }
  return x > 4380 && x < 4830 && y > -930 && y < -560 && (x - 4820) * 0.786 - (y + 567) * 0.618 < 0 && Math.abs(area) < 700;
}
export function styleBuilding(b: SceneData['buildings'][number], id: number) {
  if (id === 1453) return { ...b, h: 9.06 };
  if (market(id)) return { ...b, h: 4.3 };
  if (bungalow(b, id)) return { ...b, h: 3.7, c: id % 3 === 1 ? 1 : 0 };
  if (heights[id]) return { ...b, h: heights[id], c: 1 };
  // Cap ordinary blocks at three storeys. Keep smaller footprints low and
  // preserve the separate architectural models above.
  const floors = Math.min(3, Math.max(halls.has(id) ? 2 : 1, Math.round(b.h / 3.6)));
  return { ...b, h: floors * 3.6, c: halls.has(id) ? 1 : b.c };
}
export function plainShell(id: number) {
  return !!heights[id] || halls.has(id);
}
type Project = (x: number, y: number, h: number) => T.Vector3;
const cream = '#eee6d5',
  stone = '#cbc8bc',
  glass = '#223b47',
  navy = '#123875',
  brick = '#9e4936',
  gold = '#efbd53';

export function architecture(
  scene: T.Scene,
  data: SceneData,
  world: Project,
  terrain?: (x: number, y: number) => number,
) {
  const groups: T.Group[] = [];
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const ctx = tile.getContext('2d')!;
  ctx.fillStyle = '#887e72';
  ctx.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < 4; i++) {
      const v = 205 + Math.round(13 * Math.sin(j * 53 + i * 78));
      ctx.fillStyle = 'rgb(' + v + ',' + (v - 9) + ',' + (v - 22) + ')';
      ctx.fillRect(i * 64 + (j % 2) * 32, j * 32, 63, 31);
    }
  const texture = new T.CanvasTexture(tile);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  const paving = new T.MeshLambertMaterial({ map: texture });
  // Split by landmark so close-up detailing is culled in a single step.
  function shop(id: number) {
    const r = data.buildings[id].r;
    let base = 0;
    if (terrain) {
      base = Infinity;
      for (let j = 0; j < r.length; j += 2) base = Math.min(base, terrain(r[j], r[j + 1]));
    }
    const group = new T.Group();
    group.name = 'PU ' + id;
    scene.add(group);
    groups.push(group);
    const shapes = new Map<string, Pieces>();
    let m = new T.Matrix4();
    const shape = (key: string) => {
      if (!shapes.has(key)) {
        const geo =
          key === 'box'
            ? new T.BoxGeometry()
            : key === 'leaf'
              ? new T.IcosahedronGeometry(0.5, 0)
              : new T.CylinderGeometry(0.5, 0.5, 1, 16);
        const mesh = new Pieces(
          key === 'box' ? (halls.has(id) && !hallPlans.some((p) => p.id === id) ? 750 : 2600) : 460,
          geo,
        );
        if (key === 'box') masonry(mesh.material as T.Material);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
        shapes.set(key, mesh);
      }
      return shapes.get(key)!;
    };
    function frame(x: number, y: number, nx: number, ny: number) {
      const o = world(x, y, base),
        n = world(x + nx, y + ny, base).sub(o);
      m = new T.Matrix4().makeRotationY(Math.atan2(n.x, n.z)).setPosition(o);
      group.userData.anchor ??= o;
    }
    function wall(i: number, t = 0.5) {
      const j = i * 2,
        k = (j + 2) % r.length,
        dx = r[k] - r[j],
        dy = r[k + 1] - r[j + 1],
        l = Math.hypot(dx, dy);
      frame(r[j] + dx * t, r[j + 1] + dy * t, -dy / l, dx / l);
      return l;
    }
    function box(
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      tilt = 0,
      yaw = 0,
      roll = 0,
    ) {
      shape('box').part(m, c, x, y, z, w, h, d, tilt, yaw, roll);
    }
    function post(c: string, x: number, y: number, z: number, d: number, h: number) {
      shape('post').part(m, c, x, y, z, d, h, d);
    }
    function label(
      lines: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      bg: string,
      fg: string,
      serif = false,
    ) {
      const canvas = document.createElement('canvas');
      canvas.width = w <= 2.1 ? 128 : w < 4 ? 512 : 1024;
      canvas.height = Math.round((canvas.width * h) / w);
      const g = canvas.getContext('2d')!,
        H = canvas.height;
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, canvas.width, H);
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = fg;
      const words = lines.split('|');
      g.font = 'bold ' + Math.floor((H * 0.72) / words.length) + (serif ? 'px Georgia,serif' : 'px Arial');
      words.forEach((s, i) =>
        g.fillText(s, canvas.width / 2, H * (0.53 + (0.89 * (i - (words.length - 1) / 2)) / words.length), canvas.width * 0.943),
      );
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: !bg }));
      mesh.applyMatrix4(m.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)));
      group.add(mesh);
    }
    function shrub(x: number, y: number, z: number, w: number, h: number) {
      for (const s of [-1, 0, 1]) {
        shape('leaf').part(
          m,
          ['#466b2d', '#60803b', '#779043'][s + 1],
          x + s * w * 0.18,
          y + s * h * 0.08,
          z + 0.14 * s,
          w * 0.78,
          h * 0.91,
          w * 0.82,
          0.07,
          s,
          0.07 * s,
        );
      }
    }
    function garden(x: number, z: number) {
      box('#648437', x, 0.29, z, 4.5, 0.54, 0.88);
      for (let j = 0; j < 21; j++) {
        const a = x + 2 * Math.sin(18 * j),
          b = z + 0.32 * Math.cos(11 * j);
        shape('leaf').part(
          m,
          j % 3 ? '#f99921' : '#fac833',
          a,
          0.58 + 0.08 * Math.sin(j),
          b,
          0.31,
          0.27,
          0.3,
        );
      }
      post('#886348', x, 2.45, z, 0.33, 4.9);
      for (let k = 0; k < 13; k++) {
        const a = k * 2.4;
        for (let j = 0; j < 3; j++) {
          const radius = 0.45 + j * 0.81;
          shape('leaf').part(
            m,
            ['#37663c', '#558440', '#719347'][k % 3],
            x + radius * Math.sin(a),
            5.1 + 0.37 * Math.sin(k * 4) - 0.32 * j * (j - 1),
            z + radius * Math.cos(a),
            0.62,
            0.24,
            1.55,
            -0.6 + j * 0.8,
            a,
          );
        }
      }
    }
    function window(x: number, y: number, w: number, z = 0.18) {
      box(glass, x, y, z, w, 1.85, 0.12);
      box(stone, x, y, z + 0.09, 0.074, 1.86, 0.08);
      box(cream, x, y + 0.93, z + 0.15, w + 0.28, 0.14, 0.54);
    }
    function door(x: number, z = 0.23) {
      box('#25292a', x, 1.58, z, 3.34, 3.16, 0.14);
      for (let i = -8; i <= 8; i++) box('#988d76', x + i * 0.2, 1.58, z + 0.1, 0.036, 3.16, 0.046);
    }
    function lattice(x: number, y: number, z: number, w: number, h: number) {
      box('#534742', x, y, z, w, h, 0.13);
      for (let a = -w / 2; a <= w / 2; a += 0.48) box(cream, x + a, y, z + 0.13, 0.11, h, 0.18);
      for (let a = -h / 2; a <= h / 2; a += 0.37) box(cream, x, y + a, z + 0.14, w, 0.094, 0.2);
    }
    function pointed(x: number, y: number, z: number, w: number, h: number, depth: number) {
      for (const s of [-1, 1]) {
        box(cream, x + (s * w) / 2, y + h * 0.35, z, 0.29, h * 0.7, depth);
        box(
          cream,
          x + (s * w) / 4,
          y + h * 0.85,
          z,
          Math.hypot(w / 2, h * 0.3) + 0.16,
          0.31,
          depth,
          0,
          0,
          -s * Math.atan2(h * 0.3, w / 2),
        );
      }
    }
    function path(w: number, d: number, z: number, height = 0.056) {
      if (terrain) return;
      const geo = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 2.6, (uv.getY(i) * d) / 2.6);
      const plane = new T.Mesh(geo, paving);
      plane.receiveShadow = true;
      plane.applyMatrix4(m.clone().multiply(new T.Matrix4().makeTranslation(0, height, z)));
      group.add(plane);
    }
    function walkers(width: number, z: number, covered = false) {
      group.userData.walkers = { width, z, covered, m: m.clone() };
    }
    function finish() {
      for (const mesh of shapes.values()) {
        if (mesh.count > mesh.instanceMatrix.count) throw Error('Insufficient detail capacity for ' + id);
        mesh.finish();
        mesh.computeBoundingSphere();
        mesh.frustumCulled = true;
      }
    }
    return {
      frame,
      path,
      walkers,
      wall,
      box,
      post,
      label,
      garden,
      shrub,
      window,
      door,
      lattice,
      pointed,
      finish,
      group,
      get matrix() {
        return m;
      },
    };
  }
  // The blue hall and IER share a multipart Overture shell. Work in the
  // auditorium's frame, with +X toward the cafeteria and +Z into the forecourt.
  {
    const { frame, box, post, label, garden, lattice, finish, walkers } = shop(1472);
    function tiledFace(width: number, n: number, front: boolean) {
      const bay = width / n;
      box(navy, 0, 9.48, 0.35, width, 11.23, 0.54);
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) / 2) * bay;
        box(j % 3 ? '#209ace' : '#2294c5', x, 9.63, 0.63, bay - 0.38, 10.22, 0.16);
        box('#154578', x, 6.06, 0.743, bay - 0.36, 0.18, 0.08);
        for (const i of [-1, 0, 1]) box(navy, x + i * bay * 0.28, 5.27, 0.736, 0.089, 1.53, 0.07);
        for (let k = 0; k < 12; k++)
          box(
            ['#f7d46a', '#ecf7f6', navy, '#bd6446'][k % 4],
            x + 0.36 * bay * Math.sin(k * 8 + j * 3),
            6.65 + ((k * 3.17 + j * 1.83) % 7.42),
            0.745,
            0.2,
            0.2,
            0.035,
          );
        // Shadowed ground-floor bays, concrete screens and the open stair.
        box('#495759', x, 1.96, 0.22, bay, 3.92, 0.17);
        box('#324246', x, 3.55, 0.36, bay, 0.62, 0.24);
        if ((front && (j === n - 3 || j === 2)) || (!front && j === 2))
          lattice(x, 1.96, 0.41, bay - 0.43, 3.61);
        if (front && j === n - 2) {
          for (let i = 0; i < 17; i++)
            box(stone, x + 1.98 - i * 0.245, 0.1 + i * 0.205, 0.97, 0.26, 0.2, 1.02);
          box(cream, x, 1.75, 1.49, 5.41, 0.3, 0.13, 0, 0, -0.697);
          box('#263539', x, 2.57, 1.49, 5.3, 0.061, 0.068, 0, 0, -0.697);
        }
      }
      for (let j = 0; j <= n; j++)
        box(cream, (j - n / 2) * bay, 7.64, front ? 0.915 : 0.688, 0.33, 15.25, front ? 1.33 : 0.51);
      for (const y of [4.15, 15.12]) box(cream, 0, y, 0.88, width + 0.48, 0.5, 1.93);
      if (front)
        label(
          'FAISAL|AUDITORIUM',
          (bay * (n - 1)) / 2,
          9.94,
          0.83,
          bay - 0.72,
          1.76,
          '#209ace',
          '#fffbe4',
          true,
        );
    }
    frame(5052.7, -1013.35, 0.631, 0.776);
    tiledFace(51.6, 11, true);
    walkers(20, 5.4);
    box('#b3b3a9', 0, 15.33, -14, 51.9, 0.27, 29.4);
    for (let j = -2; j <= 2; j++) post('#686364', j * 8, 15.72, -14, 1.24, 0.56);
    if (!terrain) {
      box('#918d80', 0, 0.006, 15.9, 50, 0.086, 31.3);
      for (let s = -1; s <= 1; s += 2) {
        box('#bca989', s * 25, 0.054, 15.9, 0.16, 0.064, 31.3);
        box('#d2c19e', s * 25.6, 0.05, 15.9, 1, 0.04, 31.3);
      }
      for (let k = -7; k <= 7; k++) {
        if (Math.abs(k) < 2) continue;
        box('#f6c353', k * 3, 0.059, 20, 0.101, 0.012, 5.7);
      }
      for (const s of [-1, 1]) {
        box('#748c49', 17 * s, 0.084, 9, 14, 0.12, 2.2);
        garden(17 * s, 8.5);
        for (let j = 0; j < 14; j++)
          box(j % 2 ? '#f9c543' : '#34302b', s * (10.5 + j), 0.136, 10.12, 1, 0.22, 0.26);
      }
    }
    frame(5023.65, -1008.25, -0.776, 0.631);
    tiledFace(29.45, 6, false);
    finish();
  }
  {
    const { frame, box, post, label, lattice, shrub, finish, walkers, path } = shop(1333);
    frame(5090.71, -1006.87, -0.776, 0.631);
    // The long IER elevation faces the side of the forecourt.
    const trim = '#e7d6be',
      terracotta = '#ad5736';
    box(terracotta, 0, 7.58, 0.46, 58.3, 15.1, 0.5);
    box(trim, 0, 15.19, 0.75, 58.56, 0.46, 1.48);
    box('#484c4c', 0, 2.55, 0.84, 58, 5.1, 0.27);
    for (let j = -7; j <= 7; j++) {
      const x = j * 3.81;
      box(terracotta, x, 2.03, 1, 3.63, 4.05, 0.22);
      box('#613925', x, 1.72, 1.16, 1.75, 3.38, 0.18);
      box('#af804e', x, 2.06, 1.24, 0.86, 3.7, 0.14);
      for (let k = 1; k < 5; k++) box(trim, x, k * 0.78, 1.33, 0.92, 0.08, 0.06);
      box(trim, x - 1.89, 2.55, 3.1, 0.31, 5.12, 0.39);
      if (j % 2 === 0) {
        box('#ccc2a4', x + 0.99, 4.04, 1.43, 1.03, 0.72, 0.6);
        box('#544b43', x + 0.99, 4.04, 1.75, 0.52, 0.51, 0.06);
      }
      if (Math.abs(j) > 2) lattice(x, 9.53, 0.89, 3.7, 6.78);
    }
    box(trim, 0, 5.05, 2.23, 58.34, 1.24, 3.12);
    box('#b65e38', 0, 9.86, 1.49, 19.8, 8.74, 1.26);
    for (let j = 0; j < 50; j++) {
      box('#a55734', 0, 5.76 + j * 0.166, 2.131, 19.73, 0.018, 0.024);
      for (let k = -5; k <= 5; k++)
        box('#bd6942', k * 1.69 + 0.39 * (j % 3), 5.82 + j * 0.166, 2.13, 0.85, 0.13, 0.02);
    }
    box(trim, 0, 14.26, 1.65, 20.14, 0.57, 1.7);
    box('#574532', 0, 14.92, 1.07, 11.37, 0.84, 0.54);
    box('#654d3c', 0, 15.54, 1.13, 12.1, 0.24, 2.36);
    for (const s of [-1, 1]) {
      box('#71432d', 23.2 * s, 6, 3.1, 11.7, 11.97, 4.18);
      for (let k = 0; k < 3; k++) {
        const x = s * (19.36 + k * 3.76);
        lattice(x, 8.5, 5.17, 3.5, 5.57);
        box('#393535', x, 2.27, 5.18, 3.52, 4.5, 0.16);
        for (let i = -5; i <= 5; i++) box(stone, x + i * 0.294, 2.27, 5.36, 0.046, 4.5, 0.087);
      }
      box(trim, 23.2 * s, 11.83, 3.19, 12, 0.6, 4.87);
      box(trim, 23.2 * s, 5.06, 4.16, 12, 1.24, 2.74);
      for (let j = 0; j < 5; j++) {
        const x = s * (4.6 + j * 3.15);
        post('#664734', x, 1, 6, 0.12, 1.83);
        shrub(x, 1.61, 6, 1.69, 1.78);
      }
    }
    label('FACULTY OF EDUCATION', 0, 10.98, 2.22, 14.99, 1.57, '', '#fff6e1', true);
    label('INSTITUTE OF EDUCATION AND RESEARCH', 0, 5.04, 3.81, 29.2, 1.23, trim, '#12477b', true);
    path(56, 5.32, 3.1, 0.064);
    path(6.5, 15, 13.25, 0.066);
    walkers(16, 4.2);
    finish();
  }
  // OSM node 526681507 sits within footprint 1713. The road is just
  // seven metres from its front, so keep the covered entry behind the kerb.
  {
    const { wall, box, post, label, window, lattice, shrub, path, walkers, finish } = shop(1713);
    const teal = '#146860',
      white = '#f3eee0',
      blue = '#226389';
    for (const side of [0, 1, 2, 3, 5]) {
      const width = wall(side);
      const n = Math.max(1, Math.round(width / 4.5)),
        span = width / n;
      box('#ad6354', 0, 3.58, 0.112, width, 7.16, 0.24);
      for (const y of [0.36, 3.58, 7.15]) box(white, 0, y, 0.29, width + 0.15, 0.28, 0.58);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5 - n / 2) * span;
        box(white, x - span / 2, 3.62, 0.265, 0.23, 7.25, 0.51);
        if (side === 3 && Math.abs(x) < 1) continue;
        for (const y of [1.89, 5.46]) {
          if ((i === 0 || i === n - 1) && span > 3.6) lattice(x, y, 0.31, span - 0.56, 2.86);
          else {
            window(x, y, span * 0.71, 0.32);
            box(cream, x, y + 0.5, 0.425, span * 0.71, 0.06, 0.08);
            for (const s of [-1, 1]) box(white, x + s * span * 0.22, y, 0.42, 0.06, 1.86, 0.07);
          }
        }
      }
    }
    wall(3);
    box('#193d47', 0, 1.55, 0.35, 4.24, 3, 0.18);
    for (const s of [-1, 1]) {
      box('#366070', s * 0.71, 1.51, 0.48, 1.36, 2.69, 0.11);
      box(white, s * 0.71, 1.12, 0.58, 1.37, 0.073, 0.078);
      post(white, s * 0.14, 1.32, 0.65, 0.06, 0.55);
      post(blue, s * 3.55, 1.58, 2.82, 0.16, 3.16);
      box('#dfded1', s * 3.16, 0.41, 2.2, 0.69, 0.69, 0.69);
      shrub(s * 3.16, 1, 2.2, 0.9, 1.15);
      for (let j = 0; j < 12; j++) shrub(s * (4.5 + j * 1.18), 0.56, 1.19, 1.56, 1.02);
      box(teal, s * 1.42, 0.61, 1.89, 0.066, 0.074, 2.98, 0.068);
      for (const z of [0.66, 2, 3.28]) post(teal, s * 1.42, 0.36, z, 0.055, 0.75);
    }
    box(stone, 0, 0.12, 1.86, 2.94, 0.18, 3.06, 0.06);
    box(blue, 0, 3.15, 1.65, 8.3, 0.16, 3.5, 0.035);
    for (let i = -18; i <= 18; i++) box('#6c9fb1', i * 0.225, 3.25, 1.65, 0.042, 0.046, 3.47, 0.035);
    box(white, 0, 3.58, 3.35, 8.44, 1.19, 0.22);
    label('PU HEALTH CENTRE', 0.54, 3.58, 3.48, 7.15, 1.05, teal, '#ffffff');
    for (const size of [0.22, 0.82]) box(teal, -3.6, 3.58, 3.49, size, 1.04 - size, 0.08);
    box(white, 0, 5.61, 0.42, 3.55, 2.81, 0.25);
    label('جامعہ پنجاب', 0, 5.66, 0.56, 3.39, 1.44, white, teal);
    path(8.3, 3.9, 2.02);
    walkers(8, 3.58);
    finish();
  }
  // The shared entrance is on the side lane, clear of Hostel Road. Visitors
  // pass the open iron leaves before turning right for either gallery.
  {
    const { box, frame, post, label, shrub, finish } = shop(1504);
    const { east, north, nx, ny } = hostelGate;
    frame(east, north, nx, ny);
    const iron = '#171c20',
      pillar = '#e1daca',
      cap = '#b1a997';
    for (const s of [-1, 1]) {
      for (const u of [4.9, 8.65, 12.4]) {
        const h = u === 4.9 ? 3.36 : 2.36;
        box(pillar, u * s, h / 2, 0, 0.69, h, 0.76);
        box(cap, u * s, 0.17, 0, 0.84, 0.34, 0.88);
        box(cap, u * s, h, 0, 0.87, 0.12, 0.92);
        box(cream, u * s, h + 0.1, 0, 0.78, 0.09, 0.81);
      }
      post(iron, s * 4.9, 3.67, 0, 0.14, 0.43);
      box('#fff8d8', s * 4.9, 3.94, 0, 0.41, 0.46, 0.41);
      box(iron, s * 4.9, 4.21, 0, 0.52, 0.09, 0.52);
      for (const dx of [-0.19, 0.19]) box(iron, s * 4.9 + dx, 3.95, 0.2, 0.035, 0.49, 0.035);
      for (const u of [6.775, 10.525]) {
        box('#904737', s * u, 0.52, 0, 3.12, 1.04, 0.43);
        for (let i = 1; i < 8; i++) box('#b1705d', s * u, i * 0.13, 0.22, 3.13, 0.016, 0.018);
        box(cap, s * u, 1.08, 0, 3.21, 0.113, 0.54);
        for (const y of [1.19, 2.07]) box(iron, u * s, y, 0, 3.1, 0.066, 0.084);
        for (let i = -8; i <= 8; i++) post(iron, s * u + i * 0.175, 1.66, 0, 0.047, 1.13);
      }
      // Hinges, horizontal rails and close-set vertical bars, swung inward.
      for (const z of [-0.17, -4.39]) box(iron, s * 4.48, 1.39, z, 0.15, 2.67, 0.14);
      for (const y of [0.14, 0.87, 2.34, 2.58]) box(iron, 4.48 * s, y, -2.28, 0.12, 0.092, 4.33);
      box('#21282b', s * 4.48, 0.49, -2.28, 0.092, 0.72, 4.23);
      for (let j = 0; j < 16; j++) {
        const z = -0.29 - j * 0.265;
        post(iron, 4.48 * s, 1.77, z, 0.04, 1.89);
        post(iron, s * 4.48, 2.74, z, 0.094, 0.109);
      }
      box(iron, s * 4.48, 1.6, -2.28, 0.08, 0.087, 4.42, 0.32);
      for (let j = 0; j < 5; j++) shrub(s * (9.03 + j * 0.68), 0.5, 0.84, 1.04, 0.95);
    }
    label('HALLS  4 & 8', 6.78, 0.62, 0.33, 3.03, 0.76, '#174b43', '#fff8df');
    label('←  Halls 7 & 3', -6.78, 0.62, 0.33, 3.03, 0.76, navy, '#ffffff');
    // A small direction board just inside the gate faces incoming students.
    frame(east - nx * 12 - ny * 5.36, north - ny * 12 + nx * 5.36, nx, ny);
    post('#565452', 0, 1.59, 0, 0.092, 3.18);
    label('Hall 8   →', 0, 2.94, 0.1, 2.73, 0.66, navy, '#ffffff');
    label('Hall 4   ↑', 0, 2.22, 0.1, 2.73, 0.66, navy, '#ffffff');
    finish();
  }

  // The small mosque follows the Examination Centre on the route from Gate 1.
  for (const [id, side, title] of [
    [1319, 3, 'Masjid near Faisal Auditorium'],
    [737, 2, 'Masjid PU'],
    [698, 3, 'Jamia Masjid Ayesha Sidiqa'],
    [1556, 2, 'Colony Masjid'],
    [1396, 1, 'IQTM Masjid'],
  ] as const) {
    const { wall, box, label, pointed, post, lattice, path, finish, group } = shop(id);
    const w = wall(side),
      h = data.buildings[id].h;
    const green = '#166054',
      gold = '#c69e50';
    box('#e8dcc1', 0, h / 2, 0.22, w, h, 0.6);
    box(green, 0, h - 0.17, 0.54, w, 0.24, 0.19);
    box(gold, 0, h - 0.39, 0.56, w, 0.085, 0.21);
    const cols = w > 18 ? 2 : w > 11 ? 1 : 0;
    for (let i = -cols; i <= cols; i++) {
      const x = i * 3.73;
      box('#183f40', x, 1.54, 0.61, 2.75, 3.07, 0.26);
      if (i) lattice(x, 1.58, 0.81, 2.54, 2.8);
      else for (const s of [-1, 1]) box('#91603b', s * 0.625, 1.35, 0.78, 1.19, 2.65, 0.14);
      pointed(x, 0, 1, 3.22, 4.01, 0.46);
    }
    const span = Math.min(w - 0.4, Math.max(7, title.length * 0.38));
    box(cream, 0, 4.44, 0.78, span + 0.35, 1.21, 0.88);
    label(title, 0, 4.44, 1.252, span, 1, green, '#fff3d4');
    const approach = id === 1319 ? 7.8 : 3;
    path(3.6, approach, approach / 2);
    const radius = Math.min(3.22, w * 0.21);
    const dome = new T.Mesh(
      new T.SphereGeometry(radius, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.51),
      new T.MeshLambertMaterial({ color: '#327866' }),
    );
    const a = doorway(data.buildings[id].r, side, 0.5);
    const at = world(a.east - a.nx * radius * 1.38, a.north - a.ny * radius * 1.38, 0);
    dome.position.copy(group.userData.anchor);
    dome.position.x = at.x;
    dome.position.z = at.z;
    dome.position.y += h + 0.7;
    group.add(dome);
    post(cream, 0, h + 0.34, -radius * 1.38, radius * 2.09, 0.82);
    post(gold, 0, h + radius + 1.05, -radius * 1.38, 0.105, 1.12);
    const l = w * 0.45;
    post(cream, l, h * 0.63, 0.39, 0.8, h * 1.26);
    post(green, l, h * 1.26, 0.39, 1.13, 0.34);
    post(cream, l, h * 1.26 + 0.55, 0.39, 0.62, 0.88);
    post(gold, l, h * 1.26 + 1.18, 0.39, 0.14, 0.6);
    finish();
  }
  {
    // A point sign avoids reclassifying the adjacent Mathematics block.
    const { frame, label, post, finish } = shop(1460);
    frame(5039.71, -1295.02, 0.7071, -0.7071);
    for (const s of [-1, 1]) post('#625849', s * 1.46, 1.43, 0, 0.084, 2.86);
    label('Math Department|Masjid', 0, 2.63, 0.058, 3.6, 1.16, '#166054', '#fff5d1');
    finish();
  }
  // Direction boards at the turn from the Gate 1 approach.
  {
    const { frame, post, label, finish } = shop(1315);
    frame(4955.9, -866.4, -0.79, 0.613);
    for (const side of [-1, 1]) post('#535c63', side * 1.57, 1.58, 0, 0.095, 3.16);
    label('Examination Centre   →', 0, 3.1, 0.1, 4.78, 0.83, navy, '#ffffff');
    label('Masjid   ↑', 0, 2.21, 0.1, 4.78, 0.83, navy, '#ffffff');
    finish();
  }
  // Gate 1 approach, separate from the Examination Halls off Wahdat Road.
  {
    const { wall, box, label, path, post, shrub, walkers, finish } = shop(1315);
    const beige = '#ffebc8',
      coral = '#d86650',
      trim = '#ffc3a2',
      blue = '#153a53';
    for (let side = 0; side < 4; side++) {
      const len = wall(side);
      box(beige, 0, 4.48, 0.11, len + 0.28, 8.96, 0.32);
      box('#a44231', 0, 9.02, 0.15, len + 0.39, 0.14, 0.49);
      const vents = Math.floor(len / 0.55);
      for (let j = 0; j < vents; j++)
        box('#754131', (j - (vents - 1) / 2) * 0.55, 8.56, 0.28, 0.106, 0.235, 0.09);
      const bays = Math.floor((len - 1.8) / 4.5);
      for (let k = -bays; k <= bays; k++) {
        if (side === 2 && Math.abs(k) < 2) continue;
        for (let f = 0; f < 3; f++) {
          const x = k * 2.25,
            y = f * 2.65 + 1.54;
          box('#132b36', x, y, 0.306, 1.46, 1.6, 0.12);
          for (const s of [-1, 1]) box(blue, x + s * 0.337, y, 0.38, 0.623, 1.51, 0.051);
          box('#406780', x, y + 0.44, 0.42, 1.31, 0.035, 0.033);
          box('#a0886b', x, y - 0.81, 0.4, 1.54, 0.086, 0.27);
        }
      }
    }
    wall(2);
    for (const s of [-1, 1]) {
      for (const z of [0.77, 2.53]) box(coral, 2.1 * s, 2.77, z, 0.46, 5.54, 0.56);
      box(coral, 2.1 * s, 5.55, 1.55, 0.5, 0.96, 2.54);
      box('#fff1d9', s * 2.1, 6.06, 1.55, 0.56, 0.12, 2.7);
      box('#2b5960', s * 0.58, 1.26, 0.62, 1.13, 2.4, 0.18);
      box('#c3d6cc', s * 0.57, 1.12, 0.73, 1.13, 0.084, 0.08);
      post(cream, s * 0.091, 1.06, 0.77, 0.049, 0.45);
      box('#e6e4d5', s * 0.47, 1.59, 0.732, 0.35, 0.44, 0.04);
      box('#506622', s * 4.05, 0.32, 0.89, 3.04, 0.5, 0.85);
      for (let k = 0; k < 7; k++) shrub(s * (2.75 + k * 0.443), 0.55, 0.93, 0.55, 0.58);
      for (let k = 0; k < 9; k++)
        box(k % 2 ? '#e8b425' : '#252b2c', s * (2.32 + k * 0.41), 0.13, 1.5, 0.41, 0.23, 0.22);
      for (const x of [1.29, 2.93]) {
        box('#dededa', x * s, 6.92, 0.61, 0.77, 0.59, 0.52);
        box('#737776', x * s, 6.92, 0.891, 0.44, 0.43, 0.06);
        for (let j = -2; j < 3; j++) box(cream, x * s, 6.92 + j * 0.077, 0.93, 0.43, 0.023, 0.022);
      }
    }
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.083,
        z = Math.cos(a) * 4.5 - 3.12,
        x = Math.sin(a) * 4.5;
      box(beige, x, 8.53, z, 0.395, 1.02, 0.36, 0, a);
      box(coral, x, 9.02, z, 0.41, 0.099, 0.39, 0, a);
      box('#133c52', x, 4.03, z, 0.39, 1.78, 0.14, 0, a);
      box(beige, x, 2.78, z, 0.412, 0.79, 0.37, 0, a);
    }
    label('EXAMINATION CENTRE', 0, 2.81, 1.61, 3.36, 0.48, '', '#192b39', true);
    box(coral, 0, 5.55, 2.54, 4.59, 1.07, 0.59);
    box(trim, 0, 6.12, 2.56, 4.83, 0.13, 0.68);
    label(
      'DEPARTMENT OF EXAMINATIONS|University of the Punjab',
      0,
      5.56,
      2.85,
      4.39,
      0.84,
      '',
      '#fff5df',
      true,
    );
    for (let j = 0; j < 3; j++) box('#373b43', 0, 0.083 + j * 0.115, 3.17 - j * 0.358, 4.05, 0.137, 0.46);
    box('#1863a1', -2.86, 0.47, 2.41, 0.5, 0.92, 0.51);
    box('#194477', -2.86, 0.944, 2.41, 0.6, 0.1, 0.6);
    path(14, 7, 4);
    path(3.5, 15.3, 15.15);
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 7; j++) shrub(sign * 2.36, 0.49, 8.12 + j * 0.91, 1.12, 0.92);
    }

    walkers(5.6, 5.6);
    finish();
  }
  // PU Main Library. The northwest portico is centred on the projecting
  // entrance bay. The pediment, round columns and tile sign follow the photos.
  {
    const {wall,box,post,window,label,garden,path,walkers,finish}=shop(1380);
    const r=data.buildings[1380].r;
    for(let j=0;j<r.length/2;j++){
      const len=wall(j);
      if(j===16)continue;
      const count=Math.floor(len/4.2);
      for(let k=0;k<count;k++)for(const y of [2,5.5,9])
        window((k+.5)*len/count-len/2,y,2.04,.48);
      box(cream,0,10.82,.17,len,.34,.68);
    }
    wall(16);
    for(const s of [-1,1])box(brick,s*2.55,5.3,.25,1.7,10.6,.55);
    box(brick,0,6.93,.25,3.4,7.34,.55);
    box(cream,0,3.48,.64,6.8,.28,.48);
    label('پنجاب یونیورسٹی لائبریری|PUNJAB UNIVERSITY LIBRARY',0,4.49,.92,6.35,1.58,navy,'#ffdfa4',true);
    for(const x of [-8,-5.7,-3.4,3.4,5.7,8]){
      post(cream,x,5.3,4.1,.74,10.6);
      for(const y of [.22,10.28])post(stone,x,y,4.1,.96,.44);
    }
    box(cream,0,10.86,2.08,17.6,1.04,5.26);
    for(let i=-34;i<=34;i++){
      const h=2.26-Math.abs(i)*.063;
      box('#ebddc4',i*.25,11.36+h/2,4.31,.26,h,.62);
    }
    for(const s of [-1,1]){
      box(stone,4.38*s,12.52,4.35,9.22,.22,.96,0,0,-s*.244);
      garden(10*s,5.4);
    }
    path(17.8,9.5,4.7);
    walkers(6.7,6.9);
    finish();
  }
  // Polygon 214 confirms the school beside CHEP.
  {
    const { frame, box, label, post, path, shrub, garden, walkers, finish } = shop(1367);
    frame(4704.8, -1186.5, 0.978, -0.208);
    const white = '#fbf8e9';
    for (let k = -16; k <= 16; k++) {
      const a = k * 0.038,
        x = Math.sin(a) * 15,
        z = 15 * Math.cos(a) - 12.3;
      box(white, x, 4.94, z, 0.601, 3.07, 0.55, 0, a);
      box('#dbd9cc', x, 3.43, z - 2.26, 0.62, 0.22, 4.95);
      box('#e3dfcc', x, 6.49, z, 0.61, 0.11, 0.64, 0, a);
      if (k % 6 === 0) post(white, x, 1.73, z - 0.1, 0.19, 3.46);
    }
    box('#163f49', 0, 1.71, 0.48, 7.09, 3.36, 0.27);
    for (let j = -3; j <= 3; j++) box('#b8c1b3', j * 1.1, 1.71, 0.63, 0.074, 3.36, 0.081);
    label('SCHOOL OF|BIOCHEMISTRY AND BIOTECHNOLOGY', 0, 4.91, 3.02, 14.63, 1.83, '', '#20354a', true);
    for (const s of [-1, 1]) {
      garden(10.5 * s, 6);
      for (let k = 0; k < 11; k++) shrub(s * (2.3 + 0.62 * k), 0.64, 4.49, 0.96, 1.11);
      for (let k = 0; k < 4; k++) {
        box('#d9a456', s * 6, 0.69 + k * 0.153, 9.84, 2.83, 0.124, 0.106);
        box('#d9a456', s * 6, 0.51, 9.75 + k * 0.135, 2.83, 0.078, 0.12);
      }
      for (const t of [-1, 1]) box('#293534', s * 6 + t, 0.32, 9.94, 0.14, 0.59, 0.57);
    }
    path(3, 14, 7);
    walkers(3.2, 5.55);
    finish();
  }
  {
    const { wall, box, label, post, path, finish } = shop(1442);
    wall(1);
    box('#235745', 0, 3.61, 1.47, 10.6, 1.18, 2.86);
    label('GIRLS CAFETERIA', 0, 3.65, 2.916, 9.55, 0.98, '#235745', '#fff2d7');
    box('#213e44', 0, 1.62, 0.32, 3, 3.22, 0.38);
    for (const s of [-1, 1]) post(cream, 4.85 * s, 1.58, 2.54, 0.28, 3.16);
    path(6, 6, 3);
    finish();
  }
  // Photo-based entrances. The central gap in each facade stays open for walking.
  {
    const a = shop(1371),
      { wall, box, post, label, shrub, window, path, walkers, finish } = a;
    wall(0);
    const clay = '#a7533a',
      lintel = '#bd7052';
    for (const s of [-1, 1]) {
      box(clay, s * 8.95, 4.5, 0.12, 14.72, 9, 0.31);
      box('#ce8763', s * 8.95, 3.72, 0.33, 14.72, 0.12, 0.13);
      box('#e2a885', s * 8.95, 5.18, 0.35, 14.72, 0.07, 0.09);
    }
    box(clay, 0, 6.26, 0.14, 3.3, 5.5, 0.33);
    box('#613928', 0, 9.11, 0.38, 32.8, 0.2, 0.82);
    // Dark recessed bays framed by red-brick piers.
    for (const x of [-14, -10.8, -7.6, -4.4, 4.4, 7.6]) {
      for (const y of [2.15, 6.39]) {
        box('#582f26', x, y, 0.42, 2.19, 3.02, 0.24);
        window(x, y, 1.45, 0.61);
        box('#171f29', x, y + 0.86, 0.76, 1.51, 0.14, 0.18);
      }
      for (const s of [-1, 1]) box(clay, x + s * 1.27, 4.58, 0.87, 0.52, 8.98, 1.39);
      box(lintel, x, 4.34, 0.82, 2.69, 1.14, 1.24);
    }
    box(clay, 12.88, 4.56, 0.98, 6.9, 9.06, 1.53);
    for (const y of [2.04, 4.41, 5.37]) box('#ce8763', 12.88, y, 1.76, 6.91, 0.058, 0.034);
    label('CHEP', 12.96, 7.1, 1.78, 5.71, 1.99, '', '#5f3326', true);
    label('CHEP', 12.9, 7.17, 1.81, 5.71, 1.99, '', '#fff9e5', true);
    box('#dfd5bf', 0, 3.56, 1.68, 5.95, 0.32, 3.78);
    for (const s of [-1, 1]) post('#89412e', 2.63 * s, 1.78, 3, 0.32, 3.56);
    label('Centre for High Energy Physics', 0, 4.18, 1.58, 7.3, 0.91, '#763b2b', '#fff9e4');
    for (const s of [-1, 1]) {
      box('#607635', s * 10, 0.26, 2.88, 12, 0.48, 1.86);
      for (let j = 0; j < 11; j++) shrub(s * (4.6 + j * 1.07), 0.74 + 0.18 * Math.sin(j), 2.97, 1.41, 1.19);
    }
    path(5.6, 10, 5);
    path(34, 2.2, 6.04);
    walkers(14, 6.13);
    finish();
  }
  {
    const { wall, box, post, label, shrub, path, walkers, finish } = shop(1445);
    wall(3);
    const white = '#f1f0e9',
      red = '#a9645c',
      blue = '#1b69a1';
    for (const s of [-1, 1]) box(white, s * 20, 5.88, 0.12, 36.8, 11.76, 0.34);
    box(white, 0, 7.72, 0.18, 3.21, 8.08, 0.38);
    for (let j = -7; j <= 7; j++) {
      const x = j * 5.06;
      for (let level = 0; level < 3; level++) {
        if (!level && !j) continue;
        const h = level * 3.92;
        box('#515964', x, h + 2.05, 0.356, 4.58, 2.52, 0.12);
        for (let k = -2; k <= 2; k++) box(white, x + k * 0.87, h + 2.05, 0.45, 0.058, 2.55, 0.08);
        box(white, x, h + 2.8, 0.47, 4.69, 0.067, 0.08);
        box(red, x, h + 0.44, 0.46, 4.81, 0.85, 0.24);
        if (level) {
          // Open red jali panels at the front of the two galleries.
          for (let k = 0; k < 6; k++) box(red, x, h + 0.2 + k * 0.156, 2.59, 4.95, 0.08, 0.16);
          for (let k = -11; k <= 11; k++) box(red, x + k * 0.206, h + 0.58, 2.59, 0.077, 0.89, 0.155);
          box(white, x, h + 1.08, 2.59, 5.07, 0.145, 0.28);
        }
      }
      box(white, x - 2.53, 5.98, 2.58, 0.26, 11.96, 0.32);
    }
    box(white, 37.95, 5.98, 2.58, 0.26, 11.96, 0.32);
    for (const y of [3.92, 7.84, 11.76]) box(white, 0, y, 1.45, 76.2, 0.34, 3.06);
    box(white, 0, 3.89, 5.15, 13.6, 0.53, 7.24);
    box('#bbbeb9', 0, 3.58, 5.1, 13.05, 0.16, 6.85);
    for (const s of [-1, 1]) {
      box(white, s * 5.67, 1.93, 7.89, 0.84, 3.86, 0.84);
      box(red, s * 5.67, 0.45, 7.89, 1.01, 0.87, 1.01);
      box('#456a31', s * 20, 0.49, 5.21, 24, 0.92, 1.58);
      for (let j = 0; j < 22; j++) shrub(s * (8.46 + j * 1.08), 1.04, 5.22, 1.47, 0.82);
      box('#7f3431', s * 1.86, 1.83, 1, 0.49, 3.66, 1.42);
    }
    label('CENTRE FOR UNDERGRADUATE STUDIES', 0, 11.88, 3.07, 22.3, 1.27, blue, '#ffffff', true);
    // The blue signs in the reference face visitors arriving at the portico.
    for (const x of [7.4, 10.87]) post('#747f82', x, 1.76, 8.21, 0.09, 3.52);
    label('Centre for High|Energy Physics   →', 9.14, 3.49, 8.28, 4.16, 1.2, blue, '#ffffff');
    label('←   School of|Physical Sciences', 9.14, 2.21, 8.28, 4.16, 1.2, blue, '#ffffff');
    path(10, 15, 7.5);
    path(71, 2.49, 3.79);
    walkers(32, 3.78);
    finish();
  }
  {
    // Planted traffic island between the History and Political Science lanes.
    const { frame, box, post, label, finish } = shop(1453);
    const [x, y] = avenue(0.5);
    frame(x, y, -83.5 / 108.4, 69.1 / 108.4);
    box('#729044', 0, 0.138, 0, 100, 0.26, 3.25);
    for (const s of [-1, 1])
      for (let j = 0; j < 100; j++)
        box(j % 2 ? '#edb039' : '#303233', j - 49.5, 0.18, 1.57 * s, 1, 0.34, 0.23);
    for (let j = 0; j < 100; j++) {
      if (j % 6 === 0) continue;
      for (const s of [-1, 1]) box(j % 3 ? '#507429' : '#658436', j - 49.5, 0.46, 1.03 * s, 1.05, 0.58, 0.68);
    }
    // Wayfinding on the right-hand approach from Political Science.
    frame(4927, -1122, -0.7827, 0.6224);
    for (const x of [-1.92, 1.92]) post('#747f82', x, 1.72, 0, 0.092, 3.44);
    label('CHEP   →', 0, 3.51, 0.07, 4.64, 0.87, navy, '#ffffff');
    label('Undergraduate Studies   →', 0, 2.55, 0.07, 4.64, 0.87, navy, '#ffffff');
    finish();
  }
  {
    const { frame, post, label, box, finish } = shop(1453);
    frame(4956.11, -1081.96, 0.638, 0.77);
    post('#868d91', 0, 1.47, 0, 0.082, 2.94);
    box('#e6aa33', 0, 2.85, 0.07, 1.24, 1.24, 0.08);
    label('●', 0, 2.85, 0.12, 2.06, 2.06, '', '#c33629');
    label('●', 0, 2.85, 0.13, 1.79, 1.79, '', '#faf8e9');
    label('30', 0, 2.85, 0.14, 0.68, 0.59, '', '#222829');
    finish();
  }
  // Department avenue, from the History entrance to the science block.
  // These are entrance details on existing rings. The three boards at the
  // Skill Development forecourt follow the clip (00:28–32), with estimated spacing.
  {
    const { wall, box, lattice, finish } = shop(1449);
    const w = wall(4);
    box('#dad9ce', 0, 5.24, 0.12, w, 10.48, 0.31);
    for (let j = -4; j <= 4; j++) {
      const x = (w * j) / 9;
      box('#454648', x, 7.1, 0.32, w / 9 - 0.1, 5.8, 0.16);
      box('#deddd6', x - w / 18, 7.12, 0.88, 0.15, 6.32, 1.41);
      if (j < -2) lattice(x, 7.1, 0.56, w / 9 - 0.11, 5.86);
    }
    for (const y of [4.06, 8.83, 10.42]) box('#d2cec1', 0, y, 0.84, w, 0.23, 1.51);
    finish();
  }
  {
    const { wall, box, label, post, path, shrub, walkers, finish } = shop(1448);
    wall(2);
    const white = '#e4e2d8';
    box(white, 0, 3.75, 0.97, 18.4, 0.35, 2.78);
    box('#84766d', 0, 3.47, 1.2, 18.26, 0.15, 2.09);
    for (const x of [-8.88, -1.24, 3.33, 8.88]) {
      box(white, x, 1.79, 1.96, 0.29, 3.58, 0.34);
      box('#938574', x, 0.22, 1.96, 0.37, 0.44, 0.41);
    }
    for (const x of [-4.45, 0.96, 4.99]) {
      box('#383a38', x, 1.69, 0.24, 3.46, 3.38, 0.25);
      for (const s of [-1, 1]) {
        box('#40575c', x + s * 0.78, 1.6, 0.41, 1.48, 2.95, 0.08);
        post('#e6dbbd', x + s * 0.13, 1.32, 0.51, 0.04, 0.49);
      }
      box('#f9f1ce', x, 3.33, 1.51, 1.14, 0.06, 0.095);
    }
    const boards: [number, number, number, string, string][] = [
      [-5.09, 7.52, 1.36, '#155583', 'CENTER FOR CIVILITY & INTEGRITY DEVELOPMENT|(CCID)'],
      [1.04, 4.49, 1.05, '#152745', 'SKILL DEVELOPMENT CENTRE|University of the Punjab'],
      [6.10, 5.45, 1.23, '#b2432c', 'CONFUCIUS INSTITUTE|University of the Punjab'],
    ];
    for (const [x, w, h, paint, title] of boards) {
      box(paint, x, 3.66, 2.42, w, h, 0.27);
      label(title, x, 3.66, 2.57, w - 0.09, h - 0.07, paint, white);
    }
    for (const x of [-8.2, -6.94, -2.2, 3.34, 8.14]) {
      box('#995039', x, 0.28, 2.74, 0.75, 0.52, 0.71);
      box('#b86e52', x, 0.51, 2.74, 0.82, 0.1, 0.78);
      shrub(x, 0.92, 2.74, 0.97, 1.01);
    }
    path(22, 17.44, 8.72);
    walkers(9.1, 5.25);
    finish();
  }
  {
    const { frame, post, label, box, finish } = shop(1450);
    // Face traffic arriving from Political Science. The sign stands on the
    // paved verge, outside both the running lane and the turning radius.
    frame(4878.92, -1175.13, 0.638, 0.77);
    for (const x of [-1.24, 1.24]) post('#747e81', x, 1.94, 0, 0.086, 3.88);
    ['←   Institute of Botany', '←   Dept of Zoology', 'ORIC   →'].forEach((title, i) => {
      const y = 3.78 - i * 0.79;
      box('#f0efe0', 0, y, 0.06, 3.92, 0.74, 0.09);
      label(title, 0, y, 0.12, 3.82, 0.65, '#163f80', '#ffffff');
    });
    finish();
  }
  {
    // Science block. Its long face runs from Zoology to Botany along a
    // narrow passage. Leave the centre of that passage clear for walking.
    const { wall, box, lattice, label, post, shrub, path, walkers, finish } = shop(1447);
    const white = '#e6e3da', pink = '#c18479', blue = '#3286ad';
    const length = wall(0);
    const bay = length / 20;
    if (terrain) box(pink, 0, 5.4, 0.16, length, 10.8, 0.31);
    for (const y of [3.47, 7.09, 10.65])
      box(white, 0, y, 0.38, length + 0.2, 0.32, 0.62);
    for (let j = 0; j < 20; j++) {
      const x = (j - 9.5) * bay;
      box(white, x - bay / 2, 5.4, 0.37, 0.25, 10.8, 0.53);
      box('#3d3939', x, 1.66, 0.38, bay - 0.26, 3.32, 0.16);
      for (let k = -4; k <= 4; k++)
        box('#85847e', x + k * 0.45, 1.65, 0.51, 0.041, 3.25, 0.06);
      if (j === 5 || j === 18) {
        box('#41565b', x, 1.62, 0.64, 3.12, 3.19, 0.13);
        for (const side of [-1, 1]) {
          const u = x + side * 0.75;
          box('#263f45', u, 1.54, 0.74, 1.42, 2.93, 0.09);
          box('#c9bf9f', x + side * 0.14, 1.33, 0.87, 0.04, 0.56, 0.1);
        }
      }
      if ((j >= 4 && j <= 6) || j >= 17) continue;
      for (const y of [5.31, 8.97]) {
        if (j <= 7 || j >= 14) {
          lattice(x, y, 0.44, bay - 0.55, 2.69);
        } else {
          box('#44555b', x, y, 0.4, bay - 0.37, 2.14, 0.18);
          for (let k = -2; k <= 2; k++) box(white, x + k * 0.71, y, 0.54, 0.078, 2.21, 0.12);
          box(white, x, y + 0.57, 0.54, bay - 0.24, 0.08, 0.16);
          box(white, x, y - 1.12, 0.59, bay - 0.2, 0.11, 0.65);
        }
      }
      if (j % 3 === 0) {
        box('#b5b3a8', x + 1.46, 4.26, 0.82, 0.94, 0.71, 0.54);
        for (let k = -3; k <= 3; k++) box('#52565a', x + 1.46, 4.26 + 0.08 * k, 1.1, 0.74, 0.044, 0.04);
      }
    }
    box(white, length / 2, 5.4, 0.37, 0.25, 10.8, 0.53);
    // Thin sheet canopy on braced steel posts above the pedestrian lane.
    box('#477185', 4 * bay, 3.15, 1.88, 6 * bay, 0.13, 3.23, 0.07);
    for (let j = 1; j <= 7; j++) {
      const x = j * bay;
      post('#486473', x, 1.53, 3.28, 0.096, 3.06);
      for (const s of [-1, 1]) box('#697e84', x + s * 0.47, 2.66, 3.28, 1.17, 0.081, 0.088, 0, 0, s * 0.61);
    }
    for (const botany of [true, false]) {
      const x = length * (botany ? -0.225 : 0.425);
      const name = botany ? 'BOTANY' : 'ZOOLOGY';
      label('INSTITUTE|OF|' + name, x + 0.04, 5.51, 0.68, 3.66, 2.7, '', '#814f47', true);
      label('INSTITUTE|OF|' + name, x, 5.56, 0.7, 3.66, 2.7, '', '#fff9df', true);
      const signWidth = botany ? 8.25 : 4.62;
      box(blue, x, 3.4, 0.82, signWidth, 0.81, 0.43);
      label('INSTITUTE OF ' + name, x, 3.41, 1.05, signWidth - 0.13, 0.75, blue, white);
      for (const s of [-1, 1]) {
        const p = x + s * 2.1;
        post(white, p, 0.18, 1.82, 0.46, 0.28);
        post(white, p, 0.48, 1.82, 0.24, 0.51);
        post(white, p, 0.83, 1.82, 0.64, 0.39);
        post(white, p, 1.03, 1.82, 0.78, 0.11);
        shrub(p, 1.24, 1.82, 0.78, 0.57);
        for (let j = 0; j < 3; j++) shrub(x + s * (3.35 + j * 1.18), 0.89, 1.45, 1.55, 1.85);
      }
    }
    // The low connector is open underneath in the walking scene.
    wall(0, 0.55);
    path(17.59, 4.82, 2.44, 0.057);
    wall(0, 0.725);
    path(13.55, 8.51, 4.28);
    wall(0, 0.228);
    path(41.8, 6.61, 3.33);
    wall(0, 0.307);
    walkers(12.02, 1.94, true);
    // Return along the road. Use the same pink spandrels, deep concrete
    // grid and transoms visible from the junction.
    const width = wall(7);
    if (terrain) box(pink, 0, 5.4, 0.15, width, 10.8, 0.31);
    for (const y of [3.46, 7.06, 10.62]) box(white, 0, y, 0.44, width, 0.39, 0.92);
    for (let j = 0; j < 12; j++) {
      const x = ((j - 5.5) * width) / 12;
      box(white, x - width / 24, 5.38, 0.46, 0.26, 10.76, 0.82);
      for (const y of [1.93, 5.59, 9.2]) {
        box(glass, x, y, 0.39, width / 12 - 0.34, 2.11, 0.14);
        for (let k = -2; k <= 2; k++) box(white, x + 0.71 * k, y, 0.53, 0.077, 2.11, 0.17);
        box(white, x, y + 0.51, 0.53, width / 12 - 0.28, 0.08, 0.15);
      }
      shrub(x, 0.53, 1.76, 1.72, 1.08);
    }
    path(width, 2.58, 3.66);
    finish();
  }
  // The two departments occupy consecutive sections of the same street wall.
  // The portal centres are estimates from the guide map and campus photos.
  for (const history of [true, false]) {
    const { wall, box, label, shrub, post, path, walkers, finish } = shop(1453);
    const length = wall(0, departments[history ? 0 : 1].t);
    const start = history ? -0.235 * length : -0.25 * length;
    const end = history ? 0.265 * length : 0.25 * length;
    const tint = history ? '#deded8' : '#dadbd2',
      sign = history ? '#105177' : '#154888';
    const width = end - start,
      mid = (end + start) / 2;
    for (const edge of [start, end]) {
      const jamb = Math.sign(edge) * 1.62;
      box(tint, (edge + jamb) / 2, 4.46, 0.23, Math.abs(edge - jamb), 8.92, 0.63);
    }
    box(tint, 0, 6.2, 0.32, 3.26, 5.44, 0.54);
    box('#435054', mid, 6.15, 0.6, width, 3.6, 0.13);
    box('#615948', mid, 8.29, 0.6, width, 0.66, 0.16);
    box(tint, mid, 4.01, 1.12, width, 0.38, 1.72);
    box(tint, mid, 7.99, 1.12, width, 0.18, 1.72);
    box(tint, mid, 8.99, 1.12, width, 0.28, 1.83);
    for (let j = 0; j < 42; j++) {
      const x = start + ((j + 0.5) * width) / 42;
      box(tint, x, 6.49, 1.18, 0.144, 4.88, 1.5);
      box('#b5aca0', x, 5.36, 0.69, width / 42, 1.95, 0.13);
      box('#c7b595', x, 6.53, 0.71, width / 42, 0.082, 0.13);
      if (Math.abs(x) < 4.52) continue;
      if (Math.floor(j / 4) % 3 === 1) box('#a7554a', x, 1.2, 0.59, width / 42, 2.33, 0.1);
      box(glass, x, 3.04, 0.61, width / 42 - 0.076, 1.05, 0.14);
      box('#a99980', x, 2.4, 0.76, width / 42, 0.12, 0.37);
      if (j % 5 === 2) {
        box('#d2c8b4', x, 2, 0.88, 1.03, 0.69, 0.61);
        for (let k = -3; k <= 3; k++) box('#777973', x, 2 + k * 0.071, 1.21, 0.8, 0.028, 0.04);
      }
      if (j % 2 === 0) shrub(x, history ? 0.89 : 1.45, 2.17, 1.5, history ? 1.66 : 3.07);
    }
    for (const side of [-1, 1]) {
      box('#324443', side * 2.68, 1.78, 0.71, 2.13, 3.5, 0.26);
      box('#85a3a1', side * 2.68, 1.85, 0.87, 1.79, 2.85, 0.09);
      box('#774529', side * 1.63, 1.78, 1.37, 0.13, 3.55, 1.73);
    }
    for (const s of [-1, 1]) box(tint, s * 3.87, 2, 1.35, 0.34, 4, 2.37);
    if (history) {
      for (let i = 0; i < 13; i++) box('#ad937a', 1.88 + i * 0.136, 0.11 + i * 0.22, 1.48, 0.292, 0.22, 0.99);
      box('#392c26', 2.7, 2.2, 2, 3.34, 0.068, 0.075, 0, 0, 1.02);
      for (let j = -5; j <= 5; j++) {
        if (Math.abs(j) < 2) continue;
        post('#963a30', j * 0.71, 0.39, 3.79, 0.091, 0.77);
        post(cream, j * 0.71, 0.43, 3.79, 0.094, 0.25);
      }
      box(sign, 0, 3.95, 2.64, 10.96, 1.06, 0.24);
      label('DEPARTMENT OF HISTORY & PAKISTAN STUDIES', 0, 3.96, 2.79, 10.88, 1.02, sign, '#fffef5');
      for (const s of [-1, 1]) post('#878887', 7.85 + s * 1.05, 2.1, 4.24, 0.085, 4.2);
      ['Philosophy', 'History', 'Archaeology'].forEach((name, i) => {
        label('←   Dept of ' + name + '    ', 7.85, 4.05 - i * 0.75, 4.32, 3.94, 0.71, '#125999', '#fffef7');
        label('2', 9.59, 4.21 - i * 0.75, 4.34, 0.28, 0.28, '#fbd152', '#272519');
      });
    } else {
      box('#1b3151', 0, 5.13, 2.11, 12.58, 2.17, 0.22);
      label('DEPARTMENT OF POLITICAL SCIENCE', 0, 5.55, 2.24, 12.43, 1.06, sign, '#fffdf2');
      label('Nurturing Thinkers and Developing Leaders|For Transforming Society', 0, 4.58, 2.24, 12.43, 0.9, sign, '#fffdf2');
    }
    path(width, 3.26, 5.28, 0.058);
    path(6.8, 4, 2, 0.064);
    walkers(23, 5.68);
    finish();
  }
  {
    // HBL, OSM way 352383718. Its branch entrance faces the cafeteria.
    const { wall, box, label, path, post, finish } = shop(1316);
    wall(4);
    box('#e8e1ce', 0, 2.12, 0.53, 17, 4.24, 0.77);
    for (let i = -5; i <= 5; i++) {
      box('#24464d', i * 1.36, 1.5, 1, 1.27, 2.94, 0.18);
      box('#78918c', i * 1.36, 2.29, 1.12, 1.27, 0.07, 0.05);
    }
    box('#08786e', 0, 3.61, 1.32, 17.24, 1.38, 1.72);
    label('HBL    •    HABIB BANK', 0, 3.61, 2.205, 14.8, 1.31, '#08786e', '#fffefa');
    for (const s of [-1, 1]) post('#eee7d8', s * 7.74, 1.49, 1.98, 0.38, 2.98);
    path(15.5, 4.5, 2.31);
    finish();
  }
  {
    // Keep the functional door and tables on the inward side of the cafeteria.
    // Add a road-facing fascia on the mapped café (OSM way 352383728).
    const { wall, box, label, finish } = shop(1317);
    wall(0, 0.74);
    box('#1b5246', 0, 3.81, 0.74, 15.61, 1.31, 1.22);
    label('MAIN CAFETERIA', 0, 3.81, 1.38, 14.7, 1.22, '#1b5246', '#fff2cb');
    wall(5);
    box('#1b5246', 0, 3.81, 0.74, 15.61, 1.31, 1.22);
    label('MAIN CAFETERIA', 0, 3.81, 1.38, 14.7, 1.22, '#1b5246', '#fff2cb');
    finish();
  }
  {
    const a = shop(1425),
      { wall, box, pointed, label, post, lattice } = a;
    wall(3);
    // The mapped rectangle includes the courtyard. Three onion domes sit above
    // the west prayer hall, leaving the eastern court open to walkers.
    if (terrain) box('#ddcbb2', 0, 0.14, -48.4, 62, 0.12, 96.7);
    else a.path(62, 96.7, -48.4);
    a.walkers(24, -44);
    box('#a95541', 0, 6, -79, 61.8, 12, 35);
    for (const s of [-1, 1]) {
      box(cream, s * 30.75, 2.55, -31, 0.54, 5.1, 62);
      box(stone, s * 28.7, 5.21, -31, 4.6, 0.28, 62);
      for (let i = 0; i < 14; i++) box(cream, 26.6 * s, 2.6, -i * 4.64, 0.4, 5.2, 0.4);
    }
    for (let i = -6; i <= 6; i++) {
      pointed(i * 4.73, 0.13, 0, 4.73, 5.1, 0.68);
      if (Math.abs(i) > 1) lattice(i * 4.73, 1.61, 0, 4.36, 2.8);
    }
    box(cream, 0, 5.7, 0, 62, 0.91, 1);
    label('JAMIA MASJID', 0, 5.73, 0.55, 7.3, 0.91, '#205d56', '#fff4d4');
    for (let k = -1; k <= 1; k++) {
      const x = 18 * k,
        y = k === 0 ? 16.9 : 15.3;
      box('#b7684d', x, 6.8, -61, 13.4, 13.6, 2);
      pointed(x, 0, -59.8, 12.6, 15.3, 0.95);
      box('#442e29', x, 3.3, -59.85, 4.7, 6.6, 0.16);
      pointed(x, 0, -59.6, 4.8, 7.7, 0.4);
      for (const s of [-1, 1]) lattice(x + 4.41 * s, 5.54, -59.98, 2.85, 10.6);
      post('#d8cabc', x, (y + 11.5) / 2, -71, 13.6, y - 11.5);
      const outline = [
        [0, 0],
        [6.65, 0],
        [7.5, 1.8],
        [7.81, 3.4],
        [7.49, 5],
        [6.55, 6.7],
        [5.1, 8.4],
        [2.1, 10.4],
        [0, 12.5],
      ];
      const cap = new T.Mesh(
        new T.LatheGeometry(
          outline.map(([u, v]) => new T.Vector2(u, v)),
          36,
        ),
        new T.MeshLambertMaterial({ color: '#f8f4e9', side: T.DoubleSide }),
      );
      cap.applyMatrix4(a.matrix.clone().multiply(new T.Matrix4().makeTranslation(x, y, -71)));
      cap.castShadow = true;
      a.group.add(cap);
      post(gold, x, y + 12.65, -71, 0.16, 2.5);
    }
    a.finish();
  }
  for (const id of [869, 498, 581, 290]) {
    const { wall, box, window, door, post, garden, label, lattice, finish, path, walkers } = shop(id);
    const r = data.buildings[id].r,
      h = data.buildings[id].h;
    const space = id === 498,
      iba = id === 861 || id === 869,
      exam = id === 290;
    const floors = space ? 1 : iba ? 2 : 3;
    for (let j = 0; j < r.length / 2; j++) {
      const l = wall(j);
      if (l < 2.2) continue;
      const n = Math.max(1, Math.round(l / (space ? 5.2 : 5.9)));
      for (let k = 0; k < n; k++) {
        const x = -l / 2 + (l * k) / n;
        box(space ? brick : cream, x, h * 0.5, 0.24, space ? 0.65 : 0.32, h + 0.34, 0.52);
        for (let s = 0; s < floors; s++)
          window(x + (0.5 * l) / n, (s * h) / floors + 2.02, Math.min(l / n - 0.55, space ? 5.6 : 2.28));
      }
      for (let s = 1; s <= floors; s++)
        box(cream, 0, (h * s) / floors - (space ? 1.31 : 0), 0.18, l, space ? 0.94 : 0.36, 0.56);
      if (space && l > 6) lattice(0, h - 0.49, 0.17, l, 0.82);
    }
    wall(
      ({ 869: 3, 861: 2, 498: 5, 581: 35, 290: 17 } as Record<number, number>)[id],
      id === 861 ? 0.58 : id === 290 ? 0.66 : id === 581 ? 0.4077 : 0.5,
    );
    const w = space ? 8.25 : iba || exam ? 11 : 15,
      z = id === 581 ? 1.36 : 4;
    for (const s of [-1, 1]) {
      box(space ? brick : cream, s * (w / 2 - 0.21), h / 2, z, 0.64, h + 0.6, 0.79);
      if (id !== 581) garden(s * (w / 2 + 2.15), z + 3);
      if (iba) {
        for (const y of [0.56, 0.83, 1.07])
          box('#168b91', s * 7.5, y, 10 + (y > 0.56 ? 0.31 : 0), 2.83, 0.18, y > 0.56 ? 0.14 : 0.65);
        for (const x of [-1, 1]) box(glass, s * 7.5 + x, 0.55, 10, 0.12, 1.1, 0.13);
        for (let k = 0; k < 14; k++) {
          post('#ac5a39', s * 4.15, 0.19, 5 + 0.48 * k, 0.42, 0.39);
          post('#739537', s * 4.15, 0.42, 5 + 0.48 * k, 0.33, 0.22);
        }
      }
    }
    if (id !== 581) {
      const d = iba ? 16 : exam ? 28 : 23;
      path(iba ? 7.8 : 6, d, d / 2);
      path(space ? 16 : 10, 5, 2.5, 0.061);
      walkers(iba ? 3 : 6, iba ? 4.25 : 6.45);
    }
    door(0, 0.39);
    box(cream, 0, h - 0.23, z / 2, w, 0.49, z + 0.4);
    if (space) {
      label('INSTITUTE|OF|SPACE SCIENCE', 0, h - 0.37, z + 0.4, w - 1.1, 2.65, '#103e8c', '#e9cb85');
    } else {
      box(cream, 0, 3.88, z / 2, w, 0.58, z + 0.57);
      box(cream, 0, 3.89, z, w, 1.15, 0.75);
      if (iba) {
        label(
          id === 861 ? 'GeoScape Analytics Lab' : 'Institute of Business Administration',
          0,
          3.91,
          z + 0.4,
          w - 0.56,
          1.06,
          '#ede9de',
          '#125589',
        );
        box(cream, 0, h - 0.1, z, w, 1.62, 0.8);
        label(id === 861 ? 'G S A L' : 'I B A', 0, h - 0.1, z + 0.42, 5, 1.58, '#eee8dc', '#b78929');
        for (let j = -16; j <= 16; j++) post('#aeb9ba', j * 0.3, 4.94, z, 0.05, 1.06);
        box(stone, 0, 5.45, z, w, 0.095, 0.095);
      } else {
        label(
          exam ? 'EXAMINATION HALLS' : 'FACULTY OF AGRICULTURAL SCIENCES',
          0,
          3.89,
          z + 0.4,
          w,
          1.2,
          exam ? navy : '#24634c',
          '#fffbeb',
        );
        for (let i = 0; i < 3; i++) box(stone, 0, 0.075 + i * 0.12, z + 1 - i * 0.35, w, 0.14, 1.45);
        if (exam)
          for (const s of [-1, 1]) {
            for (let j = 0; j < 26; j++)
              box('#1c2528', s * (4.3 + j * 0.32), 1.55, 12, 0.06, 3.1 + 0.27 * Math.sin(j * 0.61), 0.08);
            for (const y of [0.48, 2.45]) box('#313131', s * 8.3, y, 12, 8.2, 0.1, 0.11);
          }
      }
    }
    finish();
  }
  // Square breeze blocks on the open galleries. A repeating cutout keeps
  // the actual view through to the recessed doors without thousands of bars.
  const tileScreen = document.createElement('canvas');
  tileScreen.width = tileScreen.height = 64;
  const screenCtx = tileScreen.getContext('2d')!;
  screenCtx.fillStyle = '#d5cabe';
  screenCtx.fillRect(0, 0, 64, 64);
  screenCtx.fillStyle = '#877e74';
  screenCtx.fillRect(8, 8, 48, 48);
  screenCtx.clearRect(12, 13, 41, 40);
  const screen = new T.CanvasTexture(tileScreen);
  screen.wrapS = screen.wrapT = T.RepeatWrapping;
  screen.colorSpace = T.SRGBColorSpace;
  screen.anisotropy = 4;
  const rail = new T.MeshLambertMaterial({ map: screen, side: T.DoubleSide, alphaTest: 0.46 });
  function gallery(s: ReturnType<typeof shop>, x: number, y: number, z: number, w: number, h: number) {
    const geo = new T.PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * Math.round(w * 5), uv.getY(i) * Math.round(h * 5));
    const panel = new T.Mesh(geo, rail);
    panel.applyMatrix4(s.matrix.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)));
    panel.receiveShadow = true;
    s.group.add(panel);
  }
  function park(s: ReturnType<typeof shop>, tyres: Pieces, a: number, b: number, offset: number) {
    const { box } = s,
      dark = '#302c2d';
    for (let x = a + 0.83, j = 0; x < b - 0.38; x += 1.38, j++) {
      const z = offset + Math.sin(j * 5) * 0.24;
      for (const sign of [-1, 1]) {
        tyres.part(s.matrix, '#191d20', x, 0.396, z + 0.693 * sign, 1, 1, 1, 0, Math.PI / 2);
        box('#afb5b5', x, 0.615, z + 0.55 * sign, 0.09, 0.66, 0.093, -sign * 0.48);
        for (let i = 0; i < 3; i++) box('#909796', x, 0.396, z + 0.693 * sign, 0.036, 0.51, 0.023, i * 1.047);
      }
      box(dark, x, 0.69, z, 0.32, 0.39, 0.64);
      box(j % 3 ? '#a22921' : '#244354', x, 0.91, z + 0.22, 0.43, 0.294, 0.46, -0.21);
      box('#232127', x, 0.95, z - 0.35, 0.4, 0.137, 0.74);
      box('#f4e9bd', x, 1.014, z + 0.69, 0.19, 0.18, 0.12);
      box(dark, x, 1.13, z + 0.54, 0.72, 0.071, 0.07);
    }
  }

  // Shopping Center (OSM 526689373) and Shopping Market (4451509809)
  // occupy different sides of the same multipart block. Shop order is illustrative.
  for (const wallId of [13, 22, 16]) {
    const s = shop(1510),
      { box, label, path, walkers, finish } = s;
    const w = s.wall(wallId);
    const n = Math.floor(w / 5.4),
      bay = w / n,
      front = wallId !== 16;
    path(w, front ? 17 : 8, front ? 8.5 : 4, front ? 0.057 : 0.052);
    walkers(w / 2 - 1.6, 3.36);
    box('#e8e0cb', 0, 4.31, 0.78, w, 0.24, 1.58);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * bay;
      const color = ['#a92c29', '#226e62', '#184e81', '#b43b23'][i % 4];
      box('#273737', x, 1.53, 0.19, bay, 3.02, 0.12);
      box('#dbc8ac', x - bay / 2, 2, 0.66, 0.28, 4, 1.26);
      box(color, x, 3.56, 0.92, bay - 0.1, 1.12, 1.53);
      label(
        i === Math.floor(n / 2) && front
          ? wallId === 13
            ? 'SHOPPING MARKET'
            : 'SHOPPING CENTER'
          : ['BOOKS', 'TEA & SNACKS', 'GENERAL STORE', 'BAKERY', 'JUICE', 'STATIONERY'][i % 6],
        x,
        3.56,
        1.699,
        bay - 0.21,
        0.72,
        color,
        '#fff5da',
      );
      for (let j = 0; j < 13; j++) {
        const u = x + ((j - 6) * bay) / 13,
          stripe = j % 2 ? '#f4e3cd' : color;
        box(stripe, u, 2.97, 1.82, bay / 13, 0.084, 1.35, 0.25);
        box(stripe, u, 2.68, 2.46, bay / 13, 0.29, 0.074);
      }
      box('#906341', x - 0.69, 0.56, 1.16, bay * 0.54, 1.04, 0.98);
      for (let row = 0; row < 4; row++) {
        box('#e6c891', x - 0.69, 1.04 + row * 0.42, 0.68, bay * 0.54, 0.05, 0.59);
        for (let k = -4; k <= 4; k++) {
          box(
            ['#e3a623', '#bc2634', '#efcea0', '#419378', '#2281ab'][(row + i + k + 5) % 5],
            x - 0.69 + k * 0.269,
            1.22 + row * 0.42,
            0.67,
            0.21,
            0.3,
            0.2,
          );
        }
      }
      box('#fff9d8', x, 2.86, 1.53, 1.76, 0.083, 0.15);
    }
    if (front) {
      const tyres = new Pieces(32, new T.TorusGeometry(0.276, 0.052, 6, 16));
      s.group.add(tyres);
      park(s, tyres, -w / 2 + 1, -2, 6.6);
      park(s, tyres, 3, w / 2 - 1, 6.3);
      tyres.finish();
      tyres.computeBoundingSphere();
    }
    finish();
  }
  for (const plan of hallPlans) {
    const s = shop(plan.id),
      { wall, box, post, shrub, label, finish, group } = s;
    const four = plan.id === 1496,
      d = plan.depth;
    const width = wall(plan.front, plan.fraction),
      left = -width * (1 - plan.fraction),
      right = width * plan.fraction;
    const shell = '#d3cfc5',
      dark = '#383630',
      green = '#255147';
    const plant = (x: number, z: number, i: number) => {
      post(i % 2 ? '#467438' : '#38443a', x, 0.29, z, 0.52, 0.46);
      post('#558744', x, 0.51, z, 0.57, 0.075);
      shrub(x, 0.84, z, 0.51, 0.93);
    };
    function arcade(a: number, b: number, z: number) {
      const n = Math.max(1, Math.round((b - a) / 4.1)),
        bay = (b - a) / n;
      for (let j = 0; j <= n; j++) {
        const x = a + j * bay;
        box(shell, x, 5.43, z + 3.51, 0.31, 10.86, 0.35);
        if (j === n) break;
        const mid = x + bay / 2;
        for (let f = 0; f < 3; f++) {
          const y = f * 3.6;
          box('#805f4d', mid, y + 1.8, z + 0.19, bay, 3.6, 0.1);
          box('#362f2c', mid - 0.63, y + 1.34, z + 0.28, 1.13, 2.6, 0.09);
          box('#263c40', mid + 0.8, y + 1.85, z + 0.28, 1.11, 1.48, 0.09);
          box(shell, mid + 0.8, y + 1.85, z + 0.36, 0.058, 1.48, 0.05);
          if ((j + f) % 3 !== 0) box('#fffde7', mid, y + 3.37, z + 1.89, 1.29, 0.06, 0.14);
        }
        if (j % 5 === 2) {
          post('#aaa8a0', x, 5.42, z + 3.74, 0.113, 10.8);
          box(j % 2 ? '#253248' : '#ece5d4', mid, 5.02, z + 3.59, 0.77, 1.07, 0.08);
        }
      }
      gallery(s, (a + b) / 2, 1.8, z + 3.51, b - a, 3.25);
    }
    function slabs(a: number, b: number, z: number) {
      const mid = (a + b) / 2;
      for (let f = 0; f < 3; f++) {
        const y = (f + 1) * 3.6;
        box(shell, mid, y, z + 1.89, b - a, 0.32, 3.8);
        if (f === 2) break;
        gallery(s, mid, y + 0.62, z + 3.5, b - a, 1);
        box(shell, mid, y + 1.14, z + 3.5, b - a, 0.12, 0.23);
      }
      box(stone, mid, 0.016, z + 1.93, b - a, 0.095, 3.86);
    }
    s.path(10, four ? 7 : 4.5, four ? 7.24 : 6);
    box('#999382', (left + right) / 2, 0.028, 5.89, width, 0.048, 4.4);
    slabs(left, right, 0);
    arcade(left, -3, 0);
    arcade(3, right, 0);
    for (const sign of [-1, 1]) {
      box(shell, sign * 3, 5.32, 1.76, 0.29, 10.63, 3.5);
      for (let i = 0; i < 7; i++) box('#f0f0e7', sign * (1.73 + i * 0.19), 1.71, 3.49, 0.034, 3.42, 0.055);
      for (let i = 0; i < 13; i++) box('#f0f0e7', sign * 2.32, 0.15 + i * 0.26, 3.49, 1.22, 0.032, 0.051);
      for (let i = 0; i < 3; i++) plant(sign * (3.55 + i * 0.86), 4.21, i);
    }
    box('#f6f5e9', 0, 3.12, 3.52, 5.86, 0.11, 0.11);
    box(shell, 0, 3.59, 3.91, 10, 0.77, 0.48);
    label(
      four
        ? 'MAULANA MUHAMMAD ALI JOHAR HALL No.4    مولانا محمد علی جوہر ہال'
        : 'SULTAN TIPU SHAHEED HALL-8    سلطان ٹیپو شہید ہال',
      0,
      3.61,
      4.17,
      9.98,
      0.77,
      four ? '#126052' : '#fff9e9',
      four ? '#ffffff' : '#352627',
    );
    if (!terrain) {
      // Ground-floor reception, potted plants, tiled corridor and courtyard.
      box('#d0c9bc', 0, 0.015, -d / 2, 5.91, 0.12, d + 0.3);
      box('#e5e3da', 0, 3.52, -d / 2, 6.2, 0.22, d + 0.4);
      for (let i = -2; i <= 2; i++) box('#978e86', i, 0.077, -d / 2, 0.017, 0.004, d);
      for (let j = 0; j < d; j++) box('#978e86', 0, 0.077, -j, 5.88, 0.004, 0.019);
      for (const side of [-1, 1]) {
        box('#ddd8c9', side * 2.85, 1.72, -d / 2, 0.26, 3.49, d + 0.32);
        box('#426053', side * 2.68, 0.24, -d / 2, 0.1, 0.46, d);
        for (let i = 2; i < d; i += 4) {
          box('#314e4c', side * 2.66, 1.99, -i, 0.09, 1.48, 2.94);
          box(shell, side * 2.6, 1.99, -i, 0.081, 1.48, 0.075);
          plant(side * 2.29, -i - 0.67, i / 2);
        }
      }
      for (let k = 0; k < d; k += 3.8) box('#fffef6', 0, 3.33, -k, 1.64, 0.095, 0.22);
      box('#795239', 1.98, 0.63, -4.12, 1.29, 1.14, 3.92);
      box('#ae936e', 1.98, 1.23, -4.12, 1.33, 0.08, 4.02);
      box('#2c383c', 2, 1.57, -4.16, 0.089, 0.53, 0.88);
      const rear = -plan.court;
      slabs(four ? -13 : -16, four ? 2.9 : 5, rear);
      arcade(four ? -13 : -16, four ? 2.9 : 5, rear);
      const lawnZ = (rear - d + 3.8) / 2;
      box('#86ac4f', -6, 0.03, lawnZ, 20, 0.052, 16);
      box('#d1c5ae', 0, 0.042, lawnZ, 2.68, 0.073, plan.court - d - 3.64);
      for (const xx of [-15, -2.6, 3.08]) {
        box('#436826', xx, 0.32, lawnZ, 0.74, 0.61, 13.4);
        for (let j = -6; j <= 6; j++) shrub(xx, 0.62, lawnZ + j, 0.97, 0.54);
      }
      for (const xx of [-12, -6]) {
        s.garden(xx, lawnZ);
        for (const dy of [-5, 5]) {
          box(green, xx, 0.54, lawnZ + dy, 2.45, 0.12, 0.6);
          box(green, xx, 0.88, lawnZ + dy + Math.sign(dy) * 0.28, 2.45, 0.59, 0.09);
          for (const side of [-1, 1]) post(dark, xx + side, 0.27, lawnZ + dy, 0.09, 0.54);
        }
      }
      // Stair flight at the side of the court with dark handrails.
      for (let j = 0; j < 18; j++)
        box('#b5afa6', -15.65 + 0.29 * j, (j + 1) * 0.1, rear + 4.79, 0.302, (j + 1) * 0.2, 1.77);
      for (const sign of [-1, 1]) {
        const z = rear + 4.79 + sign * 0.85;
        box(dark, -13.18, 2.87, z, 6.26, 0.1, 0.1, 0, 0, 0.604);
        for (let j = 0; j < 18; j += 2) post(shell, -15.65 + 0.29 * j, 0.66 + j * 0.2, z, 0.061, 1.03);
      }
      // Walk the gallery lengthwise rather than shuttling across the doorway.
      group.userData.walkers = {
        width: (d - 9) / 2,
        z: 0,
        covered: true,
        m: s.matrix
          .clone()
          .multiply(new T.Matrix4().makeTranslation(0, 0, -(d + 5) / 2))
          .multiply(new T.Matrix4().makeRotationY(Math.PI / 2)),
      };
    }
    // Steel motorcycle sheds have a clear break in front of each gate.
    const tyres = new Pieces(64, new T.TorusGeometry(0.276, 0.052, 6, 16));
    group.add(tyres);
    function shed(a: number, b: number) {
      const m = (a + b) / 2;
      box('#667b6d', m, 2.94, 5.57, b - a, 0.102, 3.65, 0.064);
      for (let x = a; x < b; x += 0.27) box('#819082', x, 3, 5.57, 0.046, 0.053, 3.65, 0.064);
      for (let i = 0; i <= Math.ceil((b - a) / 5); i++) {
        const x = a + ((b - a) * i) / Math.ceil((b - a) / 5);
        post(green, x, 1.43, 7.16, 0.114, 2.86);
        for (const side of [-1, 1])
          box(green, x + 0.47 * side, 2.51, 7.16, 1.14, 0.076, 0.079, 0, 0, side * 0.57);
      }
      park(s, tyres, a, b, 5.47);
    }
    shed(four ? -12 : -17.5, -6);
    shed(6, four ? 25 : 16.7);
    tyres.finish();
    tyres.computeBoundingSphere();
    finish();
  }
  for (const id of halls) {
    if (hallPlans.some((plan) => plan.id === id)) continue;
    const s = shop(id);
    const { wall, box, window, label, finish, path, walkers } = s;
    const { r, h } = data.buildings[id];
    let front = 0,
      max = 0;
    for (let i = 0; i < r.length; i += 2) {
      const l = Math.hypot(r[i] - r[(i + 2) % r.length], r[i + 1] - r[(i + 3) % r.length]);
      if (l > max) {
        front = i / 2;
        max = l;
      }
    }
    if (id === 1470) front = 15;
    if (id === 1523) front = 9;
    if (id === 1524) front = 3;
    if (id === 1483) front = 21;
    if (id === 1477) front = 15;
    if (id === 1502) front = 1;
    const w = wall(front),
      n = Math.min(23, Math.max(3, 2 * Math.floor(w / 9.2) + 1)),
      floors = Math.min(3, Math.max(2, Math.round(h / 3.6)));
    box(stone, 0, 0.016, 1.9, w, 0.082, 3.78);
    if ([1523, 1524, 1483, 1477, 1502].includes(id)) {
      const d = id === 1523 ? 20 : id === 1483 ? 9 : id === 1524 ? 8 : 4;
      path(4, d, 3.8 + d / 2);
      for (const s of [-1, 1]) box('#487741', s * 7, 0.34, 5.3, 8.5, 0.68, 1.03);
    }
    if (w > 15) walkers(Math.min(31, w * 0.46), 1.97, true);
    box('#cfcac2', 0, 3.63, 1.96, w, 0.34, 3.98);
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + (w * i) / n;
      box('#c8c4bc', x, h / 2, 3.62, 0.33, h, 0.35);
      if (i === n) break;
      const mid = x + (w / n) * 0.5;
      if (i % 2) window(mid, 1.97, 1.86);
      else {
        box('#543932', mid, 1.41, 0.19, 1.38, 2.82, 0.14);
        box('#c2ab7a', mid + 0.44, 1.3, 0.31, 0.11, 0.21, 0.08);
      }
      box('#fffee6', mid, 3.41, 1.77, 1.29, 0.1, 0.16);
      for (let f = 1; f < floors; f++) window(mid, 3.7 + ((f - 0.5) * (h - 3.7)) / (floors - 1), 2.2);
    }
    for (let f = 1; f < floors; f++) {
      const y = 3.72 + ((f - 1) * (h - 3.72)) / (floors - 1);
      gallery(s, 0, y + 0.57, 3.57, w, 1);
      box(cream, 0, y + 1.09, 3.57, w, 0.1, 0.27);
      box(stone, 0, 3.72 + (f * (h - 3.72)) / (floors - 1), 1.94, w, 0.25, 3.92);
    }
    const names: Record<number, string> = {
      1470: 'SIR SYED HOSTEL   •   2',
      1523: 'QUAID-E-AZAM HALL   •   1',
      1483: 'ALLAMA MUHAMMAD IQBAL HALL   •   3',
      1524: 'AURANGZEB ALAMGIR HALL   •   7',
      1502: 'LIAQAT ALI KHAN HALL   •   9',
      1477: 'SALAH-UL-DIN AYUBI HALL   •   11',
    };
    if (names[id] && id !== 1470 && id !== 1523) {
      box(cream, 0, 1.6, 0.35, 3.58, 3.2, 0.22);
      for (const s of [-1, 1]) {
        box('#233937', s * 0.79, 1.51, 0.49, 1.51, 2.92, 0.12);
        box(cream, s * 0.79, 1.26, 0.58, 1.51, 0.064, 0.08);
        box(cream, s * 0.17, 1.4, 0.62, 0.046, 0.48, 0.067);
      }
    }
    if (names[id]) label(names[id], 0, 3.78, 4, Math.min(w, 9), 0.95, navy, '#ffffff');
    finish();
  }
  {
    const { frame, label, post, finish, path, walkers } = shop(1454);
    frame(5043.2, -1213.3, 0.796, -0.605);
    path(36, 5, 4.2);
    path(5, 13, 13.2);
    walkers(16, 4.4);
    frame(5057.2, -1205.2, 0.796, -0.605);
    for (const s of [-1, 1]) post('#888c88', s * 0.9, 2.1, 0, 0.081, 4.2);
    ['Political Science', 'Economics', 'Geology', 'Geography'].forEach((s, i) => {
      label('←   ' + s + '    ', 0, 4.1 - i * 0.68, 0.05, 3.55, 0.61, '#113d86', '#ffffff');
      label('2', 1.51, 4.27 - i * 0.68, 0.065, 0.23, 0.23, '#ffd34b', '#11213c');
    });
    finish();
  }
  {
    // Along OSM way 30968991 on the hostel side of the canal.
    const { frame, post, label, finish } = shop(1523);
    frame(5161.5, -1695, -0.63, -0.78);
    for (const s of [-1, 1]) post('#828382', s * 1.4, 1.8, 0, 0.089, 3.6);
    label('Hostel Road', 0, 3.44, 0.06, 4.23, 0.89, navy, '#ffffff');
    finish();
  }
  return groups;
}
