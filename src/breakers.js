import * as T from 'three';
import {random} from './world.js';

// Follow the same four shore contours as the island height field. Each small
// crown emits a fan of droplets once per advancing wave, then falls back down.
export function breakerPoint(bank,t,offset){
  if(bank===0){
    const x=t*320-160;
    return [x,6-6*Math.sin(x*.07)+.0028*x*x-offset];
  }
  const [x,z,r]=[[83,-77,28],[-78,-64,24],[-15,-145,33]][bank-1];
  return [x+(r+offset)*Math.cos(t*Math.PI*2),z+(r+offset)*Math.sin(t*Math.PI*2)];
}
export function seaSpray(root,climate){
  const positions=[],seeds=[],rand=random(929);
  for(let i=0;i<540;i++){
    const bank=i<225?0:1+i%3, t=rand(),offset=.61+rand()*2.38;
    const [x,z]=breakerPoint(bank,t,offset);
    for(let j=0;j<12;j++){
      positions.push(x+(rand()-.5)*.92,0,z+(rand()-.5)*.35);
      seeds.push(rand(),rand(),offset,rand());
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,4));
  const spray=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{clock:climate.time,force:climate.wind,tier:climate.detail,night:climate.night,cloud:climate.cover},
    depthWrite:false,transparent:true,
    vertexShader:`attribute vec4 seed;uniform float clock,force,tier;varying float fade;
    void main(){
      vec3 p=position;
      float phase=(seed.z+.38*sin(p.x*.55+clock*.63)+.22*sin(p.z*.87+p.x*.31))*.98+clock*1.62;
      float age=fract((phase-.67-seed.w*.38)/6.283)*4.65;
      float dist=distance(p,cameraPosition);
      if(age>1.||tier<.5||dist>44.){gl_Position=vec4(2.,2.,2.,1.);return;}
      p.y=.04+4.*age*(1.-age)*(.11+.25*seed.y)*(.75+.47*force);
      p.xz+=vec2(seed.x-.28,.15+seed.w*.35)*age;
      fade=(1.-age)*smoothstep(.0,.18,age)*(1.-smoothstep(22.,44.,dist));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_PointSize=clamp((12.+seed.y*19.)/max(1.,dist),1.,7.);
    }`,
    fragmentShader:`varying float fade;uniform float night,cloud;
    void main(){gl_FragColor=vec4(vec3(.91,.98,1.)*(1.-.82*night)*(1.-.43*cloud),fade*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));
      #include <colorspace_fragment>
    }`,
  }));
  spray.name='Breaking crests';spray.renderOrder=3;root.add(spray);
  return spray;
}
