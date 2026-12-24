import * as T from 'three';
import type { Mini } from './engine';
import type { Destination } from './destinations';

// Keep the marker tied to the actual map while users pan, orbit and zoom.
export function highlight(m: Mini, d: Destination, pin: HTMLElement, wide: boolean) {
  const { camera: cam, controls } = m;
  const pos = (x: number, y: number, up = 0) => m.w(x, y, m.H(x, y) + up);
  const roof = m.data.buildings[d.building];
  const centre = pos(d.x, d.y, roof.h + 2);
  const pts = d.route.map(([x, y]) => pos(x, y, 2));
  const items = new T.Group();
  const shape = new T.Shape();
  for (let i = 0; i < roof.r.length; i += 2) {
    const a = roof.r[i] - m.cx,
      b = roof.r[i + 1] + m.cz;
    if (!i) shape.moveTo(a, b);
    else shape.lineTo(a, b);
  }
  const patch = new T.Mesh(
    new T.ShapeGeometry(shape).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: '#fcad37',
      transparent: true,
      opacity: 0.8,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  patch.position.y = centre.y - 1;
  patch.renderOrder = 101;
  items.add(patch);
  const line = new T.CurvePath<T.Vector3>();
  for (let i = 1; i < pts.length; i++) line.add(new T.LineCurve3(pts[i - 1], pts[i]));
  for (const [radius, color, order] of [
    [wide ? 9 : 3, 0xfffaf1, 98],
    [wide ? 5.5 : 1.85, 0x006a6a, 99],
  ]) {
    const trail = new T.Mesh(
      new T.TubeGeometry(line, Math.ceil(line.getLength() / 2), radius, 5, false),
      new T.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true }),
    );
    trail.renderOrder = order;
    items.add(trail);
  }
  const origin = new T.Mesh(
    new T.SphereGeometry(14),
    new T.MeshBasicMaterial({ color: '#0d4b49', depthTest: false, transparent: true }),
  );
  origin.position.copy(pts[0]);
  origin.renderOrder = 102;
  items.add(origin);
  m.scene.add(items);
  m.home();
  const bounds = wide ? [...pts, centre] : [centre];
  cam.updateMatrixWorld();
  const frame = new T.Box3().setFromPoints(
    bounds.map((p) => p.clone().applyMatrix4(cam.matrixWorldInverse)),
  );
  const target = frame.getCenter(new T.Vector3()).applyMatrix4(cam.matrixWorld);
  const size = frame.getSize(new T.Vector3());
  const w = innerWidth < 680 ? 0.73 : 0.6,
    h = innerWidth < 680 ? 0.37 : 0.5;
  cam.zoom = Math.min(
    7,
    ((cam.right - cam.left) * w) / Math.max(1, size.x),
    ((cam.top - cam.bottom) * h) / Math.max(1, size.y),
  );
  const right = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const up = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const offset = target.clone().sub(controls.target);
  if (innerWidth >= 680) offset.addScaledVector(right, (-0.115 * (cam.right - cam.left)) / cam.zoom);
  else offset.addScaledVector(up, (0.1 * (cam.top - cam.bottom)) / cam.zoom);
  controls.target.add(offset);
  cam.position.add(offset);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const point = new T.Vector3();
  m.onFrame = () => {
    point.copy(centre).project(cam);
    pin.style.transform =
      'translate(' +
      Math.round(((point.x + 1) * innerWidth) / 2) +
      'px,' +
      Math.round(((1 - point.y) * innerHeight) / 2) +
      'px) translate(-50%, -100%)';
  };
  m.onFrame();
  return () => {
    m.onFrame = undefined;
    m.scene.remove(items);
    items.children.forEach((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  };
}
