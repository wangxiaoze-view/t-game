import * as T from "three";
import {
  group,
  mesh,
  grid,
  loft,
  workshop,
  label,
  tau,
  steel,
  black,
  white,
  rubber,
  red,
  navy,
  gold,
  sides,
} from "./workshop.js";
const { sin, cos, PI, pow } = Math;
export function plane(root, mats) {
  const k = workshop(root, mats),
    yellow = 0xf7a918;
  k.part(
    loft(
      [
        [-2.56, 1.382, 0.36, 0.349],
        [-2.35, 1.355, 0.51, 0.428],
        [-1.4, 1.333, 0.592, 0.511],
        [-0.64, 1.354, 0.659, 0.598],
        [0.34, 1.332, 0.632, 0.576],
        [1.23, 1.278, 0.48, 0.43],
        [3.9, 1.307, 0.15, 0.16],
        [4.387, 1.33, 0.015, 0.05],
      ],
      0.8,
    ),
    white,
  );
  k.part(
    loft(
      [
        [-1.32, 1.716, 0.486, 0.123],
        [-0.68, 1.94, 0.586, 0.456],
        [0.49, 1.944, 0.603, 0.481],
        [1.42, 1.651, 0.36, 0.15],
      ],
      0.73,
    ),
    navy,
    "glass",
  );
  k.rod([0, 1.38, -2.565], [0, 1.38, -2.643], 0.339, black, "satin", 0.307, 44);
  k.rod([0, 1.38, -2.643], [0, 1.38, -2.836], 0.218, yellow, "paint", 0.04, 36);
  k.rod([0, 1.78, -1.27], [0, 2.395, -0.63], 0.026, white, "paint");
  // Closed airfoil sections with tapered chord, dihedral and rounded tips.
  function wing(s, a, b, y, z, chord, paint, vertical = false) {
    k.part(
      grid(56, 12, (u, v) => {
        const span = a + (b - a) * v,
          t = (1 - cos(u * tau)) * 0.5;
        // Use the full span, not the paint band's end, for a continuous airfoil.
        const uSpan = span / (vertical ? 1.37 : y > 2 ? 5.21 : 1.86);
        const c = chord * (1 - 0.12 * uSpan) * (1 - 0.28 * pow(uSpan, 35));
        const profile =
          0.59 *
          c *
          (0.2969 * Math.sqrt(t) -
            0.126 * t -
            0.3516 * t * t +
            0.2843 * t ** 3 -
            0.1036 * t ** 4) *
          Math.sign(sin(u * tau));
        return vertical
          ? [profile, y + span, z + t * c + span * 0.511]
          : [s * span, y + profile + 0.026 * span, z + t * c + 0.047 * span];
      }),
      paint,
    );
  }
  wing(1, 0, 1.18, 1.303, 2.72, 1.44, navy, true);
  wing(1, 1.18, 1.37, 1.303, 2.72, 1.44, yellow, true);
  const ailerons = [];
  for (const s of sides) {
    for (const [a, b, col] of [
      [0, 4.04, white],
      [4.04, 4.22, navy],
      [4.22, 4.42, white],
      [4.42, 5.21, yellow],
    ])
      wing(s, a, b, 2.39, -1.119, 1.815, col);
    wing(s, 0, 1.65, 1.373, 3.05, 0.98, white);
    wing(s, 1.65, 1.86, 1.373, 3.05, 0.98, yellow);
    k.oval([s * 5.195, 2.522, -0.216], [0.062, 0.058, 0.528], yellow);
    k.oval(
      [s * 5.233, 2.541, -0.49],
      [0.045, 0.049, 0.092],
      s > 0 ? 0x13b576 : red,
      s > 0 ? "paint" : "tail",
    );
    k.rod(
      [s * 0.586, 1.044, -0.215],
      [s * 3.671, 2.49, -0.517],
      0.043,
      white,
      "paint",
    );
    k.rod(
      [s * 0.61, 1.68, -0.902],
      [s * 0.57, 2.375, -0.62],
      0.043,
      white,
      "paint",
    );
    k.rod(
      [s * 0.63, 1.68, 0.021],
      [s * 0.588, 2.408, 0.044],
      0.043,
      white,
      "paint",
    );
    k.rod(
      [s * 0.571, 1.595, 0.821],
      [s * 0.564, 2.381, 0.521],
      0.066,
      white,
      "paint",
    );
    k.rod(
      [s * 0.632, 1.65, -0.676],
      [s * 0.624, 1.649, 0.638],
      0.023,
      yellow,
      "paint",
    );
    for (const [dy, r, col] of [
      [0, 0.054, navy],
      [0.105, 0.023, yellow],
    ])
      k.pipe(
        [
          [s * 0.378, 1.394 + dy, -2.551],
          [s * 0.572, 1.355 + dy, -1.815],
          [s * 0.655, 1.315 + dy, -0.66],
          [s * 0.632, 1.285 + dy, 0.401],
          [s * 0.452, 1.286 + dy, 1.513],
          [s * 0.155, 1.33 + dy, 3.85],
        ],
        r,
        col,
        "paint",
      );
    k.rod(
      [s * 0.24, 0.98, 0.114],
      [s * 1.012, 0.267, 0.445],
      0.066,
      white,
      "paint",
    );
    k.rod([s * 0.79, 0.48, 0.377], [s * 1.014, 0.24, 0.448], 0.034);
    k.rod(
      [s * 0.39, 1.463, -2.267],
      [s * 0.542, 1.46, -2.028],
      0.068,
      black,
      "satin",
    );
    for (let i = 0; i < 6; i++)
      k.rod(
        [s * (0.565 + i * 0.009), 1.39, -1.831 + i * 0.061],
        [s * (0.557 + i * 0.009), 1.581, -1.786 + i * 0.061],
        0.013,
        black,
        "satin",
      );
    const hinge = group(root, s * 3.87, 2.491, 0.704);
    hinge.rotation.z = s * 0.026;
    const flap = workshop(hinge, mats);
    flap.box([0, 0, 0.058], [2.05, 0.029, 0.131], white, "paint", 0.012);
    flap.box([0, 0, 0.006], [2.05, 0.036, 0.015], navy, "paint");
    flap.box([s * 0.795, 0, 0.062], [0.45, 0.031, 0.132], yellow, "paint");
    flap.bake();
    ailerons.push([s, hinge]);
    k.rod(
      [s * 0.921, 2.46, 0.457],
      [s * 4.997, 2.56, 0.479],
      0.008,
      navy,
      "paint",
    );
    for (const x of [1.06, 2.18, 2.835, 3.95, 4.872]) {
      k.rod(
        [s * x, 2.398 + x * 0.026, 0.619],
        [s * x, 2.385 + x * 0.026, 0.742],
        0.017,
        steel,
      );
    }
    k.rod(
      [s * 0.217, 1.434, 3.86],
      [s * 1.594, 1.445, 3.817],
      0.009,
      navy,
      "paint",
    );
    label(root, "SB-07", [s * 0.078, 2.138, 3.771], 1.025, 0.25, [
      0,
      (s * PI) / 2,
      0,
    ]);
  }
  k.rod([0, 1.036, -1.98], [0, 0.234, -1.98], 0.048);
  for (const [x, z] of [
    [-1.02, 0.448],
    [1.02, 0.448],
    [0, -1.98],
  ]) {
    k.ring([x, 0.223, z], 0.156, 0.067, rubber, "satin");
    k.rod(
      [x - 0.081, 0.223, z],
      [x + 0.081, 0.223, z],
      0.112,
      steel,
      "chrome",
      undefined,
      24,
    );
    k.oval([x, 0.302, z + 0.049], [0.126, 0.14, 0.39], yellow);
  }
  k.bake();
  const prop = group(root, 0, 1.38, -2.699),
    p = workshop(prop, mats);
  for (const s of sides) {
    p.oval(
      [0, 0.542 * s, 0],
      [0.097, 0.59, 0.038],
      black,
      "satin",
      [0, 0.35, 0.113],
    );
    p.rod(
      [-0.111 * s, 0.991 * s, 0],
      [-0.121 * s, 1.079 * s, 0],
      0.057,
      yellow,
      "paint",
      0.044,
    );
  }
  p.bake();
  return (d, t) => {
    prop.rotation.z = t * 21 + d.travel * 0.91;
    for (const [s, hinge] of ailerons) hinge.rotation.x = -s * d.steer * 0.51;
  };
}

