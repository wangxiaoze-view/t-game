// Same floor coordinates in all six interior scenes. Y=0.94 is the serving surface.
export function counter({ box, post }, block, wood, accent) {
  const x = -1.99,
    z = 1.12;
  block(x, z, 1.02, 0.69);
  block(-1.97, 0.35, 0.66, 0.62);
  box(x, 0.901, z, 1.02, 0.078, 0.69, wood, "wood");
  box(x, 0.767, z, 0.93, 0.19, 0.599, accent, "wood");
  box(x, 0.777, z + 0.303, 0.78, 0.119, 0.016, wood, "wood");
  post(x, 0.772, z + 0.341, 0.026, 0.042, 0xdcb466);
  for (const s of [-1, 1]) {
    box(x, 0.294, z + s * 0.255, 0.86, 0.056, 0.062, wood, "wood");
    for (const t of [-1, 1]) {
      post(
        x + s * 0.423,
        0.35,
        z + t * 0.255,
        0.031,
        0.7,
        wood,
        1.37,
        14,
        "wood",
      );
      post(x + s * 0.423, 0.072, z + t * 0.255, 0.035, 0.034, 0xe7b05e);
    }
  }
}
