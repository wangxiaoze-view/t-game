import {
  trails,
  shore,
  height,
  random,
  creek,
  falls,
  bridge,
  bridgeZ,
} from "./world.js";
import { road } from "./regions/catalog.js";

import { sites } from "./sites.js";

// Bake a north-up terrain chart once, then crop it around the traveller.
function drawRegion(ctx, region, blocks) {
  const [low, high] = region.colors;
  for (let x = -300; x < 300; x += 2)
    for (let z = -330; z < 270; z += 2) {
      const h = region.height(x, z);
      ctx.fillStyle =
        h < 0
          ? h < -2
            ? "#49b7ce"
            : "#89dbda"
          : region.id === "city" && (road(x) || road(z))
            ? "#91a8b5"
            : h > (region.id === "island" ? 1.5 : 5)
              ? high
              : low;
      ctx.fillRect(x, z, 2, 2);
    }
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = region.id === "island" ? "#bc8451" : "#fff0c2";
  for (const trail of region.trails) {
    ctx.beginPath();
    for (const p of trail) ctx.lineTo(...p);
    ctx.stroke();
  }
  for (const { x, z, w, d } of blocks) {
    ctx.fillStyle =
      w < 0.5 ? "#629573" : region.id === "city" ? "#637c94" : "#b8754c";
    if (w < 0.5) {
      ctx.beginPath();
      ctx.arc(x, z, 1.7, 0, 7);
      ctx.fill();
    } else ctx.fillRect(x - w, z - d, w * 2, d * 2);
  }
}
export function atlas(region, blocks) {
  const spots = region.spots;
  const base = document.createElement("canvas");
  base.width = base.height = 1200;
  const ctx = base.getContext("2d"),
    rand = random(123);
  ctx.setTransform(2, 0, 0, 2, 600, 660);
  if (region.id !== "valley") drawRegion(ctx, region, blocks);
  else {
    for (let x = -300; x < 300; x++)
      for (let z = -330; z < 270; z++) {
        const d = shore(x, z),
          h = height(x, z);
        ctx.fillStyle =
          d < 0
            ? d < -2
              ? "#59bad4"
              : "#8bdbde"
            : d < 1.5
              ? "#ffe8ac"
              : h > 26
                ? "#93b584"
                : h > 14
                  ? "#8cb974"
                  : h > 8
                    ? "#a0c779"
                    : "#bada8b";
        ctx.fillRect(x, z, 1, 1);
      }
    for (let i = 0; i < 510; i++) {
      const x = rand() * 460 - 230,
        z = rand() * 426 - 240;
      if (shore(x, z) < 5 || (Math.abs(x) < 12 && z > 0)) continue;
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = j % 2 ? "#63a765" : "#79b266";
        ctx.beginPath();
        ctx.arc(x + rand() * 7, z + rand() * 7, rand() * 2 + 1, 0, 7);
        ctx.fill();
      }
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let z = -162; z <= falls.end; z += 0.5) {
      const c = creek(z);
      ctx.fillStyle = z < falls.pool && z >= falls.lip ? "#d3fbfa" : "#59bad4";
      ctx.beginPath();
      ctx.arc(c.x, z, c.width, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const trail of trails) {
      ctx.beginPath();
      for (const p of trail) ctx.lineTo(...p);
      ctx.strokeStyle = "#c6ad70";
      ctx.lineWidth = 4.8;
      ctx.stroke();
      ctx.strokeStyle = "#fff0b6";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.fillStyle = "#b48247";
    ctx.fillRect(6, -8, 4, 14);
    ctx.strokeStyle = "#b48247";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (const x of [bridge.x - bridge.half, bridge.x + bridge.half])
      ctx.lineTo(x, bridgeZ(x));
    ctx.stroke();
    for (const { x, z, yaw, w, d = w } of sites) {
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate(-yaw);
      ctx.fillStyle = "#ffedbb";
      ctx.fillRect(-w - 0.5, -d - 0.5, 2 * w + 1, 2 * d + 1);
      ctx.fillStyle = "#c4623a";
      ctx.fillRect(-w + 0.4, -d + 0.4, 2 * w - 0.8, 2 * d - 0.8);
      ctx.restore();
    }
  }
  const radar = document.querySelector("#radar");
  function draw(canvas, pos, yaw, dest, visited, full) {
    const c = canvas.getContext("2d"),
      w = canvas.width,
      k = w / (full ? 418 : 139),
      cx = full ? 0 : pos.x,
      cz = full ? -31 : pos.z;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(
      base,
      (cx + 300) * 2 - w / k,
      (cz + 330) * 2 - w / k,
      (w * 2) / k,
      (w * 2) / k,
      0,
      0,
      w,
      w,
    );
    function dot(x, y, r, fill, color, thick) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = color;
      c.lineWidth = thick;
      c.stroke();
    }
    spots.forEach((p, i) => {
      const x = w / 2 + (p.x - cx) * k,
        y = w / 2 + (p.z - cz) * k,
        r = full ? 23 : 17,
        active = dest === i;
      if (active) dot(x, y, r * 1.57, "#ffcb485e", "#fff6cc", 3);
      dot(
        x,
        y,
        r,
        active ? "#ffb421" : visited.has(i) ? "#2e9476" : "#416d69",
        "#fff",
        4,
      );
      c.fillStyle = "white";
      c.textBaseline = "middle";
      c.textAlign = "center";
      c.font = `bold ${r * 1.32}px sans-serif`;
      c.fillText(visited.has(i) ? "✓" : i + 1, x, y + 1);
    });
    c.save();
    c.translate(w / 2 + (pos.x - cx) * k, w / 2 + (pos.z - cz) * k);
    c.rotate(-yaw);
    const r = full ? 20 : 24;
    dot(0, 0, r * 1.55, "#1176b73a", "#fff8", 2);
    c.beginPath();
    c.moveTo(0, -r * 1.4);
    c.lineTo(r, r);
    c.lineTo(0, r * 0.63);
    c.lineTo(-r, r);
    c.closePath();
    c.fillStyle = "#1379b4";
    c.strokeStyle = "#fff";
    c.lineWidth = 6;
    c.stroke();
    c.fill();
    c.restore();
    return canvas;
  }
  return {
    radar: (...args) => draw(radar, ...args, false),
    map: (...args) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 900;
      return draw(canvas, ...args, true);
    },
  };
}
