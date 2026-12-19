import * as T from "three";
import { kit } from "./regions/kit.js";
import { cableCar } from "./regions/snow.js";
import { skiff } from "./regions/town.js";

// The two stops on a track share a 3D route. Rides start and end on solid ground.
export const tours = {
  valley: {
    name: "晴湾游船",
    duration: 32,
    stops: [
      [8, -6.8],
      [8, -6.8],
    ],
    path: [
      [8, -11],
      [5, -21],
      [-20, -39],
      [-36, -62],
      [-5, -84],
      [19, -76],
      [37, -57],
      [24, -25],
      [8, -11],
    ],
  },
  island: {
    name: "珊瑚观光艇",
    duration: 30,
    stops: [
      [0, -60],
      [0, -60],
    ],
    path: [
      [0, -65],
      [21, -79],
      [43, -99],
      [20, -103],
      [-23, -99],
      [-37, -84],
      [0, -65],
    ],
  },
  snow: {
    name: "雪岭缆车",
    duration: 25,
    stops: [
      [42, -24],
      [42, -132],
    ],
  },
};
export function liftHeight(region, z) {
  const i = Math.min(2, Math.floor((-z - 24) / 36)),
    a = -24 - i * 36;
  return (
    T.MathUtils.lerp(
      region.height(45, a),
      region.height(45, a - 36),
      (a - z) / 36,
    ) +
    11 -
    4.19
  );
}
function launch(k) {
  // Forward is -Z. Sweep hull cross-sections to narrow the bow.
  const ribs = [
    [-2.48, 0.035, 0.84],
    [-1.85, 0.77, 0.68],
    [-0.98, 1, 0.58],
    [1, 1, 0.58],
    [2.06, 0.85, 0.63],
  ];
  const at = (i, s, h) => {
    const [z, w, y] = ribs[i];
    return [s * w * (h ? 1 : 0.7), h ? y : -0.18, z];
  };
  for (let i = 1; i < ribs.length; i++) {
    for (const s of [-1, 1]) {
      k.sheet(
        at(i - 1, s, 0),
        at(i, s, 0),
        at(i, s, 1),
        at(i - 1, s, 1),
        0x21666b,
      );
      k.beam(at(i - 1, s, 1), at(i, s, 1), 0.066, 0xf7d9a2);
    }
    const deck = (j, s) => {
      const [x, , z] = at(j, s, 1);
      return [x, 0.19, z];
    };
    k.sheet(
      deck(i - 1, -1),
      deck(i - 1, 1),
      deck(i, 1),
      deck(i, -1),
      0x955a36,
      "wood",
    );
  }
  k.box(0, 0.25, 2.05, 1.7, 0.77, 0.08, 0x145157);
  for (const z of [-0.84, 0.64, 1.45])
    k.box(0, 0.69, z, 1.86, 0.12, 0.38, 0xca8a51, "wood");
  for (const s of [-1, 1])
    for (const z of [-0.91, 1.26]) {
      k.post(0.92 * s, 1.36, z, 0.034, 1.63, 0xe1c099);
      k.ball(1.025 * s, 0.38, z, 0.106, 0.246, 0.126, 0xffeed6);
    }
  for (let i = -4; i <= 4; i++)
    k.box(
      i * 0.247,
      2.39 - 0.065 * Math.abs(i),
      0.175,
      0.25,
      0.056,
      2.66,
      i % 2 ? 0xfff0cf : 0xc8542b,
      undefined,
      0,
      0,
      -Math.sign(i) * 0.25,
    );
  k.box(0, 0.41, 2.23, 0.43, 0.66, 0.44, 0x23323b);
  k.box(0, 0.58, 2.46, 0.39, 0.092, 0.022, 0xf9d9a2);
}
export function transport(group, materials) {
  const model = (build, i) => {
    const k = kit(true);
    build(k, i);
    const obj = k.finish(materials);
    group.add(obj);
    return obj;
  };
  const ferry = model(launch),
    cabin = model(cableCar),
    boat = model(skiff);
  const secondBoat = boat.clone();
  group.add(secondBoat);
  let region,
    tour,
    route,
    ride = null,
    elapsed = 0,
    stop = 0;
  const point = new T.Vector3(),
    tangent = new T.Vector3();
  function enter(next) {
    region = next;
    tour = tours[region.id];
    ride = null;
    elapsed = 0;
    stop = 0;
    route = tour?.path
      ? new T.CatmullRomCurve3(
          tour.path.map(([x, z]) => new T.Vector3(x, 0, z)),
        )
      : null;
    ferry.visible = !!route;
    cabin.visible = region.id === "snow";
    boat.visible = secondBoat.visible = region.id === "town";
  }
  function nearby(pos) {
    if (!tour) return null;
    const index = tour.stops.findIndex(
      ([x, z]) => Math.hypot(pos.x - x, pos.z - z) < (route ? 2.6 : 4.6),
    );
    return index < 0
      ? null
      : { kind: "ride", title: "乘坐 · " + tour.name, index };
  }
  function board(index, pos) {
    stop = index;
    elapsed = 0;
    ride = { x: pos.x, z: pos.z, heading: stop ? Math.PI : 0, name: tour.name };
    return ride;
  }
  function land(pos, early = false) {
    const [x, z] = tour.stops[early ? stop : 1 - stop];
    pos.set(x, region.ground(x, z), z);
    ride = null;
  }
  function update(time, dt, pos) {
    if (boat.visible) {
      for (const [i, hull] of [boat, secondBoat].entries()) {
        const dir = i ? -1 : 1;
        hull.position.set(
          dir * (((time * 2.35 + 207 + i * 28) % 460) - 230),
          0.035 + 0.023 * Math.cos(time + i),
          -22 - dir * 1.39,
        );
        hull.rotation.set(
          0,
          -dir * Math.PI * 0.5,
          0.023 * Math.sin(time * 1.5 + i),
          "YXZ",
        );
      }
    }
    if (!tour) return;
    let u = 0;
    if (ride) {
      elapsed += dt;
      u = Math.min(1, elapsed / tour.duration);
      u = u * u * (3 - 2 * u);
    }
    if (route) {
      route.getPointAt(u, point);
      route.getTangentAt(u, tangent);
      ferry.position.copy(point);
      ferry.position.y = 0.045 * Math.sin(time * 2.2);
      ferry.rotation.set(
        0,
        Math.atan2(-tangent.x, -tangent.z),
        0.024 * Math.cos(time * 1.75),
        "YXZ",
      );
      if (ride) {
        pos.copy(ferry.position);
        pos.y += 0.238;
        pos.x += 0.65 * Math.sin(ferry.rotation.y);
        pos.z += 0.65 * Math.cos(ferry.rotation.y);
        ride.heading = ferry.rotation.y;
      }
    } else {
      const f = ride ? (stop ? 1 - u : u) : 0.5 - 0.5 * Math.cos(time * 0.13);
      const z = -24 - 108 * f;
      cabin.position.set(42, liftHeight(region, z), z);
      if (ride) {
        pos.copy(cabin.position);
        pos.y += 0.14;
      }
    }
    if (ride && elapsed >= tour.duration) {
      land(pos);
      return true;
    }
  }
  return {
    enter,
    nearby,
    board,
    land,
    update,
    get ride() {
      return ride;
    },
  };
}
