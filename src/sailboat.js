import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One shared hull, rig and curved sails for all the boats on the lake.
export function sailboat(fade) {
  const parts = [];
  function add(g, color) {
    const { count } = g.attributes.position;
    const rgb = new T.Color(color),
      c = new T.BufferAttribute(new Float32Array(count * 3), 3);
    for (let i = 0; i < count; i++) c.setXYZ(i, rgb.r, rgb.g, rgb.b);
    g.setAttribute("color", c);
    parts.push(g);
  }
  function surface(u, v, point, color) {
    const g = new T.PlaneGeometry(1, 1, u, v);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++)
      position.setXYZ(i, ...point(uv.getX(i), uv.getY(i)));
    g.computeVertexNormals();
    add(g, color);
  }
  function spar(start, end, r, color) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end),
      dir = b.clone().sub(a);
    add(
      new T.CylinderGeometry(r, r, dir.length(), 8)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            dir.normalize(),
          ),
        )
        .translate(...a.lerp(b, 0.5)),
      color,
    );
  }
  for (const side of [-1, 1]) {
    const hull = (u, t) => [
      (u - 0.5) * (4.3 + t * 0.9),
      -0.48 + t * 0.98 + 0.19 * (2 * u - 1) ** 2,
      side * (0.4 + 0.48 * t) * (0.95 * Math.sin(u * Math.PI) + 0.44 * (1 - u)),
    ];
    for (const [lo, hi, color] of [
      [0, 0.53, 0x853721],
      [0.53, 0.72, 0x143d57],
      [0.72, 0.93, 0xfff0cb],
      [0.93, 1, 0x733822],
    ])
      surface(24, 1, (u, t) => hull(u, lo + (hi - lo) * t), color);
    surface(
      24,
      1,
      (u, t) => {
        const [x, y, z] = hull(u, 1);
        return [x, y, z * t];
      },
      0xbb824b,
    );
    const top = side === 1 ? 4.46 : 4.95;
    const sail = (u, t) => [
      side * (0.09 + 2.1 * u * (1 - t)),
      0.94 + t * (top - 0.94) + 0.14 * u * (1 - t),
      (0.41 * Math.sin(u * Math.PI) + 0.24 * u) * (1 - t),
    ];
    for (const [lo, hi, color] of [
      [0, 0.05, 0x993621],
      [0.05, 0.12, 0xe59935],
      [0.12, 0.16, 0xfffcda],
      [0.16, 0.24, 0xcf502b],
      [0.24, 1, 0xfff7df],
    ])
      surface(12, 5, (u, t) => sail(u, lo + t * (hi - lo)), color);
    spar([0, 0.94, 0], sail(1, 0), 0.026, 0x864620);
    spar([0, top, 0], [side * 2.52, 0.68, 0], 0.012, 0x4e4038);
  }
  spar([0, 0.46, 0], [0, 5.34, 0], 0.049, 0x60381e);
  surface(
    8,
    1,
    (u, v) => [-0.77 * u, 5.32 - 0.31 * v * (1 - u), 0.08 * Math.sin(u * 6)],
    0xc53520,
  );
  surface(
    1,
    1,
    (u, v) => [
      -2.15 - 0.45 * v,
      -0.29 + 0.98 * v,
      (u - 0.5) * (0.35 + 0.42 * v),
    ],
    0x6a4024,
  );
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.81,
  });
  m.onBeforeCompile = fade;
  const boat = new T.Mesh(mergeGeometries(parts), m);
  boat.castShadow = boat.receiveShadow = true;
  return boat;
}
