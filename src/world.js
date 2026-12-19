import { footprints, clearance, plaza } from "./sites.js";
// World units are metres. North is -Z, the lake surface is y=0.
export const start = { x: 0, z: 46 };
export const spots = [
  {
    name: "湖畔栈桥",
    x: 8,
    z: -5,
    icon: "Waves",
    note: "走到木栈桥尽头，听一听晴湾湖的浪声。",
  },
  {
    name: "风车牧场",
    x: -36,
    z: 22,
    icon: "Windmill",
    note: "红瓦屋顶和白色风车，是牧场最醒目的路标。",
  },
  {
    name: "松林营地",
    x: -117,
    z: -36,
    icon: "Tent",
    note: "松树下有一小片开阔的营地，正对湖心。",
  },
  {
    name: "北岸小镇",
    x: -48,
    z: -119,
    icon: "House",
    note: "沿着北岸的山路，找到钟楼下的小广场。",
  },
  {
    name: "雪峰观景台",
    x: 43,
    z: -166,
    icon: "MountainSnow",
    note: "登上北坡的高台，眺望山脊连绵的积雪。",
  },
  {
    name: "白石灯塔",
    x: 115,
    z: -67,
    icon: "TowerControl",
    note: "循着红白相间的灯塔，走进湖东的浅滩。",
  },
  {
    name: "向阳花田",
    x: 81,
    z: 14,
    icon: "Flower2",
    note: "东边的山坡上，大片金色花朵向着太阳。",
  },
  {
    name: "云上驿站",
    x: 12,
    z: 108,
    icon: "CloudSun",
    note: "山背后的热气球，收藏着旅行者的心愿。",
  },
  {
    name: "松涧飞瀑",
    x: 16.7,
    z: -128.5,
    lookAt: { x: 12, z: -142 },
    icon: "Waves",
    note: "循着溪声上行，在杉林下看水雾漫过石滩。",
  },
];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
const { sin, cos, hypot } = Math;
export function shore(x, z) {
  return (
    (hypot(x / 101, (z + 49) / 53) - 1) * 53 +
    (sin(x * 0.12 + z * 0.09) * 1.5 + cos(x * 0.19 - z * 0.1)) *
      smooth(Math.abs(x - 6) / 40)
  );
}
// The creek, water ribbons, footbridge, atlas and soundscape share one profile.
export const falls = {
  x: 12,
  lip: -146,
  pool: -142,
  end: -99,
  top: 19,
  bottom: 5.65,
};
export const bridge = { x: 12, z: -122.28, slope: -7 / 36, half: 5.4, y: 3.48 };
export const bridgeZ = (x) => bridge.z + (x - bridge.x) * bridge.slope;
export const onBridge = (x, z) =>
  Math.abs(x - bridge.x) <= bridge.half && Math.abs(z - bridgeZ(x)) < 1.56;
