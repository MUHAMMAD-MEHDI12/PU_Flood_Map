import * as T from 'three';

// Brick courses, weathering and ground grime drawn from world position, so
// every wall keeps the same brick size whatever the length of its panel.
export function masonry(material, { brick = true } = {}) {
  const before = material.onBeforeCompile;
  const key = before.toString().length;
  material.customProgramCacheKey = () => 'pu-masonry-' + brick + key;
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    shader.vertexShader =
      'varying vec3 puW;varying vec3 puN;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
    vec4 puP=vec4(transformed,1.);vec3 puM=normal;
    #ifdef USE_INSTANCING
     puP=instanceMatrix*puP;
     mat3 puI=mat3(instanceMatrix);puM/=vec3(dot(puI[0],puI[0]),dot(puI[1],puI[1]),dot(puI[2],puI[2]));puM=puI*puM;
    #endif
    puW=(modelMatrix*puP).xyz;puN=normalize(mat3(modelMatrix)*puM);`,
      );
    shader.fragmentShader =
      `varying vec3 puW;varying vec3 puN;
   float puHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float puNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(puHash(i),puHash(i+vec2(1,0)),f.x),mix(puHash(i+vec2(0,1)),puHash(i+1.),f.x),f.y);}
   ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    {
     vec3 c=diffuseColor.rgb;
     if(abs(puN.y)<.6){
      vec2 q=vec2(abs(puN.x)>abs(puN.z)?puW.z/max(.3,abs(puN.x)):puW.x/max(.3,abs(puN.z)),puW.y);
      float stain=puNoise(vec2(q.x*1.7,q.y*.22))*.6+puNoise(q*.55)*.4;
      ${
        brick
          ? `if(c.r>c.b*1.75&&c.r>c.g*1.6&&c.r<.72){
       vec2 s=q/vec2(.235,.082);float row=floor(s.y);s.x+=mod(row,2.)*.5;
       vec2 id=vec2(floor(s.x),row),f=fract(s);
       float w=max(fwidth(s.x),fwidth(s.y)),fade=1.-smoothstep(.35,1.1,w);
       float tone=puHash(id);
       float mortar=1.-step(.055,f.x)*step(.13,f.y);
       vec3 clay=c*(.78+.42*tone)*mix(vec3(1.),vec3(1.08,.93,.86),puHash(id+7.));
       clay=mix(clay,vec3(.44,.38,.32),mortar*.62);
       c=mix(c*.96,clay,fade);
      }`
          : ''
      }
      c*=.84+.24*stain;
      c*=mix(.72,1.,smoothstep(-.1,1.1,puW.y));
     }else c*=.9+.16*puNoise(puW.xz*.7);
     c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.8);
     diffuseColor.rgb=c;
    }`,
      );
  };
  material.needsUpdate = true;
  return material;
}

export function worldTexture(material, size) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      #ifdef USE_INSTANCING
       vMapUv=(modelMatrix*instanceMatrix*vec4(position,1.)).xz/${size.toFixed(1)};
      #else
       vMapUv=(modelMatrix*vec4(position,1.)).xz/${size.toFixed(1)};
      #endif`,
    );
  };
  material.customProgramCacheKey = () => 'pu-world-' + size;
  return material;
}

// A window: aluminium frame, two sliding panes, curtain and reflected sky.
export function windowTexture() {
  const el = document.createElement('canvas');
  el.width = 256; el.height = 256;
  const g = el.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 60, 256);
  sky.addColorStop(0, '#9fb9c8'); sky.addColorStop(0.42, '#5d7888'); sky.addColorStop(0.5, '#33454f'); sky.addColorStop(1, '#1b262c');
  g.fillStyle = sky; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#c9bda633'; g.fillRect(12, 12, 46, 232); g.fillRect(196, 12, 48, 232);
  for (let i = 0; i < 6; i++) { g.fillStyle = '#e9dfcb18'; g.fillRect(14 + i * 8, 12, 3, 232); g.fillRect(198 + i * 8, 12, 3, 232); }
  g.fillStyle = '#ffffff20'; g.beginPath(); g.moveTo(70, 12); g.lineTo(112, 12); g.lineTo(40, 244); g.lineTo(12, 244); g.lineTo(12, 200); g.fill();
  g.strokeStyle = '#d4d3cd'; g.lineWidth = 13; g.strokeRect(6, 6, 244, 244);
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 72); g.lineTo(256, 72); g.stroke();
  g.strokeStyle = '#00000055'; g.lineWidth = 4; g.strokeRect(14, 14, 228, 228);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

// A tree crown built from leaf sprays, in place of a faceted ball.
export function crown(count) {
  const pos = [], norm = [], uv = [], index = [];
  const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count, t = i * 2.39996, r = Math.sqrt(1 - y * y), d = 0.62 + 0.3 * rnd();
    v.set(r * Math.cos(t), y, r * Math.sin(t));
    a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(v).normalize();
    b.crossVectors(v, a).applyAxisAngle(a, (rnd() - 0.5) * 1.1);
    const s = 0.4 + 0.15 * rnd(), base = pos.length / 3;
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = v.x * d + (a.x * e + b.x * f) * s, Y = v.y * d + (a.y * e + b.y * f) * s, z = v.z * d + (a.z * e + b.z * f) * s;
      pos.push(x, Y, z);
      const n = Math.hypot(x, Y + 0.35, z) || 1;
      norm.push(x / n, (Y + 0.35) / n, z / n);
      uv.push((e + 1) / 2, (f + 1) / 2);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}
export function leafTexture() {
  const el = document.createElement('canvas');
  el.width = el.height = 256;
  const g = el.getContext('2d');
  let seed = 77;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 330; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 112, x = 128 + r * Math.cos(a), y = 128 + r * Math.sin(a), l = 9 + rnd() * 11;
    const tone = 130 + Math.floor(rnd() * 120);
    g.fillStyle = `rgb(${tone},${tone + 5},${tone - 25})`;
    g.save(); g.translate(x, y); g.rotate(a + (rnd() - 0.5) * 2.2);
    g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, 6.3); g.fill();
    g.strokeStyle = '#00000030'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke();
    g.restore();
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return map;
}
