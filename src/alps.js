import * as T from "three";
import { smooth } from "./world.js";

// The height field wraps in azimuth. Keep all displacement in this periodic
// coordinate system so that adjacent sectors have identical boundary vertices.
function elevation(grid, column, row) {
  const i = Math.floor(column),
    k = Math.floor(row),
    t = column - i,
    f = row - k;
  const a = k * 1024 + (i % 1024),
    b = k * 1024 + ((i + 1) % 1024);
  let h = grid[a] * (1 - t) + grid[b] * t;
  if (f) h += f * (grid[a + 1024] * (1 - t) + grid[b + 1024] * t - h);
  return h * 0.465 - 9.3;
}
function ridge(x, z) {
  const q = x * 0.086 + z * 0.046 + Math.sin(z * 0.16) * 0.54;
  const seams = Math.abs(
    Math.sin(q * 2.7 + 0.8 * Math.cos(q * 4.1 + z * 0.21)),
  );
  return (
    Math.sin(q * 1.4 + Math.sin(z * 0.12)) * 1.68 +
    (seams - 0.59) * 2.63 +
    0.84 * Math.cos(x * 0.67 - z * 0.48 + seams * 3) +
    0.38 * Math.sin(x * 1.78 + z * 0.81)
  );
}

export function rangeSector(grid, sector) {
  // The nearest ramparts get two subdivisions per DEM sample. Retain the
  // original depth spacing past the first two ridgelines.
  const cols = 128,
    rows = 164;
  const geo = new T.PlaneGeometry(1, 1, cols, rows);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const j = (((i % (cols + 1)) + sector * cols) * 0.5) % 1024,
      row = Math.floor(i / (cols + 1)),
      k = row <= 120 ? row * 0.5 : row - 60;
    const angle = ((j - 388) * 2 * Math.PI) / 1024,
      dx = Math.sin(angle),
      dz = -Math.cos(angle);
    const foot = Math.min(205 / Math.abs(dx), 179 / Math.abs(dz));
    const r = foot + ((490 - foot) * k) / 104;
    const x = dx * r,
      z = dz * r - 33;
    const h = elevation(grid, j, k);
    const detail = smooth((h - 20) / 27);
    // Push outward as well as up: vertical cliffs need actual ribs in silhouette.
    const spur = ridge(x + 0.085 * h, z - 0.061 * h) * detail;
    position.setXYZ(i, x + dx * spur * 0.49, h + spur, z + dz * spur * 0.49);
    uv.setXY(i, j === 0 && sector === 15 ? 1 : j / 1024, 1 - k / 104);
  }
  // In polar coordinates the plane's row axis points away from the centre.
  const index = geo.index.array;
  for (let i = 0; i < index.length; i += 3) {
    const v = index[i];
    index[i] = index[i + 1];
    index[i + 1] = v;
  }
  geo.computeVertexNormals();
  return geo;
}

// Project rock along the face, rather than stretching the top-down relief map
// down a vertical wall. Use the DEM's baked lighting for broad glacial valleys.
const surface = `
  vec3 p=vAlps;
  vec3 n=normalize(vSlope);
  vec3 weights=pow(abs(n),vec3(4.));
  weights/=max(.001,dot(weights,vec3(1.)));
  float fine=dot(weights,vec3(texture2D(scree,p.zy*.041).r,
        texture2D(scree,p.xz*.041).r,texture2D(scree,p.xy*.041).r));
  vec2 face=vec2(atan(p.x,-p.z-33.)*238.,p.y);
  // A warped erosion field: transverse shading, chutes, sharp crests.
  vec3 folds=texture2D(strata,face*vec2(.00936206,.0103)).rgb;
  float fracture=texture2D(scree,(face+vec2(.16*p.y,.12*face.x))*.0107).r;
  float ledge=texture2D(scree,face*vec2(.008,.043)+fracture*.022).r;
  vec3 relief=texture2D(map,vMapUv).rgb;
  float light=clamp(.19+.64*dot(n,alpineSun)+.13*(relief.b-.4)+.61*(folds.r-.5),.02,1.);
  float facet=clamp(.48+(fine-.5)*1.16+(ledge-.5)*.77+(fracture-.5)*.51,0.,1.);
  vec3 granite=mix(vec3(.012,.021,.037),vec3(.26,.26,.27),facet*facet)*(.26+light+folds.r*.52);
  // Snow collects on ledges and in the lighter gullies. Exposed near-vertical
  // rock ribs still show through the snow cap; lower tongues break up the line.
  float deposit=p.y+(n.y-.63)*30.+(relief.b-.53)*15.+(facet-.5)*21.+(fracture-.5)*29.;
  float shelf=n.y+.28*(facet-.52)+.0044*(p.y-56.)+.41*(folds.g-.48)+.14*folds.b;
  float snow=smoothstep(43.,55.,deposit+folds.g*6.)*smoothstep(.37,.68,shelf);
  vec3 ice=mix(vec3(.135,.235,.399),vec3(.975,.99,1.),clamp(light+.24*(facet-.55),0.,1.));
  vec3 cliff=mix(granite,ice,snow);
  diffuseColor.rgb*=mix(relief,cliff,smoothstep(17.,37.,p.y)*.94);
`;
export function mountains(
  scene,
  { relief, alpine, scree, strata },
  climate,
  tint,
) {
  const material = new T.MeshBasicMaterial({ map: alpine, side: T.DoubleSide });
  material.color = tint;
  material.onBeforeCompile = (s) => {
    s.uniforms.strata = { value: strata };
    s.uniforms.scree = { value: scree };
    s.uniforms.alpineSun = climate.sunDir;
    s.uniforms.mist = climate.rain;
    const varyings = "varying vec3 vAlps,vSlope;\n";
    s.vertexShader =
      varyings +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      vAlps=position; vSlope=normal;`,
      );
    s.fragmentShader =
      varyings +
      "uniform sampler2D scree,strata; uniform vec3 alpineSun; uniform float mist;\n" +
      s.fragmentShader.replace("#include <map_fragment>", surface).replace(
        "#include <fog_fragment>",
        `
        #ifdef USE_FOG
        float optical=fogDensity*vFogDepth*(.92-.34*mist);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-optical*optical));
        #endif`,
      );
  };
  for (let i = 0; i < 16; i++) {
    const sector = new T.Mesh(rangeSector(relief, i), material);
    sector.name = "Alps " + i;
    scene.add(sector);
  }
}
