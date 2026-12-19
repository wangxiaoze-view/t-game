// Offline geometry stage for tools/detail_assets.py. No network or browser DOM.
import * as T from "three";
import { readFile, writeFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { MeshoptSimplifier } from "three/addons/libs/meshopt_simplifier.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const [, , dir, limit, subset] = process.argv;
const src = JSON.parse(await readFile(dir + "/scene.gltf", "utf8"));
const raw = await readFile(dir + "/" + src.buffers[0].uri);
src.buffers[0].uri =
  "data:application/octet-stream;base64," + raw.toString("base64");
src.materials = src.materials.map((_, i) => ({ name: `material${i}` }));
globalThis.ProgressEvent = class {};
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const { scene } = await new GLTFLoader().parseAsync(JSON.stringify(src), "");
scene.updateMatrixWorld(true);
const slots = new Map();
let faces = 0;
for (const child of scene.children.slice(0, Number(subset) || undefined)) {
  child.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    const key = m.material.name;
    if (!slots.has(key)) slots.set(key, []);
    for (const key of Object.keys(g.attributes))
      if (!["normal", "position", "uv"].includes(key)) g.deleteAttribute(key);
    faces += g.index.count / 3;
    slots.get(key).push(g);
  });
}
const model = new T.Group();
await MeshoptSimplifier.ready;
for (const [name, parts] of slots) {
  const g = mergeGeometries(parts),
    indices = g.index.array;
  const target = Math.min(
    indices.length,
    Math.max(
      216,
      3 * Math.floor(((indices.length / 3) * Number(limit)) / faces),
    ),
  );
  const { position, normal, uv } = g.attributes;
  // Attribute-aware decimation keeps thin areas of rigging, leaves and UV seams.
  const attrs = new Float32Array(position.count * 5);
  for (let i = 0; i < position.count; i++)
    attrs.set(
      [normal.getX(i), normal.getY(i), normal.getZ(i), uv.getX(i), uv.getY(i)],
      5 * i,
    );
  const [reduced] =
    target === indices.length
      ? [indices]
      : MeshoptSimplifier.simplifyWithAttributes(
          indices,
          position.array,
          3,
          attrs,
          5,
          [0.025, 0.025, 0.025, 0.17, 0.17],
          null,
          target,
          0.035,
          ["Permissive"],
        );
  const [remap, count] = MeshoptSimplifier.compactMesh(reduced);
  const mesh = new T.BufferGeometry();
  for (const [key, attribute] of Object.entries(g.attributes)) {
    const size = attribute.itemSize,
      buffer = new Float32Array(count * size);
    for (let i = 0; i < remap.length; i++)
      if (remap[i] < count)
        buffer.set(
          attribute.array.subarray(i * size, i * size + size),
          remap[i] * size,
        );
    mesh.setAttribute(key, new T.BufferAttribute(buffer, size));
  }
  mesh.setIndex(Array.from(reduced));
  model.add(new T.Mesh(mesh, new T.MeshStandardMaterial({ name })));
}
const bounds = new T.Box3().setFromObject(model, true),
  center = bounds.getCenter(new T.Vector3());
for (const p of model.children)
  p.geometry.translate(-center.x, -bounds.min.y, -center.z);
const result = await new GLTFExporter().parseAsync(model, { binary: true });
await writeFile(dir + "/geometry.glb", new Uint8Array(result));
console.log(
  dir.split("/").pop(),
  faces,
  "->",
  model.children.reduce((n, m) => n + m.geometry.index.count / 3, 0),
  bounds
    .getSize(new T.Vector3())
    .toArray()
    .map((x) => +x.toFixed(3))
    .join("x"),
);
