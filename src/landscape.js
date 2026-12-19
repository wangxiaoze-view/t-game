import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import reliefUrl from "./nature/alps.bin?url";
import stoneUrl from "./nature/rocks.glb?url";
import { height, shore, smooth, trails } from "./world.js";
import { atmosphere } from "./weather.js";
import { mountains } from "./alps.js";

// Load once, before the first frame and before the progress overlay is removed.
export async function loadNature() {
  const loader = new T.TextureLoader();
  const files = import.meta.glob("./nature/*.webp", {
    eager: true,
    query: "?url",
    import: "default",
  });
  const textures = {};
  const [rocks, relief] = await Promise.all([
    new GLTFLoader().loadAsync(stoneUrl),
    fetch(reliefUrl).then((r) => r.arrayBuffer()),
    ...Object.entries(files).map(async ([file, url]) => {
      const name = file.split("/").pop().split(".")[0];
      const map = await loader.loadAsync(url);
      if (!["grain", "waves", "flow", "scree", "strata"].includes(name))
        map.colorSpace = T.SRGBColorSpace;
      map.wrapS = T.RepeatWrapping;
      if (
        !["day", "sunset", "cloud", "alpine", "pine", "oak", "blades"].includes(
          name,
        )
      )
        map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      textures[name] = map;
    }),
  ]);
  if (relief.byteLength !== 1024 * 105)
    throw new Error("Invalid alpine elevation grid");
  return {
    ...textures,
    rocks: rocks.scene.children,
    relief: new Uint8Array(relief),
  };
}

