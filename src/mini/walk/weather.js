import { wetRoad } from './reflections';
import * as T from 'three';
import { Pieces } from '../students';
import { inside } from './places';

export function weather(scene, low) {
  const mirror = wetRoad(scene, low);
  const sun = new T.DirectionalLight('#fff0d1', 2.15),
    sky = new T.HemisphereLight('#fffaff', '#ffe2bb', 1.86);
  sun.castShadow = !low;
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 0.1, far: 155 });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.031;
  sun.shadow.bias = -0.00028;
  scene.add(sun, sun.target, sky);
  // Keep the view clear in both weather modes. Rain and wet surfaces do not need distance fog.
  scene.fog = null;
  const uniforms = { clock: { value: 0 }, storm: { value: 0 }, flash: { value: 0 } };
  const dome = new T.Mesh(
    new T.SphereGeometry(300, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform float clock,storm,flash;
  float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
  float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
   vec3 d=normalize(ray);float y=max(.0,d.y);
   vec2 p=d.xz*2.08/(y+.085)+vec2(clock*.021,0.);
   float n=0.,a=.54;
   for(int i=0;i<6;i++){n+=noise(p)*a;p=mat2(1.6,-1.22,1.22,1.6)*p;a*=.51;}
   vec3 horizon=mix(vec3(.34,.66,.97),vec3(.255,.33,.419),storm);
   vec3 air=mix(vec3(.064,.374,.811),vec3(.025,.045,.077),storm);
   vec3 cloud=mix(mix(vec3(.56,.715,.87),vec3(1.,.99,.96),smoothstep(.49,.72,n)),mix(vec3(.23,.274,.34),vec3(.019,.028,.055),smoothstep(.37,.75,n)),storm);
   vec3 col=mix(air,cloud,smoothstep(.48-storm*.3,.68-storm*.24,n));
   col=mix(horizon,col,1.-exp(-6.2*y));
   gl_FragColor=vec4(col+flash*.42,1.);
   #include <colorspace_fragment>
  }`,
    }),
  );
  // Draw the background before opaque objects, regardless of their distance.
  dome.renderOrder = -1000;
  dome.material.depthTest = false;
  scene.add(dome);
  const leaves = new Pieces(340, new T.OctahedronGeometry(0.5)),
    drops = new Pieces(low ? 535 : 1460, new T.BoxGeometry()),
    rings = new Pieces(150, new T.RingGeometry(0.45, 0.5, 15));
  const wet = new Pieces(80, new T.CircleGeometry(0.5, 18));
  for (const p of [drops, rings, wet]) {
    p.material.dispose();
    p.material = new T.MeshBasicMaterial({ transparent: true, opacity: 0.39, depthWrite: false });
  }
  const bolt = new T.Line(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xe3f4ff, transparent: true, fog: false }),
  );
  scene.add(leaves, drops, rings, wet, bolt);
  const m = new T.Matrix4(),
    noFlash = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let storm = 0,
    next = 0,
    light = 0,
    near = [],
    last = -1;
  function draw(x, z, t, dt, rain, world, camera) {
    storm += ((rain ? 1 : 0) - storm) * (1 - Math.exp(-dt * 2.8));
    if (!rain) next = t + 3.2;
    if (!noFlash && storm > 0.9 && t > next) {
      next = t + 9 + Math.random() * 10;
      light = 0.8;
      const dir = camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
      let a = x + dir.x * 98 + dir.z * 32,
        b = z + dir.z * 98 - dir.x * 32;
      const pts = [];
      for (let k = 0; k < 19; k++) {
        pts.push(new T.Vector3(a, 3 + k * 2.47, b));
        a += Math.random() * 6 - 3;
        b += Math.random() * 6 - 3;
      }
      bolt.geometry.dispose();
      bolt.geometry = new T.BufferGeometry().setFromPoints(pts);
    }
    light *= Math.exp(-dt * 5.7);
    bolt.visible = light > 0.06;
    bolt.material.opacity = light * 1.25;
    uniforms.clock.value = t;
    uniforms.storm.value = storm;
    uniforms.flash.value = light;
    dome.position.copy(camera.position);
    sun.position.set(x - 27, 48, z + 28);
    sun.target.position.set(x, 0, z);
    sun.intensity = 2.14 - 1.88 * storm + light;
    sky.intensity = 1.81 - 0.37 * storm + light;
    sky.color.setRGB(1 - 0.29 * storm, 0.96 - 0.13 * storm, 1);
    sky.groundColor.setRGB(0.91 - 0.65 * storm, 0.78 - 0.44 * storm, 0.63 - 0.17 * storm);
    mirror(x, z, storm, camera);
    world.roadMat.color.setScalar(1 - 0.48 * storm);
    world.roadMat.specular.setScalar(0.034 + 0.45 * storm);
    drops.count = leaves.count = rings.count = wet.count = 0;
    if (t - last > 0.45 || last < 0) {
      near = world.grove.filter(([a, b]) => Math.hypot(x - a, z - b) < 39).slice(0, 48);
      last = t;
    }
    for (const [a, b, r, id] of near)
      for (let j = 0; j < 7; j++) {
        const seed = j * 17 + id,
          f = (t * (0.128 + 0.021 * (j % 3)) + seed * 0.6563) % 1;
        leaves.part(
          m,
          ['#d27b1f', '#f8b734', '#a88b29', '#c64c21'][seed % 4],
          a + r * Math.sin(seed) + Math.sin(t * 1.47 + seed) + f * 1.66,
          0.07 + (1 - f) * (2.93 + r),
          b + r * Math.cos(seed) + 0.71 * Math.cos(t + seed),
          0.171,
          0.036,
          0.109,
          t + seed,
          3 * t + seed,
          t * 2,
        );
      }
    if (storm > 0.025 && !world.passage.at(x, z)?.covered) {
      drops.material.opacity = 0.37 * storm;
      rings.material.opacity = 0.46 * storm;
      wet.material.opacity = 0.27 * storm;
      const N = drops.instanceMatrix.count;
      for (let i = 0; i < N; i++) {
        const a = Math.floor(x / 26) * 26,
          b = Math.floor(z / 26) * 26;
        const u = x + ((i * 13.547 + 10000 * 36 - x + t * 2.05) % 36) - 18,
          v = z + ((i * 23.3801 + 10000 * 36 - z) % 36) - 18;
        const y = 14 - ((i * 9.317 + t * 17) % 14);
        if (y > 5.58 || !inside(u, v))
          drops.part(
            m,
            '#c9eaff',
            u,
            y + (world.passage.at(u, v)?.floor ?? 0),
            v,
            0.012,
            0.55,
            0.012,
            0,
            0,
            0.13,
          );
        if (i < 142) {
          const f = (t * 1.84 + i * 0.727) % 1,
            px = Math.floor(x / 8) * 8 + Math.sin(i * 14.7) * 15,
            pz = Math.floor(z / 8) * 8 + Math.cos(i * 13.43) * 15;
          if (!inside(px, pz)) rings.part(m, '#c6eeff', px, 0.09, pz, 0.375 * f, 0.375 * f, 1, -1.571);
        }
        if (i < 69) {
          const px = a + Math.sin(i * 2.4) * 30,
            pz = b + Math.cos(i * 3.3) * 30;
          if (!inside(px, pz) && !(Math.abs(px) < 7 && pz > -114 && pz < 13))
            wet.part(m, '#9dbcd1', px, 0.075, pz, 1.46 + (i % 3), 0.88 + (i % 2), 1, -1.571, 0, i);
        }
      }
    }
    for (const p of [drops, leaves, rings, wet]) p.finish();
  }
  return draw;
}
