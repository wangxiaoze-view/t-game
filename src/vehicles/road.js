import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import coupe from "../regions/models/Coupe.glb?url";
import {
  workshop,
  group,
  mesh,
  label,
  tau,
  steel,
  black,
  rubber,
  white,
  red,
  gold,
  sides,
} from "./workshop.js";
const { sin, cos, PI } = Math;

function wheel(root, mats, x, y, z, front, cycle = false) {
  const fork = group(root, x, y, z),
    rim = group(fork),
    r = cycle ? 0.354 : 0.394;
  const k = workshop(rim, mats),
    hub = cycle ? 0.084 : 0.146;
  k.rod(
    [-hub, 0, 0],
    [hub, 0, 0],
    cycle ? 0.023 : 0.074,
    black,
    "chrome",
    undefined,
    24,
  );
  if (cycle) {
    k.ring([0, 0, 0], 0.33, 0.024, rubber, "satin");
    k.ring([0, 0, 0], 0.303, 0.014, black, "paint");
    for (const side of sides)
      k.ring([side * 0.016, 0, 0], 0.318, 0.005, 0xbb8050, "satin");
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32;
      k.rod(
        [i % 2 ? 0.036 : -0.036, 0.02 * cos(a + 0.7), 0.02 * sin(a + 0.7)],
        [0, 0.3 * cos(a), 0.3 * sin(a)],
        0.0018,
        steel,
        "chrome",
        undefined,
        5,
      );
    }
    k.ring([-0.052, 0, 0], 0.078, 0.009, steel, "chrome");
    for (let i = 0; i < 6; i++)
      k.rod(
        [-0.052, 0, 0],
        [-0.052, 0.08 * cos((i * tau) / 6), 0.08 * sin((i * tau) / 6)],
        0.004,
      );
    k.box([0, 0.28, 0], [0.004, 0.042, 0.015], gold);
  } else {
    // Separate shoulder beads, grooved tread, vented brake rotor and paired forged spokes.
    const s = Math.sign(x);
    k.rod([-0.127, 0, 0], [0.127, 0, 0], 0.384, rubber, "satin", undefined, 64);
    for (let i = -2; i <= 2; i++)
      k.ring([i * 0.049, 0, 0], 0.366, 0.028, black, "satin");
    k.ring([s * 0.111, 0, 0], 0.345, 0.041, rubber, "satin");
    k.ring([s * 0.146, 0, 0], 0.298, 0.012, steel, "chrome");
    k.rod(
      [s * 0.128, 0, 0],
      [s * 0.132, 0, 0],
      0.288,
      0x12171e,
      "paint",
      undefined,
      48,
    );
    k.rod(
      [s * 0.133, 0, 0],
      [s * 0.136, 0, 0],
      0.227,
      0x72787e,
      "chrome",
      undefined,
      40,
    );
    for (let i = 0; i < 30; i++) {
      const a = (tau * i) / 30;
      k.rod(
        [s * 0.136, 0.195 * sin(a), 0.195 * cos(a)],
        [s * 0.137, 0.195 * sin(a), 0.195 * cos(a)],
        0.008,
        black,
        "satin",
        undefined,
        6,
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      for (const v of sides)
        k.rod(
          [s * 0.152, 0.052 * cos(a), 0.052 * sin(a)],
          [s * 0.15, 0.297 * cos(a + v * 0.27), 0.297 * sin(a + v * 0.27)],
          0.027,
          steel,
          "chrome",
          0.014,
          6,
        );
      k.rod(
        [s * 0.156, 0.039 * cos(a), 0.039 * sin(a)],
        [s * 0.168, 0.039 * cos(a), 0.039 * sin(a)],
        0.009,
        steel,
      );
    }
    k.rod(
      [s * 0.145, 0, 0],
      [s * 0.16, 0, 0],
      0.058,
      black,
      "paint",
      undefined,
      20,
    );
    k.rod([s * 0.16, 0, 0], [s * 0.166, 0, 0], 0.026, gold);
    const caliper = workshop(fork, mats);
    caliper.box(
      [s * 0.141, 0, 0.182],
      [0.009, 0.188, 0.078],
      red,
      "paint",
      0.004,
    );
    caliper.bake();
  }
  k.bake();
  return (d) => {
    rim.rotation.x = -d.travel / r;
    if (front) fork.rotation.y = -d.steer * (cycle ? 0.35 : 0.21);
  };
}
export async function car(root, mats) {
  // The regional traffic asset faces +Z. Remove its fixed wheels in local
  // coordinates, keeping the baked trim, splitter, mirrors and lamp colors.
  const model = group(root);
  model.rotation.y = PI;
  const { scene } = await new GLTFLoader().loadAsync(coupe);
  const coat = mats.paint.clone();
  coat.color.set(0xb81123);
  coat.metalness = 0.48;
  coat.roughness = 0.18;
  const lights = mats.paint.clone();
  lights.emissive.set(0xff3614);
  const finishes = {
    autoTrim: mats.satin,
    windscreen: mats.glass,
    coach: coat,
    autoLamps: lights,
  };
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name,
      g = o.geometry;
    if (name === "autoTrim") {
      const p = g.attributes.position,
        indices = g.index.array,
        kept = [];
      const inTire = (i) =>
        Math.abs(p.getX(i)) > 0.555 &&
        Math.hypot(
          p.getY(i) - 0.393,
          p.getZ(i) - (p.getZ(i) > 0 ? 1.277 : -1.593),
        ) < 0.409;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i],
          b = indices[i + 1],
          c = indices[i + 2];
        if (!(inTire(a) && inTire(b) && inTire(c))) kept.push(a, b, c);
      }
      g.setIndex(kept);
    }
    mesh(model, g, finishes[name]);
  });
  const wheels = [];
  for (const s of sides)
    for (const z of [-1.277, 1.593])
      wheels.push(
        wheel(root, mats, s * (z < 0 ? 0.805 : 0.838), 0.394, z, z < 0),
      );
  const k = workshop(root, mats);
  for (const s of sides) {
    k.rod([0.61 * s, 0.78, 1.815], [0.61 * s, 0.977, 1.984], 0.024, black);
    k.rod(
      [0.54 * s, 0.207, 2.157],
      [0.54 * s, 0.207, 2.237],
      0.077,
      steel,
      "chrome",
      undefined,
      28,
    );
    k.rod(
      [0.54 * s, 0.207, 2.237],
      [0.54 * s, 0.207, 2.24],
      0.062,
      black,
      "satin",
      undefined,
      28,
    );
  }
  k.box([0, 0.977, 1.96], [1.88, 0.047, 0.216], black, "paint", 0.019);
  k.box([0, 0.969, 2.07], [0.63, 0.019, 0.009], red, "tail");
  // Wrap both light strips to match the coupe's swept rear fascia.
  const strip = (start, end, y, zOffset, r, color, finish) => {
    const path = Array.from({ length: 17 }, (_, i) => {
      const x = start + ((end - start) * i) / 16;
      return [x, y + 0.048 * x * x, 2.236 - 0.153 * x * x + zOffset];
    });
    k.pipe(path, r, color, finish);
  };
  strip(-0.895, 0.895, 0.591, 0, 0.076, black, "paint");
  strip(-0.891, 0.891, 0.612, 0.071, 0.011, red, "tail");
  for (const s of sides) {
    strip(0.424 * s, 0.866 * s, 0.575, 0.073, 0.013, red, "tail");
    for (let j = 0; j < 4; j++) {
      const x = s * (0.61 + j * 0.062);
      k.box(
        [x, 0.372, 2.228 - 0.147 * x * x],
        [0.029, 0.117, 0.039],
        black,
        "paint",
        0.012,
        [0, s * 0.22, -s * 0.34],
      );
    }
    k.box(
      [s * 0.883, 0.981, 1.977],
      [0.017, 0.123, 0.285],
      black,
      "paint",
      0.007,
    );
  }
  k.box([0, 0.396, 2.23], [0.559, 0.176, 0.04], black, "paint", 0.018);
  k.box([0, 0.396, 2.252], [0.513, 0.129, 0.014], white, "paint", 0.006);
  label(
    root,
    "SB  0708",
    [0, 0.397, 2.261],
    0.469,
    0.095,
    [0, 0, 0],
    "#15313f",
  );
  label(root, "S U N B A Y", [0, 0.593, 2.32], 0.465, 0.052, [0, 0, 0]);
  for (let j = -3; j <= 3; j++)
    k.box(
      [j * 0.103, 0.162, 2.171],
      [0.019, 0.104, 0.154],
      black,
      "paint",
      0.009,
    );
  k.bake();
  return (d) => {
    wheels.forEach((fn) => fn(d));
    mats.tail.emissiveIntensity = d.braking ? 3.8 : 0.63;
    lights.emissiveIntensity = d.braking ? 2.7 : 0.35;
  };
}
export function bike(root, mats) {
  const k = workshop(root, mats),
    a = [0, 0.354, 0.56],
    b = [0, 0.295, 0.116],
    seat = [0, 0.86, 0.261],
    head = [0, 0.93, -0.39],
    neck = [0, 0.75, -0.438],
    fork = [0, 0.354, -0.54],
    teal = 0x078e88;
  const wheels = [
    wheel(root, mats, ...a, false, true),
    wheel(root, mats, ...fork, true, true),
  ];
  for (const [u, v, r] of [
    [seat, b, 0.021],
    [neck, b, 0.033],
    [head, neck, 0.03],
    [head, seat, 0.019],
  ])
    k.rod(u, v, r, teal, "paint", r * 0.8, 16);
  for (const s of sides) {
    const axle = [s * 0.071, 0.354, 0.56];
    k.rod(axle, b, 0.014, teal, "paint");
    k.rod(axle, seat, 0.011, teal, "paint");
    k.pipe(
      [
        [s * 0.072, 0.354, -0.54],
        [s * 0.061, 0.475, -0.49],
        [s * 0.048, 0.678, -0.447],
        neck,
      ],
      0.017,
      black,
      "paint",
    );
    k.box(
      [s * 0.038, 0.457, s === 1 ? 0.499 : -0.481],
      [0.034, 0.064, 0.039],
      black,
      "paint",
      0.009,
    );
    k.rod([s * 0.037, 0.33, 0.106], [s * 0.037, 0.821, 0.242], 0.003, white);
  }
  k.rod(seat, [0, 0.994, 0.297], 0.014, black);
  k.oval([0, 0.993, 0.288], [0.086, 0.032, 0.123], 0x6f3928, "satin");
  k.oval([0, 0.989, 0.176], [0.041, 0.022, 0.087], 0x8c4930, "satin");
  k.rod(head, [0, 1, -0.477], 0.018, black);
  k.pipe(
    [
      [-0.327, 1.01, -0.389],
      [-0.21, 1.02, -0.441],
      [0, 1, -0.477],
      [0.21, 1.02, -0.441],
      [0.327, 1.01, -0.389],
    ],
    0.014,
    black,
  );
  for (const s of sides) {
    k.rod(
      [s * 0.209, 1.02, -0.441],
      [s * 0.331, 1.01, -0.389],
      0.021,
      0x88452b,
      "satin",
    );
    k.rod([s * 0.205, 1, -0.43], [s * 0.296, 0.956, -0.448], 0.006);
    k.pipe(
      [
        [s * 0.2, 0.992, -0.43],
        [s * 0.107, 0.856, -0.536],
        [0, 0.79, -0.488],
        [0, 0.59, -0.217],
      ],
      0.0037,
      black,
      "satin",
    );
  }
  k.rod(
    [0, 0.454, -0.026],
    [0, 0.644, 0.111],
    0.039,
    white,
    "satin",
    0.032,
    20,
  );
  k.rod([0, 0.644, 0.111], [0, 0.667, 0.128], 0.026, red);
  k.ring([0.072, b[1], b[2]], 0.092, 0.009, black, "chrome");
  for (let j = 0; j < 6; j++)
    k.ring(
      [0.029 + j * 0.006, 0.354, 0.56],
      0.064 - j * 0.007,
      0.004,
      steel,
      "chrome",
    );
  for (const s of sides)
    k.rod(
      [0.072, b[1] + s * 0.092, b[2]],
      [0.063, 0.354 + s * 0.047, 0.56],
      0.004,
      black,
    );
  k.bake();
  const crank = group(root, ...b),
    arms = workshop(crank, mats),
    pedals = [];
  for (const s of sides) {
    arms.rod([s * 0.083, 0, 0], [s * 0.083, s * 0.166, 0], 0.011, black);
    const pedal = group(crank, s * 0.118, s * 0.166, 0),
      p = workshop(pedal, mats);
    p.box([0, 0, 0], [0.103, 0.019, 0.091], black);
    p.bake();
    pedals.push(pedal);
  }
  arms.bake();
  return (d) => {
    wheels.forEach((fn) => fn(d));
    crank.rotation.x = -d.travel / 1.03;
    for (const p of pedals) p.rotation.x = -crank.rotation.x;
  };
}
