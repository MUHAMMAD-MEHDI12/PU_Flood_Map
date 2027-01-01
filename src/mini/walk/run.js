import {gateOffset} from '../survey';
import directory from './directory.json';
import { classroomAt, teaching } from './teaching';
import { views } from '../landmarks';
import * as T from 'three';
import { campus, bearing, local, grid, contains } from './ground';
import { inside, roomAt, stops } from './places';
import { labAt } from './lab';
import { door, scanCard, library } from './library';
import { life } from './life';
import { weather } from './weather';
import { walkCamera, wrap } from './camera';
import { route } from './navigation';

const clamp = T.MathUtils.clamp;
export function run(mini, canvas, map, marker, sync, leave, startCycling, sound) {
  const low = mini.options.lowPower,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(59, 1, 0.18, Math.hypot(2 * mini.cx, 2 * mini.cz) + 100);
  const camera = walkCamera(mini, canvas, cam, marker);
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.06;
  gl.shadowMap.enabled = !low;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false;
  const world = campus(scene, mini.data, low, mini.clearance),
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
    ride = startCycling ? 'cycle' : false,
    distanceRidden = 0,
    bank = 0,
    speedKmh = 0,
    view = 0,
    rain = false,
    paused = false;
  let overview = false;
  // Hold a fixed movement frame for each continuous gesture. Feeding the
  // following camera's yaw back into strafe input would turn it into a circle.
  let inputYaw = null,
    follow = false,
    heading = 0;
  const pointers = new Map();
  let pinch = 0;
  let stick = [0, 0],
    path = [],
    drag = null,
    tap = null,
    time = 0,
    last = 0,
    frame = 0,
    raf = 0,
    prev = '',
    sharpest = Math.min(devicePixelRatio, low ? 2 : 2), // Sharp by default, eased only if the device is slow.
    quality = Math.min(sharpest, low ? 1.75 : 2),
    side = 1;
  let n = 0,
    elapsed = 0,
    steeringForward = false;
  let lastScan = '',
    soft = false;
  let framing = null,
    selected = null;
  const mapped = directory.map((item) => ({
    ...item,
    center: local(...item.point),
    ring:
      item.outline &&
      Array.from({ length: item.outline.length / 2 }, (_, i) =>
        local(item.outline[i * 2], item.outline[i * 2 + 1]),
      ),
  }));
  function active() {
    if (!selected) return '';
    if (
      Math.hypot(x - selected.at[0], z - selected.at[1]) < 11 ||
      Math.hypot(x - selected.center[0], z - selected.center[1]) < 18
    )
      return selected.landmark || selected.name;
    selected = null;
    return '';
  }
  const lookouts = views.map(([name, e, n, u, v]) => [name, ...local(e, n), ...local(u, v)]);
  // Prioritise the nearest entrance when several lookouts share a forecourt.
  function nearby() {
    let nearest = '',
      best = 29;
    for (const [name, a, b, u, v] of lookouts) {
      if (name === 'Gate 1 · Inside' && z >= gateOffset) continue;
      const entrance = Math.hypot(x - u, z - v),
        spawn = Math.hypot(x - a, z - b);
      const d = spawn < 6 ? spawn : entrance;
      if (d < best) {
        nearest = name;
        best = d;
      }
    }
    return nearest;
  }
  const area = () =>
    roomAt(x, z)?.name ||
    active() ||
    (world.extras.sacred(x, z) && 'Jamia Masjid · shoes off') ||
    (world.level(x,z)?.bridge || (world.level(x, z) ? 'PU underpass' : nearby())) ||
    stops.find(([, a, b]) => Math.hypot(x - a, z - b) < 21)?.[0] ||
    (Math.hypot(x, z) < 29 ? 'Gate 1' : 'Campus paths');

  function info() {
    const location = area(),
      school = teaching.find((r) => r.name === location);
    const state = {
      bridge:world.level(x,z)?.bridge,
      academic: !!school,
      dining: location === 'Main Cafeteria',
      section: school && inside(x, z) ? (school.uv(x, z)[0] > 5.48 ? 'Office' : 'Classroom') : '',
      ride,
      speedKmh,
      view,
      rain,
      paused,
      area: location,
      room: inside(x, z),
      scan: lastScan,
      high: camera.high,
      full: camera.full,
      closest: view === 1 || camera.closest,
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
    gl.setPixelRatio(Math.min(quality, Math.sqrt((low ? 2600000 : 4200000) / (w * h))));
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = cam.aspect < 1 ? 76 : 59;
    cam.updateProjectionMatrix();
    camera.resize();
  }
  function clear() {
    keys.clear();
    pointers.clear();
    pinch = 0;
    tap = null;
    inputYaw = null;
    follow = false;
    stick = [0, 0];
    drag = null;
    vx = vz = bank = speedKmh = 0;
    path = [];
  }
  function jump(i) {
    selected = null;
    clear();
    framing = null;
    [x, z, yaw] = stops[i].slice(1);
    world.surface();
    heading = face = yaw;
    pitch = i === 0 ? (cam.aspect < 1 ? 0.07 : 0.077) : 0.13;
    view = 0;
    camera.reset();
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
  function travel(u, v, focus) {
    const [a, b] = local(u * mini.cx * 2, -v * mini.cz * 2);
    world.surface();
    if (!contains(world.boundary, a, b)) return false;
    world.stream(a, b);
    // A point inside a building or on water snaps to a nearby open spot.
    for (let radius = 0; radius <= 55; radius += 2) {
      for (let j = 0; j < 20; j++) {
        const X = a + radius * Math.cos(j * 0.31416),
          Z = b + radius * Math.sin(j * 0.31416);
        if (world.blocked(X, Z)) continue;
        clear(); // Drop the previous lane heading and momentum after a map jump.
        selected = null;
        x = X;
        z = Z;
        world.follow(x, z);
        // On portrait displays keep the name on the rightmost blue bay in frame.
        const target =
          focus?.[0] === 'Faisal Auditorium' && cam.aspect < 1 ? local(5037.57, -1001.04) : focus?.slice(3);
        heading = face = yaw = target ? Math.atan2(x - target[0], z - target[1]) : 0;
        framing = ['Education & Research', 'Examination Centre', 'University bus'].includes(focus?.[0])
          ? [x, z, focus[0] === 'Education & Research' ? 0.51 : 1.17]
          : null;
        view = 0;
        camera.reset();
        pitch = !focus
          ? 0.16
          : focus[0].includes('underpass')
            ? 0.13
            : focus[0] === 'Undergraduate Studies'
              ? -0.066
              : focus[0] === 'Examination Centre'
                ? -0.07
                : focus[0] === 'University bus'
                  ? 0.09
                  : focus[0] === 'CHEP'
                    ? -0.035
                    : focus[0] === 'Jamia Masjid'
                      ? -0.125
                      : ['Faisal Auditorium', 'Education & Research'].includes(focus[0])
                        ? -0.041
                        : 0.038;
        if (focus?.[0] === 'PU Main Library') {
          pitch=-.104;
          framing=[x,z,1.18,19,21];
        } else if (focus?.[0] === 'Gate 1 · Inside') {
          pitch = -0.136;
          framing = [x, z, 1.36, 19, 22];
        } else if (/Hall (3|4|7|8|9|11)$/.test(focus?.[0])) {
          pitch = -0.084;
          framing = [x, z, 1.03, 11.2, 5.8];
        } else if (focus?.[0] === 'Hostel Gate · Halls 4 & 8') {
          pitch = 0.006;
          framing = [x, z, 1.02, 17, 10.5];
        } else if (['Institute of Botany', 'Institute of Zoology', 'History', 'Political Science',
          'Skill Development Centre', 'Center for Civility & Integrity Development (CCID)', 'Confucius Institute'].includes(focus?.[0])) {
          const narrow = focus[0] === 'Institute of Zoology';
          pitch = narrow ? -0.27 : -0.103;
          framing = [x, z, narrow ? 1.82 : 1.14, narrow ? 5 : 12.8, narrow ? 3 : 11];
        } else if (focus?.[0] === 'PU Health Centre' || focus?.[0] === 'Masjid Near Faisal Auditorium') {
          pitch = -0.086;
          framing = [x, z, 1.03, 12.2, 10];
        }
        overview = false;
        info();
        return true;
      }
    }
    world.stream(x, z);
    return false;
  }
  function visit(i) {
    const [, e, n] = views[i];
    return travel(e / (mini.cx * 2), -n / (mini.cz * 2), lookouts[i]);
  }
  function visitMapped(item) {
    const i = views.findIndex(([name]) => item.landmark === name);
    const target = mapped[directory.indexOf(item)];
    const [e, n] = item.view;
    const ok =
      i >= 0
        ? visit(i)
        : travel(e / (2 * mini.cx), -n / (2 * mini.cz), [
            item.name,
            ...local(e, n),
            ...local(...(item.post || item.point)),
          ]);
    if (ok) {
      if(item.bridge){
        ride=false;
        world.board(x,z);
        pitch=.21;
        framing=null;
      }
      if (item.group === 'Mosques' && i < 0) {
        pitch = -0.068;
        framing = [x, z, 1.14];
      }
      selected = { ...target, at: [x, z] };
      info();
    }
    return ok;
  }
  // Quick access and physical doors use identical coordinates.
  function visitRoom(which) {
    if (overview || paused) return;
    const name = area(),
      school = teaching.find((r) => r.name === name);
    if (which === 'Outside') {
      const i = views.findIndex(([label]) => label === name);
      if (i >= 0) {
        clear();
        visit(i);
      }
      return;
    }
    if (!school && name !== 'Main Cafeteria') return;
    clear();
    framing = null;
    if (school) {
      [x, z] = which === 'Office' ? school.point(6.72, -2.4) : school.point(-0.37, -0.95);
      yaw = school.angle - (which === 'Office' ? 0.245 : 0);
    } else {
      x = -394.8;
      z = -237.5;
      yaw = Math.PI / 2 - 0.78;
    }
    face = heading = yaw;
    pitch = which === 'Dining hall' ? 0.097 : which === 'Classroom' ? 0.092 : 0.063;
    view = 1;
    ride = false;
    camera.reset();
    world.stream(x, z);
    info();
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
      if (!inside(x, z)) {
        if (k === 'KeyB') ride = ride === 'cycle' ? false : 'cycle';
        if (k === 'KeyT') ride = ride === 'scooter' ? false : 'scooter';
        if (k === 'KeyF') ride = false;
      }
      if (k === 'KeyE') scanCard();
      if (k === 'KeyV') {
        view = camera.high ? 0 : (view + 1) % 3;
        camera.reset();
      }
      if (k === 'Equal' || k === 'NumpadAdd') zoomBy(-1);
      if (k === 'Minus' || k === 'NumpadSubtract') zoomBy(1);
      if (k === 'Digit0' || k === 'Numpad0') {
        if (view === 1) view = 0;
        camera.fit();
      }
      if (k === 'KeyR') rain = !rain;
    }
    info();
  }
  on(window, 'keydown', (e) => {
    if (overview) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return;
    if (
      !/^(Key[WASDVRBPTFE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Escape|Space|Equal|Minus|Digit0|Numpad(Add|Subtract|0))$/.test(
        e.code,
      )
    )
      return;
    e.preventDefault();
    keys.add(e.code);
    if (!e.repeat) action(e.code);
  });
  on(window, 'keyup', (e) => keys.delete(e.code));
  on(window, 'blur', clear);
  on(document, 'visibilitychange', () => {
    clear();
    last = performance.now();
  });
  on(window, 'resize', resize);
  function zoomBy(by) {
    if (paused || overview) return;
    if (view === 1) {
      if (by < 0) return;
      view = 0;
    }
    camera.change(by);
  }
  function distance() {
    const [a, b] = pointers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  on(canvas, 'pointerdown', (e) => {
    if (paused || overview) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size > 1) {
      pinch = distance();
      drag = tap = null;
    } else drag = { x: e.clientX, y: e.clientY, d: 0 };
  });
  on(canvas, 'pointermove', (e) => {
    if (!pointers.has(e.pointerId) || paused) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2) {
      const next = distance();
      zoomBy(4 * Math.log(pinch / next));
      pinch = next;
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    follow = false;
    yaw -= dx * 0.005;
    if (inputYaw !== null) inputYaw -= dx * 0.005;
    pitch = clamp(pitch + dy * 0.004, -0.41, 1.03);
    drag = { x: e.clientX, y: e.clientY, d: drag.d + Math.abs(dx) + Math.abs(dy) };
  });
  on(canvas, 'pointerup', (e) => {
    if (!pointers.delete(e.pointerId)) return;
    const click = drag && drag.d < 9;
    drag = null;
    if (!click || paused) return;
    if (tap && performance.now() - tap.at < 410 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 32) {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      plane.constant = -0.08 - (world.level(x, z)?.floor ?? 0);
      const pt = camera.groundPoint(
        { x: (2 * (e.clientX - left)) / width - 1, y: 1 - (2 * (e.clientY - top)) / height },
        ray,
        plane,
      );
      if (pt) {
        const k = Math.min(1, 120 / Math.hypot(pt[0] - x, pt[1] - z));
        path = route(x, z, x + k * (pt[0] - x), z + k * (pt[1] - z), world.blocked);
        if (path.length) {
          const [u, v] = path[path.length - 1];
          cursor.position.set(u, 0.133 + (world.level(u, v)?.floor ?? 0), v);
        }
      }
      tap = null;
    } else tap = { x: e.clientX, y: e.clientY, at: performance.now() };
  });
  on(canvas, 'lostpointercapture', (e) => {
    if (pointers.delete(e.pointerId)) drag = tap = null;
  });
  on(canvas, 'wheel', (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? 450 : 1;
    zoomBy(clamp(e.deltaY * unit * (e.ctrlKey ? 0.035 : 0.006), -2, 2));
  });
  const ctx = map.getContext('2d');
  function miniMap() {
    const g = ctx,
      w = 152,
      scale = w / 73;
    g.setTransform(map.width / 304, 0, 0, map.width / 304, 0, 0);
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
    for (const b of world.passage.bridges) {
      g.beginPath();
      for(const p of b.points)g.lineTo(p.x,p.z);
      g.strokeStyle='#193c43';g.lineWidth=5;g.stroke();
      g.strokeStyle='#ffd472';g.lineWidth=3;g.stroke();
    }
    for (const d of mapped) {
      const [u, v] = d.center;
      if (Math.abs(u - x) > 103 || Math.abs(v - z) > 103) continue;
      const chosen = d.name === selected?.name;
      if (d.ring && chosen) poly(d.ring, '#ffc95f');
      if (!chosen && !d.post) continue;
      g.beginPath();
      g.arc(u, v, chosen ? 4.5 : 3.3, 0, Math.PI * 2);
      g.fillStyle = chosen ? '#e06318' : '#087572';
      g.strokeStyle = 'white';
      g.lineWidth = 1.3;
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#1a4569';
    g.fillRect(-9, gateOffset-1, 18, 2);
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
  // One small step that slides along walls at any angle, goes round posts and
  // kerb ends, and frees a visitor who has ended up inside something.
  function advance(dx, dz) {
    const free = (a, b) => !world.blocked(a, b);
    if (free(x + dx, z + dz)) { x += dx; z += dz; return; }
    if (!free(x, z)) {
      for (let r = 0.3; r < 6; r += 0.3) for (let j = 0; j < 16; j++) {
        const a = x + r * Math.cos(j * 0.3927), b = z + r * Math.sin(j * 0.3927);
        if (free(a, b)) { x = a; z = b; return; }
      }
    }
    const l = Math.hypot(dx, dz) || 1, u = dx / l, v = dz / l;
    for (const a of [0.3, 0.6, 0.9, 1.2]) for (const s of [side, -side]) {
      const c = Math.cos(a), q = Math.sin(a) * s, p = (u * c - v * q) * l * c, r = (v * c + u * q) * l * c;
      if (free(x + p, z + r)) { x += p; z += r; side = s; return; }
    }
    for (const o of [0.35, 0.7, 1.1]) for (const s of [side, -side])
      if (free(x - v * o * s + u * 0.4, z + u * o * s + v * 0.4) && free(x - v * l * s, z + u * l * s)) { x -= v * l * s; z += u * l * s; side = s; return; }
  }
  function tick(stamp) {
    raf = requestAnimationFrame(tick);
    const delta = Math.max(0, (stamp - last) / 1000),
      dt = Math.min(0.2, delta); // Slow phones still cover the right distance.
    last = stamp;
    if (document.hidden || overview) return;
    if (paused && frame > 0) {
      sound?.hush();
      return;
    }
    frame++;
    time += dt;
    if (delta < 0.32) {
      n++;
      elapsed += delta;
    }
    if (n === 50 || elapsed > 3) {
      if (elapsed / n > 0.04 && quality > 1) {
        sharpest = quality = Math.max(1, quality * 0.86);
        resize();
      } else if (elapsed / n < 0.02 && quality < sharpest) {
        quality = Math.min(sharpest, quality * 1.12);
        resize();
      }
      n = elapsed = 0;
    }
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') - stick[1],
      r = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + stick[0];
    const moving = Math.hypot(f, r) > 0.07;
    const forward = f > 0 && Math.abs(r) < 0.03 && !stick[0] && !stick[1];
    if (moving) {
      path = [];
      if (inputYaw === null || (forward && !steeringForward)) inputYaw = follow ? heading : yaw;
    } else inputYaw = null;
    steeringForward = forward;
    // A bicycle steers around its heading. Walking retains camera-relative strafing.
    const cycling = ride === 'cycle';
    const basis = inputYaw ?? yaw;
    let u = moving ? Math.cos(basis) * r - Math.sin(basis) * f : 0,
      v = moving ? -Math.sin(basis) * r - Math.cos(basis) * f : 0;
    // A joystick pushed right out counts as Shift, so touch screens get full speed.
    const push = Math.hypot(...stick), fast = down('ShiftLeft', 'ShiftRight') || push > 0.86;
    let speed = cycling ? (fast ? 12.5 : 7.6) : ride ? (fast ? 14.5 : 8.2) : fast ? 4.65 : 1.85;
    if (cycling && moving) {
      const steer = clamp(r, -1, 1);
      const turn = steer * dt * (2.45 - Math.min(1.2, Math.hypot(vx, vz) * 0.145));
      face -= turn;
      heading = face;
      follow = true;
      // Steering with the stick should not rob the bicycle of its speed.
      const thrust = push && f > -0.25 ? Math.min(1, push) * (1 - 0.3 * Math.abs(steer)) : clamp(f, -0.34, 1);
      u = -Math.sin(face) * thrust;
      v = -Math.cos(face) * thrust;
    }
    const lean = cycling && moving ? -clamp(r, -1, 1) * Math.min(0.215, Math.hypot(vx, vz) * 0.037) : 0;
    bank += (lean - bank) * (1 - Math.exp(-dt * 7));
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
      ease = 1 - Math.exp(-dt * (cycling ? (moving ? 5 : 3.8) : ride ? 9 : 15));
    vx += (u * mult - vx) * ease;
    vz += (v * mult - vz) * ease;
    const vel = Math.hypot(vx, vz);
    let travelled = 0;
    if (vel > 0.092) {
      const steps = Math.ceil((dt * vel) / 0.16);
      const oldX = x,
        oldZ = z;
      for (let j = 0; j < steps; j++) {
        world.follow(x, z);
        advance((vx * dt) / steps, (vz * dt) / steps);
      }
      travelled = Math.hypot(oldX - x, oldZ - z);
      if (travelled < 0.0001) {
        path = [];
        vx = vz = 0;
      } else {
        const went = Math.atan2(oldX - x, oldZ - z);
        if (!cycling || path.length) heading = went;
        // A bicycle brushing a wall turns along it instead of pushing at it.
        else if (f > 0 && travelled < vel * dt * 0.97) heading = face += wrap(went - face) * Math.min(1, dt * 4);
        if ((moving || path.length) && !drag) follow = true;
        if (cycling) distanceRidden += travelled * (f < 0 && !path.length ? -1 : 1);
        phase += Math.min(dt * 15, (travelled * Math.PI) / 0.64);
      }
    }
    // Nobody rides into the court of the mosque.
    if (ride && world.extras.sacred(x, z)) { ride = false; vx = vz = 0; info(); }
    const actualSpeed = travelled / Math.max(dt, 0.0001);
    speedKmh = Math.round(actualSpeed * 3.6);
    face += wrap(heading - face) * (1 - Math.exp(-dt * 15));
    if (follow && !drag) {
      const diff = wrap(heading - yaw);
      const rate = view === 1 ? 12 : ride ? 8 : 6.5;
      const step = clamp(diff * (1 - Math.exp(-rate * dt)), -5 * dt, 5 * dt);
      yaw += Math.abs(diff) < 0.0002 ? diff : step;
    }
    const scan = door(x, z, dt);
    if (scan !== lastScan) {
      lastScan = scan;
      info();
    }
    const zoom = camera.step(dt, yaw);
    const indoor = inside(x, z);
    if (indoor) ride = false;
    world.stream(x, z);
    if (camera.high) {
      camera.render(x, z, face);
      info();
      return;
    }
    // Preserve a little padding on both sides of the bilingual sign,
    // then ease back to the regular follow distance as the visitor leaves.
    const frameWeight =
      framing && view === 0
        ? 1 - T.MathUtils.smoothstep(Math.hypot(x - framing[0], z - framing[1]), 1, 10)
        : 0;
    const normal = view === 2 ? (indoor ? 3 : 13) : indoor ? 3.98 : cam.aspect < 0.72 ? 6.2 : 5.6;
    const span = 2 * cam.aspect * Math.tan(T.MathUtils.degToRad(cam.fov / 2));
    const pullback =
      framing?.[3] && frameWeight && !indoor
        ? clamp(framing[3] / span - framing[4] - normal, 0, 7) * frameWeight
        : 0;
    const base = normal + pullback;
    const lift = T.MathUtils.smoothstep(zoom, 0, 3);
    const d = view === 1 ? 0 : base * (48 / base) ** (zoom / 3);
    const tilt = view === 2 ? (indoor ? 0.47 : 0.88) : pitch;
    const angle = T.MathUtils.lerp(tilt, Math.PI / 2, lift);
    // Frame the gate and the drivetrain together, then ease back behind
    // the cyclist before the checkpoint. Steering always uses the true heading.
    const offset =
      cycling && view === 0
        ? T.MathUtils.smoothstep(z, 4, 16) *
          (1 - T.MathUtils.smoothstep(Math.abs(x), 3, 7)) *
          (1 - T.MathUtils.smoothstep(Math.abs(wrap(yaw)), 0.01, 0.5)) *
          (1 - lift)
        : 0;
    const armYaw = yaw - offset * (cam.aspect < 1 ? 0.185 : 0.38);
    const dx = Math.sin(armYaw) * Math.cos(angle),
      dz = Math.cos(armYaw) * Math.cos(angle);
    const pathLevel = world.level(x, z);
    let range = d;
    for (let s = 0.24; !pathLevel?.bridge && s <= d && angle < 1.12; s += 0.235)
      if (world.blocked(x + dx * s, z + dz * s, true)) {
        range = Math.max(0, s - 0.35);
        break;
      }
    // Keep the wide institute sign above the avatar, tapering the lift on departure.
    const rise = framing && view === 0 ? framing[2] * frameWeight * T.MathUtils.smoothstep(range, 2, 5) : 0;
    const height = view === 1 ? (cycling ? 1.69 : ride ? 1.89 : 1.62) : indoor ? 1.32 : 1.46 + rise;
    cam.position.set(
      x + range * dx,
      clamp(height + range * Math.sin(angle), 0.54, indoor ? (classroomAt(x, z) || labAt(x, z) ? 3.34 : 3.66) : 52),
      z + range * dz,
    );
    if(pathLevel?.bridge && !camera.high) cam.position.y += pathLevel.floor + (view===0 ? .38 : 0);
    else if (pathLevel && !camera.high) {
      const eyeLevel = world.level(cam.position.x, cam.position.z, 6);
      const floor = eyeLevel?.floor ?? 0;
      cam.position.y += floor;
      if (eyeLevel?.covered || pathLevel.covered) {
        cam.position.y = Math.min(-1.72, cam.position.y);
        if (angle > 0.38) {
          const reach = Math.min(range, 2.87 / Math.sin(angle));
          cam.position.set(
            x + reach * dx,
            pathLevel.floor + height + reach * Math.sin(angle) * 0.75,
            z + reach * dz,
          );
        }
      }
    }
    cam.rotation.set(-angle, yaw - offset * (cam.aspect < 1 ? 0.142 : 0.204), 0, 'YXZ');
    actors(
      x,
      z,
      face,
      phase,
      Math.min(1, actualSpeed),
      ride,
      rain,
      time,
      dt,
      range < 0.88,
      cam.position,
      distanceRidden,
      bank,
    );
    sky(x, z, time, dt, rain, world, cam);
    if (sound) {
      if (frame % 12 === 1) soft = !indoor && !world.level(x, z) && !world.paths.some((p) => { const t = clamp((x - p.x) * p.dx + (z - p.z) * p.dz, 0, p.l); return Math.hypot(x - p.x - t * p.dx, z - p.z - t * p.dz) < p.w + 2.2; });
      const hit = world.extras.grounds.sound;
      sound.update({ x, z, yaw, dt, speed: actualSpeed, ride, pedalling: moving || path.length > 0, soft, indoor, crowd: world.heard, ball: hit.k === undefined ? null : { ...hit, d: Math.hypot(hit.u - x, hit.v - z) } });
    }
    gl.shadowMap.needsUpdate = frame % 3 === 1 || vel > 4;
    gl.render(scene, cam);
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
    if (frame % 4 === 1 || dt > 0.044) miniMap();
    info();
  }
  resize();
  jump(0);
  raf = requestAnimationFrame(tick);
  return {
    // Jump to an exact grid position when checking the scene in development.
    ...(import.meta.env.DEV && {
      pose(e, n, u, v, tilt = 0.12, mode = false, angle = 0) {
        clear();
        [x, z] = local(e, n);
        const [a, b] = local(u, v);
        face = heading = yaw = Math.atan2(x - a, z - b);
        pitch = tilt;
        ride = mode;
        view = angle;
        framing = selected = null;
        camera.reset();
        world.surface();
        world.follow(x, z);
        world.stream(x, z);
      },
      scanCard, library, stats: () => ({ x, z, grid: grid(x, z), calls: gl.info.render.calls, triangles: gl.info.render.triangles, frame }),
      world, scene,
    }),
    action,
    visitRoom,
    visitMapped,
    crossBridge(){
      const level=world.level(x,z);
      const crossing=world.passage.bridges.find(b=>b.id===level?.id);
      if(!crossing)return;
      const {points,spans}=crossing;
      let best=Infinity,index=0;
      spans.forEach(({a,dx,dz,len},i)=>{
        const t=clamp((x-a.x)*dx+(z-a.z)*dz,0,len);
        const distance=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
        if(distance<best){best=distance;index=i}
      });
      const towardHostels=Math.hypot(x-points[0].x,z-points[0].z)<Math.hypot(x-points.at(-1).x,z-points.at(-1).z);
      const route=towardHostels?points.slice(index+1):points.slice(0,index+1).reverse();
      clear();
      ride=false;
      path=route.map(p=>[p.x,p.z]);
      const [u,v]=path.at(-1);
      cursor.position.set(u,.15,v);
    },
    zoomBy,
    jump,
    locate,
    travel,
    visit,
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
