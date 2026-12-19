import * as T from "three";
import { random, smooth } from "./world.js";

// Tileable fBm. Bake the octaves once; each ray step is a single trilinear lookup.
export function cloudField() {
  const n = 64,
    rng = random(419),
    field = new Float32Array(n * n * n);
  for (let size = 4; size <= n; size *= 2) {
    const values = Float32Array.from({ length: size ** 3 }, () => rng() - 0.5);
    const weight = (4 / size) ** 0.73;
    const stride = n / size;
    const mix = (a, b, f) => a + f * (b - a);
    for (let z = 0, i = 0; z < n; z++) {
      const k = Math.floor(z / stride),
        fz = smooth(z / stride - k);
      for (let y = 0; y < n; y++) {
        const j = Math.floor(y / stride),
          fy = smooth(y / stride - j);
        const a = (k * size + j) * size,
          b = (k * size + ((j + 1) % size)) * size;
        const c = (a + size * size) % values.length,
          d = (b + size * size) % values.length;
        const sample = (x) =>
          mix(
            mix(values[a + x], values[b + x], fy),
            mix(values[c + x], values[d + x], fy),
            fz,
          );
        for (let x = 0; x < n; x++) {
          const l = Math.floor(x / stride);
          field[i++] +=
            weight *
            mix(sample(l), sample((l + 1) % size), smooth(x / stride - l));
        }
      }
    }
  }
  const texture = new T.Data3DTexture(
    Uint8Array.from(field, (v) => T.MathUtils.clamp(127 + v * 184, 0, 255)),
    n,
    n,
    n,
  );
  texture.format = T.RedFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = T.RepeatWrapping;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const cloudShader = `
uniform sampler3D field;
uniform bool detailed;
float density(vec3 p){
  float h=clamp((p.y-116.)/58.,0.,1.);
  float shape=smoothstep(0.,.19,h)*(1.-smoothstep(.43,1.,h));
  vec3 uv=(p-vec3(1.55,0.,.48)*time)/vec3(389.,231.,389.);
  return max(0.,texture(field,uv).r+shape*.26-.855+cover*.185);
}
vec3 atmosphereColor(vec3 dir){
  vec3 background=skyColor(dir);
  float facing=clamp(dot(dir,sunDir),0.,1.);
  vec3 sunlight=mix(vec3(1.,.95,.81),vec3(1.,.57,.23),warm);
  background+=(1.-night)*sunlight*(pow(facing,23.)*.22+pow(facing,520.)*.63+smoothstep(.99987,.99994,facing)*3.)*(1.-cover);
  if(!detailed || dir.y<.103)return background;
  float stepY=58./16.;
  float offset=.24+.52*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float trans=1.;vec3 scattered=vec3(0.);
  vec3 shadow=mix(vec3(.405,.515,.64),vec3(.47,.365,.368),warm)*(1.-.62*cover);
  for(int i=0;i<16;i++){
    float y=116.+(float(i)+offset)*stepY;
    vec3 p=cameraPosition+dir*((y-cameraPosition.y)/dir.y);
    float d=density(p);
    if(d<.002)continue;
    float light=exp(-3.7*density(p+sunDir*13.)-2.6*density(p+sunDir*31.));
    float opacity=1.-exp(-d*stepY*.27/dir.y);
    vec3 color=shadow+sunlight*light*(.74+pow(facing,8.)*.64)*(1.-.74*cover);
    color*=mix(vec3(1.),vec3(.045,.073,.12),night);
    scattered+=trans*opacity*color;
    trans*=1.-opacity;
    if(trans<.02)break;
  }
  return mix(background,scattered+background*trans,smoothstep(.103,.26,dir.y)*.89);
}`;
