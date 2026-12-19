import { footprints, clearance as buildingGap } from "../sites.js";

// Distances in metres, speed in m/s. As with the traveler, forward is local -Z.
export const fleet = {
  bike: {
    name: "自行车",
    title: "林径 · Gravel 700",
    icon: "bike",
    detail: "铬钼钢车架 · 辐条轮组 · 双盘刹",
    speed: 10,
    reverse: 2,
    accel: 3.8,
    turn: 1.95,
    half: 0.9,
    width: 0.29,
    camera: 4.4,
    target: 1.14,
  },
  car: {
    name: "汽车",
    title: "赤焰 · GT 双门跑车",
    icon: "car-front",
    detail: "金属珠光漆 · 锻造轮毂 · 贯穿式尾翼",
    speed: 27,
    reverse: 7,
    accel: 8.6,
    turn: 1.45,
    half: 2.04,
    width: 0.96,
    camera: 7,
    target: 1.25,
  },
  yacht: {
    name: "游艇",
    title: "白帆 · 32 英尺巡航艇",
    icon: "ship",
    detail: "深 V 船体 · 柚木甲板 · 双舷外机",
    speed: 15,
    reverse: 4,
    accel: 4,
    turn: 0.96,
    half: 4.99,
    width: 1.39,
    camera: 13,
    target: 1.95,
  },
  plane: {
    name: "飞机",
    title: "信风 · 双座观光机",
    icon: "plane",
    detail: "上单翼 · 三点式起落架 · 双叶螺旋桨",
    speed: 35,
    reverse: 0,
    accel: 6,
    turn: 0.88,
    flying: true,
    camera: 15,
    target: 1.5,
  },
  balloon: {
    name: "热气球",
    title: "晨曦 · 彩穹 24",
    icon: "flame",
    detail: "24 瓣拼色球囊 · 双燃烧器 · 藤编吊篮",
    speed: 6,
    reverse: 2,
    accel: 1.6,
    turn: 0.64,
    flying: true,
    camera: 28,
    target: 9.6,
  },
};
const { sin, cos, abs, min, max, hypot, sign } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const approach = (v, target, step) => v + clamp(target - v, -step, step);
export const marinas = {
  valley: [-8, -22, 0],
  island: [13, -72, -0.35],
  city: [18, -140, -1.57],
};
const inside = (x, z, pad = 0) =>
  abs(x) <= 194 - pad && z >= -205 + pad && z <= 139 - pad;

