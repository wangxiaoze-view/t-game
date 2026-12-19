import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { locomotion } from "../locomotion.js";
import { fleet, marinas } from "./drive.js";
import { bike, car } from "./road.js";
import { yacht } from "./yacht.js";
import { balloon, plane } from "./air.js";
import { finishes } from "./workshop.js";

const builders = { bike, car, yacht, plane, balloon };
const $ = (s) => document.querySelector(s);
function rider(hero) {
  const root = clone(hero.root),
    pose = locomotion(root),
    skeleton = root.getObjectByName("Hiker").skeleton;
  const bone = (name) => skeleton.getBoneByName(name);
  root.rotation.set(0, 0, 0);
  function mount(id) {
    root.position.set(
      0,
      id === "bike" ? 0.151 : id === "yacht" ? 0.695 : 0.069,
      id === "bike" ? 0.285 : id === "yacht" ? 0.581 : 0,
    );
    pose(0, 1, 0);
    if (id === "yacht")
      for (const s of ["L", "R"]) {
        bone("Arm" + s).rotation.x = 0.68;
        bone("Elbow" + s).rotation.x = 0.83;
      }
    if (id !== "bike") return;
    bone("Chest").rotation.x = -0.523;
    bone("Head").rotation.x = 0.48;
    for (const s of ["L", "R"]) {
      bone("Arm" + s).rotation.x = 0.979;
      bone("Elbow" + s).rotation.x = 0.29;
    }
  }
  function pedal(d) {
    // Two-link leg solution tracks each moving pedal rather than playing a walk cycle.
    for (const s of ["L", "R"]) {
      const a = -d.travel / 1.03 + (s === "L" ? Math.PI : 0),
        dy = 1.084 - (0.295 + 0.166 * Math.cos(a) + 0.103),
        dz = 0.285 - (0.116 + 0.166 * Math.sin(a) + 0.055);
      const bend = Math.acos(Math.min(1, Math.hypot(dy, dz) / 0.837));
      const angle = Math.atan2(dz, dy) + bend;
      bone("Thigh" + s).rotation.x = angle;
      bone("Knee" + s).rotation.x = -2 * bend;
      bone("Foot" + s).rotation.x = 2 * bend - angle;
    }
  }
  return { root, mount, pedal };
}
function showroom() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true }),
    canvas = renderer.domElement,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.025, 160);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const key = new T.DirectionalLight(0xffeed8, 3.1),
    rim = new T.DirectionalLight(0xc3e8ff, 3.8);
  key.position.set(6, 8, -5);
  rim.position.set(-5, 4, 7);
  scene.add(key, rim, new T.HemisphereLight(0xe4f8ff, 0xcdb99e, 1.69));
  const shade = new T.Mesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.025,.076,.104,.65*pow(1.-min(1.,dot(p,p)),2.));}`,
    }),
  );
  shade.rotateX(-Math.PI * 0.5);
  scene.add(shade);
  let angle, elevation, zoom, drag, model, center, size;
  function draw() {
    if (!model || !canvas.isConnected) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const extent = Math.max(
      size.y * 1.24,
      size.z * 0.61,
      size.x * 0.425,
      (Math.hypot(size.x, size.z) * 1.21) / camera.aspect,
    );
    const r = extent * 1.92 * zoom;
    camera.position.set(
      Math.sin(angle) * Math.cos(elevation) * r,
      center.y + r * Math.sin(elevation),
      center.z + Math.cos(angle) * Math.cos(elevation) * r,
    );
    camera.lookAt(center);
    renderer.render(scene, camera);
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    angle += (e.clientX - drag.x) * 0.012;
    elevation = T.MathUtils.clamp(
      elevation + (e.clientY - drag.y) * 0.009,
      -0.11,
      1.4,
    );
    drag = { x: e.clientX, y: e.clientY };
    draw();
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.001, 0.42, 1.5);
    draw();
  };
  new ResizeObserver(draw).observe(canvas);
  function show(root, id) {
    if (model) model.removeFromParent();
    model = root;
    scene.add(root);
    root.visible = true;
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    const box = new T.Box3();
    root.updateMatrixWorld(true);
    root.traverseVisible((o) => {
      if (o.isMesh) box.union(new T.Box3().setFromObject(o, true));
    });
    size = box.getSize(new T.Vector3());
    center = box.getCenter(new T.Vector3());
    angle = id === "bike" ? 1.83 : id === "plane" ? 2.51 : 2.28;
    elevation = id === "balloon" ? 0.08 : id === "yacht" ? 0.308 : 0.235;
    zoom = 1;
    if (id === "car") center.y -= size.y * 0.085;
    if (id === "yacht") {
      center.y -= size.y * 0.22;
      zoom = 1.08;
    }
    shade.scale.set(size.x * 1.98, size.z * 1.5, 1);
    shade.position.set(0, box.min.y - 0.015, center.z);
    draw();
  }
  return {
    canvas,
    show,
    clear() {
      model?.removeFromParent();
      model = null;
    },
  };
}
export function garage(scene, hero, sky) {
  const studio = showroom(),
    mats = finishes(sky),
    cache = new Map(),
    pilot = rider(hero);
  const autoMats = { ...mats, tail: mats.tail.clone() };
  const headlights = new T.SpotLight(0xffedcf, 0, 25, 0.53, 0.62, 1.5);
  headlights.position.set(0, 0.73, -2.12);
  headlights.target.position.set(0, 0.14, -11);
  let selected = "car",
    generation = 0,
    active;
  function open(modal, region, begin) {
    const buttons = Object.entries(fleet)
      .map(
        ([id, s]) =>
          `<button data-model="${id}"><i data-lucide="${s.icon}"></i>${s.name}</button>`,
      )
      .join("");
    modal(
      "旅行车库",
      `<div class="modelTabs">${buttons}</div><div id="turntable"><span>拖动旋转 · 滚轮缩放</span></div><div class="modelSpec"><div><b></b><small></small></div><strong></strong></div><div class="driveStart"><span></span><button class="primary" id="depart">开始驾驶</button></div>`,
      "garage",
    );
    $("#turntable").prepend(studio.canvas);
    const touch = matchMedia("(pointer:coarse)").matches;
    if (touch) $("#turntable span").textContent = "拖动旋转";
    const depart = $("#depart"),
      status = $(".driveStart span");
    async function select(id) {
      const ticket = ++generation;
      selected = id;
      const spec = fleet[id],
        available = id !== "yacht" || marinas[region.id];
      for (const b of document.querySelectorAll("[data-model]"))
        b.setAttribute("aria-pressed", b.dataset.model === id);
      $(".modelSpec b").textContent = spec.title;
      $(".modelSpec small").textContent = spec.detail;
      $(".modelSpec strong").textContent =
        Math.round(spec.speed * 3.6) + " km/h";
      depart.disabled = true;
      status.textContent = "正在准备载具…";
      studio.clear();
      try {
        if (!cache.has(id)) {
          const root = new T.Group();
          cache.set(
            id,
            Promise.resolve(
              builders[id](root, id === "car" ? autoMats : mats),
            ).then((animate) => ({ root, animate })),
          );
        }
        const model = await cache.get(id);
        if (ticket !== generation) return;
        model.animate({ travel: 0, steer: 0, speed: 0, pitch: 0, climb: 0 }, 0);
        studio.show(model.root, id);
        depart.disabled = !available;
        status.textContent = !available
          ? "可在晴湾湖谷、珊瑚浅湾、星港都会出航"
          : id === "yacht"
            ? "从本区水域出航 · F 靠岸"
            : spec.flying
              ? "空中出发 · Q 升高 / E 降低 · F 着陆"
              : "就近出发 · 空格刹车 · F 下车";
        if (touch && available)
          status.textContent = spec.flying
            ? "摇杆转向调速 · 右侧按钮升降"
            : id === "yacht"
              ? "摇杆驾驶 · 在岸边点靠岸"
              : "摇杆驾驶 · 按住刹车减速";
        depart.onclick = () => begin(id, model);
      } catch (error) {
        cache.delete(id);
        console.error(error);
        status.textContent = "模型加载失败，请重新选择";
      }
    }
    for (const b of document.querySelectorAll("[data-model]"))
      b.onclick = () => select(b.dataset.model);
    $("#panel").addEventListener(
      "close",
      () => {
        generation++;
        studio.clear();
      },
      { once: true },
    );
    select(selected);
  }
  function mount(d, model) {
    studio.clear();
    active = model;
    scene.add(model.root);
    if (d.id === "car") model.root.add(headlights, headlights.target);
    if (["bike", "yacht", "balloon"].includes(d.id)) {
      pilot.mount(d.id);
      model.root.add(pilot.root);
    }
  }
  function update(d, t, night) {
    if (d.id === "car") headlights.intensity = night * 145;
    const boat = d.id === "yacht";
    active.root.position.set(
      d.x,
      d.y + (boat ? 0.039 * Math.sin(t * 2) : 0),
      d.z,
    );
    active.root.rotation.set(
      d.pitch,
      d.yaw,
      d.roll + (boat ? 0.027 * Math.sin(t * 1.7) : 0),
      "YXZ",
    );
    active.animate(d, t);
    if (d.id === "bike") pilot.pedal(d);
  }
  function unmount() {
    headlights.removeFromParent();
    headlights.target.removeFromParent();
    pilot.root.removeFromParent();
    active.root.removeFromParent();
    active = null;
  }
  return {
    open,
    mount,
    update,
    unmount,
    show(visible) {
      active.root.visible = visible;
    },
  };
}
