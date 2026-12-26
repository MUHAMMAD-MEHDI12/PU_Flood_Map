import * as T from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

// One bounded mirror beneath the Gate 1 markings. Distort the reflected view
// in pavement coordinates so shallow wet patches stay anchored as you turn.
export function wetRoad(scene, low) {
  const mesh = new Reflector(new T.PlaneGeometry(9.47, 131.1), {
    textureWidth: low ? 256 : 512,
    textureHeight: low ? 144 : 288,
    multisample: 0,
    clipBias: 0.001,
  });
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.043, -47.27);
  mesh.visible = false;
  mesh.renderOrder = -1;
  const mat = mesh.material;
  mat.transparent = true;
  mat.depthWrite = false;
  mat.uniforms.wetness = { value: 0 };
  mat.vertexShader = `
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec2 pavement;
    void main(){
      pavement=position.xy;
      projected=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  mat.fragmentShader = `
    uniform sampler2D tDiffuse;
    uniform float wetness;
    varying vec4 projected;
    varying vec2 pavement;
    float rand2(vec2 p){
      vec3 f=fract(vec3(p.xyx)*.1331);
      f+=dot(f,f.yzx+21.42);
      return fract((f.x+f.y)*f.z);
    }
    float noise(vec2 p){
      vec2 q=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(rand2(q),rand2(q+vec2(1,0)),f.x),
        mix(rand2(q+vec2(0,1)),rand2(q+1.),f.x),f.y);
    }
    void main(){
      vec2 p=pavement*vec2(1.8,.56);
      float n=noise(p)*.65+noise(p*4.4)*.25+noise(p*14.)*.1;
      float ripple=noise(pavement*vec2(14.,61.))-.5;
      vec2 uv=projected.xy/projected.w+vec2(ripple*.009,(n-.5)*.028+ripple*.032);
      vec3 c=texture2D(tDiffuse,uv).rgb;
      float opacity=(.11+.36*smoothstep(.27,.7,n))*wetness*smoothstep(0.,5.,65.55-abs(pavement.y));
      gl_FragColor=vec4(c,opacity);
      #include <colorspace_fragment>
    }`;
  mesh.geometry.addEventListener('dispose', () => mesh.getRenderTarget().dispose());
  const reflect = mesh.onBeforeRender;
  let last = -1;
  mesh.onBeforeRender = function (...args) {
    const now = performance.now();
    if (now - last < (low ? 100 : 48) && last >= 0) return;
    reflect.apply(this, args);
    last = now;
  };
  scene.add(mesh);
  return (x, z, storm, cam) => {
    mesh.visible = storm > 0.04 && Math.abs(x) < 32 && z > -130 && z < 38 && cam.position.y < 14;
    mat.uniforms.wetness.value = storm;
  };
}
