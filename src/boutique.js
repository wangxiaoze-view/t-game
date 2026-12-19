import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { tours } from "./journey.js";
import { locomotion } from "./locomotion.js";
import merchant from "./nature/merchant.glb?url";
import { makeGift, placeSetting } from "./souvenirs.js";
import croissant from "./regions/art/croissant.glb?url";
import carrot_cake from "./regions/art/carrot_cake.glb?url";
import food_apple_01 from "./regions/art/food_apple_01.glb?url";
import food_lychee_01 from "./regions/art/food_lychee_01.glb?url";
import food_pomegranate_01 from "./regions/art/food_pomegranate_01.glb?url";
import food_kiwi_01 from "./regions/art/food_kiwi_01.glb?url";
import bed from "./regions/art/GothicBed_01.glb?url";
import luggage from "./regions/art/vintage_suitcase.glb?url";
import clock from "./regions/art/mantel_clock_01.glb?url";
import lamp from "./regions/art/vintage_oil_lamp.glb?url";

const urls = {
  merchant,
  croissant,
  carrot_cake,
  food_apple_01,
  food_lychee_01,
  food_pomegranate_01,
  food_kiwi_01,
  bed,
  luggage,
  clock,
  lamp,
};
const library = new Map(),
  loader = new GLTFLoader();