function clear(world, x, z, r) {
  for (const car of world.movingCars ?? [])
    if (abs(x - car.x) < 2.23 + r && abs(z - car.z) < 1.08 + r) return false;
  for (const b of world.blocks ?? [])
    if (abs(x - b.x) < b.w + r && abs(z - b.z) < b.d + r) return false;
  if (!world.blocks) {
    const p = { x, z };
    world.resolve(p);
    if (abs(p.x - x) + abs(p.z - z) > 0.001) return false;
  }
  for (const [ox, oz, radius] of world.obstacles)
    if (
      abs(ox - x) < r + radius &&
      abs(oz - z) < r + radius &&
      hypot(ox - x, oz - z) < r + radius
    )
      return false;
  return true;
}
// Test a swept row of disks as well as the four corners; a narrow pier must
// support both sides of the vehicle. Ignore tiny height differences at seams.
function fits(d, x, z, yaw) {
  const { spec, region, world, id } = d,
    water = id === "yacht",
    s = sin(yaw),
    c = cos(yaw),
    h = region.ground(x, z);
  if (!inside(x, z, spec.half) || (water ? h > -0.42 : h < 0.04)) return false;
  for (const t of [-1, -0.5, 0, 0.5, 1]) {
    const l = t * (spec.half - spec.width * 0.65),
      cx = x + s * l,
      cz = z + c * l;
    if (!clear(world, cx, cz, spec.width)) return false;
    if (abs(t) === 1) {
      const tip = region.ground(x + t * s * spec.half, z + t * c * spec.half);
      if (water ? tip > -0.24 : tip < 0) return false;
    }
    for (const side of [-1, 1]) {
      const px = cx + c * side * spec.width,
        pz = cz - s * side * spec.width,
        level = region.ground(px, pz);
      if (
        water
          ? level > -0.36
          : level < 0.02 || abs(h - level) > 0.37 + 0.53 * abs(l)
      )
        return false;
      if (!world.blocks && !clear(world, px, pz, 0.08)) return false;
    }
  }
  return true;
}
function nearby(origin, limit, accept) {
  for (let r = 0; r <= limit; r += 1.5) {
    const n = r ? 24 : 1;
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        x = origin.x + r * sin(a),
        z = origin.z + r * cos(a);
      if (accept(x, z)) return { x, z };
    }
  }
}
function floor(d, x, z) {
  // The city needle is 66 m tall. Keep a low approach over open meadows,
  // but raise the basket progressively near buildings, trees and rock outcrops.
  if (d.region.id === "city") return 78;
  const surface = max(0, d.region.ground(x, z));
  if (d.id === "plane") return max(23, surface + 17);
  let clearance = 0;
  for (const b of d.world.blocks ?? []) {
    const gap = max(0, abs(b.x - x) - b.w, abs(b.z - z) - b.d);
    clearance = max(clearance, (b.w > 2 ? 16 : 9) - gap * 0.85);
  }
  if (!d.world.blocks) {
    for (const b of footprints)
      clearance = max(clearance, 15 - max(0, buildingGap(b, x, z)) * 0.85);
    for (const [ox, oz, r] of d.world.obstacles) {
      if (abs(ox - x) < 17 && abs(oz - z) < 17)
        clearance = max(
          clearance,
          min(13, r * 28) - hypot(ox - x, oz - z) * 0.85,
        );
    }
  }
  return surface + clearance;
}
export function startDrive(id, region, world, pos, yaw) {
  const spec = fleet[id],
    d = {
      id,
      spec,
      region,
      world,
      anchor: { x: pos.x, z: pos.z, yaw },
      yaw,
      speed: 0,
      climb: 0,
      steer: 0,
      roll: 0,
      pitch: 0,
      travel: 0,
      blocked: false,
    };
  if (spec.flying) {
    d.x = pos.x;
    d.z = pos.z;
    d.y = floor(d, pos.x, pos.z) + (id === "plane" ? 16 : 9);
    if (id === "plane") d.speed = 16;
  } else {
    if (id === "yacht") {
      const dock = marinas[region.id];
      if (!dock) return null;
      [d.x, d.z, d.yaw] = dock;
      if (!fits(d, d.x, d.z, d.yaw)) return null;
    } else {
      const canSpawn = (x, z) => fits(d, x, z, yaw);
      const point =
        nearby(pos, 9, canSpawn) ?? nearby(region.start, 12, canSpawn);
      if (!point) return null;
      Object.assign(d, point);
    }
    d.y = id === "yacht" ? 0 : region.ground(d.x, d.z) + 0.035;
  }
  return d;
}
export function park(d) {
  const { region, world } = d;
  const ground = nearby(
    d,
    d.spec.flying ? 12 : d.id === "yacht" ? 18 : 2,
    (x, z) =>
      inside(x, z) && region.ground(x, z) > 0.05 && clear(world, x, z, 0.28),
  );
  const { x, z } = ground ?? d.anchor;
  return { x, z, y: region.ground(x, z), returned: !ground };
}
export function advance(d, input, dt) {
  if (dt <= 0) return;
  const { id, spec, region } = d,
    plane = id === "plane",
    boat = id === "yacht",
    throttle = clamp(input.throttle, -1, 1),
    turn = clamp(input.turn, -1, 1);
  d.steer = approach(d.steer, turn, dt * (boat ? 2.7 : 4));
  const brake = input.brake || throttle * d.speed < 0;
  const goal = plane
    ? clamp(d.speed + throttle * spec.accel * dt, 12, spec.speed)
    : throttle * (throttle < 0 ? spec.reverse : spec.speed);
  const rate = brake
    ? spec.accel * 2.25
    : throttle
      ? spec.accel
      : spec.accel * 0.53;
  d.speed = approach(d.speed, input.brake ? (plane ? 12 : 0) : goal, dt * rate);
  const fraction = d.speed / spec.speed;
  // Allow slow pivoting when stopped against a wall, and invert steering in reverse.
  const grip = spec.flying
    ? 1
    : (sign(d.speed) || 1) * (0.54 + 0.46 * min(1, abs(d.speed) / 4));
  let yaw = d.yaw - d.steer * spec.turn * dt * grip;
  if (plane && !inside(d.x - sin(yaw) * 20, d.z - cos(yaw) * 20, 2)) {
    const diff = Math.atan2(d.x, d.z) - yaw;
    yaw += sign(sin(diff) || 1) * dt * 2.6;
  }
  const step = d.speed * dt;
  const x = d.x - sin(yaw) * step,
    z = d.z - cos(yaw) * step;
  let bank = 0,
    tilt = 0;
  d.blocked = false;
  if (spec.flying) {
    d.climb = approach(
      d.climb,
      input.lift * (plane ? 10 : 4.6),
      dt * (plane ? 12 : 5),
    );
    d.x = clamp(x, -194, 194);
    d.z = clamp(z, -205, 139);
    const bottom = floor(d, d.x, d.z) + (plane ? 0 : 1.1);
    d.y = clamp(d.y + d.climb * dt, bottom, 145);
    if (d.y === bottom || d.y === 145) d.climb = 0;
    tilt = plane ? Math.atan2(d.climb, d.speed) * 0.68 : 0.014 * d.speed;
    bank = plane
      ? clamp(((yaw - d.yaw) / dt) * 0.58, -0.76, 0.76)
      : -d.steer * 0.045;
  } else {
    if (!fits(d, x, z, yaw)) {
      if (!fits(d, d.x, d.z, yaw)) yaw = d.yaw;
      d.speed = 0;
      d.blocked = !!throttle;
    } else {
      d.x = x;
      d.z = z;
    }
    if (boat) {
      tilt = abs(fraction) * 0.082;
      bank = -d.steer * fraction * 0.16;
    } else {
      const s = sin(yaw),
        c = cos(yaw),
        l = spec.half * 0.72,
        w = spec.width * 0.8;
      const h = (a, b) =>
        region.ground(d.x + s * a + c * b, d.z + c * a - s * b);
      const front = h(-l, 0),
        back = h(l, 0);
      tilt = Math.atan2(front - back, 2 * l);
      bank =
        Math.atan2(h(0, w) - h(0, -w), 2 * w) -
        d.steer * fraction * (id === "bike" ? 0.29 : 0.043);
      d.y = max(h(0, 0), (front + back) / 2) + 0.032;
    }
  }
  d.yaw = yaw;
  d.travel += dt * d.speed;
  d.pitch += (tilt - d.pitch) * (1 - Math.exp(-12 * dt));
  d.roll += (bank - d.roll) * (1 - Math.exp(-7 * dt));
}
