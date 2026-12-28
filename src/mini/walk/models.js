import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Pieces } from '../students';

// A single instanced draw per primitive, including articulated crowds.
export function painter(scene, dynamic = false, capacities = null) {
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
  const reset = () => Object.values(packs).forEach((p) => (p.count = 0));
  const finish = () =>
    Object.values(packs).forEach((p) => {
      p.count = Math.min(p.count, p.instanceMatrix.count);
      p.finish();
    });
  // Join endpoints with the local Y axis of a limb.
  function link(c, a, b, d, shape = soft) {
    const [x, y, z] = b.map((v, i) => v - a[i]),
      l = Math.hypot(x, y, z);
    shape(
      c,
      a[0] + x / 2,
      a[1] + y / 2,
      a[2] + z / 2,
      d,
      l + 0.015,
      d,
      Math.atan2(z, y),
      0,
      -Math.asin(x / l),
    );
  }
  return { ...wheels, place, box, soft, ball, rod, disc, cap, shade, link, finish, reset, base, packs };
}
const dark = '#172337',
  snow = '#fff7e8',
  lime = '#99da2b',
  metal = '#303945';
export const shirts = [
  '#11599b',
  '#b84437',
  '#f7c053',
  '#30816c',
  '#513e77',
  '#faebcc',
  '#bc5172',
  '#558995',
  '#e37640',
];
const skins = ['#c98050', '#ad6037', '#eaad79', '#965431', '#d6895d'];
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
// Faces local -Z. Forward kinematics keeps ankles, knees, shoulders and hands attached.
export function student(p, i, phase, pace = 0, mode = 'walk', rain = false) {
  const { box, soft, ball, link, shade } = p;
  const hero = i === 0,
    guard = mode === 'guard',
    shirt = guard ? '#157340' : hero ? '#00675d' : shirts[i % shirts.length],
    skin = skins[i % 5],
    pants = guard ? '#16402d' : i % 3 ? '#334159' : dark;
  const seated = ['read', 'eat', 'type'].includes(mode),
    ride = mode === 'ride',
    joy = mode === 'dance',
    cover = rain && !joy && !seated && !ride;
  // Match planted foot speed to the ground while the other foot swings forward.
  const walking = mode === 'walk';
  const c = Math.sin(phase),
    lift = ride
      ? 0.22
      : seated
        ? -0.31
        : joy
          ? 0.17 * Math.abs(c)
          : 0.036 * pace * (walking ? Math.cos(phase) ** 2 : Math.abs(c));
  const h = 0.83 + lift;
  shade('#162232', 0, 0.115, 0, ride ? 0.64 : 0.79, ride ? 1.52 : 0.6, 1, -Math.PI / 2);
  if (ride) scooter(p);
  for (const s of [-1, 1]) {
    const x = s * 0.109,
      swing = s * Math.cos(phase),
      k = (walking && swing < 0 ? (2 / Math.PI) * Math.asin(c) : c) * s * pace;
    const hip = [x, h, 0],
      knee = [x, seated ? 0.51 : h - 0.38, -0.055 - 0.17 * k],
      ankle = [x, 0.128 + (ride ? 0.22 : 0) + Math.max(0, swing) * 0.139 * pace, -0.32 * k];
    if (walking) {
      const dz = ankle[2],
        dy = h - ankle[1],
        span = Math.hypot(dz, dy);
      const bend = Math.sqrt(Math.max(0, 0.391 ** 2 - (span * span) / 4));
      knee[1] = (h + ankle[1]) / 2 - (bend * dz) / span;
      knee[2] = dz / 2 - (bend * dy) / span;
    }
    if (seated) {
      knee[2] = -0.375;
      ankle[2] = -0.395;
    }
    if (ride) {
      knee[2] = s * 0.085;
      ankle[2] = s * 0.19;
      ankle[0] = s * 0.054;
    }
    link(pants, hip, knee, 0.185);
    link(pants, knee, ankle, 0.148);
    soft(guard ? dark : snow, ankle[0], ankle[1] - 0.058, ankle[2] - 0.048, 0.163, 0.135, 0.287);
    box(metal, ankle[0], ankle[1] - 0.105, ankle[2] - 0.048, 0.165, 0.044, 0.285);
    const shoulder = [s * 0.208, h + 0.435, 0],
      elbow = [s * 0.285, h + 0.166, 0.126 * k],
      hand = [s * 0.27, h - 0.038, 0.24 * k - 0.052];
    if (ride) {
      elbow[1] = 1.276;
      elbow[2] = -0.12;
      hand.splice(0, 3, s * 0.235, 1.31, -0.39);
    }
    if (seated) {
      elbow[1] = 0.77;
      elbow[2] = -0.19;
      hand.splice(0, 3, s * 0.147, 0.845 + 0.02 * s * c, -0.49);
      if (mode === 'eat' && s === 1) {
        const bite = (1 + c) * 0.5;
        hand[1] += 0.3 * bite;
        hand[2] += 0.243 * bite;
        hand[0] *= 1 - 0.72 * bite;
        elbow[1] += 0.144 * bite;
        ball('#f5ae43', hand[0], hand[1] + 0.053, hand[2] - 0.015, 0.117, 0.096, 0.119);
      }
    }
    if (mode === 'read' && s === 1) {
      hand[0] = 0.105 + 0.054 * c;
      hand[1] = 0.888;
      hand[2] = -0.549 + 0.02 * Math.cos(phase * 3);
      p.rod('#214466', hand[0], hand[1] + 0.04, hand[2], 0.016, 0.188, 0.016, 0.39);
    }
    if (mode === 'lecture' && s === 1) {
      elbow.splice(0, 3, 0.35, 1.16, -0.17);
      hand.splice(0, 3, 0.47 + 0.07 * c, 1.38 + 0.204 * c, -0.36);
      p.rod('#493427', hand[0], hand[1] + 0.24, hand[2], 0.024, 0.55, 0.024, 0, 0, -0.28);
    }
    if (guard && s === 1) {
      elbow.splice(0, 3, 0.29, 1.04, -0.18);
      hand.splice(0, 3, 0.23, 1.22, -0.47);
    }
    if (joy) {
      elbow[0] = s * 0.44;
      elbow[1] = h + 0.54;
      hand.splice(0, 3, s * 0.64, h + 0.7 + s * 0.13 * c, -0.075);
    }
    if (s === 1 && cover) {
      hand.splice(0, 3, 0.29, 1.155, -0.28);
    }
    link(shirt, shoulder, elbow, 0.169);
    link(shirt, elbow, hand, 0.135);
    ball(skin, ...hand, 0.15, 0.165, 0.144);
  }
  soft(shirt, 0, h + 0.205, 0, 0.465, 0.59, 0.322);
  soft(shirt, 0, h + 0.46, 0.062, 0.48, 0.17, 0.326);
  const head = h + 0.716;
  soft(skin, 0, head, -0.028, 0.376, 0.41, 0.366);
  const hair = i % 3 ? '#261c21' : '#352222';
  ball(hair, 0.065, head + 0.19, 0.072, 0.277, 0.172, 0.253);
  soft(hair, 0, head + 0.137, 0.015, 0.422, 0.225, 0.396);
  soft(hair, 0, head + 0.045, 0.088, 0.418, 0.3, 0.26);
  ball(hair, -0.079, head + 0.211, -0.089, 0.295, 0.172, 0.24);
  if (i % 4 === 2) ball(hair, 0, head + 0.193, 0.176, 0.244, 0.244, 0.245);
  for (const s of [-1, 1]) {
    ball(skin, s * 0.188, head, 0.008, 0.073, 0.106, 0.075);
    box(hair, s * 0.085, head, -0.213, 0.03, 0.043, 0.01);
  }
  box('#8b4031', 0, head - 0.093, -0.214, 0.063, 0.014, 0.008);
  if (guard) {
    p.rod('#155632', 0, head + 0.245, 0, 0.53, 0.19, 0.53);
    soft('#163f30', 0, head + 0.17, -0.18, 0.51, 0.058, 0.36);
    box('#f7be54', 0, head + 0.23, -0.268, 0.07, 0.092, 0.02);
    box('#202821', 0, h + 0.018, 0, 0.49, 0.116, 0.36);
    box('#e8b44c', 0, h + 0.018, -0.19, 0.116, 0.088, 0.02);
    box('#eac464', -0.12, h + 0.33, -0.173, 0.087, 0.094, 0.016);
    for (const side of [-1, 1]) box('#103327', side * 0.21, h + 0.489, 0, 0.105, 0.049, 0.23);
  } else if (!seated && mode !== 'lecture' && mode !== 'staff') {
    const bag = hero ? '#eba141' : i % 2 ? '#8d4430' : '#2f425b';
    soft(bag, 0, h + 0.21, 0.225, 0.392, 0.485, 0.194);
    soft(bag, 0, h + 0.105, 0.335, 0.323, 0.168, 0.084);
    box('#472e26', 0, h + 0.175, 0.381, 0.26, 0.018, 0.012);
    box('#603724', 0, h + 0.33, 0.329, 0.074, 0.074, 0.016, 0, 0, 0.785);
    for (const s of [-1, 1]) soft(bag, s * 0.145, h + 0.407, 0.008, 0.054, 0.217, 0.36);
  }
  if (cover) umbrella(p, shirts[(i + 2) % 9]);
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
    soft(c, 0, 1.194, 0.014, 0.517, 0.666, 0.38, 0.15);
    p.ball(dark, 0, 1.673, -0.065, 0.48, 0.48, 0.48);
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
