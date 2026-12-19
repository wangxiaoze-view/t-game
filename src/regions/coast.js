import { sides, tau, rail } from "./kit.js";
const { sin, cos } = Math;
const wood = 0x8a4e29,
  cream = 0xffe7b7,
  teal = 0x098c8a;

export function palm(k, seed) {
  const { beam, ball, sheet, detailed } = k;
  const trunk = (t) => [1.6 * t * t, 7 * t, 0.45 * sin(t * 4)];
  const n = detailed ? 22 : 4;
  for (let i = 0; i < n; i++)
    beam(
      trunk(i / n),
      trunk((i + 1) / n),
      0.25 - (0.12 * i) / n,
      i % 3 ? 0xe2c6a4 : 0xc2a284,
      false,
      "bark",
    );
  if (detailed)
    for (let i = 0; i < 36; i++) {
      const t = i / 36;
      beam(trunk(t), trunk(t + 0.006), 0.268 - t * 0.116, 0x7e6047);
    }
  for (let i = 0; i < (detailed ? 24 : 14); i++) {
    const a = i * 2.4 + seed,
      h = 0.19 + (i % 5) * 0.97 + 0.59 * sin(i * 11 + seed),
      len = 4.2 - (i % 5) * 0.39;
    const p = (t, w = 0, drop = 0) => [
      1.6 + len * t * cos(a) - w * sin(a),
      7 + t * h - 2.45 * t * t - drop,
      -0.34 + len * t * sin(a) + w * cos(a),
    ];
    const tint = [0xf5b362, 0xd5cf9d, 0xb3dbbc, 0xf2fac6, 0xffffff][i % 5];
    const sections = detailed ? 7 : 3;
    for (let j = 0; j < sections; j++) {
      const t = j / sections,
        u = (j + 1) / sections;
      if (detailed && j < 3) beam(p(t), p(u), 0.032, 0x859434);
      for (const s of sides)
        sheet(
          p(t),
          p(t, s * 0.87, 0.39),
          p(u, s * 0.87, 0.39),
          p(u),
          tint,
          "frond",
          0.5 + s * 0.499,
          u,
          0.5,
          t,
        );
    }
  }
  if (detailed)
    for (let i = 0; i < 6; i++)
      ball(
        1.6 + 0.28 * cos(i * 2),
        6.82 - (i % 2) * 0.22,
        -0.34 + 0.29 * sin(i * 2),
        0.16,
        0.22,
        0.16,
        0x88702d,
      );
}
export function bungalow(k) {
  const { box, post, beam, sheet, detailed } = k;
  box(0, -0.18, 0, 8, 0.35, 9.6, cream, "wood");
  for (const s of sides)
    for (const z of [-4, 0, 4]) post(s * 3.55, -2.85, z, 0.18, 5.6, wood);
  box(0, 1.49, -0.85, 6.7, 3, 5.8, 0xffdfac, "wood");
  box(0, 1.39, 2.09, 4.8, 2.78, 0.1, 0x366774, "glass");
  for (const s of sides) {
    post(s * 3.38, 1.56, 3.98, 0.135, 3.12, wood);
    sheet(
      [-5, 3, s * 5],
      [5, 3, s * 5],
      [1.5, 6, 0],
      [-1.5, 6, 0],
      0xffcf88,
      "straw",
      4,
      2.1,
    );
    sheet(
      [s * 5, 3, -5],
      [s * 5, 3, 5],
      [s * 1.5, 6, 0],
      [s * 1.5, 6, 0],
      0xf7c383,
      "straw",
      4,
      2.1,
    );
    box(0, 2.96, 4.92 * s, 10, 0.21, 0.19, wood);
    if (!detailed) continue;
    rail(k, s * 3.91, 0, 9.4);
    for (const j of [-1, 1])
      beam([s * 5, 3, j * 5], [s * 1.5, 6, 0], 0.105, 0x945223);
    for (let i = 0; i < 13; i++)
      box(
        s * 2.94,
        0.34 + i * 0.175,
        2.16,
        0.86,
        0.129,
        0.16,
        teal,
        undefined,
        -0.32,
      );
    for (let i = 0; i < 48; i++)
      box(
        i * 0.208 - 4.9,
        2.91,
        s * 4.98,
        0.19,
        0.26 + 0.13 * sin(i * 7),
        0.15,
        0xd4954b,
      );
    for (let i = 0; i < 4; i++)
      box(s * i * 0.79, 1.38, 2.18, 0.068, 2.78, 0.08, wood);
    box(s * 2.27, 0.3, 3.24, 1.27, 0.23, 0.85, teal);
    box(s * 2.27, 0.64, 2.9, 1.27, 0.68, 0.16, cream, undefined, -0.22);
    post(s * 3.38, 2.4, 3.6, 0.145, 0.42, 0xffbd4d);
    beam([s * 3.34, 2.12, 4], [s * 2.38, 3, 4], 0.13, wood, true);
  }
  box(0, 6, 0, 3.4, 0.22, 0.27, wood);
}
// Only the 4 m bay at each side jetty is left open for foot traffic.
export function pierSection(k, length) {
  const { box, post, detailed } = k;
  box(0, -0.18, 0, 4, 0.28, length, 0xffddab, "wood");
  if (length === 19)
    for (let i = 0; i < 2; i++)
      box(
        0,
        -0.063 - i * 0.13,
        9.69 + i * 0.36,
        4,
        0.135,
        0.38,
        0xf5cf99,
        "wood",
      );
  if (detailed)
    for (let j = 0; j < length * 3; j++)
      box(
        0,
        -0.03,
        j / 3 - length / 2 + 0.166,
        4.05,
        0.06,
        0.321,
        j % 3 ? 0xf7d6aa : 0xecc69a,
        "wood",
      );
  for (const s of sides)
    for (let j = 0; j < 5; j++) {
      const z = -length / 2 + j * 4;
      const gap = length === 20 && j === 1;
      post(s * 1.89, -3.1, z, 0.136, 7.78, wood, 1, 12, "wood");
      if (detailed) {
        if (!gap && (length === 20 || j < 4)) {
          const p = (t) => [
            s * 1.89,
            0.62 - 0.29 * Math.sin(Math.PI * t),
            z + 4 * t,
          ];
          for (let j = 0; j < 10; j++)
            k.beam(
              p(j / 10),
              p((j + 1) / 10),
              0.034,
              0xc09b6e,
              false,
              "fabric",
            );
        }
        if (gap) {
          // Painted cork lifebuoy, lashed to the inside of the piling.
          const point = (i) => [
            s * 1.7,
            0.54 + 0.36 * cos((i * tau) / 32),
            z + 0.36 * sin((i * tau) / 32),
          ];
          for (let j = 0; j < 32; j++)
            k.beam(
              point(j),
              point(j + 1),
              0.092,
              j % 8 < 2 ? 0xfff3d6 : 0xea4d23,
            );
        }
        for (let i = 0; i < 4; i++)
          post(s * 1.89, 0.46 + i * 0.056, z, 0.149, 0.05, cream);
        post(s * 1.89, 0.81, z, 0.156, 0.083, 0x354344);
        if (!gap) {
          post(s * 1.89, 0.97, z, 0.097, 0.24, 0xffe0a1, 1, 12, "light");
          post(s * 1.89, 1.13, z, 0.16, 0.12, 0x394144, 0.2);
        }
      }
    }
}
export function sidePier(k) {
  for (const s of sides) {
    k.box(5.6 * s, -0.18, 0, 7.2, 0.27, 2.72, 0xfbe3c1, "wood");
    for (const t of sides) {
      k.post(s * 6.5, -3.45, t * 1.12, 0.14, 6.78, wood, 1, 10, "wood");
      k.beam(
        [s * 6.5, -1.3, t * 1.12],
        [s * 7.62, -0.23, t * 1.12],
        0.09,
        wood,
        true,
        "wood",
      );
    }
    if (k.detailed)
      for (let j = 0; j < 24; j++)
        k.box(
          s * (2.15 + 0.3 * j),
          -0.03,
          0,
          0.293,
          0.06,
          2.72,
          j % 3 ? 0xeac395 : 0xf6d1ad,
          "wood",
        );
  }
}
export function parasol(k, variant) {
  const { post, sheet, box, beam } = k;
  const color = [0xde5430, teal, 0xe89824][variant % 3];
  post(0, 1.2, 0, 0.048, 2.9, wood);
  const edge = (i, y) => [2 * cos((i * tau) / 16), y, 2 * sin((i * tau) / 16)];
  for (let i = 0; i < 16; i++) {
    const c = i % 2 ? cream : color;
    const peak = [0, 2.8, 0];
    sheet(edge(i, 2.1), edge(i + 1, 2.1), peak, peak, c, "fabric");
    for (let j = 0; j < 4; j++) {
      const a = i + j / 4,
        b = a + 0.25;
      const hem = (t) => edge(t, 2 - 0.115 * Math.sin(Math.PI * (t - i)));
      sheet(hem(a), hem(b), edge(b, 2.1), edge(a, 2.1), c, "fabric", 0.5, 0.16);
    }
    if (k.detailed) {
      beam(edge(i, 2.09), [0, 2.78, 0], 0.019, wood);
      const [x, , z] = edge(i, 2);
      beam([0, 2.02, 0], [x * 0.47, 2.454, z * 0.47], 0.014, wood);
    }
  }
  for (const x of [-0.86, 0.86]) {
    box(x, 0.37, 1, 0.8, 0.12, 1.54, cream, "fabric");
    box(x, 0.68, -0.04, 0.8, 0.1, 0.86, color, "fabric", 0.82);
    for (const s of sides) {
      const a = x + 0.362 * s;
      beam([a, -0.14, 0.11], [a, 0.34, 1.47], 0.052, wood, true, "wood");
      beam([a, -0.14, 1.61], [a, 0.34, 0.17], 0.052, wood, true, "wood");
      beam([a, 0.31, 1.82], [a, 0.31, 0.19], 0.069, wood, true, "wood");
      beam([a, 0.33, 0.2], [a, 0.96, -0.41], 0.069, wood, true, "wood");
    }
    box(x, 0.87, -0.13, 0.59, 0.13, 0.25, cream, "fabric", 0.82);
  }
}
export function sail(k, variant) {
  const { beam, ball, sheet, box } = k;
  ball(0, 0.09, 0, 1, 0.55, 3, 0xf9f3e5);
  box(0, 0.45, 0, 1.52, 0.15, 3.86, wood);
  beam([0, 0.42, 0], [0, 6, 0], 0.052, 0x58322a);
  sheet(
    [0, 5.91, 0],
    [0, 0.95, 0],
    [0, 0.95, 2.48],
    [0.36, 2.55, 1.79],
    variant % 2 ? teal : 0xff7340,
  );
  sheet(
    [0, 5.71, -0.06],
    [0, 0.78, -2.56],
    [0, 1, -0.15],
    [0, 1, -0.15],
    cream,
  );
}
