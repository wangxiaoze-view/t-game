import * as T from "three";
import { kit } from "./regions/kit.js";
import { nearCreek } from "./world.js";

const coat = 0xae6533,
  cream = 0xf8e3b6,
  dark = 0x34241f;
function deer(materials, stag) {
  const body = kit(true),
    head = kit(true),
    leg = kit(true);
  body.ball(0, 0.885, 0, 0.235, 0.299, 0.592, coat);
  body.ball(0, 0.78, 0.012, 0.213, 0.177, 0.53, cream);
  body.ball(0, 0.958, 0.453, 0.18, 0.164, 0.18, cream);
  body.ball(0, 1.047, 0.53, 0.052, 0.113, 0.078, coat);
  for (let i = 0; i < 11; i++)
    for (const s of [-1, 1]) {
      const z = 0.32 - i * 0.052,
        y = 0.944 + 0.062 * Math.cos(i * 2.3);
      body.ball(
        s * 0.234 * Math.sqrt(1 - (z * z) / 0.35 - ((y - 0.885) / 0.299) ** 2),
        y,
        z,
        0.014,
        0.018,
        0.025,
        cream,
      );
    }
  head.beam([0, 0, 0], [0, 0.43, -0.18], 0.139, coat);
  head.beam([0, 0.01, -0.085], [0, 0.4, -0.28], 0.071, cream);
  head.ball(0, 0.465, -0.207, 0.124, 0.156, 0.172, coat);
  head.ball(0, 0.409, -0.339, 0.095, 0.083, 0.119, cream);
  head.ball(0, 0.422, -0.436, 0.068, 0.049, 0.043, dark);
  for (const s of [-1, 1]) {
    head.ball(s * 0.108, 0.491, -0.279, 0.025, 0.023, 0.03, 0x231714);
    head.beam([s * 0.06, 0.51, -0.14], [s * 0.232, 0.669, -0.088], 0.049, coat);
    head.beam(
      [s * 0.082, 0.54, -0.173],
      [s * 0.219, 0.661, -0.126],
      0.024,
      cream,
    );
    if (stag) {
      head.beam(
        [s * 0.064, 0.55, -0.197],
        [s * 0.195, 0.867, -0.13],
        0.022,
        0x815735,
      );
      for (let i = 0; i < 3; i++)
        head.beam(
          [s * (0.096 + i * 0.045), 0.63 + i * 0.102, -0.181 + i * 0.024],
          [s * (0.087 + i * 0.105), 0.813 + i * 0.093, -0.285 + i * 0.053],
          0.013,
          0xc69459,
        );
    }
  }
  leg.ball(0, -0.088, 0, 0.074, 0.177, 0.106, coat);
  leg.beam([0, -0.08, 0], [0, -0.4, 0.057], 0.05, coat);
  leg.beam([0, -0.4, 0.057], [0, -0.726, -0.016], 0.033, 0x674536);
  leg.ball(0, -0.75, -0.03, 0.041, 0.046, 0.072, dark);
  const root = body.finish(materials),
    neck = head.finish(materials),
    limb = leg.finish(materials);
  neck.position.set(0, 0.96, -0.39);
  root.add(neck);
  for (let i = 0; i < 4; i++) {
    const part = limb.clone();
    part.position.set(i % 2 ? 0.134 : -0.134, 0.79, i < 2 ? -0.32 : 0.32);
    root.add(part);
  }
  return root;
}
function bird(materials) {
  const k = kit(false),
    wing = kit(false);
  k.ball(0, 0, 0, 0.084, 0.079, 0.245, 0xfff4dc);
  k.ball(0, 0.065, -0.175, 0.067, 0.07, 0.078, 0xfffaf1);
  k.beam([0, 0.057, -0.21], [0, 0.04, -0.32], 0.024, 0xd88721);
  wing.sheet(
    [0, 0, -0.12],
    [0.37, 0.093, -0.095],
    [0.36, 0.102, 0.11],
    [0, 0, 0.103],
    0xe4e7e0,
  );
  wing.sheet(
    [0.37, 0.093, -0.095],
    [0.694, 0.032, 0.19],
    [0.566, 0.046, 0.199],
    [0.36, 0.102, 0.11],
    0x47494f,
  );
  const root = k.finish(materials),
    right = wing.finish(materials),
    left = right.clone();
  left.scale.x = -1;
  root.add(right, left);
  return root;
}
export function wildlife(materials) {
  const group = new T.Group(),
    deerModels = [deer(materials, true), deer(materials, false)],
    gull = bird(materials);
  const birds = Array.from({ length: 9 }, () => gull.clone());
  group.add(...birds);
  let herds = [],
    region;
  function enter(next) {
    region = next;
    for (const a of herds) group.remove(a.root);
    const patches = {
      valley: [
        [2.75, 36.2],
        [-4.7, 33.1],
        [-48, 30],
        [-51, 31],
        [-122, -52],
        [68, 19],
        [70, 20],
      ],
      snow: [
        [3.8, 21],
        [-4, 16],
        [-20, 11],
        [-54, -23],
      ],
    };
    herds = (patches[next.id] || []).map(([x, z], i) => {
      const root = deerModels[i % 2].clone();
      root.position.set(x, next.ground(x, z), z);
      root.rotation.y = i % 2 ? -1.25 : 1.24;
      root.scale.setScalar(i % 2 ? 0.87 : 1);
      group.add(root);
      return { root, x, z, panic: 0, phase: i };
    });
  }
  function update(t, dt, pos, climate, world) {
    const shade = climate.night.value;
    birds.forEach((o, i) => {
      const a = t * 0.133 + i * 0.108 + (i > 4 ? 2.94 : 0),
        r = 29 + i * 0.98;
      const x = region.start.x + r * Math.sin(a),
        z = region.start.z - 38 + r * 0.67 * Math.cos(a);
      const y =
        ({ city: 65, desert: 29, snow: 23, town: 24 }[region.id] ?? 15) +
        (i % 3) * 1.32 +
        Math.sin(a * 3 + i * 0.5) * 1.48;
      o.visible = shade < 0.8 && climate.rain.value < 0.8;
      o.position.set(x, y, z);
      o.rotation.set(0.02, Math.atan2(-Math.cos(a), 0.67 * Math.sin(a)), 0.22);
      const flap =
        0.15 + Math.sin(t * 7 + i) * Math.max(0, Math.sin(t * 1.57 + i)) * 0.68;
      o.children[1].rotation.z = flap;
      o.children[2].rotation.z = -flap;
    });
    for (const a of herds) {
      const root = a.root,
        p = root.position,
        dx = p.x - pos.x,
        dz = p.z - pos.z,
        dist = Math.hypot(dx, dz);
      root.visible = dist < 78;
      if (!root.visible) continue;
      if (dist < 4.2 && Math.abs(pos.y - p.y) < 3) a.panic = 2.2;
      a.panic = Math.max(0, a.panic - dt);
      const fleeing = a.panic > 0,
        home = Math.hypot(p.x - a.x, p.z - a.z),
        returning = !fleeing && dist > 8 && home > 1;
      const speed = fleeing ? 3.3 : returning ? 0.82 : 0;
      let dir = fleeing
        ? Math.atan2(-dx, -dz)
        : Math.atan2(p.x - a.x, p.z - a.z);
      if (speed) {
        for (const turn of [0, 0.82, -0.82, 1.53, -1.53]) {
          const angle = dir + turn,
            x = p.x - Math.sin(angle) * speed * dt,
            z = p.z - Math.cos(angle) * speed * dt;
          const y = region.ground(x, z);
          if (
            y < 0.36 ||
            Math.abs(y - p.y) > 0.35 ||
            region.onDock(x, z) ||
            Math.abs(x) > 192 ||
            z < -203 ||
            z > 137 ||
            world.obstacles.some(
              ([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < (r + 0.38) ** 2,
            )
          )
            continue;
          if (region.id === "valley" && nearCreek(x, z, 0.8)) continue;
          const test = { x, z };
          world.resolve(test);
          if (test.x !== x || test.z !== z) continue;
          p.set(x, y, z);
          dir = angle;
          break;
        }
        const turn = dir - root.rotation.y;
        root.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9);
      }
      a.phase += dt * speed * 4;
      const neck = root.children[1];
      neck.rotation.x = T.MathUtils.damp(
        neck.rotation.x,
        speed || dist < 6
          ? -0.08
          : -1.65 * (0.5 + 0.5 * Math.sin(0.85 * t + a.x)),
        5,
        dt,
      );
      neck.rotation.y = 0.17 * Math.sin(t * 1.8 + a.z);
      for (let j = 0; j < 4; j++)
        root.children[j + 2].rotation.x =
          Math.sin(a.phase) * [1, -1, -1, 1][j] * Math.min(0.53, speed * 0.22);
      if (dist < 8 && climate.walkers.length < 3) climate.walkers.push(p);
    }
  }
  return { group, enter, update };
}
