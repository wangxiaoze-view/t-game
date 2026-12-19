import * as valley from "../world.js";

const { sin, cos, hypot, abs, max, min } = Math;
const { smooth } = valley;
export const piers = [-16, -36, -56];
export const crossings = [-84, 0, 84];
export const bridgeHeight = (z) =>
  1.15 + 1.85 * max(0, 1 - ((z + 22) / 15) ** 2);
export const road = (v) => abs(v - 48 * Math.round(v / 48)) < 5;
export const islandShore = (x, z) =>
  max(
    z - 6 + sin(x * 0.07) * 6 - 0.0028 * x * x,
    28 - hypot(x - 83, z + 77),
    24 - hypot(x + 78, z + 64),
    33 - hypot(x + 15, z + 145),
  );
const sandLake = (x, z) => hypot((x + 46) * 0.68, z + 12) - 20;
const terrain = {
  island: (x, z) => {
    const d = islandShore(x, z);
    return (
      max(-5, min(1.22, d * 0.17)) +
      smooth((d - 9) / 30) * (2 + 1.4 * sin(0.09 * x) * cos(0.077 * z)) +
      smooth((d - 14) / 18) * max(0, 10 - z * 0.3) * 0.23
    );
  },
  desert: (x, z) => {
    const r = hypot(x, z + 16),
      d = sandLake(x, z);
    const dune =
      cos(0.041 * x + 0.93 * sin(z * 0.06)) + sin(0.104 * z + 0.024 * x);
    return (
      max(-4, min(1.42, d * 0.22)) +
      smooth((r - 49) / 49) *
        (3.4 + 1.4 * dune) *
        smooth(max(abs(x - 41) - 13, abs(z - 14) - 10) / 10) +
      smooth((r - 113) / 80) * (12 + 6 * dune + 3 * cos(0.08 * x + 0.021 * z))
    );
  },
  snow: (x, z) =>
    3 +
    smooth((hypot(x, z) - 22) / 128) *
      (12 + 6 * sin(x * 0.04) * sin(z * 0.05) + 5 * cos(z * 0.057)) +
    smooth((-z - 61) / 140) * 23,
  town: (x, z) =>
    1.15 -
    3.8 * (1 - smooth((abs(z + 22) - 7) / 1.5)) +
    smooth((hypot(x, z) - 122) / 101) *
      (17 + 10 * cos(x * 0.07) * cos(z * 0.065)),
  city: (x, z) => 1.2 - 5 * smooth((-z - 113) / 2),
};
const deck = {
  island: (x, z) =>
    abs(x) <= 2 && z > 17 && z <= 17.74
      ? z <= 17.38
        ? 1.55
        : 1.42
      : (abs(x) <= 2 && z >= -62 && z <= 17) ||
          (abs(x) <= 9.2 && piers.some((p) => abs(z - p) <= 1.35)) ||
          (abs(x) >= 9.2 &&
            abs(x) <= 18.8 &&
            piers.some((p) => abs(z - p) <= 4))
        ? 1.55
        : null,
  town: (x, z) =>
    abs(z + 22) < 15 && crossings.some((c) => abs(x - c) < 2.68)
      ? bridgeHeight(z)
      : null,
};
function region(
  id,
  name,
  category,
  tag,
  start,
  groundMap,
  colors,
  points,
  trails = [],
) {
  const height = terrain[id];
  return {
    id,
    name,
    category,
    tag,
    start: { x: start[0], z: start[1] },
    pitch: start[2],
    groundMap,
    colors,
    height,
    trails,
    ground: (x, z) => deck[id]?.(x, z) ?? height(x, z),
    onDock: (x, z) => deck[id]?.(x, z) != null,
    spots: points.map(([id, name, x, z, note]) => ({ id, name, x, z, note })),
  };
}
const valleyIDs = [
  "pier",
  "mill",
  "camp",
  "village",
  "peak",
  "light",
  "flowers",
  "station",
  "falls",
];
export const regions = [
  {
    ...valley,
    id: "valley",
    name: "晴湾湖谷",
    category: "湖谷",
    tag: "湖畔栈桥 · 高山牧场",
    pitch: 0.134,
    spots: valley.spots.map((s, i) => ({ ...s, id: valleyIDs[i] ?? s.name })),
  },
  region(
    "island",
    "珊瑚浅湾",
    "海岛",
    "水上木屋 · 椰林白沙",
    [0, 24, 0.105],
    "coast",
    ["#f8dfac", "#99c382"],
    [
      ["lagoon", "珊瑚长廊", 0, -52, "在水屋之间寻找浅海和深海的分界线。"],
      ["parasol", "日光沙滩", -42, 22, "坐在条纹阳伞旁，等一场海上日落。"],
      ["cove", "椰风岬", 65, 38, "弯曲的椰影指向北方的礁岛。"],
      ["reef", "双帆礁", 83, -73, "游过海峡，在两面帆之间远眺海湾。"],
      ["atoll", "月牙小岛", -78, -61, "礁石围合出一片避风的浅滩。"],
    ],
    [
      [
        [0, 24],
        [0, -62],
      ],
      ...piers.map((z) => [
        [-10, z],
        [10, z],
      ]),
    ],
  ),
  region(
    "desert",
    "金沙绿洲",
    "沙漠",
    "穹顶王宫 · 沙海遗迹",
    [0, 35, 0.036],
    "sand",
    ["#f6d394", "#dca163"],
    [
      ["gate", "琉璃拱门", 0, 5, "抬头寻找拱门上的蓝金相间的楔石。"],
      ["palace", "蓝顶王宫", 0, -30, "两座尖塔守护着绿洲的水源。"],
      ["pond", "月泉棕林", -43, 12, "沙丘背后，泉水汇成弯月。"],
      ["souk", "织毯集市", 42, 14, "辨认商队棚顶上的彩条纹。"],
      ["ruins", "风蚀石柱", 91, -73, "穿过残留的柱廊远眺沙海。"],
    ],
    [
      [
        [0, 40],
        [0, -32],
      ],
      [
        [-45, 14],
        [0, 15],
        [42, 14],
        [76, -21],
        [91, -73],
      ],
    ],
  ),
  region(
    "snow",
    "霜松雪境",
    "雪国",
    "尖顶礼堂 · 林间索道",
    [0, 34, 0.055],
    "snow",
    ["#edf6fe", "#a7c4df"],
    [
      ["bell", "冬日礼堂", 0, -12, "钟塔脚下是雪镇最安静的角落。"],
      ["cabin", "红松木屋", -41, 13, "木屋窗棂透出壁炉的暖光。"],
      ["lift", "云端缆车", 40, -28, "抬头看车厢离开松林。"],
      ["forest", "雾凇坡", -75, -65, "覆雪的树枝在这里垂到肩头。"],
      ["summit", "北境雪岭", 49, -133, "沿索道登上雪岭，回望山谷。"],
    ],
    [
      [
        [0, 52],
        [0, -12],
      ],
      [
        [-41, 13],
        [0, 14],
        [35, 14],
        [40, -28],
        [49, -133],
      ],
      [
        [0, 0],
        [-49, -24],
        [-75, -65],
      ],
    ],
  ),
  region(
    "town",
    "烟柳古镇",
    "古镇",
    "小桥流水 · 飞檐灯市",
    [0, 23, 0.055],
    "stone",
    ["#e7d6b6", "#92b68c"],
    [
      ["arch", "听雨石桥", 0, -22, "站在石桥上，沿河看两岸的灯笼。"],
      ["tower", "重檐宝塔", 0, -60, "细数宝塔的挑檐和金色塔刹。"],
      ["willow", "杨柳渡", -62, -10, "河边的垂柳掩映着小船。"],
      ["tea", "长街茶坊", 66, -35, "沿河走到街角的木格茶楼。"],
      ["lantern", "灯笼巷", 84, 41, "穿过灯笼串起的老街。"],
    ],
    [
      ...crossings.map((x) => [
        [x, 66],
        [x, -87],
      ]),
      ...[-35, -9, 41].map((z) => [
        [-124, z],
        [124, z],
      ]),
    ],
  ),
  region(
    "city",
    "星港都会",
    "现代都市",
    "滨海天际线 · 城市大道",
    [1.25, 42, -0.055],
    "paving",
    ["#d3e0df", "#99babb"],
    [
      ["avenue", "中央大道", 8, 0, "从人行道看玻璃幕墙映出天光。"],
      ["spire", "星环高塔", 0, -87, "双层观景环构成这座城市的轮廓。"],
      ["square", "艺廊广场", -70, -16, "在广场寻找交错的金属圆环。"],
      ["park", "街心花园", 68, 24, "在摩天楼之间找一片树荫。"],
      ["harbor", "远洋岸线", 82, -109, "沿海滨步道眺望港外的帆影。"],
    ],
  ),
];
export const findRegion = (id) =>
  regions.find((r) => r.id === id) ?? regions[0];

// Old saves indexed the original valley. Only translate those indices once.
export function readJourney(raw) {
  if (raw.regions) return raw.regions;
  const ids = regions[0].spots.map((s) => s.id);
  return {
    valley: {
      x: raw.x,
      z: raw.z,
      yaw: raw.yaw,
      dest: ids[raw.dest ?? 0] ?? null,
      stamps: (raw.visited ?? []).map((i) => ids[i]).filter(Boolean),
    },
  };
}
export function progress(region, record) {
  const visited = new Set(),
    ids = record?.stamps ?? [];
  region.spots.forEach((s, i) => {
    if (ids.includes(s.id)) visited.add(i);
  });
  let dest = region.spots.findIndex((s) => s.id === record?.dest);
  if (dest < 0) dest = region.spots.findIndex((_, i) => !visited.has(i));
  return { visited, dest };
}
