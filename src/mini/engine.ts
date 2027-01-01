import { inscription } from './inscription';
import { medianTrees } from './academic';
import { additionalBuildings, allowTree, footprint, gateOffset, clearOfBridge, groundOverlay, footbridges } from './survey';
import { architecture, openView, styleBuilding } from './landmarks';
import { courtyardTrees, fitBuilding, fitRoads, fittedBuildings } from './footprints';
import { addFacadeSigns, clearOfSigns } from './facadeSigns';
import { RoadClearance } from './roadClearance';
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TrafficSim, TYPES, type RoadEdge } from './traffic';
import { Students, Pieces } from './students';

/**
 * PU in miniature: an orthographic, tilted 3D model of the campus built from open
 * data (GEM-15 ground, WorldCover, Overture buildings, OSM roads and canal), by day
 * or by night. Building heights, tree sizes, colours, lights, traffic and birds are
 * display only.
 */

export interface SceneData {
  grid: { nx: number; ny: number; dx: number; texture_scale: number; zmin: number; zrange_cm: number };
  pu: number[];
  buildings: { r: number[]; h: number; c: number; gone?: boolean }[];
  trees: number[][];
  roads: RoadEdge[];
  birds: [number, number][];
  water: number[][];
}

const WALLS = ['#e0d3bc', '#bd7457', '#da9c7d', '#f2dfbe', '#b57962'];
const ROOFS = ['#c6b398', '#ab6448', '#ba8b72', '#d2bb98', '#9c6b51'];
const GREENS = ['#477b41', '#749b47', '#376640', '#82a74e'];
const PINES = ['#2c6e3a', '#356f2e', '#2a5f36'];
/** half road width by OSM class, m (as the street lights use) */
export const HALF = [8, 7, 6, 5, 4, 3, 2.3];


export class Mini {
  readonly clearance: RoadClearance;
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.OrthographicCamera;
  controls: MapControls;
  composer: EffectComposer;
  tiltH: ShaderPass;
  tiltV: ShaderPass;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  /** 0 = day, 1 = night (eases towards `nightTarget`) */
  night = 0;
  nightTarget = 0;
  private nightMats: { m: THREE.Material & { emissiveIntensity?: number; opacity: number }; day: number; night: number; prop: 'emissiveIntensity' | 'opacity' }[] = [];
  private headPools: THREE.InstancedMesh | null = null;
  private waterMat: THREE.ShaderMaterial | null = null;
  data: SceneData;
  heights: Float32Array; // ground metres above the lowest point, per model cell
  cx: number; cz: number;
  clock = new THREE.Timer();
  timeUniform = { value: 0 };
  traffic: TrafficSim | null = null;
  trafficMesh: THREE.InstancedMesh | null = null;
  birdMesh: Pieces | null = null;
  options = { tilt: true, traffic: true, birds: true, students: true, lowPower: false };
  students: Students | null = null;
  private raf = 0;
  private flocks: { x: number; y: number; r: number; phase: number; n: number; alt: number }[] = [];
  onFrame?: () => void;

