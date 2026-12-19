import * as T from "three";
import { sides, tau } from "./kit.js";

let maps;
export function cabinFinishes(assets) {
  if (!maps && typeof document !== "undefined") {
    const urls = import.meta.glob("./maps/*.webp", {
      eager: true,
      query: "?url",
      import: "default",
    });
    const loader = new T.TextureLoader();
    maps = Object.fromEntries(
      ["stone", "stone-n", "wood-n", "kilim", "lime-n"].map((key) => {
        const map = loader.load(urls[`./maps/${key}.webp`]);
        map.anisotropy = 4;
        map.wrapS = map.wrapT = T.RepeatWrapping;
        if (key === "kilim") map.colorSpace = T.SRGBColorSpace;
        return [key, map];
      }),
    );
  }
  const surface = (map, normalMap, roughness = 0.82) =>
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: map ?? null,
      normalMap: normalMap ?? null,
      normalScale: new T.Vector2(0.78, 0.78),
      roughness,
    });
  return {
    paint: surface(null, maps?.["lime-n"]),
    wood: surface(assets.wood, maps?.["wood-n"]),
    stone: surface(maps?.stone, maps?.["stone-n"]),
    carpet: surface(maps?.kilim),
    brass: surface(null, null, 0.34),
    cloth: surface(assets.canvas),
  };
}

export function hearth(k) {
  const iron = 0x392d23,
    brass = 0xc7974a;
  k.place(-3, 0, -2.62, 0, 1, () => {
    for (let j = 0; j < 5; j++) {
      for (const s of sides)
        k.box(
          0.695 * s,
          0.124 + j * 0.247,
          0.016,
          0.224,
          0.233,
          0.246,
          0xc7a690,
          "stone",
        );
    }
    for (let j = 0; j < 5; j++)
      k.box(
        (j - 2) * 0.314,
        1.16,
        0.036,
        0.299,
        0.17,
        0.243,
        0xdcc5b1,
        "stone",
      );
    k.box(0, 0.061, -0.018, 1.72, 0.122, 0.74, 0x776253, "stone");
    k.box(0, 1.249, -0.062, 1.72, 0.082, 0.41, brass, "brass");
    for (const s of sides) {
      k.post(s * 0.507, 0.286, 0.258, 0.031, 0.371, iron);
      k.ball(
        s * 0.507,
        0.49,
        0.258,
        0.045,
        0.049,
        0.045,
        brass,
        false,
        "brass",
      );
    }
    for (let i = -4; i <= 4; i++)
      k.box(i * 0.119, 0.19, 0.138, 0.027, 0.032, 0.262, iron);
    for (const y of [0.2, 0.303]) k.box(0, y, 0.26, 1.076, 0.025, 0.029, iron);
    for (let i = 0; i < 30; i++)
      k.ball(
        -0.45 + (0.93 * (i % 10)) / 10,
        0.169 + 0.018 * Math.cos(i * 17),
        0.055 + 0.064 * Math.floor(i / 10),
        0.054,
        0.038,
        0.042,
        i % 3 ? 0x471b0e : 0xff7021,
        true,
        i % 3 ? "paint" : "glow",
      );
    // Wood relief around a small landscape inset; lock the pieces to the wall.
    for (const s of sides) {
      k.box(0.597 * s, 2.24, 0.082, 0.044, 0.87, 0.077, brass, "brass");
      k.box(0, 2.24 + s * 0.412, 0.082, 1.22, 0.04, 0.077, brass, "brass");
      for (let i = 0; i < 2; i++) {
        const x = s * (0.536 + 0.158 * i),
          h = 0.33 + 0.106 * i;
        k.post(x, 1.455, -0.12, 0.084, 0.048, brass, 0.76, 16, "brass");
        k.post(x, 1.486 + h / 2, -0.12, 0.048, h, 0xf4deb3);
        k.ball(
          x,
          1.517 + h,
          -0.12,
          0.018,
          0.051,
          0.018,
          0xffcd79,
          false,
          "glow",
        );
      }
    }
  });
  for (const s of sides) {
    k.place(2.63 * s, 2.49, 0.1, 0, 1, () => {
      for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16;
        k.beam(
          [0.339 * Math.sin(a), -0.217, 0.339 * Math.cos(a)],
          [0.176 * Math.sin(a), 0.24, 0.176 * Math.cos(a)],
          0.009,
          brass,
          false,
          "brass",
        );
      }
      for (const y of [-0.218, 0.24])
        k.post(0, y, 0, y < 0 ? 0.344 : 0.185, 0.031, brass, 1, 32, "brass");
      k.post(0, 0.316, 0, 0.071, 0.125, iron, 0.65, 16);
    });
    // Folded curtains, curved at the tieback instead of rigid vertical boxes.
    const sample = (u, v) => [
      s * (1.72 + 0.54 * u + 0.095 * Math.sin(v * Math.PI)),
      0.79 + 2.24 * v + 0.024 * Math.sin(u * 20),
      -3.225 + 0.087 * Math.sin(u * 39 + v * 0.68),
    ];
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 48; i++) {
        const a = i / 48,
          b = (i + 1) / 48,
          c = j / 8,
          d = (j + 1) / 8;
        k.sheet(
          sample(a, c),
          sample(b, c),
          sample(b, d),
          sample(a, d),
          0x9e402b,
          "cloth",
          b,
          d,
          a,
          c,
        );
      }
    k.box(2.085 * s, 1.67, -3.12, 0.568, 0.071, 0.073, brass, "brass");
    for (let i = 0; i < 66; i++)
      k.box(
        -1.69 + i * 0.052,
        0.017,
        s * 2.124,
        0.023,
        0.011,
        0.103 + 0.029 * Math.sin(i * 5),
        0xe0c29c,
        "cloth",
      );
  }
  k.sheet(
    [-1.78, 0.024, 2.105],
    [1.78, 0.024, 2.105],
    [1.78, 0.024, -2.105],
    [-1.78, 0.024, -2.105],
    0xffebd7,
    "carpet",
    2,
    2,
  );
}
