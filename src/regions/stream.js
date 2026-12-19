import * as T from "three";
import { random } from "../world.js";
import { mountains } from "../alps.js";
import { layout, resolve, rock, shadeTree, willow } from "./layout.js";
import { forest } from '../grove.js';
import { seaSpray } from '../breakers.js';
import { driftBanks } from '../drifts.js';
import { woodlandPlan,leafDrift } from '../woodland.js';
import { ridgelines } from '../ridgelines.js';
import { groundCover } from '../undergrowth.js';
import { gustGLSL,powderCoat } from '../seasons.js';
import { exhibitPlan } from "./exhibits.js";
import { joinery, plinth } from "./joinery.js";
import { topsails } from "./canvas-work.js";
import { shopWindows } from "./windows.js";
import { scatterDetails, weatherFacades } from "./ecology.js";
import { venueRoom } from "./venue.js";
import { cityTraffic } from "./traffic.js";
import { kit } from "./kit.js";
import { footprints } from "./tracks.js";
import { practicals } from "./practicals.js";
import { loadModels, modelName } from "./library.js";

export const SIZE = 48;
const surfaceUrls = () =>
  import.meta.glob("./maps/*.webp", {
    eager: true,
    query: "?url",
    import: "default",
  });
const maps = {
  island: ["straw", "frond"],
  snow: ["stone", "fir"],
  desert: ["blocks", "frond", "kilim", "arabesque"],
  town: ["tile", "straw", "sign0", "sign1", "sign2", "silk0", "silk1", "silk2", "willow"],
  city: ["sign3", "sign4", "sign5", "road"],
};
export async function loadSurfaces(region) {
  const urls = surfaceUrls(),
    loader = new T.TextureLoader(),
    result = {};
  const names = [region.groundMap, ...maps[region.id]];
  names.push(
    ...names.filter((n) => urls[`./maps/${n}-n.webp`]).map((n) => n + "-n"),
    "wood-n",
    "lime-n",
  );
  const [library] = await Promise.all([
    loadModels(region.id),
    ...names.map(async (name) => {
      const map = await loader.loadAsync(urls[`./maps/${name}.webp`]);
      const decal =
        name === "frond" ||
        name === "fir" || name==='willow' ||
        name.startsWith("sign") ||
        name.startsWith("silk");
      if (decal || name === "kilim" || name === "arabesque")
        map.colorSpace = T.SRGBColorSpace;
      if (!decal) map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      result[name] = map;
    }),
  ]);
  return { textures: result, library };
}
const roads = `
  vec2 g=abs(mod(p+24.,48.)-24.);
  float d=min(g.x,g.y), along=max(g.x,g.y);
  if(d<5.){
    float asphalt=texture2D(roadTex,p*.24).r;
    float wear=clamp(asphalt*1.7+broad*.54-.5,.09,.98);
    float tracks=1.-smoothstep(.02,.47,abs(abs(d-2.54)-.81));
    col=vec3(.096,.116,.138)*asphalt*(1.-.23*tracks);
    if(d>4.62 && d<4.76 && along>6.)col=mix(col,vec3(.88),wear);
    if(d<.092 && mod(along,4.)<2.6 && along>7.)col=mix(col,vec3(1.,.65,.1),wear);
    if(along>5.25 && along<7.4 && mod(d,.78)<.42 && d<4.45)col=mix(col,vec3(.78),wear);
    if(along>8.1 && along<8.39 && d<4.6) col=mix(col,vec3(.72),wear);
  }else if(d<5.19)col=vec3(.76);
  if(distance(p,vec2(72.,24.))<14.)col=texture2D(grass,p*.29).rgb;
`;
// Bake local contact shade into one metre-referenced mask. Unlike the sun map,
// this remains under distant buildings, in overcast weather and in low mode.
function contactShade(blocks) {
  const size = 1024,
    data = new Uint8Array(size * size);
  for (const { x, z, w, d } of blocks) {
    const radius = Math.min(3.8, 0.85 + Math.max(w, d) * 0.6);
    const cx = 512 + 2 * x,
      cz = 512 + 2 * z;
    for (
      let j = Math.floor(cz - 2 * (d + radius));
      j <= cz + 2 * (d + radius);
      j++
    ) {
      for (
        let i = Math.floor(cx - 2 * (w + radius));
        i <= cx + 2 * (w + radius);
        i++
      ) {
        const dx = Math.max(0, Math.abs(i - cx) * 0.5 - w),
          dz = Math.max(0, Math.abs(j - cz) * 0.5 - d);
        const falloff = Math.max(0, 1 - Math.hypot(dx, dz) / radius);
        const index = j * size + i;
        data[index] = Math.max(
          data[index],
          Math.round(falloff * falloff * 255),
        );
      }
    }
  }
  const shade = new T.DataTexture(data, size, size, T.RedFormat);
  shade.magFilter = shade.minFilter = T.LinearFilter;
  shade.needsUpdate = true;
  return shade;
}
function materials(region, assets, textures, climate, blocks) {
  const m = {};
  for (const [key, map] of Object.entries({
    ...textures,
    wood: assets.wood,
    cliff: assets.cliff,
    paint: null,
    glass: null,
    shopglass: null,
    metal: null,
    glaze: null,
    light: null,
    coach: null,
    autoTrim: null,
    autoLamps: null,
    windscreen: null,
    go: null,
    stop: null,
    crossGo: null,
    crossStop: null,
    lime: null,
    fabric: assets.canvas,
    bark: assets.bark,
    oak: assets.oak,
  })) {
    if (key.endsWith("-n")) continue;
    const foliage = ["frond", "fir", "oak", "willow"].includes(key);
    m[key] = new T.MeshStandardMaterial({
      map,
      normalMap:
        textures[key + "-n"] ?? (key === "paint" ? textures["lime-n"] : null),
      normalScale: new T.Vector2(0.65, 0.65),
      alphaTest: foliage ? 0.34 : 0,
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.89,
    });
  }
  Object.assign(m.metal, { metalness: 0.39, roughness: 0.36 });
  // The leaves are baked in world space. Bend the flexible outer edge only.
  for (const leaf of [m.frond, m.fir, m.oak,m.willow].filter(Boolean)) {
    leaf.customProgramCacheKey=()=>leaf===m.willow?'draped':'foliage';
    leaf.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = climate.time;
      shader.uniforms.gust = climate.wind;
      shader.vertexShader =
        gustGLSL+"uniform float breeze,gust;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        vec2 drift=windAt(position.xz,breeze,gust);
        float flex=${leaf===m.willow?'2.4*(1.-uv.y)':'uv.y'};
        transformed.xz+=.19*drift*flex;
        transformed.y-=.048*length(drift)*flex;
      `,
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `outgoingLight+=diffuseColor.rgb*.065;\n#include <opaque_fragment>`,
      );
    };
  }
  weatherFacades(m, region.id);
  if(region.id==='snow')for(const key of ['fir','snow','wood','stone','bark'])powderCoat(m[key],climate,key);
  m.glaze.roughness = 0.25;
  if (m.arabesque) m.arabesque.roughness = 0.34;
  for (const key of ["silk0", "silk1", "silk2"])
    if (m[key]) m[key].side = T.FrontSide;
  m.light.emissive.set(0xffc77a);
  m.go.emissive.set(0x18e981);
  m.stop.emissive.set(0xff2810);
  m.crossGo.emissive.copy(m.go.emissive);
  m.crossStop.emissive.copy(m.stop.emissive);
  m.shopglass.roughness = 0.2;
  if (region.id === "city") {
    shopWindows(m.shopglass, assets.day, climate);
    Object.assign(m.autoTrim, { metalness: 0.21, roughness: 0.49 });
    m.autoLamps.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `outgoingLight+=1.45*vColor.rgb;\n#include <opaque_fragment>`,
      );
    };
    for (const finish of [m.coach, m.windscreen]) {
      finish.roughness = 0.2;
      finish.metalness = 0.28;
      finish.onBeforeCompile = (s) => {
        s.uniforms.skyMap = { value: assets.day };
        s.uniforms.ambientStrength = climate.night;
        s.fragmentShader =
          "uniform sampler2D skyMap;uniform float ambientStrength;\n" +
          s.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
          vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          vec3 reflectedSky=texture2D(skyMap,vec2(.92+atan(r.z,r.x)*.15915,pow(abs(r.y),.85))).rgb;
          float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
          float brightness=smoothstep(-.22,.32,r.y)*(1.-.94*ambientStrength);
          outgoingLight+=reflectedSky*(.12+.88*brightness)*(${finish === m.coach ? ".115" : ".34"}+.42*f);
          #include <opaque_fragment>`,
          );
      };
      finish.customProgramCacheKey = () =>
        finish === m.coach ? "coach" : "windscreen";
    }
  }
  m.glass.onBeforeCompile = (s) => {
    s.uniforms.panorama = { value: assets.day };
    s.uniforms.night = climate.night;
    s.fragmentShader =
      "uniform float night; uniform sampler2D panorama;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec2 uvSky=vec2(.92+atan(reflected.z,reflected.x)*.15915, pow(abs(reflected.y),.85));
      vec3 sky=texture2D(panorama,uvSky).rgb;
      vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 wn=abs(inverseTransformDirection(normal,viewMatrix));
      vec2 facade=vec2(wn.x>wn.z?wp.z:wp.x,wp.y);
      vec2 room=floor(facade/vec2(1.46,3.6));
      float seed=fract(sin(dot(room,vec2(17.57,94.21)))*4631.52);
      float blinds=step(.67,seed)*step(fract(facade.y/3.6),.44+.52*seed)*(.76+.24*sin(wp.y*72.));
      float low=smoothstep(-.18,.42,reflected.y+.08*sin(facade.x*.6));
      vec3 reflection=sky*vec3(.28,.47,.62)*(.18+.86*low);
      outgoingLight=outgoingLight*(.29+.3*seed)+reflection*(1.-.94*night)+blinds*vec3(.18,.14,.105);
      outgoingLight+=night*step(.59,seed)*vec3(.71,.36,.127)*(.55+seed*.5-blinds*.4);
      #include <opaque_fragment>`,
      );
  };
  const color = {
    island: 0xffedc5,
    desert: 0xf7b76f,
    snow: 0xeaf5ff,
    town: 0xafa99c,
    city: 0xc1c9cc,
  }[region.id];
  const tiling =
    region.id === "town" ? 0.36 : region.id === "city" ? 0.21 : 0.17;
  const normalMap = textures[region.groundMap + "-n"];
  normalMap.repeat.setScalar(tiling);
  const ground = (m.ground = new T.MeshStandardMaterial({
    color,
    map: textures[region.groundMap],
    normalMap,
    normalScale: new T.Vector2(0.72, 0.72),
    roughness: 1,
  }));
  textures.shade = contactShade(blocks);
  ground.customProgramCacheKey = () => region.id;
  ground.onBeforeCompile = (s) => {
    if (region.id === "city") {
      s.uniforms.roadTex = { value: textures.road };
      s.uniforms.roadNormal = { value: textures["road-n"] };
      const normals = T.ShaderChunk.normal_fragment_maps.replace(
        "texture2D( normalMap, vNormalMapUv )",
        "(d<5.?texture2D(roadNormal,p*.24):texture2D(normalMap,vNormalMapUv))",
      );
      s.fragmentShader =
        "uniform sampler2D roadTex,roadNormal;\n" +
        s.fragmentShader.replace("#include <normal_fragment_maps>", normals);
    }
    s.uniforms.moisture=climate.wetness;
    s.uniforms.powder=climate.snowpack;
    s.uniforms.elapsed=climate.time;
    if (region.id!=='snow') {
      s.uniforms.rainSky = { value: assets.day };
      s.uniforms.afterDark = climate.night;
      s.fragmentShader =
        "uniform sampler2D rainSky; uniform float afterDark;\n" +
        s.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
        float wetFilm=moisture;
        ${region.id==='island'?'wetFilm=max(wetFilm,1.-smoothstep(.05,2.4,shore+.61*sin(elapsed*1.54+p.x*.18)));':''}
        float puddle=smoothstep(.17,.94,wetFilm)*smoothstep(.12,.41,1.-broad+.28*(.54-grain));
        roughnessFactor=mix(roughnessFactor,.16,puddle);`,
          )
          .replace(
            "#include <opaque_fragment>",
            `
        vec3 wetRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec3 reflection=texture2D(rainSky,vec2(.92+atan(wetRay.z,wetRay.x)*.15915,abs(wetRay.y))).rgb;
        float sheen=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        outgoingLight=mix(outgoingLight,outgoingLight*.71+reflection*(.085+.38*sheen)*(1.-.89*afterDark),puddle);
        #include <opaque_fragment>`,
          );
    }
    s.uniforms.rain = climate.rain;
    s.uniforms.shadeMask = { value: textures.shade };
    s.uniforms.grass = { value: assets.meadow };
    s.fragmentShader =
      "uniform float rain,moisture,powder,elapsed;uniform sampler2D grass,shadeMask;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
      vec2 p=vMapUv;
      float grain=texture2D(map,p*${tiling}).r;
      float broad=texture2D(map,p*.037).r;
      vec3 col=diffuseColor.rgb*grain*(.64+.54*broad);
      ${
        region.id === "island"
          ? `float shore=max(p.y-6.+sin(p.x*.07)*6.-.0028*p.x*p.x,max(28.-length(p-vec2(83.,-77.)),max(24.-length(p+vec2(78.,64.)),33.-length(p+vec2(15.,145.)))));
      float tide=.78+.58*sin(elapsed*1.54+p.x*.18)+.11*sin(p.x*2.+elapsed)+.15*grain;
      float retreat=1.-smoothstep(tide-.19,tide+.08,shore);
      float whitecap=1.-smoothstep(.013,.23,abs(shore-tide+.23*(broad-.67)));
      col*=.53+.47*smoothstep(.36,4.9,shore+grain*.85);
      col=mix(col,vec3(.14,.53,.46),retreat*.53);
      col+=vec3(.88,.95,.96)*(.46*whitecap+.23*retreat*smoothstep(.7,.92,grain));
      col=mix(col,texture2D(grass,p*.27).rgb,smoothstep(25.,38.,shore+12.*grain));`
          : ""
      }
      ${
        region.id === "desert"
          ? `col*=.94+.06*sin(p.x*2.+sin(p.y*1.2)+p.y*9.+broad*6.);
      col*=1.-.18*(1.-smoothstep(1.2,3.4,abs(p.x)+grain*1.5));`
          : ""
      }
      ${
        region.id === "snow"
          ? `float trail=1.-smoothstep(1.5,3.9,abs(p.x)+broad*1.7);
        float compaction=trail*(1.-smoothstep(14.,25.,-p.y));
        float drift=smoothstep(0.,.54,powder*1.46-.52*broad-.28*grain+.15*sin(p.x*1.7+p.y*.68));
        col*=mix(vec3(1.),vec3(.49,.58,.68)*(.76+.43*grain),compaction*(1.-drift));
        col=mix(col,vec3(.77,.87,.99)*(.87+.14*grain),drift*.84);`
          : ""
      }
      ${region.id === "city" ? roads : ""}
      ${
        region.id === "town"
          ? `col=mix(col,texture2D(grass,p*.23).rgb,smoothstep(105.,140.,length(p)+grain*9.));
        float lane=abs(mod(p.x+42.,84.)-42.);
        float damp=(1.-smoothstep(.12,1.19,abs(lane-3.44)+grain*.52))*step(-5.,p.y)*step(p.y,60.);
        col*=mix(vec3(1.),vec3(.51,.6,.48),damp);`
          : ""
      }
      float ao=texture2D(shadeMask,(p+vec2(256.25))/512.).r;
      diffuseColor.rgb=col*(1.-.31*moisture)*(1.-.47*ao);
    `,
      );
  };
  return m;
}
// Every second edge sample also belongs to the coarse grid. Interpolate the odd
// samples along that segment, so adjacent resolutions cannot open a crack.
export function terrainTile(region, cx, cz, near) {
  const step = near ? 1 : 2,
    n = SIZE / step,
    g = new T.PlaneGeometry(1, 1, n, n),
    { position, uv } = g.attributes,
    h = region.height;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = cx * SIZE - SIZE / 2 + i * step,
        z = cz * SIZE - SIZE / 2 + j * step,
        index = i + j * (n + 1);
      let y = h(x, z);
      if (near && (i === 0 || i === n) && j % 2)
        y = (h(x, z - 1) + h(x, z + 1)) / 2;
      if (near && (j === 0 || j === n) && i % 2)
        y = (h(x - 1, z) + h(x + 1, z)) / 2;
      position.setXYZ(index, x, y, z);
      uv.setXY(index, x, z);
    }
  g.computeVertexNormals();
  return g;
}
function snowfall(root, climate) {
  const rng = random(44),
    g = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 1800; i++)
    points.push(32 * rng(), 18 * rng(), 32 * rng());
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const flakes = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: climate.time,wind:climate.wind,snowing:climate.rain },
      vertexShader: gustGLSL+`uniform float time,wind,snowing;varying float opacity;void main(){
      vec3 p=position+vec3(time*1.02,-time*(1.17+.42*sin(position.z)),time*.46);
      p.xz+=windAt(position.xz,time,wind)*1.06;
      p=mod(p-cameraPosition,vec3(32.,18.,32.))-vec3(16.,9.,16.);
      opacity=smoothstep(.5,1.9,length(p))*(1.-smoothstep(10.,16.,length(p)))*smoothstep(position.x/34.,position.x/34.+.06,snowing);
      gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);gl_PointSize=clamp(29./gl_Position.w,1.,6.);}`,
      fragmentShader: `varying float opacity;void main(){gl_FragColor=vec4(.95,.98,1.,opacity*.81*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`,
    }),
  );
  flakes.frustumCulled = false;
  root.add(flakes);
}
export function tileCenter(v) {
  return Math.floor(v / SIZE + 0.5);
}
export function nearby(x, z) {
  const cells = [],
    cx = tileCenter(x),
    cz = tileCenter(z);
  for (let i = cx - 1; i <= cx + 1; i++)
    for (let j = cz - 1; j <= cz + 1; j++) cells.push(`${i},${j}`);
  return cells.sort((a, b) => {
    const dist = (id) => {
      const [i, j] = id.split(",");
      return (i * SIZE - x) ** 2 + (j * SIZE - z) ** 2;
    };
    return dist(a) - dist(b);
  });
}
export function release(group) {
  group.removeFromParent();
  // Instance buffers belong to the tile, but the GLB vertex buffers belong to the library.
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    else o.geometry?.dispose();
  });
}
export function regionWorld(region, assets, climate, { textures, library }) {
  const root = new T.Group(),
    { objects, blocks } = layout(region),
    pieces = exhibitPlan(region, blocks),
    trees=woodlandPlan(region,blocks),
    m = materials(region, assets, textures, climate, blocks),
    tracks = footprints(region, m.ground, climate),
    cells = new Map(),
    active = new Map();
  const cover=groundCover(root,region,climate,blocks);
  const woods=forest(root,assets,climate,()=>{},trees);
  const streetTrees=objects.filter(o=>o.model===shadeTree||o.model===willow).map(o=>({...o,oak:true,h:o.scale*6}));
  leafDrift(root,climate,trees.concat(streetTrees),region.height);
  ridgelines(root,region.id,assets,climate);
  if(region.id==='island')seaSpray(root,climate);
  practicals(root, objects, region.id, m, textures, climate);
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) cells.set(`${i},${j}`, { i, j, items: [] });
  for (const obj of objects)
    cells.get(`${tileCenter(obj.x)},${tileCenter(obj.z)}`)?.items.push(obj);
  // The silhouette layer (cliffs, doorways and moored ship) cannot pop when a
  // traveller crosses a cell. Smaller props share the normal near-tile lifetime.
  const ship = new T.Group();
  const distant = new Map(),
    bases = kit(true);
  for (const o of pieces) {
    if (o.name === "dutch_ship_medium") {
      ship.position.set(o.x, o.y, o.z);
      ship.rotation.y = o.yaw;
      ship.userData.waterline = o.y;
      library.attach(
        ship,
        new Map([[o.name, [{ ...o, x: 0, y: 0, z: 0, yaw: 0 }]]]),
        m,
        false,
      );
      ship.add(topsails(o.scale, m));
      root.add(ship);
    } else if (o.always) {
      if (o.name === "bronze_whale_statue") plinth(bases, o);
      if (!distant.has(o.name)) distant.set(o.name, []);
      distant.get(o.name).push(o);
    } else
      cells
        .get(`${tileCenter(o.x)},${tileCenter(o.z)}`)
        ?.items.push({ ...o, model: o.name, nearOnly: true });
  }
  root.add(bases.finish(m));
  library.attach(root, distant, m, true);
  function tile({ i, j, items }, near) {
    const k = kit(near),
      batches = new Map();
    for (const o of items) {
      if (!near && o.nearOnly) continue;
      const name =
        o.model === rock
          ? assets.rocks[o.variant % assets.rocks.length]
          : modelName(o, near);
      if (name) {
        if (near && typeof o.model === "function")
          k.place(o.x, o.y, o.z, o.yaw, o.scale, () => joinery(k, o));
        if (!batches.has(name)) batches.set(name, []);
        batches.get(name).push(o);
        continue;
      }
      k.place(o.x, o.y, o.z, o.yaw, o.scale, () => o.model(k, o.variant));
    }
    if (near) scatterDetails(region, { i, j }, k, items);
    const group = k.finish(m),
      terrain = new T.Mesh(terrainTile(region, i, j, near), m.ground);
    // These three photographed meshes are owned by loadNature, not the region.
    for (const [source, placements] of batches)
      if (source.isMesh) {
        const rocks = new T.InstancedMesh(
          source.geometry,
          source.material,
          placements.length,
        );
        const transform = new T.Matrix4(),
          size = new T.Vector3();
        placements.forEach(({ x, y, z, yaw, scale }, index) =>
          rocks.setMatrixAt(
            index,
            transform
              .makeRotationY(yaw)
              .scale(size.setScalar(scale))
              .setPosition(x, y, z),
          ),
        );
        rocks.castShadow = rocks.receiveShadow = near;
        group.add(rocks);
        batches.delete(source);
      }
    library.attach(group, batches, m, near);
    terrain.receiveShadow = near;
    group.add(terrain);
    group.name = `${region.id}/${i}/${j}/${near ? "detail" : "horizon"}`;
    root.add(group);
    return group;
  }
  for (const cell of cells.values()) cell.far = tile(cell, false);
  let drifts;
  if (region.id === "snow") {
    drifts=driftBanks(root,region,climate,textures.snow);
    mountains(root, assets, climate, climate.tint);
    snowfall(root, climate);
  }
  let previous = "",
    queue = [];
  function stream(pos) {
    const key = `${tileCenter(pos.x)},${tileCenter(pos.z)}`;
    if (previous !== key) {
      queue = nearby(pos.x, pos.z);
      for (const [id, group] of active)
        if (!queue.includes(id)) {
          release(group);
          active.delete(id);
          cells.get(id).far.visible = true;
        }
      queue = queue.filter((id) => !active.has(id));
      previous = key;
    }
    // The player tile is first, even after teleporting. Spread neighbours over frames.
    if (queue.length) {
      const id = queue.shift(),
        cell = cells.get(id);
      active.set(id, tile(cell, true));
      cell.far.visible = false;
    }
  }
  const traffic = region.id === "city" ? cityTraffic(root, library, m) : null;
  let interior;
  function dispose() {
    interior?.dispose();
    woods.dispose();cover.dispose();
    release(root);
    const all = new Set(Object.values(m));
    root.traverse((o) => {
      if (o.material && !o.isInstancedMesh) all.add(o.material);
    });
    tracks?.dispose();
    library.dispose();
    all.forEach((mat) => mat.dispose());
    Object.values(textures).forEach((map) => map.dispose());
    cells.clear();
    active.clear();
  }
  return {
    root,
    blocks,
    active,
    interior: () => (interior ??= venueRoom(region, assets, library, m)),
    update: (t, pos) => {
      stream(pos);
      drifts?.();
      woods(t,0,pos);cover.update(pos);
      traffic?.(t, pos);
      if (ship.parent) {
        ship.position.y = ship.userData.waterline + 0.069 * Math.sin(t * 0.87);
        ship.rotation.x =
          (0.011 + 0.015 * climate.rain.value) * Math.sin(t * 0.71);
      }
    },
    step: tracks?.step,
    movingCars: traffic?.cars,
    obstacles: trees.map(o=>[o.x,o.z,.026*o.h]),
    resolve: (p) => resolve(blocks, p),
    dispose,
  };
}
