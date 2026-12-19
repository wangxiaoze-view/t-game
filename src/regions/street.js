import { sides, tau } from "./kit.js";
import { random } from "../world.js";

// Accessories use the same local axes as the facade: +Z points towards the street.
export function snowFence(k, seed) {
  const rand = random(830 + seed),
    wood = 0x976343,
    frost = 0xeff8ff;
  for (let i = -1; i <= 1; i++) {
    const x = 2.12 * i;
    k.box(x, 0.52, 0, 0.165, 1.27, 0.165, wood, "wood");
    k.ball(x, 1.16, 0, 0.15, 0.089, 0.15, frost, false, "snow");
    if (i === 1) continue;
    for (const h of [0.46, 0.9]) {
      k.box(x + 1.06, h, 0.07, 2.15, 0.14, 0.145, wood, "wood");
      if (k.detailed) {
        k.box(x + 1.06, h + 0.094, 0.07, 2.12, 0.084, 0.193, frost, "snow");
        for (const dx of [0.04, 2.08])
          k.ball(
            x + dx,
            h,
            0.142,
            0.022,
            0.022,
            0.015,
            0x313638,
            false,
            "metal",
          );
      }
    }
  }
  if (!k.detailed) return;
  for (let i = 0; i < 13; i++) {
    const x = rand() * 5 - 2.5;
    k.ball(
      x,
      -0.11,
      0.33 * rand(),
      0.41 + 0.53 * rand(),
      0.28 + 0.36 * rand(),
      0.43 + 0.35 * rand(),
      frost,
      false,
      "snow",
    );
  }
}

export function woodpile(k, seed) {
  const r = random(232 + seed);
  for (const s of sides)
    k.box(s * 0.96, 0.58, 0, 0.09, 1.2, 0.78, 0x724633, "wood");
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 8 - (j % 2); i++) {
      const x = (i - 3.5 + (j % 2) * 0.5) * 0.222,
        y = 0.135 + j * 0.193,
        z = 0.31 + 0.09 * r();
      k.beam([x, y, -0.35], [x, y, z], 0.112, 0x9b795a, false, "bark");
      k.beam(
        [x, y, z],
        [x, y, z + 0.01],
        0.094,
        r() > 0.5 ? 0xe3bc80 : 0xc38e55,
      );
      k.beam([x, y, z + 0.01], [x, y, z + 0.013], 0.042, 0xb6824b);
    }
  k.box(0, 1.08, 0, 2.27, 0.13, 0.94, 0x643d2b, "wood");
  k.box(0, 1.19, 0, 2.31, 0.136, 1.01, 0xe5f3ff, "snow");
  for (let i = 0; i < 8; i++)
    k.ball(
      i * 0.28 - 0.98,
      1.22,
      0.15,
      0.36,
      0.09 + r() * 0.08,
      0.34,
      0xedf8ff,
      false,
      "snow",
    );
}

export function shopFront(k, v) {
  const wood = 0x683a25,
    gold = 0xd19a56;
  k.box(0, 0.07, 4.78, 2.88, 0.16, 0.64, 0xb6a899, "stone");
  k.box(0, 0.025, 5.18, 3.08, 0.067, 0.22, 0xb6a899, "stone");
  // Pair of vertical cloth pennants mounted on projecting bronze-tipped poles.
  const tone = [0x226357, 0xa62e20, 0x293a60][v % 3];
  for (const s of sides) {
    const x = s * 1.53;
    k.beam([x, 2.76, 4.51], [x, 2.76, 5.73], 0.049, wood, false, "wood");
    k.beam([x, 2.33, 4.53], [x, 2.76, 5.39], 0.039, wood);
    k.ball(x, 2.76, 5.72, 0.072, 0.072, 0.072, gold, false, "metal");
    const p = (u, t) => [
      x + 0.054 * Math.sin(u * 11 + t * 2) * (0.2 + t) + 0.11 * t * t,
      2.76 - 1.35 * t + 0.054 * t * Math.cos(u * 6),
      4.92 + 0.66 * u,
    ];
    for (let j = 0; j < 14; j++)
      for (let i = 0; i < 6; i++) {
        const a = j / 14,
          b = (j + 1) / 14,
          c = i / 6,
          d = (i + 1) / 6;
        k.sheet(
          p(a, d),
          p(b, d),
          p(b, c),
          p(a, c),
          tone,
          "fabric",
          b,
          1 - c,
          a,
          1 - d,
        );
      }
    for (const t of [0.09, 0.94])
      for (let j = 0; j < 14; j++)
        k.beam(p(j / 14, t), p((j + 1) / 14, t), 0.013, gold, true);
    // Stitch into the fabric surface so the design follows the folds on both sides.
    for (const r of [0.31, 0.21])
      for (let j = 0; j < 4; j++) {
        const stitch = (a) =>
          p(
            0.5 + r * Math.sin((a * tau) / 4),
            0.52 + 0.56 * r * Math.cos((a * tau) / 4),
          );
        for (let l = 0; l < 6; l++)
          k.beam(stitch(j + l / 6), stitch(j + (l + 1) / 6), 0.024, gold, true);
      }
  }
  // Drain run and removable stone covers parallel to the frontage.
  for (let j = -5; j <= 5; j++) {
    k.box(j, 0.006, 7.37, 0.987, 0.02, 0.36, 0x898173, "stone");
    if (j % 4 === 0)
      for (let i = -3; i <= 3; i++)
        k.box(j + i * 0.12, 0.017, 7.37, 0.052, 0.01, 0.214, 0x343334);
  }
}

export function signal(k, axis) {
  const iron = 0x263744,
    steel = 0x64727b;
  k.post(0, 0.39, 0, 0.174, 0.81, iron, 0.82, 12, "metal");
  k.post(0, 2.87, 0, 0.098, 5.78, steel, 0.69, 12, "metal");
  k.beam([0, 5.48, 0], [3.83, 5.48, 0], 0.075, steel, false, "metal");
  k.beam([0, 4.73, 0], [1.29, 5.48, 0], 0.049, steel, false, "metal");
  for (const x of [0, 3.34]) {
    const h = x ? 4.89 : 3.04;
    k.box(x, h, 0.159, 0.46, 1.28, 0.266, iron, "metal");
    k.box(x, h, 0.301, 0.398, 1.21, 0.039, 0x11181c);
    for (let i = 0; i < 3; i++) {
      const y = h + 0.374 - i * 0.374;
      const slot=i===1?'metal':axis?(i===2?'go':'stop'):(i===2?'crossGo':'crossStop');
      k.beam(
        [x, y, 0.31],
        [x, y, 0.352],
        0.148,
        [0xff3418,0x242829,0x31efad][i],
        false,
        slot,
      );
      for (let j = 0; j < 8; j++) {
        const p = (a, t) => [
          x + 0.171 * Math.cos((a * tau) / 16),
          y + 0.171 * Math.sin((a * tau) / 16),
          0.31 + 0.194 * t,
        ];
        k.sheet(p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1), iron, "metal");
      }
    }
  }
  k.box(0.12, 1.13, 0.048, 0.14, 0.26, 0.174, 0xd9a328, "metal");
  k.box(0.12, 1.17, 0.14, 0.09, 0.125, 0.025, iron);
}
