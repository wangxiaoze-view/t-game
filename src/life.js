import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { locomotion } from "./locomotion.js";
import { pathX } from "./world.js";
import { wildlife } from "./wildlife.js";
import { transport } from "./transport.js";
import { entrances } from "./interior.js";
import { regionalEntrance } from "./regions/doors.js";

const names = ["林溪", "小满", "阿远", "冬青", "小野", "松子", "阿禾", "北辰"];
const routes = {
  valley: [
    [-1.43, 43.79],
    [0, 39, 0, 23],
    [0, 13, 0, 33],
    [-10, 24, -34, 22],
    [-45, -119, -13, -118],
    [7, -3, 7, 7],
    [-117, -33, -119, -42],
    [17, -129, 18, -124],
  ],
  island: [
    [-1.8, 23],
    [0.89, 17, 0.89, -12],
    [-0.8, -3, -0.8, -52],
    [1.1, -58, 1.1, -32],
    [-9, -16, 8.92, -16],
    [6.6, 21, 22, 23],
    [-6.8, 25, -27, 28],
  ],
  snow: [
    [-1.9, 33],
    [1, 24, 1, -8],
    [-1, -9, -1, 18],
    [39, -24, 39, -34],
    [-3.47, 24, -3.47, -11],
    [3.3, 31, 3.3, 7],
    [42, -126, 42, -134],
  ],
  town: [
    [-1.9, 22],
    [1, 16, 1, -5],
    [-1, -19, -1, 12],
    [2.2, 40, 2.2, 3],
    [83, 2, 83, 42],
    [-2.51, 8, -2.51, 45],
    [0.94, -32, 0.94, -9],
  ],
  city: [
    [7.45, 39],
    [7.17, 26, 7.17, 8],
    [8.31, -9, 8.31, -38],
    [-7.8, 12, -7.8, 32],
    [55, 18, 55, 42],
    [-7.12, 39, -7.12, 8],
    [8.73, 38, 8.73, 27],
  ],
  desert: [
    [-1.9, 34],
    [1, 24, 1, -24],
    [-1, 1, -1, 29],
    [21, 15, 49, 14],
    [-3.5, 7, -3.5, 25],
    [3.51, 17, 3.51, 8],
    [0, -28, 0, -12],
  ],
};
const tips = {
  valley: "过路牌左转，风车前有家杉木旅舍。木桥尽头还停着一艘观光船。",
  island: "沿栈道一直走到尽头，有船带你绕过珊瑚礁。",
  snow: "雪岭索道从东边的云端缆车站出发，坐到山顶还可以搭回来。",
  town: "从听雨石桥向西望，傍晚有乌篷船从桥下经过。",
  city: "沿着人行道走到中央大道，天黑以后再看楼里的灯光。",
  desert: "拱门以西有一眼月泉。去棕榈树下避避太阳吧。",
};
function tourist(hero, i) {
  const root = clone(hero),
    body = root.getObjectByName("Hiker");
  const color = new T.Color(
    [
      0xb73528, 0x406aa4, 0xece5c6, 0x55734c, 0xc26c9d, 0xe15032, 0x7da7ac,
      0xa75d36,
    ][i],
  );
  body.material = body.material.clone();
  const cap = new T.Color(
    [
      0x3c3436, 0x755234, 0x294058, 0xa64b34, 0xd0ae86, 0x214338, 0x663933,
      0x383332,
    ][i],
  );
  const pack = new T.Color(
    [
      0x345e45, 0x8a633d, 0x59504e, 0x273043, 0x596542, 0x405b79, 0x815448,
      0x452922,
    ][i],
  );
  body.material.onBeforeCompile = (s) => {
    s.uniforms.fabric = { value: color };
    s.uniforms.capTint = { value: cap };
    s.uniforms.packTint = { value: pack };
    s.vertexShader =
      "uniform vec3 fabric,capTint,packTint;\n" +
      s.vertexShader.replace(
        "#include <color_vertex>",
        `#include <color_vertex>
      if(position.y<1.56 && color.r>.58 && color.b<.1 && color.g>.12)vColor.rgb=fabric*(.68+color.r*.34);
      if(color.g>color.r*1.8 && color.b>color.r*1.68 && color.g>.065){
        vColor.rgb=(position.y>1.55?capTint:packTint)*(.72+color.g*2.);
      }`,
      );
  };
  root.scale.setScalar(0.89 + (i % 4) * 0.045);
  root.visible = false;
  const groundShadow = new T.Mesh(
    new T.CircleGeometry(0.39, 16),
    new T.MeshBasicMaterial({
      color: 0x1b1510,
      opacity: 0.24,
      transparent: true,
      depthWrite: false,
    }),
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.y = 0.009;
  root.add(groundShadow);
  const camera = new T.Mesh(
    new T.BoxGeometry(0.138, 0.088, 0.058),
    new T.MeshStandardMaterial({ color: 0x28282a }),
  );
  const lens = new T.Mesh(
    new T.CylinderGeometry(0.034, 0.03, 0.064, 12),
    new T.MeshStandardMaterial({ color: 0x405265, metalness: 0.32 }),
  );
  lens.rotation.x = Math.PI * 0.5;
  lens.position.z = -0.056;
  camera.add(lens);
  camera.position.set(0, 0.127, -0.212);
  camera.visible = false;
  body.skeleton.getBoneByName("Head").add(camera);
  return {
    root,
    cap,
    color,
    camera,
    pose: locomotion(root, i * 0.23),
    name: names[i],
    kind: "talk",
    title: "交谈 · " + names[i],
  };
}
export function life(scene, hero, assets, climate) {
  const group = new T.Group();
  scene.add(group);
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    side: T.DoubleSide,
  });
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.32,
    roughness: 0.19,
    depthWrite: false,
  });
  const mats = {
    paint,
    metal: paint,
    glass,
    straw: paint,
    wood: new T.MeshStandardMaterial({ vertexColors: true, map: assets.wood }),
    light: new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0xffdda2,
    }),
  };
  const animals = wildlife(mats),
    transit = transport(group, mats);
  group.add(animals.group);
  const visitors = names.map((_, i) => tourist(hero.root, i));
  group.add(...visitors.map((v) => v.root));
  const lantern = new T.PointLight(0xffbd76, 0, 8);
  group.add(lantern);
  climate.walkers = [];
  let region, world, venue;
  function enter(next, incoming) {
    region = next;
    world = incoming;
    venue = regionalEntrance(next);
    animals.enter(next);
    transit.enter(next);
    visitors.forEach((v, i) => {
      const host = venue && i === visitors.length - 1;
      v.route = host ? [venue.hx, venue.hz] : routes[next.id][i];
      v.root.visible = false;
      v.u = 0;
      v.dir = 1;
      v.wait = 0;
      v.kind = host ? "host" : "talk";
      v.name = host ? venue.host : names[i];
      if (i === visitors.length - 1) {
        v.color.set(
          {
            island: 0x008c93,
            desert: 0xd08a29,
            town: 0x7e1821,
            city: 0x293748,
            snow: 0xb93128,
          }[next.id] ?? 0xa75d36,
        );
        v.cap.set(host ? 0xe1bc7e : 0x383332);
      }
      v.title = host ? "店主 · " + venue.host : "交谈 · " + v.name;
      if (!v.route) return;
      const [x, z, x2 = x, z2 = z] = v.route;
      v.length = Math.hypot(x2 - x, z2 - z);
      v.tip =
        i === 0 ? tips[next.id] : next.spots[(i - 1) % next.spots.length].note;
      v.target = i === 0 ? 0 : (i - 1) % next.spots.length;
      v.root.rotation.y = v.length ? Math.atan2(x - x2, z - z2) : Math.atan2(x-next.start.x,z-next.start.z);
    });
  }
  function nearby(pos) {
    if (transit.ride) return { kind: "leave", title: "结束乘坐" };
    const ride = transit.nearby(pos);
    if (ride) return ride;
    const door = venue
      ? Math.hypot(venue.x - pos.x, venue.z - pos.z) < 2.03
        ? venue
        : null
      : entrances.find((d) => Math.hypot(d.x - pos.x, d.z - pos.z) < 2.35);
    if (door) return { ...door, title: "进入 · " + door.name };
    const host = visitors.at(-1);
    if (venue && host.root.visible && host.root.position.distanceTo(pos) < 2.65)
      return host;
    return visitors.find(
      (v) => v.root.visible && v.root.position.distanceTo(pos) < 2.85,
    );
  }
  function update(t, dt, pos) {
    climate.walkers.length = 0;
    const arrived = transit.update(t, dt, pos);
    const dark = climate.night.value;
    lantern.position.copy(pos);
    lantern.position.y += 2.42;
    lantern.intensity = dark * 4.4;
    mats.light.emissiveIntensity = 0.13 + dark * 2.1;
    visitors.forEach((v, i) => {
      if (!v.route) return;
      const [a, b, c = a, d = b] = v.route,
        root = v.root,
        p = root.position;
      const chatting = root.visible && p.distanceTo(pos) < 2.06;
      const speed = !v.length || chatting || v.wait > 0 ? 0 : 1.23 + i * 0.043;
      const shooting =
        v.wait > 0.4 && !chatting && dark < 0.85 && climate.rain.value < 0.4;
      v.wait -= dt;
      if (speed) {
        v.u += (dt * speed * v.dir) / v.length;
        if (v.u >= 1 || v.u <= 0) {
          v.u = T.MathUtils.clamp(v.u, 0, 1);
          v.dir *= -1;
          v.wait = 2.4 + i * 0.21;
        }
      }
      const trail = region.id === "valley" && (i === 1 || i === 2);
      const z = b + (d - b) * v.u,
        x = trail ? pathX(z) + (i === 1 ? -0.77 : 0.79) : a + (c - a) * v.u;
      p.set(x, region.ground(x, z) + 0.019, z);
      world.resolve(p);
      p.y = region.ground(p.x, p.z) + 0.019;
      const distance = p.distanceTo(pos);
      root.visible = distance < 47 && (!i || dark < 0.93 || i % 2 === 1);
      if (!root.visible) return;
      if (distance < 8 && climate.walkers.length < 3) climate.walkers.push(p);
      const facing = trail
        ? (pathX(z - 0.1) - pathX(z + 0.1)) * (d - b) * 5
        : a - c;
      const dx = p.x - pos.x,
        dz = p.z - pos.z;
      const heading = shooting
        ? Math.atan2(x, z + 49)
        : chatting || !v.length
          ? Math.atan2(dx, dz)
          : Math.atan2(facing * v.dir, (b - d) * v.dir);
      // Step aside when a player walks right up to a stationary tourist.
      if (distance < 0.69 && distance > 0.001) {
        p.x += dx * (0.69 / distance - 1);
        p.z += dz * (0.69 / distance - 1);
        world.resolve(p);
        p.y = region.ground(p.x, p.z) + 0.019;
      }
      const turn = heading - root.rotation.y;
      root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6);
      v.pose(t + i * 0.67, dt, speed);
      v.camera.visible = shooting;
      if (shooting) {
        const skeleton = root.getObjectByName("Hiker").skeleton;
        for (const s of ["L", "R"]) {
          const sign = s === "L" ? -1 : 1;
          skeleton
            .getBoneByName("Arm" + s)
            .rotation.set(0.91, sign * 0.36, sign * 0.06);
          skeleton
            .getBoneByName("Elbow" + s)
            .rotation.set(2.04, 0, -sign * 0.26);
        }
      } else if (v.kind === "host" && distance < 6 && distance > 1.65) {
        const skeleton = root.getObjectByName("Hiker").skeleton;
        skeleton.getBoneByName("ArmR").rotation.z = 1.26;
        skeleton.getBoneByName("ElbowR").rotation.z =
          1.08 + 0.31 * Math.sin(t * 5);
      }
    });
    animals.update(t, dt, pos, climate, world);
    return arrived;
  }
  return { enter, update, nearby, transit };
}
