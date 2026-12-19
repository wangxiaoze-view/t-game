import * as T from 'three';
import {smooth} from './world.js';

const {sin,cos,abs,PI,min}=Math;
const profiles={
  valley:[0x244938,0x788582,82],snow:[0x365363,0xe7f2fe,110],
  town:[0x215443,0x7d9180,93],desert:[0xb26942,0xffc187,97],
  island:[0x175248,0x74a473,66],city:[0x364f53,0x819597,57],
};
// A continuous function in Cartesian coordinates, including across the last
// azimuth. Ridges follow nested, warped contours rather than isolated cones.
export function ridgePoint(id,column,row){
  const angle=(column%640)*PI/320,x=sin(angle),z=-cos(angle);
  const alpine=id==='valley'||id==='snow';
  // Vertex rows begin outside the rectangular travel boundary, including its corners.
  const start=alpine?384:min(218/abs(x),223/abs(z));
  const r=start+row*(641-start);
  const u=x*r,v=z*r;
  const fold=sin(u*.024+cos(v*.037))+cos(v*.03+sin(u*.044));
  const spine=abs(sin(.052*u+.036*v+fold*.9));
  const crag=sin(.183*u+fold*3.7)+.61*sin(.31*v+.53*u)+.27*cos(u*.94-v*.63);
  const massif=.58+.16*fold+.26*(1-spine)+.052*crag;
  const flank=.28+.72*(1-abs(sin(8*row+fold*.65+1.56)));
  let y=profiles[id][2]*massif*flank;
  if(alpine)y+=56*row+12*spine;
  if(id==='island')y*=smooth((.56+sin(4*angle+.4)+.57*cos(7*angle))/.83);
  if(id==='city')y*=.72+.26*cos(2*angle);
  if(id==='desert')y=12+.88*y+12*smooth((massif-.61)/.14);
  return [u,y*smooth(row/.29)*(1-smooth((row-.82)/.18))-8,v];
}

export function ridgelines(root,id,assets,climate){
  const [lo,hi]=profiles[id];
  const geometry=new T.PlaneGeometry(1,1,640,56),{position,uv}=geometry.attributes;
  for(let j=0;j<=56;j++)for(let i=0;i<=640;i++){
    const [x,y,z]=ridgePoint(id,i,j/56),idx=j*641+i;
    position.setXYZ(idx,x,y,z);
    uv.setXY(idx,(i/640)*18,y*.026);
  }
  // Row direction is outwards, invert the winding to keep the normals up.
  const ix=geometry.index.array;
  for(let i=0;i<ix.length;i+=3){const a=ix[i];ix[i]=ix[i+1];ix[i+1]=a}
  geometry.computeVertexNormals();
  const n=geometry.attributes.normal;
  for(let j=0;j<=56;j++){
    const i=641*j;const a=new T.Vector3().fromBufferAttribute(n,i).add(new T.Vector3().fromBufferAttribute(n,i+640)).normalize();
    n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i+640,a.x,a.y,a.z);
  }
  const mat=new T.MeshBasicMaterial({map:assets.strata,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{low:{value:new T.Color(lo)},high:{value:new T.Color(hi)},sun:climate.sunDir,storm:climate.cover,dark:climate.night,heat:climate.warm});
    const vary='varying vec3 slope;varying float heightM;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      slope=normal;heightM=position.y;`);
    s.fragmentShader=vary+'uniform vec3 low,high,sun;uniform float storm,dark,heat;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 rock=texture2D(map,vMapUv).rgb;
      vec3 n=normalize(slope);
      float light=.41+.69*max(0.,dot(n,sun))+.26*rock.r;
      float exposed=smoothstep(23.,95.,heightM+25.*rock.g-13.*n.y);
      vec3 land=mix(low,high,exposed)*light;
      diffuseColor.rgb=land*vec3(1.,1.-.36*heat,1.-.64*heat)*(1.-.67*storm)*(1.-.89*dark);`);
  };
  const mesh=new T.Mesh(geometry,mat);mesh.name='Outer ridgelines';root.add(mesh);
  return mesh;
}