export function creek(z) {
  const d = z - falls.pool;
  const x =
    falls.x +
    (d > 0
      ? 1.64 * sin(d * 0.31) * sin(d * 0.155)
      : 2.4 * smooth((-d - 5) / 14));
  const pool = 1 - smooth(Math.abs(d - 1) / 8);
  const width =
    2.34 + 2.58 * pool + 0.26 * sin(z * 0.69) + 0.81 * smooth((z + 110) / 9);
  const y =
    z <= falls.lip
      ? falls.top + (falls.lip - z) * 0.105
      : falls.bottom +
        (falls.top - falls.bottom) * (1 - smooth((z - falls.lip) / 2)) -
        Math.max(0, d) * 0.139;
  return { x, y, width };
}
export function nearCreek(x, z, margin = 0) {
  if (
    z < -163 - margin ||
    z > falls.end + margin ||
    Math.abs(x - falls.x) > 9 + margin
  )
    return false;
  const c = creek(z);
  return Math.abs(x - c.x) < c.width + margin;
}
function riverValley(x, z, land) {
  if (z < -184 || z > falls.end || Math.abs(x - falls.x) > 22) return land;
  const c = creek(z),
    side = Math.abs(x - c.x),
    edge = side - c.width;
  const ridge =
    (1 - smooth((side - 5) / 14)) *
    smooth((z + 184) / 20) *
    (1 - smooth((z + 146) / 8));
  const rock = 1.35 + sin(x * 1.6 + z * 0.32) * 0.55 + cos(x * 0.63 - z) * 0.6;
  const hill = land + ridge * (c.y + rock - land);
  const bank = 0.49 + 0.35 * smooth((-z - 134) / 10);
  const bed = c.y - 0.38 + (bank + 0.38) * smooth((edge + 1.05) / 1.95);
  const y =
    hill +
    (bed - hill) *
      (1 - smooth((edge - 1) / 4)) *
      smooth((z + 164) / 4) *
      (1 - smooth((z + 103) / 4));
  // Level the approaches to the deck without filling in the channel underneath it.
  const landing =
    smooth((Math.abs(x - bridge.x) - 3) / 2) *
    (1 - smooth((Math.abs(x - bridge.x) - 5.5) / 3)) *
    (1 - smooth((Math.abs(z - bridgeZ(x)) - 1.6) / 3));
  const view = 1 - smooth((hypot(x - 17.5, z + 128.5) - 1.9) / 2.8);
  const slope = y + (5.23 - y) * view;
  const approach = slope + (bridge.y - 0.055 - slope) * landing;
  // Cut out to the next grid vertex so triangles can't poke through the deck at its corners.
  const cut =
    (1 - smooth((Math.abs(x - bridge.x) - bridge.half - 0.7) / 1.4)) *
    (1 - smooth((Math.abs(z - bridgeZ(x)) - 2.7) / 1.2));
  return approach - Math.max(0, approach - bridge.y + 0.055) * cut;
}
function terrain(x, z) {
  const d = shore(x, z);
  if (d < 0) return Math.max(-5, d * 0.43);
  const rise = smooth(d / 55),
    far = smooth((d - 48) / 90);
  const meadow =
    smooth((z - 8) / 20) *
    (1 - smooth((z - 53) / 22)) *
    (1 - smooth((Math.abs(x) - 6) / 17));
  return (
    meadow * (0.164 * z - 0.22 + 0.32 * sin(z * 0.24) + 0.25 * sin(x * 0.45)) +
    (1 - meadow) *
      (d * 0.073 +
        rise *
          (5.3 +
            2.25 * sin(x * 0.13 + z * 0.046) * sin(z * 0.097) +
            2 * cos(x * 0.085 + z * 0.11)) +
        smooth(d / 11) *
          (0.6 * sin(x * 0.22 + z * 0.17) +
            0.55 * cos(z * 0.24 - x * 0.16) +
            1) +
        far * (16 + 9 * cos(x * 0.054 + z * 0.04) + 5 * sin(z * 0.13)) +
        smooth((Math.abs(x) - 18) / 28) *
          smooth(d / 20) *
          (3 + 2 * cos(z * 0.14)))
  );
}
// Grade the lots before sampling either the visible mesh or the player's ground.
const squareLevel = terrain(plaza.x, plaza.z + 2);
function streetLevel(x, z) {
  const y = riverValley(x, z, terrain(x, z));
  // Cut a broad terrace into the hillside so the streets approach the plaza gently.
  const edge = Math.max(Math.abs(x - plaza.x) - 14, Math.abs(z - plaza.z) - 6);
  return y + (squareLevel - y) * 0.82 * (1 - smooth(edge / 12));
}
const pads = footprints.map((s) =>
  s.type === "Clock"
    ? { ...plaza, y: squareLevel }
    : { ...s, y: streetLevel(s.x, s.z) },
);
export function height(x, z) {
  const y = streetLevel(x, z);
  let total = 1,
    sum = y;
  // Normalised falloff avoids one lot pulling a neighbouring foundation off level.
  for (const pad of pads) {
    if (Math.abs(x - pad.x) > 10 || Math.abs(z - pad.z) > 11) continue;
    const gap = clearance(pad, x, z);
    if (gap >= 4) continue;
    if (gap <= 0.7) return pad.y;
    const weight = 1 / smooth((gap - 0.7) / 3.3) - 1;
    total += weight;
    sum += weight * pad.y;
  }
  if (total === 1) return y;
  return y + (sum / total - y) * smooth(shore(x, z) / 1.1);
}
export function pathX(z) {
  return (
    8 * smooth((43 - z) / 30) -
    3.6 *
      Math.sin((46 - z) * 0.158) *
      smooth((z - 7) / 26) *
      smooth((58 - z) / 12) +
    12 * smooth((z - 55) / 53)
  );
}
export const trails = [
  Array.from({ length: 119 }, (_, i) => [pathX(i + 4), i + 4]),
  [
    [3, 26],
    [-13, 24],
    [-22, 20],
    [-36, 22],
    [-52, 18],
    [-85, 0],
    [-117, -36],
    [-128, -69],
    [-99, -95],
    [-48, -119],
    [-10, -118],
    [26, -125],
    [43, -166],
  ],
  [
    [19, -123.64],
    [16.7, -128.5],
    [17.35, -133],
  ],
  [
    [26, -125],
    [67, -109],
    [92, -92],
    [115, -67],
    [122, -38],
    [107, -10],
    [81, 14],
    [56, 24],
    [28, 23],
    [12, 17],
    [8, 14],
  ],
  [
    [81, 14],
    [73, 36],
    [52, 64],
    [38, 85],
    [12, 108],
    [-18, 94],
    [-37, 58],
    [-36, 22],
  ],
];
export function trailDist(x, z) {
  let d = 1000;
  for (const line of trails) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, e] = line[i];
      if (Math.abs(x - a) > 60 || Math.abs(z - b) > 60) continue;
      const u = c - a,
        v = e - b,
        t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1);
      d = Math.min(d, (x - a - t * u) ** 2 + (z - b - t * v) ** 2);
    }
  }
  return Math.sqrt(d);
}
export const onDock = (x, z) => Math.abs(x - 8) < 1.92 && z >= -8 && z < 6;
export function ground(x, z) {
  if (onBridge(x, z)) return bridge.y;
  return onDock(x, z) ? Math.max(0.57, height(x, z)) : height(x, z);
}
