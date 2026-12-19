// Three perspective camera, conventional (non-reversed) device depth. Coordinates
// are in metres so the radii don't change with resolution or the photo zoom.
export const cameraSpace = `
uniform sampler2D zBuffer;
uniform vec2 clipping, slope;
uniform mat4 eyeToWorld;
uniform vec3 sunDir;
uniform float warm,cover,night;
float distanceAt(vec2 uv){
  float z=texture2D(zBuffer,uv).r;
  return clipping.x*clipping.y/(clipping.y+z*(clipping.x-clipping.y));
}
vec3 rayAt(vec2 uv){return vec3((2.*uv-1.)*slope,-1.);}
vec3 pointAt(vec2 uv){return rayAt(uv)*distanceAt(uv);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`;

// Half resolution: reconstruct the visible hemisphere, then integrate the sun's
// visibility along the camera ray using the directional light's actual PCF map.
export const lightingPass =
  cameraSpace +
  `
uniform highp sampler2DShadow visibility;
uniform mat4 eyeToSun;
uniform float haze;
vec3 tangentAt(vec3 p,vec2 d){
  vec3 a=p-pointAt(vUv-d),b=pointAt(vUv+d)-p;
  return abs(a.z)<abs(b.z)?a:b;
}
float ambient(vec3 p,float seed){
  if(p.z < -76.)return 0.;
  vec3 dx=tangentAt(p,vec2(texel.x*2.,0.)),dy=tangentAt(p,vec2(0.,texel.y*2.));
  vec3 n=normalize(cross(dx,dy));
  float radius=clamp(-p.z*.071,.36,1.38);
  vec2 span=radius/(-2.*p.z*slope);
  float sum=0.;
  vec2 dir=vec2(cos(seed*6.283),sin(seed*6.283));
  for(int i=0;i<14;i++){
    float r=(float(i)+.75)/14.;
    vec2 uv=vUv+dir*span*(.045+.955*r*r);
    vec3 v=pointAt(uv)-p;
    float len2=dot(v,v)+.0001;
    float angle=max(0.,(dot(n,v)-.008)*inversesqrt(len2)-.075);
    sum+=angle*max(0.,1.-len2/(radius*radius));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return min(.62,sum*.205)*(1.-smoothstep(39.,76.,-p.z));
}
float airLight(vec3 p,float seed){
  float lengthM=min(length(p),36.);
  vec3 ray=normalize(p);
  float facing=max(dot(mat3(eyeToWorld)*ray,sunDir),0.);
  vec3 origin=eyeToSun[3].xyz, delta=mat3(eyeToSun)*ray*(lengthM/12.);
  float lit=0.;
  for(int i=0;i<12;i++){
    vec3 q=origin+delta*(float(i)+seed);
    float border=max(abs(q.x-.5),abs(q.y-.5));
    lit+=mix(texture(visibility,q),.55,smoothstep(.43,.5,border));
  }
  float phase=.21+.44*pow(facing,3.)+1.34*pow(facing,21.);
  return lit/12.*phase*(1.-exp(-lengthM*haze))*(1.-.94*cover);
}
void main(){
  vec3 p=pointAt(vUv);
  float seed=hash(gl_FragCoord.xy);
  gl_FragColor=vec4(ambient(p,seed),airLight(p,seed),log2(1.-p.z)*.1,1.);
}`;

