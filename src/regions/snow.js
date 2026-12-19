import { gable, sides, tau } from "./kit.js";
const snow = 0xe1efff,
  red = 0x982e26,
  wood = 0x673524,
  light = 0xffbf55;
export function fir(k, seed) {
  const count = k.detailed ? 94 : 46;
  k.post(0, 4, 0, 0.214, 9.3, 0xb2a599, 0.063, 9, "bark");
  for (let i = 0; i < count; i++) {
    const t = i / count,
      a = i * 2.39996 + seed,
      r = (2.52 - 2.13 * t) * (0.94 + 0.18 * Math.sin(i * 4.1)),
      y = 1.19 + 7.25 * t + 0.13 * Math.sin(seed + i * 2.4);
    k.place(0, y, 0, a, 1, () => {
      const tip = -0.74 + t * 1.42 + Math.sin(i) * 0.27;
      if (k.detailed)
        k.beam([0, 0, 0], [0, tip * 0.62 - 0.08, r * 0.62], 0.016, 0x494039);
      for (const s of sides) {
        const w = 0.46 * r;
        k.sheet(
          [0, 0, 0],
          [s * w, -0.43, 0],
          [s * w, tip - 0.47, r],
          [0, tip, r],
          i % 3 ? 0xf5faff : 0xd3e6ed,
          "fir",
          s === 1 ? 1 : 0,
          1,
          0.5,
          0,
        );
      }
      const cross = 0.48 * (1 - 0.68 * t);
      k.sheet(
        [0, -cross, 0],
        [0, cross, 0],
        [0, tip + cross, r],
        [0, tip - cross, r],
        i % 4 ? 0xc3d7da : 0xf7fffe,
        "fir",
      );
    });
  }
}
function windowFrame(k, x, y, z) {
  k.box(x, y, z, 1.51, 1.63, 0.19, wood);
  k.box(x, y, z + 0.1, 1.22, 1.32, 0.075, light, "fabric");
  if (!k.detailed) return;
  for (const s of sides) {
    k.box(x + s * 0.96, y, z + 0.13, 0.42, 1.51, 0.137, red, "wood");
    for (let i = -5; i <= 5; i++)
      k.box(
        x + s * 0.96,
        y + i * 0.123,
        z + 0.21,
        0.36,
        0.106,
        0.06,
        0xa84130,
        "wood",
        0.32,
      );
    k.box(x, y + s * 0.78, z + 0.23, 1.72, 0.15, 0.36, snow);
  }
  k.box(x, y, z + 0.17, 0.078, 1.41, 0.05, wood);
  k.box(x, y, z + 0.17, 1.35, 0.087, 0.05, wood);
}
export function chalet(k, v) {
  const c = [0xb75131, 0xdb9757, 0x793c2b][v % 3];
  k.box(0, 1.38, 0, 8.5, 5.76, 8, c, "wood");
  k.box(0, 0, 0, 8.79, 1.55, 8.23, 0xb9bbc5, "stone");
  gable(k, 5.29, 5.27, 4.17, 3.66, snow, "snow", 0.5);
  k.box(2.67, 6, 1, 1.01, 3.8, 0.9, 0xb07a5e, "stone");
  k.box(2.67, 7.9, 1, 1.27, 0.36, 1.26, snow);
  for (const s of sides) {
    windowFrame(k, 2.59 * s, 2.24, 4.18);
    windowFrame(k, 1.08 * s, 5.19, 4.7);
    if (k.detailed) {
      for (let i = 0; i < 13; i++)
        k.beam(
          [-4.49, 0.86 + i * 0.255, s * 4.02],
          [4.49, 0.86 + i * 0.255, s * 4.02],
          0.091,
          c,
        );
      for (let j = 0; j < 19; j++)
        k.post(
          s * 5.18,
          4.02,
          j * 0.53 - 4.9,
          0.048 + 0.03 * Math.sin(j),
          0.22 + 0.32 * Math.abs(Math.sin(j * 4)),
          0xcfeafa,
          1.85,
          6,
        );
      k.beam([0, 7.69, 5.25], [s * 5.43, 3.89, 5.25], 0.21, wood, true);
      for (let i = 0; i < 15; i++)
        k.ball(
          s * i * 0.36,
          7.36 - i * 0.25,
          5.26,
          0.068,
          0.084,
          0.068,
          i % 2 ? light : 0xff4722,
        );
    }
  }
  k.box(0, 1.36, 4.21, 1.68, 2.77, 0.18, wood);
  k.box(0, 1.98, 4.33, 0.92, 0.72, 0.12, light);
  for (let i = 0; i < 3; i++)
    k.box(
      0,
      0.43 - i * 0.18,
      4.51 + i * 0.32,
      2.29,
      0.19,
      0.42,
      0xb19280,
      "wood",
    );
}
export function chapel(k) {
  k.box(0, 3.23, 0, 11, 9.32, 14, 0xfff2da);
  gable(k, 6.41, 8, 7.8, 6.1, snow, "snow", 0.53);
  k.box(0, 8, 7, 4.6, 17.3, 4.68, red, "wood");
  for (let i = 0; i < 4; i++)
    k.place(0, 0, 7, (i * tau) / 4, 1, () => {
      for (const s of sides) k.box(s * 2.19, 8, 2.32, 0.26, 16.7, 0.21, snow);
      k.box(0, 14.46, 2.39, 2.35, 3.42, 0.09, wood);
      for (let j = 0; j < 9; j++)
        k.box(
          0,
          13.21 + j * 0.34,
          2.49,
          2.21,
          0.18,
          0.18,
          0xba7040,
          undefined,
          0.43,
        );
      k.ball(0, 10, 2.48, 1.64, 1.64, 0.16, 0xfff2d3);
      for (let i = 0; i < 12; i++)
        k.box(
          1.33 * Math.sin((i * tau) / 12),
          10 + 1.33 * Math.cos((i * tau) / 12),
          2.62,
          0.11,
          0.24,
          0.08,
          wood,
          undefined,
          0,
          0,
          (-i * tau) / 12,
        );
      k.beam([0, 10, 2.69], [0.95, 10.72, 2.69], 0.075, wood);
      k.beam([0, 10, 2.69], [-0.61, 10.37, 2.69], 0.089, wood);
    });
  k.box(0, 16.82, 7, 5.77, 0.51, 5.77, snow);
  k.place(0, 0, 7, tau / 8, 1, () =>
    k.post(0, 22, 0, 4, 10.39, 0x344f60, 0.01, 4),
  );
  k.post(0, 27.12, 7, 0.111, 3, 0xd1932b);
  k.ball(0, 28.52, 7, 0.31, 0.36, 0.31, light);
  k.box(0, 2.16, 9.48, 2.99, 4.64, 0.36, wood);
  for (const s of sides) windowFrame(k, s * 3.98, 3.48, 7.07);
}
export function cableCar(k) {
  const trim = 0x28373d,
    enamel = 0xca3925;
  k.box(0, 0.095, 0, 2.44, 0.17, 2.89, trim);
  k.box(0, 2.23, 0, 2.65, 0.14, 3, trim);
  k.box(0, 2.34, 0, 2.7, 0.11, 3.05, snow);
  for (const side of sides) {
    k.box(side * 0.95, 0.52, 0, 0.48, 0.18, 2.6, wood);
    k.box(side * 1.18, 0.69, 0, 0.11, 0.52, 2.6, trim);
    k.box(side * 1.24, 0.461, 0, 0.11, 0.692, 2.92, enamel);
    k.box(0, 0.461, side * 1.43, 2.51, 0.692, 0.11, enamel);
    k.box(0, 1.49, side * 1.43, 2.42, 1.37, 0.03, 0x386882, "glass");
    k.box(side * 1.24, 1.49, 0, 0.03, 1.37, 2.8, 0x386882, "glass");
    for (const y of [0.24, 0.735, 0.845, 2.125]) {
      const color = y < 0.8 ? 0xffda90 : trim;
      k.box(side * 1.24, y, 0, 0.13, 0.048, 2.96, color);
      k.box(0, y, side * 1.43, 2.55, 0.048, 0.137, color);
    }
    for (const z of [-1.4, 0, 1.4])
      k.box(side * 1.24, 1.49, z, 0.116, 1.41, 0.107, trim);
    for (const x of [-0.57, 0.57])
      k.ball(x, 0.49, side * 1.49, 0.087, 0.087, 0.03, light, false, "light");
    k.box(
      0,
      0.49,
      side * 1.498,
      0.33,
      0.33,
      0.021,
      snow,
      undefined,
      0,
      0,
      0.785,
    );
    k.box(0, 0.49, side * 1.514, 0.2, 0.2, 0.021, trim, undefined, 0, 0, 0.785);
    k.beam([side * 0.92, 2.41, 0], [0, 2.98, 0], 0.067, trim);
    k.box(side * 1.135, 2.23, 0, 0.071, 0.065, 2.72, light, "light");
  }
  k.box(0, 2.444, 0, 2.02, 0.16, 0.64, trim);
  k.post(0, 3.41, 0, 0.082, 1.5, trim);
  k.box(0, 4.185, 0, 0.24, 0.19, 1.29, trim);
  for (const z of [-0.5, 0.5]) k.ball(0, 4.19, z, 0.16, 0.17, 0.17, 0x93a3ac);
}
