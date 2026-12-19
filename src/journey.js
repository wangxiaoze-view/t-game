// Persistent keys are region/spot IDs, never positions in the map or menu.
export const tours = {
  valley: {
    title: "风车下的早餐",
    spot: "mill",
    need: "meal",
    food: "黄油可颂 · 榛果拿铁",
    model: "croissant",
    price: 22,
    giftPrice: 46,
    rate: 58,
    ask: "牧场送来了第一批黄油。去风车下盖枚印章，再尝尝用它烤的可颂，回来告诉我香不香？",
    reply: "一掰就掉酥皮，对吧？下次趁日出过来，你能闻到整条路上的黄油香。",
    craft: "铜框里的小风车嵌着珐琅草地，四片叶轮刻了细密的木格。",
  },
  island: {
    title: "潮汐来信",
    spot: "lagoon",
    need: "gift",
    food: "奇异果 · 海盐青茶",
    model: "food_kiwi_01",
    price: 18,
    giftPrice: 42,
    rate: 64,
    ask: "去珊瑚长廊看看浅海的颜色，再带一枚海玻璃回来。那是我们从旧渔港捡来的瓶子碎片。",
    reply: "海水磨去了锋利的边角。戴上它，就当随身带着一小片潮汐。",
    craft: "水滴形的海蓝玻璃，用双股金丝包边，配一颗浅色小珠。",
  },
  desert: {
    title: "商队的茶歇",
    spot: "souk",
    need: "meal",
    food: "红石榴 · 豆蔻奶茶",
    model: "food_pomegranate_01",
    price: 20,
    giftPrice: 48,
    ask: "集市里的织毯上常有石榴纹。去那里打卡，再来尝尝商队最喜欢的石榴和豆蔻茶。",
    reply: "石榴象征丰收。下回看见织毯上那抹红，就会想起今天的茶。",
    craft: "锤纹黄铜盒上镶着一圈绿松石，拱顶刻有放射状花纹。",
  },
  snow: {
    title: "雪夜守灯人",
    spot: "bell",
    need: "stay",
    food: "雪岭胡萝卜蛋糕 · 热可可",
    model: "carrot_cake",
    price: 26,
    giftPrice: 40,
    rate: 52,
    ask: "去冬日礼堂打卡，在红松小栈住一晚。明早告诉我，山谷的第一声钟响有没有叫醒你？",
    reply: "雪会把声音裹得很轻。早钟响过，炉火就该添柴了。",
    craft: "六枝松木榫接成雪晶，黄铜包角保护枝尖，中央嵌有石榴红宝石。",
  },
  town: {
    title: "桥畔第一泡",
    spot: "arch",
    need: "gift",
    food: "鲜荔枝 · 明前龙井",
    model: "food_lychee_01",
    price: 16,
    giftPrice: 44,
    ask: "在听雨石桥盖个章，挑只青瓷茶盏带回来。试着看看，釉面是不是和桥下的水一个颜色？",
    reply: "老窑的火候很难把握。你选的这只，像雨停之后的河水。",
    craft: "薄胎圈足，口沿描金。釉色从天青过渡到浓绿，外壁有细密的莲瓣。",
  },
  city: {
    title: "塔下的午后",
    spot: "spire",
    need: "meal",
    food: "脆甜红苹果 · 燕麦拿铁",
    model: "food_apple_01",
    price: 24,
    giftPrice: 50,
    ask: "先去星环高塔打卡，再试试我们新拼配的拿铁。咖啡师说苹果能衬出豆子的果酸。",
    reply: "果酸之后还有一点焦糖味。谢谢你替我们试了这份新菜单。",
    craft: "午夜蓝珐琅上嵌着交叠的双环和高塔剪影，边缘是滚花镀金齿纹。",
  },
};
export const stampPay = 18;
export const shiftPay = 30;
const valid = (n) => Number.isSafeInteger(n) && n >= 0;
export function readTravel(raw, regions = {}) {
  const state = {
    coins: valid(raw?.coins) ? raw.coins : 160,
    energyUntil: Number.isFinite(raw?.energyUntil) ? raw.energyUntil : 0,
    restedUntil: Number.isFinite(raw?.restedUntil) ? raw.restedUntil : 0,
    log: Array.isArray(raw?.log)
      ? raw.log
          .filter(
            (l) =>
              typeof l?.label === "string" &&
              Number.isSafeInteger(l.delta) &&
              valid(l.day),
          )
          .slice(0, 12)
      : [],
    local: {},
  };
  for (const id of Object.keys(tours)) {
    const v = raw?.local?.[id];
    state.local[id] = {
      quest: [1, 2].includes(v?.quest) ? v.quest : 0,
      gift: v?.gift === true || regions[id]?.souvenir === true,
      meal: valid(v?.meal) ? v.meal : 0,
      stay: valid(v?.stay) ? v.stay : 0,
    };
  }
  return state;
}
export function goals(state, region, visited) {
  const tour = tours[region.id],
    local = state.local[region.id];
  const i = region.spots.findIndex((s) => s.id === tour.spot);
  return {
    i,
    stamped: visited.has(i),
    experienced: !!local[tour.need],
    ready: visited.has(i) && !!local[tour.need],
  };
}
export function record(state, day, label, delta) {
  if (!Number.isSafeInteger(delta) || !valid(state.coins + delta)) return false;
  state.coins += delta;
  state.log.unshift({ day, label, delta });
  state.log.length = Math.min(state.log.length, 12);
  return true;
}
export function commission(state, region, visited, day) {
  const v = state.local[region.id];
  if (!v.quest) {
    v.quest = 1;
    return true;
  }
  if (v.quest !== 1 || !goals(state, region, visited).ready) return false;
  if (!record(state, day, tours[region.id].title, 80)) return false;
  v.quest = 2;
  return true;
}
// One transaction changes money, time and inventory together. Never trust a UI price.
export function service(state, venue, kind, day, hours) {
  const { id } = venue,
    t = tours[id],
    v = state.local[id];
  if (!t || !v) return null;
  const now = day * 24 + hours;
  if (kind === "meal" && record(state, day, t.food, -t.price)) {
    v.meal++;
    state.energyUntil = Math.max(now, state.energyUntil) + 4;
  } else if (
    kind === "gift" &&
    !v.gift &&
    record(state, day, venue.gift, -t.giftPrice)
  ) {
    v.gift = true;
  } else if (
    kind === "stay" &&
    venue.lodge &&
    t.rate &&
    record(state, day, venue.name + " · 住宿", -t.rate)
  ) {
    day++;
    hours = 7;
    v.stay++;
    state.restedUntil = day * 24 + 15;
  } else if (
    kind === "work" &&
    record(state, day, venue.name + " · 帮工", shiftPay)
  ) {
    hours += 2;
    if (hours >= 24) {
      day++;
      hours -= 24;
    }
  } else return null;
  return { day, hours };
}
