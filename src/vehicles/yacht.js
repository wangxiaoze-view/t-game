import * as T from "three";
import {
  group,
  mesh,
  grid,
  workshop,
  label,
  tau,
  steel,
  black,
  white,
  navy,
  gold,
  red,
  sides,
} from "./workshop.js";

export function yacht(root, mats) {
  const k = workshop(root, mats),
    leather = 0xd69454,
    deck = 0xae6739;
  const width = (z) =>
    1.51 -
    1.475 * Math.pow(Math.max(0, (-z + 0.5) / 5.52), 2.7) -
    0.12 * Math.pow(Math.max(0, z / 4.05), 3);
  const sheer = (z) => 1.04 + 0.42 * Math.pow(Math.max(0, -z / 5), 2.6);
  const band = (side, h1, h2, r1, r2, color, finish) =>
    k.part(
      grid(64, 1, (u, v) => {
        const z = -5 + u * 9.05;
        return [side * width(z) * (v ? r2 : r1), sheer(z) * (v ? h2 : h1), z];
      }),
      color,
      finish,
    );
  const rail = (s, h, r = 1) =>
    Array.from({ length: 25 }, (_, i) => {
      const z = -5 + (9.05 * i) / 24;
      return [s * width(z) * r, sheer(z) + h, z];
    });
  for (const s of sides) {
    band(s, -0.54, -0.02, 0, 0.8, black);
    band(s, -0.02, 0.15, 0.8, 0.88, white);
    band(s, 0.15, 0.7, 0.88, 1, navy);
    band(s, 0.7, 0.742, 1, 1.005, gold, "chrome");
    band(s, 0.742, 1, 1.005, 1, white);
    band(s, 1, 0.99, 1, 0.9, white);
    band(s, 0.99, 0.61, 0.9, 0.87, white);
    k.pipe(rail(s, 0), 0.032);
    k.pipe(rail(s, 0.45, 0.95).slice(0, 16), 0.021);
    for (const z of [-4.8, -4, -2.85, -1.6, -0.3, 0.55])
      k.rod(
        [s * width(z) * 0.95, sheer(z), z],
        [s * width(z) * 0.95, sheer(z) + 0.45, z],
        0.016,
      );
    for (const z of [-1.52, -0.68, 0.1, 0.88]) {
      const w = width(z) * 0.956;
      k.oval([s * w, 0.51, z], [0.062, 0.124, 0.324], steel, "chrome");
      k.oval([s * (w + 0.014), 0.51, z], [0.061, 0.101, 0.292], navy, "glass");
    }
    for (const z of [-2.3, 1.13, 3.74]) {
      const x = s * width(z) * 0.95;
      k.rod([x, 1.03, z], [x, 1.13, z], 0.032);
      k.rod([x, 1.13, z - 0.094], [x, 1.13, z + 0.094], 0.024);
    }
    k.oval(
      [s * 1.473, 1.078, -0.64],
      [0.067, 0.058, 0.115],
      s < 0 ? red : 0x25b776,
    );
    label(
      root,
      "SOLARA  32",
      [s * 1.504, 0.857, 1.79],
      1.48,
      0.18,
      [0, (s * Math.PI) / 2, 0],
      "#203b50",
    );
  }
  k.box([0, 0.437, 4.016], [2.65, 1.19, 0.13], white, "paint", 0.063);
  k.part(
    grid(52, 1, (u, v) => {
      const z = -5 + 9 * u;
      return [(v ? 1 : -1) * width(z) * 0.91, 0.676, z];
    }),
    deck,
    "satin",
  );
  for (let i = -11; i <= 11; i++) {
    const x = i * 0.112;
    let z = -5;
    while (width(z) * 0.9 < Math.abs(x)) z += 0.04;
    k.box(
      [x, 0.68, (z + 4) / 2],
      [0.106, 0.02, 4 - z],
      i % 3 ? 0xd2985e : 0xc88c55,
      "satin",
    );
  }
  // Bow lounge follows the taper, with piped cushions and a recessed hatch.
  for (let i = -4; i <= 4; i++) {
    const z = -3.15 + 0.52 * Math.pow(Math.abs(i) / 4, 1.52);
    k.box(
      [i * 0.205, 1.106, z],
      [0.201, 0.206, -2 * (z + 2.16)],
      i % 4 ? white : leather,
      "satin",
      0.062,
    );
  }
  k.box([0, 1.089, -4.17], [0.491, 0.15, 0.38], navy, "glass", 0.052);
  for (const s of sides) {
    k.rod([s * 0.118, 0.71, -4.752], [s * 0.118, 1.19, -4.752], 0.036);
    k.rod([s * 0.118, 1.19, -4.837], [s * 0.118, 1.19, -4.667], 0.023);
    for (let i = 0; i < 3; i++)
      k.box(
        [s * 0.43, 1.19 + i * 0.052, 3.821],
        [0.71, 0.024, 0.018],
        leather,
        "satin",
      );
  }
  label(
    root,
    "S O L A R A",
    [0, 1.471, 3.847],
    1.31,
    0.163,
    [0, 0, 0],
    "#17394b",
  );
  k.box([0, 1.026, 3.315], [2.45, 0.27, 0.682], leather, "satin", 0.12);
  k.box(
    [0, 1.306, 3.688],
    [2.48, 0.59, 0.23],
    white,
    "satin",
    0.095,
    [-0.13, 0, 0],
  );
  for (const s of sides) {
    k.box(
      [s * 1.085, 1.037, 2.454],
      [0.476, 0.25, 1.13],
      white,
      "satin",
      0.092,
    );
    k.box(
      [s * 1.03, 0.436, 4.35],
      [0.675, 0.132, 0.819],
      white,
      "paint",
      0.058,
    );
    for (let i = 0; i < 5; i++)
      k.box(
        [s * 1.03, 0.513, 4.126 + i * 0.122],
        [0.574, 0.019, 0.113],
        deck,
        "satin",
      );
  }
  k.box([0, 1.21, -0.65], [1.54, 1.14, 1.15], white, "paint", 0.145);
  k.box(
    [0, 1.799, -0.385],
    [1.346, 0.173, 0.667],
    black,
    "paint",
    0.078,
    [0.29, 0, 0],
  );
  for (const s of sides) {
    k.box(
      [s * 0.37, 1.895, -0.359],
      [0.49, 0.027, 0.312],
      0x155771,
      "glass",
      0,
      [0.32, 0, 0],
    );
    k.rod([s * 0.892, 0.72, 0.79], [s * 0.892, 2.889, 0.87], 0.041);
    k.rod([s * 0.892, 0.72, -1.4], [s * 0.892, 2.89, -0.86], 0.041);
    k.rod([s * 0.888, 2.1, -1.03], [s * 0.892, 2.858, 0.831], 0.029);
  }
  k.box(
    [0, 2.14, -1.03],
    [1.66, 0.98, 0.048],
    0x285870,
    "glass",
    0.022,
    [-0.265, 0, 0],
  );
  k.rod([0, 1.637, -0.17], [0, 1.655, 0.127], 0.044);
  k.ring([0, 1.655, 0.137], 0.206, 0.022, black, "paint", [0, 0, 0]);
  for (let i = 0; i < 3; i++)
    k.rod(
      [0, 1.655, 0.137],
      [
        0.207 * Math.sin((i * tau) / 3),
        1.655 + 0.207 * Math.cos((i * tau) / 3),
        0.137,
      ],
      0.012,
    );
  k.box([0, 2.898, -0.19], [2.39, 0.159, 2.88], white, "paint", 0.077);
  k.box([0, 2.995, -0.19], [2.127, 0.064, 2.6], navy, "glass", 0.03);
  k.rod([0, 3, 0.07], [0, 3.27, 0.07], 0.24, white, "paint", 0.19, 28);
  k.rod([0.6, 2.986, 0.95], [0.6, 4.16, 1.07], 0.012);
  const motors = [];
  for (const s of sides) {
    const mount = group(root, s * 0.41, 0.32, 4.348),
      m = workshop(mount, mats);
    m.box(
      [0, 0.352, 0],
      [0.641, 0.872, 0.851],
      black,
      "paint",
      0.185,
      [0.12, 0, 0],
    );
    m.box([0, 0.524, 0.394], [0.52, 0.062, 0.086], red, "tail", 0.026);
    m.box([0, 0, 0], [0.496, 1.12, 0.451], navy, "paint", 0.12);
    for (let j = 0; j < 5; j++)
      m.box(
        [0, 0.171 + j * 0.046, 0.411],
        [0.36, 0.017, 0.045],
        steel,
        "chrome",
      );
    m.bake();
    motors.push(mount);
  }
  k.bake();
  const foam = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { phase: { value: 0 }, power: { value: 0 } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float phase,power;void main(){float t=v.y*48.-phase;float x=abs(v.x-.5)*2.;float ripple=sin(54.*x+sin(t)*3.)*sin(t*2.6+x*14.);float a=smoothstep(.56,.86,x)*(1.-smoothstep(.85,1.,x))+.33*(1.-x);gl_FragColor=vec4(.8,.96,1.,power*a*(1.-v.y)*(.78+.44*ripple));}`,
  });
  const wake = mesh(
    root,
    grid(1, 1, (u, v) => [(u - 0.5) * (2.9 + v * 5.8), 0, 3.6 + v * 11]),
    foam,
  );
  wake.castShadow = false;
  return (d, t) => {
    for (const m of motors) m.rotation.y = -d.steer * 0.34;
    wake.visible = d.speed > 0.5;
    wake.rotation.set(-d.pitch, 0, -root.rotation.z, "ZXY");
    wake.position.y = 0.09 - root.position.y;
    foam.uniforms.power.value = d.speed / 15;
    foam.uniforms.phase.value = t * 16;
  };
}
