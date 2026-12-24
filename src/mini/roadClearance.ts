import type { RoadEdge } from './traffic';

type Segment = { x: number; y: number; dx: number; dy: number; length2: number; limit2: number };
const CELL = 40;
const cell = (metres: number) => Math.floor(metres / CELL);
// Road meshes extend 2.15 m beyond the carriageway. Keep trunks off those shoulders too.
const SETBACK = 2.15 + 0.65;

export class RoadClearance {
  private cells = new Map<string, Segment[]>();

  constructor(roads: RoadEdge[], halfWidths: readonly number[]) {
    for (const { p, c, t } of roads) {
      if (t) continue;
      const limit = halfWidths[c] + SETBACK;
      for (let k = 0; k + 3 < p.length; k += 2) {
        const x = p[k], y = p[k + 1], u = p[k + 2], v = p[k + 3];
        const dx = u - x, dy = v - y;
        const segment = { x, y, dx, dy, length2: dx * dx + dy * dy, limit2: limit * limit };
        if (!segment.length2) continue;
        for (let i = cell(Math.min(x, u) - limit); i <= cell(Math.max(x, u) + limit); i++) {
          for (let j = cell(Math.min(y, v) - limit); j <= cell(Math.max(y, v) + limit); j++) {
            const key = i + ',' + j;
            const bucket = this.cells.get(key);
            if (bucket) bucket.push(segment);
            else this.cells.set(key, [segment]);
          }
        }
      }
    }
  }

  clear(east: number, north: number) {
    const nearby = this.cells.get(cell(east) + ',' + cell(north));
    if (!nearby) return true;
    for (const { x, y, dx, dy, length2, limit2 } of nearby) {
      const a = east - x, b = north - y;
      const t = Math.max(0, Math.min(1, (a * dx + b * dy) / length2));
      if ((a - t * dx) ** 2 + (b - t * dy) ** 2 <= limit2) return false;
    }
    return true;
  }
}
