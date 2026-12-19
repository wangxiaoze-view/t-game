import { sides, tau } from "./kit.js";

// Coordinates are on the existing porches, not on the centre of the building.
// The last coordinate pair marks a separate local host along the arrival route.
const venues = {
  island: [
    10.35,
    -16,
    -Math.PI / 2,
    "潮汐海屋",
    "阿澜",
    "海玻璃吊坠",
    "退潮后，沿栈道右转。透过水屋的窗子，能看见浅海慢慢变成靛蓝。",
    -3.1,
    18.9,
  ],
  desert: [
    0,
    -32.8,
    0,
    "月泉香料厅",
    "萨米",
    "黄铜香盒",
    "客人进门先闻到豆蔻和肉桂。蓝色拱门背后，宫殿的柱廊一直通向香料厅。",
    -4.68,
    9.52,
  ],
  snow: [
    -6.65,
    30,
    Math.PI / 2,
    "红松小栈",
    "冬青",
    "松木雪花",
    "雪后松枝很沉，木屋外的柴得架空晾干。进来暖暖手吧。",
    -3.74,
    29.48,
  ],
  town: [
    4.78,
    11,
    -Math.PI / 2,
    "听雨茶坊",
    "阿禾",
    "青瓷茶盏",
    "我每天在桥头取水，第一泡茶留给早到的客人。听雨茶坊在长街东侧。",
    3.9,
    16.65,
  ],
  city: [
    8.28,
    31.45,
    -Math.PI / 2,
    "星港咖啡馆",
    "小满",
    "星环徽章",
    "日落时，双环塔会倒映在咖啡馆的落地窗上。进店看看今天的烘焙吧。",
    7.82,
    35.12,
  ],
};
export function regionalEntrance({ id }) {
  if (!venues[id]) return null;
  const [x, z, yaw, name, host, gift, story, hx, hz] = venues[id];
  return {
    id,
    x,
    z,
    yaw,
    name,
    host,
    gift,
    story,
    hx,
    hz,
    kind: "door",
    title: "进入 · " + name,
  };
}

// Route the marker along the walkable pier rather than diagonally over open water.
export function venueWaypoint(venue, pos) {
  if (venue?.id !== "island" || Math.abs(pos.z - venue.z) < 1.29) return venue;
  if (pos.z > 17.9 && Math.abs(pos.x) > 1.92)
    return { x: 0, z: 17, name: "海滩栈桥" };
  return { x: 0, z: venue.z, name: "水屋岔口" };
}

// A matching brass key emblem hangs above each real doorway, clear of the walking lane.
export function regionalDoor(k, v) {
  const back = [0x126968, 0x135375, 0x813927, 0x96351d, 0x243741][v],
    brass = 0xf7c573;
  const height = [2.5, 3.34, 2.38, 2.39, 2.59][v];
  k.box(0, height, 0, 1.08, 0.34, 0.08, back, "wood");
  for (const s of sides) {
    k.box(0, height + s * 0.16, 0.05, 1.07, 0.021, 0.027, brass, "metal");
    k.box(s * 0.52, height, 0.05, 0.022, 0.3, 0.027, brass, "metal");
    k.box(s * 0.43, height, -0.38, 0.055, 0.061, 0.76, 0x544135, "metal");
    k.box(
      s * 0.39,
      height,
      0.064,
      0.076,
      0.076,
      0.02,
      brass,
      "light",
      0,
      0,
      0.785,
    );
  }
  const ring = (i) => [
    -0.123 + 0.084 * Math.cos((i * tau) / 16),
    height + 0.084 * Math.sin((i * tau) / 16),
    0.071,
  ];
  for (let i = 0; i < 16; i++)
    k.beam(ring(i), ring(i + 1), 0.015, brass, false, "light");
  k.box(0.079, height, 0.071, 0.246, 0.033, 0.025, brass, "light");
  for (const x of [0.12, 0.18])
    k.box(x, height - 0.03, 0.071, 0.024, 0.076, 0.026, brass, "light");
}
