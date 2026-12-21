import * as THREE from 'three';
import type { Mini } from './engine';
import { HALF } from './engine';

/**
 * Students walking on the campus footpaths beside the roads, alone or in small groups,
 * up and down each path (display only: not real people or counts).
 */
const SHIRTS = ['#ffffff', '#f4f1e8', '#2f5aa8', '#c0392b', '#1f7a5a', '#f2c14e', '#6c3fa0', '#e67e22', '#2c3e50', '#d6e4f0'];
const TROUSERS = ['#1f2a44', '#2b2b2b', '#3d4a5c', '#6b5b45', '#ffffff'];
const SKIN = ['#c68a5b', '#b57a4e', '#d9a07a', '#a86e45'];

interface Path {
  pts: number[];
  len: number[];
  total: number;
}
interface Walker {
  path: number;
  s: number;
  dir: number;
  v: number;
  off: number;
  shirt: string;
  legs: string;
  skin: string;
  ph: number;
}

// Reuse one draw call per material for small articulated parts.
export class Pieces extends THREE.InstancedMesh {
  private local = new THREE.Object3D();
  private matrixPart = new THREE.Matrix4();
  private tint = new THREE.Color();
  constructor(capacity: number, geometry: THREE.BufferGeometry = new THREE.BoxGeometry()) {
    super(geometry, new THREE.MeshLambertMaterial(), capacity);
    this.count = 0;
    this.frustumCulled = false;
  }
  part(
    base: THREE.Matrix4,
    color: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    const o = this.local;
    o.position.set(x, y, z);
    o.rotation.set(pitch, yaw, roll);
    o.scale.set(width, height, depth);
    o.updateMatrix();
    this.setMatrixAt(this.count, this.matrixPart.multiplyMatrices(base, o.matrix));
    this.setColorAt(this.count++, this.tint.set(color));
  }
  finish() {
    this.instanceMatrix.needsUpdate = true;
    if (this.instanceColor) this.instanceColor.needsUpdate = true;
  }
}

export class Students {
  private paths: Path[] = [];
  private walkers: Walker[] = [];
  private body: THREE.InstancedMesh;
  private details: Pieces;
  private head: THREE.InstancedMesh;
  private mini: Mini;