export const integrateLight =
  cameraSpace +
  `
uniform sampler2D lighting,noiseMap;
uniform float rain,streetY,aperture;
uniform vec2 focusUV;
// Joint bilateral upsampling avoids dark silhouettes against a bright sky.
vec2 gatherLight(float z){
  float ref=log2(1.+z)*.1;
  vec2 sum=vec2(0.);float weights=0.;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
    vec2 d=vec2(float(i),float(j));
    vec3 sampleLight=texture2D(lighting,vUv+texel*d*2.).rgb;
    float w=exp2(-abs(sampleLight.b-ref)*233.-.65*dot(d,d));
    sum+=sampleLight.rg*w;weights+=w;
  }
  return sum/max(.035,weights);
}
// Trace only on the horizontal stone/asphalt surfaces in the two street maps.
// A missed ray falls back to the material's environment contribution.
vec3 wetStreet(vec3 c,vec3 p){
  if(streetY<0.||rain<.01||p.z< -57.)return c;
  vec3 world=(eyeToWorld*vec4(p,1.)).xyz;
  if(abs(world.y-streetY)>.032)return c;
  vec2 uv=world.xz;
  float pool=texture2D(noiseMap,uv*.037).r+.39*texture2D(noiseMap,uv*.29).g;
  float smoothness=smoothstep(.36,.87,pool)*rain;
  if(smoothness<.03)return c;
  vec3 n=normalize(vec3(0.,1.,0.)*mat3(eyeToWorld));
  vec3 ray=reflect(normalize(p),n);
  ray.xy+=(texture2D(noiseMap,uv*.24).rg-.5)*.034;
  float stride=.17+.09*hash(gl_FragCoord.xy);
  vec3 q=p;
  for(int i=0;i<24;i++){
    q+=ray*stride;stride*=1.135;
    if(q.z>-.1)break;
    vec2 hit=.5-q.xy/(2.*q.z*slope);
    float edge=max(abs(hit.x-.5),abs(hit.y-.5));
    if(edge>.498)break;
    float dz=-q.z-distanceAt(hit);
    if(dz>0.){
      if(dz>stride*2.1)break;
      float f=pow(1.-abs(dot(normalize(p),n)),3.);
      return mix(c,texture2D(image,hit).rgb,(.16+.58*f)*smoothness*(1.-smoothstep(.35,.5,edge)));
    }
  }
  return c;
}
vec3 lens(vec3 c,float z){
  if(aperture<.01)return c;
  float focus=distanceAt(focusUV);
  float radius=clamp(abs(1./max(.6,z)-1./max(.6,focus))*aperture,0.,13.);
  if(radius<.65)return c;
  vec2 v=vec2(1.,0.);float total=1.;
  vec3 original=texture2D(image,vUv).rgb;
  vec3 blur=original;
  for(int i=0;i<24;i++){
    v=mat2(-.73737,.67549,-.67549,-.73737)*v;
    vec2 uv=vUv+v*texel*radius*sqrt((float(i)+.5)/24.);
    float sampleZ=distanceAt(uv);
    float w=step(z*.88,sampleZ);
    blur+=texture2D(image,uv).rgb*w;total+=w;
  }
  // Carry the local light and reflection contribution through the lens pass.
  vec3 blurred=blur/total;
  return mix(c,blurred+(c-original)*.62,smoothstep(.65,2.5,radius));
}
vec3 finishScene(vec3 c){
  vec3 p=pointAt(vUv);
  vec2 light=gatherLight(-p.z);
  c=wetStreet(c,p);
  c*=1.-light.r*vec3(1.,.955,.87);
  vec3 beam=mix(vec3(1.,.915,.75),vec3(1.,.53,.208),warm);
  beam=mix(beam,vec3(.095,.155,.295),night);
  c=mix(c,beam,min(.34,light.g));
  // In-focus texture contrast without sharpening the out-of-focus background.
  vec3 ring=texture2D(image,vUv+vec2(texel.x,0.)).rgb+texture2D(image,vUv-vec2(texel.x,0.)).rgb+
    texture2D(image,vUv+vec2(0.,texel.y)).rgb+texture2D(image,vUv-vec2(0.,texel.y)).rgb;
  c+=clamp(texture2D(image,vUv).rgb-.25*ring,vec3(-.051),vec3(.051))*.38;
  vec3 focused=lens(max(c,vec3(0.)),-p.z);
  return max(vec3(0.),focused);
}`;
