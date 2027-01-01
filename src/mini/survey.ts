import * as T from 'three';
import { Pieces } from './students';
import survey from './survey.json';

export const gateOffset = 15.4;
export const footprint = survey.boundary;
export const additionalBuildings = survey.extra;
function contains(r: number[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i])
      inside = !inside;
  }
  return inside;
}
const hardscape = [
  ...survey.paths,
  ...survey.plazas,
  ...survey.drives,
  ...survey.extra.map((b) => [b.r]),
].map((area) => {
  const xs = area[0].filter((_, i) => i % 2 === 0),
    ys = area[0].filter((_, i) => i % 2 === 1);
  return { area, l: Math.min(...xs), r: Math.max(...xs), b: Math.min(...ys), t: Math.max(...ys) };
});
export function allowTree(x: number, y: number) {
  return (
    contains(footprint, x, y) &&
    !hardscape.some(
      ({ area, l, r, b, t }) =>
        x >= l &&
        x <= r &&
        y >= b &&
        y <= t &&
        contains(area[0], x, y) &&
        !area.slice(1).some((hole) => contains(hole, x, y)),
    )
  );
}
const layers: [number[][][], string, number][] = [
  [survey.lawns, '#819e4c', 0.006],
  [survey.plazas, '#bdb5a8', 0.012],
  [survey.drives, '#777979', 0.016],
  [survey.paths, '#dbc8a2', 0.019],
];

// Clip the original land cover to the digitised PU perimeter. Keep its original
// pixel-to-metre transform, including the transparent cells at the margins.
export function groundOverlay(tex: T.Texture, width: number, height: number) {
  const source = tex.image as HTMLImageElement;
  const el = document.createElement('canvas');
  el.width = source.width;
  el.height = source.height;
  const g = el.getContext('2d')!;
  g.scale(el.width / width, -el.height / height);
  function trace(r: number[]) {
    g.moveTo(r[0], r[1]);
    for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]);
    g.closePath();
  }
  g.beginPath();
  trace(footprint);
  g.clip();
  g.fillStyle = '#a4b969';
  g.fillRect(0, -height, width, height);
  g.save();
  g.scale(1, -1);
  g.drawImage(source, 0, 0, width, height);
  g.restore();
  for (const [areas, c] of layers) {
    g.fillStyle = c;
    for (const area of areas) {
      g.beginPath();
      area.forEach(trace);
      g.fill('evenodd');
    }
  }
  tex.image = el;
  tex.needsUpdate = true;
}
type Project = (x: number, y: number, h: number) => T.Vector3;
export function paving(scene: T.Scene, project: Project, cut: (m: T.Material) => void) {
  for (const [areas, color, h] of layers) {
    const shapes = areas.map((area) => {
      const [outer, ...holes] = area.map((r) => {
        const poly: T.Vector2[] = [];
        for (let i = 0; i < r.length; i += 2) {
          const p = project(r[i], r[i + 1], 0);
          poly.push(new T.Vector2(p.x, -p.z));
        }
        return poly;
      });
      const shape = new T.Shape(outer);
      shape.holes.push(...holes.map((loop) => new T.Path(loop)));
      return shape;
    });
    const mesh = new T.Mesh(
      new T.ShapeGeometry(shapes).rotateX(-Math.PI / 2),
      new T.MeshLambertMaterial({ color, side: T.DoubleSide }),
    );
    mesh.position.y = h;
    mesh.receiveShadow = true;
    cut(mesh.material);
    scene.add(mesh);
  }
}
type Segment = { a: T.Vector3; b: T.Vector3; dx: number; dz: number; len: number };
function segments(points: T.Vector3[]): Segment[] {
  return points.slice(1).map((b, i) => {
    const a = points[i],
      x = b.x - a.x,
      z = b.z - a.z,
      len = Math.hypot(x, z);
    return { a, b, dx: x / len, dz: z / len, len };
  });
}
function projectOn(s: Segment, x: number, z: number) {
  const { a, b, dx, dz, len } = s;
  const along = T.MathUtils.clamp((x - a.x) * dx + (z - a.z) * dz, 0, len);
  const side = Math.hypot(x - a.x - dx * along, z - a.z - dz * along);
  return { side, floor: T.MathUtils.lerp(a.y, b.y, along / len) };
}
const corridors = survey.bridges.flatMap((b) => segments(b.path.map(([x, y]) => new T.Vector3(x, 0, y))));
export function clearOfBridge(x: number, y: number, r: number) {
  return corridors.every(
    (s) =>
      Math.abs(s.a.x - x) > s.len + 9 ||
      Math.abs(s.a.z - y) > s.len + 9 ||
      projectOn(s, x, y).side > Math.min(5, r) + 2.25,
  );
}

