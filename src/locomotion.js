import * as T from "three";
import motion from "./nature/motion.json" with { type: "json" };

// Periodic linear interpolation, keeping the knee peaks in phase when changing gait.
export function sample(track, phase, out) {
  const f = (phase - Math.floor(phase)) * track.length,
    i = Math.floor(f),
    a = track[i],
    b = track[(i + 1) % track.length];
  for (let j = 0; j < a.length; j++) out[j] = a[j] + (b[j] - a[j]) * (f - i);
}
export function locomotion(root, offset = 0) {
  const body = root.getObjectByName("Hiker");
  const bone = (name) => body.skeleton.getBoneByName(name);
  const hips = bone("Pelvis"),
    chest = bone("Chest"),
    head = bone("Head");
  const legs = ["L", "R"].map((s) =>
    ["Thigh", "Knee", "Foot", "Arm", "Elbow"].map((n) => bone(n + s)),
  );
  const rest = 0.933,
    walk = new Float32Array(16),
    jog = new Float32Array(16),
    oppositeWalk = new Float32Array(16),
    oppositeJog = new Float32Array(16);
  let phase = offset,
    stride = 0,
    run = 0,
    floating = 0,
    leap = 0;
  const mix = T.MathUtils.lerp;
  return function pose(
    t,
    dt,
    speed,
    jump = false,
    swim = false,
    seat = false,
    steps,
  ) {
    const delta = T.MathUtils.clamp(dt, 0, 0.06);
    const velocity = Math.max(0, speed);
    const damp = (a, b) => T.MathUtils.damp(a, Number(b), 15, delta);
    stride = damp(stride, Math.min(1, velocity / 0.95));
    run = T.MathUtils.clamp(
      steps?.run ?? damp(run, (velocity - 2.6) / 3), 0, 1,
    );
    floating = damp(floating, swim && !jump);
    leap = damp(leap, jump);
    const intensity = Math.min(1, velocity / 1.86);
    const cadence = (1.05 + 0.63 * run) * Math.sqrt(intensity);
    phase = steps?.phase ?? phase + delta * cadence * (1 - leap) * (1 - floating);
    phase = ((phase % 1) + 1) % 1;
    sample(motion.walk, phase, walk);
    sample(motion.jog, phase, jog);
    sample(motion.walk, phase + 0.5, oppositeWalk);
    sample(motion.jog, phase + 0.5, oppositeJog);
    const gait = stride * (1 - leap) * (1 - floating),
      channel = (i) => {
        if (i < 6) return mix(walk[i], jog[i], run);
        // Retarget the capture to a balanced, repeating gait. The source's
        // left/right excursion differs, especially at the shoulders; applying
        // it directly to this simplified rig makes every other step limp.
        const other = i < 11 ? i + 5 : i - 5;
        return mix(
          (walk[i] + oppositeWalk[other]) * 0.5,
          (jog[i] + oppositeJog[other]) * 0.5,
          run,
        );
      };
    const walkAngle = phase * Math.PI * 2;
    // Shorten steps at low speeds instead of playing a full stride in slow motion.
    const stepLength = mix(0.35, 1, Math.sqrt(intensity));
    hips.position.y =
      rest + mix(-0.008 * Math.cos(walkAngle * 2), channel(0) - 0.044, run) * gait - 0.16 * floating;
    hips.rotation.set(
      mix(0.025, channel(1), run) * gait - 0.98 * floating,
      mix(0.025 * Math.sin(walkAngle), channel(2) * 0.45, run) * gait,
      mix(0.018 * Math.sin(walkAngle), channel(3) * 0.35, run) * gait,
    );
    chest.rotation.set(
      0.012 * Math.sin(t * 2.7) + mix(-0.015, channel(4), run) * gait,
      mix(-0.025 * Math.sin(walkAngle), channel(5), run) * gait,
      0.013 * Math.sin(t * 1.9),
    );
    head.rotation.set(
      0.045 * gait + 0.56 * floating - hips.rotation.x - chest.rotation.x,
      0.14 * Math.sin(t * 1.4) * (1 - stride) - hips.rotation.y * 0.6,
      0,
    );
    for (let i = 0; i < 2; i++) {
      const [thigh, knee, foot, arm, elbow] = legs[i],
        k = 6 + i * 5,
        sign = i * 2 - 1,
        stroke = t * 4.5 + i * Math.PI;
      // This rig faces -Z: positive thigh X swings forward, negative knee X
      // folds the heel back. Keep the stance leg nearly straight, lifting the
      // heel only during recovery instead of carrying the capture's crouch.
      const angle = walkAngle + i * Math.PI;
      const swing = Math.max(0, -Math.sin(angle));
      const walkThigh = 0.42 * stepLength * Math.cos(angle);
      const walkKnee = -0.035 - 0.86 * stepLength * swing * swing;
      // Limit dorsiflexion: the simplified foot has no toe joint to absorb it.
      const walkFoot = T.MathUtils.clamp(
        -(walkThigh + walkKnee + 0.025) + 0.12 * swing, -0.45, 0.55,
      );
      thigh.rotation.x = seat
        ? 1.48
        : mix(walkThigh, channel(k), run) * gait +
          leap * (0.28 + sign * 0.6) +
          floating * 0.32 * Math.sin(stroke);
      knee.rotation.x = seat
        ? -1.47
        : mix(-0.035, mix(walkKnee, channel(k + 1), run), gait) - 0.69 * leap - 0.34 * floating;
      foot.rotation.x = seat ? 0 : mix(walkFoot, channel(k + 2), run) * gait - 0.33 * floating;
      arm.rotation.set(
        seat
          ? 0.36
          : mix(-0.04, mix(-walkThigh * 0.68 - 0.04, channel(k + 3), run), gait) +
              0.46 * leap +
              floating * Math.sin(stroke) * 1.7,
        0,
        sign *
          (0.079 + 0.51 * leap + floating * (0.73 + 0.5 * Math.cos(stroke))),
      );
      elbow.rotation.set(
        seat
          ? 0.95
          : mix(0.14, mix(0.18 + 0.06 * Math.sin(angle), channel(k + 4), run), gait) + 0.3 * leap + 0.39 * floating,
        0,
        0,
      );
    }
  };
}
