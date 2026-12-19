import { smooth } from "./world.js";

export function daylight(hour) {
  const sun = smooth((hour - 5) / 2.5) * (1 - smooth((hour - 17.8) / 2.55));
  const warm = Math.max(
    1 - Math.abs(hour - 6.5) / 2,
    1 - Math.abs(hour - 18) / 2,
    0,
  );
  return { night: 1 - sun, warm: smooth(warm) };
}
// Keep the moon and stars continuous across midnight. It is a stylised sky, not an ephemeris.
export const stars = `
uniform float night, sidereal;
float skyHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float skyNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(skyHash(i),skyHash(i+vec2(1.,0.)),f.x),mix(skyHash(i+vec2(0.,1.)),skyHash(i+1.),f.x),f.y);
}
float starField(vec2 p,float limit){
  vec2 id=floor(p);float r=skyHash(id);
  vec2 center=.18+.64*vec2(skyHash(id+3.2),skyHash(id-5.1));
  float d=length(fract(p)-center);
  float glow=exp(-d*d*138.)+.09*exp(-d*d*19.);
  return step(limit,r)*glow*(.35+.65*skyHash(id+7.))*(.86+.14*sin(time*2.+r*459.));
}
vec3 starlight(vec3 n){
  vec3 dusk=mix(vec3(.054,.112,.193),vec3(.003,.007,.036),smoothstep(.0,.52,n.y));
  float h=smoothstep(.06,.28,n.y);
  vec2 p=n.xz/(1.+max(n.y,0.));
  p=mat2(cos(sidereal),-sin(sidereal),sin(sidereal),cos(sidereal))*p;
  float dust=skyNoise(p*9.)*.58+skyNoise(p*31.)*.28+skyNoise(p*83.)*.14;
  float band=exp(-30.*pow(abs(p.x+.32*p.y+.22+.16*dust),2.));
  float dots=starField(p*48.,.88)+.63*starField(p*104.,.944)+band*.31*starField(p*156.,.83);
  vec3 sky=dusk+(vec3(.054,.054,.13)*band*dust+vec3(.88,.93,1.)*dots)*h;
  float d=length(n-sunDir);
  float disk=1.-smoothstep(.031,.033,d);
  float crater=.77+.23*skyNoise(n.xy*97.);
  sky+=vec3(.76,.89,1.)*(disk*crater*1.95+.29*exp(-d*16.)+.075*exp(-d*4.));
  return mix(sky,dusk*.57,cover*.98);
}`;
