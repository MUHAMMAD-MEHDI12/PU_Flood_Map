import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import { TrafficSim, TYPES, type RoadEdge } from './traffic';

/**
 * PU in miniature: an orthographic, tilted 3D model of the campus built from open
 * data (GEM-15 ground, WorldCover, Overture buildings, OSM roads and canal), with
 * the flood model's water drawn on the same 4 m grid it was computed on.
 * Building heights, tree sizes, colours, traffic and birds are display only.
 */

export interface SceneData {
  grid: { nx: number; ny: number; dx: number; texture_scale: number; zmin: number; zrange_cm: number };
  pu: number[];
  buildings: { r: number[]; h: number; c: number }[];
  trees: number[][];
  roads: RoadEdge[];
  birds: [number, number][];
  water: number[][];
}

const WALLS = ['#f3e6cf', '#e7a57c', '#b8c9d8', '#efd393', '#d6c6e3'];
const ROOFS = ['#c96a43', '#b8553a', '#7d8fa3', '#d0874f', '#9b8bb3'];
const GREENS = ['#5fa548', '#76bb57', '#4f9a3e', '#86c665'];

export interface FloodFrames { nx: number; ny: number; a: Uint8Array; b: Uint8Array; w: number }

export class Mini {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.OrthographicCamera;
  controls: MapControls;
  composer: EffectComposer;
  tiltH: ShaderPass;
  tiltV: ShaderPass;
  sun: THREE.DirectionalLight;
  data: SceneData;
  heights: Float32Array; // ground metres above the lowest point, per model cell
  puMask: Uint8Array;
  cx: number; cz: number;
  clock = new THREE.Timer();
  timeUniform = { value: 0 };
  floodMat: THREE.ShaderMaterial | null = null;
  floodTexA: THREE.DataTexture | null = null;
  floodTexB: THREE.DataTexture | null = null;
  traffic: TrafficSim | null = null;
  trafficMesh: THREE.InstancedMesh | null = null;
  birdMesh: THREE.InstancedMesh | null = null;
  options = { tilt: true, traffic: true, birds: true, flood: true, lowPower: false };
  private raf = 0;
  private flocks: { x: number; y: number; r: number; phase: number; n: number; alt: number }[] = [];
  onFrame?: () => void;

