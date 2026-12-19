import { sides, tau } from "./kit.js";
import { laneHouse } from "./town.js";
import { palace, arch } from "./desert.js";
import { bungalow } from "./coast.js";
import { chapel } from "./snow.js";

const { sin, cos, PI } = Math;
const brass = 0xd59e4d,
  ivory = 0xfce3ac,
  bronze = 0x785134;
function mural(k, x, y, z, w, h, u = 1, v = 1) {
  k.sheet(
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    0xffffff,
    "arabesque",
    u,
    v,
  );
}
function vault(k, x, y, z, r, width) {
  const p = (i, r, d = 0) => [
    x + r * cos((i * PI) / 32),
    y + r * sin((i * PI) / 32),
    z + d,
  ];
  for (let i = 0; i < 32; i++) {
    k.sheet(
      p(i, r),
      p(i, r + width),
      p(i + 1, r + width),
      p(i + 1, r),
      0xffffff,
      "arabesque",
      0.5,
      (i + 1) / 8,
      0,
      i / 8,
    );
    for (const edge of [r, r + width])
      k.beam(
        p(i, edge, 0.013),
        p(i + 1, edge, 0.013),
        0.036,
        brass,
        false,
        "metal",
      );
    k.sheet(
      p(i, r, -0.42),
      p(i, r),
      p(i + 1, r),
      p(i + 1, r, -0.42),
      i % 2 ? 0x97704c : ivory,
      "blocks",
    );
  }
}
function portico(k) {
  mural(k, 0, 9.7, 11.12, 24.96, 0.74, 16, 0.5);
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      vault(k, s * (3.54 + 3.08 * i), 6.9, 10.44, 1.41, 0.32);
    for (let i = 0; i < 4; i++) {
      const x = s * (2 + 3.08 * i);
      k.post(x, 1.04, 10, 0.46, 0.86, 0x187987, 1, 16, "glaze");
      for (const y of [0.62, 1.47, 5.91, 6.78])
        k.post(x, y, 10, 0.47, 0.09, brass, 1, 16, "metal");
      for (let j = 0; j < 16; j++)
        k.place(x, 0, 10, (j * tau) / 16, 1, () => {
          k.box(0, 6.55, 0.347, 0.129, 0.39, 0.129, ivory, "blocks", 0.24);
          k.box(
            0,
            1.1,
            0.462,
            0.107,
            0.107,
            0.031,
            brass,
            "metal",
            0,
            0,
            0.785,
          );
        });
    }
    mural(k, s * 1.68, 2.78, 8.54, 0.48, 5.56, 0.5, 5.5);
    k.box(s * 1.99, 2.78, 8.52, 0.143, 5.56, 0.27, ivory, "blocks");
    for (const y of [0.31, 4.17, 4.26])
      k.box(s * 1.84, y, 8.61, 0.81, 0.084, 0.24, brass, "metal");
    k.box(s * 1.76, 4.88, 8.99, 0.14, 0.099, 1.03, bronze, "metal");
    k.beam([s * 1.76, 4.58, 8.58], [s * 1.76, 4.88, 9.22], 0.029, brass);
    const x = s * 1.76;
    k.post(x, 4.57, 9.37, 0.017, 0.54, bronze);
    k.post(x, 3.94, 9.37, 0.173, 0.51, 0xffd38c, 0.84, 8, "light");
    for (const a of sides)
      k.post(
        x,
        3.94 + a * 0.324,
        9.37,
        a === 1 ? 0.237 : 0.044,
        0.151,
        bronze,
        a === 1 ? 0.19 : 5.39,
        8,
        "metal",
      );
    for (let j = 0; j < 8; j++)
      k.post(
        x + 0.16 * sin((j * PI) / 4),
        3.94,
        9.37 + 0.16 * cos((j * PI) / 4),
        0.017,
        0.53,
        bronze,
        1,
        6,
        "metal",
      );
  }
  mural(k, 0, 4.96, 8.52, 2.91, 1.09, 2, 0.75);
  for (const y of [4.42, 5.52])
    k.box(0, y, 8.57, 3.89, 0.11, 0.16, brass, "metal");
  vault(k, 0, 5.58, 8.58, 1.66, 0.4);
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 16,
      b = ((i + 1) * PI) / 16;
    k.sheet(
      [0, 5.58, 8.5],
      [1.68 * cos(a), 5.58 + 1.68 * sin(a), 8.5],
      [1.68 * cos(b), 5.58 + 1.68 * sin(b), 8.5],
      [0, 5.58, 8.5],
      i % 2 ? 0x1d6570 : 0x204866,
      "glaze",
    );
  }
}
function scroll(k, variant) {
  // Double-sided banners: a separate winding on the reverse keeps lettering legible.
  for (const s of sides) {
    const x = s * 3.81;
    k.box(x, 3.02, 5.52, 0.089, 0.108, 1.73, 0x452414, "wood");
    k.beam([x, 2.73, 5.06], [x, 3, 5.65], 0.029, brass);
    for (const z of [5.76, 6.21])
      k.post(x, 2.89, z, 0.022, 0.29, brass, 1, 6, "metal");
    for (const y of [2.77, 1.14])
      k.box(x, y, 5.984, 0.068, 0.063, 0.63, 0x693f21, "wood");
    for (const side of sides) {
      const p = (a, b) => [
        x + side * 0.006 + 0.026 * sin(b * 8) * sin(PI * b),
        1.14 + b * 1.63,
        5.984 + side * (0.5 - a) * 0.52,
      ];
      for (let i = 0; i < 8; i++) {
        const a = i / 8,
          b = (i + 1) / 8;
        k.sheet(
          p(0, a),
          p(1, a),
          p(1, b),
          p(0, b),
          0xffffff,
          "silk" + (variant % 3),
          1,
          b,
          0,
          a,
        );
      }
    }
    for (const j of [-1, 1])
      for (let i = 0; i < 4; i++)
        k.post(
          x + 0.014 * i,
          1,
          5.984 + 0.216 * j,
          0.01,
          0.25 + 0.039 * cos(i),
          brass,
          1,
          5,
        );
  }
}
function ropework(k) {
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      const p = (i) => [
        s * 3.92,
        1 - 0.17 * sin((i * PI) / 6),
        -4.7 + j * 1.88 + (i * 1.88) / 6,
      ];
      for (let i = 0; i < 6; i++)
        k.beam(p(i), p(i + 1), 0.021, 0xcab18c, false, "fabric");
    }
    for (let j = 0; j < 4; j++)
      k.post(
        s * 3.38,
        2.16 + j * 0.042,
        3.98,
        0.15,
        0.041,
        0xeed4a6,
        1,
        12,
        "fabric",
      );
    k.box(
      2.01 * s,
      0.624,
      3.23,
      0.42,
      0.42,
      0.114,
      0xd6a06e,
      "fabric",
      -0.25,
      0,
      0.18 * s,
    );
  }
}
export function joinery(k, o) {
  if (o.model === palace) portico(k);
  if (o.model === arch)
    for (const s of sides) {
      k.place(0, 0, 0, s === 1 ? 0 : PI, 1, () => {
        mural(k, 0, 8.29, 1.806, 11.86, 0.45, 13, 0.5);
        for (const j of sides)
          mural(k, j * 5.55, 3.84, 1.47, 0.27, 7.72, 0.5, 12);
      });
    }
  if (o.model === laneHouse) scroll(k, o.variant);
  if (o.model === bungalow) ropework(k);
  if (o.model === chapel)
    for (const s of sides) {
      k.box(s * 1.64, 2.41, 9.83, 0.31, 4.81, 0.26, 0xeae1ca, "wood");
      k.post(s * 1.71, 0.32, 9.87, 0.283, 0.68, 0x958779, 1, 8, "stone");
    }
}
export function plinth(k, o) {
  const s = o.scale;
  for (const [h, r, color] of [
    [0.026, 0.61, 0x555960],
    [0.081, 0.57, 0x949494],
    [0.136, 0.516, 0x41454b],
    [0.173, 0.51, brass],
  ])
    k.post(
      o.x,
      o.y + (h - 0.195) * s,
      o.z,
      s * r,
      0.055 * s,
      color,
      1,
      32,
      "metal",
    );
  k.box(
    o.x,
    o.y - 0.184 * s,
    o.z + 0.52 * s,
    0.42 * s,
    0.118 * s,
    0.041 * s,
    brass,
    "metal",
  );
}
