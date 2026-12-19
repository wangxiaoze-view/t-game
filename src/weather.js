import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { random, smooth } from "./world.js";
import { cloudField, cloudShader } from "./clouds.js";
import { daylight, stars } from "./night.js";
import {surfaceCycle} from './seasons.js';
import {surfShader} from './surf.js';

const skyShader = `
uniform sampler2D day, sunset, clouds;
uniform float warm, cover, rain, time;
uniform vec3 sunDir;
${stars}
vec3 skyColor(vec3 n){
  vec2 uv=vec2(atan(n.z,n.x)*.159154943+.83,asin(clamp(n.y,0.,1.))*.63661977);
  // Slightly stretch the sky near the horizon so the cloud bases clear the alpine peaks.
  uv.y=pow(uv.y,1.09);
  uv.x+=time*.00039;
  vec3 blue=texture2D(day,uv+vec2(.104,0.)).rgb*vec3(.67,1.16,1.38);
  vec3 gold=texture2D(sunset,uv+vec2(.43,0.)).rgb*vec3(1.42,1.03,.85);
  vec3 gray=texture2D(clouds,uv+vec2(time*.0007,0.)).rgb*(1.-rain*.58);
  gray=mix(gray,vec3(.24,.313,.396),rain*.87*(1.-smoothstep(.05,.37,n.y)));
  vec3 sky=mix(mix(blue,gold,warm),gray,cover);
  if(night>.001) sky=mix(sky,starlight(n),night);
  return sky;
}`;
function lake(scene, assets, uniforms) {
  // Planar reflection is skipped entirely in performance mode. Both paths use the same normals.
  const water = new Reflector(new T.PlaneGeometry(226, 126), {
    textureWidth: 768,
    textureHeight: 448,
    multisample: 0,
    shader: {
      name: "Lake",
      uniforms: {
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        color: { value: null },
      },
      vertexShader: 'uniform float time;\n'+surfShader+`uniform mat4 textureMatrix;
      varying vec4 mirror; varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        vec3 displaced=position;
        if(basin==1||basin==4){
          // Concentrate ocean vertices in the playable area. Reflector keeps its flat reference plane.
          vec2 a=vec2(uv.x,1.-uv.y)*2.-1.;
          world.xz=a*(121.+479.*pow(abs(a),vec2(12.)));
          world.z-=basin==4?113.:47.;
          float d=coastDistance(world.xz);
          float crest=wavePhase(world.xz,d);
          world.y=(.095*sin(crest)+.052*sin(crest*1.87+world.x*.21)+.032*sin(world.x*.7+time))*smoothstep(-.4,2.,d);
          displaced=vec3(world.x*226./1200.,-world.z*126./1200.,world.y);
        }
        mirror=textureMatrix*vec4(displaced,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader:
        skyShader + surfShader +
        `
      uniform sampler2D waves,tDiffuse;
      uniform bool detailed;
      varying vec4 mirror; varying vec3 world;
      // Each cell has a separate impact time. The ring dies before it reaches the boundary.
      vec2 rainRing(vec2 p){
        vec2 cell=floor(p);
        float seed=fract(sin(dot(cell,vec2(43.7,91.3)))*1227.42);
        vec2 d=fract(p)-.5+.27*(vec2(seed,fract(seed*17.))-.5);
        float r=length(d),age=fract(seed+time*1.91);
        float band=(r-.32*age)*57.;
        return d/max(r,.001)*sin(band)*exp(-band*band*.28)*(1.-age);
      }
      void main(){
        vec2 p=world.xz;
        vec3 eye=cameraPosition-world;
        float dist=length(eye);eye/=dist;
        vec2 a=texture2D(waves,p*.042+vec2(.007,.014)*time).rg-.5;
        vec2 b=texture2D(waves,p.yx*.105-vec2(.018,.012)*time).gr-.5;
        vec2 c=texture2D(waves,p*.29+vec2(.032,-.038)*time).rg-.5;
        vec2 ripple=(a+b*.68+c*(.34+rain))*(.16+.085*rain);
        if(rain>.01 && dist<24.) ripple+=.18*rain*(1.-smoothstep(8.,24.,dist))*rainRing(p*1.42);
        if(basin==1||basin==4){
          float swell=sin(dot(p,vec2(.27,1.45))-1.86*time)+.46*sin(dot(p,vec2(-.5,2.1))-2.36*time);
          ripple+=vec2(.007,.032)*swell;
        }
        vec3 N=normalize(vec3(ripple.x,1.,ripple.y));
        vec3 ray=reflect(-eye,N);
        vec3 reflected;
        if(detailed){
          vec2 projected=mirror.xy/mirror.w+ripple*vec2(.29,.62);
          reflected=texture2D(tDiffuse,clamp(projected,.002,.998)).rgb;
        } else reflected=skyColor(ray)*.83;
        float shore=(1.-length((p+vec2(0.,49.))/vec2(101.,53.)))*53.;
        shore-=(sin(p.x*.12+p.y*.09)*1.5+cos(p.x*.19-p.y*.1))*smoothstep(0.,40.,abs(p.x-6.));
        if(basin==1)shore=coastDistance(p);
        else if(basin==2) shore=20.-length((p+vec2(46.,12.))*vec2(.68,1.));
        else if(basin==3) shore=8.-abs(p.y+22.);
        else if(basin==4) shore=-113.-p.y;
        float deep=smoothstep(.1,basin==1?30.:9.,shore+ripple.y*2.);
        vec3 water=mix(vec3(.045,.445,.353),vec3(.006,.171,.25),deep);
        if(basin==1){
          // Intersect two drifting normal fields to suggest sunlight focused on the seabed.
          float thread=abs(a.x+b.y*.67+sin(dot(p,vec2(3.7,1.9))+time)*.092);
          float caustic=1.-smoothstep(.004,.043,thread);
          float shoal=texture2D(waves,p*.007).g;
          water=mix(vec3(.06,.73,.59),vec3(.003,.18,.36),smoothstep(.04,.96,deep+shoal*.27));
          water+=vec3(.24,.25,.19)*caustic*(1.-deep)*(1.-cover)*(1.-smoothstep(18.,54.,dist));
        }
        if(basin==3)water=mix(vec3(.12,.31,.23),vec3(.04,.14,.115),deep);
        water*=(1.-.42*cover-.29*warm)*(1.-night*.89);
        float fresnel=pow(1.-clamp(dot(N,eye),0.,1.),4.);
        vec3 col=mix(water,reflected,.12+.60*fresnel);
        col+=vec3(1.,.94-.3*warm,.79-.44*warm)*pow(max(dot(ray,sunDir),0.),430.)*(2.8-2.7*cover)*(1.-.77*night);
        float foam=0.;
        if(basin==1||basin==4){
          float phase=wavePhase(p,shore)+.74*a.x+.46*b.y;
          float swash=abs(shore-.83-.69*sin(1.54*time+p.x*.18)-.43*a.y);
          float lace=smoothstep(.032,.41,abs(c.y+.63*a.x+.18*b.y));
          float curl=sin(phase)+.18*sin(phase*2.+1.33);
          float breakLine=smoothstep(.38,.90,curl)*(1.-smoothstep(1.2,9.,shore));
          foam=(1.-smoothstep(.065,.73,swash))*(.58+.54*lace);
          foam+=lace*(1.-smoothstep(.23,2.08,shore))*.82;
          foam+=breakLine*(.37+.83*lace)+.32*lace*smoothstep(-.4,.8,curl)*(1.-smoothstep(2.,12.,shore));
          col=mix(col,vec3(.031,.49,.43)*(1.-.91*night),breakLine*.25);
          col=mix(col,vec3(.94,1.,.98)*(1.-.61*cover-.28*warm)*(1.-.91*night),clamp(foam,0.,.95));
        }else col+=.08*(1.-smoothstep(.0,.46,abs(shore+.1*sin(time+p.x*3.)+a.x)))*(1.-.91*night);
        gl_FragColor=vec4(col,max(min(foam,1.),mix(.34,1.,smoothstep(.0,3.6,shore))));
        #include <colorspace_fragment>
      }`,
    },
  });
  const detail = { value: true };
  Object.assign(water.material.uniforms, uniforms, {
    basin: { value: 0 },
    waves: { value: assets.waves },
    detailed: detail,
  });
  // Normalized color is sufficient here and avoids requiring float render targets on phones.
  const still=water.geometry;
  let rolling;
  water.getRenderTarget().texture.type = T.UnsignedByteType;
  water.material.transparent = true;
  water.rotation.x = -Math.PI / 2;
  water.position.z = -49;
  const reflect = water.onBeforeRender.bind(water);
  water.onBeforeRender = (...args) => {
    if (detail.value) reflect(...args);
  };
  scene.add(water);
  return {
    detail,
    setRegion(id) {
      water.visible = id !== "snow";
      water.material.uniforms.basin.value = [
        "valley",
        "island",
        "desert",
        "town",
        "city",
      ].indexOf(id);
      const [x, z, w, d] = {
        island: [0, 0, 1200, 1200],
        desert: [-46, -12, 65, 42],
        town: [0, -22, 540, 18],
        city: [0, -379, 1200, 534],
      }[id] ?? [0, -49, 226, 126];
      const ocean=id==='island'||id==='city';
      if(ocean&&!rolling)rolling=new T.PlaneGeometry(226,126,320,288);
      water.geometry=ocean?rolling:still;
      water.position.set(x, 0, ocean?0:z);
      water.scale.set(w / 226, (ocean?1200:d) / 126, 1);
    },
  };
}
function rainfall(scene, { time, rain }) {
  const rng = random(76),
    drops = [];
  for (let i = 0; i < 3600; i++) {
    const x = rng() * 30,
      z = rng() * 30,
      t = rng() * 17;
    drops.push(x, t, z, 0, x, t, z, 0.12 + rng() * 0.2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("drop", new T.Float32BufferAttribute(drops, 4));
  g.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array((drops.length / 4) * 3), 3),
  );
  const lines = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: { time, rain },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 drop; varying float opacity; uniform float time,rain;
    void main(){
      vec3 p=drop.xyz+vec3(time*2.1,-time*14.,time*.5);
      p=mod(p-cameraPosition,vec3(30.,17.,30.))-vec3(15.,8.5,15.);
      opacity=rain*.4*(1.-smoothstep(9.,15.,length(p)))*smoothstep(.5,2.,length(p));
      p+=vec3(-.15,1.,-.036)*drop.w;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
    }`,
      fragmentShader: `varying float opacity;void main(){gl_FragColor=vec4(.75,.86,.99,opacity);}`,
    }),
  );
  lines.renderOrder = 3;
  lines.frustumCulled = false;
  scene.add(lines);
  return lines;
}
export function atmosphere(scene, assets, sun, ambient, tint) {
  const time = { value: 0 },
    warm = { value: 0 },
    night = { value: 0 },
    sidereal = { value: 0 },
    cover = { value: 0 },
    rain = { value: 0 },
    sunDir = { value: new T.Vector3() },
    field = { value: null };
  const detail = { value: true },weathering=surfaceCycle();
  const uniforms = {
    night,
    sidereal,
    sunDir,
    time,
    warm,
    cover,
    rain,
    day: { value: assets.day },
    sunset: { value: assets.sunset },
    clouds: { value: assets.cloud },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(740, 48, 28),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, field, detailed: detail },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        skyShader +
        cloudShader +
        `varying vec3 dir;void main(){gl_FragColor=vec4(atmosphereColor(normalize(dir)),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  // Render after opaque geometry to avoid marching rays behind mountains.
  sky.renderOrder = 9;
  scene.add(sky);
  const reflect = lake(scene, assets, uniforms),
    drops = rainfall(scene, uniforms);
  const haze = new T.Color(0x9ec6e4),
    evening = new T.Color(0xffbb91),
    storm = new T.Color(0x8598aa),
    moonlight = new T.Color(0x95bbff),
    midnight = new T.Color(0x253956),
    moon = new T.Vector3();
  let last,
    snow = false;
  function update(t, camera, heat, mode, quality, hours, now) {
    const delta = last === undefined ? 1 : 1 - Math.exp(-0.0022 * (now - last));
    last = now;
    // Clear at departure and sunset; a passing afternoon shower near 14:00.
    const cycle = Math.abs(hours - 14) < 3 ? Math.cos((hours - 14) * 0.81) : -1;
    const dark = daylight(hours).night;
    night.value = dark;
    sidereal.value = (hours * Math.PI) / 12;
    const wet =
      mode === "auto" ? smooth((cycle - 0.74) / 0.26) : Number(mode === "rain");
    const cloud =
      mode === "auto"
        ? smooth((cycle - 0.05) / 0.74)
        : mode === "cloud"
          ? 0.92
          : wet;
    rain.value += (wet - rain.value) * delta;
    cover.value += (cloud - cover.value) * delta;
    time.value = t;
    warm.value = heat;
    weathering.advance(t,rain.value,cover.value,dark,quality);
    detail.value = reflect.detail.value = !!quality;
    if (quality && !field.value) field.value = cloudField();
    sky.position.copy(camera.position);
    drops.visible = !snow && rain.value > 0.01;
    const over = cover.value;
    // One ephemeris drives cast shadows, cloud lighting, glare and the lake glint.
    const angle = ((hours - 13) * Math.PI) / 13;
    sunDir.value
      .set(
        -Math.sin(angle),
        Math.cos(angle) * 0.91,
        -0.15 - 0.62 * Math.sin(angle),
      )
      .normalize();
    const phase = ((hours < 12 ? hours : hours - 24) * Math.PI) / 12;
    moon
      .set(-0.58 * Math.sin(phase), 0.21 + 0.28 * Math.cos(phase), -1)
      .normalize();
    sunDir.value.lerp(moon, dark).normalize();
    sunDir.value.y = Math.max(0.085, sunDir.value.y);
    sunDir.value.normalize();
    sun.position.copy(sun.target.position).addScaledVector(sunDir.value, 72);
    sun.color.setRGB(1, 0.91 - 0.425 * heat, 0.77 - 0.61 * heat);
    ambient.color
      .setRGB(0.81, 0.93 - 0.18 * heat, 1 - 0.29 * heat)
      .lerp(storm, 0.27 * over);
    ambient.groundColor.setRGB(0.88, 0.74 - 0.24 * heat, 0.52 - 0.24 * heat);
    sun.intensity = (2.32 - 0.55 * heat) * (1 - 0.91 * over);
    ambient.intensity = 1.7 - 0.51 * heat + 0.48 * over;
    scene.fog.color.copy(haze).lerp(evening, heat).lerp(storm, over);
    sun.color.lerp(moonlight, dark);
    sun.intensity *= 1 - 0.79 * dark;
    ambient.color.lerp(moonlight, dark);
    ambient.groundColor.lerp(midnight, dark);
    ambient.intensity *= 1 - 0.68 * dark;
    scene.fog.color.lerp(midnight, dark);
    scene.fog.density =
      0.00204 + 0.0013 * over + 0.0029 * rain.value + 0.00065 * dark;
    tint
      .setRGB(1, 1 - 0.28 * heat, 1 - 0.51 * heat)
      .lerp(moonlight, dark)
      .multiplyScalar((1 - 0.52 * over) * (1 - 0.8 * dark));
  }
  return {
    update,
    rain,
    time,
    cover,
    warm,
    sunDir,
    field,
    volumeEnabled: detail,
    ...weathering,
    tint,
    night,
    fogColor: scene.fog.color,
    setRegion(id) {
      weathering.enter(id);
      snow = id === "snow";
      reflect.setRegion(id);
    },
  };
}
