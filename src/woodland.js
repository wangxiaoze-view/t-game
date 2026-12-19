import * as T from 'three';
import {random,trailDist,nearCreek} from './world.js';
import {nearBuilding} from './sites.js';
import {gustGLSL} from './seasons.js';

const {abs,hypot,sin,cos}=Math;
export function woodlandPlan(region,blocks=[],existing=[]){
  const {id,height,spots}=region,rng=random(6601);
  const trees=[],grid=new Map();
  const mark=(x,z)=>grid.set(Math.floor(x/2)+Math.floor(z/2)*4096,true);
  for(const tree of existing)mark(tree.x,tree.z);
  const count={valley:5250,snow:3900,town:4700,island:2600,city:340,desert:220}[id];
  for(let i=0;i<count;i++){
    let x=rng()*416-208,z=rng()*360-210;
    if(id==='desert'){
      const a=rng()*6.28;x=-46+cos(a)*(33+11*rng());z=-12+sin(a)*(22+7*rng());
    }
    if(id==='city'){
      // Only beyond the developed blocks or in the park, never in the traffic grid.
      x=(rng()>.5?1:-1)*(189+rng()*27);z=-98+222*rng();
    }
    const y=height(x,z);
    const patch=sin(x*.067+z*.13)+cos(z*.073-x*.107)+sin(x*.29+cos(z*.21))*.49;
    if(y<.82||patch<-.92||region.onDock(x,z))continue;
    if(id==='valley' && (y<6||trailDist(x,z)<4||nearCreek(x,z,3)||nearBuilding(x,z,4)||(z>0&&z<64&&abs(x)<29)))continue;
    if(id==='island'&&(y<2||z<33&&z>-33||abs(x)<14&&z<50))continue;
    if(id==='snow'&&(y<6||abs(x-45)<10||abs(x)<22&&z>-50||abs(x+42)<10&&z>-52))continue;
    if(id==='town'&&(abs(z+22)<21||abs(x)<122&&z>-87&&z<68))continue;
    if(spots.some(o=>hypot(x-o.x,z-o.z)<10))continue;
    if((region.trails??[]).some(line=>line.some(([a,b],j)=>{
      if(!j)return false;
      const [u,v]=line[j-1],dx=a-u,dz=b-v;
      const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
      return hypot(x-u-t*dx,z-v-t*dz)<3.5;
    })))continue;
    if(grid.has(Math.floor(x/2)+Math.floor(z/2)*4096))continue;
    if(blocks.some(b=>abs(b.x-x)<b.w+2.4&&abs(b.z-z)<b.d+2.4))continue;
    const oak=id==='valley'?rng()<.32:id!=='snow';
    const h=(id==='desert'?2.9:id==='island'?5:7)*(.68+rng()*.9+patch*.075);
    const color=new T.Color(id==='snow'?0xafc6dc:oak?(rng()>.5?0xd5db88:0x9fc478):0x8eb8a5);
    mark(x,z);trees.push({x,z,y,h,oak,a:rng()*6.28,width:h*(.79+.35*rng()),color});
  }
  return trees;
}

// Each seed has a canopy origin, a sampled landing point and a local clock.
// Falling and resting are one continuous cycle, with no respawn in midair.
export function leafDrift(root,climate,sources,height){
  const leaves=sources.filter(o=>o.oak),rng=random(1626);
  if(!leaves.length)return;
  const pos=[],dest=[],seed=[],colors=[],indices=[];
  for(const tree of leaves)for(let j=0;j<10;j++){
    const a=rng()*6.283,reach=tree.h*(.12+rng()*.19),x=tree.x+reach*cos(a),z=tree.z+reach*sin(a);
    const y=height(x,z)+tree.h*(.36+rng()*.36);
    const dx=x+1.21+rng()*2.53,dz=z+.78+1.2*sin(a),dy=height(dx,dz)+.019;
    if(dy<.1)continue;
    const size=.061+rng()*.057,start=rng()*21;
    const tint=new T.Color([0xc38533,0x9c9736,0x928734,0xb95222,0xdfb54b][Math.floor(rng()*5)]);
    pos.push(x,y,z);dest.push(dx,dy,dz);colors.push(tint.r,tint.g,tint.b);seed.push(start,size);
  }
  const g=new T.InstancedBufferGeometry();
  const corners=[[0,0],[0,-1],[.36,-.51],[.53,.04],[.35,.59],[0,1],[-.34,.56],[-.48,0],[-.33,-.53]];
  for(let i=1;i<=8;i++)indices.push(0,i,1+i%8);
  g.setAttribute('position',new T.Float32BufferAttribute(corners.flatMap(([u,v])=>[u,v,0]),3));
  for(const [name,values,stride] of [['startAt',pos,3],['land',dest,3],['tint',colors,3],['phase',seed,2]])g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),stride));
  g.setIndex(indices);g.instanceCount=seed.length/2;
  const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock:climate.time,breeze:climate.wind,night:climate.night,cover:climate.cover,tier:climate.detail},
    vertexShader:gustGLSL+`
    uniform float clock,breeze,night,cover,tier;
    attribute vec3 startAt,land,tint;attribute vec2 phase;varying vec3 albedo;
    void main(){
      vec2 corner=position.xy;
      float dist=distance(startAt,cameraPosition);
      if(dist>43.||tier<.5&&phase.x<13.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float age=fract((clock+phase.x)/21.);
      float t=min(1.,age*2.32),f=clock*2.76+phase.x*13.;
      vec3 p=mix(startAt,land,t);
      p.xz+=sin(t*3.14159)*(windAt(p.xz,clock,breeze)+vec2(sin(f),cos(.68*f))*.36);
      p.y+=sin(t*3.14159)*cos(f*1.17)*.19;
      float spin=phase.x+t*14.,tilt=(1.-smoothstep(.74,1.,t))*(.9+.64*cos(f));
      vec3 tangent=vec3(cos(spin),0.,sin(spin));
      vec3 bitangent=vec3(-sin(spin)*cos(tilt),sin(tilt),cos(spin)*cos(tilt));
      float scale=phase.y*smoothstep(.0,.08,age)*(1.-smoothstep(.82,1.,age))*(1.-smoothstep(29.,43.,dist));
      p+=scale*(corner.x*tangent+corner.y*bitangent);
      p.y+=scale*.26*abs(corner.x);
      albedo=tint*(.83+.23*sin(f)*sin(tilt)+.25*corner.y+.21*corner.x)*(1.-.8*night)*(1.-.46*cover);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec3 albedo;void main(){gl_FragColor=vec4(albedo,1.);
      #include <colorspace_fragment>
    }`,
  });
  const mesh=new T.Mesh(g,material);mesh.name='Leaf fall';mesh.frustumCulled=false;root.add(mesh);
  return mesh;
}
