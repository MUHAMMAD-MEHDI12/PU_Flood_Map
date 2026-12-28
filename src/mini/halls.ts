// The main gallery and rear exit have different lengths on each Overture
// footprint. Derive both openings from the same centreline in metres.
export const halls = [
  {
    id: 1496,
    name: 'Muhammad Ali Johar Hall 4',
    front: 9,
    fraction: 0.67,
    back: 11,
    depth: 29.22,
    court: 56.75,
  },
  {
    id: 1504,
    name: 'Sultan Tipu Shaheed Hall 8',
    front: 15,
    fraction: 0.31,
    back: 13,
    depth: 30.33,
    court: 54.27,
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
      if (q < 4.04 && Math.abs(p) > 1.85 && p > (small ? -14.6 : -61.2) && p < (small ? 29.4 : 27.7))
        return true;
      return (
        q >= 4 && q <= 7.45 && p > (small ? -12.4 : -18) && p < (small ? 25.4 : 17) && Math.abs(p) > 5.65
      );
    },
  };
}

// Entrance on the branch of Hostel Road shared by the two halls. East and
// north are metres in the scene grid. The normal points out to the junction.
export const hostelGate = { east: 5283.2, north: -1512.73, nx: 0.7721, ny: -0.6355 };
