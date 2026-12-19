import { sides, tau } from "./kit.js";
const dark = 0x233748,
  steel = 0x9fafb5,
  white = 0xe7ecea,
  gold = 0xf4a834;
export function highrise(k, variant) {
  const { box, place, detailed } = k;
  const h = [28, 43, 58][variant % 3],
    glass = [0x4b7997, 0x235470, 0x326167, 0x44647a][variant % 4],
    trim = [white, steel, 0xbd8863][variant % 3];
  box(0, h / 2, 0, 15, h, 15, glass, "glass");
  box(0, h + 0.29, 0, 15.45, 0.58, 15.45, trim);
  box(0, h + 1.44, 0, 10, 2.53, 9, dark);
  if (variant % 2) box(3, h + 4.5, 2, 0.24, 8, 0.24, steel);
  for (let j = 1; j * 3.45 < h; j++)
    box(0, j * 3.45 + 0.52, 0, 15.19, 0.24, 15.19, trim);
  for (let i = 0; i < 4; i++)
    place(0, 0, 0, (i * tau) / 4, 1, () => {
      for (let j = -3; j <= 3; j++)
        box(2.48 * j, h / 2, 7.61, variant % 2 ? 0.23 : 0.46, h, 0.37, trim);
      box(0, 4.31, 7.98, 16, 0.37, 2.69, dark);
      box(0, 4.19, 9.34, 16, 0.14, 0.16, variant % 2 ? gold : 0x45dbee);
      if (!detailed) return;
      for (let j = -6; j <= 6; j++)
        box(1.24 * j, 1.95, 7.78, 0.071, 3.97, 0.11, dark);
      for (let j = 0; j < 5; j++)
        box(
          j * 0.61 - 1.21,
          4.7,
          9.18,
          0.42,
          0.79,
          0.25,
          white,
          undefined,
          0,
          0,
          -0.42,
        );
      for (const s of sides) {
        box(s * 0.14, 1.45, 7.91, 0.042, 0.84, 0.088, steel);
        box(7 * s, 2, 9, 0.29, 4, 0.33, steel);
      }
      for (let j = 2; j * 3.45 < h - 1; j++)
        for (let b = -3; b < 3; b++) {
          if ((j * 7 + variant + b * 11 + i) % 13 === 1)
            box(
              (b + 0.5) * 2.48,
              j * 3.45 - 1.12,
              7.525,
              2.29,
              2.79,
              0.088,
              0xedc48e,
            );
        }
    });
}
export function spire(k) {
  const { post, beam } = k;
  post(0, 20, 0, 4.93, 40, 0x256078, 0.47, 24, "glass");
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    beam(
      [10 * Math.sin(a), 0, 10 * Math.cos(a)],
      [2.38 * Math.sin(a + 0.58), 39, 2.38 * Math.cos(a + 0.58)],
      0.46,
      white,
    );
  }
  for (const y of [22, 37]) {
    post(0, y, 0, 7.18, 4, 0x14446a, 1.32, 48, "glass");
    for (const dy of [-2, -1.83, 2])
      post(
        0,
        y + dy,
        0,
        dy < 0 ? 7.51 : 9.91,
        0.24,
        dy === -2 ? gold : white,
        1,
        48,
      );
    for (let j = 0; j < 36; j++) {
      const a = (tau * j) / 36;
      beam(
        [7.22 * Math.sin(a), y - 2, 7.22 * Math.cos(a)],
        [9.51 * Math.sin(a), y + 2, 9.51 * Math.cos(a)],
        0.087,
        steel,
      );
    }
  }
  post(0, 48, 0, 3.22, 19, white, 0.17, 24);
  post(0, 60, 0, 0.43, 12, 0xe4522d, 0.1);
}
export function streetLight(k) {
  k.post(0, 2.79, 0, 0.098, 5.6, dark, 0.63);
  k.post(0, 0.42, 0, 0.19, 0.88, dark, 0.72);
  k.beam([0, 5.25, 0], [1.21, 5.87, 0], 0.078, dark);
  k.box(1.58, 5.9, 0, 1.1, 0.15, 0.39, dark);
  k.box(1.58, 5.8, 0, 0.87, 0.082, 0.32, 0xffe7ac);
  k.box(0, 3.65, 0, 1.75, 0.63, 0.18, 0x128363);
  for (let i = 0; i < 6; i++)
    k.box(0.19 * i - 0.47, 3.64, 0.12, 0.139, 0.24, 0.04, white);
}
export function car(k, i) {
  const paint = [0xe9aa17, 0xbf352d, white, 0x39679c][i % 4];
  // Coachwork stations: z, shoulder half-width, belt line, roof half-width, roof height.
  const rings = [
    [-2.17, 0.74, 0.7, 0.67, 0.78],
    [-1.89, 0.9, 0.87, 0.81, 0.93],
    [-1.52, 0.929, 0.91, 0.8, 0.98],
    [-0.91, 0.93, 0.9, 0.723, 1.44],
    [0.28, 0.935, 0.89, 0.716, 1.47],
    [1.16, 0.91, 0.83, 0.827, 0.91],
    [1.92, 0.868, 0.74, 0.793, 0.81],
    [2.18, 0.74, 0.64, 0.62, 0.7],
  ];
  const p = (i, s, h) => {
    const [z, w, y, r, t] = rings[i];
    return [
      [s * w * 0.92, 0.27, z],
      [s * w, y, z],
      [s * r, t, z],
    ][h];
  };
  for (let j = 0; j < 7; j++) {
    const glass = j === 2 || j === 4;
    k.sheet(
      p(j, -1, 2),
      p(j, 1, 2),
      p(j + 1, 1, 2),
      p(j + 1, -1, 2),
      glass ? dark : paint,
      glass ? "glass" : "metal",
    );
    for (const s of sides) {
      for (let h = 0; h < 2; h++) {
        const isWindow = h === 1 && j >= 2 && j <= 4;
        k.sheet(
          p(j, s, h),
          p(j + 1, s, h),
          p(j + 1, s, h + 1),
          p(j, s, h + 1),
          isWindow ? dark : paint,
          isWindow ? "glass" : "metal",
        );
      }
      if (j >= 2 && j <= 4) k.beam(p(j, s, 1), p(j, s, 2), 0.054, paint, true);
      k.beam(p(j, s, 1), p(j + 1, s, 1), 0.023, steel, true);
    }
  }
  for (const s of sides) {
    const j = s === 1 ? 7 : 0;
    k.sheet(p(j, -1, 0), p(j, 1, 0), p(j, 1, 2), p(j, -1, 2), paint, "metal");
    k.box(0, 0.4, s * 2.169, 1.41, 0.16, 0.092, dark);
    k.box(0, 0.44, s * 2.224, 0.43, 0.13, 0.036, white);
    k.box(s * 0.6, 0.637, 2.17, 0.33, 0.103, 0.071, 0xf6f4e6, "light");
    k.box(s * 0.56, 0.668, -2.17, 0.39, 0.126, 0.08, 0xe62621);
    k.box(s * 0.95, 0.976, 0.74, 0.197, 0.122, 0.192, paint);
    k.box(s * 0.915, 0.33, 0, 0.046, 0.15, 2.06, dark);
    if (k.detailed) {
      for (const z of [-0.98, 0.05])
        k.box(0.947 * s, 0.789, z, 0.039, 0.034, 0.17, steel);
      k.beam(
        [s * 0.93, 0.91, -0.42],
        [s * 0.71, 1.45, -0.42],
        0.076,
        dark,
        true,
      );
      for (const z of [-1.42, 1.42]) {
        k.beam([s * 0.78, 0.357, z], [s * 0.981, 0.357, z], 0.356, 0x171922);
        k.beam([s * 0.986, 0.357, z], [s * 0.999, 0.357, z], 0.234, 0x42474d);
        for (let j = 0; j < 6; j++)
          k.box(
            s * 1.01,
            0.359,
            z,
            0.036,
            0.461,
            0.035,
            steel,
            "metal",
            (j * Math.PI) / 6,
          );
      }
    } else
      for (const z of [-1.42, 1.42])
        k.ball(s * 0.87, 0.357, z, 0.18, 0.36, 0.36, 0x202026);
  }
  for (let j = 0; j < 4; j++)
    k.box(0, 0.55 + j * 0.038, 2.187, 0.78, 0.026, 0.046, dark);
}
export function sculpture(k) {
  k.post(0, 0.23, 0, 4, 0.46, steel, 1, 32);
  for (const s of sides) {
    const p = (a) => [
      s * 2.4 * Math.cos(a),
      4 + 3.95 * Math.sin(a),
      2.7 * Math.cos(a) + s,
    ];
    for (let j = 0; j < 36; j++)
      k.beam(
        p((j * tau) / 36),
        p(((j + 1) * tau) / 36),
        0.31,
        s === 1 ? gold : 0xef491d,
      );
  }
}
export function bench(k) {
  for (const s of sides) {
    k.box(s * 0.74, 0.24, 0, 0.093, 0.48, 0.66, dark);
    k.box(s * 0.74, 0.69, -0.28, 0.08, 0.69, 0.08, dark);
  }
  for (let i = 0; i < 4; i++) {
    k.box(0, 0.51, i * 0.16 - 0.24, 2, 0.068, 0.143, 0xb26339);
    k.box(0, 0.65 + i * 0.126, -0.24, 2, 0.107, 0.065, 0xb26339);
  }
}
