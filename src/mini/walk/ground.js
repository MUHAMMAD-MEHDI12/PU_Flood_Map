import {footbridges, paving, gateOffset} from '../survey';
import { halls, hallFrame, hostelGate } from '../halls';
import { transport } from './transport';
import { prepareTeaching, classroomAt, schoolCollision } from './teaching';
import { departments, medianTrees } from '../academic';
import { horizon } from './horizon';
import { architecture, plainShell, bungalow } from '../landmarks';
import { crossings } from './underpass';
import { addFacadeSigns } from '../facadeSigns';
import * as T from 'three';
import { campusExtras } from './campusExtras';
import { covered } from './facades';
import { libraryAt, libraryBlocked } from './library';
import { labAt, labBlocked } from './lab';
import { onHostelRoad } from './hostelRoad';
import { masonry, worldTexture, windowTexture, crown, leafTexture } from './surfaces';
import { HALF } from '../engine';
import { Pieces } from '../students';
import { texture, landmarks, corridors, rooms, relative, inside } from './places';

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
  prepareTeaching(data, local);
  corridors.length = 0;
  for (const plan of halls) corridors.push(hallFrame(plan, project(data.buildings[plan.id].r)));
  const buses = transport(scene, local);
  const obstacles = [],
    places = landmarks(scene, obstacles),
    boundary = project(data.pu);
  const grass = texture(1024, 1024, (g, w) => {
    g.fillStyle = '#6f8446';
    g.fillRect(0, 0, w, w);
    // Worn, dry and lush patches under short blades.
    for (let i = 0; i < 150; i++) {
      const x = Math.random() * w, y = Math.random() * w, r = 30 + Math.random() * 95;
      for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
        if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > w) continue;
        const fill = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        fill.addColorStop(0, ['#8f8a5430', '#4f6d3038', '#7d954a30'][i % 3]);
        fill.addColorStop(1, '#00000000');
        g.fillStyle = fill;
        g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      }
    }
    for (let i = 0; i < 90000; i++) {
      g.fillStyle = ['#3f57254d', '#a9b56f3d', '#56722f55', '#c2b98a26'][i % 4];
      g.fillRect(Math.random() * w, Math.random() * w, 1.3, 2 + Math.random() * 3);
    }
  });
  grass.wrapS = grass.wrapT = T.RepeatWrapping;
  // The longest campus span in this frame is 5.57 km. Cover it even
  // when the player is near a boundary, at the original 20 m texture scale.
  const lawnWidth = 12000;
  grass.repeat.set(lawnWidth / 20, lawnWidth / 20);
  const lawn = new T.Mesh(
    new T.PlaneGeometry(lawnWidth, lawnWidth, 120, 120).rotateX(-Math.PI / 2),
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
  const buildings = data.buildings
    .map(({ r, h, c, gone, n }, id) => {
      const ring = project(r),
        x = ring.map((a) => a[0]),
        z = ring.map((a) => a[1]);
      return {
        ring,
        id,
        h,
        c,
        gone,
        house: bungalow({ r }, id),
        jali: /arab|archaeo|oriental|physics|geolog|geograph|information man|mathem|gemston|history|economics|compter/i.test(n || '') || id === 1454,
        fronts: r.length && Array.from({ length: r.length / 2 }, (_, i) => covered([r[i * 2], r[i * 2 + 1]], [r[(i * 2 + 2) % r.length], r[(i * 2 + 3) % r.length]])),
        room: rooms.find((r) => r.ids.includes(id)),
        bounds: [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)],
      };
    })
    .filter(({ id, gone }) => !gone && id !== 1341 && id !== 1340 && id !== 989 && id !== 1542);
  // The shared science passage runs beneath the end of the adjoining
  // wing. Keep its upper floors and roof on the original map polygon.
  const passageWidth = 5.15;
  const signs = addFacadeSigns(scene, data, (x, y, h) => {
    const [u, v] = local(x, y);
    return new T.Vector3(u, h, v);
  });
  const details = architecture(scene, data, (x, y, h) => {
    const [u, v] = local(x, y);
    return new T.Vector3(u, h, v);
  });
  const promenades = details
    .filter((g) => g.userData.walkers)
    .map((g) => {
      const { width, z, covered, m } = g.userData.walkers;
      const start = new T.Vector3(0, 0, z).applyMatrix4(m);
      const dir = new T.Vector3(1, 0, 0).transformDirection(m);
      return { start, dir, width, covered };
    });
  const tunnels = crossings(scene, data, local);
  function projectPoint(e,n,h){
    const [u,v]=local(e,n);
    return new T.Vector3(u,h,v);
  }
  paving(scene,projectPoint,tunnels.cut);
  const over = footbridges(scene,projectPoint);
  const passage={
    ...tunnels, bridges:over.bridges,
    at:(x,z,width)=>over.at(x,z,width) ?? tunnels.at(x,z,width)
  };
  const extras = campusExtras(scene, data, local, lp, { passage, tunnels, over, contains, promenades });
  const roads = [];
  for (const e of data.roads) {
    if (e.t) continue;
    const points = project(e.p);
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i],
        l = Math.hypot(u - x, v - z);
      if (l < 0.05) continue;
      // The road in line with a tunnel has no surface between the portals.
      const tube = tunnels.passages.find((p) => [[x, z], [u, v]].every(([a, b]) => Math.abs((a - p.x) * p.dz - (b - p.z) * p.dx) < 3.2 && Math.abs((a - p.x) * p.dx + (b - p.z) * p.dz) < p.half + 260));
      if (tube) {
        const along = (a, b) => (a - tube.x) * tube.dx + (b - tube.z) * tube.dz, s = along(x, z), t = along(u, v);
        if (Math.max(Math.abs(s), Math.abs(t)) < tube.half + 1 && s * t > 0) continue;
        const k = Math.min(Math.abs(s), Math.abs(t)), edge = tube.half;
        if (k < edge && s * t > 0) {
          const f = (edge - k) / Math.abs(Math.abs(t) - Math.abs(s)), near = Math.abs(s) < Math.abs(t);
          const nx = near ? x + (u - x) * f : u + (x - u) * f, nz = near ? z + (v - z) * f : v + (z - v) * f;
          const [a, b, c, d] = near ? [nx, nz, u, v] : [x, z, nx, nz], m = Math.hypot(c - a, d - b);
          roads.push({ x: a, z: b, u: c, v: d, dx: (c - a) / m, dz: (d - b) / m, l: m, w: HALF[e.c], one: e.o, a: Math.atan2(c - a, d - b) });
          continue;
        }
      }
      roads.push({
        x,
        z,
        u,
        v,
        dx: (u - x) / l,
        dz: (v - z) / l,
        l,
        w: Math.abs(x) < 0.2 && Math.abs(u) < 0.3 && z >= -113.3 && z < 13 && v < 19 ? 4.75 : (e.w ?? HALF[e.c]),
        one: e.o,
        a: Math.atan2(u - x, v - z),
      });
    }
  }
  // The mapped service road ends short of the Hall 4 forecourt. Continue only
  // its local access paving, without adding a through route for traffic.
  {
    const [x, z] = local(5166.9, -1417),
      [u, v] = local(5122.6, -1385.5);
    const l = Math.hypot(u - x, v - z);
    roads.push({
      x,
      z,
      u,
      v,
      l,
      dx: (u - x) / l,
      dz: (v - z) / l,
      w: 3,
      one: false,
      a: Math.atan2(u - x, v - z),
    });
  }
  const { east, north, nx, ny } = hostelGate;
  const [gx, gz] = local(east, north),
    [ax, az] = local(east + nx, north + ny);
  const gateX = ax - gx,
    gateZ = az - gz;
  const medianStart = data.trees.length - medianTrees.length;
  const trees = data.trees
    .map(([x, y, r], i) => [...local(x, y), Math.min(r, 5), i, i >= medianStart ? 11.2 + (i % 3) * 0.6 : 0])
    .filter(
      ([x, z]) =>
        !(Math.abs(x) < 9 && z > -119 && z < gateOffset+20) &&
        !passage.at(x, z, 6) &&
        !inside(x, z) &&
        !rooms.some((r) => {
          const [u, v] = relative(r, x, z);
          return Math.abs(u) < 14 && v > -10 && v < 21;
        }),
    )
    .concat(
      places.trees.filter(([x, z]) => {
        const [east, south] = grid(x, z);
        return clearance.clear(east, -south);
      }),
    )
    .filter(([x, z]) => extras.keep(x, z))
    .concat(extras.trees.map(([x, z, r, i, tall]) => [x, z, r, i, tall]));
  // OSM way 30968991. Use the actual bend and leave gaps at junctions.
  const avenue = roads.filter((r) => {
    const [e, n] = grid(r.x, r.z),
      [u, v] = grid(r.u, r.v);
    return (
      r.w === 3 &&
      e > 5138 &&
      e < 5427 &&
      n > 1348 &&
      n < 1711 &&
      u < e &&
      v > n &&
      Math.abs((e - u) / (v - n) - 0.8) < 0.2
    );
  });
  const fences = [];
  for (const road of avenue) {
    const { x, z, dx, dz, l } = road;
    for (const side of [-1, 1]) {
      const edge = (d, w) => [x + d * dx + w * dz * side, z + d * dz - w * dx * side];
      for (let d = 7; d < l - 5; d += 10.8) {
        const [a, b] = edge(d, 6.66 + 0.65 * Math.sin(d)),
          [e, n] = grid(a, b);
        if (
          Math.hypot(e - 5161.5, n - 1695) > 9 &&
          Math.hypot(a - gx, b - gz) > 13 &&
          clearance.clear(e, -n) &&
          !buildings.some((bl) => contains(bl.ring, a, b)) &&
          !trees.some(([tx, tz]) => Math.hypot(tx - a, tz - b) < 4.2)
        ) {
          // hostelRoad.js plants this avenue from the photographs.
          void d;
        }
      }
      if (l < 30) continue;
      // Short runs of brick with concrete screen inserts like the Hostel Road clip.
      for (let d = 9; d < l - 9; d += 3.2) {
        const [a, b] = edge(d, 8.14),
          [e, n] = grid(a, b);
        if (!clearance.clear(e, -n) || buildings.some((bl) => contains(bl.ring, a, b))) continue;
        if (
          roads.some(
            (r) => r !== road && Math.min(Math.hypot(a - r.x, b - r.z), Math.hypot(a - r.u, b - r.v)) < 12,
          )
        )
          continue;
        // Open railings and three gateways on the side of the playing fields.
        const [along, across] = extras.grounds.frame.uv(a, b), field = across > -6;
        // The side of the grounds is open, with trees and a hedge instead.
        void along; if (field) continue;
        fences.push({ a, b, dx, dz, angle: road.a, field, screen: Math.floor(d / 14) % 3 === 1 });
      }
    }
  }
  // Keep the tall shade trees on the verges, away from the gallery gates,
  // motorcycle parking and the two walking lanes. Distances start at the gate.
  for (const side of [-1, 1]) {
    const offsets =
      side === 1
        ? [6, 19, 53, 69, 83, 103, 120, 144]
        : [6, 20, 35, 71, 87, 101, 119, 134, 150];
    for (const d of offsets) {
      const a = gx - gateX * d + side * gateZ * 6.08,
        b = gz - gateZ * d - side * gateX * 6.08;
      const [e, south] = grid(a, b);
      if (
        !clearance.clear(e, -south) ||
        trees.some(([x, z]) => Math.hypot(x - a, z - b) < 4.2) ||
        buildings.some((bl) => contains(bl.ring, a, b)) ||
        corridors.some((h) => h.blocked(a, b))
      )
        continue;
      trees.push([a, b, 4.1 + 0.4 * Math.sin(d), trees.length, 8.25 + 0.9 * Math.sin(d)]);
    }
  }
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
    leaf = batch(crown(lp ? 18 : 38), 11000),
    road = batch(new T.BoxGeometry(), 9500, false);
  // Leaf sprays with outward normals give a soft, uneven outline.
  Object.assign(leaf.material, { map: leafTexture(), alphaTest: 0.42, side: T.DoubleSide, emissive: new T.Color('#0d1507') });
  const panes = batch(new T.BoxGeometry(), 7000, false);
  panes.material.dispose();
  panes.material = new T.MeshPhongMaterial({ map: windowTexture(), shininess: 90, specular: 0x56646c });
  // Cream breeze-block panels beside the windows of the old departments.
  const lattice = batch(new T.BoxGeometry(), 2600, false);
  lattice.material.dispose();
  lattice.material = new T.MeshLambertMaterial({ map: texture(128, 192, (g, w, h) => {
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const x = 5 + i * 20, y = 7 + j * 20.3; g.fillStyle = '#5d5142'; g.fillRect(x, y, 16, 16); g.fillStyle = '#e0d5bd'; g.beginPath(); g.moveTo(x + 8, y + 2); g.lineTo(x + 14, y + 8); g.lineTo(x + 8, y + 14); g.lineTo(x + 2, y + 8); g.fill(); }
  }) });
  const patch = batch(new T.CircleGeometry(0.5, 16), 3300, false);
  const curb = batch(new T.BoxGeometry(), 5500, false);
  const shade = batch(new T.CircleGeometry(0.5, 13), 4000, false);
  Object.assign(shade.material, { transparent: true, opacity: lp ? 0.23 : 0.12, depthWrite: false });
  const bricks = batch(new T.BoxGeometry(), 4500);
  masonry(bricks.material);
  masonry(cube.material);
  const base = new T.Object3D();
  const at = (x, z, a = 0) => {
    base.position.set(x, 0, z);
    base.rotation.y = a;
    base.updateMatrix();
    return base.matrix;
  };
  const grit = texture(256, 256, (g, w) => {
    g.fillStyle = '#eeeae7';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 40000; i++) {
      g.fillStyle = i % 2 ? '#605d5525' : '#ffffff55';
      g.fillRect(Math.random() * w, Math.random() * w, 1.4, 1.4);
    }
  });
  grit.wrapS = grit.wrapT = T.RepeatWrapping;
  const roadMat = new T.MeshPhongMaterial({ map: grit, shininess: 23, specular: 0x171717 });
  roadMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vMapUv=(instanceMatrix*vec4(position,1.)).xz/5.;
    `,
    );
  };
  road.material.dispose();
  road.material = roadMat;
  for (const mat of [lawn.material, roadMat, curb.material, shade.material, patch.material]) passage.cut(mat);
  const roofs = new T.Group();
  scene.add(roofs);
  const roofMat = new T.MeshLambertMaterial({ color: 0xd6c7ac, side: T.DoubleSide });
  let lastX = Infinity,
    lastZ = Infinity,
    blocks = [],
    paths = [],
    grove = [];
  const distant = horizon(scene, buildings, roads, trees);
  const radius = lp ? 135 : 230;
  function stream(X, Z) {
    if (Math.hypot(X - lastX, Z - lastZ) < 43) return;
    for (const group of details) {
      const a = group.userData.anchor;
      group.visible = Math.hypot(a.x - X, a.z - Z) < radius + 100;
    }
    for (const sign of signs) sign.visible = Math.hypot(sign.position.x - X, sign.position.z - Z) < radius;
    // Keep triangles local to prevent loss of depth precision on grazing views.
    lawn.position.set(20 * Math.round(X / 20), 0, 20 * Math.round(Z / 20));
    lastX = X;
    lastZ = Z;
    extras.stream(X, Z);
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
    for (const { x, z, l, w, a, one, u, v } of paths) {
      const m = at(x, z, a);
      const junction =
        w === 2.3 &&
        (Math.hypot(x, z - 18.4) < 1 || Math.hypot(x + l * Math.sin(a), z + l * Math.cos(a) - 18.4) < 1);
      const end = junction ? 5.2 : 0;
      const shift = Math.hypot(x, z - 18.4) < 1 ? end * 0.5 : -end * 0.5;
      // Hostel Road is bare asphalt between soil verges: no kerbs, no paint.
      const [e1, n1] = grid(x, z), [e2, n2] = grid(u, v), plain = onHostelRoad(e1, -n1, e2, -n2);
      road.part(m, plain ? '#8b7059' : '#cabfa8', 0, 0.009, l / 2, 2 * w + 4.3, 0.031, l + 0.5);
      road.part(m, plain ? '#6e6f70' : '#5c6267', 0, plain ? 0.026 : 0.022, l / 2, 2 * w, 0.038, l + 0.38);
      if (plain) continue;
      for (const s of [-1, 1]) {
        road.part(m, '#fff3c8', s * (w - 0.25), 0.044, l / 2 + shift, 0.114, 0.009, l - end);
        // Leave junctions open. Use separate instancing for the alternating kerbs.
        if (w >= 3 && l > 10) {
          for (let k = 3; k < l - 4 && curb.count < curb.instanceMatrix.count; k += 1.06) {
            if (Math.hypot(x + Math.sin(a) * k - X, z + Math.cos(a) * k - Z) > 115) continue;
            curb.part(
              m,
              Math.round((k - 3) / 1.06) % 2 ? '#343536' : '#e2b245',
              s * (w + 0.085),
              0.093,
              k,
              0.19,
              0.147,
              1.061,
            );
          }
        } else if (!junction) road.part(m, '#d7cbb5', s * (w + 0.085), 0.026, l / 2, 0.17, 0.026, l);
      }
      if (!one && w >= 3)
        for (let j = 2; j < l - 1; j += 6)
          if (Math.abs(x + j * Math.sin(a)) > 1 || Math.abs(z + j * Math.cos(a) - 6.35) > 2.7)
            road.part(m, '#fff8dd', 0, 0.045, j, 0.116, 0.008, 2.83);
    }
    for (const { a, b, angle, screen, field } of fences) {
      if (Math.hypot(X - a, Z - b) > 125) continue;
      const m = at(a, b, angle);
      if (field) {
        bricks.part(m, '#a4583f', 0, 0.28, 0, 0.26, 0.56, 3.21);
        cube.part(m, '#d9d2c2', 0, 0.6, 0, 0.36, 0.09, 3.2);
        bricks.part(m, '#a4583f', 0, 0.85, 1.6, 0.36, 1.7, 0.36);
        for (const y of [0.85, 1.5]) cube.part(m, '#3a5663', 0, y, 0, 0.04, 0.05, 3.2);
        for (let i = -4; i <= 4; i++) cube.part(m, '#3a5663', 0, 1.1, i * 0.34, 0.03, 0.96, 0.03);
        continue;
      }
      if (!screen || screen) {
        // Red painted brick with a concrete coping and spear-topped railings.
        bricks.part(m, screen ? '#a5765c' : '#96453f', 0, 1.05, 0, 0.3, 2.1, 3.21);
        cube.part(m, '#a69d8f', 0, 2.16, 0, 0.44, 0.14, 3.21);
        for (const y of [2.36, 2.74]) cube.part(m, '#1b1e22', 0, y, 0, 0.04, 0.045, 3.2);
        if (Math.hypot(X - a, Z - b) < 70) for (let i = -8; i <= 8; i++) cube.part(m, '#1b1e22', 0, 2.6, i * 0.19, 0.026, 0.78, 0.026);
        continue;
      }
      if (screen) {
        cube.part(m, '#625952', 0, 1.4, 0, 0.31, 1.2, 2.24);
        for (let i = -6; i <= 6; i++) cube.part(m, '#e1d6c5', 0, 1.4, i * 0.18, 0.33, 1.2, 0.07);
        for (let j = -3; j <= 3; j++) cube.part(m, '#e1d6c5', 0, 1.4 + j * 0.18, 0.34, 0.07, 2.25);
      }
    }
    blocks = buildings.filter(
      ({ bounds: [a, b, c, d] }) => a < X + radius && c > X - radius && b < Z + radius && d > Z - radius,
    );
    for (const { ring, h, c, room, id, fronts, jali, house } of blocks) {
      const hall = corridors.find((p) => p.id === id);
      if (id === 1425) continue;
      const roof = new T.Mesh(polygon(ring), roofMat);
      roof.position.y = h;
      roofs.add(roof);
      rooftop(id, ring, h);
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i],
          [u, v] = ring[(i + 1) % ring.length],
          l = Math.hypot(x - u, z - v);
        if (l < 0.05) continue;
        const m = at((x + u) / 2, (z + v) / 2, Math.atan2(u - x, v - z));
        if (id === 1447 && (i === 0 || i === 7)) {
          bricks.part(m, '#cb897e', 0, h / 2, 0, 0.54, h, l + 0.04);
          continue;
        }
        if (id === 1380 && i === 16) {
          // Entrance opening for the library doors.
          for (const s of [-1, 1]) bricks.part(m, '#a75846', 0, h / 2, s * (l + 3.4) / 4, 0.225, h, (l - 3.4) / 2);
          bricks.part(m, '#a75846', 0, (h + 3.25) / 2, 0, 0.225, h - 3.25, 3.42);
          continue;
        }
        if (id === 861 && i === 2) {
          // The incubation centre door, 58% of the way along this wall.
          const near = l * 0.58 - 1.7, far = l * 0.42 - 1.7;
          bricks.part(m, '#a5513c', 0, h / 2, (near - l) / 2, 0.225, h, near);
          bricks.part(m, '#a5513c', 0, h / 2, (l - far) / 2, 0.225, h, far);
          bricks.part(m, '#a5513c', 0, (h + 3) / 2, l * 0.08, 0.225, h - 3, 3.44);
          continue;
        }
        if (id === 1449 && i <= 2) {
          const clear = 3.38;
          bricks.part(m, '#b87563', 0, (h + clear) / 2, 0, 0.22, h - clear, l + 0.04);
          if (i === 1) {
            cube.part(m, '#d5d0be', -passageWidth / 2, clear, 0, passageWidth, 0.18, l);
            bricks.part(m, '#ac6a54', -passageWidth, clear / 2, 0, 0.23, clear, l);
            for (const z of [-5, 0, 5]) cube.part(m, '#fffde5', -2.6, clear - 0.11, z, 1.28, 0.08, 0.16);
          } else {
            bricks.part(m, '#b87563', 0, clear / 2, (i === 0 ? -1 : 1) * passageWidth / 2, 0.23, clear, l - passageWidth);
          }
          for (const y of [5.3, 8.72]) cube.part(m, '#3d545c', 0, y, 0, 0.25, 1.68, l - 0.92);
          continue;
        }
        // Custom teaching facades already contain open entrances.
        if (departments.some((d) => d.id === id && d.wall === i)) continue;
        if (hall && (i === hall.front || i === hall.back)) {
          const [start] = hall.uv(x, z),
            [end] = hall.uv(u, v);
          const mid = (l * start) / (start - end);
          const left = mid - 2.8,
            right = l - mid - 2.8;
          bricks.part(m, '#88604f', 0, h / 2, (left - l) / 2, 0.235, h, left);
          bricks.part(m, '#88604f', 0, h / 2, (l - right) / 2, 0.235, h, right);
          bricks.part(m, '#865945', 0, (h + 3.44) / 2, mid - l / 2, 0.235, h - 3.44, 5.62);
          continue;
        }
        if (room && i === room.wall) {
          const [a] = relative(room, x, z),
            [b] = relative(room, u, v);
          const mid = (-a / (b - a)) * l;
          const width = 3.2;
          const left = mid - width / 2,
            right = l - mid - width / 2;
          bricks.part(m, '#c88a6b', 0, h / 2, -l / 2 + left / 2, 0.25, h, left);
          bricks.part(m, '#c88a6b', 0, h / 2, l / 2 - right / 2, 0.25, h, right);
          bricks.part(m, '#c88a6b', 0, (h + 4) / 2, mid - l / 2, 0.25, h - 4, width);
          cube.part(m, '#fff0d2', 0, h, 0, 0.635, 0.277, l + 0.415);
          for (let y = 1.97; y < h - 1; y += 3.6)
            for (let k = 1.7; k < l - 0.9; k += 3.65) {
              if (y < 5 && Math.abs(k - mid) < 2.7) continue;
              panes.part(m, '#ffffff', 0, y, k - l / 2, 0.29, 1.76, 1.91);
              cube.part(m, '#e7d7bf', 0, y - 0.93, k - l / 2, 0.45, 0.135, 2.1);
              cube.part(m, '#fff2db', 0, y + 1, k - l / 2, 0.78, 0.16, 2.46);
            }
          continue;
        }
        if (plainShell(id) && id !== 861) {
          bricks.part(
            m,
            id === 1445 || id === 1367 || id === 1315 || id === 775
              ? '#f1f0e9'
              : id === 1472 || id === 1333
                ? '#d6d1c4'
                : '#a75846',
            0,
            h / 2,
            0,
            0.225,
            h,
            l + 0.09,
          );
          if (id === 1315 || id === 1713 || id === 1708 || id === 775) continue;
          if (id === 1371 || id === 1367 || id === 1442 || id === 1445 || id === 1316) {
            for (let y = 2; y < h - 1; y += 3.92)
              for (let k = 1.86; k < l - 1; k += 3.6)
                panes.part(m, '#ffffff', 0, y, k - l / 2, 0.282, 1.81, 1.64);
            continue;
          }
          if (id !== 638 && id !== 1333) cube.part(m, '#eee5d4', 0, h, 0, 0.44, 0.21, l + 0.18);
          if (
            ![1333, 638, 1472, 1380].includes(id) &&
            l > 6 &&
            h > 6 &&
            id !== 290 &&
            id !== 498 &&
            id !== 581 &&
            id !== 861 &&
            id !== 869 &&
            cube.count < 16300
          ) {
            for (let y = 5.8; y < h - 0.6; y += 4) {
              const n = Math.max(1, Math.floor((l - 0.9) / 2.3)), w = (l - 0.9) / n;
              for (let k = 0; k < n; k++) panes.part(m, '#ffffff', 0, y, (k + 0.5) * w - (l - 0.9) / 2, 0.26, 1.66, w - 0.12);
            }
          }
          continue;
        }

        if (fronts[i]) {
          // A modelled front stands against this wall.
          bricks.part(m, '#a5513c', 0, h / 2, 0, 0.225, h, l + 0.05);
          continue;
        }
        if (house) {
          // Painted bungalow: plinth, sunshades, a door, a porch and a parapet.
          const s = outside(ring, x, z, u, v), tone = ['#eadfc6', '#e6d3b4', '#dfe3da', '#ecd9c6', '#d8dfe3'][id % 5];
          (c ? bricks : cube).part(m, c ? '#b8664f' : tone, 0, h / 2, 0, 0.225, h, l + 0.13);
          cube.part(m, '#8d7f6e', 0, 0.22, 0, 0.34, 0.44, l + 0.24); cube.part(m, '#f5efe2', 0, h - 0.3, 0, 0.8, 0.14, l + 0.7); cube.part(m, '#f5efe2', 0, h + 0.14, 0, 0.3, 0.5, l + 0.3);
          if (Math.hypot(x - X, z - Z) > 150 || l < 3) continue;
          const n = Math.max(1, Math.floor(l / 3.8)), w = l / n;
          for (let k = 0; k < n; k++) {
            const q = (k + 0.5) * w - l / 2;
            if ((k + i) % 3 === 1 && l > 6) {
              cube.part(m, '#6d4329', 0, 1.1, q, 0.3, 2.15, 1); cube.part(m, '#f5efe2', s * 0.9, 2.55, q, 1.9, 0.14, 2.6);
              for (const o of [-1.1, 1.1]) cube.part(m, '#f5efe2', s * 1.7, 1.25, q + o, 0.18, 2.5, 0.18);
            } else { panes.part(m, '#ffffff', 0, 1.75, q, 0.29, 1.3, 1.5); cube.part(m, '#f5efe2', s * 0.3, 2.5, q, 0.62, 0.08, 1.9); }
          }
          continue;
        }
        if (jali) {
          // Brown brick, white floor bands, lattice panels and green awnings.
          bricks.part(m, '#96594a', 0, h / 2, 0, 0.225, h, l + 0.13);
          cube.part(m, '#f3ecdc', 0, h, 0, 0.7, 0.3, l + 0.45);
          if (Math.hypot(x - X, z - Z) > 150 || cube.count > 16200) continue;
          const s = outside(ring, x, z, u, v);
          for (let y = 1.97, f = 0; y < h - 1; y += 3.6, f++) {
            if (f) cube.part(m, '#ece4d2', 0, y - 1.95, 0, 0.5, 0.26, l + 0.2);
            const n = Math.max(1, Math.floor(l / 4.2)), w = l / n;
            for (let k = 0; k < n; k++) {
              const q = (k + 0.5) * w - l / 2;
              panes.part(m, '#ffffff', 0, y, q - 0.75, 0.29, 1.76, 1.7);
              if (w > 3.4) lattice.part(m, '#ffffff', 0, y + 0.1, q + 1.05, 0.32, 2.5, Math.min(1.6, w - 2.3));
              if (f && (k * 3 + f + id) % 4 === 0) cube.part(m, '#2f6d4f', s * 0.55, y + 1.05, q - 0.75, 0.95, 0.05, 2, 0, 0, -s * 0.5);
              if ((k * 7 + f * 3 + id) % 6 === 0) { cube.part(m, '#e6e4dc', s * 0.33, y - 1.25, q - 0.6, 0.34, 0.56, 0.82); cube.part(m, '#5c6163', s * 0.505, y - 1.25, q - 0.7, 0.02, 0.42, 0.42); }
            }
          }
          continue;
        }
        const wall = c === 0 || c === 3 ? cube : bricks;
        wall.part(
          m,
          ['#dfd2b7', '#c98063', '#db9b7d', '#e9d9bb', '#b47760'][c % 5],
          0,
          h / 2,
          0,
          0.225,
          h,
          l + 0.13,
        );
        cube.part(m, '#fff0d2', 0, h, 0, 0.635, 0.277, l + 0.415);
        if (Math.hypot(x - X, z - Z) > 130 || cube.count > 16400) continue;
        if ((c === 0 || c === 3) && l > 8 && h > 5 && cube.count < 14800) {
          for (let k = 0; k < l; k += 3.65) cube.part(m, '#f3e5cb', 0, h / 2, k - l / 2, 0.69, h, 0.21);
        }
        for (let y = 1.97; y < h - 1; y += 3.6) {
          cube.part(m, '#f2dcbd', 0, y - 0.94, 0, 0.39, 0.17, l);
          for (let k = 1.7; k < l - 0.9; k += 3.65) {
            panes.part(m, '#ffffff', 0, y, k - l / 2, 0.29, 1.76, 1.91);
            cube.part(m, '#d8cfbd', 0, y + 1, k - l / 2, 0.86, 0.12, 2.3);
            // A split air conditioner under some windows.
            if ((i * 7 + Math.round(k) + Math.round(y) + id) % 6 === 0) {
              const s = outside(ring, x, z, u, v);
              cube.part(m, '#e6e4dc', s * 0.33, y - 1.32, k - l / 2 + 0.3, 0.34, 0.56, 0.82);
              cube.part(m, '#5c6163', s * 0.505, y - 1.32, k - l / 2 + 0.2, 0.02, 0.42, 0.42);
            }
          }
        }
      }
    }
    grove = trees.filter(([x, z]) => Math.hypot(x - X, z - Z) < radius);
    distant(blocks, paths, grove);
    for (const [x, z, r, i, tall] of grove) {
      const m = at(x, z, i * 1.44),
        h = tall || 2.65 + r * 0.93;
      const color = [
        '#4d7738',
        '#789044',
        '#376844',
        '#749147',
        '#406a35',
        '#94a14e',
        '#436e39',
        '#568245',
        '#356447',
      ][i % 9];
      const distance = Math.hypot(x - X, z - Z);
      trunk.part(m, '#6b5644', 0, h * 0.47, 0, r * 0.135, h * 0.94, r * 0.135);
      shade.part(m, '#16271c', 0, 0.051, 0, r * 1.83, r * 1.57, 1, -Math.PI / 2);
      if (distance < 80) {
        shade.part(m, '#151e16', 0, 0.052, 0, r * 0.68, r * 0.71, 1, -Math.PI / 2);
        // Whitewashed bases with a narrow red ochre band on avenue trees.
        if (
          paths.some((p) => {
            const t = Math.max(0, Math.min(p.l, (x - p.x) * p.dx + (z - p.z) * p.dz));
            return Math.hypot(x - p.x - t * p.dx, z - p.z - t * p.dz) < p.w + 8;
          })
        ) {
          for (const [y, d, paint] of [
            [0.38, 0.76, '#e7e2d4'],
            [0.86, 0.2, '#9e503a'],
            [1.15, 0.38, '#eee5d3'],
          ]) {
            const width = r * (0.163 - 0.012 * y);
            trunk.part(m, paint, 0, y, 0, width, d, width);
          }
        }
      }
      leaf.part(m, color, 0, h, 0, r, r * 0.9, r);
      if (distance > 108) continue;
      for (const s of [-1, 1]) {
        trunk.part(m, '#775036', s * 0.18 * r, h * 0.61, 0, 0.22, h * 0.52, 0.22, 0, 0, -s * 0.55);
        leaf.part(m, color, s * 0.578 * r, h - 0.65, 0.09 * r, r * 0.72, r * 0.62, r * 0.75, 0, s * 0.6, 0.2);
        leaf.part(m, color, 0, h + 0.14, s * r * 0.58, r * 0.811, r * 0.777, r * 0.71);
        if (distance < 65) {
          for (let j = 0; j < 5; j++) {
            const a = j * 1.257 + s * 0.41 + i,
              dr = r * (0.66 + 0.15 * Math.sin(i + j * 7));
            leaf.part(
              m,
              s > 0 ? color : '#416735',
              dr * Math.cos(a),
              h + s * 0.36 * r + 0.27 * Math.cos(i + j),
              dr * Math.sin(a),
              0.58 * r,
              0.5 * r,
              0.55 * r,
              a,
              0,
              0.32,
            );
          }
        }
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
  // +1 or -1: the side of a wall that faces away from its own building.
  function outside(ring, x, z, u, v) {
    const l = Math.hypot(u - x, v - z);
    return contains(ring, (x + u) / 2 + ((v - z) / l) * 0.4, (z + v) / 2 - ((u - x) / l) * 0.4) ? -1 : 1;
  }
  // Stair head, water tanks and parapet, as on most Lahore roofs.
  const tops = new Map();
  function rooftop(id, ring, h) {
    if (h < 3 || id === 1425 || id === 1472 || id === 1333) return;
    let spot = tops.get(id);
    if (spot === undefined) {
      let a = 0, b = 0, best = 0;
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      const l = Math.min(...xs), r = Math.max(...xs), n = Math.min(...zs), f = Math.max(...zs);
      for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) {
        const x = l + ((r - l) * i) / 8, z = n + ((f - n) * j) / 8;
        if (!contains(ring, x, z)) continue;
        let gap = Infinity;
        ring.forEach(([p, q], k) => {
          const [u, v] = ring[(k + 1) % ring.length], len = (u - p) ** 2 + (v - q) ** 2 || 1;
          const t = Math.max(0, Math.min(1, ((x - p) * (u - p) + (z - q) * (v - q)) / len));
          gap = Math.min(gap, Math.hypot(x - p - t * (u - p), z - q - t * (v - q)));
        });
        if (gap > best) [a, b, best] = [x, z, gap];
      }
      const [p, q] = ring[0], [u, v] = ring[1];
      spot = best > 2.4 ? [a, b, Math.atan2(u - p, v - q), best] : null;
      tops.set(id, spot);
    }
    if (!spot || cube.count > 16600) return;
    const m = at(spot[0], spot[1], spot[2]);
    if (spot[3] > 4.2) {
      cube.part(m, '#cfc6b3', 0, h + 1.25, 0, 3.1, 2.5, 3.9);
      cube.part(m, '#b9b0a0', 0, h + 2.56, 0, 3.5, 0.16, 4.3);
      cube.part(m, '#4b3a2e', 0, h + 1.02, 1.97, 0.95, 2, 0.05);
    }
    const o = spot[3] > 4.2 ? 3.2 : 0;
    for (let j = 0; j < (spot[3] > 6 ? 3 : 1); j++) {
      cube.part(m, '#9c948a', o, h + 0.25, j * 1.5 - 1, 1.2, 0.5, 1.2);
      trunk.part(m, id % 3 ? '#2b5f93' : '#26282b', o, h + 1.1, j * 1.5 - 1, 1.25, 1.2, 1.25);
    }
  }
  const gate = { open: 1 };
  // The covered length has two floors. Remember which one the visitor is on.
  let under = false;
  // Likewise a footbridge: only someone who joined it at the foot of its
  // stairs is on it. Everyone else walks or rides below, on the canal road.
  let up = false;
  function follow(x, z) {
    const o = over.at(x, z, 1.85);
    if (!o) up = false;
    else if (o.floor < 0.75) up = true;
    const t = tunnels.at(x, z, 5.2);
    if (!t) under = false;
    else if (!t.covered) under = true;
  }
  const level = (x, z, width) => (up ? over.at(x, z, width) : undefined) ?? (under ? tunnels.at(x, z, width) : undefined);
  function blocked(x, z, cam = false) {
    const deck = over.at(x,z,1.85);
    if (deck && deck.floor > 0.12 && (up || deck.floor < 2.2)) return deck.side > 1.29;
    // Down in the underpass only its own walls matter, not what stands above.
    if (under && !cam) { const below = tunnels.at(x, z, 5.85); if (below) return Math.abs(below.side) > 4.92; }
    if (buses.blocked(x, z)) return true;
    const across = Math.abs((x - gx) * gateZ - (z - gz) * gateX),
      ahead = (x - gx) * gateX + (z - gz) * gateZ;
    if (
      across > 4.85 && across < 12.55 && Math.abs(ahead) < 0.68
    )
      return true;
    for (const { a, b, dx, dz } of fences) {
      if (Math.abs(x - a) > 2.45 || Math.abs(z - b) > 2.45) continue;
      if (Math.abs((x - a) * dx + (z - b) * dz) < 1.92 && Math.abs((x - a) * dz - (z - b) * dx) < 0.47)
        return true;
    }
    for (const hall of corridors) {
      const [p, q] = hall.uv(x, z);
      if (Math.abs(p) > 62 || q > 18 || q < -hall.court) continue;
      if (q > 0 && hall.blocked(x, z)) return true;
      if (p > 1 && p < 2.7 && q < -1.8 && q > -6.45) return true;
      if (q < -hall.depth && q > -hall.court) {
        if (q < -hall.court + 3.94 && p < (hall.id === 1496 ? 3 : 5) && p > (hall.id === 1496 ? -13 : -16))
          return true;
        const center = (-hall.court - hall.depth + 3.8) / 2;
        if (Math.abs(q - center) < 6.95 && [-15, -2.6, 3.08].some((u) => Math.abs(u - p) < 0.68)) return true;
        if (
          [-12, -6].some((u) => Math.abs(u - p) < (Math.abs(q - center) < 0.82 ? 2.55 : 1.5)) &&
          (Math.abs(q - center) < 0.82 || Math.abs(Math.abs(q - center) - 5) < 0.67)
        )
          return true;
        if (p > -16 && p < -10 && Math.abs(q + hall.court - 4.79) < 1.1) return true;
      }
    }
    if (extras.solid.hit(x, z, 0.28, cam)) return true;
    const crossing = tunnels.at(x, z, 5.85);
    if (crossing && (under || cam)) return under ? Math.abs(crossing.side) > 4.92 : false;
    // At street level the railing keeps people out of the open ramps, except
    // at the far end where the ramp meets the road.
    if (crossing && !crossing.covered && crossing.floor < -0.55) return true;
    if (crossing && !crossing.covered && Math.abs(crossing.side) > 4.92) return true;
    if (crossing?.covered && Math.abs(crossing.side) < 2.75) return false;
    if (libraryAt(x, z)) return libraryBlocked(x, z, cam);
    if (labAt(x, z)) return labBlocked(x, z, cam);
    const gateZLocal=z-gateOffset;
    if (!cam && gateZLocal > -3.25 && gateZLocal < 0.4 && Math.abs(x) < 6.34 && gate.open < 0.92) {
      const a = (gate.open * Math.PI) / 2;
      for (const hinge of [-6.34, 0, 6.34]) {
        const dx = Math.abs(x - hinge);
        if (dx * Math.cos(a) - gateZLocal * Math.sin(a) < 3.38 && Math.abs(dx * Math.sin(a) + gateZLocal * Math.cos(a)) < 0.28)
          return true;
      }
    }
    if (!contains(boundary, x, z) && !(Math.abs(x)<8 && z>0 && z<gateOffset+21)) return true;
    const school = classroomAt(x, z);
    if (school) return schoolCollision(school, x, z, cam);
    if (
      obstacles.some(
        ([a, b, c, d]) =>
          x > a - 0.29 && x < c + 0.29 && z > b - 0.29 && z < d + 0.29 && (!cam || c - a > 2 || d - b > 2),
      )
    )
      return true;
    if (
      blocks.some(({ ring, id, room, bounds: [a, b, c, d] }) => {
        if (x < a || x > c || z < b || z > d || !contains(ring, x, z)) return false;
        if (id === 1449) {
          const [a, b] = ring[1], [c, d] = ring[2];
          const distance = Math.abs((x - a) * (d - b) - (z - b) * (c - a)) / Math.hypot(c - a, d - b);
          if (distance < passageWidth - 0.3) return false;
        }
        if (id === 1425)
          return (
            (x - ring[3][0]) * (ring[2][0] - ring[3][0]) + (z - ring[3][1]) * (ring[2][1] - ring[3][1]) >
            59.5 * 97
          );
        const hall = corridors.find((p) => p.id === id);
        if (hall && hall.inside(x, z) && !hall.blocked(x, z)) return false;
        if (!room) return true;
        const [u, v] = relative(room, x, z);
        return !((Math.abs(u) < 10.5 && v > -7.2 && v < 7.23) || (Math.abs(u) < 1.28 && v >= 7.1));
      })
    )
      return true;
    if (grove.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (0.24 + 0.085 * r) ** 2)) return true;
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
    extras,
    follow,
    level,
    surface: () => (under = up = false),
    board: (x, z) => (up = !!over.at(x, z, 1.85)),
    heard: [],
    buses,
    passage,
    promenades,
    gate,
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