// The paths are a splat mask, not floating geometry. All junctions share ground normals.
function paths() {
  const c = document.createElement("canvas");
  c.width = c.height = 2048;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.scale(4, 4);
  ctx.translate(256, 288);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const line of trails) {
    const curve = new T.CatmullRomCurve3(
      line.map(([x, z]) => new T.Vector3(x, 0, z)),
    );
    ctx.beginPath();
    for (const p of curve.getSpacedPoints(Math.ceil(curve.getLength() * 2)))
      ctx.lineTo(p.x, p.z);
    for (let j = 5; j >= 0; j--) {
      ctx.strokeStyle = `rgb(${255 - j * 45},0,0)`;
      ctx.lineWidth = (line === trails[0] ? 3.02 : 2.2) + j * 0.34;
      ctx.stroke();
    }
  }
  const mask = new T.CanvasTexture(c);
  mask.flipY = false;
  return mask;
}
function valley(scene, { meadow, trail, cliff,day }, climate) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    map: meadow,
  });
  const mask = paths();
  // Share the painted trail boundary with vegetation. Green stores canopy contact shade.
  const ctx = mask.image.getContext("2d");
  const pixels = ctx.getImageData(0, 0, 2048, 2048).data;
  climate.pathAt = (x, z) =>
    pixels[(Math.floor((x + 256) * 4) + 2048 * Math.floor((z + 288) * 4)) * 4] /
    255;
  const brush = document.createElement("canvas");
  brush.width = brush.height = 48;
  const b = brush.getContext("2d"),
    shade = b.createRadialGradient(24, 24, 0, 24, 24, 24);
  shade.addColorStop(0, "#00f000");
  shade.addColorStop(1, "#000000");
  b.fillStyle = shade;
  b.fillRect(0, 0, 48, 48);
  ctx.globalCompositeOperation = "lighter";
  climate.shade = (x, z, r) => ctx.drawImage(brush, x - r, z - r, r * 2, r * 2);
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      mask: { value: mask },
      trail: { value: trail },
      rain: climate.wetness,
      dark:climate.night,
      reflectedSky:{value:day},
      cliff: { value: cliff },
      sunDir: climate.sunDir,
      cloudTime: climate.time,
      cover: climate.cover,
      field: climate.field,
      volumeEnabled: climate.volumeEnabled,
    });
    s.fragmentShader =
      "uniform bool volumeEnabled; uniform sampler3D field; uniform sampler2D mask,trail,cliff,reflectedSky; uniform float dark,rain,cloudTime,cover; uniform vec3 sunDir;\n" +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      vec2 p=vMapUv;
      vec3 turf=texture2D(map,p*.276).rgb;
      vec3 gravel=texture2D(trail,p*.293).rgb;
      float fleck=turf.g+.67*gravel.r-.54;
      vec2 info=texture2D(mask,(p+vec2(256.,288.))/512.).rg;
      float soil=smoothstep(.14,.86,info.r+fleck*.85);
      vec3 grassColor=turf*(.7+texture2D(map,p*.057).g)*1.38;
      vec3 land=mix(grassColor*vColor.rgb,gravel*1.2,soil);
      vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix);
      float slope=1.-smoothstep(.45,.83,wn.y+fleck*.23);
      if(slope>0.){
        float y=(cameraPosition - (vec4(vViewPosition,0.)*viewMatrix).xyz).y;
        vec2 face=vec2(p.x+p.y*.31,y)*.17;
        vec3 rock=mix(texture2D(cliff,face).rgb,texture2D(cliff,vec2(p.y,y)*.17).rgb,abs(wn.x));
        land=mix(land,rock*vec3(.93,.96,.97),slope);
      }
      vec2 shadeUv=(p+sunDir.xz*136./max(.16,sunDir.y)-vec2(1.55,.48)*cloudTime)/389.;
      float shade=volumeEnabled ? smoothstep(.56,.8,texture(field,vec3(shadeUv.x,136./231.,shadeUv.y)).r) : 0.;
      diffuseColor.rgb=land*(1.-.3*rain)*(1.-.64*info.g)*(1.-shade*.16*(1.-cover));
    `,
        )
        .replace("#include <color_fragment>", "")
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          float pocket=texture2D(trail,p*.073).r;
          float sheen=rain*smoothstep(.08,.29,pocket+.13*fleck)*mix(.19,1.,soil)*(1.-slope);
          roughnessFactor=mix(roughnessFactor,.19,sheen);`)
        .replace('#include <opaque_fragment>',`
          if(sheen>.01){
            vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
            vec3 sky=texture2D(reflectedSky,vec2(.93+atan(ray.z,ray.x)*.15915,abs(ray.y))).rgb;
            outgoingLight+=sky*sheen*(.06+.33*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.))*(1.-dark*.94);
          }
          #include <opaque_fragment>`);
  };
  // Fine grid in the valley; the border is well beyond the playable area.
  const grid = (min, max, lo, hi) => {
    const list = [];
    for (let i = min; i <= max; i += i < lo || i >= hi ? 2 : 1) list.push(i);
    return list;
  };
  const xs = grid(-256, 256, -128, 128),
    zs = grid(-288, 224, -136, 128);
  const g = new T.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1);
  const { position, uv } = g.attributes,
    colors = [];
  for (const z of zs)
    for (const x of xs) {
      const y = height(x, z),
        d = shore(x, z),
        i = colors.length / 3;
      position.setXYZ(i, x, y, z);
      uv.setXY(i, x, z);
      const n =
        0.5 +
        0.24 * Math.sin(x * 0.26 + z * 0.11) +
        0.26 * Math.cos(z * 0.5 - x * 0.14);
      const trees = smooth((y - 7) / 21),
        sand = 1 - smooth((d - 0.4) / 2);
      colors.push(
        (0.61 + n * 0.65) * (1 - 0.7 * trees) + sand * 1.6,
        (0.88 + 0.2 * n) * (1 - 0.48 * trees) + sand * 0.35,
        0.65 + n * 0.24 + trees * 0.23 + sand * 1.35,
      );
    }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const terrain = new T.Mesh(g, material);
  terrain.receiveShadow = true;
  scene.add(terrain);
}
export function landscape(scene, assets, sun, ambient) {
  const tint = new T.Color();
  const climate = atmosphere(scene, assets, sun, ambient, tint);
  climate.buildValley = (parent) => {
    mountains(parent, assets, climate, tint);
    valley(parent, assets, climate);
  };
  return climate;
}
