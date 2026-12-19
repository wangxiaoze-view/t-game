import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const tau = Math.PI * 2;
const std = (color, roughness = 0.42, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
// Small studio props. Merge ornament repeats by finish so milling and filigree
// don't translate into hundreds of draw calls when placed inside a shop.
function workshop() {
  const batches = new Map();
  function add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push(g);
  }
  function lathe(points, m, x, y, z) {
    add(
      new T.LatheGeometry(
        points.map(([r, h]) => new T.Vector2(r, h)),
        80,
      ),
      m,
      x,
      y,
      z,
    );
  }
  function ring(r, w, m, x, y, z, tilt = 0, turn = 0) {
    add(new T.TorusGeometry(r, w, 10, 80), m, x, y, z, tilt, turn);
  }
  function bead(r, m, x, y, z) {
    add(new T.SphereGeometry(r, 16, 12), m, x, y, z);
  }
  function band(w, h, d, m, x, y, z, angle) {
    add(
      new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.21),
      m,
      x,
      y,
      z,
      0,
      0,
      angle,
    );
  }
  function wire(points, r, m) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        32,
        r,
        7,
      ),
      m,
    );
  }
  function finish() {
    const root = new T.Group();
    for (const [mat, parts] of batches) {
      const mesh = new T.Mesh(mergeGeometries(parts), mat);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    return root;
  }
  return { add, ring, lathe, bead, band, wire, finish };
}
const gold = std(0xe9ae53, 0.24, 0.72),
  bronze = std(0xa26030, 0.38, 0.53),
  ivory = std(0xffefce, 0.23),
  teal = std(0x118987, 0.18, 0.12),
  navy = std(0x102e49, 0.22, 0.23);
