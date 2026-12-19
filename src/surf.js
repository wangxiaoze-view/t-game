// Signed distance in the same metre coordinate system as islandShore().
export const surfShader=`
uniform int basin;
float coastDistance(vec2 p){
  if(basin==4)return -113.-p.y;
  float d=min(6.-p.y-sin(p.x*.07)*6.+.0028*p.x*p.x,length(p-vec2(83.,-77.))-28.);
  return min(d,min(length(p+vec2(78.,64.))-24.,length(p+vec2(15.,145.))-33.));
}
float wavePhase(vec2 p,float d){
  float nearCoast=d+.38*sin(p.x*.55+time*.63)+.22*sin(p.y*.87+p.x*.31);
  float deep=dot(p,vec2(.19,-.91));
  return mix(nearCoast*.98,deep*.61,smoothstep(10.,65.,d))+time*1.62;
}`;
