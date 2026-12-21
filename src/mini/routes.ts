import type { Mini } from './engine';
import { HALF } from './engine';
export interface Point {
  x: number;
  y: number;
}
export interface Junction extends Point {
  links: Junction[];
}
export const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const towards = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);

// OSM node positions projected into scene metres using the road-endpoint grid.
// https://www.openstreetmap.org/node/{id}
const stops = [
  ['Faisal Auditorium', 526681253, 31.50349, 74.30851],
  ['Institute of Geography', 526681860, 31.50196, 74.30855],
  ['Gate 4 bus stop', 526681498, 31.50103, 74.30867],
  ['Sir Syed Hostel', 526681744, 31.49818, 74.30934],
  ['Rahmat Ali Hall', 526687874, 31.49433, 74.30428],
  ['PU Health Centre', 526681507, 31.50248, 74.31162],
] as const;
export const places = stops.map(([name, id, lat, lon]) => ({
  name,
  id,
  x: 94922.7573 * lon - 0.09835 * lat - 7048519.21,
  y: 111322.661 * lat - 1.80073 * lon - 3507952.47,
}));

function nearest(nodes: Junction[], p: Point) {
  return nodes.reduce((a, b) => (gap(a, p) < gap(b, p) ? a : b));
}
export function roads(m: Mini) {
  const dict = new Map<string, Junction>(),
    segments: { a: Junction; b: Junction; width: number }[] = [];
  function node(x: number, y: number) {
    const key = x + ',' + y;
    if (!dict.has(key)) dict.set(key, { x, y, links: [] });
    return dict.get(key)!;
  }
  for (const e of m.data.roads) {
    if (e.t || e.l !== 0 || e.c < 3) continue;
    const p = e.p;
    for (let i = 2; i < p.length; i += 2) {
      const a = node(p[i - 2], p[i - 1]),
        b = node(p[i], p[i + 1]);
      if (a === b || !m.inside(a.x, a.y) || !m.inside(b.x, b.y)) continue;
      segments.push({ a, b, width: HALF[e.c] });
      const n = Math.ceil(gap(a, b) / 7);
      let last = a;
      for (let j = 1; j <= n; j++) {
        const next = j === n ? b : node(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n);
        last.links.push(next);
        next.links.push(last);
        last = next;
      }
    }
  }
  const all = [...dict.values()].filter((a) => a.links.length);
  const start = nearest(all, places[0]);
  const connected = new Set([start]);
  for (const v of connected) for (const w of v.links) connected.add(w);
  const nodes = [...connected];
  const destinations: (Point & { name: string; id: number; stop: Junction })[] = places
    .map((p) => ({ ...p, stop: nearest(nodes, p) }))
    .filter((p) => gap(p, p.stop) < 200);
  // Scenic turns on the connected campus network, in scene metres.
  const turns = [
    ['North campus', 3655.3, -713.4],
    ['Western approach', 2617.3, -1246.1],
    ['Southwest loop', 3038.5, -2092.1],
    ['South campus', 3834.7, -2604.7],
  ] as const;
  destinations.splice(
    2,
    0,
    ...turns.map(([name, x, y], i) => ({ name: name as string, id: -1 - i, x, y, stop: nearest(nodes, { x, y }) })),
  );
  function route(from: Point, end: Junction) {
    const source = nearest(nodes, from),
      queue = new Set([source]),
      cost = new Map([[source, 0]]),
      prev = new Map<Junction, Junction>();
    while (queue.size) {
      let best = Infinity,
        current = source;
      for (const v of queue) {
        const f = cost.get(v)! + gap(v, end);
        if (f < best) {
          best = f;
          current = v;
        }
      }
      queue.delete(current);
      if (current === end) {
        const path = [end];
        while (prev.has(current)) {
          current = prev.get(current)!;
          path.push(current);
        }
        return path.reverse();
      }
      for (const v of current.links) {
        const d = cost.get(current)! + gap(current, v);
        if (d < (cost.get(v) ?? Infinity)) {
          cost.set(v, d);
          prev.set(v, current);
          queue.add(v);
        }
      }
    }
    return [];
  }
  const active = segments.filter((s) => connected.has(s.a));
  function onRoad(p: Point) {
    return active.some(({ a, b, width }) => {
      if (
        p.x < Math.min(a.x, b.x) - width ||
        p.x > Math.max(a.x, b.x) + width ||
        p.y < Math.min(a.y, b.y) - width ||
        p.y > Math.max(a.y, b.y) + width
      )
        return false;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const f = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(a.x + dx * f - p.x, a.y + dy * f - p.y) < width - 0.28;
    });
  }
  return { start, destinations, route, onRoad, active };
}

// Detour around trunks within the paved corridor, retaining the underlying graph.
export function clearPath(path: Junction[], blocked: (p: Point) => boolean, allowed: (p: Point) => boolean) {
  const clear = (a: Point, b: Point) => {
    const n = Math.ceil(gap(a, b) * 5);
    for (let j = 1; j <= n; j++) {
      const p = { x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n };
      if (blocked(p) || !allowed(p)) return false;
    }
    return true;
  };
  const result: Point[] = [];
  for (let i = 0; i < path.length; i++) {
    const a = result.at(-1),
      b = path[i];
    if (!a || clear(a, b)) {
      result.push(b);
      continue;
    }
    let end = i;
    while (end + 1 < path.length && blocked(path[end])) end++;
    const z = path[end],
      angle = towards(a, z);
    let found = false;
    for (const side of [1.2, -1.2, 1.8, -1.8, 2.4, -2.4]) {
      const offset = (p: Point) => ({ x: p.x - side * Math.sin(angle), y: p.y + side * Math.cos(angle) });
      const u = offset(a),
        v = offset(z);
      if (clear(a, u) && clear(u, v) && clear(v, z)) {
        result.push(u, v, z);
        found = true;
        i = end;
        break;
      }
    }
    if (!found) return [];
  }
  return result;
}
