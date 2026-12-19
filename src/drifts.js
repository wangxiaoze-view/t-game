import * as T from 'three';
import {random} from './world.js';

// Low, wind-scoured drifts along the verges. Their skirts remain buried, so the
// snow grows without lifting the road or shifting entries and physics colliders.
export function driftBanks(root,region,climate,snow){
  const rng=random(1239),positions=[],uv=[],indices=[],depths=[];
  const stride=9;
  for(const side of [-1,1])for(let j=0;j<67;j++){
    const x=side*(3.68+1.36*rng()),z=39-j*.865+rng()*.5;
    const rx=.63+rng()*.71,rz=.87+rng()*1.36;
    const height=.16+rng()*.31,start=depths.length;
    for(let v=0;v<stride;v++)for(let u=0;u<stride;u++){
      const a=u*.25-1,b=v*.25-1;
      const wx=x+a*rx,wz=z+b*rz;
      const weight=Math.max(0,1-a*a-b*b);
      const y=region.height(wx,wz)-.118+.1*weight;
      positions.push(wx,y,wz);uv.push(wx*.38,wz*.38);
      depths.push(height*weight*weight*(.91+.12*Math.sin(wx*5+wz*3)));
      const n=start+v*stride+u;
      if(v&&u)indices.push(n-stride-1,n-1,n,n-stride-1,n,n-stride);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const material=new T.MeshStandardMaterial({map:snow,color:0xe4f1ff,roughness:1});
  const mesh=new T.Mesh(geometry,material);mesh.name='Fresh drifts';
  mesh.receiveShadow=true;mesh.castShadow=true;mesh.visible=false;root.add(mesh);
  let old=-1;
  return ()=>{
    const level=Math.round(climate.snowpack.value*32);
    if(level===old)return;
    old=level;mesh.visible=level>1;
    if(!mesh.visible)return;
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,positions[3*i+1]+depths[i]*level/32);
    p.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
  };
}
