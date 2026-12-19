import { random } from "../world.js";
import { shadeTree,willow } from './layout.js';
import { palm } from './coast.js';
import { fir } from './snow.js';
const canopy=new Set([palm,shadeTree,willow,fir]);
import { sides, tau } from "./kit.js";

// Break up identical facades using world-anchored perlin-like stains and dark
// timber at the base. Keep the vertex-colour channels used by night lights intact.
export function weatherFacades(m, id) {
  for (const name of ["wood", "blocks", "stone", "straw", "tile", "lime"]) {
    const material = m[name];
    if (!material) continue;
    const strength = id === "city" ? 0.095 : id === "desert" ? 0.36 : 0.24;
    material.customProgramCacheKey = () => `patina/${id}/${name}`;
    material.onBeforeCompile = (s) => {
      s.fragmentShader =
        `
        float stainHash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
        float stain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(stainHash(i),stainHash(i+vec2(1.,0.)),f.x),mix(stainHash(i+vec2(0.,1.)),stainHash(i+1.),f.x),f.y);}
      ` +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec3 wallPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 wallUv=vec2(wallPoint.x+wallPoint.z,wallPoint.y);
        float patina=stain(wallUv*vec2(2.7,.49))*.55+stain(wallUv*vec2(11.,2.1))*.45;
        float dampBase=1.-smoothstep(.03,.84,wallPoint.y-${id === "snow" ? "3.0" : id === "desert" ? "1.42" : "1.2"}+.39*patina);
        diffuseColor.rgb*=1.045-${strength}*(patina*.71+.85*dampBase);
        diffuseColor.rgb*=mix(vec3(.97,.94,.91),vec3(1.06,1.025,.99),stain(wallPoint.xz*.065));`,
        );
    };
  }
}

// Small objects are generated only for detailed chunks. They are seeded in world
// space, so a tile can be evicted and restored without moving the clumps around.
export function scatterDetails(region, cell, k, objects) {
  if (!k.detailed) return;
  const rng = random(9271 + cell.i * 637 + cell.j * 193);
  const x0 = cell.i * 48 - 24,
    z0 = cell.j * 48 - 24;
  const theme = region.id;
  const avoid = (x, z) =>
    objects.some(
      (o) =>
        o.w && Math.abs(x - o.x) < o.w + 0.64 && Math.abs(z - o.z) < o.d + 0.64,
    );
  const slope = (x, z) =>
    Math.max(
      Math.abs(region.height(x + 0.35, z) - region.height(x - 0.35, z)),
      Math.abs(region.height(x, z + 0.35) - region.height(x, z - 0.35)),
    );
  const blade = (x, y, z, h, w, a, c) => {
    const dx = w * Math.cos(a),
      dz = w * Math.sin(a),
      tx = 0.2 * h * Math.sin(a),
      tz = 0.2 * h * Math.cos(a);
    k.sheet(
      [x - dx, y, z - dz],
      [x + dx, y, z + dz],
      [x + tx, y + h, z + tz],
      [x + tx, y + h, z + tz],
      c,
      "paint",
    );
  };
  // Dense planted beds at the bases of trees; a separate scatter handles wild growth.
  for (const o of objects) {
    if (!canopy.has(o.model)) continue;
    if (theme === "city" && Math.abs(o.x - 48 * Math.round(o.x / 48)) < 5.4)
      continue;
    const radius = theme === "city" ? 0.56 : 1.12;
    for (let n = 0; n < 18; n++) {
      const a = n * 2.4,
        r = 0.23 + radius * rng(),
        x = o.x + r * Math.cos(a),
        z = o.z + r * Math.sin(a),
        y = region.height(x, z);
      if (y < 0.16 || region.onDock(x, z)) continue;
      const h = 0.13 + rng() * 0.28;
      for (let j = 0; j < 5; j++)
        blade(
          x,
          y - 0.022,
          z,
          h * (0.64 + 0.63 * rng()),
          0.024 + j * 0.004,
          a + j * 1.27,
          theme === "snow"
            ? 0xa4b5ae
            : theme === "desert"
              ? 0xa99856
              : j % 2
                ? 0x528443
                : 0x7e9f44,
        );
      if (n % 3 || theme === "snow" || theme === "desert") continue;
      const crown = y + h + 0.041;
      k.beam([x, y, z], [x, crown, z], 0.009, 0x527838);
      for (let j = 0; j < 5; j++) {
        const u = a + (j * tau) / 5,
          dx = 0.052 * Math.cos(u),
          dz = 0.052 * Math.sin(u);
        k.sheet(
          [x, crown, z],
          [x + dx * 0.68 + dz * 0.55, crown + 0.014, z + dz * 0.68 - dx * 0.55],
          [x + dx * 1.5, crown + 0.036, z + dz * 1.5],
          [x + dx * 0.68 - dz * 0.55, crown + 0.014, z + dz * 0.68 + dx * 0.55],
          n % 2 ? 0xf4b064 : 0xfff6dc,
          "paint",
        );
      }
    }
  }
  for (let i = 0; i < 148; i++) {
    const x = x0 + rng() * 48,
      z = z0 + rng() * 48;
    const y = region.height(x, z);
    if (y < 0.24 || region.onDock(x, z) || slope(x, z) > 0.51 || avoid(x, z))
      continue;
    const band =
      theme === "city"
        ? Math.min(
            Math.abs(x - 48 * Math.round(x / 48)),
            Math.abs(z - 48 * Math.round(z / 48)),
          )
        : 0;
    const dist = Math.hypot(x, z);
    if (theme === "city" && band < 5.48) continue;
    if (theme === "town" && Math.abs(z + 22) < 7.5) continue;
    if (theme === "snow" && Math.abs(x) < 3.8 && z > -20) continue;
    if (theme === "desert" && Math.abs(x) < 3.1 && z < 35 && z > -35) continue;
    if (theme === "island" && Math.abs(x) < 2.5 && z < 19) continue;
    const r = rng();
    if (theme === "snow") {
      if (r < 0.58) continue;
      const h = 0.16 + 0.22 * rng();
      k.ball(
        x,
        y - 0.035,
        z,
        0.28 + 0.37 * rng(),
        h,
        0.25 + 0.38 * rng(),
        0xe7f4ff,
        true,
        "snow",
      );
      if (r > 0.88)
        for (const s of sides)
          k.beam(
            [x, y, z],
            [x + s * 0.18, y + 0.18 + rng() * 0.34, z + 0.08],
            0.014,
            0x6f5345,
          );
    } else if (theme === "desert") {
      if (r < 0.55) continue;
      const rock = rng();
      if (rock > 0.54)
        k.ball(
          x,
          y - 0.016,
          z,
          0.072 + 0.16 * rng(),
          0.04 + 0.08 * rng(),
          0.12 + 0.17 * rng(),
          0xc28f61,
          true,
          "cliff",
        );
      else
        for (let j = 0; j < 6; j++)
          blade(
            x,
            y,
            z,
            0.17 + rng() * 0.27,
            0.017 + rng() * 0.012,
            j * 2.4,
            0xa69d57,
          );
      if (r > 0.94 && dist > 9) {
        k.post(x, y + 0.4, z, 0.11, 0.8, 0x4b7c46, 0.9, 8, "paint");
        for (let j = 0; j < 3; j++)
          k.beam(
            [x, y + 0.22 + j * 0.12, z],
            [
              x + 0.23 * Math.cos(j * 2.1),
              y + 0.41 + j * 0.12,
              z + 0.23 * Math.sin(j * 2.1),
            ],
            0.045,
            0x5b8c4c,
          );
      }
    } else if (theme === "island") {
      if (r < 0.32) continue;
      const edge = y < 1.33;
      if (edge && r < 0.7)
        k.ball(
          x,
          y + 0.015,
          z,
          0.063 + 0.039 * rng(),
          0.028,
          0.047,
          0xf4d5ae,
          true,
          "paint",
        );
      else
        for (let j = 0; j < 8; j++)
          blade(
            x,
            y,
            z,
            (edge ? 0.12 : 0.24) + rng() * 0.22,
            0.018 + rng() * 0.024,
            j * 2.4 + rng(),
            j % 2 ? 0x4f923e : 0x6aaf4b,
          );
    } else if (theme === "town") {
      if (r < 0.61) continue;
      // Fallen leaves and moss hug the edge of the canal, not the walking lane.
      const edge = Math.abs(z + 22) < 13;
      if (!edge && Math.abs(x - Math.round(x / 84) * 84) < 4.5) continue;
      if (edge)
        for (let j = 0; j < 4; j++)
          blade(x, y, z, 0.11 + 0.09 * rng(), 0.016, j * 2.4, 0x4c8135);
      for (let j = 0; j < 3; j++) {
        const a = rng() * tau,
          xx = x + 0.21 * Math.cos(a),
          zz = z + 0.21 * Math.sin(a);
        k.sheet(
          [xx - 0.056, y + 0.013, zz],
          [xx, y + 0.02, zz + 0.034],
          [xx + 0.058, y + 0.012, zz],
          [xx, y + 0.021, zz - 0.036],
          j === 0 ? 0xc99948 : 0x77873f,
          "paint",
        );
      }
    } else if (theme === "city") {
      const park = Math.hypot(x - 72, z - 24) < 13.5;
      if (!park || r < 0.37) continue;
      for (let j = 0; j < 6; j++)
        blade(x, y, z, 0.12 + 0.13 * rng(), 0.021, j * 2.4, 0x3c813e);
      if (r > 0.8) {
        k.beam([x, y, z], [x, y + 0.21, z], 0.009, 0x4a8443);
        k.ball(
          x,
          y + 0.21,
          z,
          0.05,
          0.047,
          0.05,
          [0xf6d56c, 0xffefcf, 0xd9775d][i % 3],
        );
      }
    }
  }
}
