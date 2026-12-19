import * as T from "three";

// Two-way through traffic only runs on the east-west streets. The harbour
// road is deliberately excluded: the observation tower occupies its median.
export function trafficStep(car, time, dt, player) {
  const along = car.dir * car.x;
  const crossing = Math.ceil(along / 48) * 48;
  const toLine = crossing - along - 10.65;
  const ahead = car.dir * (player.x - car.x);
  const buffer = player.roadRadius ?? 0;
  const obstacle =
    !(player.y > 5) && Math.abs(player.z - car.z) < 1.59 + buffer && ahead > 0
      ? Math.max(0, ahead - 3.08 - buffer)
      : Infinity;
  const red = time % 18 >= 8 && Math.abs(crossing) <= 48 && toLine >= -0.001;
  const gap = Math.min(red ? Math.max(0, toLine) : Infinity, obstacle);
  car.speed = Math.min(car.speed + dt * 3.6, car.cruise, Math.sqrt(10 * gap));
  car.x += car.dir * Math.min(gap, dt * car.speed);
  if (car.x * car.dir > 224) car.x = -224 * car.dir;
}
export function cityTraffic(root, library, m) {
  const group = new T.Group(),
    transform = new T.Matrix4();
  const cars = Array.from({ length: 8 }, (_, i) => {
    const dir = i < 4 ? 1 : -1;
    return {
      x: ((i % 4) - 2) * 62 + dir * 21,
      y: 1.2,
      z: ((i % 4) - 1) * 48 + dir * 2.44,
      dir,
      speed: 6,
      cruise: 6.7 + (i % 3),
      yaw: (dir * Math.PI) / 2,
      scale: 1,
      variant: i,
    };
  });
  library.attach(group, new Map([["Coupe", cars]]), m, true);
  root.add(group);
  for (const part of group.children) {
    part.frustumCulled = false;
    part.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  let last = 0;
  function update(time, pos) {
    const dt = T.MathUtils.clamp(time - last, 0, 0.08);
    last = time;
    const green = time % 18 < 8;
    for (const key of ["go", "stop", "crossGo", "crossStop"]) {
      const on = (key === "go" || key === "crossStop") === green;
      m[key].emissiveIntensity = on ? 1.25 : 0;
      m[key].color.setScalar(on ? 1 : 0.026);
    }
    let count = 0;
    for (const car of cars) {
      trafficStep(car, time, dt, pos);
      if (Math.hypot(car.x - pos.x, car.z - pos.z) > 101) continue;
      transform.makeRotationY(car.yaw).setPosition(car.x, car.y, car.z);
      for (const part of group.children) {
        part.setMatrixAt(count, transform);
        if (part.material === m.coach)
          part.setColorAt(
            count,
            (car.paint ??= new T.Color(
              [0x477baa, 0xc88046, 0xe7ece8, 0x38545d][car.variant % 4],
            )),
          );
      }
      count++;
    }
    for (const part of group.children) {
      part.count = count;
      part.instanceMatrix.needsUpdate = true;
      if (part.instanceColor) part.instanceColor.needsUpdate = true;
    }
  }
  update.cars = cars;
  return update;
}
