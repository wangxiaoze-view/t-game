import { random } from "../world.js";

// Photographed landforms and hero props. The source coordinate origin is at
// the bottom centre of each adapted GLB, one model unit is one metre.
export const collections = {
  island: [
    "dutch_ship_medium",
    "rock_face_01",
    "wooden_crate_01",
    "wooden_barrels_01",
    "flower_gazania",
  ],
  desert: [
    "namaqualand_cliff_01",
    "namaqualand_cliff_02",
    "large_castle_door",
    "wooden_crate_01",
    "flower_ursinia",
  ],
  snow: [
    "rock_face_01",
    "pine_sapling_small",
    "large_castle_door",
    "wooden_barrels_01",
  ],
  town: [
    "flower_ursinia",
    "flower_gazania",
    "wooden_barrels_01",
    "wooden_crate_01",
  ],
  city: [
    "fire_hydrant",
    "bronze_whale_statue",
    "flower_gazania",
    "flower_ursinia",
    "dutch_ship_medium",
  ],
};

const { cos, sin, PI, abs } = Math;
export function exhibitPlan(region, blocks) {
  const pieces = [],
    rng = random(47309);
  const forbidden = [region.start, ...region.spots];
  function add(
    name,
    x,
    z,
    scale,
    yaw = 0,
    offset = 0,
    span = null,
    always = false,
  ) {
    const y =
      region.height(x, z) +
      offset +
      (name === "bronze_whale_statue" ? 0.195 * scale : 0);
    if (span) {
      const [w, d] = span;
      if (
        forbidden.some((p) => abs(p.x - x) < w + 1.5 && abs(p.z - z) < d + 1.5)
      )
        return;
      blocks.push({ x, z, w, d });
    }
    pieces.push({ name, x, y, z, yaw, scale, always });
  }
  function ship(x, z, s, yaw) {
    // The original hull sits two metres below its waterline. Keep the bowsprit
    // clear of swimming collisions: only the body of the ship is solid.
    add(
      "dutch_ship_medium",
      x,
      z,
      s,
      yaw,
      -2 * s - region.height(x, z),
      [9 * s, 2.5 * s],
      true,
    );
  }
  function bed(x, z, r, count, wild = false) {
    for (let j = 0; j < count; j++) {
      const a = j * 2.39996,
        range = r * Math.sqrt(rng());
      const u = x + cos(a) * range,
        v = z + sin(a) * range;
      if (region.height(u, v) < 0.35 || region.onDock(u, v)) continue;
      if (
        blocks.some(
          (b) => abs(b.x - u) < b.w + 0.07 && abs(b.z - v) < b.d + 0.07,
        )
      )
        continue;
      const yellow =
        region.id === "island" || (region.id !== "desert" && j % 3 !== 0);
      add(
        yellow ? "flower_gazania" : "flower_ursinia",
        u,
        v,
        (yellow ? 3.8 : 1.48) * (0.72 + 0.51 * rng()) * (wild ? 1.26 : 1),
        a,
        -0.018,
      );
    }
  }
  if (region.id === "island") {
    ship(-32, -31, 0.9, -0.17);
    for (const [x, z, s, yaw] of [
      [48, -37, 2.8, -0.6],
      [-61, -43, 2.6, 0.7],
      [76, -51, 2.8, 0.1],
      [-90, -42, 3.6, 0.42],
      [10, -122, 3.9, -0.1],
      [-39, -144, 3.2, 1.2],
    ]) {
      add(
        "rock_face_01",
        x,
        z,
        s,
        yaw,
        -2.1 - region.height(x, z),
        [1.84 * s, 1.25 * s],
        true,
      );
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * (4.59 + i * 10),
          z = 18 + 0.0028 * x * x - 6 * sin(x * 0.07) + (i ? 0 : 1);
        bed(x, z, 1.2, 12);
      }
      add(
        "wooden_barrels_01",
        side * 2.66,
        side < 0 ? 17.25 : 15.19,
        0.94,
        side,
        0,
        [0.36, 0.36],
      );
    }
    add("wooden_crate_01", -3.79, 17.32, 1.18, 0.16, 0, [0.51, 0.28]);
    add("wooden_crate_01", -3.77, 17.35, 0.94, -0.17, 0.41);
  }
  if (region.id === "desert") {
    // A broken rim of sandstone mesas beyond the playable valley. Irregular
    // scale, overlap and azimuth keep their scanned silhouettes distinct.
    for (let j = 0; j < 13; j++) {
      const a = (j - 6) * 0.224 + 0.035 * cos(j * 3.7),
        r = 248 + rng() * 13;
      const x = sin(a) * r,
        z = -cos(a) * r;
      const tall = j % 3 === 0,
        s = tall ? 10 + rng() * 6 : 6 + rng() * 4;
      add(
        tall ? "namaqualand_cliff_01" : "namaqualand_cliff_02",
        x,
        z,
        s,
        -a + 0.21 * sin(3 * j),
        -7 - region.height(x, z),
        null,
        true,
      );
    }
    add("large_castle_door", 0, -35.59, 1.52, 0, -0.016, null, true);
    for (const side of [-1, 1]) {
      const x = side * 6.34;
      add("wooden_crate_01", x, 13.1, 1.36, 0.09 * side, 0, [0.56, 0.33]);
      add("wooden_crate_01", x, 13.1, 1.09, -0.21 * side, 0.474);
      for (const z of [26, -11, -24]) bed(8 * side, z, 1.24, 6, true);
    }
    for (let j = 0; j < 10; j++)
      bed(-46 + 34 * cos(j * 0.63), -12 + 24 * sin(j * 0.63), 1, 4, true);
  }
  if (region.id === "snow") {
    add("large_castle_door", 0, -17.12, 1.53, 0, -0.08, null, true);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const x = s * (6.5 + 0.4 * sin(j)),
          z = 34 - j * 7.5;
        if (
          blocks.some(
            (b) => abs(x - b.x) < b.w + 0.46 && abs(z - b.z) < b.d + 0.46,
          )
        )
          continue;
        add("pine_sapling_small", x, z, 1.05 + rng() * 1.29, j, -0.055);
      }
      for (let j = 0; j < 3; j++)
        add(
          "rock_face_01",
          s * (36 + 19 * j),
          -58 - 22 * j,
          3.8 + rng() * 1.8,
          -s * 0.81,
          -3.91,
          [6.3, 5.1],
          true,
        );
      add(
        "wooden_barrels_01",
        s * 6.55,
        26.66,
        0.94,
        0.42,
        -0.091,
        [0.36, 0.36],
      );
    }
  }
  if (region.id === "town") {
    for (const s of [-1, 1]) {
      for (const z of [-2.89, 8.02, 19.14, 30.13, 41.02, 52.15]) {
        const x = s * 5.07;
        add("wooden_barrels_01", x, z, 0.91, z, -0.025, [0.33, 0.33]);
        if (z < 10)
          add("wooden_crate_01", x, z - 0.71, 0.93, -0.21, 0, [0.4, 0.23]);
        bed(x - 0.38 * s, z + 0.58, 0.48, 6);
      }
      for (const x of [11, 25, 39]) bed(x * s, -12, 1.28, 9, true);
    }
  }
  if (region.id === "city") {
    ship(-25, -145, 1.31, 0.17);
    for (const s of [-1, 1]) {
      for (const z of [-87, -56, -32, -8, 8, 32, 56, 87]) {
        const x = s * 5.59;
        if (
          !blocks.some(
            (b) => abs(x - b.x) < b.w + 0.3 && abs(z - b.z) < b.d + 0.34,
          )
        )
          add("fire_hydrant", x, z, 1.1, (PI * s) / 2, 0, [0.19, 0.19]);
      }
      for (const z of [-62, -17, 17, 62]) bed(6.26 * s, z, 0.89, 11);
    }
    add("bronze_whale_statue", 72, 24, 3.4, 1.31, 0, [2.15, 1.52], true);
    add("bronze_whale_statue", 73, -109, 1.91, 1.39, 0, [1.18, 0.96], true);
    for (let j = 0; j < 7; j++)
      bed(72 + 6 * cos(j * 0.91), 24 + 6 * sin(j * 0.91), 1.59, 8, true);
  }
  return pieces;
}
