// Offline joinery and facade details. Local +Z is the principal entrance.
import { sides, tau } from "../src/regions/kit.js";
import { bungalow } from "../src/regions/coast.js";
import { arch, palace } from "../src/regions/desert.js";
import { chapel, chalet } from "../src/regions/snow.js";
import { pagoda, laneHouse } from "../src/regions/town.js";
import { spire } from "../src/regions/city.js";
import { random } from "../src/world.js";
const { sin, cos, PI } = Math;
const brass = 0xe6ac50,
  teak = 0x91502c,
  iron = 0x303938,
  ivory = 0xffefd0;
function sign(k, x, y, z, w, h, id) {
  k.box(x, y, z, w + 0.12, h + 0.12, 0.14, iron);
  k.sheet(
    [x - w / 2, y - h / 2, z + 0.08],
    [x + w / 2, y - h / 2, z + 0.08],
    [x + w / 2, y + h / 2, z + 0.08],
    [x - w / 2, y + h / 2, z + 0.08],
    0xffffff,
    "sign" + id,
  );
}
function villa(k) {
  bungalow(k);
  const rng = random(498);
  // Bundled reed roof with a ridge cap and lapped courses, rather than a single plane.
  for (let i = 0; i < 5; i++)
    k.post((i - 2) * 0.69, 6.07, 0, 0.39, 0.26, 0xc79a58, 0.82, 12, "straw");
  for (const s of sides) {
    for (let j = 1; j < 6; j++) {
      const t = j / 6,
        y = 3 + t * 3,
        z = 5 * (1 - t),
        w = 5 - 3.5 * t;
      k.beam(
        [-w, y + 0.03, s * z],
        [w, y + 0.03, s * z],
        0.057,
        0xe0b077,
        false,
        "straw",
      );
      k.beam(
        [s * w, y + 0.03, -z],
        [s * w, y + 0.03, z],
        0.057,
        0xe0b077,
        false,
        "straw",
      );
    }
    k.beam(
      [s * 0.19, 1.01, 2.29],
      [s * 0.19, 1.59, 2.29],
      0.03,
      brass,
      false,
      "metal",
    );
    for (const y of [1.01, 1.59])
      k.beam(
        [s * 0.19, y, 2.14],
        [s * 0.19, y, 2.29],
        0.028,
        brass,
        false,
        "metal",
      );
    k.box(s * 0.19, 1.35, 2.215, 0.079, 2.73, 0.064, teak, "wood");
    k.box(s * 1.72, 2.63, 2.34, 3.44, 0.22, 0.36, teak, "wood");
    for (let j = 0; j < 10; j++)
      k.box(
        s * (2.25 - j * 0.132),
        1.32,
        2.27 + 0.04 * sin(j * 2.5),
        0.16,
        2.54,
        0.086,
        0xf2ebd8,
        "fabric",
        0,
        0.34 * sin(j),
        s * 0.092,
      );
    k.beam([s * 3.38, 2.94, 3.61], [s * 3.38, 2.54, 3.61], 0.024, iron);
    k.post(s * 3.38, 2.4, 3.6, 0.167, 0.35, 0xffdb9e, 1, 10, "light");
    for (const y of [2.19, 2.61])
      k.post(s * 3.38, y, 3.6, 0.196, 0.065, iron, 1, 10, "metal");
    for (const j of sides) {
      k.beam([s * 3.55, -2, j * 4], [s * 1.68, -0.2, j * 4], 0.095, teak);
      k.beam([s * 3.55, -2, j * 4], [s * 3.55, -0.2, j * 2], 0.092, teak);
    }
    k.place(0, 0, 0, (s * PI) / 2, 1, () => {
      for (const x of [-2.38, 0.05]) {
        k.box(x, 1.68, 3.38, 1.82, 1.72, 0.14, 0x47616a, "glass");
        for (const a of sides) {
          k.box(x + a * 0.9, 1.66, 3.5, 0.1, 1.85, 0.12, teak);
          k.box(x, 1.68 + a * 0.89, 3.5, 2, 0.12, 0.26, 0xc88445);
        }
        for (let i = 0; i < 9; i++)
          k.box(
            x,
            2.44 - i * 0.088,
            3.59,
            1.72,
            0.06,
            0.09,
            0x97622b,
            "wood",
            0.65,
          );
        k.box(x, 1.67, 3.5, 0.064, 1.66, 0.08, teak);
      }
    });
    for (let j = 0; j < 2; j++)
      k.place(0, 0, 0, (j ? PI / 2 : 0) + (s < 0 ? PI : 0), 1, () => {
        for (let i = 0; i < 44; i++) {
          const x = i * 0.23 - 5;
          k.sheet(
            [x, 2.72 - rng() * 0.25, 5.09],
            [x + 0.24, 2.73 - rng() * 0.2, 5.12],
            [x + 0.21, 3.35, 4.54],
            [x, 3.35, 4.54],
            0xe5b570,
            "straw",
            0.14,
            0.44,
          );
        }
        for (let i = -5; i <= 5; i++)
          k.beam([i * 0.85, 2.86, 5.12], [i * 0.81, 3.38, 4.08], 0.061, teak);
      });
    for (let j = 0; j < 5; j++)
      k.post(s * 3.38, 0.49 + j * 0.072, 3.98, 0.148, 0.064, ivory);
    k.box(s * 2.28, 0.15, 3.29, 1.4, 0.27, 0.92, 0x713b20, "wood");
    k.box(
      s * 2.28,
      0.52,
      3.2,
      0.41,
      0.41,
      0.16,
      ivory,
      "fabric",
      -0.35,
      0.1,
      0.18,
    );
  }
}
function gate(k) {
  arch(k);
  for (const s of sides) {
    k.place(0, 0, 0, s === 1 ? 0 : PI, 1, () => {
      for (const j of sides) {
        const x = j * 4.59;
        k.box(x, 3.79, 1.446, 1.48, 6.91, 0.117, 0x14515e);
        for (const b of sides)
          k.box(x + b * 0.815, 3.84, 1.51, 0.095, 6.99, 0.135, brass, "metal");
        for (let i = 0; i < 8; i++) {
          const y = 0.9 + i * 0.83;
          for (const a of [0, PI / 4])
            k.box(
              x,
              y,
              1.53 + a * 0.01,
              0.6,
              0.6,
              0.056,
              0x34a9af,
              "glaze",
              0,
              0,
              a,
            );
          k.box(
            x,
            y,
            1.583,
            0.36,
            0.36,
            0.052,
            0xffedc2,
            "glaze",
            0,
            0,
            PI / 4,
          );
          k.box(x, y, 1.62, 0.21, 0.21, 0.043, 0x205d77, "glaze");
        }
        for (let i = 0; i < 4; i++)
          k.box(
            x,
            0.07 + i * 0.13,
            1.49,
            2.02 - i * 0.108,
            0.14,
            0.54 - i * 0.1,
            0xedbd81,
            "blocks",
          );
      }
      for (let i = -12; i <= 12; i++)
        k.box(
          i * 0.46,
          8.306,
          1.733,
          0.21,
          0.21,
          0.09,
          brass,
          "metal",
          0,
          0,
          0.785,
        );
      // Solid masonry spandrels between the arch and the lintel.
      for (let j = 0; j < 22; j++) {
        const point = (j, top) => {
          const x = (j / 22 - 0.5) * 6.44;
          return [x, top ? 7.99 : 4 + Math.sqrt(3.94 ** 2 - x * x), 1.37];
        };
        k.sheet(
          point(j, false),
          point(j + 1, false),
          point(j + 1, true),
          point(j, true),
          0xffdb9d,
          "blocks",
          0.12,
          0.85,
        );
      }
    });
    for (let j = 0; j < 6; j++)
      k.post(
        s * 3.25,
        0.83 + 0.45 * j,
        1.55,
        0.476 - 0.012 * j,
        0.043,
        brass,
        1,
        18,
        "metal",
      );
  }
}
function court(k) {
  palace(k);
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = s * (2 + i * 3.08);
      for (let j = -2; j <= 2; j++)
        k.box(x + j * 0.25, 4.18, 8.23, 0.043, 6.32, 0.046, brass, "metal");
      for (let j = 0; j < 9; j++)
        k.box(x, j * 0.68 + 1.36, 8.23, 1.44, 0.052, 0.052, brass, "metal");
    }
    for (let j = 0; j < 18; j++)
      k.place(14 * s, 0, 6, (j * tau) / 18, 1, () => {
        k.box(0, 16.28, 2.11, 0.076, 1.57, 0.08, brass, "metal");
        k.box(0, 15.6, 2.13, 0.78, 0.1, 0.12, brass, "metal");
        k.box(0, 14.89, 1.98, 0.43, 1.07, 0.075, 0x135c6d, "glaze");
      });
    k.box(0.68 * s, 2.27, 8.1, 1.34, 4.58, 0.32, teak, "wood");
    for (const y of [0.38, 1.38, 2.85, 4.12])
      k.box(0.68 * s, y, 8.33, 1.36, 0.11, 0.105, brass, "metal");
  }
  for (let i = -9; i <= 9; i++)
    k.box(i * 1.28, 10.58, 10.29, 0.72, 0.69, 1.37, 0xffdea2, "blocks");
}
function lodge(k, v) {
  chalet(k, v);
  const rng = random(77);
  for (const s of sides) {
    k.place(0, 0, 0, (s * PI) / 2, 1, () => {
      for (const x of [-2, 1.9]) {
        k.box(x, 2.28, 4.26, 2.24, 1.93, 0.16, teak, "wood");
        k.box(x, 2.28, 4.37, 1.96, 1.6, 0.1, 0xe4b772, "glass");
        for (const j of [-1, 0, 1])
          k.box(x + j * 0.46, 2.29, 4.46, 0.078, 1.7, 0.08, ivory);
        k.box(x, 2.48, 4.46, 2, 0.076, 0.08, ivory);
        k.box(x, 1.36, 4.43, 2.32, 0.18, 0.42, 0xeaf6ff, "snow");
      }
      for (let j = -4; j <= 4; j++)
        k.box(j * 0.9, 3.94, 4.71, 0.18, 0.32, 1.27, teak, "wood");
    });
    for (let j = 0; j < 15; j++)
      k.box(
        5.26 * s,
        4.39,
        -4.97 + j * 0.71,
        0.34,
        0.17 + 0.14 * rng(),
        0.73,
        0xecf6ff,
        "snow",
      );
    k.box(s * 3.98, 2.27, 4.15, 0.28, 4.54, 0.33, teak, "wood");
    k.box(s * 0.79, 1.32, 4.38, 0.13, 2.64, 0.16, ivory);
    for (const y of [0.47, 1.25])
      k.box(s * 0.34, y, 4.34, 0.53, 0.58, 0.071, 0xa46135, "wood");
    for (let i = 0; i < 5; i++)
      k.box(2.68 * s, 1.42 + i * 0.39, 4.46, 1.43, 0.053, 0.06, 0x673624);
  }
  k.ball(0.49, 1.13, 4.44, 0.072, 0.072, 0.068, brass, false, "metal");
  k.box(0, 2.94, 4.39, 2.54, 0.23, 1.28, 0xe7efff, "snow", 0.16);
  for (const s of sides) {
    k.beam(
      [s * 0.91, 2.18, 4.29],
      [s * 0.91, 2.71, 4.87],
      0.115,
      teak,
      true,
      "wood",
    );
    k.box(s * 0.91, 2.69, 4.63, 0.15, 0.16, 0.81, teak, "wood");
  }
  k.box(0, 4.09, 4.76, 5.91, 0.23, 1.49, teak, "wood");
  k.box(0, 4.99, 5.45, 5.94, 0.14, 0.18, teak, "wood");
  k.box(0, 5.09, 5.45, 5.98, 0.1, 0.21, 0xecf5ff, "snow");
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.28;
    k.box(x, 4.54, 5.46, 0.112, 0.81, 0.12, teak, "wood");
    if (v === 0)
      k.box(x, 4.56, 5.46, 0.18, 0.18, 0.134, ivory, "wood", 0, 0, PI / 4);
  }
  for (let j = 0; j < 29; j++) {
    const a = (j * tau) / 29,
      x = 0.35 * sin(a),
      y = 1.93 + 0.35 * cos(a);
    k.ball(x, y, 4.46, 0.096, 0.109, 0.089, j % 3 ? 0x335734 : 0x486933, true);
    if (j % 4 === 0)
      k.ball(x, y, 4.55, 0.046, 0.046, 0.046, 0xc82717, false, "glaze");
  }
}
function church(k) {
  chapel(k);
  for (const s of sides) {
    for (const y of [0.52, 1.78, 3.08]) {
      k.box(s * 0.69, y, 9.818, 0.97, 0.67, 0.071, 0x713b24, "wood");
      for (const a of sides)
        k.box(s * 0.69, y + a * 0.32, 9.87, 1.01, 0.048, 0.048, brass, "metal");
    }
    k.box(s * 4.04, 0.49, 7.08, 3.45, 1.25, 0.28, 0xb6ac9b, "stone");
    k.box(s * 4.04, 1.16, 7.08, 3.48, 0.154, 0.47, 0xeaf3ff, "snow");
    for (const x of [2.61, 5.41])
      k.box(s * x, 3.78, 7.13, 0.24, 7.67, 0.4, teak, "wood");
    k.beam(
      [0, 6.01, 10.37],
      [s * 2.21, 4.58, 10.37],
      0.159,
      teak,
      true,
      "wood",
    );
    k.beam(
      [s * 1.63, 3.89, 9.82],
      [s * 1.63, 4.86, 10.28],
      0.156,
      teak,
      true,
      "wood",
    );
    for (const x of [2.31, 2.42])
      k.box(s * x, 7.49, 9.42, 0.12, 15.08, 0.24, 0xe0cca1, "wood");
  }
  for (let i = 0; i < 4; i++) {
    const y = 17.4 + i * 2.09,
      r = 4 * (1 - (y - 16.81) / 10.39);
    k.place(0, 0, 7, tau / 8, 1, () =>
      k.post(0, y, 0, r + 0.102, 0.151, 0x475c65, 0.98, 4, "metal"),
    );
  }
  for (const s of sides) {
    k.place(0, 0, 0, (s * PI) / 2, 1, () => {
      for (const x of [-5, -1.66, 1.66, 5]) {
        k.box(x, 3.64, 5.56, 1.62, 4.86, 0.184, 0x255168, "glass");
        for (const dx of [-0.72, 0, 0.72])
          k.box(x + dx, 3.64, 5.7, 0.083, 4.88, 0.11, ivory);
        for (let j = 0; j < 6; j++)
          k.box(x, 1.32 + j * 0.92, 5.73, 1.64, 0.079, 0.11, ivory);
      }
    });
    k.box(1.62 * s, 2.46, 9.61, 0.34, 4.94, 0.41, ivory);
    k.box(0.7 * s, 2, 9.71, 1.3, 3.81, 0.15, teak, "wood");
    for (let j = 0; j < 4; j++)
      k.box(0.7 * s, 0.62 + j * 0.87, 9.83, 1.26, 0.09, 0.09, iron);
    k.box(
      1.04 * s,
      5.29,
      9.56,
      2.62,
      0.29,
      1.75,
      0xeff7ff,
      "snow",
      0,
      0,
      -s * 0.59,
    );
  }
  for (let i = 0; i < 4; i++)
    k.place(0, 0, 7, (i * PI) / 2, 1, () => {
      for (const y of [5.95, 7.38, 12.32, 16.61])
        k.box(0, y, 2.42, 5.18, 0.22, 0.52, ivory);
      for (let j = 0; j < 48; j++)
        k.box(
          1.52 * sin((j * tau) / 48),
          10 + 1.52 * cos((j * tau) / 48),
          2.59,
          0.213,
          0.112,
          0.088,
          brass,
          "metal",
          0,
          0,
          (-j * tau) / 48,
        );
      for (let j = 0; j < 3; j++)
        k.box(0, 6.19 + j * 0.41, 2.37, 4.23, 0.31, 0.135, 0x804330, "wood");
    });
}
function shop(k, v) {
  laneHouse(k, v);
  const wood = 0x672f1b,
    edge = 0xc68a43;
  for (const s of sides) {
    // Set the lintel on carved brackets; hang the lantern from a short chain.
    k.box(s * 3.68, 2.99, 4.93, 0.13, 0.13, 0.68, wood, "wood");
    k.post(s * 3.68, 2.93, 5.09, 0.024, 0.17, brass, 1, 8, "metal");
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.25;
      k.box(
        s * 2.91 + a,
        2.34,
        4.524,
        0.145,
        0.145,
        0.048,
        edge,
        "wood",
        0,
        0,
        PI / 4,
      );
      k.box(
        s * 2.91 + a,
        2.34,
        4.55,
        0.094,
        0.094,
        0.039,
        wood,
        "wood",
        0,
        0,
        PI / 4,
      );
    }
    for (let j = 0; j < 18; j++) {
      const t = (j * tau) / 18,
        u = ((j + 1) * tau) / 18;
      k.beam(
        [s * 0.15 + 0.093 * sin(t), 0.866 + 0.093 * cos(t), 4.716],
        [s * 0.15 + 0.093 * sin(u), 0.866 + 0.093 * cos(u), 4.716],
        0.015,
        brass,
        false,
        "metal",
      );
    }
  }
  for (const side of sides)
    k.place(0, 0, 0, side === 1 ? 0 : PI, 1, () => {
      sign(k, 0, 3.14, 5.55, 3.21, 0.72, v);
      for (const s of sides) {
        k.box(1.08 * s, 3.38, 5, 0.135, 0.19, 1.22, wood);
        for (const x of [1.47, 4.31]) {
          k.post(x * s, 0.24, 4.56, 0.26, 0.48, 0xbab5af, 1, 10, "stone");
          k.box(x * s, 2.86, 4.85, 0.18, 0.19, 1.03, wood);
          k.box(x * s, 2.75, 4.77, 0.68, 0.11, 0.29, edge);
        }
        for (let i = 0; i < 5; i++) {
          const x = s * (2.09 + i * 0.41);
          k.box(x, 0.63, 4.47, 0.34, 0.59, 0.08, wood, "wood");
          k.box(x, 2.35, 4.48, 0.22, 0.22, 0.046, edge, "wood", 0, 0, PI / 4);
        }
        for (const y of [0.84, 2.67])
          k.box(s * 2.89, y, 4.49, 2.46, 0.12, 0.33, wood, "wood");
        k.box(s * 0.66, 0.59, 4.47, 1.06, 0.76, 0.12, 0x893e21, "wood");
        k.ball(
          0.15 * s,
          0.96,
          4.65,
          0.074,
          0.083,
          0.063,
          brass,
          false,
          "metal",
        );
      }
      if (v !== 1)
        for (let i = -5; i <= 5; i++) {
          k.box(i * 0.78, 4.25, 5.4, 0.161, 0.124, 0.19, edge);
          k.box(
            i * 0.78,
            3.72,
            5.45,
            0.33,
            0.33,
            0.066,
            wood,
            "wood",
            0,
            0,
            PI / 4,
          );
        }
    });
}
function tower(k) {
  pagoda(k);
  for (let j = 0; j < 6; j++)
    for (let a = 0; a < 4; a++)
      k.place(0, 1.2 + j * 4.1, 0, (a * PI) / 2, 1, () => {
        const r = 5.54 - j * 0.5;
        k.box(0, 0, r, r * 2.1, 0.24, 1.48, teak, "wood");
        k.box(0, 0.95, r + 0.4, r * 2.21, 0.12, 0.15, 0xb13513);
        for (let i = -7; i <= 7; i++)
          k.box(i * r * 0.15, 0.47, r + 0.4, 0.1, 0.96, 0.1, 0x782f18);
      });
}
function office(k, v) {
  const h = [28, 43, 58][v],
    accent = [0xb78155, 0xdacfb8, 0x617784][v],
    pane = [0x406474, 0x416074, 0x245873][v];
  k.box(0, h / 2, 0, 14.65, h, 14.65, pane, "glass");
  k.box(0, h + 0.18, 0, 15.14, 0.48, 15.14, iron, "metal");
  k.box(0, h + 0.96, 0, 11, 1.52, 10, 0x78909a);
  for (const s of sides)
    k.post(s * 2, h + 2.1, 0, 1.42, 1.13, iron, 1.19, 12, "metal");
  for (let j = 0; j < 4; j++)
    k.place(0, 0, 0, (j * PI) / 2, 1, () => {
      for (let y = 4.6; y < h; y += 3.6) {
        k.box(0, y, 7.38, 15, 0.58, 0.29, 0x2a3944);
        k.box(0, y + 0.29, 7.49, 15, 0.09, 0.23, accent, "metal");
        if (v === 0 || y % 7 < 3)
          k.box(0, y + 0.58, 7.56, 15, 0.095, 0.42, accent, "metal");
      }
      for (let i = -5; i <= 5; i++)
        k.box(
          1.46 * i,
          h / 2,
          7.46,
          v === 1 ? 0.2 : 0.094,
          h,
          0.3,
          accent,
          "metal",
        );
      for (const s of sides) {
        k.box(s * 5.08, 1.86, 7.43, 4.04, 3.72, 0.12, 0x173041, "shopglass");
        for (let i = 0; i < 5; i++)
          k.box(s * (3.1 + i), 1.86, 7.54, 0.057, 3.72, 0.14, iron);
        k.box(s * 1.11, 1.57, 7.51, 2.1, 3.1, 0.13, 0x31414d, "shopglass");
        k.box(s * 0.28, 1.42, 7.69, 0.05, 1.36, 0.052, brass, "metal");
        k.box(s * 2.72, 1.93, 7.49, 0.78, 3.92, 0.73, 0x60656b, "lime");
        k.box(s * 2.72, 0.25, 7.49, 0.94, 0.49, 0.84, iron);
        for (let i = 0; i < 3; i++)
          k.beam(
            [s * (i * 2.55 + 1.39), 5.01, 7.59],
            [s * (i * 2.55 + 1.39), 3.65, 8.12],
            0.027,
            iron,
          );
      }
      k.box(0, 3.59, 7.67, 15.13, 0.16, 0.97, iron, "metal");
      k.box(0, 3.49, 8.12, 14.96, 0.059, 0.084, 0xffcf89, "light");
      sign(k, 0, 4.05, 7.91, 4.16, 0.76, 3 + v);
    });
}
function observatory(k) {
  spire(k);
  for (let j = 0; j < 48; j++)
    k.place(0, 0, 0, (j * tau) / 48, 1, () => {
      k.box(0, 3.15, 5.23, 0.12, 6.34, 0.21, ivory);
      for (const y of [19.38, 34.38])
        k.box(0, y, 7.28, 0.97, 0.26, 0.38, brass, "metal");
    });
  k.post(0, 6.48, 0, 6.42, 0.47, iron, 1, 48, "metal");
}
export const landmarks = {
  island: { Villa: villa },
  desert: { Gate: gate, Court: court },
  snow: {
    Church: church,
    Lodge: (k) => lodge(k, 0),
    Cabin: (k) => lodge(k, 1),
  },
  town: {
    Tower: tower,
    Tea: (k) => shop(k, 0),
    Inn: (k) => shop(k, 1),
    Silk: (k) => shop(k, 2),
  },
  city: {
    Port: (k) => office(k, 0),
    Cafe: (k) => office(k, 1),
    Bank: (k) => office(k, 2),
    Observatory: observatory,
  },
};
