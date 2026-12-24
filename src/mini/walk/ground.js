import { addFacadeSigns } from '../facadeSigns';
import * as T from 'three';
import { HALF } from '../engine';
import { Pieces } from '../students';
import { texture, landmarks, rooms, relative, inside } from './places';

// Rotate the existing metre grid into a Gate 1 frame. The road toward campus runs down -Z.
export const bearing = Math.PI - Math.atan2(76.5, 99.3);
const C = Math.cos(bearing),
  S = Math.sin(bearing);
export const local = (x, y) => [C * (x - 4810) + S * (y + 578.77), S * (x - 4810) - C * (y + 578.77)];
export const grid = (x, z) => [4810 + C * x + S * z, 578.77 - S * x + C * z];
const project = (r) => Array.from({ length: r.length / 2 }, (_, i) => local(r[i * 2], r[i * 2 + 1]));
export function contains(r, x, z) {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i],
      [c, d] = r[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
const polygon = (r) =>
  new T.ShapeGeometry(new T.Shape(r.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2);
export function campus(scene, data, lp, clearance) {
  const obstacles = [],
    places = landmarks(scene, obstacles),
    boundary = project(data.pu);
  const grass = texture(512, 512, (g, w) => {
    g.fillStyle = '#95b958';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 44000; i++) {
      g.fillStyle = i % 2 ? '#49643033' : '#e3e49444';
      g.fillRect(Math.random() * w, Math.random() * w, 1.5, 3);
    }
  });
  grass.wrapS = grass.wrapT = T.RepeatWrapping;
  grass.repeat.set(600, 600);
  const lawn = new T.Mesh(
    new T.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ map: grass }),
  );
  lawn.receiveShadow = true;
  scene.add(lawn);
  const water = data.water.map(project);
  for (const r of water) {
    const m = new T.Mesh(polygon(r), new T.MeshPhongMaterial({ color: '#358995', shininess: 70 }));
    m.position.y = 0.016;
    scene.add(m);
  }
  const buildings = data.buildings.map(({ r, h, c }, id) => {
    const ring = project(r),
      x = ring.map((a) => a[0]),
      z = ring.map((a) => a[1]);
    return {
      ring,
      h,
      c,
      room: rooms.find((r) => r.ids.includes(id)),
      bounds: [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)],
    };
  });
  const signs = addFacadeSigns(scene, data, (x, y, h) => {
    const [u, v] = local(x, y);
    return new T.Vector3(u, h, v);
  });
  const roads = [];
  for (const e of data.roads) {
    if (e.t) continue;
    const points = project(e.p);
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i],
        l = Math.hypot(u - x, v - z);
      if (l < 0.05) continue;
      roads.push({
        x,
        z,
        u,
        v,
        dx: (u - x) / l,
        dz: (v - z) / l,
        l,
        w: HALF[e.c],
        one: e.o,
        a: Math.atan2(u - x, v - z),
      });
    }
  }
  const trees = data.trees
    .map(([x, y, r], i) => [...local(x, y), Math.min(r, 5), i])
    .filter(
      ([x, z]) =>
        !(Math.abs(x) < 9 && z > -119 && z < 15) &&
        !inside(x, z) &&
        !rooms.some((r) => {
          const [u, v] = relative(r, x, z);
          return Math.abs(u) < 14 && v > -10 && v < 21;
        }),
    )
    .concat(places.trees.filter(([x, z]) => {
      const [east, south] = grid(x, z);
      return clearance.clear(east, -south);
    }));
  const packs = [];
  function batch(geo, n, shade = true) {
    const mesh = new Pieces(n, geo);
    mesh.castShadow = shade;
    mesh.receiveShadow = true;
    packs.push(mesh);
    scene.add(mesh);
    return mesh;
  }
  const cube = batch(new T.BoxGeometry(), 18000),
    trunk = batch(new T.CylinderGeometry(0.34, 0.59, 1, 7), 6000),
    leaf = batch(new T.IcosahedronGeometry(1, 0), 10000),
    road = batch(new T.BoxGeometry(), 9500, false);
  const patch = batch(new T.CircleGeometry(0.5, 16), 3300, false);
  const base = new T.Object3D();
  const at = (x, z, a = 0) => {
    base.position.set(x, 0, z);
    base.rotation.y = a;
    base.updateMatrix();
    return base.matrix;
  };
  const roadMat = new T.MeshPhongMaterial({ shininess: 23, specular: 0x171717 });
  road.material.dispose();
  road.material = roadMat;
  const roofs = new T.Group();
  scene.add(roofs);
  const roofMat = new T.MeshLambertMaterial({ color: 0xd6c7ac, side: T.DoubleSide });
  let lastX = Infinity,
    lastZ = Infinity,
    blocks = [],
    paths = [],
    grove = [];
  const radius = lp ? 165 : 230;
  function stream(X, Z) {
    if (Math.hypot(X - lastX, Z - lastZ) < 43) return;
    for (const sign of signs)
      sign.visible = Math.hypot(sign.position.x - X, sign.position.z - Z) < radius;
    lastX = X;
    lastZ = Z;
    packs.forEach((m) => (m.count = 0));
    roofs.children.forEach((m) => m.geometry.dispose());
    roofs.clear();
    paths = roads.filter(
      ({ x, z, u, v }) =>
        Math.max(x, u) > X - radius &&
        Math.min(x, u) < X + radius &&
        Math.max(z, v) > Z - radius &&
        Math.min(z, v) < Z + radius,
    );
    for (const { x, z, l, w, a, one } of paths) {
      const m = at(x, z, a);
      road.part(m, '#decaa6', 0, 0.009, l / 2, 2 * w + 4.3, 0.031, l + 0.5);
      road.part(m, '#666a6e', 0, 0.022, l / 2, 2 * w, 0.038, l + 0.38);
      for (const s of [-1, 1]) {
        road.part(m, '#fff3c8', s * (w - 0.25), 0.044, l / 2, 0.114, 0.009, l);
        road.part(m, '#d7cbb5', s * (w + 0.085), 0.026, l / 2, 0.17, 0.026, l);
      }
      if (!one && w >= 3)
        for (let j = 2; j < l - 1; j += 6) road.part(m, '#fff8dd', 0, 0.045, j, 0.116, 0.008, 2.83);
    }
    blocks = buildings.filter(
      ({ bounds: [a, b, c, d] }) => a < X + radius && c > X - radius && b < Z + radius && d > Z - radius,
    );
    for (const { ring, h, c, room } of blocks) {
      const roof = new T.Mesh(polygon(ring), roofMat);
      roof.position.y = h;
      roofs.add(roof);
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i],
          [u, v] = ring[(i + 1) % ring.length],
          l = Math.hypot(x - u, z - v);
        if (l < 0.05) continue;
        const m = at((x + u) / 2, (z + v) / 2, Math.atan2(u - x, v - z));
        // Only interrupt the mapped facade at the two doorways.
        if (room && i === room.wall) {
          const [a] = relative(room, x, z),
            [b] = relative(room, u, v);
          const mid = (-a / (b - a)) * l;
          const width = 3.2;
          const left = mid - width / 2,
            right = l - mid - width / 2;
          cube.part(m, '#cf976c', 0, h / 2, -l / 2 + left / 2, 0.25, h, left);
          cube.part(m, '#cf976c', 0, h / 2, l / 2 - right / 2, 0.25, h, right);
          cube.part(m, '#cf976c', 0, (h + 4) / 2, mid - l / 2, 0.25, h - 4, width);
          cube.part(m, '#fff0d2', 0, h, 0, 0.635, 0.277, l + 0.415);
          for (let y = 2.3; y < h - 0.7; y += 3.76)
            for (let k = 1.7; k < l - 0.9; k += 3.65) {
              if (y < 5 && Math.abs(k - mid) < 2.7) continue;
              cube.part(m, '#3b5564', 0, y, k - l / 2, 0.29, 1.76, 1.91);
              cube.part(m, '#fff2db', 0, y + 1, k - l / 2, 0.78, 0.16, 2.46);
            }
          continue;
        }
        cube.part(
          m,
          ['#e4c69d', '#c9815e', '#dfb391', '#cf976c', '#b27759'][c % 5],
          0,
          h / 2,
          0,
          0.225,
          h,
          l + 0.13,
        );
        cube.part(m, '#fff0d2', 0, h, 0, 0.635, 0.277, l + 0.415);
        if (Math.hypot(x - X, z - Z) > 130 || cube.count > 16400) continue;
        for (let y = 2.3; y < h - 0.7; y += 3.76) {
          cube.part(m, '#f2dcbd', 0, y - 0.94, 0, 0.39, 0.17, l);
          for (let k = 1.7; k < l - 0.9; k += 3.65) {
            cube.part(m, '#3b5564', 0, y, k - l / 2, 0.29, 1.76, 1.91);
            cube.part(m, '#e4d4b8', 0, y, k - l / 2, 0.32, 1.8, 0.086);
            cube.part(m, '#fff2db', 0, y + 1, k - l / 2, 0.78, 0.16, 2.46);
          }
        }
      }
    }
    grove = trees.filter(([x, z]) => Math.hypot(x - X, z - Z) < radius);
    for (const [x, z, r, i] of grove) {
      const m = at(x, z, i * 1.44),
        h = 2.65 + r * 0.93;
      const color = [
        '#679331',
        '#95ab36',
        '#408451',
        '#d68328',
        '#537e37',
        '#b9b433',
        '#e5a330',
        '#598d3d',
        '#c65929',
      ][i % 9];
      trunk.part(m, '#69432d', 0, h * 0.47, 0, r * 0.18, h * 0.94, r * 0.18);
      leaf.part(m, color, 0, h, 0, r, r * 0.85, r);
      if (Math.hypot(x - X, z - Z) > 108) continue;
      for (const s of [-1, 1]) {
        trunk.part(m, '#775036', s * 0.18 * r, h * 0.61, 0, 0.22, h * 0.52, 0.22, 0, 0, -s * 0.55);
        leaf.part(
          m,
          color,
          s * 0.578 * r,
          h - 0.65,
          0.09 * r,
          r * 0.72,
          r * 0.62,
          r * 0.75,
          0,
          s * 0.6,
          0.2,
        );
        leaf.part(m, color, 0, h + 0.14, s * r * 0.58, r * 0.811, r * 0.777, r * 0.71);
        trunk.part(m, '#63422d', s * 0.351, 0.374, 0, 0.31, 1.122, 0.29, 0, 0, s * 0.67);
      }
      if (Math.hypot(x - X, z - Z) < 68)
        for (let j = 1; j < 23; j++)
          patch.part(
            m,
            j % 2 ? '#cc772b' : '#e3ad3f',
            Math.cos(j * 7) * j * 0.155,
            0.066,
            Math.sin(j * 7) * j * 0.15,
            0.194,
            0.104,
            1,
            -Math.PI / 2,
            0,
            j,
          );
    }
    for (const p of packs) {
      p.visible = p.count > 0;
      p.count = Math.min(p.count, p.instanceMatrix.count);
      p.finish();
    }
  }
  function blocked(x, z, cam = false) {
    if (!contains(boundary, x, z)) return true;
    if (
      obstacles.some(
        ([a, b, c, d]) =>
          x > a - 0.29 && x < c + 0.29 && z > b - 0.29 && z < d + 0.29 && (!cam || c - a > 2 || d - b > 2),
      )
    )
      return true;
    if (
      blocks.some(({ ring, room, bounds: [a, b, c, d] }) => {
        if (x < a || x > c || z < b || z > d || !contains(ring, x, z)) return false;
        if (!room) return true;
        const [u, v] = relative(room, x, z);
        return !((Math.abs(u) < 10.5 && v > -7.2 && v < 7.23) || (Math.abs(u) < 1.28 && v >= 7.1));
      })
    )
      return true;
    if (!cam && grove.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (0.24 + 0.085 * r) ** 2))
      return true;
    return (
      water.some((r) => contains(r, x, z)) &&
      !paths.some((p) => {
        let t = Math.max(0, Math.min(p.l, (x - p.x) * p.dx + (z - p.z) * p.dz));
        return Math.hypot(x - p.x - t * p.dx, z - p.z - t * p.dz) < p.w + 2;
      })
    );
  }
  return {
    stream,
    blocked,
    places,
    roads,
    boundary,
    buildings,
    water,
    roadMat,
    get grove() {
      return grove;
    },
    get paths() {
      return paths;
    },
  };
}