// The horizontal geometry and stair turns come from ROADS. Height and rail
// dimensions are illustrative. Share a continuous walking surface with the model.
export function footbridges(
  scene: T.Scene,
  project: Project,
  terrain: (x: number, y: number) => number = () => 0,
) {
  const bridges = survey.bridges.map(({ name, id, path, deck }) => {
    const [x, y] = path[deck],
      [u, v] = path[deck + 1];
    const base = Math.max(
      ...Array.from({ length: 17 }, (_, i) => terrain(x + ((u - x) * i) / 16, y + ((v - y) * i) / 16)),
    );
    const points = path.map(([e, n, h]) => project(e, n, h + T.MathUtils.lerp(terrain(e, n), base, h / 6.2)));
    const spans = segments(points);
    const mesh = new Pieces(1800);
    const metal = '#1b615e',
      stone = '#cdc6b7';
    spans.forEach(({ a, b, dx, dz, len }, i) => {
      const frame = new T.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(a);
      const rise = b.y - a.y,
        pitch = -Math.atan2(rise, len),
        length = Math.hypot(rise, len);
      const flat = i === deck;
      mesh.part(frame, stone, 0, rise / 2 - 0.22, len / 2, 3.04, 0.34, length + 0.1, pitch);
      if (flat) {
        for (const d of [0, len]) {
          mesh.part(frame, stone, 0, -3.52, d, 1.1, 6.45, 1.07);
          mesh.part(frame, metal, 0, -0.62, d, 3.17, 0.45, 1.42);
        }
        mesh.part(frame, '#ecddbd', 0, -0.03, len / 2, 2.94, 0.06, len);
      } else {
        const count = Math.ceil(Math.abs(rise) / 0.165);
        for (let j = 0; j < count; j++) {
          const t = (j + 0.5) / count;
          mesh.part(frame, stone, 0, t * rise - 0.085, t * len, 2.92, 0.2, len / count + 0.02);
          mesh.part(
            frame,
            '#efbe57',
            0,
            t * rise + 0.017,
            t * len - (Math.sign(rise) * (len / count - 0.05)) / 2,
            2.88,
            0.012,
            0.05,
          );
        }
      }
      for (const s of [-1, 1]) {
        for (const h of [-0.18, 0.38, 0.73, 1.08])
          mesh.part(
            frame,
            h === 1.08 ? '#f4c459' : metal,
            s * 1.43,
            rise / 2 + h,
            len / 2,
            0.1,
            h < 0 ? 0.35 : 0.072,
            length,
            pitch,
          );
        const n = Math.ceil(len / 1.7);
        for (let j = 0; j <= n; j++) {
          const t = j / n;
          // Leave the inside of a switchback clear.
          if (!flat && (t * len < 0.65 || (1 - t) * len < 0.65)) continue;
          mesh.part(frame, metal, s * 1.43, t * rise + 0.51, len * t, 0.085, 1.16, 0.085);
        }
      }
    });
    mesh.finish();
    mesh.computeBoundingSphere();
    mesh.frustumCulled = true;
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return { name, id, points, spans, deck: spans[deck] };
  });
  function at(x: number, z: number, radius = 1.76) {
    let best: { side: number; floor: number; bridge: string; id: number; covered: false } | undefined;
    for (const b of bridges)
      for (const s of b.spans) {
        if (Math.abs(s.a.x - x) > s.len + radius || Math.abs(s.a.z - z) > s.len + radius) continue;
        const p = projectOn(s, x, z);
        if (p.side < (best?.side ?? radius)) best = { ...p, bridge: b.name, id: b.id, covered: false };
      }
    return best;
  }
  return { bridges, at };
}
