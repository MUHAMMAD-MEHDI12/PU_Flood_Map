import { cycle } from './cycle';
import { student, vehicle, painter } from './models';
import { bearing, local } from './ground';
import { TrafficSim } from '../traffic';
import { inside } from './places';

export function life(scene, data, world, low) {
  const p = painter(scene, true);
  const traffic = new TrafficSim(data.roads, low ? 115 : 210);
  traffic.spawn(traffic.target(), true);
  const crowd = Array.from({ length: low ? 34 : 43 }, (_, j) => ({
    x: (j % 2 ? 1 : -1) * (5.12 + (j % 3) * 0.32),
    z: 10 - ((j * 43) % 126),
    id: j + 1,
    dir: j % 4 < 2 ? -1 : 1,
    v: 1.16 + 0.125 * (j % 5),
    phase: j * 7,
    run: j % 6 === 0,
    play: j % 6 === 3,
  }));
  let pool = [],
    prev = -1,
    acc = 0;
  // Extra traffic along the entrance road, aligned with the two left-hand lanes.
  const arrivals = [
    { z: -108, s: 1, lane: 2.04, type: 'bus', c: '#f6e5bb', v: 5.3 },
    { z: -12, s: -1, lane: -2.04, type: 'rickshaw', c: '#39a87c', v: 4.7 },
    { z: -58, s: -1, lane: -2.04, type: 'moto', c: '#dc664e', v: 6 },
  ];
  // A pair of guards work the outer leaves. The inner leaves swing in sync.
  // The gate always yields to an approaching rider, pedestrian or vehicle.
  function security(x, z, t, dt) {
    const nearby = Math.abs(x) < 9 && Math.abs(z) < 13;
    const incoming = arrivals.some((a) => Math.abs(a.z) < (a.z * a.s < 0 ? 14 : 4));
    const open = nearby || incoming || t % 22 > 14;
    const old = world.gate.open;
    world.gate.open = Math.min(1, Math.max(0, old + dt * (open ? 1.08 : -0.53)));
    const a = (world.gate.open * Math.PI) / 2,
      cs = Math.cos(a),
      sn = Math.sin(a);
    for (const s of [-1, 1]) {
      for (const outside of [false, true]) {
        const dir = outside ? -s : s;
        p.place(s * (outside ? 6.04 : 0.3), -0.14, dir * a);
        const blue = '#104b76';
        for (const y of [0.28, 1.21, 2.46]) p.box(blue, dir * 1.43, y, 0, 2.85, 0.097, 0.095);
        for (let i = 0; i <= 15; i++) {
          const h = 2.74 + 0.38 * Math.sin((i * Math.PI) / 15);
          p.rod(blue, dir * i * 0.19, h / 2, 0, 0.049, h, 0.049);
          p.cap('#e9b54f', dir * i * 0.19, h + 0.085, 0, 0.111, 0.203, 0.111);
          if (i)
            p.link(
              blue,
              [dir * i * 0.19, h - 0.15, 0],
              [dir * (i - 1) * 0.19, 2.59 + 0.38 * Math.sin(((i - 1) * Math.PI) / 15), 0],
              0.081,
              p.rod,
            );
        }
        p.box('#173953', dir * 1.43, 1.64, 0, 0.65, 0.69, 0.119);
        p.box('#dcb15e', dir * 1.43, 1.67, 0, 0.31, 0.31, 0.137, 0, 0, 0.785);
      }
      p.place(s * (6.04 - 2.19 * cs - 0.49 * sn), -0.14 - 2.19 * sn + 0.49 * cs, -s * a, 0.06);
      student(p, 3, a * 9, old === world.gate.open ? 0 : 0.84, 'guard');
    }
  }
  return function draw(x, z, yaw, phase, pace, ride, rain, t, dt, hide, eye, distance, bank) {
    // Keep passers-by from filling the view directly behind the player.
    const tooClose = (u, v) => Math.hypot(u - eye.x, v - eye.z) < 1.5 && eye.y < 3.2;
    p.reset();
    world.buses.begin(x, z);
    const path = world.passage.at(x, z);
    if (Math.abs(x) < 110 && Math.abs(z) < 115) security(x, z, t, dt);
    if (!hide) {
      p.place(x, z, yaw, 0.061 + (path?.floor ?? 0));
      if (ride === 'cycle') {
        p.base.rotation.order = 'YXZ';
        p.base.rotation.z = bank;
        p.base.updateMatrix();
        cycle(p, distance);
      } else student(p, 0, phase, pace, ride ? 'ride' : 'walk', rain && !path?.covered && !inside(x, z));
    }
    world.places.draw(p, t, x, z);
    if (Math.abs(x) < 114 && z < 99 && z > -211) {
      for (const o of crowd) {
        const run = o.run && rain,
          play = o.play && rain;
        const shelter = o.id % 12 === 1 ? -36 : -78;
        let dx = 0,
          dz = o.dir * o.v,
          mode = 'walk';
        if (run) {
          const tx = Math.abs(o.z - shelter) < 1 ? -6.07 - Math.floor(o.id / 12) * 0.38 : -5.54,
            tz = shelter;
          const d = Math.hypot(tx - o.x, tz - o.z);
          dx = (tx - o.x) * Math.min(4.42 / Math.max(d, 0.01), 5);
          dz = (tz - o.z) * Math.min(4.42 / Math.max(d, 0.01), 5);
        } else if (play) {
          mode = 'dance';
          dz = 0;
        } else if (o.x < -5.7) {
          dx = 3;
          dz = 0;
        }
        if (o.z > 12) o.dir = -1;
        if (o.z < -118) o.dir = 1;
        o.x += dx * dt;
        o.z += dz * dt;
        const speed = Math.hypot(dx, dz);
        o.phase += dt * (play ? 5 : Math.min(13, speed * 5.84));
        if (
          tooClose(o.x, o.z) ||
          Math.hypot(x - o.x, z - o.z) < 0.82 ||
          world.blocked(o.x, o.z) ||
          Math.hypot(o.x - x, o.z - z) > (low ? 40 : 68)
        )
          continue;
        p.place(o.x, o.z, play ? t * 1.38 : Math.atan2(-dx, -dz), 0.055, 0.89 + (o.id % 5) * 0.029);
        student(p, o.id, o.phase, Math.min(1, speed * 0.712), mode, rain && (!run || speed < 0.2));
      }
      for (const a of arrivals) {
        const distance = a.s * (z - a.z),
          lead = arrivals.some(
            (b) => b.lane === a.lane && b !== a && (b.z - a.z) * a.s > 0 && (b.z - a.z) * a.s < 8,
          ),
          yielding =
            (world.gate.open < 0.86 && Math.abs(a.z) < 10 && a.s * a.z < 0) ||
            lead ||
            (Math.abs(x - a.lane) < 1.78 && distance > 0 && distance < 9);
        const approach = Math.min(1, Math.max(0, (Math.abs(a.z + 65) - 4) / 15));
        a.v +=
          ((yielding ? 0 : 1.6 + approach * (rain ? 2.4 : 5.2)) - a.v) *
          (1 - Math.exp(-dt * (yielding ? 2.8 : 1.4)));
        a.z += dt * a.s * a.v;
        if (a.z > 24 || a.z < -122) {
          a.z = a.s > 0 ? -122 : 24;
        }
        const scale = Math.min(1, (a.z + 122) * 0.16, (24 - a.z) * 0.27);
        p.place(a.lane, a.z, a.s > 0 ? Math.PI : 0, 0.047, scale);
        if (a.type === 'bus') world.buses.draw(p.base.matrix);
        else vehicle(p, a.type, a.c, yielding);
      }
    }
    // Two-way student cycle traffic keeps left, away from the checkpoint islands.
    for (const s of [-1, 1]) {
      const u = -s * 3.46,
        v = -27 + s * (21 - ((t * 3.5 + (s > 0 ? 12 : 0)) % 42));
      const size = Math.min(1, (-v - 6) / 4, (48 + v) / 4);
      if (
        (Math.abs(x - u) < 1.05 && Math.abs(z - v) < 2.2) ||
        tooClose(u, v) ||
        Math.hypot(x - u, z - v) > 55 ||
        world.blocked(u, v)
      )
        continue;
      p.place(u, v, s > 0 ? 0 : Math.PI, 0.052, Math.max(0.001, size * 0.96));
      cycle(p, t * 3.5);
    }
    for (const { start, dir, width, covered } of world.promenades) {
      if (Math.hypot(x - start.x, z - start.z) > width + 54) continue;
      for (let i = 0; i < Math.min(10, 2 + width * 0.22); i++) {
        const f = ((t * (1.13 + 0.12 * (i % 4))) / (4 * width) + i * 0.381) % 1;
        const dx = width * (1 - 4 * Math.abs(f - 0.5)),
          dz = f < 0.5 ? 0.48 : -0.48;
        const a = start.x + dx * dir.x + dz * dir.z,
          b = start.z + dx * dir.z - dz * dir.x;
        if (tooClose(a, b) || world.blocked(a, b) || Math.hypot(x - a, z - b) < 1.16) continue;
        p.place(a, b, Math.atan2(dir.x, dir.z) + (f < 0.5 ? Math.PI : 0), 0.056, 0.97);
        student(p, i + 16, t * (6 + (i % 4)) + i, 0.78, 'walk', rain && !covered);
      }
    }
    if (t - prev > 0.52 || prev < 0) {
      pool = world.paths
        .filter((r) => {
          const d = Math.min(r.l, Math.max(0, (x - r.x) * r.dx + (z - r.z) * r.dz));
          return r.l > 12 && Math.hypot(x - r.x - d * r.dx, z - r.z - d * r.dz) < 74;
        })
        .slice(0, 24);
      prev = t;
    }
    for (const r of pool)
      for (let j = 0; j < Math.min(19, Math.ceil(r.l / 12) + 2); j++) {
        const id = Math.abs(Math.round(r.x + r.z)) + j,
          s = j % 2 ? 1 : -1;
        const f = (id * 0.773 + (t * (1.12 + (j % 6) * 0.128)) / (r.l * 2)) % 1,
          d = r.l * (1 - Math.abs(2 * f - 1)),
          off = s * (r.w + 0.866);
        const a = r.x + d * r.dx + off * r.dz,
          b = r.z + d * r.dz - off * r.dx;
        if (
          p.packs.soft.count > 1650 ||
          world.passage.at(a, b) ||
          tooClose(a, b) ||
          (Math.abs(a) < 14 && b < 17 && b > -119) ||
          Math.hypot(a - x, b - z) > (low ? 38 : 58) ||
          world.blocked(a, b)
        )
          continue;
        p.place(a, b, r.a + (f < 0.5 ? Math.PI : 0), 0.034, 0.95);
        student(p, (id % 67) + 1, t * (6 + (j % 5)) + id, 0.79, 'walk', rain);
      }
    for (const q of world.passage.passages) {
      if (Math.hypot(x - q.x, z - q.z) > 135) continue;
      const len = q.half + 37;
      for (let i = 0; i < 16; i++) {
        const f = (i * 0.347 + (t * (1.26 + 0.09 * (i % 4))) / (4 * len)) % 1;
        const side = i % 2 ? 4.48 : -4.48,
          run = len * (1 - 4 * Math.abs(f - 0.5));
        const u = q.x + side * q.dz + run * q.dx,
          v = q.z - side * q.dx + run * q.dz;
        if (Math.hypot(x - u, z - v) > 66 || tooClose(u, v)) continue;
        const level = world.passage.at(u, v);
        p.place(u, v, q.angle + (f < 0.5 ? Math.PI : 0), level.floor + 0.24);
        student(p, i + 7, t * 7 + i, 0.79, 'walk', rain && !level.covered);
      }
    }
    acc += dt * (rain ? 0.72 : 1);
    while (acc >= 0.04) {
      traffic.step(0.04);
      acc -= 0.04;
    }
    for (const v of traffic.vehs) {
      const pose = traffic.pose(v);

      const [u, w] = local(pose.x, pose.y);
      if (Math.hypot(x - u, z - w) > 115 || (Math.abs(u) < 4.7 && w < 18 && w > -121)) continue;
      const layer = world.passage.at(u, w);
      const inPass =
        layer &&
        Math.abs(
          layer.p.dx * pose.hx * Math.cos(bearing) +
            layer.p.dz * pose.hx * Math.sin(bearing) +
            layer.p.dx * pose.hy * Math.sin(bearing) -
            layer.p.dz * pose.hy * Math.cos(bearing),
        ) > 0.87;
      if (pose.hidden && !inPass) continue;
      const a = Math.atan2(-pose.hx, pose.hy) - bearing;
      p.place(
        u - Math.sin(a) * v.v * acc,
        w - Math.cos(a) * v.v * acc,
        a,
        0.046 + (inPass ? layer.floor : 0),
        Math.max(v.grow, 0.02),
      );
      if (v.t.name === 'bus') world.buses.draw(p.base.matrix);
      else vehicle(p, v.t.name, v.color, v.v < 1);
    }
    p.finish();
  };
}
