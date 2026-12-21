import { pavement } from './pavement';
import * as T from 'three';
import type { Mini } from './engine';
import { bicycle } from './bicycle';
import { roads, places, gap, towards, clearPath, type Point } from './routes';
import { tourUI, sounds } from './tourUI';

function obstacles(m: Mini) {
  const cells = new Map<string, ((x: number, y: number) => boolean)[]>();
  const key = (x: number, y: number) => Math.floor(x / 25) + ':' + Math.floor(y / 25);
  function add(x: number, y: number, test: (x: number, y: number) => boolean) {
    const k = key(x, y);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push(test);
  }
  for (const [x, y] of m.data.trees) {
    const test = (a: number, b: number) => (a - x) ** 2 + (b - y) ** 2 < 0.65 ** 2;
    for (const i of [-1, 1]) for (const j of [-1, 1]) add(x + i, y + j, test);
  }
  for (const { r } of m.data.buildings) {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (let i = 0; i < r.length; i += 2) {
      x0 = Math.min(x0, r[i]);
      x1 = Math.max(x1, r[i]);
      y0 = Math.min(y0, r[i + 1]);
      y1 = Math.max(y1, r[i + 1]);
    }
    const test = (x: number, y: number) => {
      let inside = false;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        if (r[i + 1] > y !== r[j + 1] > y && x < r[i] + ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]))
          inside = !inside;
      }
      return inside;
    };
    for (let x = x0; x <= x1 + 25; x += 25) for (let y = y0; y <= y1 + 25; y += 25) add(x, y, test);
  }
  return (p: Point) => cells.get(key(p.x, p.y))?.some((fn) => fn(p.x, p.y)) ?? false;
}
export function startTour(m: Mini, done: () => void) {
  const net = roads(m),
    solid = obstacles(m),
    bike = bicycle(),
    camera = new T.PerspectiveCamera(57, 1, 0.075, 950);
  const world = new T.Group(),
    ui = tourUI(),
    audio = sounds(),
    control = new AbortController(),
    signal = control.signal;
  const keys = new Set<string>(),
    canvas = m.renderer.domElement,
    originalFog = m.scene.fog;
  const spawn =
    net.active.filter((s) => s.width >= 3).sort((a, b) => gap(a.a, net.start) - gap(b.a, net.start))[0]?.a ?? net.start;
  const pos: Point = { x: spawn.x, y: spawn.y };
  const surface = pavement(m, net.active);
  world.add(surface);
  const initial = towards(pos, net.route(pos, net.destinations[1].stop)[1] || net.start.links[0]);
  let facing = initial,
    yaw = initial,
    speed = 0,
    distance = 0,
    elapsed = 0,
    orbit = 0,
    drag: number | undefined,
    first = false,
    expanded = false,
    muted = true,
    auto = false,
    stop = 0;
  let path: Point[] = [],
    target = -1,
    lastDraw = -1,
    toastUntil = 0,
    snap = true;
  const light = new T.SpotLight(0xffedbd, 55, 25, 0.48, 0.5);
  world.add(bike.root, light, light.target);
  m.scene.add(world);
  const shade = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({ color: 0x18273a, transparent: true, opacity: 0.27, depthWrite: false }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(1.12, 0.39, 1);
  bike.root.add(shade);
  const fog = new T.Fog(0xbddcf1, 95, 510);
  m.scene.fog = fog;
  m.controls.enabled = false;
  const arrow = new T.Mesh(new T.ConeGeometry(0.32, 0.85, 3), new T.MeshBasicMaterial({ color: 0xffc243 }));
  world.add(arrow);
  const get = ui.get;
  net.destinations.forEach((p, i) => ui.select.add(new Option(p.name, String(i))));
  function toast(msg: string) {
    get('notice').textContent = msg;
    toastUntil = elapsed + 2.5;
  }
  let paused = false,
    pace = 1,
    aerial = 0,
    finished = false;
  const sky = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 8000);
  sky.up.set(0, 0, -1);
  const overlay = get('locator') as HTMLCanvasElement,
    pen = overlay.getContext('2d')!;
  const xs = m.data.pu.filter((_, i) => i % 2 === 0),
    ys = m.data.pu.filter((_, i) => i % 2 === 1);
  const west = Math.min(...xs),
    east = Math.max(...xs),
    north = Math.max(...ys),
    south = Math.min(...ys);
  function view(mode: number) {
    aerial = mode;
    overlay.hidden = !mode;
    snap = true;
    get('above').setAttribute('aria-pressed', String(mode === 1));
    get('whole').setAttribute('aria-pressed', String(mode === 2));
    get('above').textContent = mode === 1 ? 'Back to bike' : 'Overhead';
    get('whole').textContent = mode === 2 ? 'Back to bike' : 'Campus';
    if (expanded) toggleMap();
  }
  get('above').onclick = () => view(aerial === 1 ? 0 : 1);
  get('whole').onclick = () => view(aerial === 2 ? 0 : 2);
  function drawAbove() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      full = aerial === 2;
    const cx = full ? (west + east) / 2 : pos.x,
      cy = full ? (north + south) / 2 : pos.y;
    const scale = full ? Math.min((w * 0.91) / (east - west), (h * 0.69) / (north - south)) : Math.min(w, h) / 185;
    sky.left = -w / scale / 2;
    sky.right = -sky.left;
    sky.top = h / scale / 2;
    sky.bottom = -sky.top;
    sky.position.copy(m.w(cx, cy, 3900));
    sky.lookAt(m.w(cx, cy, 0));
    sky.updateProjectionMatrix();
    m.scene.fog = null;
    m.renderer.render(m.scene, sky);
    m.scene.fog = fog;
    const ratio = Math.min(2, devicePixelRatio);
    if (overlay.width !== Math.round(w * ratio) || overlay.height !== Math.round(h * ratio)) {
      overlay.width = Math.round(w * ratio);
      overlay.height = Math.round(h * ratio);
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, w, h);
    const X = (p: Point) => w / 2 + (p.x - cx) * scale,
      Y = (p: Point) => h / 2 - (p.y - cy) * scale;
    const x = X(pos),
      y = Y(pos);
    pen.beginPath();
    pen.moveTo(x, y);
    for (const p of path) pen.lineTo(X(p), Y(p));
    pen.lineJoin = 'round';
    pen.lineWidth = 6;
    pen.strokeStyle = '#ffffffbc';
    pen.stroke();
    pen.lineWidth = 3;
    pen.strokeStyle = '#007e72';
    pen.stroke();
    pen.save();
    pen.translate(x, y);
    pen.rotate(-facing);
    pen.fillStyle = '#1061d5';
    pen.strokeStyle = 'white';
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(18, 0);
    pen.lineTo(-11, -10);
    pen.lineTo(-6, 0);
    pen.lineTo(-11, 10);
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.restore();
    pen.fillStyle = '#092c35';
    pen.beginPath();
    pen.roundRect(x - 40, y - 46, 80, 22, 10);
    pen.fill();
    pen.textAlign = 'center';
    pen.fillStyle = 'white';
    pen.font = 'bold 11px system-ui';
    pen.fillText('You are here', x, y - 31);
  }
  function playback() {
    get('mode').textContent = auto ? (paused ? '▶ Resume' : 'Ⅱ Pause') : finished ? '▶ Replay' : '▶ Play tour';
    get('pace').hidden = !auto;
    get('pace').textContent = pace + '×';
  }
  get('pace').onclick = () => {
    pace = pace === 4 ? 1 : pace * 2;
    playback();
  };
  function select(i: number, guided = false) {
    auto = guided;
    target = i;
    ui.select.value = i < 0 ? '' : String(i);
    paused = false;
    playback();
    lastDraw = -1;
    path = i < 0 ? [] : clearPath(net.route(pos, net.destinations[i].stop), solid, net.onRoad);
    if (i >= 0 && !path.length) {
      toast('No connected route');
      select(-1);
    }
  }
  function reset() {
    finished = false;
    pos.x = spawn.x;
    pos.y = spawn.y;
    facing = yaw = initial;
    speed = distance = elapsed = orbit = 0;
    lastDraw = -1;
    snap = true;
    keys.clear();
    select(-1);
    toast('Play tour for an automatic ride');
  }
  function toggleMap() {
    expanded = !expanded;
    const side = expanded ? 'min(74vw,65vh)' : '';
    Object.assign(get('radar').style, {
      position: expanded ? 'fixed' : '',
      left: expanded ? '50%' : '',
      top: expanded ? '50%' : '',
      transform: expanded ? 'translate(-50%,-50%)' : '',
      width: side,
      height: side,
      zIndex: '9',
    });
  }
  function sound(on: boolean) {
    muted = !on;
    if (on) audio.enable();
    else audio.close();
    get('sound').textContent = on ? 'Sound on' : 'Sound off';
  }
  function ring() {
    if (muted) sound(true);
    audio.bell();
  }
  function exit() {
    control.abort();
    m.tourFrame = undefined;
    m.scene.fog = originalFog;
    m.controls.enabled = true;
    m.scene.remove(world);
    surface.material.map?.dispose();
    world.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    ui.el.remove();
    audio.close();
    done();
  }
  get('leave').onclick = exit;
  get('reset').onclick = reset;
  get('radar').onclick = toggleMap;
  get('bell').onclick = ring;
  get('sound').onclick = () => sound(muted);
  const switchCam = () => {
    if (aerial) {
      view(0);
      return;
    }
    first = !first;
    snap = true;
    orbit = 0;
  };
  get('camera').onclick = switchCam;
  get('full').onclick = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => toast('Fullscreen unavailable'));
  };
  ui.select.onchange = () => {
    select(ui.select.value === '' ? -1 : Number(ui.select.value));
    ui.select.blur();
  };
  get('mode').onclick = () => {
    if (auto) {
      paused = !paused;
      playback();
      lastDraw = -1;
      return;
    }
    if (finished) view(0);
    // Start from the same connected road for every complete circuit.
    reset();
    stop = 1;
    select(stop, true);
    toast('Automatic tour · ' + net.destinations.length + ' stops');
  };
  function press(k: string) {
    if (auto && ['a', 'd', 'w', 's', ' '].includes(k)) select(target);
    keys.add(k);
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target === ui.select) return;
      const k = e.key.toLowerCase().replace('arrow', '');
      if (k === 'escape') {
        exit();
        return;
      }
      const code = ({ up: 'w', down: 's', left: 'a', right: 'd' } as Record<string, string>)[k] || k;
      if (!['w', 'a', 's', 'd', ' ', 'shift', 'c', 'b', 'r', 'm'].includes(code)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (code === 'c') switchCam();
      if (code === 'm') toggleMap();
      if (code === 'b') ring();
      if (code === 'r') reset();
      press(code);
    },
    { signal },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      const k = e.key.toLowerCase();
      keys.delete(({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' } as Record<string, string>)[k] || k);
    },
    { signal },
  );
  window.addEventListener(
    'blur',
    () => {
      keys.clear();
      drag = undefined;
    },
    { signal },
  );
  ui.el.querySelectorAll<HTMLButtonElement>('[data-key]').forEach((b) => {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      press(b.dataset.key!);
    };
    b.onlostpointercapture = () => keys.delete(b.dataset.key!);
  });
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      canvas.setPointerCapture(e.pointerId);
      drag = e.clientX;
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (drag !== undefined) {
        orbit += (e.clientX - drag) * 0.008;
        drag = e.clientX;
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      drag = undefined;
    },
    { signal },
  );
  function hud() {
    const { c } = ui;
    c.fillStyle = '#dee9cd';
    c.fillRect(0, 0, 320, 320);
    c.save();
    c.translate(160, 160);
    c.rotate(yaw - Math.PI / 2);
    const zoom = expanded ? 0.235 : 1.55;
    c.scale(zoom, zoom);
    c.translate(-pos.x, pos.y);
    c.lineCap = 'round';
    c.beginPath();
    const range = 235 / zoom;
    for (const { a, b } of net.active) {
      if (
        Math.min(a.x, b.x) > pos.x + range ||
        Math.max(a.x, b.x) < pos.x - range ||
        Math.min(a.y, b.y) > pos.y + range ||
        Math.max(a.y, b.y) < pos.y - range
      )
        continue;
      c.moveTo(a.x, -a.y);
      c.lineTo(b.x, -b.y);
    }
    c.strokeStyle = '#99aaa4';
    c.lineWidth = 8 / zoom;
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5 / zoom;
    c.stroke();
    c.beginPath();
    c.moveTo(pos.x, -pos.y);
    for (const a of path) c.lineTo(a.x, -a.y);
    c.lineWidth = 6 / zoom;
    c.strokeStyle = '#008d81';
    c.stroke();
    for (const p of places) {
      c.beginPath();
      c.arc(p.x, -p.y, 6 / zoom, 0, 2 * Math.PI);
      c.fillStyle = '#cb6c30';
      c.fill();
      if (expanded) {
        c.save();
        c.translate(p.x, -p.y);
        c.rotate(Math.PI / 2 - yaw);
        c.scale(1 / zoom, 1 / zoom);
        c.fillStyle = '#123647';
        c.font = 'bold 10px sans-serif';
        c.fillText(p.name, 7, 3);
        c.restore();
      }
    }
    c.restore();
    c.beginPath();
    c.moveTo(160, 135);
    c.lineTo(176, 179);
    c.lineTo(160, 171);
    c.lineTo(144, 179);
    c.closePath();
    c.fillStyle = '#132f43';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = 'white';
    c.stroke();
    const here = places.reduce((a, b) => (gap(pos, a) < gap(pos, b) ? a : b));
    const near = gap(pos, here);
    ui.title.textContent = target >= 0 ? net.destinations[target].name : near < 210 ? here.name : 'Campus roads';
    const remaining = path.reduce((s, q, i) => s + gap(q, path[i - 1] || pos), 0);
    ui.subtitle.textContent = path.length
      ? (auto ? 'Stop ' + (stop || net.destinations.length) + '/' + net.destinations.length + ' · ' : '') +
        Math.round(remaining) +
        ' m to road stop'
      : near < 210
        ? Math.round(near) + ' m away · Free ride'
        : 'Free ride';
    get('speed').textContent = paused ? 'Paused' : (speed * 3.6).toFixed(1) + ' km/h';
    get('distance').textContent =
      Math.floor(distance) + ' m  ·  ' + Math.floor(elapsed / 60) + ':' + String(Math.floor(elapsed % 60)).padStart(2, '0');
    if (elapsed > toastUntil) get('notice').textContent = '';
  }
  reset();
  m.tourFrame = (dt) => {
    if (auto && paused) dt = 0;
    else if (auto) dt *= pace;
    elapsed += dt;
    const turn = Number(keys.has('a')) - Number(keys.has('d'));
    while (path.length && gap(pos, path[0]) < (auto ? 0.06 : 4)) path.shift();
    if (!path.length && target >= 0) {
      const p = net.destinations[target];
      toast(p.name + ' · ' + Math.round(gap(pos, p)) + ' m from here');
      speed = 0;
      if (auto && stop !== 0) {
        stop = (stop + 1) % net.destinations.length;
        select(stop, true);
      } else {
        finished = auto;
        select(-1);
        if (finished) {
          view(2);
          toast('Tour complete · ' + (distance / 1000).toFixed(1) + ' km');
        }
      }
    }
    const brake = keys.has('s') || keys.has(' '),
      pedal = auto || keys.has('w');
    speed = T.MathUtils.clamp(speed + dt * (brake ? -8 : pedal ? 2.8 : -1.3), 0, keys.has('shift') ? 10 : 6.5);
    if (auto && path.length) yaw = towards(pos, path[0]);
    else yaw += turn * dt * (speed < 0.3 ? 1.8 : 1.32);
    const step = auto && path.length ? Math.min(speed * dt, gap(pos, path[0])) : speed * dt;
    facing += Math.atan2(Math.sin(yaw - facing), Math.cos(yaw - facing)) * (1 - Math.exp(-dt * 9));
    const next = { x: pos.x + step * Math.cos(yaw), y: pos.y + step * Math.sin(yaw) };
    if (step > 0) {
      if (!net.onRoad(next) || solid(next)) {
        speed = 0;
        if (auto) select(-1);
        toast('Road edge · turn or reset');
      } else {
        Object.assign(pos, next);
        distance += step;
      }
    }
    const h = m.H(pos.x, pos.y) + 0.16,
      root = bike.root;
    root.position.copy(m.w(pos.x, pos.y, h));
    root.rotation.set(-turn * speed * 0.018, facing, 0, 'YXZ');
    bike.animate(speed ? step : 0, turn, pedal);
    root.visible = aerial !== 0 || !first;
    if (drag === undefined) orbit *= Math.exp(-dt * 3);
    const angle = facing + orbit,
      dx = Math.cos(angle),
      dy = Math.sin(angle);
    let back = first ? 0 : 5.3;
    for (let i = 0.45; i < back; i += 0.32)
      if (solid({ x: pos.x - i * dx, y: pos.y - i * dy })) {
        back = i - 0.25;
        break;
      }
    const aim = m.w(pos.x + dx * 4, pos.y + dy * 4, h + (first ? 1.65 : 1.12));
    const eye = m.w(pos.x - back * dx, pos.y - back * dy, h + (first ? 1.82 : 2.48));
    camera.position.lerp(eye, snap || first ? 1 : 1 - Math.exp(-dt * 10));
    snap = false;
    camera.lookAt(aim);
    camera.aspect = canvas.width / canvas.height;
    camera.updateProjectionMatrix();
    arrow.visible = !!path.length;
    if (path.length) {
      const a = path.find((v) => gap(v, pos) > 5) || path[path.length - 1],
        heading = towards(pos, a);
      arrow.position.copy(m.w(a.x, a.y, m.H(a.x, a.y) + 0.55));
      arrow.rotation.set(0, heading, -Math.PI / 2, 'YXZ');
    }
    light.visible = m.night > 0.3;
    light.position.copy(root.position).y += 1;
    light.target.position.copy(aim).y -= 1.7;
    fog.color.set(0xbddcf1).lerp(new T.Color(0x101e36), m.night);
    if (!muted) audio.update(paused ? 0 : speed);
    if (elapsed - lastDraw > (auto ? pace : 1) * 0.1) {
      lastDraw = elapsed;
      hud();
    }
    if (aerial) drawAbove();
    else m.renderer.render(m.scene, camera);
  };
  return exit;
}
