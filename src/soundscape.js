import {
  clamp,
  creek,
  falls,
  shore,
  onBridge,
  trailDist,
  nearCreek,
} from "./world.js";

// Web Audio synthesis: no loops to download and no audio context until the first tap.
export function soundscape(ctx) {
  const mix = ctx.createGain();
  mix.gain.value = 0.58;
  mix.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function filtered(freq, q, type = "bandpass") {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    src.connect(filter);
    return { src, filter };
  }
  function bed(freq, q) {
    const { src, filter } = filtered(freq, q),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    gain.gain.value = 0;
    filter.connect(gain).connect(pan).connect(mix);
    src.start(0, Math.random() * 4);
    return (level, side = 0) => {
      gain.gain.setTargetAtTime(level, ctx.currentTime, 0.23);
      pan.pan.setTargetAtTime(side, ctx.currentTime, 0.18);
    };
  }
  const breeze = bed(290, 0.81),
    leaves = bed(1900, 0.78),
    rain = bed(4900, 0.57),
    shoreWash = bed(850, 1.18),
    torrent = bed(410, 0.62),
    spray = bed(2750, 0.66),
    brook = bed(1450, 1.37);
  function chirp(t, f, side, volume) {
    const bird = ctx.createOscillator(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    bird.frequency.setValueAtTime(f, t);
    bird.frequency.exponentialRampToValueAtTime(f * 1.39, t + 0.066);
    bird.frequency.exponentialRampToValueAtTime(f * 0.93, t + 0.146);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.155);
    pan.pan.value = side;
    bird.connect(gain).connect(pan).connect(mix);
    bird.start(t);
    bird.stop(t + 0.16);
  }
  function footstep(t, freq, q, volume, duration) {
    const { src, filter } = filtered(freq, q),
      gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    filter.connect(gain).connect(mix);
    src.start(t, Math.random() * 3);
    src.stop(t + duration);
  }
  // Related harmonics track motor speed; wind, tires and the burner use filtered noise.
  const motor=ctx.createGain(), rush=bed(570,.89), tires=bed(2330,.79);
  motor.gain.value=0;motor.connect(mix);
  const tones=[1,2.012,3.01].map((ratio,i)=>{
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    gain.gain.value=[1,.39,.18][i];osc.type=i?'sine':'triangle';
    osc.connect(gain).connect(motor);osc.start();return {osc,ratio};
  });
  function vehicleSound(d,t){
    const v=d?Math.abs(d.speed)/d.spec.speed:0,id=d?.id;
    const frequency=id==='plane'?56+v*42:id==='car'?36+v*107:id==='yacht'?31+v*64:0;
    motor.gain.setTargetAtTime(frequency?.031+.046*v:0,t,.1);
    if(frequency)for(const {osc,ratio} of tones)osc.frequency.setTargetAtTime(frequency*ratio,t,.08);
    tires(id==='bike'?.11*v:id==='car'?.086*v:0);
    rush(id==='balloon'&&d.climb>0?.32:id==='yacht'?.27*v:.114*v);
  }
  let nextSong = 0,
    nextStep = 0,
    last = -1;
  return function update(pos, yaw, wet, speed, region, night=0, indoors=false, drive=null, stepped=false) {
    const t = ctx.currentTime;
    if (ctx.state !== "running" || t - last < 0.05) return;
    last = t;
    vehicleSound(drive,t);
    const { x, z } = pos,
      valley = region.id === "valley",
      d = valley ? shore(x, z) : region.height(x, z),
      gust = 1 + 0.27 * Math.sin(0.63 * t) + 0.17 * Math.sin(1.41 * t);
    const waves = valley
      ? 1 / (1 + Math.max(0, d / 8) ** 2)
      : 1 - clamp(d / 1.6, 0, 1);
    const trees =
      region.id === "desert" || region.id === "city" || region.id === "snow"
        ? 0.18
        : 1;
    const source = (sx, sz, radius) => {
      const dx = sx - x,
        dz = sz - z,
        dist = Math.hypot(dx, dz);
      return [
        1 / (1 + (dist / radius) ** 2),
        clamp(
          (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(3, dist),
          -1,
          1,
        ) * 0.87,
      ];
    };
    const [force, side] = valley ? source(falls.x, falls.pool, 16) : [0, 0];
    const bz = clamp(z, -161, falls.end),
      [stream, pan] = valley ? source(creek(bz).x, bz, 6) : [0, 0];
    breeze(0.24 * gust * (1 + 0.9 * wet));
    leaves(0.038 * gust * (1 - wet) * trees);
    rain(region.id==='snow'?0:0.19 * wet);
    shoreWash((0.14 + 0.065 * Math.sin(1.55 * t)) * waves);
    torrent(0.66 * force, side);
    spray(0.21 * force, side);
    brook(0.186 * stream * (1 + 0.18 * Math.sin(t * 4.5)), pan);
    mix.gain.setTargetAtTime(indoors?.21:.58,t,.16);
    if (t > nextSong && wet < 0.45 && night>.7 && !indoors && valley){
      for(let i=0;i<6;i++)chirp(t+.076*i,3350,.47,.007);
      nextSong=t+2+Math.random()*4;
    }
    if (t > nextSong && wet < 0.45 && night<.5 && !indoors) {
      const pitch = 1740 + Math.random() * 830,
        dir = Math.random() * 1.8 - 0.9;
      for (let i = 0; i < 3; i++)
        chirp(
          t + i * 0.19,
          pitch * (1 + 0.1 * Math.sin(i * 2)),
          dir,
          0.022 * (1 - wet) * (1 - 0.7 * force) * trees,
        );
      nextSong = t + 4 + Math.random() * 9;
    }
    const swimming = !indoors && region.ground(x,z) < -.45;
    if (speed > 0.2 && (swimming ? t > nextStep : stepped)) {
      const wood = indoors || region.onDock(x, z) || (valley && onBridge(x, z)),
        water = !wood && (d < 0 || (valley && nearCreek(x, z)));
      footstep(t, wood ? 183 : 112, wood ? 3 : 1, water ? 0.2 : 0.69, 0.17);
      footstep(
        t + 0.014,
        water
          ? 1800
          : wood
            ? 520
            : valley && trailDist(x, z) < 1.7
              ? 2450
              : 1150,
        0.7,
        water ? 0.32 : 0.14,
        water ? 0.34 : 0.15,
      );
      nextStep = t + 0.47;
    }
  };
}
