import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { lightingPass, integrateLight } from "./optics.js";

export function filmSize(width, height, quality) {
  return {
    light: quality === 2 ? [Math.ceil(width / 2), Math.ceil(height / 2)] : null,
    halo: [Math.ceil(width / 4), Math.ceil(height / 4)],
  };
}

// The shutter uses exactly the same linear scene buffers and grade as the display.
export function film(renderer, scene, camera, climate, sun, assets) {
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const options = { type: hdr ? T.HalfFloatType : T.UnsignedByteType };
  const halo = new T.WebGLRenderTarget(1, 1, {
    ...options,
    depthBuffer: false,
  });
  const light = new T.WebGLRenderTarget(1, 1, {
    ...options,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const uniforms = {
    image: { value: null },
    texel: { value: new T.Vector2() },
    halo: { value: halo.texture },
    lighting: { value: light.texture },
    zBuffer: { value: null },
    visibility: { value: null },
    eyeToSun: { value: new T.Matrix4() },
    eyeToWorld: { value: camera.matrixWorld },
    clipping: { value: new T.Vector2(camera.near, camera.far) },
    slope: { value: new T.Vector2() },
    haze: { value: 0.005 },
    streetY: { value: -1 },
    noiseMap: { value: assets.waves },
    warm: climate.warm,
    cover: climate.cover,
    night: climate.night,
    rain: climate.wetness,
    sunDir: climate.sunDir,
    focusUV: { value: new T.Vector2(0.5, 0.5) },
    aperture: { value: 0 },
  };
  function pass(fragment) {
    return new FullScreenQuad(
      new T.ShaderMaterial({
        uniforms,
        depthWrite: false,
        depthTest: false,
        vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `uniform sampler2D image;uniform vec2 texel;varying vec2 vUv;\n${fragment}`,
      }),
    );
  }
  const lighting = pass(lightingPass);
  const highlights = pass(`void main(){
    vec3 sum=vec3(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec3 c=texture2D(image,vUv+vec2(float(i),float(j))*texel*3.).rgb;
      sum+=min(max(c-.71,0.),3.);
    }
    gl_FragColor=vec4(sum/9.,1.);
  }`);
  function composite(cinematic) {
    return pass(
      (cinematic
        ? integrateLight
        : "uniform float warm,cover;vec3 finishScene(vec3 c){return c;}") +
        `
    uniform sampler2D halo;
    void main(){
      vec3 c=finishScene(texture2D(image,vUv).rgb);
      vec3 bloom=texture2D(halo,vUv).rgb*4.;
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        bloom+=texture2D(halo,vUv+vec2(cos(a),sin(a))*texel*10.).rgb;
      }
      c+=bloom*(.011+.01*warm);
      float lum=dot(c,vec3(.2126,.7152,.0722));
      float shadow=1.-smoothstep(.01,.28,lum);
      c=mix(vec3(lum),c,.98-.09*cover);
      c*=mix(vec3(1.075,1.034,.976),vec3(.875,.965,1.12),shadow);
      c=pow(max(vec3(0.),c*1.17),vec3(1.085))+shadow*vec3(.003,.005,.009);
      c=min(c,.56)+.44*(1.-exp(-max(c-.56,0.)/.44));
      vec2 lensUV=(vUv-.5)*vec2(1.38,1.14);
      c*=1.-.175*smoothstep(.1,.86,dot(lensUV,lensUV));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    );
  }
  const standard = composite(false),
    cinematic = composite(true);
  let mode = 0,
    image;
  function resize(quality) {
    const { width, height } = renderer.domElement;
    if (quality !== mode) {
      image?.dispose();
      image = null;
      uniforms.zBuffer.value = null;
      uniforms.image.value = null;
      if (mode === 2) light.dispose();
      mode = quality;
    }
    if (!mode) {
      halo.dispose();
      return;
    }
    if (!image) {
      image = new T.WebGLRenderTarget(width, height, {
        ...options,
        samples: Math.min(2, renderer.capabilities.maxSamples),
        depthTexture:
          mode === 2
            ? new T.DepthTexture(width, height, T.UnsignedIntType)
            : null,
      });
      uniforms.image.value = image.texture;
      uniforms.zBuffer.value = image.depthTexture;
    }
    image.setSize(width, height);
    const sizes = filmSize(width, height, mode);
    if (sizes.light) light.setSize(...sizes.light);
    halo.setSize(...sizes.halo);
    uniforms.texel.value.set(1 / width, 1 / height);
  }
  function setRegion(id) {
    uniforms.haze.value =
      {
        snow: 0.008,
        desert: 0.0065,
        town: 0.0048,
        island: 0.0025,
        city: 0.0035,
      }[id] ?? 0.0042;
    uniforms.streetY.value = id === "city" ? 1.2 : id === "town" ? 1.15 : -1;
  }
  function focus(aperture, x = 0.5, y = 0.5) {
    uniforms.focusUV.value.set(x, 1 - y);
    uniforms.aperture.value = aperture;
  }
  function draw() {
    if (!mode) {
      renderer.render(scene, camera);
      return;
    }
    renderer.setRenderTarget(image);
    renderer.render(scene, camera);
    const detailed =
      mode === 2 && sun.shadow.map?.depthTexture?.compareFunction != null;
    if (detailed) {
      uniforms.visibility.value = sun.shadow.map.depthTexture;
      uniforms.eyeToSun.value.multiplyMatrices(
        sun.shadow.matrix,
        camera.matrixWorld,
      );
      const projection = camera.projectionMatrix.elements;
      uniforms.slope.value.set(1 / projection[0], 1 / projection[5]);
      renderer.setRenderTarget(light);
      lighting.render(renderer);
    }
    renderer.setRenderTarget(halo);
    highlights.render(renderer);
    renderer.setRenderTarget(null);
    (detailed ? cinematic : standard).render(renderer);
  }
  return { resize, draw, focus, setRegion };
}