const finishes = {
  valley: 0x28776d,
  island: 0x42acbc,
  town: 0x8cccc1,
  city: 0x28404a,
  desert: 0x11738b,
  snow: 0xa03826,
};
export function makeGift(id, wood) {
  const { add, ring, lathe, bead, band, wire, finish } = workshop();
  const flat = Math.PI / 2;
  if (id === "town") {
    const celadon = new T.MeshPhysicalMaterial({
      color: 0x77b4a1,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    lathe(
      [
        [0, 0.006],
        [0.018, 0.006],
        [0.019, 0],
        [0.023, 0],
        [0.023, 0.008],
        [0.033, 0.013],
        [0.044, 0.023],
        [0.05, 0.036],
        [0.056, 0.063],
        [0.054, 0.064],
        [0.052, 0.062],
        [0.046, 0.036],
        [0.04, 0.025],
        [0.029, 0.017],
        [0.015, 0.013],
        [0, 0.013],
      ],
      celadon,
    );
    for (const [r, h] of [
      [0.055, 0.063],
      [0.053, 0.053],
      [0.022, 0.004],
    ])
      ring(r, 0.001, gold, 0, h, 0, flat);
    for (let i = 0; i < 28; i++) {
      const a = (i * tau) / 28;
      const petal = new T.SphereGeometry(1, 14, 14)
        .scale(0.004, 0.021, 0.0026)
        .rotateX(0.47)
        .translate(0, 0.031, 0.047)
        .rotateY(a);
      add(petal, celadon);
    }
  } else if (id === "desert") {
    lathe(
      [
        [0, 0],
        [0.057, 0],
        [0.061, 0.004],
        [0.058, 0.01],
        [0.06, 0.016],
        [0.06, 0.048],
        [0.064, 0.051],
        [0.064, 0.057],
        [0.059, 0.059],
        [0.051, 0.069],
        [0.025, 0.077],
        [0.01, 0.083],
        [0, 0.083],
      ],
      bronze,
    );
    for (const [r, h] of [
      [0.058, 0.006],
      [0.06, 0.016],
      [0.06, 0.043],
      [0.063, 0.052],
      [0.062, 0.058],
      [0.024, 0.078],
    ])
      ring(r, 0.0019, gold, 0, h, 0, flat);
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32;
      add(
        new T.OctahedronGeometry(0.006)
          .scale(0.89, 1.82, 0.58)
          .translate(0, 0.03, 0.06)
          .rotateY(a),
        i % 2 ? teal : gold,
      );
      add(
        new T.SphereGeometry(1, 12, 8)
          .scale(0.0018, 0.0019, 0.0235)
          .rotateX(0.31)
          .translate(0, 0.071, 0.035)
          .rotateY(a),
        gold,
      );
    }
    bead(0.009, gold, 0, 0.087, 0);
    bead(0.005, teal, 0, 0.094, 0);
  } else if (id === "island") {
    const stone = new T.MeshPhysicalMaterial({
      color: 0x1ab6b5,
      clearcoat: 1,
      roughness: 0.16,
      ior: 1.45,
      metalness: 0.22,
    });
    const shape = new T.Shape();
    shape.moveTo(0, 0.08);
    shape.bezierCurveTo(-0.025, 0.056, -0.056, 0.007, 0, 0.003);
    shape.bezierCurveTo(0.056, 0.007, 0.025, 0.056, 0, 0.08);
    add(
      new T.ExtrudeGeometry(shape, {
        depth: 0.007,
        bevelThickness: 0.005,
        bevelSize: 0.003,
        bevelSegments: 5,
        curveSegments: 32,
      }),
      stone,
      0,
      0,
      -0.0035,
    );
    for (const z of [-0.008, 0.008])
      wire(
        shape.getPoints(28).map((p) => [p.x * 1.09, p.y, z]),
        0.00175,
        gold,
      );
    ring(0.007, 0.002, gold, 0, 0.087, 0);
    ring(0.008, 0.002, bronze, 0, 0.099, 0, 0, 1.3);
    bead(0.0055, ivory, 0, 0.074, 0.013);
    for (const s of [-1, 1])
      wire(
        [
          [0, 0.081, 0.007],
          [s * 0.026, 0.039, 0.013],
          [s * 0.023, 0.02, 0.011],
          [0, 0.002, -0.007],
        ],
        0.0011,
        gold,
      );
  } else if (id === "snow") {
    const pine = std(0xe7a363, 0.65);
    pine.map = wood ?? null;
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const place = (x, y, w, h, m, b = 0) =>
        band(
          w,
          h,
          0.012,
          m,
          x * Math.cos(a) - y * Math.sin(a),
          0.066 + y * Math.cos(a) + x * Math.sin(a),
          0,
          a + b,
        );
      place(0, 0.032, 0.009, 0.061, pine);
      place(0, 0.062, 0.0095, 0.004, gold);
      for (const s of [-1, 1])
        for (const y of [0.023, 0.039])
          place(s * 0.009, y + 0.008, 0.006, 0.026, pine, -s * 0.82);
    }
    ring(0.017, 0.0026, gold, 0, 0.066, 0);
    bead(0.011, std(0x9e231a, 0.16), 0, 0.066, 0.002);
    ring(0.007, 0.0017, gold, 0, 0.136, 0);
  } else {
    const mill = id === "valley",
      face = mill ? teal : navy;
    add(
      new T.CylinderGeometry(0.052, 0.052, 0.008, 96),
      gold,
      0,
      0.053,
      0,
      flat,
    );
    add(
      new T.CylinderGeometry(0.049, 0.049, 0.003, 96),
      face,
      0,
      0.053,
      0.005,
      flat,
    );
    for (const r of [0.049, 0.044]) ring(r, 0.0012, gold, 0, 0.053, 0.007);
    for (let j = 0; j < 80; j++) {
      const a = (tau * j) / 80;
      bead(
        0.00118,
        gold,
        0.0467 * Math.cos(a),
        0.053 + 0.0467 * Math.sin(a),
        0.007,
      );
    }
    if (mill) {
      add(
        new T.CylinderGeometry(0.008, 0.014, 0.041, 24),
        ivory,
        0,
        0.041,
        0.008,
      );
      add(new T.ConeGeometry(0.016, 0.016, 24), bronze, 0, 0.069, 0.009);
      band(0.007, 0.013, 0.003, bronze, 0, 0.027, 0.021);
      for (let i = 0; i < 4; i++) {
        const a = 0.65 + i * flat;
        for (const x of [-0.004, 0.004])
          band(
            0.0013,
            0.034,
            0.002,
            gold,
            x * Math.cos(a) - 0.018 * Math.sin(a),
            0.06 + 0.018 * Math.cos(a) + x * Math.sin(a),
            0.023,
            a,
          );
        for (let n = 1; n < 7; n++)
          band(
            0.009,
            0.001,
            0.002,
            ivory,
            -0.0056 * n * Math.sin(a),
            0.06 + 0.0056 * n * Math.cos(a),
            0.023,
            a,
          );
      }
      bead(0.005, gold, 0, 0.06, 0.024);
    } else {
      for (let i = -3; i <= 3; i++) {
        const h = 0.018 + 0.009 * (3 - Math.abs(i));
        band(0.005, h, 0.002, bronze, 0.008 * i, 0.031 + h / 2, 0.008);
      }
      band(0.003, 0.07, 0.003, ivory, 0, 0.054, 0.011);
      for (const s of [-1, 1])
        add(
          new T.TorusGeometry(0.029, 0.00175, 10, 80).scale(1, 0.47, 1),
          gold,
          0,
          0.06,
          0.014,
          0,
          0,
          s * 0.63,
        );
      bead(0.0035, ivory, 0.022, 0.079, 0.014);
    }
  }
  return finish();
}

