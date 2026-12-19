import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { height, random, onDock, nearCreek } from "./world.js";
import { nearBuilding } from "./sites.js";
import { gustGLSL } from './seasons.js';

const v = (...p) => new T.Vector3(...p);
function crossed(width) {
  const card = new T.PlaneGeometry(width, 1).translate(0, 0.5, 0);
  return mergeGeometries([card, card.clone().rotateY(Math.PI / 2)]);
}

// Unit-height trees: tapered trunks and lateral limbs with intersecting sprays of foliage.
function tree(pine) {
  const rand = random(pine ? 45 : 738),
    leaves = [],
    limbs = [];
  const up = v(0, 1, 0);
  function limb(start, end, r, top) {
    const dir = end.clone().sub(start),
      mid = start.clone().lerp(end, 0.5);
    const g = new T.CylinderGeometry(
      top,
      r,
      dir.length(),
      r > 0.01 ? 9 : 4,
      1,
      true,
    );
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
    limbs.push(g.translate(...mid));
  }
  limb(v(0, -0.08, 0), v(0, pine ? 0.98 : 0.86, 0), 0.026, 0.003);
  function spray(p, w, h, a, pitch) {
    const g = new T.PlaneGeometry(w, h);
    g.rotateX(pitch)
      .rotateY(a)
      .translate(...p);
    // Approximate the light response of a volume of leaves, not the card surface.
    for (let i = 0; i < 4; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
    const shade = 0.42 + p.y * 0.56 + rand() * 0.2;
    const colors = [];
    for (const k of [1, 1, 0.65, 0.65])
      colors.push(k * shade, k * shade, k * shade);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    leaves.push(g);
  }
  for (let i = 0; i < (pine ? 86 : 36); i++) {
    const a = i * 2.4 + rand() * 0.43,
      t = i / (pine ? 86 : 36),
      y = pine ? 0.23 + 0.69 * t : 0.31 + 0.41 * t;
    const r = pine
      ? (0.19 - 0.15 * t) * (0.7 + 0.46 * rand())
      : 0.14 + 0.15 * rand();
    const p = v(
      Math.sin(a) * r,
      y + (pine ? -0.045 + t * 0.06 : 0.19 + rand() * 0.09),
      Math.cos(a) * r,
    );
    limb(v(0, y, 0), p, pine ? 0.004 : 0.011, 0.002);
    if (pine) {
      spray(
        p.clone().multiply(v(0.68, 1, 0.68)),
        r * 1.2 + 0.056,
        r * 1.32 + 0.076,
        a,
        1.8 - t * 0.58,
      );
      spray(p, r + 0.04, r * 0.9 + 0.055, a + 1.57, 0.18);
    } else {
      for (let j = 0; j < 6; j++) {
        const b = j * 2.4 + a;
        spray(
          p
            .clone()
            .add(
              v(
                0.058 * Math.sin(b),
                rand() * 0.128 - 0.067,
                0.058 * Math.cos(b),
              ),
            ),
          0.28,
          0.245,
          b,
          rand() * 1.72 - 0.86,
        );
      }
    }
  }
  return { limbs: mergeGeometries(limbs), leaves: mergeGeometries(leaves) };
}

function foliage(map, climate, fade, vertexColors = false, grass = false) {
  const m = new T.MeshStandardMaterial({
    map,
    vertexColors,
    roughness: 1,
    side: T.DoubleSide,
    alphaTest: grass ? 0.34 : 0.38,
  });
  m.onBeforeCompile = (s) => {
    fade(s);
    s.uniforms.clock = climate.time;
    s.uniforms.wind = climate.wind;
    s.uniforms.coat = climate.snowpack;
    s.vertexShader =
      gustGLSL + "uniform float clock,wind;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      vec2 drift=windAt(root.xz,clock,wind);
      vec3 windDir=vec3(drift.x,0.,drift.y);
      transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xyz),windDir),dot(normalize(instanceMatrix[2].xyz),windDir))*${grass?'0.29':'0.021'}*position.y*position.y;
    `,
      );
    // Do not invert upward foliage normals when viewing the back of a card.
    s.fragmentShader = 'uniform float coat;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.86,.98),coat*.58);`).replace(
      "#include <normal_fragment_begin>",
      `#include <normal_fragment_begin>\nnormal*=faceDirection;`,
    );
  };
  m.customProgramCacheKey = () => `leaves-${grass}`;
  return m;
}
function instances(scene, geo, material, capacity, shadow) {
  const mesh = new T.InstancedMesh(geo, material, capacity);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.count = 0;
  scene.add(mesh);
  return mesh;
}
function append(mesh, matrix, color) {
  if (color) mesh.setColorAt(mesh.count, color);
  mesh.setMatrixAt(mesh.count++, matrix);
}
function upload(mesh) {
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.boundingSphere = null;
}
export function forest(scene, assets, climate, fade, trees) {
  const bark = new T.MeshStandardMaterial({ map: assets.bark });
  bark.onBeforeCompile = fade;
  const dummy = new T.Object3D();
  for (const t of trees) {
    dummy.position.set(t.x, t.y ?? height(t.x, t.z), t.z);
    dummy.rotation.y = t.a;
    dummy.scale.set(t.width, t.h, t.width);
    dummy.updateMatrix();
    t.matrix = dummy.matrix.clone();
  }
  const groups = ["pine", "oak"].map((name, i) => {
    const group = trees.filter((t) => t.oak === !!i),
      n = group.length;
    if(!n)return null;
    const shape = tree(!i);
    const branches = instances(scene, shape.limbs, bark, n, true);
    const crown = instances(
      scene,
      shape.leaves,
      foliage(assets[name], climate, fade, true),
      n,
      true,
    );
    const farGeo = crossed(i ? 0.84 : 0.51);
    const normal = farGeo.attributes.normal;
    for (let j = 0; j < normal.count; j++) normal.setXYZ(j, 0, 1, 0);
    const far = instances(
      scene,
      farGeo,
      foliage(assets[name + "Tree"], climate, fade),
      n,
      false,
    );
    return { group, branches, crown, far };
  }).filter(Boolean);
  let x = Infinity,
    z = Infinity, lastTier;
  function refresh(_, __, pos) {
    if (climate.detail?.value===lastTier && (pos.x - x) ** 2 + (pos.z - z) ** 2 < 4) return;
    lastTier=climate.detail?.value;
    x = pos.x;
    z = pos.z;
    for (const { group, branches, crown, far } of groups) {
      branches.count = crown.count = far.count = 0;
      for (const t of group) {
        const range=climate.detail?.value===0?24:46;
        if ((t.x - x) ** 2 + (t.z - z) ** 2 < (t.close ? range+6 : range) ** 2) {
          append(branches, t.matrix);
          append(crown, t.matrix, t.color);
          t.close = true;
        } else {
          append(far, t.matrix, t.color);
          t.close = false;
        }
      }
      for (const mesh of [branches, crown, far]) upload(mesh);
    }
  }
  refresh.dispose=()=>{
    const materials=new Set([bark]);
    for(const {branches,crown,far} of groups)for(const mesh of [branches,crown,far]){
      mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();materials.add(mesh.material);
    }
    materials.forEach(m=>m.dispose());
  };
  return refresh;
}

