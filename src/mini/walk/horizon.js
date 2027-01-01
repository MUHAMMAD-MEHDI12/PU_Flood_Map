import * as T from 'three';

// Far features share the same grid and footprint IDs as the street view.
// Keep static vertices on the GPU. Only swap the index list when the
// nearby batches change, so a feature never renders at both detail levels.
export function horizon(scene, buildings, roads, trees) {
  const positions = [],
    colors = [],
    indices = [],
    spans = [];
  const color = new T.Color();
  function vertex(x, y, z, paint, light = 1) {
    positions.push(x, y, z);
    color.set(paint).multiplyScalar(light);
    colors.push(color.r, color.g, color.b);
    return positions.length / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  let start = 0;
  function finish(feature) {
    spans.push({ feature, start, end: indices.length });
    start = indices.length;
  }
  const walls = ['#dfd2b7', '#c98063', '#db9b7d', '#e9d9bb', '#b47760'];
  for (const building of buildings) {
    const { ring, h, c } = building;
    const paint = walls[c % walls.length];
    const top = ring.map(([x, z]) => vertex(x, h, z, '#d6c7ac'));
    const contour = ring.map(([x, z]) => new T.Vector2(x, z));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, [])) indices.push(top[a], top[b], top[c]);
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length];
      const light = 0.77 + (0.24 * Math.abs(v - z)) / Math.max(0.001, Math.hypot(u - x, v - z));
      quad(
        vertex(x, 0, z, paint, 0.64),
        vertex(u, 0, v, paint, 0.64),
        vertex(u, h, v, paint, light),
        vertex(x, h, z, paint, light),
      );
    }
    finish(building);
  }
  for (const road of roads) {
    const { x, z, u, v, dx, dz, w } = road;
    const a = w * dz,
      b = -w * dx;
    const edge = (x, z) => vertex(x, 0.041, z, '#565d62');
    quad(edge(x - a, z - b), edge(x + a, z + b), edge(u + a, v + b), edge(u - a, v - b));
    finish(road);
  }
  const greens = ['#3d5a2c', '#4f6b35', '#34512f', '#466433'];
  for (const tree of trees) {
    const [x, z, r, i] = tree,
      h = tree[4] || 2.65 + 0.93 * r,
      paint = greens[i % greens.length];
    const root = (x, z) => vertex(x, 0, z, '#614939');
    const stem = vertex(x, h, z, '#624732');
    indices.push(
      root(x - 0.13 * r, z),
      root(x + 0.13 * r, z),
      stem,
      root(x, z - 0.13 * r),
      root(x, z + 0.13 * r),
      stem,
    );
    const top = vertex(x, h + 0.78 * r, z, paint, 1.3),
      bottom = vertex(x, h - 0.62 * r, z, paint, 0.5);
    const crown = Array.from({ length: 6 }, (_, j) => {
      const a = (j * Math.PI) / 3 + i;
      return vertex(x + r * Math.cos(a), h + (j % 2 ? 0.3 : -0.12) * r, z + r * Math.sin(a), paint, 0.94 + 0.17 * Math.sin(a + 0.8));
    });
    for (let j = 0; j < 6; j++) indices.push(top, crown[j], crown[(j + 1) % 6], bottom, crown[(j + 1) % 6], crown[j]);
    finish(tree);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const all = Uint32Array.from(indices);
  const index = new T.BufferAttribute(new Uint32Array(all.length), 1).setUsage(T.DynamicDrawUsage);
  geometry.setIndex(index);
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.name = 'Distant campus';
  scene.add(mesh);
  return function stream(blocks, paths, grove) {
    const near = new Set([...blocks, ...paths, ...grove]);
    let cursor = 0,
      first = 0;
    for (const span of spans) {
      if (!near.has(span.feature)) continue;
      index.array.set(all.subarray(first, span.start), cursor);
      cursor += span.start - first;
      first = span.end;
    }
    index.array.set(all.subarray(first), cursor);
    geometry.setDrawRange(0, cursor + all.length - first);
    index.needsUpdate = true;
  };
}
