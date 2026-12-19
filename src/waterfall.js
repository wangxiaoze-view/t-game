import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { creek, falls, bridge, bridgeZ, random } from "./world.js";

function crossing(scene, wood, fade) {
  const boards = [];
  for (let i = 0; i < 36; i++) {
    const x = bridge.x - bridge.half + (i + 0.5) * 0.3;
    const plank = new T.BoxGeometry(0.294, 0.15, 3.17);
    const { position, uv } = plank.attributes;
    for (let j = 0; j < position.count; j++) {
      const u = x + position.getX(j),
        v = position.getZ(j);
      position.setXYZ(
        j,
        u,
        bridge.y - 0.075 + position.getY(j),
        bridgeZ(u) + v,
      );
      uv.setXY(
        j,
        v * 0.55 + position.getY(j) * 0.32,
        u * 0.67 + position.getY(j) * 0.46,
      );
    }
    boards.push(plank);
  }
  const deck = new T.Mesh(
    mergeGeometries(boards),
    new T.MeshStandardMaterial({ map: wood, roughness: 0.88 }),
  );
  deck.material.onBeforeCompile = fade;
  deck.castShadow = deck.receiveShadow = true;
  scene.add(deck);
}

export function waterfall(scene, assets, climate, fade) {
  crossing(scene, assets.wood, fade);
  const uniforms = {
    time: climate.time,
    rain: climate.rain,
    cover: climate.cover,
    warm: climate.warm,
    night: climate.night,
    flow: { value: assets.flow },
    haze: { value: climate.fogColor },
    sunDir: climate.sunDir,
  };
  const river = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `varying vec2 st; varying vec3 p; uniform float time;
    void main(){
      p=position; st=uv;
      float phase=st.x*42.+time*3.;
      p.z+=.047*sin(phase+p.y)*smoothstep(6.,12.,p.y);
      p.y+=.019*sin(p.x*6.+time*4.)*sin(p.z*3.-time*2.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying vec2 st; varying vec3 p;
    uniform sampler2D flow; uniform vec3 haze,sunDir; uniform float time,rain,cover,warm,night;
    void main(){
      float curtain=smoothstep(-146.7,-145.65,p.z)*(1.-smoothstep(-142.55,-142.1,p.z));
      vec2 tc=vec2(st.x*1.7,st.y*.19-time*.46);
      vec3 noise=texture2D(flow,tc).rgb;
      vec3 fine=texture2D(flow,tc*2.49-vec2(time*.02,time*.16)).rgb;
      float edge=abs(st.x*2.-1.);
      float churn=1.-smoothstep(.3,4.8,length((p.xz-vec2(12.,-142.35))*vec2(.79,1.))-.7*noise.g);
      float swirls=noise.g*.62+fine.b*.38;
      float foam=smoothstep(.66,.98,swirls+.13*edge+.35*churn+.055*rain);
      vec3 n=normalize(vec3((noise.g+fine.b-1.)*.39,1.,(noise.b+fine.g-1.)*.4));
      vec3 eye=normalize(cameraPosition-p);
      float sky=pow(1.-max(0.,dot(eye,n)),3.);
      vec3 water=mix(vec3(.007,.114,.118),vec3(.14,.392,.468),sky+swirls*.24);
      water+=pow(max(dot(reflect(-eye,n),sunDir),0.),80.)*(1.-cover);
      vec3 froth=vec3(.78,.94,.96);
      water=mix(water,froth,foam*.87);
      float fallCoord=sqrt(max(0.,19.38-p.y));
      vec2 uv=vec2(st.x*1.91+.015*noise.g,fallCoord*.56-time*1.37);
      vec3 threads=texture2D(flow,uv).rgb;
      float streak=threads.r*.53+.23*texture2D(flow,uv*vec2(2.5,.74)+vec2(.0,.18*time)).r+.24*noise.b;
      streak+=.09*sin(st.x*32.+.1*p.y)-.075*edge;
      float spray=smoothstep(.21,.76,streak+.12*churn);
      vec3 white=mix(vec3(.095,.24,.25),vec3(.89,.98,1.),spray);
      water=mix(water,white,curtain);
      water*=vec3(1.,1.-warm*.22,1.-warm*.35)*(1.-.39*cover)*mix(vec3(1.),vec3(.078,.147,.24),night);
      float fade=smoothstep(65.,290.,distance(p,cameraPosition));
      float alpha=mix(.82+.16*foam,.25+spray*.74,curtain)*(1.-smoothstep(.76,1.,edge-.05*noise.g));
      alpha*=smoothstep(-162.,-160.4,p.z)*(1.-smoothstep(-102.4,-101.4,p.z));
      if(alpha<.02)discard;
      gl_FragColor=vec4(mix(water,haze,fade),alpha);
      #include <colorspace_fragment>
    }`,
  });
  // A continuous strip from the spring over a parabolic lip into the pool and lake.
  const rows = [];
  for (let z = -162; z < falls.lip; z += 0.25) rows.push({ ...creek(z), z });
  for (let i = 0; i < 48; i++) {
    const f = i / 48;
    rows.push({
      x: falls.x,
      z: falls.lip + 4 * f,
      y: falls.top - (falls.top - falls.bottom) * f * f,
      width: creek(falls.lip).width + f * f * 1.42,
    });
  }
  for (let z = falls.pool; z <= falls.end; z += 0.25)
    rows.push({ ...creek(z), z });
  const geo = new T.PlaneGeometry(1, 1, 44, rows.length - 1);
  const { position, uv } = geo.attributes;
  let distance = 0;
  rows.forEach(({ x, y, z, width }, k) => {
    if (k) distance += Math.hypot(z - rows[k - 1].z, y - rows[k - 1].y);
    for (let j = 0; j <= 44; j++) {
      const u = j / 44,
        i = k * 45 + j;
      position.setXYZ(i, x + width * 1.17 * (2 * u - 1), y, z);
      uv.setXY(i, u, distance);
    }
  });
  const stream = new T.Mesh(geo, river);
  stream.renderOrder = 1;
  scene.add(stream);
  const rand = random(392),
    particles = new T.BufferGeometry();
  particles.setAttribute(
    "position",
    new T.Float32BufferAttribute(Array.from({ length: 360 * 3 }, rand), 3),
  );
  const mist = new T.Points(
    particles,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time; varying float opacity;
    void main(){
      float age=fract(position.z+time*(.48+position.y*.4));
      vec3 p=vec3((position.x-.5)*(5.9+age*3.),age*(1.+position.y*2.3),age*2.2);
      vec4 view=modelViewMatrix*vec4(p,1.);
      opacity=sin(age*3.1416)*.075;
      gl_PointSize=clamp((.4+age)*projectionMatrix[1][1]*420./max(.1,-view.z),1.,130.);
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader: `varying float opacity; uniform float cover,warm,night;
    void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vec3(.87,.96-warm*.13,1.-warm*.26)*(1.-.42*cover)*(1.-.8*night),opacity*(1.-smoothstep(.0,.5,d)));
      #include <colorspace_fragment>
    }`,
    }),
  );
  mist.position.set(falls.x, falls.bottom - 0.35, falls.pool - 0.4);
  particles.boundingSphere = new T.Sphere(new T.Vector3(), 7);
  mist.renderOrder = 2;
  scene.add(mist);
}
