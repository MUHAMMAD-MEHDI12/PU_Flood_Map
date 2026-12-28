// The main gallery and rear exit have different lengths on each Overture
// footprint. Derive both openings from the same centreline in metres.
export const halls = [
  {
    id: 1496,
    name: 'Muhammad Ali Johar Hall 4',
    front: 19,
    fraction: 0.18,
    back: 17,
    depth: 16.17,
    court: 43.7,
  },
  {
    id: 1504,
    name: 'Sultan Tipu Shaheed Hall 8',
    front: 5,
    fraction: 0.49,
    back: 11,
    depth: 27.92,
    court: 52,
  },
];

type Point = [number, number];
export function hallFrame(plan: (typeof halls)[number], ring: Point[]) {
  const [a, b] = ring[plan.front],
    [c, d] = ring[(plan.front + 1) % ring.length];
  const len = Math.hypot(c - a, d - b);
  const dx = (a - c) / len,
    dz = (b - d) / len;
  const x = a - plan.fraction * len * dx,
    z = b - plan.fraction * len * dz;
  const uv = (u: number, v: number): Point => [(u - x) * dx + (v - z) * dz, (v - z) * dx - (u - x) * dz];
  const point = (u: number, v: number): Point => [x + dx * u - dz * v, z + dz * u + dx * v];
  return {
    ...plan,
    uv,
    point,
    inside(u: number, v: number) {
      const [p, q] = uv(u, v);
      return Math.abs(p) < 2.56 && q <= 3.7 && q >= -plan.depth;
    },
    blocked(u: number, v: number) {
      const [p, q] = uv(u, v),
        small = plan.id === 1496;
      if (q < -plan.depth - 0.5 || q > 7.6) return false;
      if (q < 0.28) return Math.abs(p) > 1.88 && q > -plan.depth - 0.42;
      if (q < 4.04 && Math.abs(p) > 1.85 && p > (small ? -47 : -19.3) && p < (small ? 10.4 : 18.6))
        return true;
      return q >= 4 && q <= 7.45 && p > (small ? -40 : -18) && p < (small ? -6 : 17) && Math.abs(p) > 5.65;
    },
  };
}
