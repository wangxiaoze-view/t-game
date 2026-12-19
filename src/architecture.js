import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import modelUrl from "./architecture.glb?url";
import { height } from "./world.js";
import { sites } from "./sites.js";

const paints = [
  { Tile: "#dd6134", Lime: "#fff7de", Shutters: "#28736a" },
  { Tile: "#536879", Lime: "#ffe4b8", Shutters: "#8c4036" },
  { Tile: "#be442b", Lime: "#fffdf1", Shutters: "#416778" },
  { Tile: "#ed864e", Lime: "#fff2cb", Shutters: "#536139" },
  { Tile: "#874535", Lime: "#ffdbb2", Shutters: "#315761" },
];

export async function architecture(scene, fadeBehindPlayer, climate) {
  const { scene: library } = await new GLTFLoader().loadAsync(modelUrl);
  const groups = new Map(),
    animations = [];
  const prototype = (name) => {
    const model = library.getObjectByName(name);
    if (!model) throw new Error(`Missing GLB node: ${name}`);
    return model;
  };
  const windows=new Set();
  library.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = part.receiveShadow = true;
    const m = part.material;
    if(m.name==='Glass'||m.name==='Lamp') windows.add(m);
    m.onBeforeCompile = fadeBehindPlayer;
    if (m.map) m.map.anisotropy = m.normalMap.anisotropy = 4;
  });
  for (const [i, site] of sites.entries()) {
    const { type, x, z, yaw } = site;
    const placement = new T.Group();
    placement.position.set(x, height(x, z), z);
    placement.rotation.y = yaw;
    placement.updateMatrix();
    if (type === "Chalet" || type === "Cottage") {
      if (!groups.has(type)) groups.set(type, []);
      groups.get(type).push({
        site,
        matrix: placement.matrix,
        paint: paints[i % paints.length],
      });
      continue;
    }
    const landmark = prototype(type);
    placement.add(landmark);
    scene.add(placement);
    if (type === "Mill") {
      const sails = prototype("Sails");
      sails.position.set(0, 9.16, 3.12);
      placement.add(sails);
      landmark.traverse((part) => {
        if (part.material?.name === "Tile") {
          part.material = part.material.clone();
          part.material.onBeforeCompile = fadeBehindPlayer;
          part.material.color.set("#c34f30");
        }
      });
      animations.push((t) => (sails.rotation.z = 0.6 + t * 0.24));
    }
    if (type === "Clock") {
      for (let i = 0; i < 4; i++) {
        const face = new T.Group();
        face.rotation.y = (i * Math.PI) / 2;
        const hour = prototype("Hour").clone(),
          minute = prototype("Minute").clone();
        hour.position.set(0, 8.47, 2.625);
        minute.position.set(0, 8.47, 2.68);
        face.add(hour, minute);
        placement.add(face);
        animations.push((_, hours) => {
          hour.rotation.z = (-hours * Math.PI) / 6;
          minute.rotation.z = -(hours % 1) * Math.PI * 2;
        });
      }
    }
  }
  // The whole street shares each mesh and texture. Only submit close-up joinery nearby.
  for (const [type, houses] of groups) {
    prototype(type).traverse((part) => {
      if (!part.isMesh) return;
      const finish = part.material.name;
      const batch = new T.InstancedMesh(
        part.geometry,
        part.material,
        houses.length,
      );
      batch.name = `${type}-${finish}`;
      batch.castShadow = batch.receiveShadow = true;
      houses.forEach(({ matrix, paint }, i) => {
        batch.setMatrixAt(i, matrix);
        if (paint[finish]) batch.setColorAt(i, new T.Color(paint[finish]));
      });
      scene.add(batch);
      if (finish !== "Detail") return;
      batch.computeBoundingSphere(); // keep the full extent when the visible subset changes
      let lastX = Infinity,
        lastZ = Infinity;
      animations.push((_, __, pos) => {
        if (Math.abs(lastX - pos.x) + Math.abs(lastZ - pos.z) < 2) return;
        lastX = pos.x;
        lastZ = pos.z;
        batch.count = 0;
        for (const { matrix, site } of houses) {
          if ((site.x - pos.x) ** 2 + (site.z - pos.z) ** 2 < 62 ** 2)
            batch.setMatrixAt(batch.count++, matrix);
        }
        batch.instanceMatrix.needsUpdate = true;
      });
    });
  }
  return (t, hours, pos) => {
    for(const m of windows){m.emissive.set(0xffb358);m.emissiveIntensity=climate.night.value*(m.name==='Lamp'?2.1:1.24);}
    animations.forEach((animate) => animate(t, hours, pos));
  };
}
