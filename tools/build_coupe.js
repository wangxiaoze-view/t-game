// node tools/build_coupe.js /path/to/CarConcept.glb
// Source, license and modifications: public/CarConcept.txt
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { MeshoptSimplifier } from "three/addons/libs/meshopt_simplifier.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const raw = await readFile(process.argv[2]);
if (
  createHash("sha256").update(raw).digest("hex") !==
  "c272098089d78c5cd9fd9f24ff50ee8acf8d932c55f2d55fc10adb6c8998966b"
)
  throw new Error("Unexpected source; verify the mesh and material indices");
const end = 20 + raw.readUInt32LE(12),
  doc = JSON.parse(raw.subarray(20, end));
// Use only the exterior geometry, without any decals, logos, texture maps or material variants.
doc.materials = doc.materials.map((_, i) => ({ name: `part${i}` }));
doc.buffers[0].uri =
  "data:application/octet-stream;base64," +
  raw.subarray(end + 8).toString("base64");
globalThis.ProgressEvent = class {};
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const { scene } = await new GLTFLoader().parseAsync(JSON.stringify(doc), "");
scene.updateMatrixWorld(true);
const bounds = new T.Box3().setFromObject(scene, true),
  center = bounds.getCenter(new T.Vector3());
const size = bounds.getSize(new T.Vector3());
const scale = 4.46 / size.z,
  width = 2.16 / size.x;
console.log("Source bounds", size.toArray(), "adapted width", size.x * width);
const groups = new Map();
await MeshoptSimplifier.ready;
const colors = {
  0: 0x212323,
  1: 0x16232e,
  2: 0x191b1d,
  5: 0xc7cccf,
  9: 0xe3e8db,
  10: 0x464951,
  11: 0xffffff,
  12: 0xffa526,
  13: 0xf12b18,
  14: 0xfff8da,
  15: 0xb7cdd5,
  16: 0xd34928,
  17: 0x686668,
  18: 0x262523,
  19: 0x1b1b1a,
  20: 0x373937,
  21: 0xd4d8d8,
  28: 0x535862,
};
scene.traverse((mesh) => {
  if (!mesh.isMesh || /Interior|Engine|Emblem/.test(mesh.name)) return;
  const m = Number(mesh.material.name.slice(4));
  const key =
    m === 11
      ? "coach"
      : m === 1
        ? "windscreen"
        : m >= 12 && m <= 14
          ? "autoLamps"
          : "autoTrim";
  const geometry = mesh.geometry
    .clone()
    .applyMatrix4(mesh.matrixWorld)
    .translate(-center.x, -bounds.min.y, -center.z)
    .scale(width, scale, scale);
  const { position, normal } = geometry.attributes;
  const indices = geometry.index.array;
  const target = Math.min(
    indices.length,
    Math.max(
      96,
      Math.floor((indices.length * (key === "coach" ? 0.23 : 0.115)) / 3) * 3,
    ),
  );
  const [reduced] = MeshoptSimplifier.simplify(
    indices,
    position.array,
    3,
    target,
    0.013,
    ["Permissive"],
  );
  const ids = new Map(),
    p = [],
    n = [],
    rgb = [],
    idx = [],
    color = new T.Color(colors[m] ?? 0x292831);
  for (const i of reduced) {
    if (!ids.has(i)) {
      ids.set(i, ids.size);
      p.push(position.getX(i), position.getY(i), position.getZ(i));
      n.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      rgb.push(...color.toArray());
    }
    idx.push(ids.get(i));
  }
  const g = new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute(
    "normal",
    new T.Int16BufferAttribute(
      n.map((x) => Math.round(x * 32767)),
      3,
      true,
    ),
  );
  g.setAttribute(
    "color",
    new T.Uint8BufferAttribute(
      rgb.map((x) => Math.round(x * 255)),
      3,
      true,
    ),
  );
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(g);
});
const model = new T.Group();
for (const [name, parts] of groups) {
  const geometry = mergeGeometries(parts);
  console.log(name, geometry.index.count / 3);
  model.add(
    new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ name, vertexColors: true }),
    ),
  );
}
const exporter = new GLTFExporter();
exporter.register((writer) => ({
  afterParse() {
    writer.json.asset.copyright =
      "Car Concept (c) 2024 Darmstadt Graphics Group GmbH, Eric Chadwick. CC BY 4.0. Adapted exterior; see CarConcept.txt";
  },
}));
const bytes = await exporter.parseAsync(model, { binary: true });
await writeFile("src/regions/models/Coupe.glb", new Uint8Array(bytes));
