import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Pieces } from '../students';
import { person } from './person';

// A single instanced draw per primitive, including articulated crowds.
export function painter(scene, dynamic = false, capacities = null, low = false) {
  const packs = {},
    base = new T.Object3D();
  const add = (name, geometry, n, shadow = true) => {
    const p = (packs[name] = new Pieces(capacities?.[name] ?? n, geometry));
    p.castShadow = shadow;
    p.receiveShadow = true;
    scene.add(p);
    return (c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) =>
      p.part(base.matrix, c, x, y, z, w, h, d, rx, ry, rz);
  };
  const place = (x, z, a = 0, y = 0, s = 1) => {
    base.position.set(x, y, z);
    base.rotation.set(0, a, 0);
    base.scale.setScalar(s);
    base.updateMatrix();
  };
  const box = add('box', new T.BoxGeometry(), dynamic ? 4500 : 9000);
  const soft = add('soft', new RoundedBoxGeometry(1, 1, 1, 1, 0.22), dynamic ? 2100 : 1200);
  const ball = add('ball', new T.IcosahedronGeometry(0.5, dynamic ? 0 : 1), dynamic ? 1600 : 3200);
  const rod = add('rod', new T.CylinderGeometry(0.5, 0.5, 1, 10), dynamic ? 1200 : 3500);
  const cap = add('cap', new T.ConeGeometry(0.5, 1, 12), dynamic ? 220 : 120);
  const disc = add('disc', new T.CircleGeometry(0.5, 18), dynamic ? 320 : 800, false);
  const shade = add('shade', new T.CircleGeometry(0.5, 16), 300, false);
  Object.assign(packs.shade.material, { transparent: true, opacity: 0.25, depthWrite: false });
  const wheels = dynamic
    ? {
        tyre: add('tyre', new T.TorusGeometry(0.326, 0.024, 8, 44), 20),
        rim: add('rim', new T.TorusGeometry(0.301, 0.009, 6, 44), 20),
      }
    : {};
  // Rounded anatomy for people. Static scenery never allocates these.
  const people = {};
  if (dynamic) {
    const lathe = (points) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 14);
    people.orb = add('orb', new T.SphereGeometry(0.5, low ? 8 : 12, low ? 6 : 9), 4200);
    people.dome = add('dome', new T.SphereGeometry(0.5, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), 420);
    people.limb = add('limb', new T.CapsuleGeometry(0.5, 2, low ? 2 : 3, low ? 6 : 9).scale(1, 1 / 3, 1), 4200);
    people.torso = add('torso', lathe([[0, -0.5], [0.37, -0.5], [0.385, -0.34], [0.375, -0.1], [0.44, 0.12], [0.49, 0.28], [0.46, 0.4], [0.3, 0.465], [0.13, 0.5], [0, 0.5]]), 420);
    people.skirt = add('skirt', lathe([[0, 0.5], [0.36, 0.5], [0.4, 0.2], [0.44, -0.15], [0.5, -0.5], [0.46, -0.5]]), 320);
    packs.skirt.material.side = T.DoubleSide;
  }
  const reset = () => Object.values(packs).forEach((p) => (p.count = 0));
  const finish = () =>
    Object.values(packs).forEach((p) => {
      p.count = Math.min(p.count, p.instanceMatrix.count);
      p.finish();
    });
  // Join endpoints with the local Y axis of a limb.
  function link(c, a, b, d, shape = people.limb || soft) {
    const [x, y, z] = b.map((v, i) => v - a[i]),
      l = Math.hypot(x, y, z);
    shape(
      c,
      a[0] + x / 2,
      a[1] + y / 2,
      a[2] + z / 2,
      d,
      people.limb && shape === people.limb ? l + d * 0.62 : l + 0.015,
      d,
      Math.atan2(z, y),
      0,
      -Math.asin(x / l),
    );
  }
  return { ...wheels, ...people, place, box, soft, ball, rod, disc, cap, shade, link, finish, reset, base, packs };
}
const dark = '#172337',
  snow = '#fff7e8',
  lime = '#99da2b',
  metal = '#303945';
