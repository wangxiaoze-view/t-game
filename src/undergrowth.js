import * as T from 'three';
import {random,trailDist,nearCreek} from './world.js';
import {nearBuilding} from './sites.js';
import {gustGLSL} from './seasons.js';

const {sin,cos,hypot,abs}=Math;
export function grassHabitat(id,x,z,y){
  if(y<.29)return false;
  if(id==='valley')return y<38&&trailDist(x,z)>1.72&&!nearCreek(x,z,.21)&&!nearBuilding(x,z,.33);
  if(id==='city')return hypot(x-72,z-24)<13.7;
  if(id==='town')return (abs(z+22)>9.2&&abs(z+22)<10.8&&abs(x-84*Math.round(x/84))>3.38)||hypot(x,z)>126;
  if(id==='island')return y>1.32||y>1.13&&abs(x)>4&&z>13+3*sin(x*.45);
  if(id==='desert')return hypot((x+46)*.68,z+12)<30;
  if(id==='snow')return abs(x)>5.9&&y<28;
  return false;
}

// A hand-shaped clump: arched tapered blades with uneven, warm backlit tips.
// All nearby clumps share the same vertex/index buffers. Roots stay immobile.
export function tuft(){
  const xyz=[],tint=[],ix=[],rng=random(423);
  for(let j=0;j<13;j++){
    const theta=2.4*j+rng()*.42,dx=sin(theta),dz=cos(theta);
    const height=.48+.52*rng(),arc=.15+.67*rng(),spread=.56*rng(),width=.016+.024*rng();
    const base=xyz.length/3,shade=.68+.32*rng();
    for(let i=0;i<4;i++){
      const t=i/3,r=spread+arc*t*t,y=t*height*(1-.23*arc*t);
      const half=width*(1-t*t*.97),light=shade*(.24+.87*t);
      for(const side of [-1,1]){
        xyz.push(dx*r+side*dz*half,y,dz*r-side*dx*half);
        tint.push(light*(.81+t*.36),light,light*(.71+.11*t));
      }
      if(i){const a=base+i*2;ix.push(a-2,a-1,a,a,a-1,a+1)}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  g.setIndex(ix);g.computeVertexNormals();
  const n=g.attributes.normal;
  for(let i=0;i<n.count;i++)n.setXYZ(i,n.getX(i)*.31,1,n.getZ(i)*.31);
  return g;
}
const colors={valley:[0x658631,0xa8b852],island:[0x4c8530,0xa7b945],town:[0x496938,0x9ba84a],city:[0x498533,0x85a940],snow:[0x878270,0xc5b58b],desert:[0x858237,0xdfbb6d]};

export function groundCover(root,region,climate,blocks=[]){
  const {id,height,onDock}=region;
  const geometry=tuft(),material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const foot={value:new T.Vector3()},range={value:18};
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{clock:climate.time,force:climate.wind,feet:foot,radius:range,wet:climate.wetness,fresh:climate.snowpack});
    s.vertexShader=gustGLSL+'uniform float clock,force,radius;uniform vec3 feet;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec3 anchor=instanceMatrix[3].xyz;
      vec3 tip=(instanceMatrix*vec4(transformed,1.)).xyz;
      vec3 delta=anchor-feet;
      float d=length(delta.xz),touch=(1.-smoothstep(.1,.63,d))*(1.-smoothstep(.48,1.28,abs(delta.y)));
      float bend=position.y*position.y;
      tip.xz+=bend*(windAt(anchor.xz,clock,force)*.22+delta.xz/max(.08,d)*touch*.35);
      tip.y-=touch*.18*bend;
      tip=mix(tip,anchor,smoothstep(radius*.7,radius,d));
      vec4 mvPosition=modelViewMatrix*vec4(tip,1.);
      gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader='uniform float wet,fresh;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;').replace('#include <opaque_fragment>',`
      outgoingLight=(outgoingLight+diffuseColor.rgb*.085)*(1.-.24*wet);
      outgoingLight+=vec3(.46,.55,.66)*fresh*.38*min(1.,length(outgoingLight)*3.);
      #include <opaque_fragment>`);
  };
  const size=10,capacity=id==='valley'?568:id==='snow'?63:362;
  const pool=[],active=new Map(),dummy=new T.Object3D(),[dark,gold]=colors[id].map(v=>new T.Color(v));
  const tint=new T.Color();
  function plant(i,j){
    const near=blocks.filter(b=>abs(b.x-(i+.5)*size)<b.w+6&&abs(b.z-(j+.5)*size)<b.d+6);
    const rng=random(45101+i*151+j*7823);
    const mesh=pool.pop()??new T.InstancedMesh(geometry,material,capacity);
    mesh.name='Blade clusters';mesh.count=0;mesh.receiveShadow=true;
    for(let k=0;k<capacity;k++){
      const x=(i+rng())*size,z=(j+rng())*size,y=height(x,z);
      if(!grassHabitat(id,x,z,y)||onDock(x,z)||near.some(b=>abs(x-b.x)<b.w+.15&&abs(z-b.z)<b.d+.15))continue;
      const patch=.57+.23*sin(x*.89+z*.47)+.2*cos(z*1.71-x*.23);
      if(patch<rng()*.46)continue;
      const h=(.12+.29*patch)*(.62+rng()*.72)*(id==='snow'?.71:1);
      dummy.position.set(x,y-.035,z);dummy.rotation.y=rng()*6.28;dummy.scale.set(h*1.2,h,h*1.2);dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.copy(dark).lerp(gold,rng()*.64+patch*.22));
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.boundingSphere=null;
    if(mesh.count){
      mesh.computeBoundingSphere();
      // CPU bounds cannot see shader wind or the footstep displacement.
      // Keep animated blade tips from disappearing at the screen edge.
      mesh.boundingSphere.radius+=.5;
    }
    mesh.visible=mesh.count>0;root.add(mesh);
    return mesh;
  }
  let key='',queue=[];
  function update(pos){
    foot.value.copy(pos);
    const i=Math.floor(pos.x/size),j=Math.floor(pos.z/size),tier=climate.detail.value;
    range.value=tier===2?19:tier===1?15:9;
    const next=`${i},${j},${tier}`;
    if(next!==key){
      key=next;
      const r=tier?2:1;
      for(const [k,m] of active){
        const [x,z]=k.split(',').map(Number);
        if(abs(i-x)>r||abs(j-z)>r){active.delete(k);m.removeFromParent();pool.push(m)}
      }
      queue=[];
      for(let x=i-r;x<=i+r;x++)for(let z=j-r;z<=j+r;z++){
        const k=`${x},${z}`;
        if(!active.has(k))queue.push({x,z,k,d:hypot((x+.5)*size-pos.x,(z+.5)*size-pos.z)});
      }
      queue.sort((a,b)=>a.d-b.d);
    }
    for(let n=0;n<2&&queue.length;n++){
      const {k,x,z}=queue.shift();active.set(k,plant(x,z));
    }
    // The shader collapses distant blades, but they still cost draw calls and
    // vertex work. Cull whole tiles outside its radius, including while moving
    // within a tile (not just when the streaming key changes).
    for(const [k,mesh] of active){
      const [x,z]=k.split(',').map(Number);
      const dx=Math.max(x*size-pos.x,0,pos.x-(x+1)*size);
      const dz=Math.max(z*size-pos.z,0,pos.z-(z+1)*size);
      mesh.visible=mesh.count>0&&dx*dx+dz*dz<range.value*range.value;
    }
  }
  function dispose(){
    for(const mesh of [...pool,...active.values()]){mesh.removeFromParent();mesh.dispose()}
    active.clear();pool.length=0;geometry.dispose();material.dispose();
  }
  return {update,dispose,active};
}