// Bounded, shared asset library. Room instances only borrow geometry and textures.
function model(name) {
  if (!library.has(name))
    library.set(
      name,
      loader
        .loadAsync(urls[name])
        .then(({ scene }) => {
          scene.traverse((o) => {
            if (o.isMesh) o.castShadow = o.receiveShadow = true;
          });
          return scene;
        })
        .catch((err) => {
          library.delete(name);
          throw err;
        }),
    );
  return library.get(name);
}
function place(group, obj, x, y, z, s = 1, yaw = 0) {
  const copy = obj.clone();
  copy.position.set(x, y, z);
  copy.scale.setScalar(s);
  copy.rotation.y = yaw;
  group.add(copy);
  return copy;
}
async function dish(id) {
  const food = await model(tours[id].model),
    root = placeSetting(id);
  if (id === "town") {
    for (let i = 0; i < 7; i++)
      place(
        root,
        food,
        0.064 * Math.sin((i * 6.28) / 7),
        0.009,
        0.064 * Math.cos((i * 6.28) / 7),
        1.13,
        i,
      );
    for (let i = 0; i < 3; i++)
      place(
        root,
        food,
        0.027 * Math.sin(i * 2.09),
        0.016,
        0.027 * Math.cos(i * 2.09),
        1.12,
        i,
      );
  } else if (id === "island" || id === "city") {
    const r = id === "city" ? 0.052 : 0.041;
    for (let i = 0; i < 3; i++)
      place(
        root,
        food,
        r * Math.sin(i * 2.09),
        0.01,
        r * Math.cos(i * 2.09),
        1,
        i,
      );
  } else place(root, food, 0, 0.009, 0, 1, -0.23);
  return root;
}
function item(id, type, wood) {
  if (type === "stay") return model("bed");
  const key = id + type;
  if (!library.has(key))
    library.set(
      key,
      type === "gift"
        ? Promise.resolve(makeGift(id, wood))
        : dish(id).catch((err) => {
            library.delete(key);
            throw err;
          }),
    );
  return library.get(key);
}
// Only one interior is active. Reparent the single animated skeleton on entry.
let activeRoom, pose;
function greet(room, id, actor, fabric) {
  if (activeRoom !== room) return;
  if (!pose) {
    pose = locomotion(actor);
    const cloth = actor.getObjectByName("Hiker").material;
    cloth.onBeforeCompile = (shader) => {
      shader.uniforms.apron = { value: cloth.userData.tint };
      shader.vertexShader =
        "uniform vec3 apron;\n" +
        shader.vertexShader.replace(
          "#include <color_vertex>",
          `#include <color_vertex>
      if(color.g>color.r*3. && color.b>color.r*2.) vColor.rgb=apron*(color.g*8.);`,
        );
    };
    cloth.userData.tint = new T.Color();
    cloth.side = T.DoubleSide;
    const weave = fabric.clone();
    weave.repeat.setScalar(2.3);
    cloth.map = cloth.bumpMap = weave;
    cloth.bumpScale = 0.00055;
    cloth.color.setScalar(1.16);
  }
  actor.getObjectByName("Hiker").material.userData.tint.set(
    {
      valley: 0x205247,
      island: 0x156777,
      town: 0x396051,
      snow: 0x823722,
      desert: 0x295882,
      city: 0x213442,
    }[id],
  );
  room.actor = actor;
  room.scene.add(actor);
  actor.position.set(-1.97, 0.014, 0.35);
  const bones = actor.getObjectByName("Hiker").skeleton;
  room.greet = (t) => {
    const p = room.position,
      a = Math.atan2(p.x + 1.97, p.z - 0.35);
    actor.rotation.y = Math.PI + T.MathUtils.clamp(a, -0.55, 0.55);
    pose(t, 0.016, 0);
    const head = bones.getBoneByName("Head");
    head.rotation.y += T.MathUtils.clamp(a * 0.4, -0.48, 0.48);
    head.rotation.x = 0.06 * Math.sin(2.1 * t);
    const wave = Math.pow(Math.max(0, Math.cos(t * 0.76)), 5);
    bones.getBoneByName("ArmR").rotation.z += 1.3 * wave;
    bones.getBoneByName("ElbowR").rotation.z =
      wave * (1.18 + 0.27 * Math.sin(8 * t));
  };
}
// Soft contact beneath small props, independent of the outdoor sun's shadow map.
const footprint = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 p; void main(){gl_FragColor=vec4(.08,.04,.02,.55*(1.-smoothstep(.04,1.,dot(p,p))));}`,
  }),
);
function shadow(group, x, y, z, w, d) {
  const mesh = footprint.clone();
  mesh.position.set(x, y + 0.002, z);
  mesh.scale.set(w, d, 1);
  mesh.rotation.x = -Math.PI * 0.5;
  group.add(mesh);
}
export function dressRoom(room, id, wood, fabric) {
  activeRoom = room;
  room.dismiss = () => {
    if (activeRoom === room) activeRoom = null;
    room.actor?.removeFromParent();
    room.greet = room.actor = null;
  };
  model("merchant")
    .then((actor) => greet(room, id, actor, fabric))
    .catch(console.warn);
  if (room.display) return;
  const display = (room.display = new T.Group());
  room.scene.add(display);
  shadow(display, -1.97, 0.024, 0.35, 0.72, 0.49);
  shadow(display, -1.79, 0.94, 1.16, 0.41, 0.409);
  shadow(display, -1.615, 0.94, 0.977, 0.149, 0.153);
  shadow(display, -2.23, 0.94, 1.2, 0.244, 0.145);
  shadow(display, -2.28, 0.94, 0.94, 0.162, 0.151);
  const request = (promise, add) =>
    promise
      .then((obj) => {
        if (display.parent) add(obj);
      })
      .catch((e) => console.warn("室内陈设加载失败", e));
  if (room.lodge && room.simpleBed) {
    request(model("bed"), (obj) => {
      const b = place(
        display,
        obj,
        2.77,
        0,
        id === "valley" ? -1.58 : -1.39,
        1.28,
      );
      b.scale.z = id === "valley" ? 1.49 : 1.65;
      room.simpleBed.visible = false;
    });
    request(model("luggage"), (obj) =>
      place(display, obj, 2.81, 0, id === "valley" ? 0.21 : 0.62, 0.76),
    );
    if (id !== "island")
      request(model("clock"), (obj) =>
        place(
          display,
          obj,
          id === "valley" ? -3 : -2.85,
          id === "valley" ? 1.426 : 1.385,
          -2.62,
          1.31,
        ),
      );
  }
  request(item(id, "meal", wood), (obj) =>
    place(display, obj, -1.79, 0.94, 1.16, 1.26, 0.24),
  );
  request(item(id, "gift", wood), (obj) =>
    place(display, obj, -2.23, 0.94, 1.2, 1.72, 0.4),
  );
  request(model("lamp"), (obj) => place(display, obj, -2.28, 0.94, 0.94, 0.56));
  const light = new T.PointLight(0xffe2b5, 1.15, 3);
  light.position.set(-1.38, 1.93, 1.52);
  display.add(light);
}

// The transparent turntable is lazy and only renders on interaction. Keep it
// independent of the outdoor post-processing pipeline and camera zoom.
let studio;
function turntable() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 2, 0.1, 30),
    pivot = new T.Group();
  const room = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.62;
  const sun = new T.DirectionalLight(0xffefd8, 2.5);
  sun.position.set(-3, 6, 3);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -1.8,
    right: 1.8,
    top: 1.8,
    bottom: -1.8,
    near: 0.2,
    far: 14,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.004;
  sun.shadow.radius = 3;
  const ground = new T.Mesh(
    new T.PlaneGeometry(20, 20),
    new T.ShadowMaterial({ opacity: 0.27 }),
  );
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = true;
  const edge = new T.DirectionalLight(0xffe6c6, 2.1);
  edge.position.set(1, 2, -3);
  scene.add(pivot, sun, edge, ground);
  const canvas = renderer.domElement;
  let elevation = 0,
    zoom = 1;
  function draw() {
    const r = 4.9 / zoom;
    camera.position.set(0, Math.sin(elevation) * r, Math.cos(elevation) * r);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    pivot.rotation.y += e.movementX * 0.014;
    elevation = T.MathUtils.clamp(elevation + e.movementY * 0.01, 0.04, 1.45);
    draw();
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = T.MathUtils.clamp(zoom - e.deltaY * 0.001, 0.82, 1.7);
    draw();
  };
  return (host, source, type, id) => {
    const root = source.clone(),
      bounds = new T.Box3().setFromObject(root),
      size = bounds.getSize(new T.Vector3());
    const scale = 1.87 / Math.max(size.x, size.y, size.z);
    root.position
      .copy(bounds.getCenter(new T.Vector3()))
      .multiplyScalar(-scale);
    root.scale.setScalar(scale);
    pivot.clear();
    pivot.add(root);
    pivot.rotation.y = type === "stay" ? -0.57 : -0.26;
    ground.position.y = -size.y * scale * 0.5 - 0.001;
    elevation =
      type === "meal"
        ? 0.67
        : type === "stay"
          ? 0.39
          : ["town", "desert"].includes(id)
            ? 0.46
            : 0.18;
    zoom = type === "meal" ? 1.54 : type === "stay" ? 0.88 : 1;
    host.replaceChildren(canvas);
    const w = host.clientWidth,
      h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (type === "meal") zoom = Math.min(zoom, camera.aspect * 0.94);
    camera.updateProjectionMatrix();
    draw();
  };
}
export async function preview(host, id, type, wood) {
  try {
    const source = await item(id, type, wood);
    if (!host.isConnected || !host.clientWidth) return;
    studio ??= turntable();
    studio(host, source, type, id);
  } catch (err) {
    host.textContent = "暂时无法显示模型";
    console.warn(err);
  }
}
