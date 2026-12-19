import * as T from "three";
import { architecture } from "./architecture.js";
import { nearBuilding, plaza } from "./sites.js";
import { waterfall } from "./waterfall.js";
import {
  height as H,
  shore,
  random,
  trailDist,
  spots,
  nearCreek,
  creek,
  falls,
  bridge,
  bridgeZ,
} from "./world.js";
import { forest, meadow } from "./grove.js";
import * as valley from './world.js';
import {woodlandPlan,leafDrift} from './woodland.js';
import {groundCover} from './undergrowth.js';
import {ridgelines} from './ridgelines.js';
import { pier } from "./pier.js";
import { camp } from "./camp.js";
import { sailboat } from "./sailboat.js";
const { PI, sin, cos, hypot } = Math,
  tau = 2 * PI;
const V = (...p) => new T.Vector3(...p);
export function scenery(scene, assets, climate) {
  const rand = random(7263),
    pick = (a) => a[Math.floor(rand() * a.length)],
    range = (a, b) => a + (b - a) * rand();
  const anim = [],
    obstacles = [],
    batch = new Map(),
    dummy = new T.Object3D();
  const geometries = {
    box: new T.BoxGeometry(),
    rail: new T.BoxGeometry(),
    ball: new T.IcosahedronGeometry(1, 1),
    ...Object.fromEntries(
      assets.rocks.map((rock, i) => ["stone" + i, rock.geometry]),
    ),
  };
  const mat = new T.MeshStandardMaterial({
    flatShading: true,
    roughness: 0.95,
  });
  // Dither only scenery between the camera and the avatar, so trees don't hide the player.
  const focus = V(0, 0, 0),
    showAvatar = { value: true };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.focus = { value: focus };
    shader.uniforms.showAvatar = showAvatar;
    shader.fragmentShader =
      "uniform vec3 focus; uniform bool showAvatar;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
      vec3 ray=(viewMatrix*vec4(focus,1.)).xyz;
      float depth=dot(-vViewPosition,ray)/max(dot(ray,ray),.01);
      if(showAvatar && depth<.93 && depth>=0.){
        float d=length(-vViewPosition-ray*depth);
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(noise>.09+smoothstep(.63,1.33,d))discard;
      }`,
      );
  };
  function place(
    shape,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    rx = 0,
    ry = 0,
    rz = 0,
    shadow = true,
  ) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    const id = shape + Number(shadow);
    if (!batch.has(id)) batch.set(id, { shape, shadow, items: [] });
    batch.get(id).items.push([dummy.matrix.clone(), c]);
  }
  const box = (...a) => place("box", ...a);
  function beam(c, a, b, w, depth = w) {
    const m = V(...a),
      n = V(...b),
      d = n.clone().sub(m),
      p = m.lerp(n, 0.5),
      e = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
        "YXZ",
      );
    place("rail", c, ...p, w, n.distanceTo(p) * 2, depth, e.x, e.y, e.z);
  }
  const trees = [];
  const byStream = (x, z) =>
    nearCreek(x, z, 2.4) ||
    (z < -139 && z > -151 && Math.abs(x - falls.x) < 13);
  function pine(x, z, h, deciduous = false) {
    if (nearBuilding(x, z, 1.1 + h * (deciduous ? 0.4 : 0.25))) return;
    // Decide variations before exclusion so this creek doesn't reseed the forest elsewhere.
    const color = new T.Color(
      pick(
        deciduous
          ? [0xffffbb, 0xc3ffbf, 0xffffe4]
          : [0x9fd6bd, 0x8ccecc, 0xc3e6c0],
      ),
    );
    const a = rand() * tau,
      width = h * range(0.83, 1.14);
    if (byStream(x, z)) return;
    if (h > 3) obstacles.push([x, z, h * 0.03]);
    climate.shade(x, z, h * 0.49);
    trees.push({
      x,
      z,
      h,
      a,
      width,
      oak: !!deciduous,
      color,
    });
  }
  function stone(x, z, s, bank = false) {
    if (nearBuilding(x, z, 1 + s)) return;
    const shape = "stone" + Math.floor(rand() * assets.rocks.length),
      color = pick(["#eeefe6", "#fffdf3", "#e5efff", "#ffffff"]),
      h = s * range(0.5, 0.93),
      angle = rand() * 6;
    if (!bank && byStream(x, z)) return;
    climate.shade(x, z, s * 1.48);
    place(
      shape,
      color,
      x,
      H(x, z) + s * (bank ? -0.07 : 0.14),
      z,
      s,
      h,
      s * 0.9,
      0.12,
      angle,
      0.16,
    );
    if (s > 1) obstacles.push([x, z, s * 0.66]);
  }
  for (let i = 0; i < 2450; i++) {
    const x = range(-208, 208),
      z = range(-222, 148),
      d = shore(x, z);
    if (
      d < 2 ||
      (z > 0 && z < 61 && Math.abs(x) < (61 - z) * 0.52 + 6) ||
      trailDist(x, z) < 4 ||
      spots.some((p) => hypot(p.x - x, p.z - z) < 13)
    )
      continue;
    const h = range(3.2, 10);
    if (rand() < 0.12) stone(x, z, h * 0.32);
    else pine(x, z, h, rand() < 0.14);
  }
  for (const [x, z, h, type] of [
    [-7.7, 42, 10],
    [-10, 39, 8],
    [-6.1, 38, 5.9],
    [-13, 32, 10],
    [-10, 31, 6, 1],
    [-16, 23, 7],
    [-18, 22, 5],
    [-24, 15, 8],
    [-12, 10, 4.5, 1],
    [-8, 7, 6],
    [-6, 9, 4],
    [7.6, 42, 10.7],
    [10, 40, 8],
    [7.2, 36, 5, 1],
    [13, 29, 8],
    [17, 27, 9],
    [16, 21, 6],
    [22, 16, 12],
    [24, 20, 9],
    [26, 12, 8, 1],
    [19, 8, 5],
    [16, 6, 3.5],
    [2, 15, 3.8, 1],
    [-5, 48, 6],
    [9, 51, 8],
  ])
    pine(x, z, h, type);
  for (let i = 0; i < 155; i++) {
    const a = rand() * tau,
      x = 101 * cos(a),
      z = -49 + 53 * sin(a);
    if (Math.abs(x - 8) > 6) stone(x, z, range(0.4, 2.1));
  }
  for (const p of [
    [-4.75, 42, 0.68],
    [-4.22, 42.51, 0.32],
    [3.5, 44, 0.51],
    [5.6, 43.5, 0.71],
    [5.5, 39, 0.5],
    [-7, 32, 1.5],
    [9, 31, 1],
  ])
    stone(...p);
  // Dense stands on the alpine slopes, with gaps at trails and lookouts.
  for (let i = 0; i < 6400; i++) {
    const x = range(-227, 227),
      z = range(-238, 165);
    if (
      H(x, z) < 16 ||
      sin(x * 0.081 + z * 0.11) + cos(z * 0.22 - x * 0.043) < -0.39 ||
      climate.pathAt(x, z) > 0.01 ||
      trailDist(x, z) < 3 ||
      spots.some((p) => hypot(x - p.x, z - p.z) < 11)
    )
      continue;
    pine(x, z, range(3.4, 8.4));
  }
  // Split rail fences following the hillside.
  function fence(line) {
    let last;
    for (const [x, z] of line) {
      const y = H(x, z);
      place(
        "rail",
        "#e9d9c4",
        x,
        y + 0.54,
        z,
        0.21,
        1.35,
        0.2,
        0,
        rand() * 0.18,
      );
      box("#b88147", x, y + 1.22, z, 0.23, 0.08, 0.23);
      if (last)
        for (const h of [0.46, 0.96])
          beam(
            "#fff0cf",
            [x, y + h, z],
            [last[0], last[1] + h, last[2]],
            0.125,
            0.17,
          );
      last = [x, y, z];
    }
  }
  fence(Array.from({ length: 11 }, (_, i) => [-5.6 - 0.34 * i, 45 - i * 2.06]));
  fence([
    [4.1, 46],
    [4.6, 43.5],
    [5.25, 41],
    [5.4, 38.5],
    [5.7, 36],
    [6.2, 33.5],
    [7.2, 31],
    [8.6, 29],
    [10.4, 27.5],
  ]);
  fence([
    [-23, 17],
    [-25, 17.5],
    [-27, 18],
    [-29, 18.6],
  ]);
  fence([
    [-34, 18.7],
    [-36, 18.2],
    [-38, 17.5],
    [-40, 17],
  ]);
  const wood = "#8a512f",
    cream = "#fff1c9";
  function sign(x, z) {
    const y = H(x, z);
    box(wood, x, y + 1.38, z, 0.21, 2.96, 0.22, 0, 0.08, 0.03);
    for (let i = 0; i < 2; i++) {
      const dir = i ? 1 : -1,
        py = y + 2.45 - i * 0.69;
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 144;
      const c = canvas.getContext("2d");
      c.fillStyle = i ? "#96522b" : "#ad632e";
      c.beginPath();
      c.moveTo(0, 72);
      c.lineTo(64, 0);
      c.lineTo(512, 0);
      c.lineTo(512, 144);
      c.lineTo(64, 144);
      c.closePath();
      c.fill();
      c.clip();
      for (let j = 0; j < 44; j++) {
        c.fillStyle = "rgba(255,211,122,.15)";
        c.fillRect(rand() * 512, rand() * 144, rand() * 195, rand() * 6);
      }
      c.lineWidth = 7;
      c.strokeStyle = "#e3a85f";
      c.stroke();
      c.fillStyle = "#fff3c6";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 65px sans-serif";
      c.fillText(i ? "风车牧场" : "湖畔栈桥", 301, 76);
      c.font = "bold 92px sans-serif";
      c.fillText("‹", 95, 64);
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      const board = new T.Mesh(
        new T.PlaneGeometry(2.16, 0.61),
        new T.MeshStandardMaterial({
          map: tex,
          alphaTest: 0.4,
          side: T.DoubleSide,
        }),
      );
      board.position.set(x - 0.21, py, z + 0.13);
      board.rotation.z = dir * 0.044;
      board.castShadow = true;
      scene.add(board);
    }
    for (const dy of [2.47, 1.77])
      place("ball", "#513522", x - 0.64, y + dy, z + 0.15, 0.039, 0.039, 0.025);
  }
  sign(3.85, 40.2);
  pier(scene, assets, mat.onBeforeCompile, obstacles);
  waterfall(scene, assets, climate, mat.onBeforeCompile);
  // Layer scanned crags into the scarp; keep a clear sightline across the pool.
  for (let side of [-1, 1]) {
    for (let i = 0; i < 35; i++) {
      const y = range(5.3, 18.7),
        s = range(1.15, 2.74);
      const x = falls.x + side * (range(2.95, 10.3) + s * 1.05);
      const z = -145.5 + 1.48 * (1 - (y - 6) / 13) + range(-0.48, 0.19);
      if (y > H(x, -147)) continue;
      place(
        "stone" + (i % assets.rocks.length),
        pick(["#d9dbcc", "#adb5ab", "#c9bfa8"]),
        x,
        y,
        z,
        s,
        s * range(0.93, 1.82),
        s * 0.72,
        range(-0.19, 0.19),
        range(-0.42, 0.42),
        range(-0.18, 0.18),
      );
    }
    for (let i = 0; i < 10; i++) {
      const x = falls.x + side * range(6.1, 13),
        z = range(-154, -148);
      pine(x, z, range(4.5, 8.8));
    }
    for (let i = 0; i < 105; i++) {
      const z = range(-143, -103),
        c = creek(z),
        x = c.x + side * (c.width + range(-0.61, 1.85));
      if (Math.abs(z - bridgeZ(x)) < 2.4 || trailDist(x, z) < 1.85) continue;
      stone(x, z, range(0.14, z < -135 ? 1.12 : 0.64), true);
    }
    for (const x of [7, 9.5, 12, 14.5, 17]) {
      const z = bridgeZ(x) + side * 1.47;
      beam(wood, [x, H(x, z) - 0.23, z], [x, bridge.y + 0.96, z], 0.134);
      obstacles.push([x, z, 0.097]);
    }
    for (const dy of [-0.23, 0.47, 0.93])
      beam(
        wood,
        [6.65, bridge.y + dy, bridgeZ(6.65) + side * 1.47],
        [17.35, bridge.y + dy, bridgeZ(17.35) + side * 1.47],
        0.115,
      );
  }
  const habitat={...valley,id:'valley'};
  for(const t of woodlandPlan(habitat,[],trees)){
    if(climate.pathAt(t.x,t.z)>.02||byStream(t.x,t.z))continue;
    trees.push(t);obstacles.push([t.x,t.z,t.h*.026]);climate.shade(t.x,t.z,t.h*.39);
  }
  const cover=groundCover(scene,habitat,climate);
  ridgelines(scene,'valley',assets,climate);
  leafDrift(scene,climate,trees,H);
  anim.push(
    (_,__,pos)=>cover.update(pos),
    forest(scene, assets, climate, mat.onBeforeCompile, trees),
    meadow(scene, assets, climate, mat.onBeforeCompile),
  );
  // Stone lamp bases on the four corners of the clock square.
  for (const side of [-1, 1])
    for (const dz of [-1.8, 6.25])
      obstacles.push([plaza.x + side * 4.19, plaza.z + dz, 0.25]);
  const ready = architecture(scene, mat.onBeforeCompile, climate).then((update) =>
    anim.push(update),
  );
  camp(scene, assets, climate, mat.onBeforeCompile);
  for (let i = 0; i < 10; i++)
    box(wood, 43, H(43, -166) + 0.05, -169 + i * 0.66, 8, 0.25, 0.62);
  const hull = sailboat(mat.onBeforeCompile);
  for (const [x, z, s] of [
    [-14, -21, 1.13],
    [24, -48, 1.4],
    [54, -33, 0.89],
    [-52, -52, 1.3],
    [6, -74, 0.72],
  ]) {
    const boat = hull.clone();
    const angle = 0.78 * sin(x);
    boat.position.set(x, 0, z);
    boat.rotation.y = angle;
    boat.scale.setScalar(s);
    scene.add(boat);
    for (const offset of [-1.46, 0, 1.46])
      obstacles.push([
        x + cos(angle) * offset * s,
        z - sin(angle) * offset * s,
        0.85 * s,
      ]);
    anim.push((t) => {
      boat.position.y = 0.043 * sin(t * 1.84 + x);
      boat.rotation.x = (0.036 + 0.046 * climate.rain.value) * sin(t * 1.3 + z);
    });
  }
  function balloon(x, y, z, s, c) {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(s);
    scene.add(group);
    const profile = [
      [0.62, -3.72],
      [0.75, -3.19],
      [1.65, -2.15],
      [2.48, -0.91],
      [2.79, 0.31],
      [2.63, 1.58],
      [2.08, 2.6],
      [1.12, 3.2],
      [0, 3.42],
    ].map((p) => new T.Vector2(...p));
    for (let i = 0; i < 16; i++) {
      const m = new T.Mesh(
        new T.LatheGeometry(profile, 3, (i * PI) / 8, PI / 8 + 0.001),
        new T.MeshStandardMaterial({
          color: i % 2 ? cream : c,
          side: T.DoubleSide,
        }),
      );
      group.add(m);
    }
    const basket = new T.Mesh(
      new T.BoxGeometry(1.13, 0.9, 1.13),
      new T.MeshStandardMaterial({ color: wood }),
    );
    basket.position.y = -5;
    group.add(basket);
    for (const k of [-1, 1]) {
      const rope = new T.Mesh(
        new T.CylinderGeometry(0.041, 0.041, 1.5),
        new T.MeshBasicMaterial({ color: wood }),
      );
      rope.position.set(k * 0.53, -4.08, 0);
      group.add(rope);
    }
    anim.push((t) => {
      group.position.y = y + sin(t * 0.53 + x) * 0.66;
      group.rotation.y = t * 0.045;
    });
  }
  balloon(26, 25, -34, 1.28, "#f05224");
  balloon(-53, 30, -109, 0.99, "#ff9624");
  balloon(12, H(12, 115) + 11, 115, 2, "#22a4be");
  const rail = new T.MeshStandardMaterial({
    map: assets.wood,
    normalMap: assets.grain,
    roughness: 0.85,
  });
  const uv = geometries.rail.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getY(i), 0.49 + uv.getX(i) * 0.063);
  rail.onBeforeCompile = mat.onBeforeCompile;
  for (const { shape, shadow, items } of batch.values()) {
    const material =
      shape === "rail"
        ? rail
        : shape.startsWith("stone")
          ? assets.rocks[Number(shape.slice(5))].material
          : mat;
    material.onBeforeCompile = mat.onBeforeCompile;
    const mesh = new T.InstancedMesh(geometries[shape], material, items.length);
    items.forEach(([matrix, col], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(col));
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  batch.clear();
  return {
    obstacles,
    ready,
    update: (t, pos, hours, visible) => {
      showAvatar.value = visible;
      focus.copy(pos);
      focus.y += 0.94;
      anim.forEach((f) => f(t, hours, pos));
    },
  };
}
