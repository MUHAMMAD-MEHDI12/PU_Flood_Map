import { man } from './person';
// Follow two parallel pavement lanes linked by smooth semicircles. Position
// and heading share the same tangent even when a walker changes direction.
export function track(x, z, dx, dz, length, radius) {
  const half = length + Math.PI * radius,
    lap = 2 * half;
  return {
    lap,
    sample(distance) {
      const d = distance % lap,
        back = d >= half,
        t = back ? d - half : d,
        sign = back ? -1 : 1;
      const angle = Math.max(0, t - length) / radius;
      const along = (back ? length : 0) + sign * (Math.min(length, t) + radius * Math.sin(angle));
      const a = sign * Math.cos(angle),
        b = sign * Math.sin(angle);
      return [
        x + along * dx - radius * a * dz,
        z + along * dz + radius * a * dx,
        Math.atan2(-a * dx - b * dz, -a * dz + b * dx),
      ];
    },
  };
}

export function pedestrians(world, low) {
  function stream(path, count, seed, cover = false, passage = false) {
    const speed = 1.13 + 0.26 * (0.5 + 0.5 * Math.sin(seed * 27));
    // Mosques and the boys' hostel are for men only.
    const men = [0, 0.25, 0.5].some((k) => { const [u, v] = path.sample(path.lap * k); return world.extras.men(u, v); });
    return { path, count, seed, cover, passage, speed, men };
  }
  const fixed = [];
  for(const {deck:{a,len,dx,dz},id} of world.passage.bridges){
    fixed.push(stream(track(a.x+2*dx,a.z+2*dz,dx,dz,len-4,.54),low?3:5,id,false,true));
  }
  for (const s of [-1, 1]) {
    fixed.push(stream(track(s * 5.55, -108, 0, 1, 102.8, 0.389), low ? 14 : 18, 22 + s));
    for (const q of world.passage.passages) {
      const len = q.half + 36.75;
      fixed.push(
        stream(
          track(
            q.x + s * 4.46 * q.dz - len * q.dx,
            q.z - s * 4.46 * q.dx - len * q.dz,
            q.dx,
            q.dz,
            2 * len,
            0.307,
          ),
          10,
          11 + s,
          false,
          true,
        ),
      );
    }
  }
  for (const { start, dir, width, covered } of world.promenades) {
    if (width < 2) continue;
    fixed.push(
      stream(
        track(start.x - width * dir.x, start.z - width * dir.z, dir.x, dir.z, 2 * width, 0.46),
        Math.min(10, Math.ceil(width * 0.24) + 2),
        Math.abs(Math.round(start.x + start.z)),
        covered,
      ),
    );
  }
  // Cache only short sections within the streamed collision mesh. Stop the
  // walk before junctions and obstructions instead of crossing the asphalt.
  const cache = new WeakMap();
  function section(r, start, end) {
    let parts = cache.get(r);
    if (!parts) cache.set(r, (parts = new Map()));
    if (parts.has(start)) return parts.get(start);
    const routes = [];
    const roads = world.paths.filter(
      (other) =>
        other !== r &&
        Math.max(other.x, other.u) > Math.min(r.x, r.u) - 22 &&
        Math.min(other.x, other.u) < Math.max(r.x, r.u) + 22 &&
        Math.max(other.z, other.v) > Math.min(r.z, r.v) - 22 &&
        Math.min(other.z, other.v) < Math.max(r.z, r.v) + 22,
    );
    for (const side of [-1, 1]) {
      const offset = side * (r.w + 1.1),
        x = r.x + offset * r.dz,
        z = r.z - offset * r.dx;
      let first = start;
      for (let d = start; d < end + 1; d++) {
        const u = x + r.dx * d,
          v = z + r.dz * d;
        if (
          d < end &&
          !(Math.abs(u) < 14 && v < 17 && v > -119) &&
          !world.passage.at(u, v) &&
          !roads.some((p) => {
            const t = Math.max(0, Math.min(p.l, (u - p.x) * p.dx + (v - p.z) * p.dz));
            return Math.hypot(u - p.x - p.dx * t, v - p.z - p.dz * t) < p.w + 1.25;
          }) &&
          !world.blocked(u, v) &&
          !world.blocked(u + r.dz * 0.52, v - r.dx * 0.52) &&
          !world.blocked(u - r.dz * 0.52, v + r.dx * 0.52)
        )
          continue;
        const len = d - first - 2;
        if (len >= 8) {
          const path = track(x + (first + 0.5) * r.dx, z + (first + 0.5) * r.dz, r.dx, r.dz, len, 0.45);
          routes.push(
            stream(path, Math.max(2, Math.ceil(len / 14)), Math.abs(Math.round(x * 7 + z + first))),
          );
        }
        first = d + 1;
      }
    }
    parts.set(start, routes);
    return routes;
  }
  let pool = [],
    px = Infinity,
    pz = Infinity;
  return function walk(x, z, t, draw) {
    if (Math.hypot(px - x, pz - z) > 10) {
      px = x;
      pz = z;
      pool = [];
      for (const r of world.paths) {
        if (r.l < 14) continue;
        const d = Math.min(r.l, Math.max(0, (x - r.x) * r.dx + (z - r.z) * r.dz));
        if (Math.hypot(x - r.x - d * r.dx, z - r.z - d * r.dz) > 72) continue;
        const size = r.l / Math.ceil(r.l / 44);
        for (let start = 2; start < r.l; start += size) {
          if (d < start - 71 || d > start + size + 71) continue;
          pool.push(...section(r, start, start + size - 4));
        }
      }
    }
    function follow({ path, count, seed, cover, passage, speed, men }) {
      for (let i = 0; i < count; i++) {
        const raw = ((seed + i) % 67) + 1, id = men ? man(raw) : raw,
          size = 0.92 + (id % 5) * 0.022;
        const travel = speed * t;
        const [u, v, yaw] = path.sample(
          (path.lap * (i + 0.18 + 0.12 * Math.sin(seed + i * 43))) / count + travel,
        );
        if (Math.hypot(x - u, z - v) > (low ? 40 : 60)) continue;
        if (!passage && world.blocked(u, v)) continue;
        const level = passage && world.passage.at(u, v);
        draw(
          u,
          v,
          yaw,
          level ? level.floor + (level.bridge ? .04 : .24) : cover ? 0.076 : 0.043,
          size,
          id,
          (travel * Math.PI) / (0.64 * size) + id,
          cover || level?.covered,
          seed * 64 + i + Math.round(path.lap * 1000) * 1e5,
        );
      }
    }
    fixed.forEach(follow);
    pool.forEach(follow);
  };
}
