import { regions } from "./regions/catalog.js";
import { regionalEntrance } from "./regions/doors.js";
import { entrances } from "./interior.js";
import { tours, goals, commission, service, shiftPay } from "./journey.js";
import "./travel-desk.css";

const $ = (s) => document.querySelector(s);
const shops = Object.fromEntries(
  regions.map((r) => [
    r.id,
    {
      ...(regionalEntrance(r) ?? {
        ...entrances.find((e) => e.lodge),
        id: r.id,
        host: "林溪",
        gift: "风车珐琅章",
        story: "风车旁的杉木旅舍刚开炉。沿牧场小路走，闻到面包香就到了。",
      }),
      lodge: !!tours[r.id].rate,
    },
  ]),
);
export const shopFor = (id) => shops[id];
const view = (id, type, wood) =>
  import("./boutique.js")
    .then(({ preview }) => {
      const host = $(`[data-sample="${id}-${type}"]`);
      if (host) preview(host, id, type, wood);
    })
    .catch(() => {
      const host = $(".sample");
      if (host) host.textContent = "模型暂未加载";
    });
const sample = (id, type) =>
  `<div class="sampleBox"><div class="sample" data-sample="${id}-${type}">正在布置展台…</div><small>拖动旋转 · 滚轮缩放</small></div>`;
const button = (id, label, primary = false) =>
  `<button id="${id}" class="${primary ? "pay" : ""}">${label}</button>`;
