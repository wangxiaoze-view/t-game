import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// The two valley rooms stay resident and share their immutable furniture meshes.
let fixtures;
function load() {
  const urls = import.meta.glob("./art/*.glb", {
    eager: true,
    query: "?url",
    import: "default",
  });
  const loader = new GLTFLoader();
  return (fixtures ??= Promise.all(
    [
      "wooden_bookshelf_worn",
      "book_encyclopedia_set_01",
      "painted_wooden_chair_01",
    ].map(async (name) => {
      const { scene } = await loader.loadAsync(urls[`./art/${name}.glb`]);
      scene.updateMatrixWorld(true);
      return scene;
    }),
  ).catch((error) => {
    fixtures = undefined;
    throw error;
  }));
}
function batch(parent, model, placements) {
  model.traverse((part) => {
    if (!part.isMesh) return;
    const mesh = new T.InstancedMesh(
      part.geometry,
      part.material,
      placements.length,
    );
    const matrix = new T.Matrix4();
    placements.forEach(([x, y, z, scale, yaw], i) => {
      matrix
        .makeRotationY(yaw)
        .scale(new T.Vector3().setScalar(scale))
        .setPosition(x, y, z);
      mesh.setMatrixAt(i, matrix.multiply(part.matrixWorld));
    });
    mesh.name = part.name;
    mesh.receiveShadow = true;
    parent.add(mesh);
  });
}
export async function furnishLibrary(scene, proxy, lodge) {
  const [shelf, volumes, chair] = await load();
  const group = new T.Group(),
    books = [],
    chairs = [];
  const s = 1.18;
  batch(
    group,
    shelf,
    [-0.853, 0.853].map((z) => [-3.63, 0, z, s, Math.PI / 2]),
  );
  for (const z of [-0.853, 0.853])
    for (const [row, y] of [0.385, 0.658, 0.958, 1.266, 1.656].entries()) {
      const n = row % 2 ? 3 : 4;
      for (let j = 0; j < n; j++) {
        const scale = s * (0.88 + row * 0.067 + 0.022 * Math.sin(j));
        books.push([
          -3.493 + 0.021 * Math.cos(j * 13),
          y * s,
          z + (j - 1.5) * 0.221,
          scale,
          Math.PI / 2,
        ]);
      }
    }
  batch(group, volumes, books);
  if (!lodge)
    for (const z of [-2.39, -0.39, 0.45, 2.46])
      chairs.push([2.69, 0, z, 1.14, z === -0.39 || z === 2.46 ? Math.PI : 0]);
  batch(group, chair, [...chairs, [-0.32, 0.026, -1.36, 1.12, Math.PI - 0.16]]);
  scene.add(group);
  proxy.visible = false;
}
