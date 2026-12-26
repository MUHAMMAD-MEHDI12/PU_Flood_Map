import { student, vehicle, painter } from './models';
import { bearing, local } from './ground';
import { TrafficSim } from '../traffic';
import { inside } from './places';

export function life(scene, data, world, low) {
  const p = painter(scene, true);
  const traffic = new TrafficSim(data.roads, low ? 115 : 210);
  traffic.spawn(traffic.target(), true);
  const crowd = Array.from({ length: 30 }, (_, j) => ({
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
    { z: -108, s: 1, lane: 2.04, type: 'car', c: '#f6e5bb', v: 5.3 },
    { z: -12, s: -1, lane: -2.04, type: 'rickshaw', c: '#39a87c', v: 4.7 },
    { z: -58, s: -1, lane: -2.04, type: 'moto', c: '#dc664e', v: 6 },
  ];
  return function draw(x, z, yaw, phase, pace, ride, rain, t, dt, hide, eye) {
    // Keep passers-by from filling the view directly behind the player.
    const tooClose = (u, v) => Math.hypot(u - eye.x, v - eye.z) < 1.5 && eye.y < 3.2;
    p.reset();
    if (!hide) {
      p.place(x, z, yaw, 0.061);
      student(p, 0, phase, pace, ride ? 'ride' : 'walk', rain && !inside(x, z));
    }
    if (x < -112 && x > -487 && z < -145 && z > -360) world.places.draw(p, t);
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
        if (tooClose(o.x, o.z) || Math.hypot(o.x - x, o.z - z) > (low ? 40 : 68)) continue;
        p.place(o.x, o.z, play ? t * 1.38 : Math.atan2(-dx, -dz), 0.055, 0.89 + (o.id % 5) * 0.029);
        student(p, o.id, o.phase, Math.min(1, speed * 0.712), mode, rain && (!run || speed < 0.2));
      }
      for (const a of arrivals) {
        const distance = a.s * (z - a.z),
          lead = arrivals.some(
            (b) => b.lane === a.lane && b !== a && (b.z - a.z) * a.s > 0 && (b.z - a.z) * a.s < 8,
          ),
          yielding = lead || (Math.abs(x - a.lane) < 1.78 && distance > 0 && distance < 9);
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
        vehicle(p, a.type, a.c, yielding);
      }
    }
    if (t - prev > 1 || prev < 0) {
      pool = world.paths.filter((r) => r.l > 24 && Math.hypot(x - r.x, z - r.z) < 102).slice(0, 19);
      prev = t;
    }
    for (const r of pool)
      for (let j = 0; j < 3; j++) {
        const id = Math.abs(Math.round(r.x + r.z)) + j,
          s = j % 2 ? 1 : -1;
        const f = (id * 0.773 + (t * (1.12 + j * 0.174)) / (r.l * 2)) % 1,
          d = r.l * (1 - Math.abs(2 * f - 1)),
          off = s * (r.w + 0.866);
        const a = r.x + d * r.dx + off * r.dz,
          b = r.z + d * r.dz - off * r.dx;
        if (
          tooClose(a, b) ||
          (Math.abs(a) < 14 && b < 17 && b > -119) ||
          Math.hypot(a - x, b - z) > (low ? 38 : 58)
        )
          continue;
        p.place(a, b, r.a + (f < 0.5 ? Math.PI : 0), 0.034, 0.95);
        student(p, (id % 67) + 1, t * (6 + j) + id, 0.79, 'walk', rain);
      }
    acc += dt * (rain ? 0.72 : 1);
    while (acc >= 0.04) {
      traffic.step(0.04);
      acc -= 0.04;
    }
    for (const v of traffic.vehs) {
      const pose = traffic.pose(v);
      if (pose.hidden) continue;
      const [u, w] = local(pose.x, pose.y);
      if (Math.hypot(x - u, z - w) > 115 || (Math.abs(u) < 4.7 && w < 18 && w > -121)) continue;
      const a = Math.atan2(-pose.hx, pose.hy) - bearing;
      p.place(u - Math.sin(a) * v.v * acc, w - Math.cos(a) * v.v * acc, a, 0.046, Math.max(v.grow, 0.02));
      vehicle(p, v.t.name, v.color, v.v < 1);
    }
    p.finish();
  };
}
