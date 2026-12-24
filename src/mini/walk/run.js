import * as T from 'three';
import { campus, bearing, local, grid, contains } from './ground';
import { inside, roomAt, stops, texture } from './places';
import { life } from './life';
import { weather } from './weather';
import { route } from './navigation';

const clamp = T.MathUtils.clamp;
export function run(mini, canvas, map, sync, leave) {
  const low = mini.options.lowPower,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(59, 1, 0.075, 410);
  const gl = new T.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = !low;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false;
  const world = campus(scene, mini.data, low),
    actors = life(scene, mini.data, world, low),
    sky = weather(scene, low);
  const abort = new AbortController(),
    on = (el, event, fn) => el.addEventListener(event, fn, { signal: abort.signal });
  const keys = new Set(),
    ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -0.08);
  const cursor = new T.Mesh(
    new T.RingGeometry(0.34, 0.44, 28).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#ffe490', side: T.DoubleSide }),
  );
  scene.add(cursor);
  let x = 0,
    z = 16,
    yaw = 0,
    pitch = 0.162,
    face = 0,
    phase = 0,
    vx = 0,
    vz = 0,
    ride = false,
    view = 0,
    rain = false,
    paused = false;
  let overview = false;
  let stick = [0, 0],
    path = [],
    drag = null,
    tap = null,
    time = 0,
    last = 0,
    frame = 0,
    raf = 0,
    prev = '',
    quality = Math.min(devicePixelRatio, low ? 1 : 1.45);
  let n = 0,
    elapsed = 0,
    zoom = 1;
  let destination = null,
    fromGate = false,
    guide = [];
  const trail = new T.Group();
  scene.add(trail);
  function end() {
    for (const m of trail.children) {
      if (!m.isSprite) m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
    }
    trail.clear();
    destination = null;
    fromGate = false;
    guide = [];
    info();
  }
  const area = () =>
    roomAt(x, z)?.name ||
    stops.find(([, a, b]) => Math.hypot(x - a, z - b) < 21)?.[0] ||
    (Math.hypot(x, z) < 29 ? 'Gate 1' : 'Campus paths');
  function visit(d, along = false) {
    jump(0);
    destination = d;
    fromGate = along;
    guide = d.route.map(([a, b]) => local(a, b));
    const [tx, tz] = local(d.x, d.y);
    const roomIndex = d.name === 'Café' ? 1 : d.name === 'Administration Block' ? 2 : 0;
    if (!along) {
      if (roomIndex) [x, z, yaw] = stops[roomIndex].slice(1);
      else {
        [x, z] = guide.at(-1);
        yaw = Math.atan2(x - tx, z - tz);
        if (Math.hypot(x - tx, z - tz) < 2) {
          const ring = world.buildings[d.building].ring;
          const centre = ring.reduce(
            ([a, b], [u, v]) => [a + u / ring.length, b + v / ring.length],
            [0, 0],
          );
          yaw = Math.atan2(x - centre[0], z - centre[1]);
        }
      }
      face = yaw;
      world.stream(x, z);
    }
    const pts = guide.map(([a, b]) => new T.Vector3(a, 0.156, b));
    const line = new T.CurvePath();
    for (let j = 1; j < pts.length; j++) line.add(new T.LineCurve3(pts[j - 1], pts[j]));
    if (along) {
      const m = new T.Mesh(
        new T.TubeGeometry(line, Math.ceil(line.getLength()), 0.105, 5, false),
        new T.MeshBasicMaterial({ color: '#0cd8cf' }),
      );
      trail.add(m);
    }
    const mark = new T.Mesh(
      new T.RingGeometry(0.73, 0.96, 40).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: '#00a8a2', side: T.DoubleSide }),
    );
    mark.position.copy(pts.at(-1));
    trail.add(mark);
    const building = world.buildings[d.building];
    // A label identifies the closest mapped wall, even where the POI is inside a block.
    if (!roomIndex) {
      const [ex, ez] = guide.at(-1);
      let nearest = Infinity,
        fx = tx,
        fz = tz;
      building.ring.forEach(([a, b], j) => {
        const [c, d] = building.ring[(j + 1) % building.ring.length],
          dx = c - a,
          dz = d - b;
        const k = clamp(((ex - a) * dx + (ez - b) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        const u = a + k * dx,
          v = b + k * dz,
          dist = Math.hypot(ex - u, ez - v);
        if (dist < nearest) {
          nearest = dist;
          fx = u;
          fz = v;
        }
      });
      if (!along) face = yaw = Math.atan2(x - fx, z - fz);
      const w = Math.max(420, d.name.length * 28 + 60);
      const label = texture(w, 110, (g, w, h) => {
        g.fillStyle = '#083d40';
        g.beginPath();
        g.roundRect(2, 2, w - 4, h - 4, 22);
        g.fill();
        g.strokeStyle = '#ffedc8';
        g.lineWidth = 4;
        g.stroke();
        g.font = 'bold 48px system-ui';
        g.fillStyle = '#fff9e5';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(d.name, w / 2, h / 2, w - 42);
      });
      const sign = new T.Sprite(new T.SpriteMaterial({ map: label, depthTest: false, depthWrite: false }));
      sign.position.set(fx, 3.35, fz);
      const scale = clamp(nearest / 14, 0.71, 1.54);
      sign.scale.set((scale * w) / 110, scale, 1);
      sign.renderOrder = 10;
      trail.add(sign);
    }
    info();
  }
  function info() {
    const state = {
      target: destination?.name,
      fromGate,
      ride,
      view,
      rain,
      paused,
      area: area(),
      room: inside(x, z),
    };
    const val = JSON.stringify(state);
    if (val !== prev) {
      sync(state);
      prev = val;
    }
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    gl.setPixelRatio(Math.min(quality, Math.sqrt(2200000 / (w * h))));
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = cam.aspect < 1 ? 76 : 59;
    cam.updateProjectionMatrix();
  }
  function clear() {
    keys.clear();
    stick = [0, 0];
    drag = null;
    vx = vz = 0;
    path = [];
  }
  function jump(i) {
    end();
    clear();
    [x, z, yaw] = stops[i].slice(1);
    face = yaw;
    pitch = i === 0 ? 0.105 : 0.13;
    view = 0;
    zoom = 1;
    paused = false;
    world.stream(x, z);
    info();
  }
  function locate() {
    clear();
    overview = true;
    const [east, south] = grid(x, z);
    return [east / (mini.cx * 2), south / (mini.cz * 2)];
  }
  function travel(u, v) {
    const [a, b] = local(u * mini.cx * 2, -v * mini.cz * 2);
    if (!contains(world.boundary, a, b)) return false;
    world.stream(a, b);
    // A point inside a building or on water snaps to a nearby open spot.
    for (let radius = 0; radius <= 55; radius += 2) {
      for (let j = 0; j < 20; j++) {
        const X = a + radius * Math.cos(j * 0.31416),
          Z = b + radius * Math.sin(j * 0.31416);
        if (world.blocked(X, Z)) continue;
        end();
        x = X;
        z = Z;
        face = yaw = 0;
        pitch = 0.16;
        overview = false;
        info();
        return true;
      }
    }
    world.stream(x, z);
    return false;
  }
  function action(k) {
    if (k === 'Escape') {
      leave();
      return;
    }
    if (k === 'Space' || k === 'KeyP') {
      paused = !paused;
      clear();
    }
    if (!paused) {
      if (k === 'KeyB' && !inside(x, z)) ride = !ride;
      if (k === 'KeyV') view = (view + 1) % 3;
      if (k === 'KeyR') rain = !rain;
    }
    info();
  }
  on(window, 'keydown', (e) => {
    if (overview || e.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return;
    if (!/^(Key[WASDVRBP]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Escape|Space)$/.test(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
    if (!e.repeat) action(e.code);
  });
  on(window, 'keyup', (e) => keys.delete(e.code));
  on(window, 'blur', clear);
  on(window, 'resize', resize);
  on(canvas, 'pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, d: 0 };
  });
  on(canvas, 'pointermove', (e) => {
    if (!drag || paused) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    yaw -= dx * 0.005;
    pitch = clamp(pitch + dy * 0.004, -0.41, 1.03);
    drag = { x: e.clientX, y: e.clientY, d: drag.d + Math.abs(dx) + Math.abs(dy) };
  });
  on(canvas, 'pointerup', (e) => {
    const click = drag && drag.d < 9;
    drag = null;
    if (!click || paused) return;
    if (tap && performance.now() - tap.at < 410 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 32) {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      ray.setFromCamera(
        { x: (2 * (e.clientX - left)) / width - 1, y: 1 - (2 * (e.clientY - top)) / height },
        cam,
      );
      const pt = ray.ray.intersectPlane(plane, new T.Vector3());
      if (pt) {
        const k = Math.min(1, 120 / Math.hypot(pt.x - x, pt.z - z));
        path = route(x, z, x + k * (pt.x - x), z + k * (pt.z - z), world.blocked);
        if (path.length) {
          const [u, v] = path[path.length - 1];
          cursor.position.set(u, 0.133, v);
        }
      }
      tap = null;
    } else tap = { x: e.clientX, y: e.clientY, at: performance.now() };
  });
  on(canvas, 'pointercancel', () => (drag = null));
  on(canvas, 'wheel', (e) => {
    zoom = clamp(zoom + e.deltaY * 0.001, 0.55, 1.78);
  });
  const ctx = map.getContext('2d');
  function miniMap() {
    const g = ctx,
      w = map.width / 2,
      scale = w / 73;
    g.fillStyle = '#bbd696';
    g.fillRect(0, 0, w * 2, w * 2);
    g.save();
    g.translate(w, w);
    g.scale(scale, scale);
    g.rotate(yaw);
    g.translate(-x, -z);
    const poly = (r, c) => {
      g.fillStyle = c;
      g.beginPath();
      for (const [a, b] of r) g.lineTo(a, b);
      g.closePath();
      g.fill();
    };
    world.water.forEach((r) => poly(r, '#65b3cc'));
    for (const { x: a, z: b, u, v, w } of world.paths) {
      g.strokeStyle = '#fff3d8';
      g.lineWidth = 2 * w + 3;
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(u, v);
      g.stroke();
    }
    for (const {
      ring,
      bounds: [a, b, c, d],
    } of world.buildings)
      if (a < x + 108 && c > x - 108 && b < z + 108 && d > z - 108) poly(ring, '#b19377');
    for (const [a, b] of world.grove) {
      g.beginPath();
      g.arc(a, b, 1.54, 0, 7);
      g.fillStyle = '#629252';
      g.fill();
    }
    if (guide.length) {
      g.beginPath();
      g.strokeStyle = '#00776e';
      g.lineWidth = 2.2;
      for (const [u, v] of guide) g.lineTo(u, v);
      g.stroke();
      const [a, b] = guide.at(-1);
      g.beginPath();
      g.arc(a, b, 4.2, 0, 7);
      g.fillStyle = '#b33729';
      g.fill();
    }
    g.fillStyle = '#1a4569';
    g.fillRect(-9, -1, 18, 2);
    for (const [, a, b] of stops) {
      g.beginPath();
      g.arc(a, b, 2.9, 0, 7);
      g.fillStyle = '#104641';
      g.fill();
      g.lineWidth = 0.87;
      g.strokeStyle = 'white';
      g.stroke();
    }
    g.restore();
    g.save();
    g.translate(w, w);
    g.rotate(yaw - face);
    g.beginPath();
    g.moveTo(0, -18);
    g.lineTo(-13, 15);
    g.lineTo(0, 10);
    g.lineTo(13, 15);
    g.closePath();
    g.fillStyle = '#ab3137';
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    g.stroke();
    g.restore();
    g.fillStyle = '#173f43';
    g.textAlign = 'center';
    g.font = 'bold 23px sans-serif';
    g.fillText('N', w + (w - 21) * Math.sin(yaw + bearing), w + 8 - (w - 21) * Math.cos(yaw + bearing));
  }
  function tick(stamp) {
    raf = requestAnimationFrame(tick);
    const delta = (stamp - last) / 1000,
      dt = Math.min(0.09, delta);
    last = stamp;
    if (document.hidden || overview) return;
    if (paused && frame > 0) return;
    frame++;
    time += dt;
    if (delta < 0.32) {
      n++;
      elapsed += delta;
    }
    if (n === 50) {
      if (elapsed > 1.91 && quality > 0.72) {
        quality = Math.max(0.72, quality * 0.8);
        resize();
      }
      n = elapsed = 0;
    }
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    let f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') - stick[1],
      r = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + stick[0];
    let u = Math.cos(yaw) * r - Math.sin(yaw) * f,
      v = -Math.sin(yaw) * r - Math.cos(yaw) * f;
    if (Math.hypot(u, v) > 0.03) path = [];
    const fast = down('ShiftLeft', 'ShiftRight');
    let speed = ride ? (fast ? 13 : 7.2) : fast ? 5.55 : 2.92;
    if (path.length) {
      u = path[0][0] - x;
      v = path[0][1] - z;
      const gap = Math.hypot(u, v);
      if (gap < 0.31) {
        path.shift();
        u = v = 0;
      } else {
        u /= gap;
        v /= gap;
        speed = Math.min(speed, gap * 5);
      }
    }
    cursor.visible = path.length > 0;
    const mult = speed / Math.max(1, Math.hypot(u, v)),
      ease = 1 - Math.exp(-dt * (ride ? 9 : 15));
    vx += (u * mult - vx) * ease;
    vz += (v * mult - vz) * ease;
    const vel = Math.hypot(vx, vz);
    if (vel > 0.092) {
      const turn = Math.atan2(-vx, -vz) - face;
      face += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 15));
      const steps = Math.ceil((dt * vel) / 0.16);
      const oldX = x,
        oldZ = z;
      for (let j = 0; j < steps; j++) {
        if (!world.blocked(x + (vx * dt) / steps, z)) x += (vx * dt) / steps;
        if (!world.blocked(x, z + (vz * dt) / steps)) z += (vz * dt) / steps;
      }
      if (Math.hypot(oldX - x, oldZ - z) < 0.0001) path = [];
      phase += dt * Math.min(15, vel * 3.8);
    }
    const indoor = inside(x, z);
    if (indoor) ride = false;
    world.stream(x, z);
    const d =
      (view === 1 ? 0 : view === 2 ? (indoor ? 3 : 13) : indoor ? 3.98 : cam.aspect < 0.72 ? 6.2 : 5.6) *
      zoom;
    const angle = view === 2 ? (indoor ? 0.47 : 0.88) : pitch;
    const dx = Math.sin(yaw) * Math.cos(angle),
      dz = Math.cos(yaw) * Math.cos(angle);
    let range = d;
    for (let s = 0.24; s <= d; s += 0.235)
      if (world.blocked(x + dx * s, z + dz * s, true)) {
        range = Math.max(0, s - 0.35);
        break;
      }
    const height = view === 1 ? 1.68 + (ride ? 0.21 : 0) : indoor ? 1.32 : 1.46;
    cam.position.set(
      x + range * dx,
      clamp(height + range * Math.sin(angle), 0.54, indoor ? 4.81 : 30),
      z + range * dz,
    );
    cam.rotation.set(-angle, yaw, 0, 'YXZ');
    actors(x, z, face, phase, Math.min(1, vel / 2.6), ride, rain, time, dt, range < 0.88, cam.position);
    sky(x, z, time, dt, rain, world, cam);
    gl.shadowMap.needsUpdate = frame % 3 === 1 || vel > 4;
    gl.render(scene, cam);
    if (frame % 4 === 1 || dt > 0.044) miniMap();
    info();
  }
  resize();
  jump(0);
  raf = requestAnimationFrame(tick);
  return {
    action,
    visit,
    end,
    follow: () => {
      if (destination) visit(destination, !fromGate);
    },
    jump,
    locate,
    travel,
    closeMap: () => (overview = false),
    stick: (a, b) => (stick = [a, b]),
    dispose() {
      cancelAnimationFrame(raf);
      abort.abort();
      const trash = new Set();
      scene.traverse((o) => {
        if (o.isInstancedMesh || o.isLight) trash.add(o);
        trash.add(o.geometry);
        trash.add(o.material);
        trash.add(o.material?.map);
      });
      trash.forEach((o) => o?.dispose?.());
      gl.dispose();
    },
  };
}