  private el: HTMLElement;
  constructor(el: HTMLElement, data: SceneData, heightImg: HTMLImageElement, groundTex: THREE.Texture, lowPower: boolean) {
    this.el = el;
    this.data = data;
    this.options.lowPower = lowPower;
    const { nx, ny, dx } = data.grid;
    this.cx = (nx * dx) / 2;
    this.cz = (ny * dx) / 2;
    // ground heights from height.png (R*256+G = cm)
    const c = document.createElement('canvas');
    c.width = nx; c.height = ny;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(heightImg, 0, 0);
    const px = ctx.getImageData(0, 0, nx, ny).data;
    this.heights = new Float32Array(nx * ny);
    this.puMask = new Uint8Array(nx * ny);
    for (let k = 0; k < nx * ny; k++) { this.heights[k] = (px[k * 4] * 256 + px[k * 4 + 1]) / 100; this.puMask[k] = px[k * 4 + 2]; }

    this.renderer = new THREE.WebGLRenderer({ antialias: !lowPower, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.75));
    this.renderer.setSize(el.clientWidth, el.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    el.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color('#dfe8f0');
    const aspect = el.clientWidth / el.clientHeight;
    const F = 1400;
    this.camera = new THREE.OrthographicCamera((-F * aspect) / 2, (F * aspect) / 2, F / 2, -F / 2, -5000, 10000);
    // looking 15° west of north, tilted 45° down (like the pixel-city maps)
    const az = THREE.MathUtils.degToRad(15);
    const R = 3000;
    this.camera.position.set(Math.sin(az) * R * Math.SQRT1_2, R * Math.SQRT1_2, Math.cos(az) * R * Math.SQRT1_2);
    this.camera.lookAt(0, 0, 0);
    this.controls = new MapControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minZoom = 0.2;
    this.controls.maxZoom = 14;
    this.controls.minPolarAngle = THREE.MathUtils.degToRad(25);
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(62);
    this.controls.zoomToCursor = true;
    this.controls.target.copy(this.puCentre());
    this.camera.position.add(this.controls.target);
    this.camera.zoom = this.fitZoom();
    this.camera.updateProjectionMatrix();

    // light: soft sky + warm sun from the south-west, with shadows
    this.scene.add(new THREE.HemisphereLight('#f3f7ff', '#8a9a72', 1.25));
    this.sun = new THREE.DirectionalLight('#fff1dc', 2.4);
    this.sun.position.set(-600, 900, 500);
    this.sun.castShadow = true;
    const sm = lowPower ? 2048 : 4096;
    this.sun.shadow.mapSize.set(sm, sm);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun, this.sun.target);

    this.buildGround(groundTex);
    this.buildBase();
    this.buildWater();
    this.buildBuildings();
    this.buildTrees();
    this.buildFlood();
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
      uniforms: { time: this.timeUniform },
      vertexShader: `
        varying vec3 vW; varying vec3 vN;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform float time; varying vec3 vW;
        void main() {
          float s = sin(vW.x * 0.35 + time * 1.7) * sin(vW.z * 0.42 - time * 1.3) + 0.5 * sin((vW.x + vW.z) * 0.9 + time * 2.4);
          vec3 col = mix(vec3(0.16, 0.48, 0.58), vec3(0.42, 0.74, 0.82), 0.5 + 0.25 * s);
          float spark = smoothstep(1.25, 1.45, s);
          col += spark * 0.35;
          gl_FragColor = vec4(pow(col, vec3(2.2)), ${transparent ? '0.9' : '1.0'});
          #include <colorspace_fragment>
        }`,
    };
  }

  /** the Lahore Branch Canal and drains (OSM lines; widths assumed), moving water */
  private buildWater() {
    const mat = new THREE.ShaderMaterial({ ...this.waterShader(false), side: THREE.DoubleSide });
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

  private buildBuildings() {
    // window texture for the walls (multiplied by the wall colour)
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const x = c.getContext('2d')!;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 32, 32);
    x.fillStyle = '#5d6f86'; x.fillRect(8, 9, 16, 13);
    x.fillStyle = '#9fb3c8'; x.fillRect(8, 9, 16, 3);
    x.fillStyle = '#e8e2d6'; x.fillRect(0, 29, 32, 3);
    const win = new THREE.CanvasTexture(c);
    win.wrapS = win.wrapT = THREE.RepeatWrapping;
    win.colorSpace = THREE.SRGBColorSpace;
    win.magFilter = THREE.NearestFilter;

    const wp: number[] = [], wn: number[] = [], wu: number[] = [], wc: number[] = [];
    const rp: number[] = [], rc: number[] = [];
    const col = new THREE.Color();
    for (const b of this.data.buildings) {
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
        const nrm = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3(0, 1, 0)).normalize();
        const u0 = along / 3.4, u1 = (along + len) / 3.4, v1 = b.h / 3.2;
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
    const walls = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: win, vertexColors: true, side: THREE.DoubleSide }));
    walls.castShadow = true; walls.receiveShadow = true;
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
    rg.computeVertexNormals();
    const roofs = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    roofs.castShadow = true; roofs.receiveShadow = true;
    this.scene.add(walls, roofs);
  }

  /** instanced low-poly trees that sway in the wind */
  private buildTrees() {
    const trees = this.data.trees;
    const crownGeo = new THREE.IcosahedronGeometry(1, 1);
    const trunkGeo = new THREE.CylinderGeometry(0.5, 0.7, 1, 6);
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
    const crownMat = new THREE.MeshLambertMaterial({ flatShading: true });
    sway(crownMat, 0.05);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, trees.length);
    const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#7a5b3d' }), trees.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color();
    trees.forEach(([x, y, r, b, t, g], i) => {
      const h0 = this.H(x, y);
      const half = Math.max(1, (t - b) / 2);
      const rr = Math.min(7, r);
      q.setFromEuler(new THREE.Euler(0, (i * 1.37) % 6.28, 0));
      m.compose(this.w(x, y, h0 + b + half), q, s.set(rr, half, rr));
      crowns.setMatrixAt(i, m);
      col.set(GREENS[g % 4]).offsetHSL(0, 0, ((i * 7919) % 13) / 200 - 0.03);
      crowns.setColorAt(i, col);
      m.compose(this.w(x, y, h0), q, s.set(rr * 0.12, b + half * 0.6, rr * 0.12));
      trunks.setMatrixAt(i, m);
    });
    crowns.castShadow = true; crowns.receiveShadow = true;
    trunks.castShadow = true;
    this.scene.add(crowns, trunks);
  }

  /** flood water from the model frames (R = depth code, G = speed), on the model grid */
  private buildFlood() {
    const { nx, ny } = this.data.grid;
    const mk = () => {
      const t = new THREE.DataTexture(new Uint8Array(nx * ny * 2), nx, ny, THREE.RGFormat, THREE.UnsignedByteType);
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      return t;
    };
    this.floodTexA = mk(); this.floodTexB = mk();
    const mask = new THREE.DataTexture(this.puMask, nx, ny, THREE.RedFormat, THREE.UnsignedByteType);
    mask.needsUpdate = true;
    const g = this.gridGeometry(2, 0.06);
    this.floodMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: this.timeUniform, A: { value: this.floodTexA }, B: { value: this.floodTexB }, M: { value: mask }, w: { value: 0 } },
      vertexShader: `
        uniform sampler2D A; uniform sampler2D B; uniform float w;
        attribute vec2 duv; varying vec2 vUv; varying vec3 vW;
        float cm(float c) { c *= 255.0; return c <= 200.0 ? c : 200.0 + (c - 200.0) * 10.0; }
        void main() {
          vUv = duv;
          float d = mix(cm(texture2D(A, duv).r), cm(texture2D(B, duv).r), w) / 100.0;
          vec3 p = position + vec3(0.0, d, 0.0);
          vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform sampler2D A; uniform sampler2D B; uniform sampler2D M; uniform float w; uniform float time;
        varying vec2 vUv; varying vec3 vW;
        float cm(float c) { c *= 255.0; return c <= 200.0 ? c : 200.0 + (c - 200.0) * 10.0; }
        void main() {
          vec2 a = texture2D(A, vUv).rg, b = texture2D(B, vUv).rg;
          float d = mix(cm(a.r), cm(b.r), w);
          if (d < 3.0 || texture2D(M, vUv).r < 0.5) discard; // only water inside PU
          float v = mix(a.g, b.g, w) * 255.0 / 50.0; // m/s
          vec3 shallow = vec3(0.36, 0.66, 0.90), deep = vec3(0.04, 0.22, 0.58);
          vec3 col = mix(shallow, deep, smoothstep(3.0, 90.0, d));
          float s = sin(vW.x * 0.55 + time * (1.2 + v * 6.0)) * sin(vW.z * 0.6 - time * (0.9 + v * 4.0));
          col += max(0.0, s) * min(1.0, v * 1.5 + 0.15) * 0.18;
          float alpha = mix(0.72, 0.93, smoothstep(3.0, 40.0, d));
          gl_FragColor = vec4(pow(col, vec3(2.2)), alpha);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(g, this.floodMat);
    mesh.renderOrder = 2;
    mesh.name = 'flood';
    this.scene.add(mesh);
  }

  setFlood(f: FloodFrames | null) {
    if (!this.floodTexA || !this.floodTexB || !this.floodMat) return;
    const mesh = this.scene.getObjectByName('flood');
    if (mesh) mesh.visible = !!f && this.options.flood;
    if (!f) return;
    if ((this.floodTexA.image.data as Uint8Array) !== f.a) { (this.floodTexA.image as { data: Uint8Array }).data = f.a; this.floodTexA.needsUpdate = true; }
    if ((this.floodTexB.image.data as Uint8Array) !== f.b) { (this.floodTexB.image as { data: Uint8Array }).data = f.b; this.floodTexB.needsUpdate = true; }
    this.floodMat.uniforms.w.value = f.w;
  }

  private buildTraffic() {
    this.traffic = new TrafficSim(this.data.roads, this.options.lowPower ? 120 : 260);
    this.traffic.spawn(this.traffic.target(), true);
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    this.trafficMesh = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), 1200);
    this.trafficMesh.castShadow = true;
    this.trafficMesh.count = 0;
    this.trafficMesh.frustumCulled = false;
    this.scene.add(this.trafficMesh);
  }

  private drawTraffic() {
    const t = this.traffic, mesh = this.trafficMesh;
    if (!t || !mesh) return;
    mesh.visible = this.options.traffic;
    if (!this.options.traffic) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    let k = 0;
    for (const v of t.vehs) {
      const p = t.pose(v);
      if (p.hidden) continue;
      const g = Math.max(0.05, v.grow);
      const ang = Math.atan2(p.hy, p.hx); // rotation about Y that turns +x towards the heading
      q.setFromAxisAngle(up, ang);
      const gz = this.H(p.x, p.y) + p.z;
      for (const part of v.t.parts(v.color)) {
        if (k >= 1200) break;
        const px = p.x + p.hx * part.off * g, py = p.y + p.hy * part.off * g;
        m.compose(this.w(px, py, gz + part.b * g), q, s.set(part.l * g, (part.h - part.b) * g, part.w * g));
        mesh.setMatrixAt(k, m);
        mesh.setColorAt(k, col.set(part.c));
        k++;
      }
    }
    mesh.count = k;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  /** white pigeons that take off together, circle and settle (display only) */
  private buildBirds() {
    const geo = new THREE.BufferGeometry();
    // a simple "V": two wings
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -0.9, 0.25, -0.1, 0, 0, -0.35, 0, 0, 0.35, 0.9, 0.25, -0.1, 0, 0, -0.35], 3));
    geo.computeVertexNormals();
    let total = 0;
    this.flocks = this.data.birds.map(([x, y], i) => { const n = 8 + (i % 6); total += n; return { x, y, r: 35 + (i % 5) * 12, phase: i * 37.7, n, alt: 18 + (i % 4) * 6 }; });
    this.birdMesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), total);
    this.birdMesh.frustumCulled = false;
    this.scene.add(this.birdMesh);
  }

  private drawBirds(t: number) {
    const mesh = this.birdMesh;
    if (!mesh) return;
    mesh.visible = this.options.birds;
    if (!this.options.birds) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    let k = 0;
    for (const f of this.flocks) {
      // each flock flies for 50 s every 3 minutes, on its own clock
      const cyc = (t + f.phase) % 180;
      const flying = cyc < 50;
      const lift = flying ? Math.min(1, cyc / 6, (50 - cyc) / 6) : 0;
      for (let b = 0; b < f.n; b++) {
        if (!flying) { m.makeScale(0, 0, 0); mesh.setMatrixAt(k++, m); continue; }
        const a = cyc * 0.35 + b * 0.5 + Math.sin(b * 12.9) * 0.3;
        const rr = f.r + Math.sin(b * 7.1 + cyc) * 6;
        const x = f.x + Math.cos(a) * rr, y = f.y + Math.sin(a) * rr;
        const h = this.H(f.x, f.y) + 2 + (f.alt + Math.sin(b * 3.3 + cyc * 0.8) * 3) * lift;
        const dirAng = Math.atan2(-Math.cos(a), -Math.sin(a));
        q.setFromEuler(new THREE.Euler(0, dirAng, 0));
        const flap = 0.5 + 0.5 * Math.sin(t * 14 + b * 2.1);
        m.compose(this.w(x, y, h), q, s.set(1.2, 0.3 + flap * 1.4, 1.2));
        mesh.setMatrixAt(k++, m);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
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

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    this.clock.update();
    const dt = Math.min(0.1, this.clock.getDelta());
    const t = this.clock.getElapsed();
    this.timeUniform.value = t;
    this.controls.update();
    if (this.traffic && this.options.traffic) {
      let r = dt;
      while (r > 1e-4) { const h = Math.min(0.05, r); this.traffic.step(h); r -= h; }
    }
    this.drawTraffic();
    this.drawBirds(t);
    this.fitShadow();
    this.tiltH.enabled = this.tiltV.enabled = this.options.tilt;
    this.composer.render();
    this.onFrame?.();
  };

  /** fly to the whole campus */
  puCentre() {
    const p = this.data.pu;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    return this.w((x0 + x1) / 2, (y0 + y1) / 2, 0);
  }

  home() {
    this.controls.target.copy(this.puCentre());
    const az = THREE.MathUtils.degToRad(15);
    const R = 3000;
    this.camera.position.set(Math.sin(az) * R * Math.SQRT1_2, R * Math.SQRT1_2, Math.cos(az) * R * Math.SQRT1_2).add(this.controls.target);
    this.camera.zoom = this.fitZoom();
    this.camera.updateProjectionMatrix();
  }

  /** zoom that shows the whole campus */
  fitZoom() {
    const p = this.data.pu;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const aspect = this.el.clientWidth / Math.max(1, this.el.clientHeight);
    return Math.min((1400 * aspect) / ((x1 - x0) * 1.16), 1400 / ((y1 - y0) * 0.8 * 1.2));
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
