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

interface Path { pts: number[]; len: number[]; total: number }
interface Walker { path: number; s: number; dir: number; v: number; off: number; shirt: string; legs: string; skin: string; ph: number }

export class Students {
  private paths: Path[] = [];
  private walkers: Walker[] = [];
  private body: THREE.InstancedMesh;
  private legs: THREE.InstancedMesh;
  private head: THREE.InstancedMesh;
  private mini: Mini;

  constructor(mini: Mini, n: number) {
    this.mini = mini;
    // footpaths: one each side of the smaller campus roads, just outside the hedge
    for (const e of mini.data.roads) {
      if (e.t || e.l !== 0 || e.c < 3) continue;
      for (const side of [1, -1]) {
        const p = e.p, pts: number[] = [];
        for (let i = 0; i < p.length; i += 2) {
          const a = Math.max(0, i - 2), b = Math.min(p.length - 2, i + 2);
          const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], L = Math.hypot(dx, dy) || 1;
          const off = (HALF[e.c] + 2.4) * side;
          pts.push(p[i] - (dy / L) * off, p[i + 1] + (dx / L) * off);
        }
        const len = [0];
        for (let i = 2; i < pts.length; i += 2) len.push(len[len.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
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
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pick = () => { let r = rnd() * sum; for (let i = 0; i < this.paths.length; i++) { r -= this.paths[i].total; if (r <= 0) return i; } return 0; };
    while (this.paths.length && this.walkers.length < n) {
      const path = pick(), s = rnd() * this.paths[path].total, dir = rnd() < 0.5 ? 1 : -1, v = 1.0 + rnd() * 0.5;
      const g = rnd() < 0.45 ? 1 : 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < g && this.walkers.length < n; k++) {
        this.walkers.push({
          path, s: s + k * 1.4 * dir * (rnd() < 0.5 ? 0 : 1), dir, v, off: (k - (g - 1) / 2) * 0.9,
          shirt: SHIRTS[Math.floor(rnd() * SHIRTS.length)], legs: TROUSERS[Math.floor(rnd() * TROUSERS.length)], skin: SKIN[Math.floor(rnd() * SKIN.length)], ph: rnd() * 6.28,
        });
      }
    }
    const N = Math.max(1, this.walkers.length);
    // people are drawn a bit larger than life so they read in the miniature
    const bodyGeo = new THREE.BoxGeometry(0.62, 0.8, 0.42); bodyGeo.translate(0, 1.3, 0);
    const legGeo = new THREE.BoxGeometry(0.5, 0.9, 0.34); legGeo.translate(0, 0.45, 0);
    const headGeo = new THREE.SphereGeometry(0.27, 8, 6); headGeo.translate(0, 1.95, 0);
    this.body = new THREE.InstancedMesh(bodyGeo, new THREE.MeshLambertMaterial(), N);
    this.legs = new THREE.InstancedMesh(legGeo, new THREE.MeshLambertMaterial(), N);
    this.head = new THREE.InstancedMesh(headGeo, new THREE.MeshLambertMaterial(), N);
    const col = new THREE.Color();
    this.walkers.forEach((w, i) => {
      this.body.setColorAt(i, col.set(w.shirt));
      this.legs.setColorAt(i, col.set(w.legs));
      this.head.setColorAt(i, col.set(w.skin));
    });
    for (const m of [this.body, this.legs, this.head]) { m.frustumCulled = false; m.count = this.walkers.length; mini.scene.add(m); }
  }

  update(dt: number, on: boolean, night: number) {
    const vis = on && this.walkers.length > 0;
    for (const m of [this.body, this.legs, this.head]) m.visible = vis;
    if (!vis) return;
    // fewer people out at night
    const shown = Math.round(this.walkers.length * (1 - 0.7 * night));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1.35, 1.35, 1.35), up = new THREE.Vector3(0, 1, 0);
    const t = performance.now() / 1000;
    for (let i = 0; i < this.walkers.length; i++) {
      const w = this.walkers[i], p = this.paths[w.path];
      if (i >= shown) { m.makeScale(0, 0, 0); this.body.setMatrixAt(i, m); this.legs.setMatrixAt(i, m); this.head.setMatrixAt(i, m); continue; }
      w.s += w.dir * w.v * dt;
      if (w.s > p.total) { w.s = p.total; w.dir = -1; } else if (w.s < 0) { w.s = 0; w.dir = 1; }
      // locate on the polyline
      let k = 1;
      while (k < p.len.length - 1 && p.len[k] < w.s) k++;
      const f = (w.s - p.len[k - 1]) / Math.max(1e-6, p.len[k] - p.len[k - 1]);
      const x0 = p.pts[(k - 1) * 2], y0 = p.pts[(k - 1) * 2 + 1], x1 = p.pts[k * 2], y1 = p.pts[k * 2 + 1];
      const L = Math.hypot(x1 - x0, y1 - y0) || 1;
      const hx = ((x1 - x0) / L) * w.dir, hy = ((y1 - y0) / L) * w.dir;
      const x = x0 + (x1 - x0) * f - hy * w.off, y = y0 + (y1 - y0) * f + hx * w.off;
      const bob = Math.abs(Math.sin(t * 6 * w.v + w.ph)) * 0.12;
      q.setFromAxisAngle(up, Math.atan2(hy, hx) - Math.PI / 2);
      m.compose(this.mini.w(x, y, this.mini.H(x, y) + bob), q, s);
      this.body.setMatrixAt(i, m); this.head.setMatrixAt(i, m);
      // legs: a little scissor by squashing in the walking direction
      const sw = 0.75 + 0.25 * Math.cos(t * 12 * w.v + w.ph);
      m.compose(this.mini.w(x, y, this.mini.H(x, y)), q, new THREE.Vector3(1.35, 1.35, 1.35 * sw));
      this.legs.setMatrixAt(i, m);
    }
    for (const mm of [this.body, this.legs, this.head]) mm.instanceMatrix.needsUpdate = true;
  }
}
