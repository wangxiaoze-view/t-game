import { sides, tau } from "./kit.js";
import { bridgeHeight } from "./catalog.js";
const timber = 0x542b20,
  ink = 0x34373c,
  vermilion = 0xb62a15,
  gold = 0xf6af39,
  white = 0xfff5d8;
function lantern(k, x, y, z) {
  k.ball(x, y, z, 0.31, 0.43, 0.31, 0xf03717);
  for (const s of sides) k.post(x, y + s * 0.41, z, 0.17, 0.105, gold);
  k.post(x, y - 0.62, z, 0.048, 0.35, vermilion);
  if (k.detailed)
    for (let j = -2; j <= 2; j++)
      k.post(
        x,
        y + j * 0.126,
        z,
        Math.sqrt(1 - (j * 0.29) ** 2) * 0.316,
        0.014,
        0xff7033,
      );
}
// A swept four-sided roof, raised along the corner ridges and at the eave tips.
function roof(k, y, w, h) {
  const { sheet, beam, place, detailed } = k;
  for (let i = 0; i < 4; i++)
    place(0, y, 0, (i * tau) / 4, 1, () => {
      const pt = (x, v) => [
        x * w * (1 - 0.76 * v),
        h * (v * 0.56 + v * v * 0.44 + 0.34 * x ** 6 * (1 - v)),
        w * (1 - 0.76 * v),
      ];
      const n = detailed ? 18 : 6;
      for (let j = 0; j < n; j++) {
        const a = (j * 2) / n - 1,
          b = ((j + 1) * 2) / n - 1;
        beam(pt(a, 0), pt(b, 0), 0.105, ink);
        for (let l = 0; l < 3; l++) {
          const v = l / 3,
            t = (l + 1) / 3;
          sheet(
            pt(a, v),
            pt(b, v),
            pt(b, t),
            pt(a, t),
            0x687684,
            "tile",
            0.36,
            0.32,
          );
          if (detailed) beam(pt(a, v), pt(a, t), 0.045, 0x404653);
        }
      }
      beam(pt(1, 0), [w * 1.07, h * 0.64, w * 1.07], 0.086, ink);
      beam(pt(1, 0), pt(1, 1), 0.105, ink);
      if (detailed)
        for (let j = -3; j <= 3; j++) {
          k.box(j * w * 0.21, -0.13, w * 0.8, 0.16, 0.24, w * 0.36, timber);
          k.box(j * w * 0.21, -0.31, w * 0.74, 0.4, 0.12, 0.49, vermilion);
        }
    });
  k.box(0, y + h, 0, 0.5 * w, 0.21, 0.5 * w, ink);
}
function lattice(k, x, y, z, w, h) {
  k.box(x, y, z, w, h, 0.12, 0xf6c77e);
  if (!k.detailed) return;
  for (let j = -3; j <= 3; j++)
    k.box(x + (w * j) / 6, y, z + 0.092, 0.055, h, 0.063, timber);
  for (let j = -2; j <= 2; j++)
    k.box(x, y + (h * j) / 4, z + 0.092, w, 0.065, 0.075, timber);
}
export function laneHouse(k, variant) {
  const { box, post, detailed, place } = k;
  const height = variant % 3 === 1 ? 3.65 : 6.75;
  box(0, height / 2 - 0.3, 0, 9, height + 0.6, 8.5, white);
  box(0, 0.21, 0, 9.23, 1.1, 8.71, 0x93887b, "stone");
  roof(k, height, 5.46, 2.06);
  for (let f = 0; f < height - 1; f += 3.1) {
    for (const s of sides)
      place(0, f, 0, s === 1 ? 0 : Math.PI, 1, () => {
        box(0, 3.1, 4.45, 9.58, 0.29, 0.8, timber);
        for (const x of [-4.32, -1.48, 1.48, 4.32])
          post(x, 1.55, 4.54, 0.135, 3.15, timber);
        for (const x of [-2.91, 0, 2.91]) {
          if (x || f) lattice(k, x, 1.72, 4.32, 2.26, 1.82);
          else {
            box(0, 1.39, 4.35, 2.64, 2.78, 0.16, timber);
            for (const j of sides) {
              lattice(k, j * 0.66, 1.84, 4.46, 1.15, 1.46);
              post(0.17 * j, 0.95, 4.5, 0.061, 0.21, gold);
            }
          }
        }
        if (f) {
          box(0, 0.09, 4.81, 9.48, 0.21, 1.36, timber);
          box(0, 1.09, 5.39, 9.48, 0.12, 0.113, timber);
          if (detailed)
            for (let i = -13; i <= 13; i++)
              box(i * 0.35, 0.59, 5.38, 0.066, 1, 0.088, timber);
        }
      });
  }
  for (const s of sides) {
    lantern(k, s * 3.68, 2.44, 5.09);
    box(s * 4.5, 3.24, 0, 0.22, 0.29, 8.7, timber);
    for (const z of [-3, 0, 3])
      box(s * 4.52, 1.82, z, 0.18, 1.61, 1.82, timber);
    if (detailed) box(s * 4.42, height + 0.22, 0, 0.34, 0.56, 9.8, ink);
  }
  if (detailed) {
    box(0, 3.35, 4.89, 2.75, 0.7, 0.18, 0x183837);
    for (const x of [-0.63, 0, 0.63])
      box(x, 3.35, 5, 0.32, 0.32, 0.04, gold, undefined, 0, 0, 0.785);
  }
}
export function pagoda(k) {
  const { box, post, place } = k;
  for (let j = 0; j < 4; j++)
    box(
      0,
      0.15 + j * 0.31,
      0,
      14 - j * 0.81,
      0.32,
      14 - j * 0.81,
      0xb9b1a3,
      "stone",
    );
  for (let i = 0; i < 6; i++) {
    const y = 1.2 + i * 4.1,
      r = 5 - i * 0.5;
    box(0, y + 1.94, 0, r * 1.85, 4.3, r * 1.85, vermilion);
    for (let a = 0; a < 4; a++)
      place(0, y, 0, (a * tau) / 4, 1, () => {
        for (const s of sides) {
          post(s * r * 0.98, 1.78, r * 0.98, 0.24, 3.6, timber);
          lantern(k, s * r, 2.7, r + 0.53);
        }
        for (const x of [-0.58, 0, 0.58])
          lattice(k, x * r, 1.69, r * 0.93, 0.46 * r, 2.38);
        box(0, 3.09, r, 2.12 * r, 0.25, 0.4, gold);
      });
    roof(k, y + 3.68, r + 2.02, i === 5 ? 3.48 : 2.41);
  }
  post(0, 30.9, 0, 0.7, 4.8, gold, 0.025);
  for (let j = 0; j < 7; j++)
    post(0, 29.4 + j * 0.44, 0, 0.89 - j * 0.11, 0.19, gold);
}
export function bridge(k) {
  const y = (z) => bridgeHeight(z - 22);
  for (let z = -15; z < 15; z++) {
    const slope = y(z + 1) - y(z),
      h = (y(z) + y(z + 1)) * 0.5;
    k.box(
      0,
      h - 0.37,
      z + 0.5,
      5.4,
      0.74,
      Math.hypot(1, slope) + 0.14,
      0xd0c7b8,
      "stone",
      -Math.atan(slope),
    );
    for (const s of sides) {
      const x = s * 2.6;
      if (z % 2 === 0) {
        k.box(x, y(z) + 0.54, z, 0.3, 1.17, 0.3, 0xb1a591);
        k.ball(x, y(z) + 1.21, z, 0.18, 0.22, 0.18, 0xe4dacc);
      }
      for (const dy of [0.42, 1])
        k.beam(
          [x, y(z) + dy, z],
          [x, y(z + 1) + dy, z + 1],
          0.151,
          0xcabfae,
          true,
        );
    }
    if (Math.abs(z + 0.5) > 6.5)
      k.box(0, h - 2.6, z + 0.5, 5.28, 4.4, 1, 0x8a867c, "stone");
  }
}
export function lanterns(k) {
  for (let i = -4; i <= 4; i++) {
    const h = 4.5 + 0.049 * i * i;
    k.beam(
      [i * 1.35, h, 0],
      [(i + 1) * 1.35, 4.5 + 0.049 * (i + 1) ** 2, 0],
      0.029,
      timber,
    );
    if (i % 2 === 0) lantern(k, i * 1.35, h - 0.47, 0);
  }
}
export function skiff(k) {
  k.ball(0, 0.14, 0, 1.22, 0.41, 4.8, timber);
  for (const s of sides) k.box(s * 0.78, 0.44, 0, 0.12, 0.3, 6.54, 0x995332);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 10,
      b = ((i + 1) * Math.PI) / 10;
    const p = (t, z) => [Math.cos(t), 0.52 + 1.5 * Math.sin(t), z];
    k.sheet(p(a, -2), p(b, -2), p(b, 1.4), p(a, 1.4), 0xcf9456, "straw");
  }
  lantern(k, 0, 1.36, 2.15);
}
