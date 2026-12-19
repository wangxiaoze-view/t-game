import * as T from "three";

// Persistent world-space stamps, not decals hovering over the triangulated slopes.
// Upload a single 1 MiB mask only when another foot touches the ground.
const span = 20,
  size = 1024,
  density = size / span;
export function trailRecorder() {
  let last,
    side = 1;
  const marks = [];
  function step(p, walking, time) {
    const dx = p.x - (last?.x ?? p.x),
      dz = p.z - (last?.z ?? p.z);
    const dist = Math.hypot(dx, dz);
    if (!walking || !last || dist > 1.9) {
      last = { x: p.x, z: p.z };
      return false;
    }
    if (dist < 0.68) return false;
    marks.push({
      x: p.x + (side * 0.106 * dz) / dist,
      z: p.z - (side * 0.106 * dx) / dist,
      angle: Math.atan2(dx, -dz) + side * 0.08,
      time,
    });
    if (marks.length > 52) marks.shift();
    side *= -1;
    last = { x: p.x, z: p.z };
    return true;
  }
  return { marks, step };
}
export function footprints(region, material, climate) {
  if (!["island", "snow", "desert"].includes(region.id)) return;
  const trail = trailRecorder(),
    origin = new T.Vector2(),
    bytes = new Uint8Array(size * size);
  const mask = new T.DataTexture(bytes, size, size, T.RedFormat);
  mask.minFilter = mask.magFilter = T.LinearFilter;
  mask.needsUpdate = true;
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    shader.uniforms.bootMask = { value: mask };
    shader.uniforms.bootCenter = { value: origin };
    shader.uniforms.sunVector = climate.sunDir;
    shader.fragmentShader =
      "uniform sampler2D bootMask;uniform vec2 bootCenter;uniform vec3 sunVector;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      vec2 stampUv=(p-bootCenter)/${span}.+.5;
      float depth=texture2D(bootMask,stampUv).r;
      float rim=texture2D(bootMask,stampUv+sunVector.xz/${size}.).r-texture2D(bootMask,stampUv-sunVector.xz/${size}.).r;
      diffuseColor.rgb*=1.-.47*depth+.31*rim;
      #include <color_fragment>`,
      );
  };
  let redrawAt=0, buried=0, lastTime=0;
  function step(pos, walking, time) {
    const snowfall=region.id==='snow'?(climate.rain?.value??0):0;
    buried+=Math.max(0,time-lastTime)*snowfall;
    lastTime=time;
    const added=trail.step(pos,walking,time);
    if(added)trail.marks.at(-1).buried=buried;
    if(!added&&(!trail.marks.length||time<redrawAt))return;
    redrawAt=time+(snowfall>.1?.65:2.5);
    while(trail.marks.length && (time-trail.marks[0].time>=63||buried-trail.marks[0].buried>=12))trail.marks.shift();
    origin.set(pos.x, pos.z);
    bytes.fill(0);
    for (const mark of trail.marks) {
      const cx = size * 0.5 + (mark.x - pos.x) * density,
        cy = size * 0.5 + (mark.z - pos.z) * density;
      if (Math.min(cx, cy, size - cx, size - cy) < 12) continue;
      const c = Math.cos(mark.angle),
        s = Math.sin(mark.angle);
      const fade = Math.max(0, 1 - (time - mark.time) / 63 - (buried-mark.buried)/12);
      for (let j = -9; j <= 9; j++)
        for (let i = -9; i <= 9; i++) {
          const u = (i * c + j * s) / density,
            v = (i * s - j * c) / density;
          const sole = Math.min(
            Math.hypot(u / 0.073, (v - 0.061) / 0.112),
            Math.hypot(u / 0.061, (v + 0.092) / 0.058),
          );
          if (sole >= 1) continue;
          const tread =
            Math.cos((v - 0.51 * Math.abs(u)) * 166) > 0.1 ? 0.67 : 1;
          const index = Math.floor(cx + i) + size * Math.floor(cy + j);
          bytes[index] = Math.max(
            bytes[index],
            Math.min(1, (1 - sole) * 4) * tread * fade * 255,
          );
        }
    }
    mask.needsUpdate = true;
  }
  return { step, dispose: () => mask.dispose() };
}
