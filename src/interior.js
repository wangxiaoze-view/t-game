import * as T from "three";
import { kit } from "./regions/kit.js";
import { counter } from "./counter.js";
import { furnishLibrary } from "./regions/reading-room.js";
import { cabinFinishes, hearth } from "./regions/hearth.js";
import { sites } from "./sites.js";
import { clamp } from "./world.js";

export const entrances = sites
  .filter((s) => ["Chalet", "Cottage"].includes(s.type))
  .map((s) => ({
    x: s.x + (s.d + 1.05) * s.sin,
    z: s.z + (s.d + 1.05) * s.cos,
    yaw: s.yaw,
    name: s.type === "Chalet" ? "杉木旅舍" : "湖畔茶屋",
    lodge: s.type === "Chalet",
    kind: "door",
  }));

// Instanced exteriors stay in the world. Both walkable room types use a local,
// first-person scene: travel saves always retain the last outdoor position.
let windowView;
export function interior(assets, lodge) {
  if (!windowView && typeof document !== "undefined") {
    windowView = new T.TextureLoader().load("/postcards/valley.webp");
    windowView.colorSpace = T.SRGBColorSpace;
  }
  const scene = new T.Scene(),
    k = kit(true),
    { box, ball, post, beam } = k;
  const wood = 0xcd895c,
    cream = 0xffe4ad,
    ink = 0x412a26,
    gold = 0xffba4c,
    green = 0x2c6862;
  const mats = {
    ...cabinFinishes(assets),
    glow: new T.MeshBasicMaterial({ vertexColors: true }),
    view: new T.MeshBasicMaterial({ map: windowView ?? assets.alpine }),
  };
  const blocks = [];
  const footprint = (x, z, w, d) =>
    blocks.push({ x, z, w: w * 0.5 + 0.24, d: d * 0.5 + 0.24 });
  box(0, -0.09, 0, 8.6, 0.18, 7.4, 0xffd5b7, "wood");
  box(0, 3.56, 0, 8.6, 0.18, 7.4, 0xd6a584, "wood");
  for (const s of [-1, 1]) {
    box(s * 4.26, 1.75, 0, 0.16, 3.6, 7.4, cream);
    box(0, 1.75, s * 3.66, 8.6, 3.6, 0.16, cream);
    box(0, 0.43, s * 3.53, 8.4, 0.86, 0.13, wood, "wood");
    box(s * 4.12, 0.43, 0, 0.13, 0.86, 7.1, wood, "wood");
    for (let j = -2; j <= 2; j++)
      box(s * 4.05, 1.73, j * 1.55, 0.22, 3.5, 0.19, ink, "wood");
    box(s * 0.65, 1.37, 3.43, 0.13, 2.74, 0.21, ink);
  }
  box(0, 1.32, 3.47, 1.29, 2.64, 0.12, wood, "wood");
  ball(0.42, 1.16, 3.35, 0.078, 0.078, 0.078, gold);
  for (let j = -2; j <= 2; j++)
    box(0, 3.31, j * 1.55, 8.4, 0.26, 0.22, ink, "wood");
  // Inset mountain panorama behind the window bars.
  const pane = new T.Mesh(new T.PlaneGeometry(3.53, 1.72), mats.view);
  const uv = pane.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.214 + 0.41 * uv.getX(i), 0.435 + 0.55 * uv.getY(i));
  pane.position.set(0, 1.86, -3.44);
  scene.add(pane);
  for (let i = -2; i <= 2; i++)
    box(i * 0.87, 1.86, -3.38, 0.077, 1.86, 0.1, ink);
  for (let i = -1; i <= 1; i++)
    box(0, 1.86 + i * 0.87, -3.36, 3.63, 0.082, 0.16, ink);
  box(0, 0.95, -3.29, 3.81, 0.1, 0.43, wood, "wood");
  mats.cloth.side = T.DoubleSide;
  hearth(k);
  // Reading nook, woven rug and pendant lights.
  footprint(-3.63, 0, 0.81, 3.6);
  const fallback = kit(true);
  for (let i = 0; i < 5; i++) {
    fallback.box(-3.65, 0.36 + i * 0.52, 0, 0.87, 0.079, 3.6, ink, "wood");
    if (i === 4) break;
    for (let j = 0; j < 22; j++) {
      const h = 0.27 + 0.123 * Math.cos(7 * i + 5 * j);
      fallback.box(
        -3.63,
        0.402 + i * 0.52 + h / 2,
        -1.59 + j * 0.151,
        0.41,
        h,
        0.131,
        [0xb74726, green, cream, 0x38476d, gold][(j + 3 * i) % 5],
      );
    }
  }
  for (const z of [-1.8, 1.8])
    fallback.box(-3.65, 1.32, z, 0.87, 2.65, 0.083, wood, "wood");
  box(0, 0.009, 0, 3.6, 0.017, 4.24, ink, "cloth");
  const lights = [];
  for (const x of [-2.63, 2.63]) {
    post(x, 2.99, 0.1, 0.023, 0.91, ink);
    post(x, 2.5, 0.1, 0.327, 0.46, cream, 0.52, 18, "glow");
    const lamp = new T.PointLight(0xffc47e, 7, 8);
    lamp.position.set(x, 2.18, 0.1);
    lights.push(lamp);
    scene.add(lamp);
  }
  function table(x, z) {
    footprint(x, z, 1.42, 1.16);
    box(x, 0.77, z, 1.42, 0.096, 1.16, wood, "wood");
    for (const dx of [-0.57, 0.57])
      for (const dz of [-0.46, 0.46])
        box(x + dx, 0.38, z + dz, 0.1, 0.76, 0.1, ink);
    for (const dx of [-0.39, 0.39]) {
      post(x + dx, 0.879, z, 0.077, 0.14, cream);
      post(x + dx, 0.951, z, 0.068, 0.006, 0x6c3719);
    }
    ball(x, 0.976, z - 0.14, 0.177, 0.164, 0.177, green);
    beam([x, 0.99, z - 0.14], [x - 0.213, 1.12, z - 0.14], 0.046, green);
    post(x, 1.15, z - 0.14, 0.064, 0.035, gold);
  }
  table(-0.31, -2.37);
  counter(k, footprint, wood, green);
  let simpleBed;
  if (lodge) {
    const bed = kit(true),
      { box, ball } = bed;
    footprint(2.81, 0.21, 1.27, 0.32);
    footprint(2.79, -1.58, 1.93, 3.09);
    box(2.79, 0.26, -1.58, 1.93, 0.51, 3.09, wood, "wood");
    box(2.79, 0.56, -1.58, 1.91, 0.23, 3.06, 0xfff8ea);
    box(2.79, 0.69, -1.12, 1.95, 0.189, 2.21, green);
    box(2.79, 0.8, -1.96, 1.95, 0.043, 0.19, cream);
    for (const x of [2.35, 3.22])
      ball(x, 0.77, -2.67, 0.408, 0.146, 0.31, cream);
    simpleBed = bed.finish(mats);
    scene.add(simpleBed);
  } else {
    table(2.69, -1.35);
    table(2.69, 1.41);
    for (const z of [-2.39, -0.39, 0.45, 2.46]) {
      footprint(2.69, z, 0.62, 0.62);
      fallback.post(2.69, 0.42, z, 0.32, 0.121, wood);
      fallback.post(2.69, 0.22, z, 0.115, 0.4, ink);
    }
  }
  footprint(-0.32, -1.36, 0.57, 0.59);
  fallback.post(-0.32, 0.42, -1.36, 0.31, 0.12, wood);
  fallback.post(-0.32, 0.22, -1.36, 0.119, 0.4, ink);
  const proxy = fallback.finish(mats);
  scene.add(proxy);
  if (typeof document !== "undefined")
    furnishLibrary(scene, proxy, lodge).catch((error) =>
      console.warn("保留基础阅读区", error),
    );
  // Fireplace with a flickering point light, framed artwork above the mantel.
  footprint(-3, -2.94, 1.71, 0.96);
  box(-3, 1.65, -3.12, 1.57, 3.3, 0.85, 0xcbad95, "stone");
  box(-3, 0.56, -2.67, 1.17, 1.12, 0.085, 0x271b19);
  box(-3, 1.35, -3, 1.8, 0.15, 1.12, ink, "wood");
  for (const s of [-1, 1])
    beam(
      [-3.48, 0.12, -2.52 + s * 0.06],
      [-2.53, 0.19, -2.52 - s * 0.06],
      0.094,
      0x602d16,
    );
  const flames = [];
  for (let i = 0; i < 11; i++) {
    const flame = new T.Mesh(
      new T.ConeGeometry(0.082, 0.43, 8),
      new T.MeshBasicMaterial({ color: i % 2 ? 0xffc256 : 0xf04a14 }),
    );
    flame.position.set(
      -3.41 + 0.079 * i,
      0.29,
      -2.55 + 0.085 * Math.sin(i * 4),
    );
    flames.push(flame);
    scene.add(flame);
  }
  box(-3, 2.24, -2.64, 1.18, 0.82, 0.071, ink);
  box(-3, 2.24, -2.59, 1.08, 0.73, 0.034, green);
  ball(-2.78, 2.38, -2.55, 0.11, 0.11, 0.025, cream);
  for (let j = 0; j < 3; j++)
    box(
      -3.28 + j * 0.32,
      2.14,
      -2.563 + 0.032 * j,
      0.36,
      0.36,
      0.016,
      j % 2 ? cream : gold,
      undefined,
      0,
      0,
      0.78,
    );
  const fire = new T.PointLight(0xff742e, 3, 4);
  fire.position.set(-3, 0.68, -2.27);
  scene.add(fire);
  const fill = new T.HemisphereLight(0xfff1de, 0xeba479, 1.28);
  scene.add(fill, k.finish(mats));
  const position = new T.Vector3();
  function move(x, z) {
    x = clamp(x, -3.72, 3.72);
    z = clamp(z, -3.16, 3.16);
    for (const b of blocks) {
      const dx = x - b.x,
        dz = z - b.z,
        ox = b.w - Math.abs(dx),
        oz = b.d - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) x += dx < 0 ? -ox : ox;
        else z += dz < 0 ? -oz : oz;
      }
    }
    position.set(x, 1.58, z);
  }
  function update(camera, yaw, pitch, t, night) {
    camera.position.copy(position);
    camera.rotation.set(-pitch, yaw, 0, "YXZ");
    camera.updateMatrixWorld();
    fill.intensity = 1.42 - night * 0.89;
    fire.intensity = 2.9 + 0.32 * Math.sin(t * 13) + 0.25 * Math.cos(t * 19);
    mats.view.color.setRGB(
      1 - night * 0.93,
      1 - night * 0.87,
      1 - night * 0.72,
    );
    flames.forEach((flame, i) => {
      flame.scale.y =
        0.65 + 0.31 * Math.sin(t * 11 + i * 3) + 0.19 * Math.cos(t * 7 + i * 4);
      flame.position.y = 0.224 + 0.15 * flame.scale.y;
      flame.rotation.z = 0.21 * Math.sin(t * 7 + i);
    });
    for (const l of lights) l.intensity = 4.9 + night * 2.5;
  }
  return { move, update, scene, position, lodge, simpleBed };
}
