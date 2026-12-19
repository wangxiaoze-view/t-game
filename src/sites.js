// Local +Z is the entrance. Footprints (half extents, metres) include the stone plinth.
const plans = {
  Cottage: [3.15, 2.65],
  Chalet: [3.6, 2.95],
  Clock: [2.52, 2.52],
  Mill: [2.95],
  Beacon: [2.85],
};
const lots = [
  // Pasture, south shore, flower field and balloon station
  ["Chalet", -18, 13, 0.22],
  ["Cottage", -27.5, 7.2, 0.12],
  ["Cottage", -43, 10, 0.45],
  ["Chalet", -45, 29, 2.65],
  ["Chalet", 33, 10, -0.47],
  ["Cottage", 44, 7, 0.12],
  ["Cottage", 81, 5, 0.32],
  ["Chalet", 4, 113, 1.92],
  ["Mill", -33, 14.5, 0.26],
  ["Beacon", 119, -72, -0.72],
  ["Clock", -48, -126, 0],
  // Uphill street. Leave a square around the clock, and a sightline from the water.
  ["Cottage", -92, -108, -0.38],
  ["Chalet", -81, -114, -0.4],
  ["Cottage", -70, -118, -0.39],
  ["Chalet", -59, -124, -0.24],
  ["Chalet", -37, -126, -0.12],
  ["Cottage", -27, -125, 0.08],
  ["Chalet", -16, -126, 0.1],
  ["Cottage", -5, -126, -0.22],
  ["Cottage", -69, -130, 0.11],
  ["Chalet", -82, -126, -0.24],
  ["Cottage", -54, -137, -0.18],
  ["Chalet", -32, -138, 0.3],
  // Lakeside street
  ["Cottage", -85, -95, 0.35],
  ["Chalet", -74, -99, 0.34],
  ["Cottage", -63, -104, 0.45],
  ["Chalet", -54, -107, 0.24],
  ["Cottage", -40, -108, -0.18],
  ["Chalet", -29, -110, 0.22],
  ["Cottage", -18, -111, 0.15],
  ["Chalet", -7, -110, -0.26],
];
export const sites = lots.map(([type, x, z, yaw]) => {
  const [w, d] = plans[type];
  return { type, x, z, yaw, w, d, cos: Math.cos(yaw), sin: Math.sin(yaw) };
});

// The two gaps between pitches face the trail into and out of camp.
// +Z points out through the door. The fly overhangs the groundsheet.
export const pitches = [
  [-119, -26.7, 3.01, 0xb64420],
  [-108.7, -35, -1.82, 0xd88e22],
  [-112.9, -44.6, -0.27, 0xba4822],
  [-126.8, -41.85, 0.86, 0xe19b27],
  [-125.4, -33.1, 1.81, 0xc74a21],
].map(([x, z, yaw, color]) => ({
  x,
  z,
  yaw,
  color,
  w: 2.15,
  d: 2.17,
  cos: Math.cos(yaw),
  sin: Math.sin(yaw),
}));
export const footprints = sites.concat(pitches);

const clock = sites.find((s) => s.type === "Clock");
export const plaza = { ...clock, z: clock.z + 4.2, w: 4.6, d: 7 };

// Signed distance to the rotated foundation, shared by landscaping and placement.
export function clearance(site, x, z) {
  const dx = x - site.x,
    dz = z - site.z;
  if (!site.d) return Math.hypot(dx, dz) - site.w;
  return Math.max(
    Math.abs(dx * site.cos - dz * site.sin) - site.w,
    Math.abs(dx * site.sin + dz * site.cos) - site.d,
  );
}
export function nearBuilding(x, z, margin) {
  return (
    clearance(plaza, x, z) < margin ||
    footprints.some(
      (s) =>
        Math.abs(x - s.x) < 6 + margin &&
        Math.abs(z - s.z) < 6 + margin &&
        clearance(s, x, z) < margin,
    )
  );
}

// Push to the nearest face even when reopening an old save inside a new house.
export function resolveBuildings(pos) {
  for (const s of footprints) {
    const dx = pos.x - s.x,
      dz = pos.z - s.z;
    if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
    let u = dx * s.cos - dz * s.sin,
      v = dx * s.sin + dz * s.cos;
    if (s.d) {
      const w = s.w + 0.32,
        d = s.d + 0.32;
      if (Math.abs(u) >= w || Math.abs(v) >= d) continue;
      if (w - Math.abs(u) < d - Math.abs(v)) u = u < 0 ? -w : w;
      else v = v < 0 ? -d : d;
    } else {
      const r = Math.hypot(u, v);
      if (r >= s.w + 0.26) continue;
      u = r ? (u * (s.w + 0.26)) / r : 0;
      v = r ? (v * (s.w + 0.26)) / r : s.w + 0.26;
    }
    pos.x = s.x + u * s.cos + v * s.sin;
    pos.z = s.z - u * s.sin + v * s.cos;
  }
}