function envelope() {
  const canvas = document.createElement("canvas");
  canvas.width = 3072;
  canvas.height = 1536;
  const ctx = canvas.getContext("2d"),
    palette = [
      "#d74926",
      "#f58524",
      "#ffc550",
      "#fff0cf",
      "#1a8892",
      "#104560",
      "#1a8892",
      "#fff0cf",
    ];
  for (let i = 0; i < 24; i++) {
    const x = i * 128;
    ctx.fillStyle = palette[i % 8];
    ctx.fillRect(x, 0, 128, 1536);
    for (const [y, color] of [
      [780, "#fff0cf"],
      [855, "#133e56"],
      [955, "#fff0cf"],
      [1000, palette[(i + 3) % 8]],
    ]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 128, y);
      ctx.lineTo(x + 128, y + 82);
      ctx.lineTo(x + 64, y + 146);
      ctx.lineTo(x, y + 82);
      ctx.fill();
    }
    const gradient = ctx.createLinearGradient(x, 0, x + 128, 0);
    gradient.addColorStop(0, "#19070449");
    gradient.addColorStop(0.32, "#ffffff09");
    gradient.addColorStop(0.82, "#ffffff00");
    gradient.addColorStop(1, "#18070437");
    ctx.fillStyle = gradient;
    ctx.fillRect(x, 0, 128, 1536);
    ctx.fillStyle = "#32190765";
    ctx.fillRect(x, 0, 3, 1536);
    ctx.fillStyle = "#ffefd998";
    ctx.fillRect(x + 3, 0, 2, 1536);
  }
  for (let y = 0; y < 1536; y += 64) {
    ctx.fillStyle = "#361c1130";
    ctx.fillRect(0, y, 3072, 2);
    ctx.fillStyle = "#fefce539";
    ctx.fillRect(0, y + 2, 3072, 1);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.8,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0xffb06e,
  });
}
export function balloon(root, mats) {
  const k = workshop(root, mats),
    fabric = envelope();
  const profile = new T.CatmullRomCurve3(
    [
      [1.06, 3.86],
      [1.43, 4.8],
      [3.71, 7.78],
      [5.282, 10.58],
      [5.74, 12.83],
      [5.258, 15.07],
      [3.841, 16.963],
      [1.869, 17.97],
      [0, 18.21],
    ].map(([r, y]) => new T.Vector3(r, y, 0)),
  );
  mesh(
    root,
    grid(24 * 10, 80, (u, v) => {
      const p = profile.getPoint(v),
        r = p.x * (1 - 0.026 * pow(Math.abs(cos(u * tau * 12)), 6)),
        a = u * tau;
      return [sin(a) * r, p.y, cos(a) * r];
    }),
    fabric,
  );
  k.ring([0, 3.86, 0], 1.049, 0.044, black, "satin", [PI / 2, 0, 0]);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      x = sin(a),
      z = cos(a);
    k.rod(
      [x * 1.036, 3.853, z * 1.036],
      [x * 0.68, 2.284, z * 0.579],
      0.012,
      black,
      "satin",
    );
    k.rod(
      [x * 0.68, 2.284, z * 0.579],
      [Math.sign(x || 1) * 0.68, 2.26, Math.sign(z || 1) * 0.566],
      0.009,
      steel,
    );
  }
  // Alternating willow courses over the leather-trimmed basket.
  k.box([0, 0.49, 0], [1.61, 0.984, 1.376], 0x80512d, "satin", 0.143);
  for (let i = 0; i < 28; i++) {
    const y = 0.064 + i * 0.032;
    for (const s of sides) {
      const tint = [0xbc8344, 0xa96c36, 0xd89956][i % 3];
      k.rod([s * 0.8, y, -0.61], [s * 0.8, y, 0.61], 0.019, tint, "satin");
      k.rod(
        [-0.711, y, s * 0.689],
        [0.711, y, s * 0.689],
        0.019,
        tint,
        "satin",
      );
    }
  }
  for (const s of sides) {
    for (let j = -4; j <= 4; j++) {
      k.rod(
        [j * 0.164, 0.042, s * 0.694],
        [j * 0.164, 0.963, s * 0.694],
        0.014,
        0x976334,
        "satin",
      );
      k.rod(
        [s * 0.803, 0.042, j * 0.14],
        [s * 0.803, 0.963, j * 0.14],
        0.014,
        0x976334,
        "satin",
      );
    }
    k.rod(
      [s * 0.79, 0.968, -0.68],
      [s * 0.79, 0.968, 0.68],
      0.061,
      0x502a1b,
      "satin",
    );
    k.rod(
      [-0.8, 0.968, s * 0.683],
      [0.8, 0.968, s * 0.683],
      0.061,
      0x502a1b,
      "satin",
    );
    k.rod([s * 0.68, 2.27, -0.57], [s * 0.68, 2.27, 0.57], 0.028);
    k.rod([-0.68, 2.27, s * 0.57], [0.68, 2.27, s * 0.57], 0.028);
    for (const v of sides) {
      k.rod(
        [s * 0.726, 0.91, v * 0.596],
        [s * 0.68, 2.271, v * 0.57],
        0.041,
        navy,
        "satin",
      );
      k.oval(
        [s * 0.847, 0.553, v * 0.436],
        [0.159, 0.243, 0.157],
        0xd4ab74,
        "satin",
      );
      k.rod(
        [s * 0.85, 0.71, v * 0.436],
        [s * 0.791, 0.963, v * 0.436],
        0.018,
        0x6b4929,
        "satin",
      );
    }
    k.rod(
      [s * 0.241, 2.113, 0],
      [s * 0.241, 2.523, 0],
      0.156,
      steel,
      "chrome",
      0.193,
      24,
    );
    for (let j = 0; j < 6; j++)
      k.ring([s * 0.241, 2.192 + j * 0.059, 0], 0.186, 0.014, black, "chrome", [
        PI / 2,
        0,
        0,
      ]);
    k.pipe(
      [
        [s * 0.241, 2.16, 0],
        [s * 0.656, 2.121, 0.54],
        [s * 0.696, 1.095, 0.553],
        [s * 0.503, 0.626, 0.54],
      ],
      0.018,
      red,
      "satin",
    );
  }
  k.rod([-0.68, 2.271, 0], [0.68, 2.271, 0], 0.041);
  k.bake();
  const flame = mesh(
    root,
    new T.ConeGeometry(0.187, 1.65, 24),
    new T.MeshBasicMaterial({
      color: 0xffda57,
      transparent: true,
      opacity: 0.92,
    }),
    0,
    3.348,
    0,
  );
  return (d, t) => {
    flame.visible = d.climb > 0 || sin(t * 1.372) > 0.67;
    flame.scale.y = 0.96 + 0.12 * sin(t * 28);
    fabric.emissiveIntensity = flame.visible ? 0.32 : 0.08;
  };
}
