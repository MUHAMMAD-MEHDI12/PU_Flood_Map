import * as T from 'three';
import type { SceneData } from './engine';
import { Pieces } from './students';

// Positions in the original scene grid (east, north, metres). The last pair is
// the focus, not a replacement footprint. MPPL is an estimate from the PU guide.
export const views: [string, number, number, number, number][] = [
  ['Faisal Auditorium', 5041.42, -959.06, 5052.7, -1013.35],
  ['Education & Research', 5065.57, -986.43, 5090.71, -1006.87],
  ['Main Cafeteria', 4969.02, -1001.08, 4980.9, -1010.2],
  ['Habib Bank', 4955.44, -1017.33, 4939.65, -1005.05],
  ['History', 4959.19, -1052.92, 4974.85, -1065.37],
  ['Political Science', 4921.6, -1100.2, 4937.25, -1112.65],
  ['IBA', 4182, -2118.6, 4166.4, -2134.2],
  ['Jamia Masjid', 4712, -1613, 4660, -1620.5],
  ['Examination Centre', 3698.7, -794.5, 3692.5, -819.84],
  ['Space Science', 3578, -2084, 3564.55, -2072.2],
  ['Agricultural Sciences ≈', 3968.85, -1888.55, 3954.65, -1902.63],
  ['Geography', 5061.7, -1213.62, 5049.78, -1204.54],
  ['Sir Syed Hostel', 5107.9, -1651.3, 5118.05, -1638.9],
  ['Library underpass', 4879.8, -1480.6, 4922.4, -1516.75],
  ['South underpass', 4439.6, -2019.6, 4485.45, -2057.8],
  ['Hostel Road', 5141.5, -1706.6, 5158, -1689.3],
  ['Hostel corridor', 5096.65, -1623.99, 5116.78, -1640.45],
];
export function openView(x: number, y: number, r: number) {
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
  1523, 1524, 1477, 1657, 1633, 1538, 1537, 1646, 1588, 1642, 1590, 1586, 1625, 1631, 1612, 1549, 881, 1039,
  1603, 1617, 905, 1550, 1551, 1431, 1437,
]);
const heights: Record<number, number> = {
  1472: 15.2,
  1333: 14.6,
  498: 5.1,
  638: 4.95,
  1425: 0.13,
  861: 8.4,
  868: 8.4,
  290: 12.6,
  581: 11.7,
};
export function styleBuilding(b: SceneData['buildings'][number], id: number) {
  if (id === 1453) return { ...b, h: 9.06 };
  return heights[id] || halls.has(id) ? { ...b, h: heights[id] ?? b.h, c: 1 } : b;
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
        const mesh = new Pieces(key === 'box' ? (halls.has(id) ? 750 : 2600) : 460, geo);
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
      canvas.width = 1024;
      canvas.height = Math.round((1024 * h) / w);
      const g = canvas.getContext('2d')!,
        H = canvas.height;
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, 1024, H);
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = fg;
      const words = lines.split('|');
      g.font = 'bold ' + Math.floor((H * 0.72) / words.length) + (serif ? 'px Georgia,serif' : 'px Arial');
      words.forEach((s, i) =>
        g.fillText(s, 512, H * (0.53 + (0.89 * (i - (words.length - 1) / 2)) / words.length), 966),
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
  // The two departments occupy consecutive sections of the same street wall.
  // The portal centres are estimates from the guide map and campus photos.
  for (const history of [true, false]) {
    const { wall, box, label, shrub, post, path, walkers, finish } = shop(1453);
    const length = wall(22, history ? 0.765 : 0.25);
    const start = history ? -0.235 * length : -0.25 * length;
    const end = history ? 0.265 * length : 0.25 * length;
    const tint = history ? '#e1dfd4' : '#e5cf9b',
      sign = history ? '#126081' : '#087ba4';
    const width = end - start,
      mid = (end + start) / 2;
    box(tint, mid, 4.46, 0.34, width, 8.92, 0.41);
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
      box(glass, x, 3.04, 0.61, width / 42 - 0.076, 1.05, 0.14);
      box('#a99980', x, 2.4, 0.76, width / 42, 0.12, 0.37);
      if (j % 5 === 2) {
        box('#d2c8b4', x, 2, 0.88, 1.03, 0.69, 0.61);
        for (let k = -3; k <= 3; k++) box('#777973', x, 2 + k * 0.071, 1.21, 0.8, 0.028, 0.04);
      }
      if (j % 2 === 0) shrub(x, history ? 0.89 : 1.45, 2.17, 1.5, history ? 1.66 : 3.07);
    }
    box('#403b32', 0, 1.99, 0.71, 7.74, 3.94, 0.22);
    box('#6b857a', -1.76, 1.57, 0.84, 3.45, 3.07, 0.16);
    for (const s of [-1, 1]) box(tint, s * 3.87, 2, 1.35, 0.34, 4, 2.37);
    if (history) {
      for (let i = 0; i < 13; i++) box('#ad937a', 0.11 + i * 0.265, 0.11 + i * 0.22, 1.48, 0.292, 0.22, 0.99);
      box('#392c26', 1.73, 2.2, 2, 4.52, 0.068, 0.075, 0, 0, 0.69);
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
      for (const s of [-1, 1]) box('#786144', s * 1.49, 1.66, 0.94, 2.89, 3.32, 0.2);
      box(sign, 0, 5.13, 2.11, 12.58, 2.17, 0.22);
      label('DEPARTMENT OF|POLITICAL SCIENCE', 0, 5.13, 2.24, 12.43, 2.06, sign, '#fffdf2', true);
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
    box('#e8e1ce', 0, 2.67, 0.53, 17, 5.35, 0.77);
    for (let i = -5; i <= 5; i++) {
      box('#24464d', i * 1.36, 1.78, 1, 1.27, 3.47, 0.18);
      box('#78918c', i * 1.36, 2.63, 1.12, 1.27, 0.07, 0.05);
    }
    box('#08786e', 0, 4.52, 1.32, 17.24, 1.8, 1.72);
    label('HBL    •    HABIB BANK', 0, 4.52, 2.205, 14.8, 1.75, '#08786e', '#fffefa');
    for (const s of [-1, 1]) post('#eee7d8', s * 7.74, 1.91, 1.98, 0.38, 3.82);
    path(15.5, 4.5, 2.31);
    finish();
  }
  {
    // Keep the functional door and tables on the inward side of the cafeteria.
    // Add a road-facing fascia on the mapped café (OSM way 352383728).
    const { wall, box, label, finish } = shop(1317);
    wall(0, 0.74);
    box('#1b5246', 0, 4.54, 0.74, 15.61, 1.55, 1.22);
    label('MAIN CAFETERIA', 0, 4.54, 1.38, 14.7, 1.47, '#1b5246', '#fff2cb');
    wall(5);
    box('#1b5246', 0, 4.54, 0.74, 15.61, 1.55, 1.22);
    label('MAIN CAFETERIA', 0, 4.54, 1.38, 14.7, 1.47, '#1b5246', '#fff2cb');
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
  for (const id of [868, 861, 498, 581, 290]) {
    const { wall, box, window, door, post, garden, label, lattice, finish, path, walkers } = shop(id);
    const r = data.buildings[id].r,
      h = data.buildings[id].h;
    const space = id === 498,
      iba = id === 861 || id === 868,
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
      ({ 868: 1, 861: 7, 498: 5, 581: 35, 290: 17 } as Record<number, number>)[id],
      id === 290 ? 0.66 : id === 581 ? 0.4077 : 0.5,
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
        label('Institute of Business Administration', 0, 3.91, z + 0.4, w - 0.56, 1.06, '#ede9de', '#125589');
        box(cream, 0, h - 0.1, z, w, 1.62, 0.8);
        label('I B A', 0, h - 0.1, z + 0.42, 5, 1.58, '#eee8dc', '#b78929');
        for (let j = -16; j <= 16; j++) post('#aeb9ba', j * 0.3, 4.94, z, 0.05, 1.06);
        box(stone, 0, 5.45, z, w, 0.095, 0.095);
      } else {
        label(
          exam ? 'EXAMINATION CENTRE' : 'FACULTY OF AGRICULTURAL SCIENCES',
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
  for (const id of halls) {
    const { wall, box, window, label, finish, path, walkers } = shop(id);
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
    if (id === 1523) front = 9;
    if (id === 1524) front = 13;
    const w = wall(front),
      n = Math.min(24, Math.max(2, Math.floor(w / 4.6))),
      floors = Math.min(5, Math.max(2, Math.round(h / 3.96)));
    box(stone, 0, 0.016, 1.9, w, 0.082, 3.78);
    if (id === 1523 || id === 1524) {
      const d = id === 1523 ? 20 : 6;
      path(4, d, 3.8 + d / 2);
      for (const s of [-1, 1]) box('#487741', s * 7, 0.34, 5.3, 8.5, 0.68, 1.03);
    }
    if (w > 15) walkers(Math.min(31, w * 0.46), 1.97, true);
    box('#cfcac2', 0, 3.63, 1.96, w, 0.34, 3.98);
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + (w * i) / n;
      box('#bcc0bc', x, 1.84, 3.62, 0.39, 3.68, 0.43);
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
    for (let f = 1; f < floors; f++)
      box(cream, 0, 3.72 + (f * (h - 3.72)) / (floors - 1), 0.31, w, 0.21, 0.67);
    if (id === 1523 || id === 1524)
      label(
        id === 1523 ? 'SIR SYED HOSTEL   •   1' : 'AURANGZEB ALAMGIR HOSTEL   •   7',
        0,
        3.78,
        4,
        Math.min(w, 9),
        0.95,
        navy,
        '#ffffff',
      );
    finish();
  }
  {
    const { frame, label, post, finish, path, walkers } = shop(1454);
    frame(5049.78, -1204.54, 0.796, -0.605);
    path(36, 5, 4.2);
    path(5, 13, 13.2);
    walkers(16, 4.4);
    frame(5059.15, -1202.48, 0.796, -0.605);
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
