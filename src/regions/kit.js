import * as T from "three";

// Bake parts in model space, then draw one indexed mesh per surface per tile.
// Reuse unit solids; no per-board Object3D, material or draw call.
const cube = new T.BoxGeometry(),
  orb = new T.SphereGeometry(1, 10, 7),
  pebble = new T.DodecahedronGeometry(),
  cylinders = new Map();
const up = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  q = new T.Quaternion(),
  scale = new T.Vector3(),
  rgb = new T.Color();
function cylinder(n, taper) {
  const key = `${n}:${taper}`;
  if (!cylinders.has(key))
    cylinders.set(key, new T.CylinderGeometry(taper, 1, 1, n));
  return cylinders.get(key);
}
export function kit(detailed) {
  const surfaces = new Map();
  let root = new T.Matrix4();
  const matrix = new T.Matrix4(),
    normal = new T.Matrix3();
  function buffer(key = "paint") {
    if (!surfaces.has(key))
      surfaces.set(key, { pos: [], norm: [], col: [], uv: [], idx: [] });
    return surfaces.get(key);
  }
  function place(x, y, z, angle, size, fn) {
    const prev = root;
    root = new T.Matrix4()
      .makeRotationY(angle)
      .scale(scale.setScalar(size))
      .setPosition(x, y, z)
      .premultiply(prev);
    fn();
    root = prev;
  }
  function part(g, x, y, z, w, h, d, color, mat, rotation) {
    const b = buffer(mat),
      base = b.pos.length / 3;
    matrix
      .compose(v.set(x, y, z), rotation || q.identity(), scale.set(w, h, d))
      .premultiply(root);
    normal.getNormalMatrix(matrix);
    rgb.set(color);
    const { position, normal: n, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix);
      b.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      b.norm.push(v.x, v.y, v.z);
      b.col.push(rgb.r, rgb.g, rgb.b);
      const wx = Math.abs(n.getX(i)) > 0.8,
        top = Math.abs(n.getY(i)) > 0.8;
      b.uv.push(
        (uv.getX(i) * (wx ? d : w)) / 3,
        (uv.getY(i) * (top ? d : h)) / 3,
      );
    }
    const index = g.index?.array;
    for (let i = 0; i < (index?.length ?? position.count); i++)
      b.idx.push(base + (index ? index[i] : i));
  }
  function box(x, y, z, w, h, d, c, m, rx = 0, ry = 0, rz = 0) {
    part(
      cube,
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      m,
      q.setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
    );
  }
  function post(x, y, z, r, h, c, top = 1, n = 12, m) {
    part(cylinder(n, top), x, y, z, r, h, r, c, m);
  }
  function beam(a, b, r, c, square = false, mat) {
    const dir = v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = dir.length();
    if (length < 0.0001) return;
    q.setFromUnitVectors(up, dir.normalize());
    part(
      square ? cube : cylinder(7, 1),
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      length,
      r,
      c,
      mat,
      q,
    );
  }
  function ball(x, y, z, w, h, d, c, rough = false, mat) {
    part(rough ? pebble : orb, x, y, z, w, h, d, c, mat);
  }
  function sheet(a, b, c, d, color, mat, u = 1, t = 1, left = 0, bottom = 0) {
    const dest = buffer(mat),
      i = dest.pos.length / 3;
    const n = new T.Triangle(...[a, b, c].map((p) => new T.Vector3(...p)))
      .getNormal(new T.Vector3())
      .transformDirection(root);
    rgb.set(color);
    for (const p of [a, b, c, d]) {
      v.fromArray(p).applyMatrix4(root);
      dest.pos.push(v.x, v.y, v.z);
      dest.norm.push(n.x, n.y, n.z);
      dest.col.push(rgb.r, rgb.g, rgb.b);
    }
    dest.uv.push(left, bottom, u, bottom, u, t, left, t);
    dest.idx.push(i, i + 1, i + 2);
    if (c.some((v, index) => v !== d[index])) dest.idx.push(i, i + 2, i + 3);
  }
  function finish(materials) {
    const group = new T.Group();
    for (const [key, b] of surfaces) {
      const g = new T.BufferGeometry();
      for (const [name, arr, k] of [
        ["position", b.pos, 3],
        ["normal", b.norm, 3],
        ["color", b.col, 3],
        ["uv", b.uv, 2],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(arr, k));
      g.setIndex(b.idx);
      const mesh = new T.Mesh(g, materials[key]);
      mesh.castShadow = mesh.receiveShadow = detailed;
      group.add(mesh);
    }
    surfaces.clear();
    return group;
  }
  return { box, post, ball, beam, sheet, place, finish, detailed };
}

export const sides = [-1, 1];
export const tau = 2 * Math.PI;
export function gable(k, w, d, y, rise, color, mat, thickness = 0.23) {
  for (const s of sides)
    k.box(
      (s * w) / 2,
      y + rise / 2,
      0,
      Math.hypot(w, rise) + 0.08,
      thickness,
      2 * d,
      color,
      mat,
      0,
      0,
      -s * Math.atan2(rise, w),
    );
  for (const s of sides)
    k.sheet(
      [-w, y, s * (d - 0.65)],
      [w, y, s * (d - 0.65)],
      [0, y + rise, s * (d - 0.65)],
      [0, y + rise, s * (d - 0.65)],
      0x684036,
      "wood",
      w * 0.6,
      rise * 0.4,
    );
}
export function rail(k, x, z, len, height = 1) {
  const n = Math.ceil(len / 2);
  for (let i = 0; i <= n; i++)
    k.post(x, height / 2, z - len / 2 + (i * len) / n, 0.065, height, 0x55372a);
  for (const y of [0.45, height]) k.box(x, y, z, 0.09, 0.09, len, 0xa96839);
}
