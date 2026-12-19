// Model UVs for each office pane start at the lower left and span metres / 3.
// Trace a shallow display bay behind the glass instead of adding rooms per floor.
export function shopWindows(material, sky, climate) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.panorama = { value: sky };
    shader.uniforms.dusk = climate.night;
    shader.vertexShader =
      "varying vec2 shopUv;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
      shopUv=uv*3.;`,
      );
    shader.fragmentShader =
      `varying vec2 shopUv;
      uniform sampler2D panorama;
      uniform float dusk;\n` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 reflected=reflect(-eye,wn);
      vec2 skyUv=vec2(.92+atan(reflected.z,reflected.x)*.15915, pow(abs(reflected.y),.85));
      float facing=max(.001,dot(wn,eye));
      vec2 ray=-vec2(dot(eye,cross(vec3(0.,1.,0.),wn)),eye.y)/facing;
      bool door = vColor.r>vColor.g*.44;
      vec2 size=door ? vec2(2.1,3.1) : vec2(4.04,3.72);
      vec2 hit=mix(shopUv,size-shopUv,step(vec2(0.),ray))/max(abs(ray),vec2(.0001));
      float depth=min(3.3,min(hit.x,hit.y));
      vec2 pt=shopUv+depth*ray;
      vec3 oak=vec3(.26,.125,.059);
      vec3 room=vec3(.25,.2,.14);
      if(depth>=3.29){
        vec2 shelf=pt*vec2(3.,1.8);
        float seed=fract(sin(dot(floor(shelf)+floor(wp.xz/12.),vec2(53.,91.)))*1934.);
        room*=.46+.29*fract(shelf.y);
        if(fract(shelf.y)<.11 || fract(pt.x*.75)<.08)room=oak*.55;
        else if(fract(shelf.y)<.33+.53*seed && abs(fract(shelf.x)-.5)<.31)
          room=mix(vec3(.06,.13,.14),vec3(.53,.18,.06),seed);
      }else if(hit.y<hit.x){
        if(ray.y>0.){
          room*=.61;
          vec2 light=abs(fract(vec2(pt.x,depth)*vec2(.76,.58))-.5);
          if(length(light)<.082)room=vec3(3.,2.24,1.32);
        }else room=oak*(.37+.51*step(.027,fract(pt.x*4.)));
      }else {
        float wallPanel=fract(depth*1.1);
        room*=.17+.14*step(.1,wallPanel);
        if(wallPanel>.17 && wallPanel<.88 && pt.y>1.25 && pt.y<2.29){
          room=vec3(.065,.067,.055);
          if(wallPanel>.21 && wallPanel<.84 && pt.y>1.31 && pt.y<2.23)
            room=vec3(.21,.125,.057)*(.64+.49*sin(wallPanel*3.+pt.y*2.3));
        }
      }
      vec2 counter=shopUv+ray*1.48;
      if(depth>1.48 && !door && counter.y<1.12 && abs(counter.x-2.)<1.69)
        room=counter.y>1.?vec3(.9,.77,.52):oak*(.33+.28*step(.12,fract(counter.x*7.)));
      vec3 sky=texture2D(panorama,skyUv).rgb;
      float fresnel=(.063+.37*pow(1.-min(1.,facing),3.))*(1.-.93*dusk);
      float edge=smoothstep(0.,.46,min(min(pt.x,size.x-pt.x),min(pt.y,size.y-pt.y)));
      outgoingLight=outgoingLight*.24+room*(.62+edge*.25+.24*dusk)+sky*fresnel*vec3(.57,.73,.85);
      #include <opaque_fragment>`,
      );
  };
}
