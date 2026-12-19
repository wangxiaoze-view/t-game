import * as T from "three";
import { footView, EYE_HEIGHT, LEVEL, WALK, RUN } from './foot-view.js';
import {
  createIcons,
  Backpack,
  CarFront, Bike, Ship, Plane, Flame,
  Globe,
  Moon,
  Sun,
  CloudSnow,
  CloudRain,
  Cloud,
  Flag,
  ChevronRight,
  BookOpen,
  VolumeX,
  Volume2,
  Settings,
  MapPin,
  Map as MapIcon,
  Mouse,
  Camera,
  X,
  ArrowUp,
  MountainSnow,
  UserRound,
  Check,
} from "lucide";
import { landscape, loadNature } from "./landscape.js";
import { scenery } from "./scenery.js";
import { resolveBuildings } from "./sites.js";
import { traveler } from "./traveler.js";
import { daylight } from './night.js';
import {life} from './life.js';
import {interior} from './interior.js';
import {shopFor,desk} from './travel-desk.js';
import {venueWaypoint} from './regions/doors.js';
import {readTravel,goals,record,stampPay} from './journey.js';
import './life.css';
import './vehicles/garage.css';
import { advance, startDrive, park } from './vehicles/drive.js';
import { clamp, onBridge, bridge, bridgeZ, falls } from "./world.js";
import {
  regions,
  findRegion,
  progress,
  readJourney,
} from "./regions/catalog.js";
import "./regions/travel.css";
import { film } from "./film.js";
import { soundscape } from "./soundscape.js";
import { atlas } from "./atlas.js";

const $ = (s) => document.querySelector(s),
  panel = $("#panel"),
  canvas = $("#game"),
  marker = $("#marker"),
  check = $("#check");
const icons = () =>
  createIcons({
    icons: {
      Backpack,
      CarFront, Bike, Ship, Plane, Flame,
      Sun,
      Moon,
      Globe,
      CloudRain,
      CloudSnow,
      Cloud,
      Flag,
      ChevronRight,
      BookOpen,
      VolumeX,
      Volume2,
      Settings,
      MapPin,
      Map: MapIcon,
      Mouse,
      Camera,
      X,
      ArrowUp,
      MountainSnow,
      UserRound,
      Check,
    },
  });
icons();
let toastId;
function toast(text) {
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  clearTimeout(toastId);
  toastId = setTimeout(() => ($("#toast").hidden = true), 2800);
}
const storage = "sunbay-v1";
let data = {};
try {
  data = JSON.parse(localStorage.getItem(storage)) || {};
} catch {}
let journey = readJourney(data),
  region,
  spots,
  start,
  ground,
  onDock,
  visited,
  dest,
  chart,
  world,
  valleyWorld,
  traveling = true;
let day = data.day || 1,
  hours = data.hours ?? 9.5,
  quality = data.quality ?? (matchMedia('(pointer:coarse)').matches ? 1 : 2),
  weather = data.weather ?? "auto";
let weatherIcon = "sun";
const eyes = footView();
let bob = data.bob ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1);
let yaw = data.yaw || 0,
  pitch = LEVEL,
  zoom = 6.35,
  photo = false,
  photoZoom = 1,
  vy = 0,
  air = 0,
  time = 0;
const keys = new Set(),
  joy = { x: 0, y: 0 },
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.08, 1000);
let renderer;
try {
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
} catch (e) {
  $("#loading small").textContent =
    "无法启动 WebGL 2，请开启浏览器硬件加速后刷新。";
  throw e;
}
scene.fog = new T.FogExp2(0xb1def0, 0.00365);
renderer.shadowMap.type = T.PCFShadowMap;
const sun = new T.DirectionalLight(0xfff1d4, 2.12),
  ambient = new T.HemisphereLight(0xe5f6ff, 0xffe5ba, 1.68);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.00025;
Object.assign(sun.shadow.camera, {
  left: -29,
  right: 29,
  top: 29,
  bottom: -29,
  near: 1,
  far: 150,
});
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, sun.target, ambient);
const [assets, hero] = await Promise.all([loadNature(), traveler(scene)]).catch(
  (error) => {
    $("#loading small").textContent =
      "山谷或人物模型加载失败，请刷新页面重试。";
    throw error;
  },
);
hero.fabric(assets.canvas);
const climate = landscape(scene, assets, sun, ambient),
  cinema = film(renderer, scene, camera, climate, sun, assets),
  pos = hero.root.position;
