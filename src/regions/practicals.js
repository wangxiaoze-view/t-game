import * as T from "three";
import { lanterns, laneHouse, pagoda } from "./town.js";
import { chalet, chapel } from "./snow.js";
import { stall, arch } from "./desert.js";
import { bungalow } from "./coast.js";
import { highrise } from "./city.js";

// Local anchors follow the same placement transforms as the facade GLBs.
// Radius is the footprint of the light, not the rendered fixture size.
export function lightAnchors(objects) {
  const lamps = [];
  for (const { model, x, y, z, yaw, scale } of objects) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    function add(u, h, v, r, power, glow = 0) {
      lamps.push({
        x: x + scale * (u * c + v * s),
        y: y + h * scale,
        z: z + scale * (v * c - u * s),
        r,
        power,
        glow,
      });
    }
    if (model === "street_lamp_01") add(0, 3.22, 0, 6.45, 1, 0.58);
    if (model === "wooden_lantern_01") add(0, 0.21, 0, 2.91, 0.92, 0.39);
    if (model === lanterns)
      for (let j = -4; j <= 4; j += 2)
        add(j * 1.35, 4.03 + 0.049 * j * j, 0, 4.55, 0.32, 0.78);
    if (model === laneHouse)
      for (const j of [-1, 1]) add(j * 3.68, 2.44, 5.09, 4.33, 0.84, 0.71);
    if (model === pagoda)
      for (let j = 0; j < 6; j++)
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            add(
              a * (5 - j * 0.49),
              3.9 + j * 4.1,
              b * (5.53 - j * 0.5),
              5,
              j ? 0 : 1,
              0.72,
            );
    if (model === chalet)
      for (const j of [-1, 1]) add(j * 2.59, 2.24, 4.16, 5.1, 0.93);
    if (model === chapel)
      for (const j of [-1, 1]) add(j * 3.98, 3.48, 7.15, 5.89, 1);
    if (model === arch) for (const j of [-1, 1]) add(j * 4.35, 2, 1.85, 6, 1);
    if (model === stall) add(0, 2.2, 1.9, 4, 0.88);
    if (model === bungalow)
      for (const j of [-1, 1]) add(j * 3.35, 2.43, 3.6, 4.19, 0.89, 0.53);
    if (model === highrise)
      for (const j of [-1, 1]) {
        add(j * 8.5, 3.4, 0, 5.4, 0.84);
        add(0, 3.4, j * 8.5, 5.4, 0.84);
      }
  }
  return lamps;
}
function lightmap(lamps) {
  const size = 1024,
    pixels = new Uint8Array(size * size);
  for (const { x, z, r, power } of lamps) {
    if (!power) continue;
    const cx = x * 2 + 512,
      cy = z * 2 + 512,
      rr = r * 2;
    for (let j = Math.floor(cy - rr); j < cy + rr; j++)
      for (let i = Math.floor(cx - rr); i < cx + rr; i++) {
        const d = ((i - cx) ** 2 + (j - cy) ** 2) / (rr * rr);
        if (d > 1 || i < 0 || j < 0 || i >= size || j >= size) continue;
        const k = i + j * size;
        pixels[k] = Math.min(
          255,
          pixels[k] + (218 * power * (1 - d) ** 2) / (1 + 1.5 * d),
        );
      }
  }
  const tex = new T.DataTexture(pixels, size, size, T.RedFormat);
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
// Avoid hundreds of point lights, including on the planar reflection pass. One
// projected irradiance field lights the street; emissive windows feed HDR bloom.
export function practicals(root, objects, id, m, textures, climate) {
  const lamps = lightAnchors(objects);
  textures.irradiance = lightmap(lamps);
  const sunset = `max(nightLevel,heat*.64)`;
  function inject(mat, src, key) {
    const previous = mat.onBeforeCompile;
    mat.customProgramCacheKey = () => `${id}:lamps:${key}`;
    mat.onBeforeCompile = function (shader, renderer) {
      previous.call(this, shader, renderer);
      Object.assign(shader.uniforms, {
        nightLevel: climate.night,
        heat: climate.warm,
        lampMap: { value: textures.irradiance },
      });
      shader.fragmentShader =
        "uniform float nightLevel,heat; uniform sampler2D lampMap;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `${src}\n#include <opaque_fragment>`,
        );
    };
  }
  inject(
    m.ground,
    `
    float intensity=texture2D(lampMap,(p+vec2(256.25))/512.).r;
    outgoingLight+=vec3(1.,.49,.16)*${sunset}*intensity*(.18+diffuseColor.rgb*1.75);
  `,
    "stone",
  );
  const red =
    id === "town"
      ? `float lantern=step(.52,vColor.r)*step(vColor.g,.07)*step(vColor.b,.04);
    outgoingLight+=lantern*vec3(1.71,.167,.025)*${sunset};`
      : "";
  if (id !== "city")
    inject(
      m.paint,
      `
    ${red}
    float amber=step(.59,vColor.r)*step(.25,vColor.g)*step(vColor.b,.33);
    outgoingLight+=amber*vec3(1.28,.615,.157)*${sunset};
  `,
      "frame",
    );
  if (id === "snow" || id === "island")
    inject(m.glass, `outgoingLight+=vec3(1.,.511,.13)*${sunset}*.87;`, "glass");
  for (const [key, mat] of Object.entries(m))
    if (key.startsWith("sign"))
      inject(mat, `outgoingLight+=diffuseColor.rgb*${sunset}*1.5;`, "sign");
  const pos = [],
    scale = [];
  for (const l of lamps)
    if (l.glow) {
      pos.push(l.x, l.y, l.z);
      scale.push(l.glow);
    }
  if (!pos.length) return;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("size", new T.Float32BufferAttribute(scale, 1));
  const halos = new T.Points(
    geometry,
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      uniforms: { nightLevel: climate.night, heat: climate.warm },
      vertexShader: `attribute float size;varying float falloff;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);float dist=length(p.xyz);
      p.xyz-=normalize(p.xyz)*size*.71;
      falloff=(1.-smoothstep(39.,98.,dist))*smoothstep(.9,2.,dist);
      gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*1800.*projectionMatrix[1][1]/max(1.,-p.z),1.,205.);}`,
      fragmentShader: `uniform float nightLevel,heat;varying float falloff;
    void main(){float d=length(gl_PointCoord-.5)*2.;
      float power=exp(-d*6.)+.07*exp(-d*3.);
      gl_FragColor=vec4(vec3(1.,.42,.087),power*${sunset}*falloff*.7);
      #include <colorspace_fragment>
    }`,
    }),
  );
  halos.renderOrder = 4;
  root.add(halos);
}
