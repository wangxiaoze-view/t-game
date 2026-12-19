import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { bungalow } from "./coast.js";
import { arch, palace } from "./desert.js";
import { chapel, chalet } from "./snow.js";
import { laneHouse, pagoda } from "./town.js";
import { highrise, spire, car } from "./city.js";
import { collections } from "./exhibits.js";

const modelUrls = () =>
  import.meta.glob("./models/*", {
    eager: true,
    query: "?url",
    import: "default",
  });
export const props = {
  island: [
    "fern_02",
    "wooden_lantern_01",
    "outdoor_table_chair_set_01",
    "ceramic_pot",
  ],
  desert: [
    "wooden_lantern_01",
    "brass_pot_01",
    "ceramic_pot",
    "ceramic_vase_01",
    "wicker_basket_02",
  ],
  snow: ["tree_stump_01", "street_lamp_01", "painted_wooden_bench"],
  town: [
    "WoodenTable_01",
    "wooden_lantern_01",
    "fern_02",
    "chinese_armchair",
    "chinese_tea_table",
    "tea_set_01",
    "ceramic_vase_01",
    "ceramic_pot",
  ],
  city: [
    "street_lamp_01",
    "fern_02",
    "outdoor_table_chair_set_01",
    "planter_box_01",
    "Coupe",
  ],
};
const names = new Map([
  [bungalow, ["Villa"]],
  [arch, ["Gate"]],
  [palace, ["Court"]],
  [chapel, ["Church"]],
  [chalet, ["Lodge", "Cabin"]],
  [laneHouse, ["Tea", "Inn", "Silk"]],
  [pagoda, ["Tower"]],
  [highrise, ["Port", "Cafe", "Bank"]],
  [spire, ["Observatory"]],
  [car, ["Coupe"]],
]);
const skyline = new Set([arch, palace, chapel, pagoda, spire, bungalow]);
export function modelName(o, near) {
  if (typeof o.model === "string") return near ? o.model : null;
  if (!near && !skyline.has(o.model)) return null;
  const choices = names.get(o.model);
  return choices?.[o.variant % choices.length];
}
async function landmarkFile(loader, id, urls) {
  const response = await fetch(urls[`./models/${id}.glb.gz`]);
  if (!response.ok) throw new Error(`Missing architecture: ${id}`);
  let bytes = await response.arrayBuffer();
  // Some static hosts transparently decode .gz responses.
  if (new Uint8Array(bytes)[0] === 31) {
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"));
    bytes = await new Response(stream).arrayBuffer();
  }
  return loader.parseAsync(bytes, "");
}
export async function loadModels(id) {
  const loader = new GLTFLoader(),
    urls = modelUrls();
  const artUrls = import.meta.glob("./art/*.glb", {
    eager: true,
    query: "?url",
    import: "default",
  });
  const [architecture, ...items] = await Promise.all([
    landmarkFile(loader, id, urls),
    ...props[id].map((name) => loader.loadAsync(urls[`./models/${name}.glb`])),
    ...collections[id].map((name) =>
      loader.loadAsync(artUrls[`./art/${name}.glb`]),
    ),
  ]);
  return modelLibrary(id, architecture, items);
}
export function modelLibrary(id, architecture, items) {
  const models = new Map(),
    resources = new Set();
  function register(name, root, building) {
    root.updateMatrixWorld(true);
    const parts = [];
    root.traverse((part) => {
      if (!part.isMesh) return;
      const m = part.material;
      resources.add(part.geometry);
      resources.add(m);
      for (const tex of Object.values(m))
        if (tex?.isTexture) {
          resources.add(tex);
          tex.anisotropy = 4;
        }
      if (m.name.endsWith("_glass")) {
        m.opacity = 0.39;
        m.transparent = true;
        m.depthWrite = false;
      }
      if (m.name.endsWith("_bulb")) m.emissive.set(0xffca84);
      if (name === "fern_02") m.alphaTest = 0.35;
      if (name === "bronze_whale_statue") {
        m.metalness = 0.47;
        m.roughness = 0.42;
      }
      if (name === "fire_hydrant") m.metalness = 0.46;
      if (
        id === "snow" &&
        (name === "rock_face_01" || name === "pine_sapling_small")
      ) {
        m.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
            vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
            vec3 wn=inverseTransformDirection(normal,viewMatrix);
            float frost=smoothstep(.18,.67,wn.y+.12*sin(wp.x*5.)+.14*cos(wp.z*12.+wp.y*9.));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.81,.93),frost*.96);`,
          );
        };
      }
      // The outdoor scene has no specular IBL. Preserve some diffuse response on aged brass.
      if (name === "brass_pot_01") {
        m.metalness = 0.58;
        m.roughness = 0.58;
      }
      parts.push({
        geometry: part.geometry,
        matrix: part.matrixWorld,
        slot: building ? m.name : null,
        material: m,
      });
    });
    models.set(name, parts);
  }
  for (const root of architecture.scene.children)
    register(root.name, root, true);
  const manifest = [...props[id], ...collections[id]];
  items.forEach(({ scene }, i) => {
    if (manifest[i] === "fern_02") {
      for (const unused of scene.children.slice(1))
        unused.traverse((part) => {
          if (part.isMesh) resources.add(part.geometry);
        });
      register(manifest[i], scene.children[0], false);
    } else register(manifest[i], scene, manifest[i] === "Coupe");
  });
  return {
    attach(group, batches, materials, near) {
      for (const [name, placements] of batches) {
        const parts = models.get(name);
        if (!parts) throw new Error(`Unknown model ${name}`);
        for (const { geometry, slot, material, matrix } of parts) {
          const finish = slot ? materials[slot] : material;
          if (!finish) throw new Error(`Unknown surface ${slot}`);
          const mesh = new T.InstancedMesh(geometry, finish, placements.length);
          const transform = new T.Matrix4(),
            scale = new T.Vector3();
          placements.forEach(({ x, y, z, yaw, scale: size }, i) => {
            transform
              .makeRotationY(yaw)
              .scale(scale.setScalar(size))
              .setPosition(x, y, z)
              .multiply(matrix);
            mesh.setMatrixAt(i, transform);
            if (slot === "coach") {
              const colors = [
                0xcfc9bf, 0x254769, 0x345b55, 0xe8edf1, 0x385771, 0x9e1c18,
                0xd49530,
              ];
              mesh.setColorAt(
                i,
                new T.Color(colors[placements[i].variant % colors.length]),
              );
            }
          });
          mesh.name = name;
          mesh.castShadow = near && !finish.transparent;
          mesh.receiveShadow = near;
          group.add(mesh);
        }
      }
    },
    dispose() {
      for (const resource of resources) resource.dispose();
      models.clear();
      resources.clear();
    },
  };
}
