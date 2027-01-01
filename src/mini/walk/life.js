import {gateOffset} from '../survey';
import { pedestrians } from './pedestrians';
import { cycle } from './cycle';
import { student, vehicle, painter } from './models';
import { bearing, local } from './ground';
import { TrafficSim } from '../traffic';
import { corridors, inside } from './places';

export function life(scene, data, world, low) {
  const p = painter(scene, true, null, low);
  const traffic = new TrafficSim(data.roads.filter((e) => !e.quiet), low ? 115 : 210);
  traffic.spawn(traffic.target(), true);
  const walk = pedestrians(world, low);
  const shelterGroups = [-49.05+gateOffset, -89.1+gateOffset].flatMap((target) =>
    [-1, 1].map((side) => ({ target, side, run: 0 })),
  );
  let acc = 0;
  // Extra traffic along the entrance road, aligned with the two left-hand lanes.
  const arrivals = [
    { z: -108, s: 1, lane: 2.04, type: 'bus', c: '#1555a8', v: 5.3 },
    { z: -12, s: -1, lane: -2.04, type: 'rickshaw', c: '#39a87c', v: 4.7 },
    { z: -58, s: -1, lane: -2.04, type: 'moto', c: '#dc664e', v: 6 },
  ];
  // A pair of guards work the outer leaves. The inner leaves swing in sync.
  // The gate always yields to an approaching rider, pedestrian or vehicle.
  function security(x, z, t, dt) {
    const nearby = Math.abs(x) < 9 && Math.abs(z-gateOffset) < 13;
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
        p.place(s * (outside ? 6.04 : 0.3), gateOffset-0.14, dir * a);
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
      p.place(s * (6.04 - 2.19 * cs - 0.49 * sn), gateOffset-0.14 - 2.19 * sn + 0.49 * cs, -s * a, 0.06);
      student(p, 3, a * 9, old === world.gate.open ? 0 : 0.84, 'guard');
    }
  }
  return function draw(x, z, yaw, phase, pace, ride, rain, t, dt, hide, eye, distance, bank) {
    // Keep passers-by from filling the view directly behind the player.
    const tooClose = (u, v) => Math.hypot(u - eye.x, v - eye.z) < 1.5 && eye.y < 3.2;
    p.reset();
    world.buses.begin(x, z);
    const path = world.level(x, z);
    if (Math.abs(x) < 110 && Math.abs(z) < 115) security(x, z, t, dt);
    if (!hide) {
      p.place(x, z, yaw, 0.061 + (path?.floor ?? world.extras.step(x, z)));
      if (ride === 'cycle') {
        p.base.rotation.order = 'YXZ';
        p.base.rotation.z = bank;
        p.base.updateMatrix();
        cycle(p, distance);
      } else {
        p.bare = world.extras.sacred(x, z);
        student(p, 0, phase, pace, ride ? 'ride' : 'walk', rain && !path?.covered && !inside(x, z));
        p.bare = false;
      }
    }
    world.places.draw(p, t, x, z);
    world.extras.draw(p, t, x, z);
    if (!rain)
      for (const hall of corridors) {
        const center = (-hall.court - hall.depth + 3.8) / 2;
        for (const side of [-1, 1]) {
          const xx = side < 0 ? -6 : -12;
          const [u, v] = hall.point(xx, center + side * 5);
          if (Math.hypot(u - x, v - z) > 41 || tooClose(u, v)) continue;
          const [a, b] = hall.point(xx, center);
          p.place(u, v, Math.atan2(u - a, v - b), 0.075);
          student(p, side < 0 ? 6 : 15, t * 1.62, 0, side < 0 ? 'read' : 'type');
          if (side < 0) {
            for (const leaf of [-1, 1])
              p.box('#faf2dd', leaf * 0.116, 0.817, -0.48, 0.24, 0.038, 0.313, -0.22, 0, 0.11 * leaf);
          } else {
            p.box('#738089', 0, 0.806, -0.48, 0.55, 0.04, 0.39);
            p.box('#667487', 0, 0.993, -0.676, 0.546, 0.35, 0.045, -0.12);
            p.box('#95d6e8', 0, 0.993, -0.647, 0.505, 0.305, 0.014, -0.12);
          }
        }
      }
    if (Math.abs(x) < 114 && z < 99 && z > -211) {
      for (const o of shelterGroups) {
        const old = o.run;
        o.run = Math.min(1, Math.max(0, o.run + dt * (rain ? 0.78 : -0.44)));
        const v = o.target + o.side * (4 - 4 * o.run),
          u = o.side * 6.5;
        const id = o.side + (o.target < -60 ? 7 : 23);
        if (!tooClose(u, v) && Math.hypot(x - u, z - v) > 0.78) {
          p.place(
            u,
            v,
            o.run === 1 ? (o.side * Math.PI) / 2 : (rain ? o.side > 0 : o.side < 0) ? 0 : Math.PI,
            0.057,
          );
          student(p, id, (o.run * 4 * Math.PI) / 0.64, o.run === old ? 0 : 1, 'walk');
        }
        const danceZ = o.target - o.side * 4.23;
        if (!tooClose(u, danceZ) && Math.hypot(x - u, z - danceZ) > 0.78) {
          p.place(u, danceZ, rain ? t * 1.16 : (o.side * Math.PI) / 2, 0.056);
          student(p, id + 5, t * 5, rain ? 1 : 0, rain ? 'dance' : 'walk');
        }
      }
      for (const a of arrivals) {
        const distance = a.s * (z - gateOffset - a.z),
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
        p.place(a.lane, gateOffset+a.z, a.s > 0 ? Math.PI : 0, 0.047, scale);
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
    world.heard.length = 0;
    walk(x, z, t, (u, v, angle, height, size, id, stride, covered, key) => {
      if (p.packs.torso.count > (low ? 76 : 130) || tooClose(u, v) || Math.hypot(x - u, z - v) < 0.78) return;
      p.place(u, v, angle, height + (height === 0.043 ? world.extras.step(u, v) : 0), size);
      p.bare = world.extras.sacred(u, v);
      student(p, id, stride, 1, 'walk', rain && !covered);
      p.bare = false;
      world.heard.push({ key, id, u, v, stride });
    });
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
        layer && !layer.bridge &&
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
