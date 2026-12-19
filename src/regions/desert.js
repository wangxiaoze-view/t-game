import { sides, tau } from "./kit.js";
const limestone = 0xffdaa0,
  rose = 0xd28649,
  azure = 0x067a88,
  navy = 0x155070,
  gold = 0xffb339;
const { sin, cos, PI } = Math;
function column(k, x, y, z, height, r) {
  k.post(x, y + height / 2, z, r, height, limestone, 0.78, 14, "blocks");
  for (const [dy, radius, color] of [
    [0.1, 1.58, rose],
    [0.34, 1.32, limestone],
    [height - 0.54, 1.08, gold],
    [height - 0.28, 1.25, azure],
    [height - 0.06, 1.55, limestone],
  ])
    k.post(x, y + dy, z, r * radius, 0.22, color);
}
export function arch(k) {
  for (const s of sides) {
    k.box(s * 4.43, 3.6, 0, 2.55, 8.6, 2.8, limestone, "blocks");
    column(k, s * 3.25, 0, 1.55, 4, 0.47);
    k.box(s * 4.5, 1.35, 1.41, 0.66, 2.7, 0.12, azure);
  }
  k.box(0, 8.36, 0, 11.8, 0.95, 3.31, limestone, "blocks");
  k.box(0, 8.31, 0, 11.92, 0.29, 3.43, navy);
  for (let j = -6; j <= 6; j++)
    k.box(j * 0.896, 9.12, 0, 0.56, 0.69, 2.86, limestone, "blocks");
  const p = (r, a, z) => [r * cos(a), 4 + r * sin(a), z];
  for (let i = 0; i < 25; i++) {
    const a = (i * Math.PI) / 25,
      b = ((i + 1) * Math.PI) / 25;
    for (const s of sides) {
      const z = s * 1.44;
      k.sheet(
        p(3.09, a, z),
        p(3.09, b, z),
        p(4.06, b, z),
        p(4.06, a, z),
        i % 2 ? limestone : rose,
      );
      k.sheet(
        p(2.96, a, z),
        p(2.96, b, z),
        p(3.12, b, z),
        p(3.12, a, z),
        azure,
      );
      if (k.detailed)
        k.box(
          ...p(3.61, (a + b) * 0.5, z * 1.03),
          0.263,
          0.263,
          0.12,
          i % 2 ? azure : gold,
          undefined,
          0,
          0,
          0.785,
        );
    }
    k.sheet(
      p(2.96, a, -1.44),
      p(2.96, b, -1.44),
      p(2.96, b, 1.44),
      p(2.96, a, 1.44),
      rose,
    );
  }
}
function dome(k, x, y, z, r) {
  k.post(x, y, z, r * 0.97, r * 0.4, navy, 1, 32);
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 48,
      b = ((j + 1) * tau) / 48;
    k.post(
      x,
      y + r * (0.26 + 0.53 * (sin(a) + sin(b))),
      z,
      r * cos(a),
      1.06 * r * (sin(b) - sin(a)),
      j % 3 ? azure : 0x08868c,
      Math.max(0.001, cos(b) / cos(a)),
      48,
      "glaze",
    );
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24;
    const p = (t) => [
      x + r * cos(a) * cos(t),
      y + r * (0.26 + 1.06 * sin(t)),
      z + r * sin(a) * cos(t),
    ];
    for (let j = 0; j < 8; j++)
      k.beam(
        p((j * tau) / 32),
        p(((j + 1) * tau) / 32),
        0.016 * r,
        i % 3 === 0 ? gold : 0x25abb9,
      );
  }
  k.post(x, y + r * 1.47, z, r * 0.051, r * 0.57, gold, 0.08);
  k.ball(x, y + r * 1.54, z, r * 0.09, r * 0.09, r * 0.09, gold);
}
export function palace(k) {
  k.box(0, 4.91, 0, 25, 13.6, 16, limestone, "blocks");
  dome(k, 0, 12, 0, 7.1);
  for (const s of sides) {
    const x = 14 * s;
    k.post(x, 9, 6, 2.36, 21, limestone, 0.74, 12, "blocks");
    for (const y of [4, 12, 17, 18, 19.5]) {
      k.post(x, y, 6, 2.43, 0.52, azure, 1, 12);
      k.post(x, y + 0.33, 6, 2.48, 0.16, gold, 1, 12);
    }
    dome(k, x, 20, 6, 1.77);
    for (let i = 0; i < 4; i++) {
      const x = s * (2 + i * 3.08);
      k.box(x, 4.31, 8.08, 1.54, 6.56, 0.17, navy);
      k.ball(x, 7.47, 8.08, 0.77, 0.89, 0.14, navy);
      column(k, x, 0, 10, 9.34, 0.4);
    }
  }
  k.box(0, 9.71, 9, 25, 1.04, 4.19, limestone, "blocks");
  for (let i = -16; i <= 16; i++)
    k.box(
      i * 0.74,
      11.52,
      8.12,
      0.39,
      0.39,
      0.19,
      i % 2 ? azure : gold,
      undefined,
      0,
      0,
      0.785,
    );
}
export function stall(k, variant) {
  const color = [0xa3252c, azure, 0xb44513][variant % 3];
  for (const s of sides)
    for (const j of sides) k.post(3 * s, 1.24, j * 2, 0.08, 3.8, 0x7b3d20);
  for (let i = 0; i < 12; i++) {
    const x = i * 0.55 - 3.3,
      c = i % 2 ? limestone : color;
    const p = (x, t, s) => [
      x,
      4 - t - 0.31 * sin(t * Math.PI) - 0.12 * cos(x * 0.98),
      s * t * 2.6,
    ];
    for (const s of sides)
      for (let j = 0; j < 6; j++) {
        const t = j / 6,
          u = (j + 1) / 6;
        k.sheet(
          p(x, t, s),
          p(x + 0.55, t, s),
          p(x + 0.55, u, s),
          p(x, u, s),
          c,
          "fabric",
          0.4,
          u * 1.5,
          0,
          t * 1.5,
        );
      }
    const [, , z] = p(x, 1, 1);
    k.sheet(
      p(x, 1, 1),
      p(x + 0.55, 1, 1),
      [x + 0.48, 2.73 - 0.12 * cos((x + 0.55) * 0.98), z + 0.062],
      [x + 0.07, 2.73 - 0.12 * cos(x * 0.98), z + 0.062],
      c,
      "fabric",
    );
    k.beam([x, 2.99, 2.06], [x + 0.55, 2.99, 2.06], 0.054, 0x6e361e);
  }
  k.box(0, 0.41, 1, 5.89, 0.96, 1.32, rose, "wood");
  if (k.detailed) {
    // A continuous runner folds over the lip, with individually cut fringe.
    k.sheet(
      [-2.85, 0.896, 1.68],
      [2.85, 0.896, 1.68],
      [2.85, 0.896, 0.32],
      [-2.85, 0.896, 0.32],
      0xffffff,
      "kilim",
      2,
      1,
      0,
      0.49,
    );
    k.sheet(
      [-2.85, 0.15, 1.695],
      [2.85, 0.15, 1.695],
      [2.85, 0.896, 1.68],
      [-2.85, 0.896, 1.68],
      0xffffff,
      "kilim",
      2,
      0.49,
    );
    for (let i = 0; i < 75; i++)
      k.box(
        i * 0.076 - 2.8,
        0.118,
        1.697,
        0.033,
        0.08 + 0.05 * sin(i),
        0.019,
        limestone,
      );
    for (const s of sides) {
      k.beam(
        [-3.19, 2.85, s * 2],
        [3.19, 2.85, s * 2],
        0.069,
        0x704525,
        false,
        "wood",
      );
      k.beam(
        [3 * s, 2.34, 2],
        [2.3 * s, 2.95, 2],
        0.065,
        0x704525,
        false,
        "wood",
      );
      k.beam(
        [3 * s, 2.18, -2],
        [3 * s, 3.97, 0],
        0.078,
        0x704525,
        false,
        "wood",
      );
      k.beam(
        [3 * s, 2.18, 2],
        [3 * s, 3.97, 0],
        0.078,
        0x704525,
        false,
        "wood",
      );
    }
    // Shallow hammered spice bowls mounted on the counter, just behind its hem.
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.87,
        z = 1.486;
      const spice = [0xe58217, 0xb33916, 0x788435, 0xd49b58, 0x9c2416][
        (j + variant) % 5
      ];
      k.post(x, 0.972, z, 0.123, 0.15, 0xbf8944, 1.44, 16, "metal");
      k.post(x, 1.056, z, 0.192, 0.028, 0xefbc64, 1, 16, "metal");
      k.post(x, 1.144, z, 0.172, 0.171, spice, 0.23, 18, "fabric");
      k.ball(x, 1.222, z, 0.051, 0.022, 0.046, spice, true, "fabric");
      k.beam([x + 0.08, 1.14, z], [x + 0.14, 1.3, z - 0.04], 0.012, 0x884e23);
    }
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.79,
        tint = [0xfff1e0, 0x8ec5eb, 0xf5b781][(i + 1 + variant) % 3];
      const p = (u, v) => [
        x + 1.7 * (u - 0.5),
        0.15 + 2.79 * v + 0.025 * cos(u * 14),
        -1.9 + 0.047 * sin(u * 29 + i * 6) + 0.06 * (1 - v),
      ];
      for (let j = 0; j < 24; j++) {
        const a = j / 24,
          b = (j + 1) / 24;
        k.sheet(p(a, 0), p(b, 0), p(b, 1), p(a, 1), tint, "kilim", b, 1, a, 0);
      }
    }
    return;
  }
  for (let i = 0; i < 6; i++) {
    const x = i * 0.88 - 2.3,
      c = [0xc94a1f, 0xe3b44b, azure][i % 3];
    const v = (i + variant) % 3;
    k.place(
      x,
      0.891,
      1 + 0.19 * sin(i * 4),
      i * 1.5,
      0.74 + 0.28 * sin(i * 3.8),
      () => {
        const profile = [
          [0.0, 0.21],
          [0.05, 0.25],
          [0.13, 0.23],
          [0.41, 0.39],
          [0.57, 0.37],
          [0.72, 0.27],
          [0.83, 0.13],
          [0.98, 0.12],
          [1, 0.18],
          [1.065, 0.18],
        ];
        for (let j = 1; j < profile.length; j++) {
          const [a, r] = profile[j - 1],
            [b, t] = profile[j];
          k.post(
            0,
            (a + b) / 2,
            0,
            r,
            b - a,
            j === 5 || j === 9 ? limestone : c,
            t / r,
            18,
            "glaze",
          );
        }
        k.post(0, 1.067, 0, 0.139, 0.007, 0x3b281b);
        if (v)
          for (const s of sides)
            for (let j = 0; j < 7; j++) {
              const p = (a) => [
                s * (0.13 + 0.31 * sin((a * PI) / 7)),
                0.937 - (0.38 * a) / 7,
                0,
              ];
              k.beam(p(j), p(j + 1), 0.033, c);
            }
      },
    );
    k.box(x, 1.46, -1.92, 0.86, 2.74, 0.08, c, "fabric");
    for (const y of [0.89, 1.45, 2.01]) {
      k.box(x, y, -1.86, 0.42, 0.42, 0.044, limestone, "fabric", 0, 0, 0.785);
      k.box(x, y, -1.82, 0.27, 0.27, 0.044, color, "fabric", 0, 0, 0.785);
    }
    for (const y of [0.36, 0.56, 2.36, 2.56])
      k.box(x, y, -1.86, 0.861, 0.061, 0.05, limestone);
  }
}
export function ruin(k, i) {
  const h = [6, 4, 8, 5, 3][i % 5];
  k.post(0, -0.56, 0, 1.63, 2.54, rose, 1, 8, "blocks");
  column(k, 0, 0.61, 0, h, 0.83);
  if (k.detailed)
    for (let j = 0; j < 14; j++)
      k.post(
        0.704 * sin((tau * j) / 14),
        1.1 + h * 0.44,
        0.704 * cos((tau * j) / 14),
        0.132,
        h - 0.94,
        0xf4c489,
        0.58,
      );
}
