import * as T from 'three';
import { Pieces } from '../students';
import { puBadge } from './sites';

// Project both OSM canal links into the same local frame as the road network.
// Retain surface traffic, water and the canal banks over the enclosed portion.
const ramp = 38,
  depth = 5.46;
export function crossings(scene, data, local) {
  const passages = [];
  for (const road of data.roads) {
    if (!road.t || road.c !== 5) continue;
    const [a, b] = local(...road.p),
      [u, v] = local(...road.p.slice(-2));
    const link = Math.hypot(a - u, b - v) / 2;
    if (link < 25) continue;
    const dx = (a - u) / (2 * link),
      dz = (b - v) / (2 * link),
      cx = (a + u) / 2,
      cz = (b + v) / 2;
    // A campus road runs across each approach. Extend the covered length past
    // it, so that road becomes a bridge instead of ending at the open ramp.
    let low = -link, high = link;
    for (const other of data.roads) {
      if (other.t || other.quiet) continue;
      for (let i = 0; i + 3 < other.p.length; i += 2) {
        const [p, q] = local(other.p[i], other.p[i + 1]), [r, s] = local(other.p[i + 2], other.p[i + 3]);
        const sideA = (p - cx) * dz - (q - cz) * dx, sideB = (r - cx) * dz - (s - cz) * dx;
        if (Math.abs(sideA - sideB) < 3 || Math.min(sideA, sideB) > 5 || Math.max(sideA, sideB) < -5) continue;
        const along = ((p - cx) * dx + (q - cz) * dz + (r - cx) * dx + (s - cz) * dz) / 2;
        if (Math.abs(along) < link || Math.abs(along) > link + 40) continue;
        if (along < 0) low = Math.min(low, along - 6.2);
        else high = Math.max(high, along + 6.2);
      }
    }
    const half = (high - low) / 2, mid = (high + low) / 2,
      x = cx + mid * dx,
      z = cz + mid * dz;
    const angle = Math.atan2(dx, dz);
    passages.push({ x, z, dx, dz, half, angle });
    const m = new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z);
    const pieces = new Pieces(4200);
    const box = (...args) => pieces.part(m, ...args);
    const ivory = '#e6d6b6',
      sand = '#bc8057',
      brown = '#6c4234',
      silver = '#edeee2';
    // box pitch is positive downhill toward +Z.
    for (const sign of [-1, 0, 1]) {
      const length = sign ? ramp : 2 * half,
        run = sign ? Math.hypot(length, depth) : length,
        centre = sign * (half + ramp * 0.5),
        y = sign ? -depth / 2 : -depth,
        tilt = -sign * Math.atan(depth / ramp);
      box(sign ? '#56565a' : '#393942', 0, y - 0.043, centre, 10.86, 0.19, run + 0.05, tilt);
      for (let j = 1; j < length; j += 4.2)
        box(
          '#fff7de',
          0,
          y + 0.067 + ((j - length / 2) * sign * depth) / ramp,
          centre + j - length / 2,
          0.108,
          0.018,
          1.92,
          tilt,
        );
      for (const side of [-1, 1]) {
        const sx = side * 5.32;
        // Over the covered length the walls stop below the road surface.
        if (sign) box(sand, sx, -2.58, centre, 0.48, 6.37, length);
        else box('#80594c', sx, -2.99, centre, 0.48, 5.55, length);
        if (sign) box(ivory, sx, 0.71, centre, 0.66, 0.24, length);
        box(brown, sx, -0.56, centre, 0.51, 0.86, length);
        box(ivory, sx, -1.04, centre, 0.56, 0.11, length);
        if (sign) box(ivory, sx, 0.03, centre, 0.56, 0.11, length);
        for (let j = 0.62; j < length - 0.55; j += 1.36) {
          for (const k of [-1, 1])
            box(ivory, side * 5.04, -0.52, centre + j - length / 2 + k * 0.32, 0.065, 0.22, 0.96, k * 0.79);
        }
        for (let j = -1.5; j > -depth; j -= 0.33)
          box(sign ? '#ae6c4c' : '#754f42', side * 5.06, j, centre, 0.075, 0.019, length);
        box(silver, side * 3.62, y + 0.071, centre, 0.094, 0.024, run, tilt);
        box('#bda789', side * 4.45, y + 0.131, centre, 1.32, 0.21, run, tilt);
        for (const h of [0.55, 1.03]) box(silver, side * 3.92, y + h, centre, 0.069, 0.069, run, tilt);
        for (let j = 0.3; j < length; j += 2.42)
          box(
            silver,
            side * 3.92,
            y + 0.61 + ((j - length / 2) * sign * depth) / ramp,
            centre + j - length / 2,
            0.079,
            0.91,
            0.079,
          );
      }
    }
    box('#585656', 0, -0.61, 0, 10.62, 0.87, 2 * half);
    for (let k = -half + 2; k < half; k += 5.6)
      for (const s of [-1, 1]) box('#fff7d6', s * 2.56, -1.09, k, 0.29, 0.105, 2.1);
    for (const s of [-1, 1]) {
      box(sand, 0, -0.32, s * half, 11.18, 1.94, 0.47);
      box(ivory, 0, 0.71, s * half, 11.42, 0.24, 0.65);
      box(brown, 0, -0.49, s * (half + 0.24), 10.93, 1.06, 0.05);
      for (let j = -4; j <= 4; j++)
        for (const k of [-1, 1])
          box(ivory, j * 1.19 + k * 0.3, -0.48, s * (half + 0.3), 0.87, 0.22, 0.09, 0, 0, -k * 0.79);
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 100;
      const g = c.getContext('2d');
      g.fillStyle = '#164582';
      g.fillRect(0, 0, 512, 100);
      g.fillStyle = 'white';
      g.textAlign = 'center';
      g.font = 'bold 53px Arial';
      g.fillText('PU  UNDERPASS', 256, 70);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      const sign = new T.Mesh(new T.PlaneGeometry(4.72, 0.92), new T.MeshBasicMaterial({ map }));
      sign.applyMatrix4(
        m
          .clone()
          .multiply(
            new T.Matrix4().makeRotationY(s < 0 ? Math.PI : 0).setPosition(0, -0.52, s * (half + 0.39)),
          ),
      );
      scene.add(sign);
    }
    // University roundels along both walls and either side of each portal name.
    const badge = (bx, by, bz, turn, size) => { const b = puBadge(size); b.applyMatrix4(m.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(bx, by, bz))); scene.add(b); };
    for (const side of [-1, 1]) {
      for (let k = -half + 7; k < half - 4; k += 15) badge(side * 5.0, -2.75, k, (-side * Math.PI) / 2, 1.7);
      for (const s of [-1, 1]) { for (const d of [5, 15]) badge(side * 5.0, -2.45, s * (half + d), (-side * Math.PI) / 2, 1.9); badge(side * 3.3, -0.49, s * (half + 0.4), s < 0 ? Math.PI : 0, 1.02); }
    }
    pieces.finish();
    pieces.frustumCulled = true;
    pieces.computeBoundingSphere();
    scene.add(pieces);
  }
  function at(x, z, width = 5.2) {
    for (const p of passages) {
      const a = x - p.x,
        b = z - p.z,
        side = a * p.dz - b * p.dx;
      if (Math.abs(side) > width) continue;
      const along = a * p.dx + b * p.dz,
        d = Math.abs(along) - p.half;
      if (d > ramp) continue;
      return { side, along, covered: d <= 0, floor: -depth * Math.min(1, 1 - d / ramp), p };
    }
  }
  // Cut only the two open ramps through the moving terrain and road batches.
  function cut(mat) {
    const before = mat.onBeforeCompile;
    mat.customProgramCacheKey = () => before.toString() + '-PUramps';
    mat.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer);
      shader.vertexShader =
        'varying vec2 puCoord;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
    #include <project_vertex>
    vec4 puPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     puPoint=instanceMatrix*puPoint;
    #endif
    puCoord=(modelMatrix*puPoint).xz;
   `,
        );
      const lines = passages
        .map(
          ({ x, z, dx, dz, half }) => `{
    vec2 q=puCoord-vec2(${x.toFixed(4)},${z.toFixed(4)});
    vec2 dir=vec2(${dx.toFixed(7)},${dz.toFixed(7)});
    float d=abs(dot(q,dir))-${half.toFixed(3)};
    if(d>0.0 && d<38.0 && abs(dot(q,vec2(dir.y,-dir.x)))<5.24) discard;
   }`,
        )
        .join('\n');
      shader.fragmentShader =
        'varying vec2 puCoord;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n' + lines,
        );
    };
  }
  return { at, cut, passages };
}