const purse = (state) => `<b class="purse">旅币 ${state.coins}</b>`;
export function desk({
  state,
  region,
  room,
  visited,
  day,
  hours,
  wood,
  modal,
  save,
  visit,
  navigate,
  exit,
  wait,
}) {
  const { id } = region,
    t = tours[id],
    v = state.local[id],
    shop = shops[id];
  const place = room
    ? { ...shop, lodge: room.lodge, name: room.name || shop.name }
    : shop;
  const g = goals(state, region, visited),
    spot = region.spots[g.i];
  const mood = () => {
    const now = day * 24 + hours;
    return [
      ["美食", state.energyUntil],
      ["好眠", state.restedUntil],
    ]
      .filter(([, end]) => end > now)
      .map(
        ([name, end]) =>
          `${name} · 步速 +15%（剩余 ${Math.ceil((end - now) * 10) / 10} 小时）`,
      )
      .join(" / ");
  };
  function route() {
    if (v.quest === 1 && !g.stamped) {
      if (room) exit();
      navigate(g.i);
    } else if (room && (t.need !== "stay" || room.lodge)) shopMenu(t.need);
    else {
      if (room) exit();
      visit();
    }
  }
  function assignment() {
    const target = {
      meal: `品尝${t.food}`,
      gift: `收藏${shop.gift}`,
      stay: `在${shop.name}住一晚`,
    }[t.need];
    return `<div class="assignment"><div class="deskRow"><b>${t.title}</b><strong>${v.quest === 2 ? "已交付" : "酬金 80"}</strong></div><div class="goals"><span>${g.stamped ? "✓" : "○"} 打卡${spot.name}</span><span>${g.experienced ? "✓" : "○"} ${target}</span></div></div>`;
  }
  function talk(npc, topic = "local") {
    const host = npc.kind === "host",
      about = topic === "quest",
      completed = v.quest === 2;
    const say = about
      ? completed
        ? t.reply
        : v.quest && g.ready
          ? "两件事情都办妥了？辛苦啦，给你留了一份旅费。"
          : t.ask
      : host
        ? shop.story
        : npc.tip;
    modal(
      npc.name + " · " + (host ? shop.name : region.name),
      `<div class="deskRow"><small>${about ? "旅行委托" : "当地见闻"}</small>${purse(state)}</div><p class="speech">“${say}”</p>${about ? assignment() : ""}<div class="deskActions">${about ? (!v.quest ? button("accept", "接下委托", true) : completed ? "" : g.ready ? button("deliver", "交付 · 领取 80", true) : button("nextGoal", "追踪下一站", true)) + button("localStory", "聊聊这里") : button("askQuest", completed ? "委托回顾" : v.quest ? "查看委托" : "有什么需要帮忙？", true) + (host ? "" : button("followTip", "去" + region.spots[npc.target].name)) + button("visitVenue", "导航 · " + shop.name)}${button("bye", "再会")}</div>`,
      "desk",
    );
    const bind = (id, fn) => {
      const b = $("#" + id);
      if (b) b.onclick = fn;
    };
    bind("bye", () => $("#panel").close());
    bind("localStory", () => talk(npc));
    bind("visitVenue", room ? () => shopMenu() : visit);
    if (room && $("#visitVenue")) $("#visitVenue").textContent = "查看店内服务";
    bind("askQuest", () => talk(npc, "quest"));
    bind("followTip", () => navigate(npc.target));
    bind("nextGoal", route);
    bind("accept", () => {
      if (commission(state, region, visited, day)) {
        save();
        talk(npc, "quest");
      }
    });
    bind("deliver", () => {
      if (commission(state, region, visited, day)) {
        save();
        talk(npc, "quest");
      }
    });
  }
  function book(tab = "quest") {
    let content;
    if (tab === "quest") {
      const text = !v.quest
        ? "与当地店主或路边的旅行者交谈，询问委托。也可以到店内联系店主。"
        : v.quest === 2
          ? t.reply
          : g.ready
            ? "可交付 · 与本区旅行者或店主交谈领取旅费。"
            : t.ask;
      content = `${assignment()}<p>${text}</p><div class="deskActions">${room ? button("atDesk", "联系店主", true) : ""}${!room || (v.quest === 1 && !g.stamped) ? button("nextGoal", v.quest === 1 && !g.stamped ? "导航 · " + spot.name : "导航 · " + shop.name, true) : ""}</div><div class="regionStats"><span>品尝 ${v.meal} 次</span><span>住宿 ${v.stay} 晚</span><span>六地委托 ${Object.values(state.local).filter((o) => o.quest === 2).length}/6</span></div>`;
    } else if (tab === "collection") {
      content = `<div class="collection">${regions.map((r) => `<button data-gift="${r.id}" ${state.local[r.id].gift ? "" : "disabled"} style="background-image:linear-gradient(transparent,#102f35ee),url(/postcards/${r.id}.webp)"><small>${r.name}</small><b>${state.local[r.id].gift ? "✓ " : ""}${shops[r.id].gift}</b></button>`).join("")}</div><p>各地店铺出售当地纪念品，点亮后可随时旋转鉴赏。</p>`;
    } else {
      content = `<p>首次打卡 +18 · 交付委托 +80 · 店内帮工 +${shiftPay}</p><div class="receipts"></div><small>仅显示最近 12 笔交易</small>`;
    }
    modal(
      "旅行背包",
      `<div class="deskRow"><span>第 ${day} 天 · ${region.name}</span>${purse(state)}</div><div class="tabs">${["quest", "collection", "ledger"].map((x, i) => `<button data-tab="${x}" aria-pressed="${x === tab}">${["当地委托", "纪念品", "收支明细"][i]}</button>`).join("")}</div>${content}<div><small>${mood()}</small></div>`,
      "desk",
    );
    for (const b of document.querySelectorAll("[data-tab]"))
      b.onclick = () => book(b.dataset.tab);
    if ($("#nextGoal")) $("#nextGoal").onclick = route;
    if ($("#atDesk")) $("#atDesk").onclick = contact;
    for (const b of document.querySelectorAll("[data-gift]"))
      b.onclick = () => {
        const key = b.dataset.gift;
        if (!state.local[key].gift) return;
        modal(
          shops[key].gift,
          `${sample(key, "gift")}<p>${tours[key].craft}</p><div class="deskActions">${button("backToBag", "返回收藏")}</div>`,
          "desk",
        );
        $("#backToBag").onclick = () => book("collection");
        view(key, "gift", wood);
      };
    if (tab === "ledger") {
      if (!state.log.length)
        $(".receipts").textContent = "旅途刚开始，还没有收支记录。";
      for (const { day, label, delta } of state.log) {
        const line = document.createElement("div");
        line.className = "deskRow";
        const name = document.createElement("span");
        name.textContent = `第 ${day} 天 · ${label}`;
        const amt = document.createElement("b");
        amt.textContent = (delta > 0 ? "+" : "") + delta;
        line.append(name, amt);
        $(".receipts").append(line);
      }
    }
  }
  function contact() {
    talk({ kind: "host", name: shop.host }, "quest");
  }
  function shopMenu(type = "meal") {
    if (!room) return;
    const options = {
      meal: [
        "当地美食",
        t.food,
        t.price,
        "用餐后步行和奔跑提速 15%，持续 4 小时。",
      ],
      gift: ["纪念品", shop.gift, t.giftPrice, t.craft],
    };
    if (place.lodge)
      options.stay = [
        "住一晚",
        "景观客房 · 一晚",
        t.rate,
        "入住至次日 07:00。好眠让你在次日 15:00 前步速提高 15%。",
      ];
    const [, name, cost, desc] = options[type],
      owned = type === "gift" && v.gift,
      poor = state.coins < cost;
    modal(
      place.name,
      `<div class="deskRow"><span>${shop.host} · 今日供应</span>${purse(state)}</div><div class="tabs">${Object.entries(
        options,
      )
        .map(
          ([k, [title]]) =>
            `<button data-offer="${k}" aria-pressed="${type === k}">${title}</button>`,
        )
        .join(
          "",
        )}</div>${sample(id, type)}<div class="deskRow product"><b>${name}</b><strong>${owned ? "已收藏" : cost + " 旅币"}</strong></div><p>${desc}</p><div class="deskActions"><button id="checkout" class="pay" ${owned || poor ? "disabled" : ""}>${owned ? "已放入背包" : poor ? "旅币不足" : { stay: "确认入住", meal: "立即品尝", gift: "购买收藏" }[type] + " · −" + cost}</button>${button("contact", "店主委托" + (v.quest === 1 && g.ready ? " · 可交付" : ""))}</div><div class="deskFoot">${button("work", "帮工 2 小时 · +" + shiftPay)}${!place.lodge ? button("waitDusk", "等到日落") : ""}</div>`,
      "desk",
    );
    view(id, type, wood);
    for (const b of document.querySelectorAll("[data-offer]"))
      b.onclick = () => shopMenu(b.dataset.offer);
    $("#contact").onclick = contact;
    if ($("#waitDusk")) $("#waitDusk").onclick = wait;
    const buy = (kind) => {
      const result = service(state, place, kind, day, hours);
      if (!result) return;
      const msg = {
        meal: "已品尝 · 步速提升 4 小时",
        gift: "已收藏 · " + shop.gift,
        stay: "早安！好眠加速至 15:00",
        work: `帮工结束 · +${shiftPay} 旅币`,
      }[kind];
      save(result, msg);
    };
    $("#checkout").onclick = () => buy(type);
    $("#work").onclick = () => buy("work");
  }
  return { book, talk, shopMenu };
}