const living=life(scene,hero,assets,climate), transit=living.transit,rooms=new Map();
let room=null, outdoorView=null, action=null,venue=null, visitTarget=false;
let travel=readTravel(data.travel,journey);
function boosts(){
  const now=24*day+hours;
  return Number(travel.energyUntil>now)+Number(travel.restedUntil>now);
}
async function createWorld(next) {
  if (next.id === "valley") {
    if (valleyWorld) return valleyWorld;
    const root = new T.Group();
    root.fog = scene.fog;
    try {
      climate.buildValley(root);
    } catch (error) {
      throw new Error("valley terrain: " + error.message, { cause: error });
    }
    let valley;
    try {
      valley = scenery(root, assets, climate);
    } catch (error) {
      throw new Error("valley scenery: " + error.message, { cause: error });
    }
    delete climate.pathAt;
    delete climate.shade;
    try {
      await valley.ready;
    } catch (error) {
      throw new Error("valley models: " + error.message, { cause: error });
    }
    valleyWorld = { ...valley, root, resolve: resolveBuildings };
    return valleyWorld;
  }
  const { regionWorld, loadSurfaces } = await import("./regions/stream.js");
  return regionWorld(next, assets, climate, await loadSurfaces(next));
}
async function enter(next) {
  const loading = $("#loading");
  traveling = true;
  loading.hidden = false;
  $("#loading small").textContent = `正在前往${next.name}…`;
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  const incoming = await createWorld(next),
    record = journey[next.id];
  const nextChart = atlas(next, incoming.blocks);
  world?.root.removeFromParent();
  world?.dispose?.();
  world = incoming;
  chart = nextChart;
  region = next;
  venue=shopFor(region.id);
  visitTarget=!!record?.visitTarget;
  ({ spots, start, ground, onDock } = region);
  ({ visited, dest } = progress(region, record));
  pos.set(
    clamp(record?.x ?? start.x, -194, 194),
    0,
    clamp(record?.z ?? start.z, -205, 139),
  );
  world.resolve(pos);
  pos.y = ground(pos.x, pos.z);
  yaw = hero.root.rotation.y = record?.yaw ?? 0;
  pitch = LEVEL;
  eyes.reset();
  zoom = 6.35;
  air = vy = 0;
  scene.add(world.root);
  living.enter(region,world);
  climate.setRegion(region.id);
  cinema.setRegion(region.id);
  $("h1").textContent = region.name;
  canvas.setAttribute("aria-label", region.name + "三维旅行世界");
  document.title = `${region.name} · 晴湾漫游`;
  lastUI = -1;
  last = performance.now();
  traveling = false;
  loading.hidden = true;
}
function save() {
  if (!region) return;
  const anchor=drive?.anchor??transit.ride??pos;
  journey[region.id] = {
    x: anchor.x,
    z: anchor.z,
    yaw:drive?.anchor.yaw??outdoorView?.yaw??yaw,
    visitTarget,souvenir:travel.local[region.id].gift,
    stamps: [...visited].map((i) => spots[i].id),
    dest: spots[dest]?.id ?? null,
  };
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({
        region: region.id,
        regions: journey,
        travel,
        hours,
        day,
        quality,
        bob,
        weather,
      }),
    );
  } catch {
    toast("浏览器未允许存档，本次进度仅在当前页面有效。");
  }
}
addEventListener("pagehide", save);
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.82 ? 75 : 66;
  camera.zoom = photoZoom;
  camera.updateProjectionMatrix();
  renderer.shadowMap.enabled = !!quality;
  // Bound HDR multisample storage on large/HiDPI displays.
  const budget = Math.sqrt((quality===2?2560000:2100000) / (innerWidth * innerHeight));
  sun.shadow.radius=quality===2?2.4:1.4;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, quality ? Math.min(budget, 1.6) : 1),
  );
  renderer.setSize(innerWidth, innerHeight, false);
  cinema.resize(quality);
}
addEventListener("resize", resize);
resize();
const dist = (p) => Math.hypot(p.x - pos.x, p.z - pos.z);
function nearest() {
  return spots.findIndex((p, i) => dist(p) < 5 && !visited.has(i));
}
function clearKeys() {
  keys.clear();
  eyes.stopTurning();
  joy.x = joy.y = 0;
  $("#stick div").style.transform = "";
}
addEventListener("blur", clearKeys);
function jump() {
  if(room||transit.ride)return;
  if (!air && !vy && pos.y >= 0 && !photo && !panel.open) vy = 6.4;
}
let walkingSpeed = 0;
function movement(dt) {
  const input = eyes.steer(yaw, dt, keys, joy);
  yaw = hero.root.rotation.y = input.yaw;
  const { x: oldX, z: oldZ } = room ? room.position : pos;
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(joy.x, joy.y) > .85;
  const pace = room ? 1.65 : pos.y < 0 ? 2.35 : (running ? RUN : WALK) * (1 + .15 * boosts());
  const speed = eyes.speed(pace * input.throttle, dt);
  let x = oldX + input.x * speed * dt, z = oldZ + input.z * speed * dt;
  // Collisions can consume all the input motion. Don't bob or make footfalls at a wall.
  const actualSpeed = p => dt > 0 ? Math.min(speed, Math.hypot(p.x-oldX, p.z-oldZ)/dt) : 0;
  if(room){
    room.move(x,z);
    walkingSpeed = actualSpeed(room.position);
    eyes.advance(dt, walkingSpeed, true, bob);
    return;
  }
  if (input.throttle) {
    for (const [ox, oz, r] of world.obstacles) {
      if (Math.abs(x - ox) > r + 0.24 || Math.abs(z - oz) > r + 0.24) continue;
      const d = Math.hypot(x - ox, z - oz);
      if (d && d < r + 0.24) {
        x = ox + ((x - ox) * (r + 0.24)) / d;
        z = oz + ((z - oz) * (r + 0.24)) / d;
      }
    }
    if (
      region.id === "valley" &&
      Math.abs(x - bridge.x) < bridge.half &&
      (onBridge(x, z) || onBridge(pos.x, pos.z))
    ) {
      if (onBridge(pos.x, pos.z))
        z = bridgeZ(x) + clamp(z - bridgeZ(x), -1.15, 1.15);
      else if (Math.abs(pos.x - bridge.x) < bridge.half)
        z = bridgeZ(x) + Math.sign(pos.z - bridgeZ(pos.x)) * 1.58;
    }
    if (
      region.id === "valley" &&
      Math.abs(x - falls.x) < 20 &&
      z < falls.pool + 2 &&
      z > falls.lip - 5 &&
      Math.abs(ground(x, z) - ground(pos.x, pos.z)) >
        Math.hypot(x - pos.x, z - pos.z) * 1.45
    ) {
      x = pos.x;
      z = pos.z;
    }
    pos.x = clamp(x, -194, 194);
    pos.z = clamp(z, -205, 139);
    world.resolve(pos);
  }
  const surface = ground(pos.x, pos.z),
    swim = surface < -0.45;
  vy -= dt * 17;
  air = Math.max(0, air + vy * dt);
  if (!air) vy = 0;
  pos.y =
    (swim
      ? -1.01 + 0.042 * Math.sin(time * 3)
      : surface +
        (onDock(pos.x, pos.z) ||
        (region.id === "valley" && onBridge(pos.x, pos.z))
          ? 0
          : 0.032)) + air;
  const moved = actualSpeed(pos);
  walkingSpeed = air ? 0 : moved;
  eyes.advance(dt, moved, !air && !swim, bob);
  hero.animate(time, dt, moved, air > 0, swim, surface, false, eyes);
  world.step?.(pos, moved > .08 && !air && !swim && !onDock(pos.x,pos.z), time);
}
let drive=null, garage, loadingGarage=false, lastDrag=0, showVehicle=true;
async function openGarage(){
  if(traveling||room||photo||transit.ride||drive||panel.open||loadingGarage||air)return;
  loadingGarage=true;
  try{
    if(!garage){
      const module=await import('./vehicles/garage.js');
      garage=module.garage(scene,hero,assets.day);
    }
    if(!traveling&&!room&&!photo&&!transit.ride&&!drive&&!panel.open&&!air)garage.open(modal,region,depart);
  }catch(error){console.error(error);toast('车库加载失败，请稍后重试');}
  finally{loadingGarage=false;}
}
function depart(id,model){
  const next=startDrive(id,region,world,pos,yaw);
  if(!next){$('.driveStart span').textContent='附近没有安全的出发位置';return;}
  drive=next;garage.mount(drive,model);panel.close();clearKeys();
  pos.roadRadius=id==='car'?1.62:id==='bike'?.52:0;
  $('#mapButton').disabled=true;
  air=vy=walkingSpeed=0;showVehicle=true;hero.root.visible=hero.shadow.visible=false;
  yaw=drive.yaw;pitch=id==='balloon'?.16:id==='plane'?.23:.264;zoom=6.35;
  $('#hud').classList.add('driving');$('#dashboard').hidden=$('#pedals').hidden=false;
  $('#driveName').textContent=drive.spec.name;
  $('#park span').textContent=drive.spec.flying?'着陆':id==='yacht'?'靠岸':'下车';
  for(const b of document.querySelectorAll('#pedals button'))b.hidden=drive.spec.flying===(b.dataset.key==='Space');
  driveFrame(.001);hud();save();
}
function leaveVehicle(){
  if(!drive||photo)return;
  const stop=park(drive);garage.unmount();drive=null;
  pos.roadRadius=0;$('#mapButton').disabled=false;
  $('#hud').classList.remove('driving');$('#dashboard').hidden=$('#pedals').hidden=true;
  clearKeys();eyes.reset();hero.root.rotation.y=yaw;zoom=6.35;pitch=LEVEL;
  pos.set(stop.x,stop.y,stop.z);hero.animate(time,0,0,false,stop.y<-.45,pos.y);
  save();hud();toast(stop.returned?'附近无法停靠，已返回出发点':'已停稳 · 按 V 再次选择载具');
}
function driveFrame(dt){
  const key=(a,b)=>Number(keys.has(a)||keys.has(b));
  const throttle=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')-joy.y;
  drive.braking=keys.has('Space')||throttle*drive.speed<0;
  const input={throttle,turn:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+joy.x,lift:key('KeyQ')-key('KeyE'),brake:keys.has('Space')};
  // Keep the footprint checks closer than a tire radius even at low frame rates.
  const steps=Math.ceil(dt/.012);
  for(let j=0;j<steps;j++)advance(drive,input,dt/steps);
  pos.set(drive.x,drive.y,drive.z);garage.update(drive,time,climate.night.value);
  if(!drag&&time-lastDrag>1.4&&(Math.abs(drive.speed)>.35||Math.abs(drive.steer)>.05)){
    const diff=drive.yaw-yaw;
    yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*5));
  }
}
$('#garage').onclick=openGarage;$('#park').onclick=leaveVehicle;
for(const b of document.querySelectorAll('#pedals button')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
  b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
function cameraRig(dt) {
  // The body is only visible when deliberately composing a souvenir portrait.
  if (!photo) hero.root.visible = false;
  const portrait = photo && hero.root.visible;
  hero.shadow.visible = false;
  if (room) {
    room.greet?.(time);
    room.update(camera,yaw,pitch,time,climate.night.value);
    eyes.place(camera,room.position,yaw,pitch,0,0,dt);
    return;
  }
  if (!drive && !portrait) {
    const height = transit.ride && region.id !== 'snow' ? 1.17 : EYE_HEIGHT;
    eyes.place(camera,pos,yaw,pitch,height,air,dt);
  } else {
    externalCamera();
  }
  sun.target.position.set(Math.round(pos.x),Math.round(pos.y),Math.round(pos.z));
}
function externalCamera() {
  const distance=drive?drive.spec.camera*zoom/6.35*Math.max(1,Math.min(1.55,.95/camera.aspect)):zoom;
  let r = distance * Math.cos(pitch);
  // Shorten the boom at solid facades, so turning in an alley doesn't hide the player.
  if (world.blocks && !drive?.spec.flying && !transit.ride)
    for (const b of world.blocks) {
      if (
        b.w < 1 ||
        Math.abs(b.x - pos.x) > b.w + r ||
        Math.abs(b.z - pos.z) > b.d + r
      )
        continue;
      for (let t = 0.32; t < r; t += 0.24)
        if (
          Math.abs(pos.x + Math.sin(yaw) * t - b.x) < b.w + 0.09 &&
          Math.abs(pos.z + Math.cos(yaw) * t - b.z) < b.d + 0.09
        ) {
          r = Math.max(0.35, t - 0.25);
          break;
        }
    }
  const x = pos.x + r * Math.sin(yaw),
    z = pos.z + r * Math.cos(yaw);
  const y = Math.max(
    ground(x, z) + 0.68,
    0.65,
    pos.y - air * 0.78 + (drive?.spec.target??2.17) + distance * Math.sin(pitch),
  );
  camera.position.set(x, y, z);
  if(transit.ride)camera.lookAt(pos.x,pos.y+(region.id==='snow'?1.24:1.15),pos.z);
  else if(drive)camera.lookAt(pos.x,pos.y+drive.spec.target,pos.z);
  else camera.rotation.set(-pitch, yaw, 0, "YXZ");
  camera.updateMatrixWorld();
}
let drag;
canvas.onpointerdown = (e) => {
  if (drag) return;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, travel:0 };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  lastDrag=time;
  drag.travel+=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
  yaw -= (e.clientX - drag.x) * 0.004;
  const external = drive || (photo && hero.root.visible);
  pitch = clamp(pitch + (e.clientY - drag.y) * (external ? -.0035 : .0035),
    external ? -.56 : -1.28, external ? 1.14 : 1.36);
  drag.x = e.clientX;
  drag.y = e.clientY;
};
canvas.onpointerup = (e)=>{
  if(!photo||room||quality!==2||drag?.id!==e.pointerId||drag.travel>5)return;
  if(!iris)iris=1;
  setFocus(e.clientX/innerWidth,e.clientY/innerHeight);
};
canvas.onlostpointercapture = () => (drag = null);
canvas.onwheel = (e) => {
  if (drive || (photo && hero.root.visible)) zoom = clamp(zoom + e.deltaY * .006, 4.1, 10.5);
};
const stick = $("#stick");
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  stick.onpointermove(e);
};
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return;
  const rect = stick.getBoundingClientRect(),
    x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2,
    k = Math.max(36, Math.hypot(x, y));
  joy.x = x / k;
  joy.y = y / k;
  $("#stick div").style.transform =
    `translate(${joy.x * 36}px,${joy.y * 36}px)`;
};
stick.onlostpointercapture = () => {
  joy.x = joy.y = 0;
  $('#stick div').style.transform='';
};
$("#jump").onclick = jump;
function setHeading() {
  const label = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
    ticks = $("#ticks");
  ticks.replaceChildren();
  for (let i = -8; i <= 8; i++) {
    const el = document.createElement("i");
    el.className = "tick";
    if (i % 4 === 0) {
      el.textContent = label[(i / 4 + 8) % 8];
      el.classList.add("major");
    }
    ticks.append(el);
  }
}
setHeading();
const projection = new T.Vector3();
let lastCenter, trackedPoint;
// Keep the compass and world marker in lockstep with the camera. Map drawing
// and the rest of the HUD can stay on the slower timer.
function updateHeading() {
  const heading = (-yaw * 4) / Math.PI,
    center = Math.round(heading),
    ticks = $("#ticks");
  ticks.style.transform = `translateX(${(center - heading) * 72}px)`;
  if (center !== lastCenter) {
    lastCenter = center;
    const labels = ['N','NE','E','SE','S','SW','W','NW'];
    for (let i = -2; i <= 2; i++)
      ticks.children[(i + 2) * 4].textContent = labels[((center + i) % 8 + 8) % 8];
  }
  if (!trackedPoint || marker.hidden) return;
  const p = trackedPoint;
  projection.set(p.x, ground(p.x, p.z) + 1, p.z).project(camera);
  const angle = Math.atan2(pos.x - p.x, pos.z - p.z) - yaw;
  const behind = Math.cos(angle) < 0;
  const px = behind ? (Math.sin(angle) > 0 ? 0 : innerWidth) : (projection.x + 1) * innerWidth / 2;
  const x = clamp(px, 84, innerWidth - 84);
  const y = clamp((1 - projection.y) * innerHeight / 2, Math.min(154, innerHeight * .4), innerHeight * .65);
  marker.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%)`;
  marker.classList.toggle('side', behind || Math.abs(projection.x) > .93);
}
function hud() {
  const p = visitTarget?venueWaypoint(venue,pos):spots[dest],
    near = room||transit.ride||drive ? -1 : nearest();
  if(drive){
    $('#speed').textContent=(drive.speed<-.2?'R ':'')+Math.round(Math.abs(drive.speed)*3.6);
    $('#altitude').textContent=drive.spec.flying?`高度 ${Math.round(drive.y)} m`:'';
    $('#driveHelp').textContent=drive.blocked?'前方受阻 · 倒车或转向':drive.spec.flying?'W/S 调速 · A/D 转向 · Q/E 升降':'W/S 前进倒退 · A/D 转向 · 空格刹车';
  }
  action=drive?null:room?{kind:'exit',title:'返回户外'}:air?null:living.nearby(pos);
  $('#interact').hidden=!action;
  if(action)$('#interact span').textContent=action.title;
  $('#rest').hidden=!room;
  if(room)$('#rest span').textContent=room.lodge?'餐饮 · 纪念品 · 住宿':'餐饮 · 纪念品 · 委托';
  $('#wallet strong').textContent=travel.coins+' 币';
  const quest=travel.local[region.id].quest;
  $('#wallet small').textContent=[quest===1?(goals(travel,region,visited).ready?'可交付':'委托中'):'',boosts()?'步速 +'+boosts()*15+'%':''].filter(Boolean).join(' · ');
  check.hidden = near < 0;
  if (near >= 0) $("#check span").textContent = `打卡 · ${spots[near].name}`;
  marker.hidden = !!room || !!transit.ride || !!drive || !p || dist(p) < (visitTarget?(p===venue?2.03:.5):5);
  trackedPoint = p;
  if (!marker.hidden) {
    $("#target").textContent = visitTarget?'参观 · '+p.name:p.name;
    $("#distance").textContent = Math.round(dist(p)) + " m";
  }
  $("#count").textContent = `${visited.size} / ${spots.length}`;
  $("#clock").textContent = [Math.floor(hours), Math.floor((hours % 1) * 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("#day").textContent = day;
  chart.radar(pos, yaw, visitTarget?-1:dest, visited);
}
function stamp() {
  const i = nearest();
  if (i < 0) return;
  visited.add(i);
  record(travel,day,'打卡 · '+spots[i].name,stampPay);
  const goal=goals(travel,region,visited);
  if(travel.local[region.id].quest===1&&i===goal.i&&!goal.experienced)visitTarget=true;
  if (dest === i) dest = spots.findIndex((_, j) => !visited.has(j));
  save();
  hud();
  toast(
    visited.size === spots.length
      ? `已集齐${region.name}的全部印章！ +${stampPay} 旅币`
      : `已打卡 ${spots[i].name} · +${stampPay} 旅币 · ${spots[i].note}`,
  );
}
check.onclick = stamp;
function finishTrip(early=false){
  if(early)transit.land(pos,true);
  eyes.reset();pitch=LEVEL;
  $('#hud').classList.remove('riding');clearKeys();air=vy=walkingSpeed=0;
  hero.root.rotation.y=yaw;hero.animate(time,0,0,false,false,pos.y);
  toast(early?'已返回出发站':'已抵达 · 欢迎下次乘坐');save();
}
function visitVenue(){
  visitTarget=true;
  const waypoint=venueWaypoint(venue,pos);
  yaw=Math.atan2(pos.x-waypoint.x,pos.z-waypoint.z);pitch=LEVEL;
  panel.close();save();hud();
  toast(venue.name+' · 靠近门口按 F 进入');
}
function interact(){
  if(panel.open||photo||traveling||air)return;
  const a=room?{kind:'exit'}:living.nearby(pos);if(!a)return;
  clearKeys();walkingSpeed=0;
  if(a.kind==='host'||a.kind==='talk'){
    const greeting=climate.night.value>.6?'晚上好，记得抬头看看星星。':climate.rain.value>.45?(region.id==='snow'?'雪越积越厚了，小心脚下。':'下雨了，小心脚下。'):'你好，也来旅行吗？';
    travelDesk().talk({...a,tip:greeting+a.tip});return;
  }
  if(a.kind==='door'){
    if(region.id!=='valley')room=world.interior();
    else {
      if(!rooms.has(a.lodge))rooms.set(a.lodge,interior(assets,a.lodge));
      room=rooms.get(a.lodge);
    }
    eyes.reset();outdoorView={yaw,pitch};room.move(0,2.78);yaw=.69;pitch=LEVEL;
    $('h1').textContent=a.name;$('#hud').classList.add('inside');
    room.name=a.name;
    const current=room,id=region.id;
    import('./boutique.js').then(({dressRoom})=>{if(room===current)dressRoom(current,id,assets.wood,assets.canvas);}).catch(console.warn);
    visitTarget=false;save();
    toast(a.name+' · 点击餐饮或按 R 查看服务');
  }else if(a.kind==='exit'){
    eyes.reset();room.dismiss?.();
    ({yaw,pitch}=outdoorView);outdoorView=room=null;$('#hud').classList.remove('inside');$('h1').textContent=region.name;
  }else if(a.kind==='ride'){
    eyes.reset();const trip=transit.board(a.index,pos);yaw=trip.heading+(region.id==='snow'?(a.index?.78:-.78):-.36);pitch=region.id==='snow'?.035:-.065;air=vy=0;
    $('#hud').classList.add('riding');toast(trip.name+' · 拖动环顾，可随时拍照');
  }else if(a.kind==='leave')finishTrip(true);
  hud();
}
function travelDesk(){
  return desk({state:travel,region,room,visited,day,hours,wood:assets.wood,modal,
    save(result,msg){
      if(result){({day,hours}=result);panel.close();toast(msg);}
      save();hud();
    },
    exit(){panel.close();interact();},
    visit:visitVenue,navigate,
    wait(){if(hours>=17.8)day++;hours=17.8;panel.close();save();toast('窗外已到日落时分。');}
  });
}
function rest(){if(room&&!photo)travelDesk().shopMenu();}
$('#wallet').onclick=()=>{if(!traveling&&!drive&&!transit.ride&&!photo)travelDesk().book();};
$('#interact').onclick=interact;$('#rest').onclick=rest;
function modal(title, html, kind) {
  clearKeys();
  panel.className = kind;
  $("#panel h2").textContent = title;
  $("#panel section").innerHTML = html;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  icons();
}
$("#close").onclick = () => panel.close();
panel.onclick = (e) => {
  if (e.target === panel && e.clientX < panel.getBoundingClientRect().left)
    panel.close();
};
function navigate(i) {
  visitTarget=false;
  dest = i;
  yaw = Math.atan2(pos.x - spots[i].x, pos.z - spots[i].z);
  pitch = LEVEL;
  save();
  panel.close();
  toast(`已朝向 ${spots[i].name} · ${Math.round(dist(spots[i]))} m`);
}
function returnToSpot(i) {
  if (!visited.has(i)) return;
  visitTarget=false;
  const p = spots[i];
  pos.x = p.x;
  pos.z = p.z;
  air = vy = 0;
  eyes.reset();pitch = LEVEL;
  zoom = 6.35;
  const view = p.lookAt ?? { x: 0, z: -49 };
  yaw = hero.root.rotation.y = Math.atan2(pos.x - view.x, pos.z - view.z);
  if (p.lookAt) {
    pitch = -0.069;
    zoom = 7.65;
  }
  if (dest === i) dest = spots.findIndex((_, j) => !visited.has(j));
  panel.close();
  save();
  toast(`已回到 ${p.name}`);
}
function openChart(map) {
  const rows = spots
    .map(
      (p, i) =>
        `<button data-spot="${i}" class="spotRow ${dest === i ? "chosen" : ""}"><span class="num">${visited.has(i) ? "✓" : i + 1}</span><span class="spotText"><b>${p.name}</b>${map ? "" : `<small>${p.note}</small>`}</span><small>${!map && visited.has(i) ? "快速返回" : Math.round(dist(p)) + " m"}</small><i data-lucide="chevron-right"></i></button>`,
    )
    .join("");
  modal(
    map ? `${region.name}地图` : `旅行手册 · ${visited.size} / ${spots.length}`,
    `<button class="changeRegion"><i data-lucide="globe"></i>切换地区</button><p>${map ? "选择景点调整朝向，抵达后按 E 或点击打卡。" : visited.size === spots.length ? "本区印章已集齐！选择景点快速返回。" : "选择未打卡景点开启导航，选择已打卡景点快速返回。"}</p><div class="book"><div id="journalList">${rows}</div></div>`,
    map ? "map" : "journal",
  );
  $(".changeRegion").onclick = openRegions;
  if(venue){
    const line=document.createElement('button');line.className='venueLink';line.id='visitVenue';
    line.innerHTML=`<b>${venue.name}</b><small>${venue.lodge?'住宿 · ':''}${travel.local[region.id].gift?'已收藏':'到店选购'} · ${venue.gift}</small><strong>${Math.round(dist(venue))} m ›</strong>`;
    $('.book').before(line);line.onclick=visitVenue;
  }
  if (map) {
    const c = chart.map(pos, yaw, dest, visited);
    $(".book").prepend(c);
    c.onclick = (e) => {
      const r = c.getBoundingClientRect(),
        x = ((e.clientX - r.left) / r.width) * 418 - 209,
        z = ((e.clientY - r.top) / r.height) * 418 - 240;
      const i = spots.findIndex((p) => Math.hypot(p.x - x, p.z - z) < 14);
      if (i >= 0) navigate(i);
    };
  }
  for (const b of panel.querySelectorAll("[data-spot]"))
    b.onclick = () => {
      const i = Number(b.dataset.spot);
      if (!map && visited.has(i)) returnToSpot(i);
      else navigate(i);
    };
}
function openRegions() {
  save();
  let total = 0,
    collected = 0;
  const cards = regions.map((r) => {
    const count = progress(r, journey[r.id]).visited.size;
    total += r.spots.length;
    collected += count;
    const current = r === region;
    return `<button class="postcard" data-region="${r.id}" aria-current="${current}" style="background-image:url('/postcards/${r.id}.webp')"><span>${r.category}</span><strong>${r.name}</strong><small>${r.tag}</small><b>${current ? "所在地区" : `${count} / ${r.spots.length}`}</b></button>`;
  });
  modal(
    "世界旅行",
    `<div class="tripIntro"><span>选择目的地，自动保存当前位置</span><b><i data-lucide="flag"></i>${collected} / ${total}</b></div><div class="destinations">${cards.join("")}</div>`,
    "regions",
  );
  for (const b of panel.querySelectorAll("[data-region]"))
    b.onclick = async () => {
      const next = findRegion(b.dataset.region);
      panel.close();
      if (next === region || traveling) return;
      clearKeys();
      drag = null;
      try {
        await enter(next);
        save();
        toast(`已抵达 · ${region.name}`);
      } catch (error) {
        console.error(error);
        traveling = false;
        $("#loading").hidden = true;
        toast("地区加载失败，请检查网络后重试。");
      }
    };
}
$("#regions").onclick = openRegions;
$("#journal").onclick = $("#progress").onclick = () => openChart(false);
$("#mapButton").onclick = marker.onclick = () => openChart(true);
$("#settings").onclick = () => {
  modal(
    "游戏设置",
    `<label>画面质量<select id="quality"><option value="2">电影 · 体积光与环境遮蔽</option><option value="1">高清 · 体积云与倒影</option><option value="0">流畅 · 全景云与简化水面</option></select></label><label>地区天气<select id="weather"><option value="auto">随时间变化</option><option value="sun">晴朗</option><option value="cloud">阴天</option><option value="rain">${region.id === "snow" ? "降雪" : "降雨"}</option></select></label><label>旅行时间<select id="hour"><option value="">当前时间</option><option value="9.5">清晨</option><option value="13">午后</option><option value="17.8">日落</option><option value="21.5">星夜</option><option value="6.5">破晓</option></select></label><label>步伐起伏<select id="bob"><option value="1">自然</option><option value="0.45">轻微</option><option value="0">关闭</option></select></label><p>W/S 前进后退，A/D 左右转向，镜头自动跟随。拖动环顾，按 H 恢复平视。进入深水自动游泳。M 地图，J 手册，C 拍照。快门会下载 JPG 照片。旅行进度保存在本机浏览器。</p><div style="display:flex;justify-content:space-between"><button class="primary" id="home">返回出发点</button><button id="reset">重新开始旅行</button></div>`,
    "settings",
  );
  $('#bob').value = String(bob);
  $('#bob').onchange = e => { bob = Number(e.target.value); save(); };
  $("#weather").value = weather;
  $("#weather").onchange = (e) => {
    weather = e.target.value;
    save();
  };
  $("#quality").value = quality;
  $("#quality").onchange = (e) => {
    quality = Number(e.target.value);
    resize();
    save();
  };
  $("#hour").onchange = (e) => {
    if (e.target.value) {
      const hour=Number(e.target.value);
      if(hour<hours)day++;
      hours=hour;
    }
    save();
  };
  function home() {
    visitTarget=false;
    pos.x = start.x;
    pos.z = start.z;
    yaw = hero.root.rotation.y = 0;
    eyes.reset();pitch = LEVEL;
    zoom = 6.35;
    vy = air = 0;
    panel.close();
    save();
  }
  $("#home").onclick = home;
  $("#reset").onclick = () => {
    modal(
      "重新开始旅行？",
      '<p>这会清除本机所有地区的印章、委托、旅币和收藏，已下载的照片不受影响。</p><button class="primary" id="confirmReset">确认重新开始</button>',
      "settings",
    );
    $("#confirmReset").onclick = () => {
      journey = {};
      travel=readTravel();
      visited.clear();
      dest = 0;
      day = 1;
      hours = 9.5;
      home();
    };
  };
};
let audio, mixSound;
$("#sound").onclick = async () => {
  try {
    if (!audio) {
      audio = new AudioContext();
      mixSound = soundscape(audio);
      await audio.resume();
    } else if (audio.state === "running") await audio.suspend();
    else await audio.resume();
    const on = audio.state === "running",
      b = $("#sound");
    b.title = on ? "关闭环境音" : "开启环境音";
    b.setAttribute("aria-label", b.title);
    b.innerHTML = `<i data-lucide="volume-${on ? "2" : "x"}"></i>`;
    icons();
  } catch {
    toast("当前浏览器不支持环境音。");
  }
};
let iris=0, focusX=.5, focusY=.5;
function setFocus(x=focusX,y=focusY){
  focusX=x;focusY=y;
  cinema.focus([0,35,72][iris],x,y);
  $('#iris').textContent=['全景深','ƒ / 4','ƒ / 1.8'][iris];
  const reticle=$('#focusPoint');
  reticle.hidden=!iris;
  reticle.style.left=x*100+'%';reticle.style.top=y*100+'%';
}
$('#iris').onclick=()=>{iris=(iris+1)%3;setFocus()};
function togglePhoto(on) {
  photo = on;
  iris=0;setFocus(.5,.5);
  $('#lens').hidden=quality!==2||!!room;
  clearKeys();
  $("#photoHud").hidden = !on;
  $("#hud").hidden = on;
  hero.root.visible = false;
  $('#self').setAttribute('aria-pressed','false');
  if(drive){showVehicle=true;garage.show(true);}
  if (on) hero.shadow.visible = false;
  photoZoom = 1;
  $("#zoom").textContent = "1×";
  $('#self').hidden=!!room;
  $('#self').setAttribute('aria-label',drive?'显示或隐藏载具':'显示或隐藏旅行者');
  if (!on && !drive) zoom = 6.35;
  resize();
}
$("#shoot").onclick = () => togglePhoto(true);
$("#exitPhoto").onclick = () => togglePhoto(false);
$("#self").onclick = () => {
  if(drive)garage.show(showVehicle=!showVehicle);
  else {
    hero.root.visible=!hero.root.visible;
    $('#self').setAttribute('aria-pressed', String(hero.root.visible));
  }
  cameraRig(0);
};
$("#zoom").onclick = () => {
  photoZoom = photoZoom === 1 ? 1.5 : photoZoom === 1.5 ? 2 : 1;
  $("#zoom").textContent = photoZoom + "×";
  resize();
};
function drawView(){
  if(room)renderer.render(room.scene,camera);else cinema.draw();
}
function snap() {
  if(!room)world.update(time, pos, hours, hero.root.visible);
  drawView();
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/jpeg", 0.94);
  link.download = `${region.name}-${Date.now()}.jpg`;
  link.click();
  $("#flash").animate([{ opacity: 1 }, { opacity: 0 }], 350);
}
$("#snap").onclick = snap;
addEventListener("keydown", (e) => {
  if (traveling || panel.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  if (photo) {
    if (e.code === "Escape") togglePhoto(false);
    else if (["KeyC", "Space"].includes(e.code)) snap();
    return;
  }
  if(drive){
    if(['KeyF','Escape','KeyV'].includes(e.code))leaveVehicle();
    else if(e.code==='KeyC')togglePhoto(true);
    else keys.add(e.code);
    return;
  }
  if(e.code==='KeyH'){pitch=LEVEL;return;}
  if(e.code==='KeyV'){openGarage();return;}
  if(e.code==='KeyF'||(e.code==='Escape'&&(room||transit.ride))){interact();return;}
  if(e.code==='KeyR'){rest();return;}
  if(e.code==='KeyB'){$('#wallet').click();return;}
  if((room||transit.ride)&&['KeyG','KeyM','KeyJ','KeyE'].includes(e.code))return;
  keys.add(e.code);
  switch (e.code) {
    case "KeyG":
      openRegions();
      break;
    case "KeyM":
      openChart(true);
      break;
    case "KeyJ":
      openChart(false);
      break;
    case "KeyC":
      togglePhoto(true);
      break;
    case "KeyE":
      stamp();
      break;
    case "Space":
      jump();
      break;
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
let last = performance.now(),
  lastUI = -1,
  lastSave = 0;
function frame(now) {
  if (traveling) return requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 0.06);
  last = now;
  if (!panel.open) {
    time += dt;
    hours += dt / 90;
    if (hours >= 24) {
      hours -= 24;
      day++;
    }
    if (!photo&&!transit.ride) {
      if(drive)driveFrame(dt);else movement(dt);
    }
  } else if (now - lastUI < 140) return requestAnimationFrame(frame);
  if(!room&&!panel.open){
    if(living.update(time,dt,pos))finishTrip();
    if(transit.ride){
      hero.root.rotation.y=transit.ride.heading;
      hero.animate(time,dt,0,false,false,pos.y,region.id!=='snow');
    }
  }
  if (photo || panel.open || transit.ride || drive) {
    eyes.speed(0, dt);
    eyes.advance(dt, 0, false, 0);
  }
  cameraRig(dt);
  if(!room)world.update(time, pos, hours, hero.root.visible);
  const { warm } = daylight(hours);
  climate.update(time, camera, warm, weather, quality, hours, now);
  const icon =
    climate.rain.value > 0.18
      ? region.id==='snow'?'cloud-snow':'cloud-rain'
      : climate.cover.value > 0.45
        ? "cloud"
        : climate.night.value>.58?'moon':"sun";
  if (icon !== weatherIcon) {
    weatherIcon = icon;
    $(".weather svg").outerHTML = `<i data-lucide="${icon}"></i>`;
    icons();
  }
  if (!photo && now - lastUI > 65) {
    hud();
    lastUI = now;
  }
  if (!photo && !panel.open) updateHeading();
  if (now - lastSave > 5000) {
    save();
    lastSave = now;
  }
  mixSound?.(
    pos,
    yaw,
    climate.rain.value,
    photo || panel.open || transit.ride ? 0 : walkingSpeed,
    region,climate.night.value,!!room,photo?null:drive,eyes.stepped,
  );
  drawView();
  requestAnimationFrame(frame);
}
enter(findRegion(data.region)).then(
  () => {
    frame(performance.now());
  },
  (error) => {
    console.error("Failed to load region", error);
    $("#loading small").textContent = "地区加载失败，请刷新页面重试。";
  },
);
