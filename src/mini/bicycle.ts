import * as T from 'three';

// Local +X points forward. Wheel and crank phases are measured in radians.
export function bicycle() {
  const root = new T.Group(),
    steer = new T.Group();
  root.add(steer);
  steer.position.set(0.56, 0.35, 0);
  const navy = 0x132842,
    teal = 0x058778,
    rubber = 0x17212a,
    chrome = 0xc4d4d9,
    tan = 0xb87850,
    gold = 0xffab24;
  const mat = new Map<number, T.MeshStandardMaterial>();
  const sphere = new T.SphereGeometry(1, 14, 10),
    cylinder = new T.CylinderGeometry(1, 1, 1, 9);
  function mesh(parent: T.Object3D, g: T.BufferGeometry, c: number) {
    if (!mat.has(c))
      mat.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: c === chrome ? 0.6 : 0 }));
    const obj = new T.Mesh(g, mat.get(c)!);
    parent.add(obj);
    return obj;
  }
  const v = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);
  function oval(c: number, x: number, y: number, z: number, a: number, b: number, d: number, parent: T.Object3D = root) {
    const o = mesh(parent, sphere, c);
    o.position.set(x, y, z);
    o.scale.set(a, b, d);
    return o;
  }
  const up = v(0, 1);
  function join(o: T.Mesh, a: T.Vector3, b: T.Vector3, r: number) {
    o.position.lerpVectors(a, b, 0.5);
    o.scale.set(r, a.distanceTo(b), r);
    o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    return o;
  }
  const tube = (a: T.Vector3, b: T.Vector3, r: number, c: number, p: T.Object3D = root) =>
    join(mesh(p, cylinder, c), a, b, r);
  function wheel(parent: T.Object3D, x: number, y: number) {
    const w = new T.Group();
    parent.add(w);
    w.position.set(x, y, 0);
    for (const [r, t, c] of [
      [0.324, 0.026, rubber],
      [0.294, 0.012, chrome],
    ])
      mesh(w, new T.TorusGeometry(r, t, 8, 36), c);
    for (let i = 0; i < 16; i++)
      tube(
        v(0, 0, i % 2 ? 0.028 : -0.028),
        v(0.29 * Math.cos((i * Math.PI) / 8), 0.29 * Math.sin((i * Math.PI) / 8)),
        0.003,
        chrome,
        w,
      );
    tube(v(0, 0, -0.072), v(0, 0, 0.072), 0.027, navy, w);
    return w;
  }
  const front = wheel(steer, 0, 0),
    rear = wheel(root, -0.56, 0.35);
  const seat = v(-0.2, 0.88),
    crank = v(0, 0.34),
    neck = v(0.4, 0.89);
  tube(seat, neck, 0.027, teal);
  tube(crank, neck, 0.037, teal);
  tube(crank, seat, 0.03, teal);
  tube(seat, v(-0.23, 1), 0.022, chrome);
  oval(rubber, -0.21, 0.98, 0, 0.15, 0.045, 0.1);
  tube(v(-0.56, 0.35, 0.06), v(0, 0.4, 0.06), 0.009, rubber);
  tube(v(-0.56, 0.35, 0.06), v(0, 0.26, 0.06), 0.009, rubber);
  mesh(root, new T.TorusGeometry(0.09, 0.012, 6, 24), navy).position.set(0, 0.34, 0.06);
  tube(v(-0.16, 0.54), v(-0.15, 0.74), 0.023, chrome, steer);
  tube(v(-0.15, 0.74, -0.315), v(-0.15, 0.74, 0.315), 0.018, rubber, steer);
  oval(0xfff2bd, -0.09, 0.7, 0, 0.055, 0.045, 0.05, steer);
  const torso = oval(0x20558b, -0.075, 1.31, 0, 0.165, 0.35, 0.214);
  torso.rotation.z = -0.37;
  oval(navy, -0.185, 1.04, 0, 0.17, 0.14, 0.173);
  oval(tan, 0.078, 1.61, 0, 0.084, 0.115, 0.085);
  oval(tan, 0.116, 1.755, 0, 0.126, 0.155, 0.123);
  oval(0x251c1d, 0.09, 1.822, 0, 0.144, 0.118, 0.143);
  oval(0x172745, 0.085, 1.887, 0, 0.162, 0.102, 0.156);
  oval(teal, 0.12, 1.91, 0, 0.159, 0.09, 0.15);
  oval(gold, -0.302, 1.366, 0, 0.143, 0.26, 0.203).rotation.z = -0.32;
  oval(0xc87a20, -0.407, 1.29, 0, 0.075, 0.12, 0.172).rotation.z = -0.32;
  tube(v(-0.47, 1.324, -0.12), v(-0.47, 1.324, 0.12), 0.014, 0xfff2ca);
  const legs = [-1, 1].map((side) => {
    const z = side * 0.122;
    tube(v(-0.56, 0.35, side * 0.06), seat, 0.015, teal);
    tube(v(-0.56, 0.35, side * 0.06), crank, 0.016, teal);
    tube(v(0, 0, 0.063 * side), v(-0.16, 0.54, 0.02 * side), 0.018, teal, steer);
    oval(tan, 0.119, 1.736, side * 0.118, 0.033, 0.043, 0.024);
    tube(v(-0.17, 1.34, side * 0.184), v(0.02, 1.59, side * 0.153), 0.03, navy);
    const elbow = v(0.195, 1.292, side * 0.261);
    tube(v(0.02, 1.523, side * 0.168), elbow, 0.068, 0x20558b);
    const arm = mesh(root, cylinder, tan);
    oval(navy, -0.15, 0.74, side * 0.259, 0.052, 0.044, 0.048, steer);
    const hip = v(-0.19, 1.04, z),
      thigh = mesh(root, cylinder, navy),
      shin = mesh(root, cylinder, 0x253955);
    const shoe = oval(0xf0ece3, 0, 0, 0, 0.123, 0.055, 0.059),
      pedal = mesh(root, cylinder, rubber);
    const kneeCap = oval(navy, 0, 0, 0, 0.074, 0.073, 0.072);
    return (phase: number) => {
      const ankle = v(side * 0.159 * Math.cos(phase) - 0.046, 0.437 + side * 0.159 * Math.sin(phase), z);
      const axis = ankle.clone().sub(hip),
        knee = hip
          .clone()
          .lerp(ankle, 0.5)
          .addScaledVector(v(-axis.y, axis.x).normalize(), Math.sqrt(Math.max(0, 0.424 ** 2 - axis.lengthSq() / 4)));
      kneeCap.position.copy(knee);
      join(thigh, hip, knee, 0.081);
      join(shin, knee, ankle, 0.058);
      shoe.position.copy(ankle).add(v(0.037, -0.03));
      join(pedal, v(0, 0.34, z * 0.66), ankle.clone().add(v(0.046, -0.097)), 0.018);
      join(
        arm,
        elbow,
        v(-0.15, 0.74, 0.259 * side)
          .applyQuaternion(steer.quaternion)
          .add(steer.position),
        0.043,
      );
    };
  });
  let phase = 0;
  return {
    root,
    animate(distance: number, turn: number, pedalling: boolean) {
      steer.rotation.y = turn * 0.32;
      front.rotation.z -= distance / 0.35;
      rear.rotation.z = front.rotation.z;
      if (pedalling) phase -= distance * 2.1;
      for (const leg of legs) leg(phase);
    },
  };
}
