import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { pitches } from "./sites.js";
import { height } from "./world.js";

const V = (...coords) => new T.Vector3(...coords);
const { sin, cos, PI } = Math;
const trim = 0x382c27,
  hemp = 0xe8cda1,
  brass = 0xb78443,
  dark = 0x27292b;

// A ridge tent under tension. Use the same surface for the fly, its seams,
// the vent covers and all guy-line attachments so nothing floats above the cloth.
function fly(side, u, v) {
  const sag = sin(PI * u),
    bow = 1 - v * v;
  const ripple =
    0.023 * sin(37 * u + v * 6) * u * u + 0.012 * sin(18 * v + u * 3);
  return V(
    side * (0.024 + 2.13 * u - 0.116 * sag),
    2.91 - 2.61 * u - 0.165 * bow - 0.087 * sag + ripple * sag,
    v * (2.48 - 0.18 * sag),
  );
}
function tent(site, index, material) {
  const parts = [];
  function add(g, color) {
    const attr = new T.BufferAttribute(
      new Float32Array(g.attributes.position.count * 3),
      3,
    );
    const c = new T.Color(color);
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute("color", attr);
    parts.push(g);
  }
  function panel(n, m, point, color, shade = () => 1) {
    const g = new T.PlaneGeometry(1, 1, n, m);
    add(g, color);
    const { position, uv, color: tint } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i),
        p = point(u, v),
        k = shade(u, v);
      position.setXYZ(i, ...p);
      tint.setXYZ(i, k * tint.getX(i), k * tint.getY(i), k * tint.getZ(i));
    }
    g.computeVertexNormals();
  }
  function tube(path, r, color, steps = 12) {
    const curve = new T.CatmullRomCurve3(
      Array.from({ length: steps + 1 }, (_, j) => path(j / steps)),
    );
    add(new T.TubeGeometry(curve, steps, r, 6, false), color);
  }
  function rod(a, b, r, color) {
    const dir = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    const g = new T.CylinderGeometry(r, r, dir.length(), 8);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()),
    );
    add(g.translate(...mid), color);
  }
  const box = (w, h, d, x, y, z, c) =>
    add(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
  const cloth = new T.Color(site.color).multiplyScalar(1.27);
  const hem = cloth.clone().multiplyScalar(0.52);
  const y = height(site.x, site.z);
  function stake(from, x, z) {
    const base =
      height(
        site.x + x * site.cos + z * site.sin,
        site.z + z * site.cos - x * site.sin,
      ) - y;
    const hook = V(x, base + 0.13, z);
    rod(V(x, base - 0.18, z), hook, 0.028, dark);
    rod(hook, hook.clone().add(V(0.032 * x, 0.031, 0.02 * z)), 0.033, brass);
    tube(
      (t) =>
        from
          .clone()
          .lerp(hook, t)
          .add(V(0, -0.04 * sin(t * PI), 0)),
      0.011,
      hemp,
      5,
    );
    rod(
      from
        .clone()
        .lerp(hook, 0.75)
        .add(V(0, -0.028, 0)),
      from
        .clone()
        .lerp(hook, 0.82)
        .add(V(0, -0.023, 0)),
      0.026,
      brass,
    );
  }
  box(4.02, 0.086, 4.26, 0, 0.022, 0, trim);
  // A darker waterproof bathtub base meets the skirt all around.
  for (const side of [-1, 1]) {
    const F = (u, v, lift = 0) => fly(side, u, v).add(V(side * lift, lift, 0));
    panel(
      32,
      32,
      (u, v) => F(u, 2 * v - 1),
      cloth,
      (u, v) =>
        0.97 -
        0.23 * u +
        0.07 * cos(PI * 6 * v) +
        0.07 * sin(PI * 9 * u + 4 * v),
    );
    panel(4, 32, (u, v) => F(0.89 + u * 0.11, 2 * v - 1, 0.005), hem);
    panel(1, 32, (u, v) => F(0.87 + u * 0.019, 2 * v - 1, 0.008), hemp);
    panel(2, 24, (u, v) => F(0.038 * u, 2 * v - 1, 0.011), 0xe5bd87);
    tube((t) => F(1, 2 * t - 1), 0.028, trim, 24);
    for (const z of [-1, -0.34, 0.34, 1]) {
      tube((t) => F(t, z, 0.008), 0.016, Math.abs(z) === 1 ? hemp : hem, 24);
      if (Math.abs(z) === 1) stake(F(0.89, z), side * 2.78, z * 2.74);
    }
    stake(F(0.8, 0), side * 3.03, 0);
    panel(
      3,
      24,
      (u, v) =>
        V(side * (1.99 - 0.24 * u), -0.105 + 0.62 * u, 4.18 * (v - 0.5)),
      trim,
    );
    // Inset mesh vents, rain brow, stitching and paired buckles on both long walls.
    panel(10, 12, (u, v) => F(0.36 + 0.22 * u, (v - 0.5) * 0.59, 0.019), trim);
    panel(
      8,
      12,
      (u, v) => F(0.377 + 0.18 * u, (v - 0.5) * 0.54, 0.029),
      0x454c4e,
    );
    for (let i = 0; i < 9; i++)
      tube(
        (t) => F(0.38 + t * 0.177, (i - 4) * 0.056, 0.033),
        0.008,
        0x25292b,
        5,
      );
    panel(
      6,
      16,
      (u, v) =>
        F(
          0.32 + 0.117 * u,
          (v - 0.5) * 0.65,
          0.021 + 0.125 * u - 0.018 * u * sin(v * PI),
        ),
      cloth,
    );
    tube(
      (t) => F(0.437, (t - 0.5) * 0.65, 0.146 - 0.018 * sin(t * PI)),
      0.017,
      hemp,
    );
    for (const v of [-0.22, 0.22])
      rod(F(0.437, v, 0.14), F(0.53, v, 0.03), 0.012, brass);
  }
  tube(
    (t) => V(0, 2.915 - 0.165 * (1 - (2 * t - 1) ** 2), 4.98 * (t - 0.5)),
    0.047,
    trim,
    26,
  );
  for (const end of [-1, 1]) {
    const door = end === 1;
    const wall = (side, u, v) => {
      const half = 1.98 * (1 - v) + 0.015;
      const opening = door ? Math.max(0, 1.04 * (1 - v / 0.786)) : 0;
      const tension = sin(PI * u) * sin(PI * v);
      return V(
        side * (opening + (half - opening) * u),
        0.09 + 2.62 * v,
        end *
          (2.08 +
            tension *
              (0.055 +
                0.036 * sin(16 * u + v * 3) +
                0.02 * cos(24 * v + u * 4))),
      );
    };
    box(4, 0.21, 0.065, 0, 0.013, end * 2.08, trim);
    for (const s of [-1, 1]) {
      panel(
        13,
        28,
        (u, v) => wall(s, u, v),
        cloth,
        (u, v) => 0.56 + 0.33 * sin(v * PI) + 0.085 * cos(19 * u + v * 3),
      );
      panel(
        12,
        2,
        (u, v) => wall(s, u, 0.061 * v).add(V(0, 0, end * 0.008)),
        trim,
      );
      tube((t) => wall(s, 1, t), 0.033, trim);
      // Stiff poles and metal ferrules continue outside the fly.
      rod(
        V(s * 2.07, 0.04, end * 2.23),
        V(-s * 0.085, 2.965, end * 2.23),
        0.037,
        0x795038,
      );
      for (const t of [0.05, 0.49, 0.89]) {
        const point = (f) =>
          V(s * (2.07 - 2.155 * f), 0.04 + 2.925 * f, end * 2.23);
        rod(point(t), point(t + 0.036), 0.044, brass);
      }
      if (door) {
        const edge = (t) => wall(s, 0, t * 0.786).add(V(0, 0, 0.025));
        tube(edge, 0.04, hemp);
        // Rolled-back doors with gathered folds, tie bands and dark zipper piping.
        const roll = (t) =>
          edge(t).add(V(s * (0.14 + 0.074 * sin(t * PI)), 0, 0.075));
        tube(roll, 0.117, hem);
        tube((t) => roll(t).add(V(s * 0.041, 0.01, 0.068)), 0.073, cloth);
        for (const t of [0.23, 0.65])
          rod(roll(t), roll(t + 0.043), 0.15, 0x5d3c27);
        // Recessed lining: let the open flaps frame an actual interior, not a black decal.
        panel(
          2,
          12,
          (u, v) => V(s * (1 - v) * 1.82, 0.09 + 2.49 * v, 2.044 - 3.89 * u),
          0x6b3d27,
          (u, v) => 0.24 + 0.42 * v,
        );
        panel(
          1,
          8,
          (u, v) => V(s * (1 - v) * 1.83 * u, 0.074 + 2.51 * v, -1.83),
          0x874427,
          (u, v) => 0.26 + 0.35 * v,
        );
      } else {
        tube((t) => wall(s, 0.49, t).add(V(0, 0, -0.008)), 0.014, hem);
      }
    }
    // Recessed insect screen and storm flaps above the entrance / rear wall.
    panel(
      1,
      1,
      (u, v) => V((u - 0.5) * 0.62 * (1 - v), 2.25 + 0.34 * v, end * 2.166),
      trim,
    );
    for (const h of [0, 0.075, 0.15]) {
      const w = 0.62 * (1 - h / 0.34);
      rod(
        V(-w / 2, 2.25 + h, end * 2.184),
        V(w / 2, 2.25 + h, end * 2.184),
        0.013,
        h ? hem : hemp,
      );
    }
    if (!door) stake(V(0, 2.87, -2.41), 0, -3.55);
  }
  // A sleeping mat, quilted bag and pillow tucked behind the threshold.
  box(2.36, 0.042, 3.64, 0, 0.083, 0.18, 0x533421);
  const bag = index % 2 ? 0x485d55 : 0x465a77;
  box(0.81, 0.09, 2.24, -0.43, 0.144, 0.33, 0x2a2924);
  for (let i = 0; i < 9; i++) {
    add(
      new T.SphereGeometry(1, 12, 8)
        .scale(0.397, 0.125, 0.145)
        .translate(-0.43, 0.239, 1.32 - i * 0.201),
      bag,
    );
  }
  add(
    new T.SphereGeometry(1, 12, 8)
      .scale(0.36, 0.155, 0.22)
      .translate(-0.43, 0.291, -0.58),
    0xcfa671,
  );
  box(0.73, 0.31, 0.68, 0.51, 0.257, 0.38, 0x70442d);
  for (const x of [0.27, 0.72]) box(0.055, 0.34, 0.705, x, 0.261, 0.38, trim);
  rod(V(0.45, 0.42, 0.36), V(0.45, 0.78, 0.36), 0.096, 0xffcf72);
  for (const h of [0.438, 0.78])
    rod(V(0.45, h - 0.035, 0.36), V(0.45, h + 0.025, 0.36), 0.124, dark);
  // Entrance step, bedroll, and a lantern with a wire cage and a hanging loop.
  box(1.8, 0.042, 0.49, 0, 0.06, 2.33, 0x987550);
  for (let k = -3; k <= 3; k++)
    box(0.038, 0.008, 0.47, k * 0.23, 0.085, 2.33, trim);
  const x = 1.58,
    z = 2.48;
  box(0.55, 0.36, 0.49, x, 0.19, z, 0x764831);
  for (const s of [-1, 1])
    box(0.052, 0.38, 0.51, x + s * 0.165, 0.195, z, brass);
  rod(V(x, 0.4, z), V(x, 0.72, z), 0.104, 0xffd678);
  for (const h of [0.405, 0.72])
    rod(V(x, h - 0.021, z), V(x, h + 0.024, z), 0.143, dark);
  for (const s of [-1, 1]) {
    rod(V(x + s * 0.105, 0.4, z), V(x + s * 0.105, 0.72, z), 0.012, dark);
    rod(
      V(x + 0.45 * s * 0.14, 0.43, z + 0.091),
      V(x - 0.45 * s * 0.14, 0.71, z + 0.091),
      0.008,
      brass,
    );
  }
  add(
    new T.CylinderGeometry(0.061, 0.141, 0.073, 12).translate(x, 0.781, z),
    dark,
  );
  for (const h of [0.505, 0.645])
    add(
      new T.TorusGeometry(0.105, 0.007, 5, 14)
        .rotateX(PI / 2)
        .translate(x, h, z),
      brass,
    );
  tube(
    (t) => V(x + 0.123 * cos(PI * t), 0.74 + 0.155 * sin(PI * t), z),
    0.011,
    trim,
  );
  rod(
    V(-1.94, 0.186, 2.54),
    V(-1.1, 0.186, 2.54),
    0.171,
    index % 2 ? 0x476156 : 0x465c68,
  );
  for (const x of [-1.77, -1.31])
    rod(V(x, 0.186, 2.54), V(x + 0.065, 0.186, 2.54), 0.178, trim);
  const mesh = new T.Mesh(mergeGeometries(parts), material);
  mesh.position.set(site.x, y, site.z);
  mesh.rotation.y = site.yaw;
  mesh.name = `Ridge tent ${index + 1}`;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export function camp(scene, assets, climate, fade) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: assets.canvas,
    roughness: 0.91,
  });
  material.onBeforeCompile = (s) => {
    fade(s);
    // Soft amber light through both lantern globes, without ten extra point lights.
    const local = "varying vec3 localPoint;\n";
    s.vertexShader =
      local +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      localPoint=position;`,
      );
    s.fragmentShader =
      local +
      s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
      float inside=distance(localPoint,vec3(.45,.6,.36));
      float outside=distance(localPoint,vec3(1.58,.56,2.48));
      float lamp=min(inside,outside);
      float glass=1.-smoothstep(.202,.218,lamp);
      totalEmissiveRadiance+=vec3(1.,.425,.084)*(
        glass*smoothstep(.95,1.,vColor.r)+diffuseColor.rgb*(1.35/(1.+4.*inside*inside)+1.25/(1.+8.*outside*outside)));`,
      );
  };
  pitches.forEach((site, i) => {
    scene.add(tent(site, i, material));
    climate.shade(site.x, site.z, 4.2);
  });
}
