import * as T from 'three';
import { bearing, grid, local } from './ground';

const { clamp, smoothstep, lerp } = T.MathUtils;
export const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
const HANDOFF = 3, FULL = 10;

// The original map's renderer is idle during the walk. Borrow it at altitude,
// keeping its normal camera, map controls and the player's location untouched.
export function walkCamera(mini, canvas, cam, marker) {
  const top = new T.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  const centre = new T.Vector3();
  const ring = mini.data.pu;
  const position = new T.Vector3();
  let level = 0, target = 0, high = false, last = '', mapYaw = 0;
  let width, height, fit, axis;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    // PU's long axis runs diagonally. Fit the actual projected ring rather
    // than a rectangular terrain tile, including on tall phones.
    axis = T.MathUtils.degToRad(width < height ? 116 : 26);
    const c = Math.cos(axis), s = Math.sin(axis);
    let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      const x = ring[i] - mini.cx, z = -ring[i + 1] - mini.cz;
      const u = c * x - s * z, v = s * x + c * z;
      left = Math.min(left, u);
      right = Math.max(right, u);
      back = Math.min(back, v);
      front = Math.max(front, v);
    }
    const u = (left + right) / 2, v = (back + front) / 2;
    centre.set(c * u + s * v, 0, c * v - s * u);
    const usableW = Math.max(width * .57, width - 124);
    const usableH = Math.max(height * .44, height - (width < 561 ? 222 : 178));
    fit = Math.max((right - left) / usableW, (front - back) / usableH) * height * 1.04;
    last = '';
  }
  function set(value) {
    target = clamp(value, -1, FULL);
  }
  function reset() {
    level = target = 0;
    high = false;
    last = '';
  }
  function step(dt, yaw) {
    level += clamp((target - level) * (1 - Math.exp(-dt * 10)), -dt * 16, dt * 16);
    if (Math.abs(level - target) < .005) level = target;
    const wasHigh = high;
    high = level >= HANDOFF;
    if (high && !wasHigh) {
      mapYaw = yaw + bearing;
      last = '';
    }
    if (high) {
      // Keep the map aligned with travel near the ground. Farther out, turn
      // to the boundary's long axis and hold it still under the player arrow.
      const direction = level < 6 ? yaw + bearing : axis;
      const delta = wrap(direction - mapYaw);
      mapYaw += level === FULL || level <= HANDOFF + .2 || Math.abs(delta) < .0001
        ? delta : delta * (1 - Math.exp(-dt * 13));
    }
    return level;
  }
  function render(x, z, face) {
    const [east, south] = grid(x, z);
    const playerX = east - mini.cx, playerZ = south - mini.cz;
    const t = (level - HANDOFF) / (FULL - HANDOFF);
    const near = 2 * 48 * Math.tan(T.MathUtils.degToRad(cam.fov / 2));
    const span = near * (fit / near) ** t;
    const az = mapYaw;
    const blend = smoothstep(t, .53, 1) * span / fit;
    const cx = lerp(playerX, centre.x, blend), cz = lerp(playerZ, centre.z, blend);
    const key = [cx, cz, az, span].join(',');
    if (last !== key) {
      top.right = span * width / height / 2;
      top.left = -top.right;
      top.top = span / 2;
      top.bottom = -top.top;
      top.position.set(cx, 4000, cz);
      top.rotation.set(-Math.PI / 2, az, 0, 'YXZ');
      top.updateProjectionMatrix();
      mini.renderer.render(mini.scene, top);
      last = key;
    }
    position.set(playerX, 0, playerZ).project(top);
    marker.style.left = (position.x + 1) * 50 + '%';
    marker.style.top = (1 - position.y) * 50 + '%';
    marker.style.transform = 'translate(-50%, -50%) rotate(' + (az - bearing - face) + 'rad)';
  }
  function groundPoint(ndc, ray, plane) {
    ray.setFromCamera(ndc, high ? top : cam);
    const pt = ray.ray.intersectPlane(plane, new T.Vector3());
    if (!pt) return null;
    return high ? local(pt.x + mini.cx, -pt.z - mini.cz) : [pt.x, pt.z];
  }
  return {
    resize, reset, render, step, groundPoint,
    change: (by) => set(target + by),
    fit: () => set(target === FULL ? 0 : FULL),
    get high() { return high; },
    get full() { return target === FULL; },
    get closest() { return target === -1; },
  };
}