function daisy() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.translate(64, 64);
  g.fillStyle = "#fffdf8";
  for (let i = 0; i < 13; i++) {
    g.rotate((Math.PI * 2) / 13);
    g.beginPath();
    g.ellipse(0, 32, 9, 30, 0.06, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#d87708";
  g.beginPath();
  g.arc(0, 0, 18, 0, Math.PI * 2);
  g.fill();
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
// Track recent contacts in world space: flower heads and stems bend together,
// irrespective of card rotation or the grass instance's nonuniform scale.
export function brushTrail() {
  const marks = Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0));
  let last = -1;
  function update(t, pos, others = []) {
    if (t - last >= 0.105) {
      for (let j = 6; j > 0; j--) {
        marks[j].copy(marks[j - 1]);
        marks[j].w *= 0.78;
      }
      last = t;
    }
    marks[0].set(pos.x, pos.y, pos.z, 1);
    for (let i = 0; i < 3; i++) {
      const p = others[i],
        mark = marks[7 + i];
      if (p) mark.set(p.x, p.y, p.z, 0.85);
      else mark.w = 0;
    }
  }
  function bind(material, weight) {
    const base = material.onBeforeCompile;
    material.customProgramCacheKey = () => `brush-${weight}`;
    material.onBeforeCompile = (shader, renderer) => {
      base.call(material, shader, renderer);
      shader.uniforms.contacts = { value: marks };
      shader.vertexShader =
        "uniform vec4 contacts[10];\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        vec3 anchor=instanceMatrix[3].xyz;
        vec3 worldBlade=(instanceMatrix*vec4(transformed,1.)).xyz;
        vec3 bend=vec3(0.);
        if(distance(anchor.xz,contacts[0].xz)<10.){
          for(int i=0;i<10;i++){
            vec3 delta=anchor-contacts[i].xyz;
            float strength=(1.-smoothstep(.06,.87,length(delta.xz)))*(1.-smoothstep(.6,1.35,abs(delta.y)))*contacts[i].w;
            if(strength>bend.y)bend=vec3(delta.x,strength,delta.z);
          }
          float tip=${weight};
          worldBlade.xz+=bend.xz/max(.085,length(bend.xz))*.33*bend.y*tip;
          worldBlade.y-=.22*bend.y*tip;
        }
        vec4 mvPosition=modelViewMatrix*vec4(worldBlade,1.);
        gl_Position=projectionMatrix*mvPosition;`,
        );
    };
  }
  return { update, bind, marks };
}
export function meadow(scene, assets, climate, fade) {
  const rand = random(992),
    dummy = new T.Object3D(),
    grass = foliage(assets.blades, climate, fade, false, true);
  const blades = crossed(2);
  for (let i = 0; i < 8; i++) blades.attributes.normal.setXYZ(i, 0, 1, 0);
  const petals = new T.MeshLambertMaterial({
    map: daisy(),
    alphaTest: 0.43,
    side: T.DoubleSide,
  });
  const blooms = instances(
    scene,
    new T.PlaneGeometry(0.15, 0.15),
    petals,
    6000,
    false,
  );
  const stems = instances(
    scene,
    new T.CylinderGeometry(0.006, 0.009, 1, 4, 1, true),
    new T.MeshLambertMaterial({ color: 0x5a8232 }),
    6000,
    false,
  );
  const brush = brushTrail();
  brush.bind(grass, "position.y*min(1.,length(instanceMatrix[1].xyz)*2.)");
  brush.bind(stems.material, "position.y+.5");
  brush.bind(petals, "1.");
  // Limit the grass submission to tiles near the current walking/camera position.
  const tiles = [];
  for (let tx = -10; tx < 10; tx++)
    for (let tz = -10; tz < 8; tz++) {
      const cx = tx * 20 + 10,
        cz = tz * 20 + 10;
      const spawn = Math.abs(cx) < 21 && cz >= 10 && cz <= 50;
      const count = spawn ? 1350 : 320;
      const mesh = instances(scene, blades, grass, count, false);
      for (let j = 0; j < count; j++) {
        const x = cx + rand() * 20 - 10,
          z = cz + rand() * 20 - 10,
          y = height(x, z);
        if (
          y < 0.26 ||
          onDock(x, z) ||
          nearCreek(x, z, 0.25) ||
          nearBuilding(x, z, 0.4)
        )
          continue;
        const field = Math.hypot(x - 81, z - 14) < 13;
        const path = climate.pathAt(x, z);
        if (path > 0.63 - rand() * 0.24) continue;
        const patch =
          0.86 +
          0.21 * Math.cos(z * 1.3 + x * 0.48) +
          0.13 * Math.sin(x * 2.3 - z * 0.86);
        const s =
          (0.18 + rand() * 0.34) * (field ? 1.55 : patch) * (1 - 0.71 * path);
        dummy.position.set(x, y - 0.089, z);
        dummy.scale.set(s * 1.14, s, s * 1.14);
        dummy.rotation.set(0, rand() * 6, 0);
        dummy.updateMatrix();
        append(
          mesh,
          dummy.matrix,
          new T.Color().setScalar(0.74 + rand() * 0.6),
        );
        if (
          rand() > (field ? 0.97 : spawn ? 0.142 : 0.019) ||
          blooms.count >= 6000
        )
          continue;
        const h = s * (1.12 + rand() * 0.44);
        dummy.position.set(x, y + h * 0.5 - 0.04, z);
        dummy.scale.set(1, h + 0.08, 1);
        dummy.updateMatrix();
        append(stems, dummy.matrix);
        dummy.position.y = y + h;
        dummy.scale.setScalar(field ? 1.68 : 0.65 + rand() * 0.6);
        dummy.rotation.set(-0.32 - rand() * 1.2, rand() * 6.28, 0, "YXZ");
        dummy.updateMatrix();
        append(
          blooms,
          dummy.matrix,
          new T.Color(
            field
              ? 0xffc40a
              : [0xfff9dc, 0xffc535, 0xfffcfa, 0xbf95ff][
                  Math.floor(rand() * 4)
                ],
          ),
        );
      }
      if (mesh.count) tiles.push({ mesh, cx, cz });
      else scene.remove(mesh);
    }
  return (time, __, pos) => {
    brush.update(time, pos, climate.walkers);
    for (const { mesh, cx, cz } of tiles)
      mesh.visible = (pos.x - cx) ** 2 + (pos.z - cz) ** 2 < 56 ** 2;
  };
}
