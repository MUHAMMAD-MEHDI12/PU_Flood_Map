// All door positions use the east/north campus grid. Local +v points out
// of the building and +u is right when looking at the entrance.
export const departments = [
  {
    id: 1453,
    wall: 22,
    t: 0.765,
    name: 'History',
    course: 'History of South Asia',
    lesson: 'Indus cities   •   Trade routes   •   Artefacts',
  },
  {
    id: 1453,
    wall: 22,
    t: 0.25,
    name: 'Political Science',
    course: 'Comparative Politics',
    lesson: 'Parliament   •   Representation   •   Federalism',
  },
  {
    id: 1371,
    wall: 0,
    t: 0.5,
    name: 'CHEP',
    course: 'Particle Physics',
    lesson: 'Energy and momentum       E² = p²c² + m²c⁴',
  },
  {
    id: 1445,
    wall: 3,
    t: 0.5,
    name: 'Undergraduate Studies',
    course: 'Physical Geography',
    lesson: 'Water balance       P = ET + Q + ΔS',
  },
];
export function doorway(r: number[], wall: number, t: number) {
  const a = 2 * wall,
    b = (a + 2) % r.length;
  const dx = r[b] - r[a],
    dy = r[b + 1] - r[a + 1],
    l = Math.hypot(dx, dy);
  return { east: r[a] + t * dx, north: r[a + 1] + t * dy, nx: -dy / l, ny: dx / l };
}
// The two existing one-way carriageways are not parallel. Average matched
// points on their centre lines, keeping the divider out of both junctions.
export function avenue(t: number) {
  const x = 4975.1 - 69.1 * t,
    y = -1040.55 - 83.5 * t;
  return [x, y] as const;
}
export const medianTrees = [0.074, 0.155, 0.268, 0.355, 0.441, 0.525, 0.618, 0.712, 0.834, 0.925].map(avenue);