  constructor(mini: Mini, n: number) {
    this.mini = mini;
    // footpaths: one each side of the smaller campus roads, just outside the hedge
    for (const e of mini.data.roads) {
      if (e.t || e.l !== 0 || e.c < 3) continue;
      for (const side of [1, -1]) {
        const p = e.p,
          pts: number[] = [];
        for (let i = 0; i < p.length; i += 2) {
          const a = Math.max(0, i - 2),
            b = Math.min(p.length - 2, i + 2);
          const dx = p[b] - p[a],
            dy = p[b + 1] - p[a + 1],
            L = Math.hypot(dx, dy) || 1;
          const off = (HALF[e.c] + 3.85) * side;
          pts.push(p[i] - (dy / L) * off, p[i + 1] + (dx / L) * off);
        }
        const len = [0];
        for (let i = 2; i < pts.length; i += 2)
          len.push(len[len.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
        const total = len[len.length - 1];
        if (total < 25) continue;
        const mid = Math.floor(pts.length / 4) * 2;
        if (!mini.inside(pts[0], pts[1]) || !mini.inside(pts[mid], pts[mid + 1])) continue;
        this.paths.push({ pts, len, total });
      }
    }
    // spread walkers by path length, often in groups of 2-4
    const sum = this.paths.reduce((a, p) => a + p.total, 0) || 1;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = () => {
      let r = rnd() * sum;
      for (let i = 0; i < this.paths.length; i++) {
        r -= this.paths[i].total;
        if (r <= 0) return i;
      }
      return 0;
    };
    while (this.paths.length && this.walkers.length < n) {
      const path = pick(),
        s = rnd() * this.paths[path].total,
        dir = rnd() < 0.5 ? 1 : -1,
        v = 1.0 + rnd() * 0.5;
      const g = rnd() < 0.45 ? 1 : 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < g && this.walkers.length < n; k++) {
        this.walkers.push({
          path,
          s: s + k * 1.4 * dir * (rnd() < 0.5 ? 0 : 1),
          dir,
          v,
          off: (k - (g - 1) / 2) * 1.04,
          shirt: SHIRTS[Math.floor(rnd() * SHIRTS.length)],
          legs: TROUSERS[Math.floor(rnd() * TROUSERS.length)],
          skin: SKIN[Math.floor(rnd() * SKIN.length)],
          ph: rnd() * 6.28,
        });
      }
    }
    const N = Math.max(1, this.walkers.length);
    // people are drawn a bit larger than life so they read in the miniature
    const bodyGeo = new THREE.BoxGeometry(0.62, 0.8, 0.42);
    bodyGeo.translate(0, 1.3, 0);
    const headGeo = new THREE.SphereGeometry(0.27, 8, 6);
    headGeo.translate(0, 1.95, 0);
    this.body = new THREE.InstancedMesh(bodyGeo, new THREE.MeshLambertMaterial(), N);
    this.details = new Pieces(N * 13);
    mini.scene.add(this.details);
    this.head = new THREE.InstancedMesh(headGeo, new THREE.MeshLambertMaterial(), N);
    const col = new THREE.Color();
    this.walkers.forEach((w, i) => {
      this.body.setColorAt(i, col.set(w.shirt));
      this.head.setColorAt(i, col.set(w.skin));
    });
    for (const m of [this.body, this.head]) {
      m.frustumCulled = false;
      m.count = this.walkers.length;
      mini.scene.add(m);
    }
  }

  update(dt: number, on: boolean, night: number) {
    const vis = on && this.walkers.length > 0;
    for (const m of [this.body, this.head]) m.visible = vis;
    this.details.visible = vis;
    if (!vis) return;
    const parts = this.details;
    parts.count = 0;
    // fewer people out at night
    const shown = Math.round(this.walkers.length * (1 - 0.7 * night));
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(1.35, 1.35, 1.35),
      up = new THREE.Vector3(0, 1, 0);
    const t = performance.now() / 1000;
    this.body.count = this.head.count = shown;
    for (let i = 0; i < shown; i++) {
      const w = this.walkers[i],
        p = this.paths[w.path];
      w.s += w.dir * w.v * dt;
      if (w.s > p.total) {
        w.s = p.total;
        w.dir = -1;
      } else if (w.s < 0) {
        w.s = 0;
        w.dir = 1;
      }
      // locate on the polyline
      let k = 1;
      while (k < p.len.length - 1 && p.len[k] < w.s) k++;
      const f = (w.s - p.len[k - 1]) / Math.max(1e-6, p.len[k] - p.len[k - 1]);
      const x0 = p.pts[(k - 1) * 2],
        y0 = p.pts[(k - 1) * 2 + 1],
        x1 = p.pts[k * 2],
        y1 = p.pts[k * 2 + 1];
      const L = Math.hypot(x1 - x0, y1 - y0) || 1;
      const hx = ((x1 - x0) / L) * w.dir,
        hy = ((y1 - y0) / L) * w.dir;
      const x = x0 + (x1 - x0) * f - hy * w.off * w.dir,
        y = y0 + (y1 - y0) * f + hx * w.off * w.dir;
      const stride = Math.sin(t * 4.6 * w.v + w.ph);
      const bob = Math.abs(stride) * 0.055;
      q.setFromAxisAngle(up, Math.atan2(hy, hx) + Math.PI / 2);
      m.compose(this.mini.w(x, y, this.mini.H(x, y) + bob), q, s);
      this.body.setMatrixAt(i, m);
      this.head.setMatrixAt(i, m);
      const bag = ['#263852', '#8c4432', '#345c50', '#392437'][i % 4];
      parts.part(m, i % 6 ? '#251b1c' : '#ab635d', 0, 2.1, -0.04, 0.48, 0.22, 0.47);
      parts.part(m, bag, 0, 1.33, -0.34, 0.54, 0.66, 0.29);
      parts.part(m, '#493f42', 0, 1.21, -0.52, 0.41, 0.27, 0.09);
      for (const side of [-1, 1]) {
        const angle = stride * side * 0.48;
        const dz = Math.sin(angle),
          dy = Math.cos(angle);
        parts.part(m, bag, side * 0.2, 1.51, 0.22, 0.065, 0.42, 0.04);
        parts.part(m, w.legs, side * 0.15, 0.94 - 0.42 * dy, 0.42 * dz, 0.23, 0.84, 0.27, -angle);
        parts.part(m, '#292634', side * 0.15, 0.97 - 0.86 * dy, 0.86 * dz + 0.055, 0.24, 0.15, 0.38, -angle);
        parts.part(m, w.shirt, side * 0.39, 1.57 - 0.32 * dy, -0.32 * dz, 0.16, 0.64, 0.21, angle);
        parts.part(m, w.skin, side * 0.39, 1.57 - 0.7 * dy, -0.7 * dz, 0.15, 0.18, 0.17, angle);
      }
    }
    parts.finish();
    for (const mm of [this.body, this.head]) mm.instanceMatrix.needsUpdate = true;
  }
}
