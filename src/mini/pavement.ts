import * as T from 'three';
import type { Mini } from './engine';
import type { roads } from './routes';
import { gap } from './routes';

export function pavement(m: Mini, edges: ReturnType<typeof roads>['active']) {
  const points: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  for (const { a, b, width } of edges) {
    const length = gap(a, b),
      n = Math.ceil(length / 2),
      dx = (b.x - a.x) / length,
      dy = (b.y - a.y) / length;
    const ribbon = (l: number, r: number, from: number, to: number, lift: number, tint: number) => {
      for (const [offset, t] of [
        [l, from],
        [l, to],
        [r, to],
        [l, from],
        [r, to],
        [r, from],
      ]) {
        const x = a.x + dx * t - dy * offset,
          y = a.y + dy * t + dx * offset;
        const v = m.w(x, y, m.H(x, y) + lift);
        points.push(v.x, v.y, v.z);
        uv.push(x / 3, y / 3);
        colors.push(tint, tint, tint * 1.04);
      }
    };
    for (let i = 0; i < n; i++) {
      const start = (i * length) / n,
        end = ((i + 1) * length) / n;
      ribbon(-width, width, start, end, 0.085, width < 3 ? 0.31 : 0.145);
      if (width < 3)
        for (const side of [-1, 1]) {
          const k = side * (width - 0.19);
          ribbon(k - 0.043, k + 0.043, start, end, 0.116, 0.87);
        }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const px = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < px.length; i += 4) {
    const s = 177 + Math.random() * 78;
    px.set([s, s, s, 255], i);
  }
  const map = new T.DataTexture(px, 128, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map, side: T.DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
}
