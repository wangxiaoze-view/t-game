import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const tau = Math.PI * 2,
  steel = 0xc0c9cc,
  black = 0x202731,
  rubber = 0x161b22,
  white = 0xfffaf0,
  navy = 0x103253,
  gold = 0xefaa45,
  red = 0xc82c24;
export const sides = [-1, 1];
export function group(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  parent?.add(o);
  o.position.set(x, y, z);
  return o;
}
export function mesh(root, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat);
  root.add(o);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function finishes(sky) {
  // A small reflection probe, shared by the showroom and the active vehicle.
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 384;
  canvas.getContext("2d").drawImage(sky.image, 0, 0, 768, 384);
  const envMap = new T.CanvasTexture(canvas);
  envMap.mapping = T.EquirectangularReflectionMapping;
  envMap.colorSpace = T.SRGBColorSpace;
  const surface = (roughness, metalness, extra = {}) =>
    new T.MeshStandardMaterial({
      envMap,
      envMapIntensity: 1.35,
      vertexColors: true,
      side: T.DoubleSide,
      roughness,
      metalness,
      ...extra,
    });
  return {
    paint: surface(0.25, 0.28),
    satin: surface(0.67, 0.05),
    chrome: surface(0.2, 0.85),
    glass: surface(0.1, 0.52, { envMapIntensity: 2.1 }),
    light: surface(0.25, 0.2, { emissive: 0xffdfae, emissiveIntensity: 1.45 }),
    tail: surface(0.22, 0.23, { emissive: 0xe41406, emissiveIntensity: 0.84 }),
  };
}
// Static details sharing a finish are baked into one draw per moving assembly.
export function workshop(root, mats) {
  const batches = new Map();
  function part(
    geo,
    color,
    finish = "paint",
    at = [0, 0, 0],
    rotation = [0, 0, 0],
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    g.deleteAttribute("tangent");
    if (!g.attributes.color) {
      const n = g.attributes.position.count,
        c = new T.Color(color),
        values = new Float32Array(3 * n);
      for (let i = 0; i < n; i++) c.toArray(values, i * 3);
      g.setAttribute("color", new T.BufferAttribute(values, 3));
    }
    if (rotation.isQuaternion) g.applyQuaternion(rotation);
    else
      g.applyQuaternion(
        new T.Quaternion().setFromEuler(new T.Euler(...rotation)),
      );
    g.translate(...at);
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish).push(g);
  }
  function bake() {
    for (const [name, geos] of batches) {
      mesh(root, mergeGeometries(geos), mats[name]);
    }
    batches.clear();
  }
  function box(at, size, color, finish, round = 0, rot) {
    part(
      round
        ? new RoundedBoxGeometry(...size, 2, round)
        : new T.BoxGeometry(...size),
      color,
      finish,
      at,
      rot,
    );
  }
  function oval(at, size, color, finish, rot) {
    part(
      new T.SphereGeometry(1, 32, 16).scale(...size),
      color,
      finish,
      at,
      rot,
    );
  }
  function rod(a, b, r, color = steel, finish = "chrome", end = r, n = 10) {
    const start = new T.Vector3(...a),
      delta = new T.Vector3(...b).sub(start);
    const length = delta.length(),
      center = start.addScaledVector(delta, 0.5);
    part(
      new T.CylinderGeometry(end, r, length, n),
      color,
      finish,
      center.toArray(),
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
  }
  function pipe(points, r, color = steel, finish = "chrome", closed = false) {
    part(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map((p) => new T.Vector3(...p)),
          closed,
        ),
        points.length * 6,
        r,
        8,
        closed,
      ),
      color,
      finish,
    );
  }
  function ring(at, r, t, color, finish, rot = [0, Math.PI / 2, 0]) {
    part(new T.TorusGeometry(r, t, 10, 56), color, finish, at, rot);
  }
  return { box, rod, pipe, ring, oval, part, bake };
}
export function grid(cols, rows, point) {
  const geo = new T.BufferGeometry(),
    pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      pos.push(...point(i / cols, j / rows, i, j));
      uv.push(i / cols, j / rows);
      if (i && j) {
        const k = j * (cols + 1) + i;
        idx.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
      }
    }
  geo.setIndex(idx);
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}
// Aircraft fuselage, cowlings and other lofts: sections [z, centre Y, width, height].
export function loft(rows, power = 1) {
  const line = new T.CatmullRomCurve3(
    rows.map(([z, y, w]) => new T.Vector3(z, y, w)),
  );
  const heights = new T.CatmullRomCurve3(
    rows.map(([z, y, w, h]) => new T.Vector3(z, y, h)),
  );
  const curve = (v) => Math.sign(v) * Math.pow(Math.abs(v), power);
  return grid(48, rows.length * 5, (u, v) => {
    const p = line.getPoint(v),
      a = u * tau;
    return [
      curve(Math.cos(a)) * p.z,
      p.y + curve(Math.sin(a)) * heights.getPoint(v).z,
      p.x,
    ];
  });
}
export function label(root, text, at, width, height, rot, color = "#fff8e9") {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = color;
  g.font = "italic 800 96px Arial";
  g.textAlign = "center";
  g.fillText(text, 384, 99, 748);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const o = mesh(
    root,
    new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    ...at,
  );
  o.rotation.set(...rot);
  o.castShadow = false;
}