export function scooter(p) {
  const { rod, box, soft, link } = p;
  for (const z of [-0.56, 0.55]) {
    rod(dark, 0, 0.135, z, 0.266, 0.095, 0.266, 0, 0, Math.PI / 2);
    rod('#879bad', 0, 0.135, z, 0.143, 0.105, 0.143, 0, 0, Math.PI / 2);
    rod(lime, 0, 0.135, z, 0.072, 0.126, 0.072, 0, 0, Math.PI / 2);
  }
  soft(lime, 0, 0.17, 0.045, 0.225, 0.095, 1);
  box(metal, 0, 0.22, 0.065, 0.21, 0.025, 0.9);
  link(lime, [0, 0.14, -0.56], [0, 1.31, -0.39], 0.074, rod);
  box(dark, 0, 1.31, -0.39, 0.62, 0.053, 0.065);
  for (const x of [-0.23, 0.23]) rod(metal, x, 1.31, -0.39, 0.075, 0.16, 0.075, 0, 0, 1.571);
  box(lime, 0, 1.31, -0.39, 0.12, 0.13, 0.092);
  box(snow, 0, 1.32, -0.44, 0.094, 0.048, 0.012);
  soft(metal, 0, 0.277, 0.535, 0.15, 0.07, 0.26);
  box('#ff3831', 0, 0.285, 0.67, 0.108, 0.045, 0.015);
}
export function umbrella(p, c, y = 2.16) {
  p.rod(metal, 0.29, (y + 1.1) / 2, -0.28, 0.023, y - 1.1, 0.023);
  p.cap(c, 0.29, y + 0.12, -0.28, 1.74, 0.38, 1.74);
  p.rod(snow, 0.29, y - 0.067, -0.28, 1.74, 0.035, 1.74);
  p.ball(metal, 0.29, y + 0.335, -0.28, 0.075, 0.09, 0.075);
}
export function student(p, i, phase, pace = 0, mode = 'walk', rain = false, kit = null) {
  person(p, i, phase, pace, mode, rain, scooter, umbrella, kit);
}
export function vehicle(p, type, c, braking) {
  const { box, soft, rod, shade } = p;
  const bus = type === 'bus' || type === 'truck',
    bike = type === 'moto',
    auto = type === 'rickshaw';
  const w = bus ? 2.38 : bike ? 0.52 : auto ? 1.38 : 1.77,
    l = bus ? 10 : bike ? 1.9 : auto ? 2.65 : 4.24,
    h = bus ? 2.72 : auto ? 1.84 : 1.43;
  shade('#192438', 0, 0.094, 0, w * 1.24, l * 1.1, 1, -1.571);
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      const x = bike ? 0 : s * (w / 2 - 0.075),
        z = end * l * 0.327,
        r = bus ? 0.46 : 0.303;
      rod('#19212b', x, r, z, 2 * r, 0.2, 2 * r, 0, 0, 1.571);
      rod('#b6babe', x, r, z, 1.12 * r, 0.218, 1.12 * r, 0, 0, 1.571);
    }
    box('#fffacd', s * w * 0.33, 0.66, -l / 2, w * 0.16, 0.131, 0.038);
    box(braking ? '#ff371b' : '#b3271b', s * w * 0.33, 0.65, l / 2, w * 0.17, 0.126, 0.038);
  }
  if (bike) {
    soft(c, 0, 0.65, 0, 0.45, 0.42, 1.39);
    soft(metal, 0, 0.88, 0.098, 0.48, 0.134, 0.882);
    p.torso(c, 0, 1.2, 0.014, 0.44, 0.62, 0.26, -0.15);
    p.orb(dark, 0, 1.64, -0.065, 0.27, 0.29, 0.31);
    p.orb('#3b4a57', 0, 1.63, -0.15, 0.21, 0.12, 0.16);
    for (const s of [-1, 1]) {
      p.link(c, [s * 0.19, 1.41, 0], [s * 0.33, 1.09, -0.57], 0.14);
      p.link(dark, [s * 0.2, 1, 0], [s * 0.285, 0.37, -0.24], 0.17);
    }
    return;
  }
  soft(c, 0, bus ? 1 : 0.666, 0, w, bus ? 1.38 : 0.729, l);
  const top = bus ? l * 0.985 : auto ? l * 0.81 : l * 0.61;
  soft('#314754', 0, bus ? 2.09 : 1.09, 0, w * 0.93, bus ? 1.01 : auto ? 1 : 0.67, top);
  soft(auto ? dark : c, 0, h - 0.06, 0, w * 0.94, 0.142, top);
  for (let j = 0; j <= (bus ? 8 : 2); j++)
    box(c, 0, bus ? 2.08 : 1.159, top * (j / (bus ? 8 : 2) - 0.5), w * 0.94, bus ? 1 : 0.47, 0.073);
  box('#f2e4be', 0, 0.55, l / 2, 0.46, 0.144, 0.029);
  box(dark, 0, 0.486, -l / 2, w * 0.51, 0.17, 0.03);
}

// A parked motorcycle, facing local -Z on its side stand.
export function motorbike(p, c) {
  const { rod, box, soft, link, ball } = p;
  for (const z of [-0.62, 0.6]) {
    rod('#1b1e22', 0, 0.29, z, 0.58, 0.085, 0.58, 0, 0, Math.PI / 2);
    rod('#a9adb1', 0, 0.29, z, 0.4, 0.09, 0.4, 0, 0, Math.PI / 2);
    rod('#2a2d31', 0, 0.29, z, 0.34, 0.095, 0.34, 0, 0, Math.PI / 2);
    box(c, 0, 0.6, z + (z < 0 ? 0.02 : -0.02), 0.11, 0.03, 0.44);
  }
  soft(c, 0, 0.8, -0.14, 0.24, 0.2, 0.5);
  soft('#1d1f23', 0, 0.82, 0.38, 0.23, 0.1, 0.66);
  box('#8d9297', 0, 0.42, -0.02, 0.24, 0.27, 0.34);
  rod('#c8cacc', 0.15, 0.31, 0.35, 0.075, 0.74, 0.075, Math.PI / 2);
  for (const s of [-1, 1]) {
    link('#9ba0a5', [s * 0.075, 0.29, -0.62], [s * 0.06, 0.95, -0.42], 0.035, rod);
    link('#9ba0a5', [s * 0.085, 0.29, 0.6], [s * 0.09, 0.75, 0.45], 0.035, rod);
    link('#26292d', [s * 0.04, 0.98, -0.4], [s * 0.32, 1.02, -0.28], 0.032, rod);
  }
  ball('#dfe3e2', 0, 0.87, -0.52, 0.17, 0.17, 0.12);
  box('#c5342b', 0, 0.76, 0.74, 0.13, 0.06, 0.05);
  box('#e8e4d6', 0, 0.63, 0.8, 0.17, 0.11, 0.012);
}