// Glazed tableware, a turned foot, rolled lip, handle, hand-painted rim and milk rosette.
export function placeSetting(id) {
  const { add, ring, wire, lathe, finish } = workshop(),
    glaze = std(finishes[id], 0.21),
    flat = Math.PI / 2;
  lathe(
    [
      [0, 0],
      [0.083, 0],
      [0.087, 0.003],
      [0.139, 0.015],
      [0.14, 0.021],
      [0.136, 0.023],
      [0.114, 0.014],
      [0.103, 0.009],
      [0, 0.009],
    ],
    ivory,
  );
  for (const [r, y, m] of [
    [0.137, 0.023, gold],
    [0.13, 0.02, glaze],
    [0.126, 0.018, glaze],
  ])
    ring(r, 0.001, m, 0, y, 0, flat);
  const x = 0.164,
    z = -0.103;
  lathe(
    [
      [0, 0],
      [0.033, 0],
      [0.035, 0.004],
      [0.043, 0.012],
      [0.048, 0.048],
      [0.051, 0.09],
      [0.047, 0.091],
      [0.044, 0.048],
      [0.032, 0.012],
      [0, 0.01],
    ],
    glaze,
    x,
    0,
    z,
  );
  ring(0.049, 0.0018, gold, x, 0.09, z, flat);
  wire(
    [
      [x + 0.045, 0.076, z],
      [x + 0.071, 0.074, z],
      [x + 0.076, 0.045, z],
      [x + 0.044, 0.02, z],
    ],
    0.005,
    glaze,
  );
  const tea = ["island", "town"].includes(id);
  add(
    new T.CylinderGeometry(0.047, 0.046, 0.004, 64),
    std(tea ? 0x9d6927 : 0x99532a, 0.17),
    x,
    0.081,
    z,
  );
  if (!tea) {
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const t = i * 0.007;
        wire(
          [
            [x, 0.0835, z - 0.024 + t],
            [x + s * (0.024 - t * 0.33), 0.0837, z - 0.018 + t],
            [x + s * (0.021 - t * 0.36), 0.0835, z - 0.01 + t],
          ],
          0.0022,
          ivory,
        );
      }
    wire(
      [
        [x, 0.084, z - 0.036],
        [x, 0.084, z + 0.021],
        [x + 0.005, 0.084, z + 0.033],
      ],
      0.0017,
      ivory,
    );
  }
  return finish();
}
