// One cycle is a left and a right step. Units: metres, seconds, radians.
export const EYE_HEIGHT = 1.65;
export const LEVEL = 0.018;
export const WALK = 1.86,
  RUN = 5.6;
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const unit = (x) => Math.min(1, Math.max(0, x));

// Positive yaw turns left in Three.js. Ignore slight thumb drift on either axis.
const stickAxis = (value) =>
  Math.sign(value) * unit((Math.abs(value) - 0.12) / 0.88);
const turnRate = Math.PI * 0.59;
const rampTime = 0.135,
  brakeTime = 0.04;

// Integrate angular velocity over the frame, including partial ramps. On a
// reversal, brake to zero before accelerating in the opposite direction.
function rotate(state, target, dt) {
  let angle = 0;
  const v = state.turn;
  if (v * target < 0) {
    const stop = Math.abs(v) * brakeTime;
    if (dt < stop) {
      state.turn = v * (1 - dt / stop);
      return (v + state.turn) * 0.5 * dt;
    }
    angle = v * stop * 0.5;
    dt -= stop;
    state.turn = 0;
  }
  const from = state.turn;
  const duration =
    Math.abs(target - from) *
    (Math.abs(target) < Math.abs(from) ? brakeTime : rampTime);
  const ramp = Math.min(dt, duration);
  state.turn =
    dt >= duration ? target : from + ((target - from) * dt) / duration;
  return angle + (from + state.turn) * 0.5 * ramp + target * (dt - ramp);
}

function steerFoot(state, yaw, dt, keys, joy) {
  const down = (key, arrow) => Number(keys.has(key) || keys.has(arrow));
  const axis = (value) => Math.max(-1, Math.min(1, value));
  const turn = axis(
    down("KeyA", "ArrowLeft") - down("KeyD", "ArrowRight") - stickAxis(joy.x),
  );
  const forward = axis(
    down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown") - stickAxis(joy.y),
  );
  const heading = yaw + rotate(state, turn, dt) * turnRate;
  return {
    yaw: heading,
    throttle: Math.abs(forward),
    x: -Math.sign(forward) * Math.sin(heading),
    z: -Math.sign(forward) * Math.cos(heading),
  };
}

export function footView() {
  let floor,
    pace = 0,
    sway = 0,
    rise = 0;
  const view = { phase: 0, run: 0, stepped: false, turn: 0 };
  view.steer = (yaw, dt, keys, joy) => steerFoot(view, yaw, dt, keys, joy);
  view.stopTurning = () => {
    view.turn = 0;
  };
  view.reset = () => {
    floor = undefined;
    view.stopTurning();
    pace = sway = rise = view.phase = view.run = 0;
    view.stepped = false;
  };
  view.speed = (target, dt) => {
    // Ease into a run, but never coast through a doorway after releasing a key.
    pace = target ? damp(pace, target, 12, dt) : 0;
    return pace;
  };
  view.advance = (dt, speed, grounded, motion) => {
    const contact = grounded && speed > 0.08;
    const prev = view.phase;
    const intensity = unit(speed / WALK);
    view.run = damp(view.run, unit((speed - 2.6) / (RUN - 2.6)), 12, dt);
    if (contact) {
      const cadence = (1.05 + 0.63 * view.run) * Math.sqrt(intensity);
      view.phase = (prev + dt * cadence) % 1;
    }
    view.stepped =
      contact && Math.floor(2 * prev) !== Math.floor(2 * view.phase);
    const amplitude = contact ? motion * intensity : 0;
    const angle = view.phase * 2 * Math.PI;
    // Stabilise the horizon rather than copying the animated skull's roll and pitch.
    rise = damp(
      rise,
      -Math.cos(2 * angle) * amplitude * (0.022 + 0.025 * view.run),
      35,
      dt,
    );
    sway = damp(
      sway,
      Math.sin(angle) * amplitude * (0.013 + 0.006 * view.run),
      26,
      dt,
    );
  };
  view.place = (camera, pos, yaw, pitch, eyeHeight, jump, dt) => {
    // Filter only ground irregularities. Horizontal movement and jumps are immediate.
    const base = pos.y - jump + eyeHeight;
    floor =
      floor == null || Math.abs(base - floor) > 1.6
        ? base
        : damp(floor, base, 16, dt);
    camera.position.set(
      pos.x + sway * Math.cos(yaw),
      floor + jump + rise,
      pos.z - sway * Math.sin(yaw),
    );
    camera.rotation.set(-pitch, yaw, 0, "YXZ");
    camera.updateMatrixWorld();
  };
  return view;
}
