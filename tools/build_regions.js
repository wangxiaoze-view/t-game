// node tools/build_regions.js — geometry only. Material slots bind to the
// region's shared texture set after loading, rather than embedding duplicate maps.
import { writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { landmarks } from "./landmarks.js";
import { kit } from "../src/regions/kit.js";

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const slots = new Proxy(
  {},
  {
    get(obj, name) {
      return (obj[name] ??= new T.MeshStandardMaterial({
        name,
        vertexColors: true,
        side: T.DoubleSide,
      }));
    },
  },
);

// Offline vertex occlusion: rasterize the shell from a Fibonacci hemisphere.
// Weight by face orientation; retain a sky floor inside porches and galleries.
function bake(group) {
  const size = 384,
    depth = new Float32Array(size * size),
    point = new T.Vector3();
  const center = new T.Box3().setFromObject(group).getCenter(new T.Vector3());
  const meshes = group.children.map(({ geometry: g }) => {
    const { position: p, normal: n, color } = g.attributes;
    return {
      p,
      n,
      color,
      ix: g.index.array,
      proj: new Float32Array(p.count * 3),
      seen: new Float32Array(p.count),
      total: new Float32Array(p.count),
    };
  });
  for (let i = 0; i < 20; i++) {
    const a = 2.39996 * i,
      y = (i + 0.5) / 20,
      r = Math.sqrt(1 - y * y);
    const view = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a));
    const right = new T.Vector3(-Math.sin(a), 0, Math.cos(a));
    const up = view.clone().cross(right);
    depth.fill(-Infinity);
    let extent = 0;
    for (const { p, proj } of meshes)
      for (let j = 0; j < p.count; j++) {
        point.fromBufferAttribute(p, j).sub(center);
        proj[3 * j] = point.dot(right);
        proj[3 * j + 1] = point.dot(up);
        proj[3 * j + 2] = point.dot(view);
        extent = Math.max(
          extent,
          Math.abs(proj[3 * j]),
          Math.abs(proj[3 * j + 1]),
        );
      }
    const scale = (size / 2 - 2) / extent;
    for (const { proj, ix } of meshes) {
      for (let j = 0; j < proj.length; j += 3) {
        proj[j] = proj[j] * scale + size / 2;
        proj[j + 1] = proj[j + 1] * scale + size / 2;
      }
      for (let j = 0; j < ix.length; j += 3) {
        const a = ix[j] * 3,
          b = ix[j + 1] * 3,
          c = ix[j + 2] * 3;
        const x = proj[a],
          y = proj[a + 1],
          u = proj[b] - x,
          v = proj[b + 1] - y,
          w = proj[c] - x,
          h = proj[c + 1] - y,
          det = u * h - w * v;
        if (Math.abs(det) < 0.01) continue;
        const top = Math.ceil(y + Math.min(0, v, h)),
          bottom = y + Math.max(0, v, h),
          left = Math.ceil(x + Math.min(0, u, w)),
          right = x + Math.max(0, u, w);
        for (let row = top; row <= bottom; row++)
          for (let col = left; col <= right; col++) {
            const s = ((col - x) * h - (row - y) * w) / det,
              t = ((row - y) * u - (col - x) * v) / det;
            if (s < 0 || t < 0 || s + t > 1) continue;
            const pixel = row * size + col;
            depth[pixel] = Math.max(
              depth[pixel],
              proj[a + 2] * (1 - s - t) + proj[b + 2] * s + proj[c + 2] * t,
            );
          }
      }
    }
    for (const { n, proj, seen, total } of meshes)
      for (let j = 0; j < n.count; j++) {
        const weight = Math.max(0, point.fromBufferAttribute(n, j).dot(view));
        total[j] += weight;
        if (
          proj[j * 3 + 2] + 0.84 / scale >
          depth[Math.round(proj[j * 3 + 1]) * size + Math.round(proj[j * 3])]
        )
          seen[j] += weight;
      }
  }
  for (const { p, color, seen, total } of meshes)
    for (let i = 0; i < p.count; i++) {
      const occlusion = 0.43 + (0.57 * (seen[i] + 0.32)) / (total[i] + 0.32);
      const shade =
        occlusion * (0.77 + 0.23 * Math.min(1, Math.abs(p.getY(i))));
      color.setXYZ(
        i,
        color.getX(i) * shade,
        color.getY(i) * shade,
        color.getZ(i) * shade,
      );
    }
}
for (const [region, models] of Object.entries(landmarks)) {
  const root = new T.Scene();
  for (const [name, build] of Object.entries(models)) {
    const k = kit(true);
    build(k);
    const group = k.finish(slots);
    group.name = name;
    bake(group);
    for (const part of group.children) {
      const g = part.geometry;
      const bytes = Uint8Array.from(g.attributes.color.array, (v) =>
        Math.round(v * 255),
      );
      g.setAttribute("color", new T.BufferAttribute(bytes, 3, true));
    }
    root.add(group);
  }
  const glb = await new GLTFExporter().parseAsync(root, { binary: true });
  const compressed = gzipSync(new Uint8Array(glb), { level: 9 });
  await writeFile(
    new URL("../src/regions/models/" + region + ".glb.gz", import.meta.url),
    compressed,
  );
  console.log(region, Math.round(compressed.byteLength / 1024), "KiB");
}
