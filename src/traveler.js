import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import hikerUrl from "./nature/hiker.glb?url";
import { locomotion } from "./locomotion.js";

export async function traveler(scene) {
  const { scene: root } = await new GLTFLoader().loadAsync(hikerUrl);
  const body = root.getObjectByName("Hiker");
  body.castShadow = body.receiveShadow = true;
  body.frustumCulled = false;
  const pose = locomotion(root);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.84, 0.67),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; void main(){gl_FragColor=vec4(.04,.025,.018,.42*(1.-smoothstep(.03,1.,dot(p,p))));}`,
    }),
  );
  shadow.rotation.x = -Math.PI * 0.5;
  scene.add(root, shadow);
  function animate(t, dt, speed, jump, swim, surface, seat = false, gait) {
    pose(t, dt, speed, jump, swim, seat, gait);
    shadow.position.set(root.position.x, surface + 0.024, root.position.z);
    shadow.visible = !swim && !jump && !seat;
  }
  function fabric(canvas) {
    // Bind before the NPCs clone this material; all hikers share one texture.
    body.material.map = canvas;
    body.material.color.setScalar(1.16);
    body.material.bumpMap = canvas;
    body.material.bumpScale = 0.0011;
    body.material.roughness = 0.78;
  }
  return { root, shadow, animate, fabric };
}
