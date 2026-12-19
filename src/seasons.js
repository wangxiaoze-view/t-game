import {clamp} from './world.js';

// Keep surface history separate from falling precipitation. Time is simulation
// time (not wall time), so pausing or changing maps never catches up in a burst.
export function surfaceCycle(){
  const local=new Map(),wetness={value:0},snowpack={value:0},wind={value:.45},detail={value:1};
  let id='valley',previous;
  function enter(next){
    local.set(id,[wetness.value,snowpack.value]);
    id=next;
    [wetness.value,snowpack.value]=local.get(id)??[0,0];
    previous=undefined;
  }
  function advance(t,precip,cloud,night,quality){
    const dt=previous==null?0:clamp(t-previous,0,.25);
    previous=t;
    detail.value=quality;
    wind.value=(.45+cloud*.64+precip*.38)*(.94+.16*Math.sin(t*.71)+.11*Math.cos(t*1.23));
    const drying=(1-.78*cloud)*(1-.75*night);
    if(id==='snow'){
      // This is fresh powder on top of a permanent alpine base.
      snowpack.value=clamp(snowpack.value+dt*(precip*.056-(1-precip)*drying*.019),0,1);
    }else{
      const speed=id==='desert'?.062:.024;
      wetness.value=clamp(wetness.value+dt*(precip*.29-(1-precip)*speed*drying),0,1);
    }
  }
  return {enter,advance,wetness,snowpack,wind,detail};
}

// A long wave of wind plus short, local eddies. Direction is shared across
// trees, grass, drifting leaves and flurries instead of rotating per instance.
export const gustGLSL=`
vec2 windAt(vec2 p,float t,float strength){
  float broad=sin(dot(p,vec2(.24,.11))-t*1.95);
  float eddy=sin(dot(p,vec2(-.57,.69))+t*2.73);
  float pulse=.54+.41*broad+.17*eddy+.12*sin(p.x*2.3-t*4.1);
  return strength*vec2(pulse,.38*pulse+.23*eddy);
}`;

// Apply a fresh layer only to upward-facing surfaces. The snow line collects
// in pockets first. Compose with existing window, lamp and patina materials.
export function powderCoat(material,climate,kind){
  const base=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-powder-'+kind;
  material.onBeforeCompile=function(s,r){
    base.call(this,s,r);
    s.uniforms.powder=climate.snowpack;
    s.fragmentShader='uniform float powder;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 sp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float speck=.5+.23*sin(dot(sp.xz,vec2(4.3,3.6)))+.18*sin(sp.z*12.7-sp.x*6.2)+.09*cos(sp.y*9.+sp.z*25.);
      float up=inverseTransformDirection(normal,viewMatrix).y;
      float exposed=${kind==='fir'?'(.34+.66*abs(up))':'smoothstep(.33,.84,up)'};
      float dust=exposed*smoothstep(0.,.52,powder*1.32-.72*speck);
      vec3 snowBounce=vec3(.74,.87,1.)*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)/max(diffuseColor.rgb,vec3(.024));
      outgoingLight=mix(outgoingLight,snowBounce,dust*.91);
      #include <opaque_fragment>`);
  };
}
