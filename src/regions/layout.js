import { random } from "../world.js";
import { piers, crossings } from "./catalog.js";
import {
  palm,
  bungalow,
  parasol,
  pierSection,
  sidePier,
  sail,
} from "./coast.js";
import { shopFront, signal, snowFence, woodpile } from "./street.js";
import { regionalDoor,regionalEntrance } from "./doors.js";
import { arch, palace, stall, ruin } from "./desert.js";
import { laneHouse, pagoda, lanterns, bridge, skiff } from "./town.js";
import { fir, chalet, chapel } from "./snow.js";
import { highrise, spire, car, streetLight, sculpture, bench } from "./city.js";
import { sides, tau } from "./kit.js";
const { abs, sin, cos, hypot, PI } = Math;
export function shadeTree(k, i) {
  k.post(0, 1.68, 0, 0.18, 4.36, 0x604232, 0.5, 7);
  for (let j = 0; j < 7; j++) {
    const a = j * 2.39 + i,
      x = 1.24 * cos(a),
      z = 1.24 * sin(a),
      y = 3.17 + j * 0.31;
    k.beam([0, 2, 0], [x, y, z], 0.076, 0x583931);
    for (let b = 0; b < (k.detailed ? 9 : 3); b++)
      k.place(
        x + 0.61 * cos(b),
        y + 0.39 * sin(b * 4),
        z + 0.61 * sin(b),
        a + b * 2.4,
        1,
        () => {
          k.sheet(
            [-1.43, -1.23, 0],
            [1.43, -1.23, 0],
            [1.43, 1.35, 0.78],
            [-1.43, 1.35, 0.78],
            j < 3 ? 0xb6cd97 : 0xfff4c1,
            "oak",
          );
        },
      );
  }
}
export function rock(k, i) {
  k.ball(0, -0.32, 0, 1.1, 1.26 + sin(i) * 0.33, 1.14, 0x867968, true, "cliff");
}
export function willow(k, i) {
  shadeTree(k, i);
  const rng=random(351+Math.floor(i*730));
  for(let j=0;j<(k.detailed?56:20);j++){
    const a=j*2.39996,r=1.34+rng()*.98,h=4.29+rng()*.98;
    const length=2.25+1.66*rng(),width=length*.153;
    const strand=(t,s)=>{
      const d=r+.53*t+.26*sin(t*PI),w=s*width+.18*sin(t*5+j);
      return [cos(a)*d-sin(a)*w,h-length*t,sin(a)*d+cos(a)*w];
    };
    const segments=k.detailed?5:2;
    for(let l=0;l<segments;l++){
      const t=l/segments,u=(l+1)/segments;
      k.sheet(strand(t,-1),strand(t,1),strand(u,1),strand(u,-1),j%3?0xbfcb99:0xf9f4ba,'willow',1,1-u,0,1-t);
    }
  }
}
function footprint({ model, x, z, w, d, yaw }) {
  // The villa walls are offset behind the terrace; keep the porch accessible.
  if (model === bungalow) x -= 0.85 * sin(yaw);
  const rotated = abs(sin(yaw)) > 0.7;
  return { x, z, w: rotated ? d : w, d: rotated ? w : d };
}
// Bounds are half extents. The chart, camera and player all use this same layout.
export function layout(region) {
  const rng = random(357),
    objects = [],
    height = region.height;
  function add(
    model,
    x,
    z,
    w = 0,
    d = w,
    yaw = 0,
    scale = 1,
    variant = 0,
    y = height(x, z),
    nearOnly = false,
  ) {
    objects.push({ model, x, z, w, d, yaw, scale, variant, y, nearOnly });
  }
  const tree = (model, x, z, size = 1) =>
    add(model, x, z, 0.22 * size, 0.22 * size, rng() * tau, size, rng() * 10);
  function prop(
    name,
    x,
    z,
    scale = 1,
    yaw = 0,
    w = 0,
    d = w,
    y = height(x, z),
  ) {
    add(name, x, z, w, d, yaw, scale, 0, y, true);
  }
  function island() {

    for (const s of sides) {
      for (const z of piers)
        prop("wooden_lantern_01", s * 1.89, z - 2, 1.03, 0, 0, 0, 2.402);
      const x = s * 3.68,
        z = s < 0 ? 15.88 : 13.42;
      prop(
        "outdoor_table_chair_set_01",
        x,
        z,
        1.12,
        PI / 2 + s * 0.12,
        0.47,
        1,
      );
      prop("wooden_lantern_01", x, z, 0.73, 0, 0, 0, height(x, z) + 0.813);
    }
    for (const z of [-52, -32, -12, 7.5])
      add(pierSection, 0, z, 0, 0, 0, 1, z > 0 ? 19 : 20, 1.55);
    for (const z of piers) {
      add(sidePier, 0, z, 0, 0, 0, 1, 0, 1.55);
      for (const s of sides)
        add(bungalow, 14 * s, z, 3.4, 2.97, (-s * PI) / 2, 1, 0, 1.55);
      for (const s of sides) {
        for (const t of sides) {
          prop("fern_02", s * 9.91, z + t * 3.09, 1.38, t * 1.9, 0, 0, 1.92);
          prop(
            "ceramic_pot",
            s * 9.91,
            z + t * 3.09,
            1.12,
            PI / 2,
            0.34,
            0.3,
            1.55,
          );
        }
      }
    }
    for (const s of sides) {
      for (let i = 0; i < 9; i++) {
        const x = s * (5 + 10 * i),
          z =
            17 +
            sin(i * 2) * 2 +
            0.0028 * x * x -
            6 * sin(x * 0.07) +
            (i === 0 ? 2 : 0);
        tree(palm, x, z, 0.86 + rng() * 0.46);
        if (i % 2 === 0)
          add(
            parasol,
            x + s * 3,
            16.1 + 0.0028 * (x + s * 3) ** 2 - 6 * sin((x + s * 3) * 0.07),
            1.15,
            1.42,
            PI + 0.3,
            i === 0 ? 0.88 : 1,
            i,
          );
      }
      for (let j = 0; j < 13; j++) {
        const x = s > 0 ? 83 : -78,
          z = s > 0 ? -77 : -64;
        tree(
          palm,
          x + cos(j * 2.4) * (8 + rng() * 9),
          z + sin(j * 2.4) * 13,
          0.74 + rng() * 0.55,
        );
        add(
          rock,
          x + cos(j) * 24,
          z + sin(j) * 20,
          1,
          1,
          j,
          1.4 + rng() * 3,
          j,
        );
      }
    }
    for (let i = 0; i < 110; i++) {
      const x = rng() * 260 - 130,
        z = 39 + rng() * 94;
      if (height(x, z) > 1.4) tree(palm, x, z, 0.7 + rng() * 0.67);
    }
    for (const [x, z] of [
      [62, -62],
      [64, -57],
      [-28, -79],
      [26, -48],
      [112, -32],
      [-60, -18],
    ])
      add(sail, x, z, 0.88, 2.56, 0.81, 1.32, x % 3, 0);
    for (let j = 0; j < 10; j++)
      tree(palm, -15 + cos(j) * 14, -145 + sin(j) * 14, 1.31);
  }
  function desert() {

    add(arch, 0, 2);
    for (const s of sides) {
      prop("wooden_lantern_01", s * 4.6, 4.66, 1.75, s * 0.4, 0.22);
      for (let j = 0; j < 2; j++) {
        const x = s * (9 + j * 6),
          z = 9 + j * 6;
        add(stall, x, z, 3, 2, -s * PI * 0.37, 1, j + (s + 1));
        prop("wicker_basket_02", x - s * 3.32, z + 0.36, 2.48, -s * 0.86, 0.45);
        prop("ceramic_pot", x - s * 3.18, z + 1.58, 1.88, s * 0.41, 0.52);
        prop("brass_pot_01", x - s * 3.95, z + 1.11, 1.57, s * 0.2, 0.24);
      }
    }
    add(palace, 0, -44, 12.75, 10);
    for (const s of sides) {
      add(() => {}, 4.49 * s, 2, 1.59, 1.65);
      add(() => {}, 14 * s, -38, 2.34);
      for (let i = 0; i < 5; i++)
        tree(palm, s * (i === 1 ? 10.7 : 8), 27 - i * 13, 0.84 + rng() * 0.62);
      for (let i = 0; i < 3; i++)
        add(
          stall,
          32 + i * 9,
          14 + 7 * s,
          3,
          2,
          s < 0 ? 0 : PI,
          1,
          i + (s + 1),
        );
      for (let i = 0; i < 6; i++)
        add(ruin, 91 + 7 * s, -89 + i * 7, 1.53, 1.53, 0, 1, i);
    }
    for (let j = 0; j < 23; j++) {
      const a = (j * tau) / 23;
      tree(palm, -46 + cos(a) * 35, -12 + sin(a) * 26, 0.7 + rng() * 0.61);
    }
    for (let i = 0; i < 104; i++) {
      const a = rng() * tau,
        r = 76 + rng() * 134;
      add(rock, r * cos(a), r * sin(a), 0.9, 0.9, a, 0.7 + rng() * 2.6, i);
    }
  }
  function snow() {

    add(chapel, 0, -27, 5.6, 9.48);
    for (const s of sides) {
      for (const z of [26, 11, -4, -14])
        prop("street_lamp_01", s * 4.21, z, 1.13, (s * PI) / 2, 0.21);
      for (const z of [21, -6])
        prop("tree_stump_01", s * 5.09, z, 1.03, z, 0.49);
      for (const z of [26.5, 18, 10.3, 3.6, -4.2, -11.5])
        add(
          snowFence,
          5.53 * s,
          z,
          2.22,
          0.14,
          (-s * PI) / 2,
          1,
          Math.round(z * 5) + s,
        );
      for (const z of [14.8, -1.1])
        prop(
          "painted_wooden_bench",
          s * 5.17,
          z,
          1.14,
          (-s * PI) / 2,
          0.67,
          0.29,
        );
    }
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        add(
          chalet,
          s * (12 + rng() * 2),
          30 - j * 15,
          4.63,
          4.36,
          (-s * PI) / 2,
          1,
          j,
        );
        const cabin = objects.at(-1);
        add(
          woodpile,
          cabin.x - s * 4.86,
          cabin.z + s * 2.74,
          1.14,
          0.45,
          cabin.yaw,
          1,
          j,
          cabin.y,
          true,
        );
        tree(fir, s * 6.85, 23 - j * 15, 0.83 + rng() * 0.42);
      }
    for (let i = 0; i < 4; i++)
      add(chalet, -42, 4 - i * 16, 4.44, 4.37, 0, 1, i);
    const liftZ = [-24, -60, -96, -132],
      liftY = liftZ.map((z) => height(45, z) + 11);
    liftZ.forEach((z, i) => {
      add(
        (k) => {
          k.post(0, 5, 0, 0.31, 12, 0x405768);
          k.box(0, 11, 0, 7, 0.47, 0.41, 0x4f6176);
          if (i === 3) return;
          for (const s of sides)
            k.beam(
              [3 * s, 11, 0],
              [3 * s, 11 + liftY[i + 1] - liftY[i], -36],
              0.054,
              0x374054,
            );
        },
        45,
        z,
        0.38,
      );
      // Moving cabins follow these same tower heights in transport.js.
    });
    for (let i = 0; i < 420; i++) {
      const x = rng() * 370 - 185,
        z = rng() * 326 - 194;
      if (
        (abs(x) < 23 && z > -40) ||
        (abs(x + 42) < 9 && abs(z) < 50) ||
        abs(x - 45) < 9
      )
        continue;
      if (
        !objects.some((o) => o.model === fir && hypot(o.x - x, o.z - z) < 2.4)
      )
        tree(fir, x, z, 0.62 + rng() * 1.24);
    }
  }
  function town() {

    add(pagoda, 0, -71, 6.8);
    for (const s of sides)
      for (let j = 0; j < 6; j++) {
        const x = s * 5.14,
          z = j * 11 + 2.92,
          v = (j + s + 1) % 3;
        if (v === 0) {
          prop("chinese_tea_table", x, z, 1.27, (-s * PI) / 2, 0.53);
          prop(
            "tea_set_01",
            x,
            z,
            1,
            (-s * PI) / 2,
            0,
            0,
            height(x, z) + 0.634,
          );
          for (const t of sides)
            prop(
              "chinese_armchair",
              x - 0.16 * s,
              z + t * 1.03,
              0.79,
              (t > 0 ? PI : 0) + s * t * 0.28,
              0.33,
            );
        } else if (v === 1) {
          prop("WoodenTable_01", x, z, 1.16, (s * PI) / 2, 1.04, 0.38);
          prop(
            "wooden_lantern_01",
            x,
            z - 0.63,
            1.17,
            0.21,
            0,
            0,
            height(x, z) + 0.637,
          );
          prop(
            "ceramic_vase_01",
            x,
            z + 0.4,
            1.47,
            0.28,
            0,
            0,
            height(x, z) + 0.637,
          );
        } else
          for (const t of sides) {
            prop("ceramic_pot", x, z + t * 0.56, 1.61, s * 0.44, 0.45);
            prop(
              "fern_02",
              x,
              z + t * 0.56,
              2.13,
              t * 1.24,
              0,
              0,
              height(x, z) + 0.52,
            );
          }
        prop("fern_02", x + 0.45 * s, z + 1.91, 1.56, j * 2.4);
      }
    for (const x of crossings) {
      add(bridge, x, -22, 0, 0, 0, 1, 0, 0);
      for (const z of [5, 21, 37, 53]) add(lanterns, x, z);
      for (const s of sides)
        for (let j = 0; j < 6; j++)
          add(
            laneHouse,
            x + s * 10.8,
            j * 11,
            4.55,
            4.39,
            (-s * PI) / 2,
            1,
            j + (s + 1),
          );
    }
    for (let j = -10; j <= 10; j++) {
      const x = j * 11;
      if (crossings.every((c) => abs(c - x) > 11)) {
        add(laneHouse, x, -44, 4.55, 4.45, 0, 1, j + 11);
        if (crossings.every((c) => abs(c - x) > 20))
          add(laneHouse, x, 0, 4.55, 4.45, PI, 1, j + 13);
      }
      if (j % 2 && crossings.every((c) => abs(c - x) > 6)) {
        tree(willow, x, -12);
        tree(willow, x, -32);
        add(skiff, x + 2, -18, 1, 4.5, PI / 2, 1, 0, 0.04);
      }
    }
    for (let j = -4; j <= 4; j++)
      add(
        (k) => {
          for (const s of sides) {
            k.box(0, -0.21, s * 8.12, 40, 2.77, 0.55, 0xaca397, "stone");
            for (let i = 0; i < 10; i++)
              k.post(i * 4 - 19, 1.39, s * 8.6, 0.132, 0.61, 0x93867b);
          }
        },
        40 * j,
        -22,
        0,
        0,
        0,
        1,
        0,
        0,
      );
    for (let i = 0; i < 140; i++) {
      const x = rng() * 298 - 149,
        z = rng() * 258 - 151;
      if (z < -80 || z > 65 || abs(x) > 119) tree(shadeTree, x, z, 1 + rng());
    }
  }
  function city() {

    add(spire, 0, -100, 8.1);
    for (const s of sides)
      for (const z of [-81, -34, -14, 14, 34, 62, 82]) {
        prop("street_lamp_01", s * 5.82, z, 1.1, (-s * PI) / 2, 0.21);
        for (let i = 0; i < 5; i++)
          prop("fern_02", s * 5.86, z + 1 + i * 0.49, 1.12 + 0.32 * sin(i), i);
      }
    for (const s of sides)
      for (const z of [-64, -22, 23, 70]) {
        const x = 6.08 * s;
        prop("planter_box_01", x, z, 1.58, PI / 2, 0.72, 0.32);
        for (let j = -1; j <= 1; j++)
          prop(
            "fern_02",
            x,
            z + j * 0.4,
            1.54,
            j * 2.4,
            0,
            0,
            height(x, z) + 0.6,
          );
        prop("outdoor_table_chair_set_01", s * 8.02, z, 1, 0, 0.41, 0.88);
      }
    add(sculpture, -72, -24, 4);
    for (let x = -168; x < 180; x += 48)
      for (let z = -72; z < 146; z += 48) {
        if ((x === -72 && z === -24) || (x === 72 && z === 24)) continue;
        for (const a of sides)
          for (const b of sides)
            add(
              highrise,
              x + 7.45 * a,
              z + 7.45 * b,
              7.28,
              7.28,
              0,
              0.918,
              Math.floor(rng() * 120),
            );
      }
    for (let x = -144; x <= 144; x += 48)
      for (let z = -96; z <= 96; z += 48) {
        add(
          (k) => {
            for (let a = 0; a < 4; a++)
              k.place(0, 0, 0, (PI * a) / 2, 1, () => {
                for (let j = 0; j < 18; j++)
                  k.box(
                    j * 2 - 17,
                    0.048,
                    18.82,
                    1.976,
                    0.096,
                    0.32,
                    0xbfc0bb,
                    "paving",
                  );
                for (const s of sides) {
                  k.box(s * 16.87, 0.43, 17.54, 0.109, 0.86, 0.109, 0x38414a);
                  k.box(s * 16.87, 0.764, 17.54, 0.115, 0.079, 0.115, 0xffbe53);
                }
              });
          },
          x + 24,
          z + 24,
          0,
          0,
          0,
          1,
          0,
          1.2,
          true,
        );
      }
    for (let i = 0; i < 9; i++)
      tree(shadeTree, 72 + 12 * cos(i * 0.698), 24 + 12 * sin(i * 0.698), 1.23);
    for (let j = -3; j <= 3; j++)
      for (let l = -2; l <= 2; l++) {
        const x = j * 48,
          z = l * 48;
        if (!(j === 0 && l === -2)) {
          if (abs(x) <= 48)
            for (let a = 0; a < 4; a++) {
              const yaw = (a * PI) / 2;
              add(
                signal,
                x - 5.75 * (cos(yaw) + sin(yaw)),
                z - 5.75 * (cos(yaw) - sin(yaw)),
                0.18,
                0.18,
                yaw,
                1,
                a % 2,
                1.2,
                true,
              );
            }
          for (const s of sides) {
            if (abs(x) > 48)
              add(
                streetLight,
                x + 5.76 * s,
                z + 6 * s,
                0.16,
                0.16,
                s === 1 ? PI : 0,
              );
            tree(shadeTree, x + 6.14 * s, z + 17 * s, 0.91);
            add(bench, x + 6.12 * s, z + 11 * s, 1, 0.37, (-s * PI) / 2);
          }
        }
        if (l < 2 && (l !== -2 || j))
          add(
            car,
            x + (l % 2 ? -2.6 : 2.6),
            z + 19 + rng() * 13,
            1.08,
            2.23,
            l % 2 ? PI : 0,
            1,
            j + 5,
          );
        if (l === -2) add(sail, x, -132 - rng() * 39, 1, 3, 0.7, 2, j + 5, 0);
      }
  }
  ({ island, desert, snow, town, city })[region.id]();
  if (region.id === "island")
    for (const o of objects.slice())
      if (o.model === palm) {
        for (let i = 0; i < (Math.abs(o.x) < 10 && o.z < 25 ? 5 : 2); i++) {
          const a = i * 2.4 + o.variant;
          prop(
            "fern_02",
            o.x + 0.72 * cos(a),
            o.z + 0.72 * sin(a),
            1.36 + 0.36 * cos(i),
            a,
          );
        }
      }
  const clear = [...region.spots, region.start];
  const venue=regionalEntrance(region);
  const index=['island','desert','snow','town','city'].indexOf(region.id);
  const offset=[1.24,2.65,1.49,.74,1.05][index];
  add(regionalDoor,venue.x-sin(venue.yaw)*offset,venue.z-cos(venue.yaw)*offset,0,0,venue.yaw,1,index,region.ground(venue.x,venue.z),true);
  const filtered = objects.filter((o) => {
    if (!o.w) return true;
    const { x, z, w, d } = footprint(o);
    return clear.every((p) => abs(p.x - x) > w + 1 || abs(p.z - z) > d + 1);
  });
  // Dress only surviving shops/stalls, in their own coordinates. This also keeps
  // tabletop heights independent of sloping terrain and facade rotation.
  for (const o of filtered.slice()) {
    if (o.model === laneHouse)
      filtered.push({ ...o, model: shopFront, w: 0, d: 0, nearOnly: true });
    if (o.model !== stall) continue;
    const goods = [
      "brass_pot_01",
      "ceramic_vase_01",
      "ceramic_pot",
      "ceramic_vase_01",
      "brass_pot_01",
      "ceramic_pot",
    ];
    for (let i = 0; i < 6; i++) {
      const j = (i + o.variant) % 6,
        u = (i - 2.5) * 0.91,
        v = 0.88 + 0.11 * sin(i * 2.4 + o.variant);
      filtered.push({
        ...o,
        model: goods[j],
        nearOnly: true,
        w: 0,
        d: 0,
        x: o.x + cos(o.yaw) * u + sin(o.yaw) * v,
        z: o.z - sin(o.yaw) * u + cos(o.yaw) * v,
        y: o.y + 0.896,
        scale: [1.61, 2.2, 1.19, 1.54, 1.35, 1.07][j],
        yaw: o.yaw + 0.27 * sin(i * 3.1),
      });
    }
  }
  return {
    objects: filtered,
    blocks: filtered.filter((o) => o.w).map(footprint),
  };
}
export function resolve(blocks, p) {
  for (const b of blocks) {
    const dx = p.x - b.x,
      dz = p.z - b.z,
      ox = b.w + 0.25 - abs(dx),
      oz = b.d + 0.25 - abs(dz);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += dx < 0 ? -ox : ox;
    else p.z += dz < 0 ? -oz : oz;
  }
}
