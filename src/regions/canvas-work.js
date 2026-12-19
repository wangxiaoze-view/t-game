import { kit, sides } from "./kit.js";

// Axes are those of the centred, keel-down Dutch ship. A trimmed yard hangs
// clear of each masthead. Sewn panels share an uninterrupted canvas UV field.
export function topsails(size, materials) {
  const k = kit(true),
    rope = 0x684529,
    hem = 0xc49b65;
  k.place(0, 0, 0, 0, size, () => {
    function sail(cx, head, h, w, hand) {
      const pt = (u, v) => {
        const x = 2 * u - 1,
          curve = (1 - x * x) * Math.sin(Math.PI * v),
          span = w * (1 - 0.19 * v);
        return [
          cx + x * span * 0.64 + 1.12 * curve + 0.53 * (1 - v),
          head - h * (1 - v) + 0.44 * (1 - x * x) * (1 - v) + 0.14 * x,
          -x * span * 0.77 + 0.42 * hand * curve,
        ];
      };
      k.beam(pt(-0.06, 1), pt(1.06, 1), 0.065, 0x513123, false, "wood");
      for (let i = 0; i < 16; i++) {
        const a = i / 16,
          b = (i + 1) / 16;
        for (let j = 0; j < 10; j++) {
          const t = j / 10,
            r = (j + 1) / 10;
          const tint =
            i === 0 || i === 15 ? 0xbc6a3c : i % 2 ? 0xffe5b4 : 0xf3d7a4;
          k.sheet(
            pt(a, t),
            pt(b, t),
            pt(b, r),
            pt(a, r),
            tint,
            "fabric",
            b * 1.6,
            r,
            a * 1.6,
            t,
          );
          if ((i === 0 || i === 15 || i % 4 === 0) && j % 2 === 0) {
            const x = i === 15 ? 1 : a;
            k.beam(pt(x, t), pt(x, t + 0.2), 0.018, hem);
          }
        }
        k.beam(pt(a, 0), pt(b, 0), 0.028, hem);
      }
      for (const side of sides) {
        const u = (side + 1) / 2;
        k.beam(pt(u, 1), [cx, head + 2.11, 0], 0.025, rope);
        k.beam(pt(u, 0), [cx - 0.54, 6.44, -side * 2.02], 0.023, rope);
      }
    }
    function pennant(x, y) {
      const p = (j, f) => [
        x + j * 0.172,
        y - f * (0.67 - j * 0.042) - j * 0.016,
        0.18 * Math.sin(0.75 * j),
      ];
      for (let i = 0; i < 14; i++)
        k.sheet(
          p(i, 1),
          p(i + 1, 1),
          p(i + 1, 0),
          p(i, 0),
          i < 3 ? 0xf9cf7c : 0xbd3921,
          "fabric",
        );
    }
    sail(-2.65, 18.37, 5.26, 3.42, 1);
    sail(4.64, 17.59, 4.56, 2.94, -1);
    pennant(-2.82, 24.41);
    pennant(4.91, 21.89);
  });
  const sails = k.finish(materials);
  sails.name = "Jib and topsails";
  return sails;
}
