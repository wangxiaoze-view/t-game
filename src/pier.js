import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { random, height } from "./world.js";

export function pier(scene, assets, fade, obstacles) {
  const rand = random(722);
  const wood = new T.MeshStandardMaterial({
    map: assets.wood,
    normalMap: assets.grain,
    normalScale: new T.Vector2(0.54, 0.54),
    vertexColors: true,
    roughness: 0.84,
  });
  const steel = new T.MeshStandardMaterial({
    color: 0x594437,
    metalness: 0.36,
    roughness: 0.58,
  });
  const rope = new T.MeshStandardMaterial({ color: 0xc99e66, roughness: 1 });
  const pieces = new Map([
    [wood, []],
    [steel, []],
    [rope, []],
  ]);
  function add(g, m, x, y, z) {
    pieces.get(m).push(g.translate(x, y, z));
  }
  function timber(x, y, z, w, h, d, shade = 1) {
    const g = new RoundedBoxGeometry(w, h, d, 1, 0.018),
      { position, uv } = g.attributes;
    const colors = [],
      offset = rand(),
      row = (0.5 + Math.floor(rand() * 12)) / 12;
    for (let i = 0; i < position.count; i++) {
      const a = position.getX(i),
        b = position.getY(i),
        c = position.getZ(i);
      // Use one strip of the sawn timber texture per plank, grain along the long axis.
      if (w > d && w > h) uv.setXY(i, offset + a * 0.25, row + (c + b) * 0.14);
      else if (h > d) uv.setXY(i, offset + b * 0.25, row + (a + c) * 0.14);
      else uv.setXY(i, offset + c * 0.25, row + (a + b) * 0.14);
      const k = shade * (1 - 0.45 * Math.max(0, -b / h + 0.22));
      colors.push(k, k * 0.96, k * 0.87);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    add(g, wood, x, y, z);
  }
  for (let i = 0; i < 56; i++) {
    const z = 5.875 - i * 0.25;
    timber(8, 0.51, z, 3.8 + rand() * 0.036, 0.12, 0.241, 0.91 + rand() * 0.28);
    for (const x of [6.6, 9.4])
      add(new T.CylinderGeometry(0.018, 0.018, 0.01, 8), steel, x, 0.571, z);
  }
  for (const x of [6.6, 8, 9.4]) timber(x, 0.315, -1, 0.21, 0.26, 14);
  for (const x of [6.26, 9.74]) {
    for (let i = 0; i < 6; i++) {
      const z = 5.55 - i * 2.62,
        base = Math.min(-0.35, height(x, z) - 0.28);
      timber(x, (base + 1.45) / 2, z, 0.205, 1.45 - base, 0.205, 0.74);
      obstacles.push([x, z, 0.122]);
      // Stop a running player crossing the side ropes; keep both ends open.
      if (i < 5)
        for (let j = 1; j < 9; j++)
          obstacles.push([x, z - (j * 2.62) / 9, 0.1]);
      for (const y of [0.67, 1.37])
        add(new T.BoxGeometry(0.216, 0.052, 0.216), steel, x, y, z);
      for (let j = 0; j < 4; j++)
        add(
          new T.TorusGeometry(0.147, 0.021, 6, 18).rotateX(Math.PI / 2 + 0.035),
          rope,
          x,
          1.24 - j * 0.037,
          z,
        );
      if (i === 5) continue;
      const line = new T.QuadraticBezierCurve3(
        new T.Vector3(x, 1.19, z),
        new T.Vector3(x, 0.75, z - 1.31),
        new T.Vector3(x, 1.19, z - 2.62),
      );
      add(new T.TubeGeometry(line, 14, 0.025, 7, false), rope, 0, 0, 0);
    }
  }
  for (const [material, list] of pieces) {
    material.onBeforeCompile = fade;
    const mesh = new T.Mesh(mergeGeometries(list), material);
    mesh.receiveShadow = mesh.castShadow = true;
    scene.add(mesh);
  }
}