  private el: HTMLElement;
  constructor(el: HTMLElement, data: SceneData, heightImg: HTMLImageElement, groundTex: THREE.Texture, lowPower: boolean) {
    this.el = el;
    data = { ...data, roads: fitRoads(data.roads) };
    this.clearance = new RoadClearance(data.roads, HALF);
    const trees = data.trees.filter(([x, y, r]) => allowTree(x,y) && clearOfBridge(x,y,r) && this.clearance.clear(x, y) && clearOfSigns(x, y, r) && openView(x, y, r));
    courtyardTrees.forEach(([x, y, r]) => trees.push([x, y, r] as (typeof trees)[number]));
    medianTrees.forEach(([x, y], i) => trees.push([x, y, 4.2 + (i % 3) * .32, 6, 15.7 + (i % 4), i % 3]));
    this.data = { ...data, pu: footprint, buildings: data.buildings.map(fitBuilding).map(styleBuilding).concat(additionalBuildings, fittedBuildings), trees };
    this.options.lowPower = lowPower;
    const { nx, ny, dx } = data.grid;
    this.cx = (nx * dx) / 2;
    this.cz = (ny * dx) / 2;
    // ground heights from height.webp: half resolution, grey = decimetres; spread to every model cell
    const hw = heightImg.naturalWidth, hh = heightImg.naturalHeight;
    const c = document.createElement('canvas');
    c.width = hw; c.height = hh;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(heightImg, 0, 0);
    const px = ctx.getImageData(0, 0, hw, hh).data;
    this.heights = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) {
      const fy = Math.min(hh - 1.001, Math.max(0, (j + 0.5) / 2 - 0.5)), j0 = Math.floor(fy), v = fy - j0;
      for (let i = 0; i < nx; i++) {
        const fx = Math.min(hw - 1.001, Math.max(0, (i + 0.5) / 2 - 0.5)), i0 = Math.floor(fx), u = fx - i0;
        const a = px[(j0 * hw + i0) * 4], b = px[(j0 * hw + i0 + 1) * 4], d = px[((j0 + 1) * hw + i0) * 4], e = px[((j0 + 1) * hw + i0 + 1) * 4];
        this.heights[j * nx + i] = (a * (1 - u) * (1 - v) + b * u * (1 - v) + d * (1 - u) * v + e * u * v) / 10;
      }
    }

    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0); // the sky (colour, moon, stars) is drawn by the page behind the canvas
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 1.75));
    this.renderer.setSize(el.clientWidth, el.clientHeight);
    this.renderer.shadowMap.enabled = !lowPower;
    this.renderer.shadowMap.autoUpdate = false; // redrawn only when the view moves (see loop)
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    el.appendChild(this.renderer.domElement);

    const aspect = el.clientWidth / el.clientHeight;
    const F = 1400;
    this.camera = new THREE.OrthographicCamera((-F * aspect) / 2, (F * aspect) / 2, F / 2, -F / 2, -5000, 10000);
    // looking 15° west of north, tilted 45° down (like the pixel-city maps);
    // on a tall phone screen turned 90° so the long campus runs up the screen
    this.camera.position.set(0, 3000, 1);
    this.camera.lookAt(0, 0, 0);
    this.controls = new MapControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minZoom = 0.05;
    this.controls.maxZoom = 72;
    this.controls.minPolarAngle = THREE.MathUtils.degToRad(25);
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(62);
    this.controls.zoomToCursor = true;
    // while the map is being dragged or zoomed, skip the shadow redraw (the heaviest step)
    this.controls.addEventListener('start', () => { this.interacting = true; });
    this.controls.addEventListener('end', () => { this.interacting = false; this.idleAt = performance.now(); });
    this.home();

    // light: soft sky + warm sun from the south-west, with shadows
    this.hemi = new THREE.HemisphereLight('#f3f7ff', '#8a9a72', 1.25);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff1dc', 2.4);
    this.sun.position.set(-600, 900, 500);
    this.sun.castShadow = true;
    const sm = 2048;
    this.sun.shadow.mapSize.set(sm, sm);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun, this.sun.target);

    groundOverlay(groundTex,this.cx*2,this.cz*2);
    this.buildGround(groundTex);
    footbridges(this.scene,this.w.bind(this),this.H.bind(this));
    this.buildBase();
    this.buildWater();
    this.buildBuildings();
    architecture(this.scene, this.data, this.w.bind(this), this.H.bind(this));
    this.buildEntrance();
    addFacadeSigns(this.scene, this.data, this.w.bind(this), this.H.bind(this));
    this.buildTrees();
    this.buildHedges();
    this.buildLamps();
    this.students = new Students(this, lowPower ? 220 : 650);
    this.paintRoads();
    this.buildStudy(groundTex);
    this.buildPlane();
    this.buildTraffic();
    this.buildBirds();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.tiltH = new ShaderPass(HorizontalTiltShiftShader);
    this.tiltV = new ShaderPass(VerticalTiltShiftShader);
    this.tiltH.uniforms.r.value = 0.5;
    this.tiltV.uniforms.r.value = 0.5;
    this.composer.addPass(this.tiltH);
    this.composer.addPass(this.tiltV);
    this.composer.addPass(new OutputPass());
    this.resize();
    window.addEventListener('resize', this.resize);
    this.raf = requestAnimationFrame(this.loop);
  }

  /** scene x (east) / y (north) metres → world */
  w(x: number, y: number, h: number) { return new THREE.Vector3(x - this.cx, h, -y - this.cz); }
  /** ground height (m) at scene x/y, bilinear */
  H(x: number, y: number) {
    const { nx, ny, dx } = this.data.grid;
    const fi = x / dx - 0.5, fj = -y / dx - 0.5;
    const i = Math.max(0, Math.min(nx - 2, Math.floor(fi))), j = Math.max(0, Math.min(ny - 2, Math.floor(fj)));
    const u = Math.max(0, Math.min(1, fi - i)), v = Math.max(0, Math.min(1, fj - j));
    const h = this.heights;
    return h[j * nx + i] * (1 - u) * (1 - v) + h[j * nx + i + 1] * u * (1 - v) + h[(j + 1) * nx + i] * (1 - u) * v + h[(j + 1) * nx + i + 1] * u * v;
  }

  /** a grid mesh over the model cells (every `step` cells), heights from the ground */
  private gridGeometry(step: number, lift = 0) {
    const { nx, ny, dx } = this.data.grid;
    const cols = Math.floor((nx - 1) / step) + 1, rows = Math.floor((ny - 1) / step) + 1;
    const pos = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2), duv = new Float32Array(cols * rows * 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = c * step, j = r * step, k = r * cols + c;
      pos[k * 3] = (i + 0.5) * dx - this.cx;
      pos[k * 3 + 1] = this.heights[j * nx + i] + lift;
      pos[k * 3 + 2] = (j + 0.5) * dx - this.cz;
      uv[k * 2] = (i + 0.5) / nx; uv[k * 2 + 1] = 1 - (j + 0.5) / ny;
      duv[k * 2] = (i + 0.5) / nx; duv[k * 2 + 1] = (j + 0.5) / ny;
    }
    const idx: number[] = [];
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('duv', new THREE.BufferAttribute(duv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  private buildGround(tex: THREE.Texture) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.magFilter = THREE.LinearFilter;
    const g = this.gridGeometry(2);
    const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5 });
    // lusher lawns: lift the saturation of the green parts of the ground
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
          float green = smoothstep(0.0, 0.06, c.g - max(c.r, c.b));
          vec3 lawn = vec3(0.20, 0.50, 0.13) * (0.85 + 0.9 * (l - 0.45));
          diffuseColor.rgb = mix(c, clamp(lawn, 0.0, 1.0), green * 0.75); }`);
    };
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  /** the campus stands on a slab of earth, like a model on a table */
  private buildBase() {
    const p = this.data.pu;
    const shape = new THREE.Shape();
    for (let i = 0; i < p.length; i += 2) {
      const X = p[i] - this.cx, sy = p[i + 1] + this.cz; // world Z = -sy
      if (i === 0) shape.moveTo(X, sy); else shape.lineTo(X, sy);
    }
    const D = 40;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const side = new THREE.MeshLambertMaterial({ color: '#9b7653' });
    const mesh = new THREE.Mesh(geo, side);
    mesh.position.y = -D - 0.4;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    // a light rim along the boundary
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= p.length; i += 2) { const k = i % p.length; pts.push(this.w(p[k], p[k + 1], this.H(p[k], p[k + 1]) + 0.6)); }
    this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#f1f7ff' })));
  }

  private waterShader(transparent: boolean) {
    return {
      uniforms: { time: this.timeUniform, night: { value: 0 } },
      vertexShader: `
        varying vec3 vW; varying vec3 vN;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform float time; uniform float night; varying vec3 vW;
        void main() {
          float s = sin(vW.x * 0.35 + time * 1.7) * sin(vW.z * 0.42 - time * 1.3) + 0.5 * sin((vW.x + vW.z) * 0.9 + time * 2.4);
          vec3 col = mix(vec3(0.16, 0.48, 0.58), vec3(0.42, 0.74, 0.82), 0.5 + 0.25 * s);
          float spark = smoothstep(1.25, 1.45, s);
          col += spark * 0.35;
          col = mix(col, vec3(0.05, 0.10, 0.18) + spark * vec3(0.55, 0.45, 0.25), night * 0.85);
          gl_FragColor = vec4(pow(col, vec3(2.2)), ${transparent ? '0.9' : '1.0'});
          #include <colorspace_fragment>
        }`,
    };
  }

  /** the Lahore Branch Canal and drains (OSM lines; widths assumed), moving water */
  private buildWater() {
    const mat = new THREE.ShaderMaterial({ ...this.waterShader(false), side: THREE.DoubleSide });
    this.waterMat = mat;
    for (const ring of this.data.water) {
      const shape = new THREE.Shape();
      let hsum = 0, n = 0;
      for (let i = 0; i < ring.length; i += 2) {
        const X = ring[i] - this.cx, sy = ring[i + 1] + this.cz;
        if (i === 0) shape.moveTo(X, sy); else shape.lineTo(X, sy);
        if (i % 20 === 0) { hsum += this.H(ring[i], ring[i + 1]); n++; }
      }
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = hsum / Math.max(1, n) + 0.25;
      this.scene.add(mesh);
    }
  }

  private buildEntrance() {
    // Same Gate 1 frame and sightline as in Campus walk. Sample the terrain
    // separately at each end of the approach.
    const bearing = Math.PI - Math.atan2(76.5, 99.3);
    const detail = new Pieces(72);
    const frame = (z: number) => {
      const x = 4810 + Math.sin(bearing) * z, y = -578.77 - Math.cos(bearing) * z;
      return new THREE.Matrix4().makeRotationY(bearing).setPosition(this.w(x, y, this.H(x, y)));
    };
    const gate = frame(gateOffset), island = frame(gateOffset-62), stone = '#f1efe6', blue = '#125185';
    for (const s of [-1, 1]) {
      detail.part(gate, stone, s * 8.18, 3, 0, 1.78, 6.4, 1.61);
      detail.part(gate, blue, s * 15, 1.8, 0, 12, 4, .94);
      for (let k = 0; k < 10; k++) {
        detail.part(frame(-10 - k * 10), '#456f36', 7.87 * s, .48, 0, 1.15, 1.18, 9.94);
      }
    }
    const plate = document.createElement('canvas');
    plate.width = 1536;
    plate.height = 136;
    inscription(plate.getContext('2d')!, plate.width, plate.height);
    const ink = new THREE.CanvasTexture(plate);
    ink.colorSpace = THREE.SRGBColorSpace;
    const poem = new THREE.Mesh(new THREE.PlaneGeometry(17.82, 1.58),
      new THREE.MeshBasicMaterial({ map: ink, transparent: true }));
    poem.rotation.y = Math.PI;
    poem.position.set(0, 6.95, -0.86);
    poem.applyMatrix4(gate);
    this.scene.add(poem);
    detail.part(gate, stone, 0, 6.95, 0, 18.19, 2.08, 1.68);
    detail.part(gate, blue, 0, 8, 0, 19, .64, 2.1);
    detail.part(gate, blue, 0, 6.06, 0, 18.35, .21, 1.89);
    for (const s of [-1, 0, 1]) {
      detail.part(gate, blue, 6.34 * s, 1.5, -1.28, .42, 3.1, 2.94);
      detail.part(island, '#678637', 4.02 * s, .18, 0, 1.32, .65, 23);
      detail.part(island, blue, 4.02 * s, 1.61, -3, 1.35, 3, 2.4);
      detail.part(island, '#263f51', 4.02 * s, 1.9, -3, 1.39, 1.15, 2.44);
    }
    detail.finish();
    detail.castShadow = true;
    detail.receiveShadow = true;
    this.scene.add(detail);
  }

  private buildBuildings() {
    // window texture for the walls (multiplied by the wall colour)
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const x = c.getContext('2d')!;
    const e = document.createElement('canvas');
    e.width = 128; e.height = 128;
    const ex = e.getContext('2d')!;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
    ex.fillStyle = '#000000'; ex.fillRect(0, 0, 128, 128);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
      const ox = gx * 32, oy = gy * 32;
      x.fillStyle = '#c1b39e'; x.fillRect(ox + 6, oy + 7, 20, 17);
      x.fillStyle = '#5d6f86'; x.fillRect(ox + 8, oy + 9, 16, 13);
      x.fillStyle = '#9fb3c8'; x.fillRect(ox + 8, oy + 9, 16, 3);
      x.fillStyle = '#ece6dc'; x.fillRect(ox + 15, oy + 9, 2, 13);
      x.fillStyle = '#fffcf7'; x.fillRect(ox + 5, oy + 6, 22, 2);
      x.fillStyle = '#e8e2d6'; x.fillRect(ox, oy + 29, 32, 3);
      // night: about half the windows lit, in warm or cool light
      const r = rnd();
      if (r < 0.55) { ex.fillStyle = r < 0.42 ? '#ffd27a' : '#dfeaff'; ex.fillRect(ox + 8, oy + 9, 16, 13); }
    }
    const win = new THREE.CanvasTexture(c);
    const lit = new THREE.CanvasTexture(e);
    for (const t of [win, lit]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; }

    const trim = new Pieces(this.data.buildings.reduce((total, b) => total + b.r.length / 2, 0));
    const wp: number[] = [], wn: number[] = [], wu: number[] = [], wc: number[] = [];
    const rp: number[] = [], rc: number[] = [];
    const col = new THREE.Color();
    for (const [id, b] of this.data.buildings.entries()) {
      if (b.gone || id === 1341 || id === 1340 || id === 989 || id === 1542) continue; // overlapping duplicate shells
      const r = b.r;
      const n = r.length / 2;
      let base = Infinity;
      for (let i = 0; i < n; i++) base = Math.min(base, this.H(r[i * 2], r[i * 2 + 1]));
      const top = base + b.h;
      col.set(WALLS[b.c]);
      let along = 0;
      for (let i = 0; i < n; i++) {
        const x0 = r[i * 2], y0 = r[i * 2 + 1], x1 = r[((i + 1) % n) * 2], y1 = r[((i + 1) % n) * 2 + 1];
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 0.01) continue;
        const A = this.w(x0, y0, base), B = this.w(x1, y1, base), C = this.w(x1, y1, top), D = this.w(x0, y0, top);
        if (len > 1.25) {
          const frame = new THREE.Matrix4().makeRotationY(Math.atan2(y1-y0, x1-x0));
          frame.setPosition((A.x+B.x)*.5, top, (A.z+B.z)*.5);
          trim.part(frame, '#ead5b4', 0, .14, 0, len+.26, .46, .36);
        }
        const nrm = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3(0, 1, 0)).normalize();
        const u0 = along / 13.6, u1 = (along + len) / 13.6, v1 = id === 1317 || id === 1316 ? .25 : id === 1445 ? .75 : id === 1371 ? .5 : id === 1442 || id === 1367 ? .25 : id === 1315 ? .75 : Math.min(3, Math.max(1, Math.round(b.h / 3.6))) / 4;
        along += len;
        for (const [p, u, v] of [[A, u0, 0], [B, u1, 0], [C, u1, v1], [A, u0, 0], [C, u1, v1], [D, u0, v1]] as [THREE.Vector3, number, number][]) {
          wp.push(p.x, p.y, p.z); wn.push(nrm.x, nrm.y, nrm.z); wu.push(u, v); wc.push(col.r, col.g, col.b);
        }
      }
      // flat roof
      const contour = [];
      for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(r[i * 2], r[i * 2 + 1]));
      const tris = THREE.ShapeUtils.triangulateShape(contour, []);
      col.set(ROOFS[b.c]);
      for (const t of tris) for (const k of t) {
        const p = this.w(contour[k].x, contour[k].y, top);
        rp.push(p.x, p.y, p.z); rc.push(col.r, col.g, col.b);
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    wg.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2));
    wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
    const wallMat = new THREE.MeshLambertMaterial({ map: win, vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color('#ffffff'), emissiveMap: lit, emissiveIntensity: 0 });
    this.nightMats.push({ m: wallMat, day: 0, night: 1.6, prop: 'emissiveIntensity' });
    const walls = new THREE.Mesh(wg, wallMat);
    walls.castShadow = true; walls.receiveShadow = true;
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
    rg.computeVertexNormals();
    const roofs = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    roofs.castShadow = true; roofs.receiveShadow = true;
    trim.finish();
    this.scene.add(walls, roofs, trim);
  }

  /** instanced trees that sway in the wind: a brown trunk under a rounded crown of lumps,
   *  and some pines (shapes and sizes are display only) */
  private buildTrees() {
    const trees = this.data.trees;
    const lp = this.options.lowPower;
    // rounded crown: a big middle lump and two smaller side lumps, with smooth normals
    const lump = (r: number, detail: number, x: number, y: number, z: number) => {
      const g = new THREE.IcosahedronGeometry(r, detail);
      const pos = g.attributes.position, nrm = g.attributes.normal;
      for (let k = 0; k < pos.count; k++) {
        const v = new THREE.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).normalize();
        nrm.setXYZ(k, v.x, v.y, v.z);
      }
      g.translate(x, y, z);
      return g;
    };
    const crownGeo = lp ? lump(1, 0, 0, 0, 0) : mergeGeometries([lump(1, 1, 0, 0.12, 0), lump(0.68, 0, 0.6, -0.22, 0.2), lump(0.62, 0, -0.45, -0.28, -0.42)])!;
    const pineGeo = mergeGeometries([0, 1, 2].map((k) => { const g = new THREE.ConeGeometry(1 - k * 0.25, 0.9, 7); g.translate(0, -0.55 + k * 0.5, 0); return g.toNonIndexed(); }))!;
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.5, 1, 6);
    trunkGeo.translate(0, 0.5, 0);
    const sway = (mat: THREE.Material, amp: number) => {
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.time = this.timeUniform;
        sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 0.031 + instanceMatrix[3].z * 0.027;
          float gust = 0.6 + 0.4 * sin(time * 0.35 + instanceMatrix[3].x * 0.004);
          float k = max(0.0, position.y + 1.0) * ${amp.toFixed(3)} * gust;
          transformed.x += sin(time * 1.7 + ph) * k;
          transformed.z += cos(time * 1.3 + ph * 1.3) * k * 0.6;`);
      };
    };
    const isPine = (i: number) => (i * 2654435761) % 100 < 12;
    const nPine = trees.reduce((a, _, i) => a + (isPine(i) ? 1 : 0), 0);
    const crownMat = new THREE.MeshLambertMaterial();
    sway(crownMat, 0.05);
    const pineMat = new THREE.MeshLambertMaterial({ flatShading: true });
    sway(pineMat, 0.035);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, trees.length - nPine);
    const pines = new THREE.InstancedMesh(pineGeo, pineMat, Math.max(1, nPine));
    const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#6b4a2f' }), trees.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color();
    let ci = 0, pi = 0;
    trees.forEach(([x, y, r, b, t, g], i) => {
      const h0 = this.H(x, y);
      const half = Math.max(1, (t - b) / 2);
      const rr = Math.min(7, r);
      q.setFromEuler(new THREE.Euler(0, (i * 1.37) % 6.28, 0));
      if (isPine(i)) {
        m.compose(this.w(x, y, h0 + b + half * 1.1), q, s.set(rr * 0.75, half * 1.5, rr * 0.75));
        pines.setMatrixAt(pi, m);
        pines.setColorAt(pi++, col.set(PINES[g % 3]));
      } else {
        // the crown sits a little higher, so the trunk shows under it
        m.compose(this.w(x, y, h0 + b + half * 1.05), q, s.set(rr * 0.92, half * 0.95, rr * 0.92));
        crowns.setMatrixAt(ci, m);
        col.set(GREENS[g % 4]).offsetHSL(0, 0, ((i * 7919) % 13) / 220 - 0.03);
        crowns.setColorAt(ci++, col);
      }
      m.compose(this.w(x, y, h0), q, s.set(rr * 0.14, b + half * 0.9, rr * 0.14));
      trunks.setMatrixAt(i, m);
    });
    crowns.count = ci; pines.count = pi;
    crowns.castShadow = pines.castShadow = trunks.castShadow = true;
    this.scene.add(crowns, pines, trunks);
  }

  /** is a point on the campus? */
  inside(x: number, y: number) {
    const pu = this.data.pu;
    let c = false;
    for (let i = 0, j = pu.length - 2; i < pu.length; j = i, i += 2) {
      const xi = pu[i], yi = pu[i + 1], xj = pu[j], yj = pu[j + 1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  /** green hedges along both sides of the campus roads, with gaps at the junctions */
  private buildHedges() {
    const pos: number[] = [], nor: number[] = [];
    const W = 0.9, Hh = 0.85, GAP = 7;
    const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
      for (const p of [a, b, c, a, c, d]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
    };
    for (const e of this.data.roads) {
      if (e.t || e.l !== 0 || e.c < 3) continue;
      const p = e.p;
      let total = 0;
      for (let i = 0; i + 3 < p.length; i += 2) total += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
      if (total < GAP * 2 + 4) continue;
      let along = 0;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const x0 = p[i], y0 = p[i + 1], x1 = p[i + 2], y1 = p[i + 3];
        const L = Math.hypot(x1 - x0, y1 - y0);
        if (L < 0.5) { along += L; continue; }
        // trim the ends near junctions
        const f0 = Math.max(0, (GAP - along) / L), f1 = Math.min(1, (total - GAP - along) / L);
        along += L;
        if (f1 <= f0) continue;
        const ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
        for (const side of [1, -1]) {
          const off = (HALF[e.c] + 0.9) * side;
          const ax = x0 + (x1 - x0) * f0 + nx * off, ay = y0 + (y1 - y0) * f0 + ny * off;
          const bx = x0 + (x1 - x0) * f1 + nx * off, by = y0 + (y1 - y0) * f1 + ny * off;
          if (!this.inside(ax, ay) || !this.inside(bx, by)) continue;
          const ha = this.H(ax, ay), hb = this.H(bx, by);
          const hx = nx * W / 2, hy = ny * W / 2;
          const A0 = this.w(ax - hx, ay - hy, ha), A1 = this.w(ax + hx, ay + hy, ha), B0 = this.w(bx - hx, by - hy, hb), B1 = this.w(bx + hx, by + hy, hb);
          const A0t = this.w(ax - hx, ay - hy, ha + Hh), A1t = this.w(ax + hx, ay + hy, ha + Hh), B0t = this.w(bx - hx, by - hy, hb + Hh), B1t = this.w(bx + hx, by + hy, hb + Hh);
          quad(A0t, B0t, B1t, A1t); // top
          quad(A0, B0, B0t, A0t); // sides
          quad(B1, A1, A1t, B1t);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#3f8f3a', side: THREE.DoubleSide }));
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  /** street lights along roads, lamps by the canal and in the lawns, flood lights at big buildings (positions illustrative) */
  private buildLamps() {
    const glow = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d')!;
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c);
      return t;
    })();
    type Lamp = { x: number; y: number; z: number; h: number; c: string; r: number };
    const lamps: Lamp[] = [];
    const WARM = '#d99a4e', WHITE = '#8ea4c6', SODIUM = '#d9893a';
    for (const e of this.data.roads) {
      if (e.t || e.c > 5) continue;
      const p = e.p;
      const gap = e.c <= 2 ? 55 : e.c <= 3 ? 45 : 48;
      let carry = gap / 2, side = 1;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const x0 = p[i], y0 = p[i + 1], x1 = p[i + 2], y1 = p[i + 3];
        const L = Math.hypot(x1 - x0, y1 - y0);
        if (L < 0.01) continue;
        const nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
        let d = carry;
        while (d < L) {
          const f = d / L;
          const off = (HALF[e.c] + 1.2) * side;
          const x = x0 + (x1 - x0) * f + nx * off, y = y0 + (y1 - y0) * f + ny * off;
          const z = this.H(x, y) + (e.l > 0 ? e.l * 5.5 : 0);
          lamps.push({ x, y, z, h: e.c <= 3 ? 7 : 5.5, c: e.c <= 2 ? SODIUM : WARM, r: e.c <= 3 ? 11 : 9 });
          if (e.c <= 3) side = -side;
          d += gap;
        }
        carry = d - L;
      }
    }
    // canal banks (cool white)
    for (const ring of this.data.water) {
      let acc = 0;
      for (let i = 0; i + 3 < ring.length; i += 2) {
        acc += Math.hypot(ring[i + 2] - ring[i], ring[i + 3] - ring[i + 1]);
        if (acc < 36) continue;
        acc = 0;
        lamps.push({ x: ring[i], y: ring[i + 1], z: this.H(ring[i], ring[i + 1]), h: 4.5, c: WHITE, r: 8 });
      }
    }
    // lawns: a ring of garden lamps
    for (const [bx, by] of this.data.birds) for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2, x = bx + Math.cos(a) * 28, y = by + Math.sin(a) * 28;
      lamps.push({ x, y, z: this.H(x, y), h: 3.5, c: '#a89668', r: 7 });
    }
    // big buildings: flood lights at the corners of the footprint's box
    for (const [id, b] of this.data.buildings.entries()) {
      if (b.gone || id === 1341 || id === 1340 || id === 989 || id === 1542) continue; // overlapping duplicate shells
      const r = b.r;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
      if ((x1 - x0) * (y1 - y0) < 1500) continue;
      for (const [x, y] of [[x0 - 3, y0 - 3], [x1 + 3, y0 - 3], [x1 + 3, y1 + 3], [x0 - 3, y1 + 3]]) lamps.push({ x, y, z: this.H(x, y), h: 4, c: WHITE, r: 10 });
    }
    // keep them on the campus
    const pu = this.data.pu;
    const inside = (x: number, y: number) => {
      let c = false;
      for (let i = 0, j = pu.length - 2; i < pu.length; j = i, i += 2) {
        const xi = pu[i], yi = pu[i + 1], xj = pu[j], yj = pu[j + 1];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const L = lamps.filter((l) => inside(l.x, l.y));
    void this.inside;
    this.lamps = L;

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color();
    const poleGeo = new THREE.BoxGeometry(0.22, 1, 0.22); poleGeo.translate(0, 0.5, 0);
    const poles = new THREE.InstancedMesh(poleGeo, new THREE.MeshLambertMaterial({ color: '#4a4f57' }), L.length);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), L.length);
    const poolGeo = new THREE.PlaneGeometry(2, 2); poolGeo.rotateX(-Math.PI / 2);
    const poolMat = new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const pools = new THREE.InstancedMesh(poolGeo, poolMat, L.length);
    L.forEach((l, i) => {
      m.compose(this.w(l.x, l.y, l.z), q, s.set(1, l.h, 1)); poles.setMatrixAt(i, m);
      m.compose(this.w(l.x, l.y, l.z + l.h), q, s.set(1, 1, 1)); heads.setMatrixAt(i, m);
      heads.setColorAt(i, col.set('#8a8f96'));
      m.compose(this.w(l.x, l.y, l.z + 0.2), q, s.set(l.r, 1, l.r)); pools.setMatrixAt(i, m);
      pools.setColorAt(i, col.set(l.c));
    });
    poles.castShadow = true;
    pools.renderOrder = 3;
    this.scene.add(poles, heads, pools);
    this.lampHeads = heads;
    this.nightMats.push({ m: poolMat, day: 0, night: 0.8, prop: 'opacity' });

    // car headlights: a soft pool ahead of each vehicle at night
    const hMat = new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: '#fff1c2' });
    this.headPools = new THREE.InstancedMesh(poolGeo, hMat, 600);
    this.headPools.count = 0;
    this.headPools.frustumCulled = false;
    this.headPools.renderOrder = 3;
    this.scene.add(this.headPools);
    this.nightMats.push({ m: hMat, day: 0, night: 0.75, prop: 'opacity' });
  }

  private lamps: { x: number; y: number; z: number; h: number; c: string; r: number }[] = [];
  private lampHeads: THREE.InstancedMesh | null = null;
  private lastNightColors = -1;

  /** day ↔ night look: sky, sun/moon, lights, windows, water */
  private applyNight(dt: number) {
    const n0 = this.night;
    this.night += (this.nightTarget - this.night) * Math.min(1, dt * 1.6);
    if (Math.abs(this.night - this.nightTarget) < 0.002) this.night = this.nightTarget;
    const n = this.night;
    if (n === n0 && this.lastNightColors >= 0) return;
    const lerpC = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), n);
    this.hemi.intensity = 1.25 + (0.28 - 1.25) * n;
    this.hemi.color.copy(lerpC('#f3f7ff', '#4a5c8c'));
    this.hemi.groundColor.copy(lerpC('#8a9a72', '#1a2030'));
    this.sun.intensity = 2.4 + (0.5 - 2.4) * n;
    this.sun.color.copy(lerpC('#fff1dc', '#a9c0ff'));
    for (const x of this.nightMats) (x.m as unknown as Record<string, number>)[x.prop] = x.day + (x.night - x.day) * n;
    if (this.waterMat) this.waterMat.uniforms.night.value = n;
    if (this.lampHeads && Math.abs(n - this.lastNightColors) > 0.04) {
      const col = new THREE.Color();
      this.lamps.forEach((l, i) => this.lampHeads!.setColorAt(i, col.set('#8a8f96').lerp(new THREE.Color(l.c).multiplyScalar(1.4), n)));
      if (this.lampHeads.instanceColor) this.lampHeads.instanceColor.needsUpdate = true;
      this.lastNightColors = n;
    }
  }

  private tyres = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 10).rotateX(Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#24252a' }),
    1600,
  );
  private buildTraffic() {
    this.tyres.frustumCulled = false;
    this.tyres.count = 0;
    this.scene.add(this.tyres);
    this.traffic = new TrafficSim(this.data.roads.filter((e) => !e.quiet), this.options.lowPower ? 90 : 200);
    this.traffic.spawn(this.traffic.target(), true);
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    this.trafficMesh = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), 4000);
    this.trafficMesh.castShadow = false;
    this.trafficMesh.count = 0;
    this.trafficMesh.frustumCulled = false;
    this.scene.add(this.trafficMesh);
  }

  private drawTraffic() {
    const t = this.traffic,
      mesh = this.trafficMesh;
    if (!t || !mesh) return;
    this.tyres.count = 0;
    this.tyres.visible = mesh.visible = this.options.traffic;
    if (!this.options.traffic) return;
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(),
      col = new THREE.Color(),
      up = new THREE.Vector3(0, 1, 0);
    let k = 0,
      hk = 0;
    const hp = this.headPools;
    for (const v of t.vehs) {
      const p = t.pose(v);
      if (p.hidden) continue;
      const g = Math.max(0.05, v.grow);
      const ang = Math.atan2(p.hy, p.hx); // rotation about Y that turns +x towards the heading
      q.setFromAxisAngle(up, ang);
      const gz = this.H(p.x, p.y) + p.z;
      for (const part of v.t.parts(v.color)) {
        const px = p.x + p.hx * part.off * g,
          py = p.y + p.hy * part.off * g;
        m.compose(this.w(px, py, gz + part.b * g), q, s.set(part.l * g, (part.h - part.b) * g, part.w * g));
        mesh.setMatrixAt(k, m);
        mesh.setColorAt(k, col.set(part.c));
        k++;
      }
      const wheel = v.t.name === 'moto' ? 0.29 : v.t.W > 2 ? 0.51 : 0.33;
      for (const side of [-1, 1]) {
        const offset = side * (v.t.W * 0.5 - 0.07);
        const place = (along: number, across: number, height: number) => {
          return this.w(p.x + (p.hx * along + p.hy * across) * g, p.y + (p.hy * along - p.hx * across) * g, gz + height * g);
        };
        for (const axle of [-1, 1]) {
          const lateral = v.t.name === 'moto' ? 0 : offset;
          if (!lateral && side < 0) continue;
          m.compose(place(axle * v.t.L * 0.32, lateral, wheel), q, s.set(wheel * g, wheel * g, 0.23 * g));
          this.tyres.setMatrixAt(this.tyres.count++, m);
        }
        for (const end of [-1, 1]) {
          m.compose(place(end * v.t.L * 0.5, offset * 0.74, 0.63), q, s.set(0.09 * g, 0.18 * g, 0.24 * g));
          mesh.setMatrixAt(k, m);
          mesh.setColorAt(k++, col.set(end > 0 ? '#fff4c4' : '#df3022'));
        }
      }
      if (v.t.name === 'car') {
        m.compose(this.w(p.x - 0.25 * p.hx * g, p.y - 0.25 * p.hy * g, gz + 1.47 * g), q, s.set(1.91 * g, 0.1 * g, 1.54 * g));
        mesh.setMatrixAt(k, m);
        mesh.setColorAt(k++, col.set(v.color));
      }
      if (hp && this.night > 0.05 && hk < 600) {
        const ahead = v.t.L / 2 + 5;
        m.compose(this.w(p.x + p.hx * ahead, p.y + p.hy * ahead, gz + 0.25), q, s.set(5.5 * g, 1, 2.4 * g));
        hp.setMatrixAt(hk++, m);
      }
    }
    this.tyres.instanceMatrix.needsUpdate = true;
    if (hp) {
      hp.count = this.night > 0.05 && this.options.traffic ? hk : 0;
      hp.instanceMatrix.needsUpdate = true;
    }
    mesh.count = k;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  private study = new Pieces(3000);
  private buildStudy(tex: THREE.Texture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 768;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(tex.image as HTMLImageElement, 0, 0, 768, 768);
    const pixels = ctx.getImageData(0, 0, 768, 768).data;
    const grass = (x: number, y: number) => {
      const i = 4 * (Math.floor((384 * x) / this.cx) + 768 * Math.floor((-384 * y) / this.cz));
      return pixels[i + 3] > 180 && pixels[i + 1] > pixels[i] + 3 && pixels[i + 1] > pixels[i + 2] + 12;
    };
    const sites: number[][] = [];
    const o = new THREE.Object3D(),
      group = this.study;
    // Low-discrepancy samples keep the same lawn groups across reloads.
    for (let i = 1; i <= 6000 && sites.length < 48; i++) {
      const x = 2 * this.cx * ((i * 0.754877666) % 1),
        y = -2 * this.cz * ((i * 0.569840291) % 1);
      if (!grass(x, y) || !this.inside(x, y) || sites.some(([a, b]) => Math.hypot(a - x, b - y) < 85)) continue;
      if (![0, 1, 2, 3, 4, 5, 6, 7].every((j) => grass(x + 7 * Math.cos(j * 0.7854), y + 7 * Math.sin(j * 0.7854)))) continue;
      if (this.data.trees.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < (r + 4) ** 2)) continue;
      sites.push([x, y]);
      for (let j = 0; j < 2 + (i % 2); j++) {
        const a = i * 2.4 + (j * 2 * Math.PI) / (2 + (i % 2));
        const px = x - 2.1 * Math.sin(a),
          py = y + 2.1 * Math.cos(a);
        o.position.copy(this.w(px, py, this.H(px, py) + 0.08));
        o.rotation.y = a;
        o.scale.setScalar(1.5);
        o.updateMatrix();
        const m = o.matrix,
          shirt = ['#b35237', '#f6e7be', '#237578', '#455fa0'][(i + j) % 4];
        group.part(m, '#b78764', 0, 0.02, 0.34, 1.35, 0.04, 1.72);
        group.part(m, shirt, 0, 0.6, 0.04, 0.6, 0.78, 0.42, 0.13);
        group.part(m, '#c88c61', 0, 1.19, 0.12, 0.42, 0.45, 0.41, 0.22);
        group.part(m, '#271e23', 0, 1.36, 0.09, 0.46, 0.22, 0.48, 0.22);
        group.part(m, '#344254', -0.51, 0.28, -0.19, 0.31, 0.5, 0.4);
        for (const side of [-1, 1]) {
          group.part(m, '#263549', side * 0.18, 0.19, 0.46, 0.3, 0.26, 1);
          group.part(m, shirt, side * 0.34, 0.72, 0.26, 0.16, 0.16, 0.55, 0.48);
          group.part(m, '#c88c61', side * 0.3, 0.58, 0.59, 0.14, 0.13, 0.32);
        }
        group.part(m, '#bbc3cb', 0, 0.37, 0.74, 0.86, 0.05, 0.58);
        group.part(m, '#283446', 0, 0.405, 0.8, 0.74, 0.02, 0.3);
        group.part(m, '#596574', 0, 0.71, 1.09, 0.86, 0.66, 0.055, 0.24);
        group.part(m, '#a7e7fc', 0, 0.72, 1.055, 0.77, 0.56, 0.02, 0.24);
        for (let row = 0; row < 3; row++)
          group.part(m, '#497eaa', -0.08, 0.85 - row * 0.09, 1.07 - row * 0.022, 0.45 - row * 0.08, 0.028, 0.015, 0.24);
      }
    }
    group.finish();
    this.scene.add(group);
  }

  private paintRoads() {
    const positions: number[] = [];
    for (const e of this.data.roads) {
      if (e.t || e.l !== 0 || e.c > 5) continue;
      const p = e.p,
        edge = HALF[e.c] - 0.45;
      const lanes = e.o ? e.n || (e.c <= 2 ? 2 : 1) : 2 * (e.n ? Math.max(1, Math.floor(e.n / 2)) : e.c <= 2 ? 2 : 1);
      const spacing = [3.5, 3.4, 3.3, 3.2, 3, 2.4][e.c];
      let total = 0;
      for (let j = 0; j + 3 < p.length; j += 2) total += Math.hypot(p[j + 2] - p[j], p[j + 3] - p[j + 1]);
      let start = 0;
      for (let j = 0; j + 3 < p.length; j += 2) {
        const dx = p[j + 2] - p[j],
          dy = p[j + 3] - p[j + 1],
          len = Math.hypot(dx, dy);
        if (!len) continue;
        const point = (d: number, offset: number) => {
          const x = p[j] + (dx * d - dy * offset) / len,
            y = p[j + 1] + (dy * d + dx * offset) / len;
          return this.w(x, y, this.H(x, y) + 0.13);
        };
        for (let d = Math.max(0, 5 - start); d < Math.min(len, total - start - 5);) {
          const phase = (start + d) % 7;
          const end = Math.min(len, total - start - 5, d + 2, d + (phase < 3 ? 3 : 7) - phase);
          if (end <= d + 1e-6) {
            d += 0.00001;
            continue;
          }
          const stripe = (offset: number) => {
            const a = point(d, offset - 0.11),
              b = point(d, offset + 0.11),
              c = point(end, offset + 0.11),
              f = point(end, offset - 0.11);
            for (const v of [a, c, b, a, f, c]) positions.push(v.x, v.y, v.z);
          };
          stripe(edge);
          stripe(-edge);
          if (phase < 3) for (let k = 1; k < lanes; k++) stripe((k - lanes / 2) * spacing);
          d = end;
        }
        start += len;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    const lines = new THREE.Mesh(
      geo,
      new THREE.MeshLambertMaterial({
        color: '#faf8ee',
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    lines.receiveShadow = true;
    this.scene.add(lines);
  }
  private plane = new THREE.Group();
  private buildPlane() {
    const jet = this.plane;
    const shell = new THREE.MeshLambertMaterial({ color: '#f8f8f4' });
    const oval = (x: number, y: number, z: number, l: number, h: number, w: number, mat: THREE.Material) => {
      const obj = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), mat);
      obj.scale.set(l, h, w);
      obj.position.set(x, y, z);
      jet.add(obj);
    };
    oval(0, 0, 0, 20, 2.1, 2, shell);
    const glass = new THREE.MeshLambertMaterial({ color: '#223646' });
    oval(17.6, 0.62, 0, 1.55, 0.54, 1, glass);
    const parts = new Pieces(80),
      m = new THREE.Matrix4();
    jet.add(parts);
    for (const side of [-1, 1]) {
      parts.part(m, '#e6eaed', -1, 0, side * 9, 4.1, 0.56, 19, side * 0.065, side * 0.38);
      parts.part(m, '#0b6557', -15.6, 0.6, side * 3.5, 2.4, 0.36, 8, 0, side * 0.4);
      oval(2, -1.54, side * 7, 3, 1.15, 1.15, shell);
      oval(4.1, -1.54, side * 7, 0.32, 0.83, 0.83, glass);
      parts.part(m, '#0b6557', -0.4, 0.1, side * 1.74, 21, 0.45, 0.57);
      for (let k = -12; k < 14; k++) parts.part(m, '#152733', k, 0.58, side * 1.92 * Math.sqrt(1 - (k * k) / 400), 0.44, 0.41, 0.18);
      parts.part(m, side > 0 ? '#18ac6b' : '#ed4037', -4.4, -0.58, side * 17.7, 3, 0.75, 0.5, 0, side * 0.38);
    }
    parts.part(m, '#0b6557', -16, 3, 0, 3.6, 7, 0.46, 0, 0, 0.39);
    parts.finish();
    jet.scale.setScalar(1.55);
    jet.rotation.y = 0.33;
    this.scene.add(jet);
  }
  private fly(t: number) {
    const d = (((t + 24) % 64) - 32) * 110;
    const centre = this.puCentre();
    this.plane.position.set(centre.x + d * Math.cos(0.33), 165, centre.z - d * Math.sin(0.33));
  }

  private buildBirds() {
    this.flocks = this.data.birds.map(([x, y], i) => ({
      x,
      y,
      r: 35 + (i % 5) * 12,
      phase: i * 37.7,
      n: 8 + (i % 6),
      alt: 23 + (i % 4) * 7,
    }));
    this.birdMesh = new Pieces(Math.max(1, this.flocks.length * 13 * 6), new THREE.SphereGeometry(0.5, 7, 5));
    this.scene.add(this.birdMesh);
  }

  private drawBirds(t: number) {
    const birds = this.birdMesh;
    if (!birds) return;
    birds.visible = this.options.birds && this.night < 0.5;
    if (!birds.visible) return;
    birds.count = 0;
    const o = new THREE.Object3D();
    this.flocks.forEach((f, i) => {
      // Pigeons, parakeets and kites have different spans and glide times.
      const kind = i % 3,
        size = [1.25, 1.1, 2.1][kind];
      const body = ['#aab1be', '#6aa844', '#694532'][kind],
        wing = ['#485565', '#237e45', '#372c29'][kind];
      for (let b = 0; b < f.n; b++) {
        const a = t * [0.25, 0.33, 0.18][kind] + f.phase + b * 0.46;
        const r = f.r + Math.sin(b * 7.1 + t) * 6;
        const x = f.x + Math.cos(a) * r,
          y = f.y + Math.sin(a) * r;
        o.position.copy(this.w(x, y, this.H(f.x, f.y) + f.alt + 3 * Math.sin(t + b) + kind * 4));
        o.rotation.set(0, -a - Math.PI / 2, 0);
        o.scale.setScalar(size);
        o.updateMatrix();
        const m = o.matrix,
          flap = kind === 2 && Math.sin(t + b) < 0.65 ? 0.12 : 0.63 * Math.sin(t * [14, 19, 7][kind] + b);
        birds.part(m, body, 0, 0, 0, 0.34, 0.32, 1);
        birds.part(m, wing, 0, 0.1, 0.44, 0.28, 0.29, 0.33);
        birds.part(m, kind === 1 ? '#ed5831' : '#cc933a', 0, 0.08, 0.64, 0.12, 0.11, 0.2);
        birds.part(m, wing, 0, 0, -0.52, 0.38, 0.09, kind === 1 ? 1.1 : 0.57);
        for (const side of [-1, 1])
          birds.part(
            m,
            wing,
            side * 0.57 * Math.cos(flap),
            0.57 * Math.sin(flap),
            -0.04,
            1.32,
            0.105,
            0.49,
            0,
            side * 0.16,
            side * flap,
          );
      }
    });
    birds.finish();
  }

  resize = () => {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    const aspect = w / h, F = 1400;
    this.camera.left = (-F * aspect) / 2; this.camera.right = (F * aspect) / 2;
    this.camera.top = F / 2; this.camera.bottom = -F / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    if (this.tiltH) { this.tiltH.uniforms.h.value = 2.2 / w; this.tiltV.uniforms.v.value = 2.2 / h; }
  };

  /** keep the sun's shadow box around what the camera sees */
  private fitShadow() {
    const span = 1400 / this.camera.zoom;
    const t = this.controls.target;
    const cam = this.sun.shadow.camera;
    cam.left = -span; cam.right = span; cam.top = span; cam.bottom = -span;
    cam.near = 10; cam.far = 4000;
    cam.updateProjectionMatrix();
    this.sun.target.position.copy(t);
    this.sun.position.set(t.x - 600, 900, t.z + 500);
  }

  walking = false;
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    this.clock.update();
    if (this.walking) return;
    const dt = Math.min(0.1, this.clock.getDelta());
    const t = this.clock.getElapsed();
    this.timeUniform.value = t;
    this.controls.update();
    if (this.traffic && this.options.traffic) {
      let r = dt;
      while (r > 1e-4) { const h = Math.min(0.05, r); this.traffic.step(h); r -= h; }
    }
    this.applyNight(dt);
    this.drawTraffic();
    this.fly(t);
    this.study.visible=this.options.students && this.night<.65;
    this.drawBirds(t);
    this.students?.update(dt, this.options.students, this.night);
    // shadows: redraw only when the view has moved
    const camKey = `${this.camera.position.x.toFixed(1)},${this.camera.position.z.toFixed(1)},${this.camera.zoom.toFixed(3)},${this.controls.target.x.toFixed(1)}`;
    const settling = performance.now() - this.idleAt < 350; // damping still moving the view
    if (!this.interacting && !settling && (camKey !== this.lastCamKey || this.night !== this.lastShadowNight)) {
      this.lastCamKey = camKey;
      this.lastShadowNight = this.night;
      this.fitShadow();
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.tiltH.enabled = this.tiltV.enabled = this.options.tilt;
    this.composer.render();
    this.adapt(dt);
    this.onFrame?.();
  };

  private interacting = false;
  private idleAt = 0;
  private lastCamKey = '';
  private lastShadowNight = -1;
  private fpsTime = 0;
  private fpsFrames = 0;
  private adapted = 0;
  /** if the device can't keep up, step the quality down (lower resolution, then no shadows) */
  private adapt(dt: number) {
    this.fpsTime += dt; this.fpsFrames++;
    if (this.fpsTime < 2.5) return;
    const fps = this.fpsFrames / this.fpsTime;
    this.fpsTime = 0; this.fpsFrames = 0;
    if (fps >= 32 || this.adapted >= 2) return;
    this.adapted++;
    if (this.adapted === 1) {
      this.renderer.setPixelRatio(1);
      this.resize();
    } else {
      this.renderer.shadowMap.enabled = false;
      this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
      if (this.traffic) this.traffic.cap = 100;
    }
  }

  /** fly to the whole campus */
  puCentre() {
    const p = this.data.pu;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    return this.w((x0 + x1) / 2, (y0 + y1) / 2, 0);
  }

  home() {
    const t = this.puCentre();
    this.controls.target.copy(t);
    const portrait = this.el.clientWidth / Math.max(1, this.el.clientHeight) < 0.85;
    const az = THREE.MathUtils.degToRad(portrait ? 105 : 15);
    const R = 3000;
    this.camera.position.set(Math.sin(az) * R * Math.SQRT1_2, R * Math.SQRT1_2, Math.cos(az) * R * Math.SQRT1_2).add(t);
    this.camera.lookAt(t);
    this.camera.zoom = this.fitZoom();
    this.camera.updateProjectionMatrix();
  }

  /** zoom that fits the whole campus on screen, from the current view direction */
  fitZoom() {
    const cam = this.camera;
    cam.zoom = 1;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const p = this.data.pu;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.length; i += 2) {
      for (const h of [0, -40]) { // top of the ground and bottom of the slab
        v.copy(this.w(p[i], p[i + 1], h)).project(cam);
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
      }
    }
    // leave room for the title (top) and the control bar (bottom)
    const portrait = this.el.clientWidth < this.el.clientHeight;
    const safeHeight = Math.max(0.42, 1 - (portrait ? 320 : 188) / Math.max(1, this.el.clientHeight));
    return Math.min(0.94 / Math.max(-x0,x1), safeHeight / Math.max(-y0,y1));
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

export { TYPES };
