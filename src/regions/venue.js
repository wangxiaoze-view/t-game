import * as T from 'three';
import {kit,sides,tau} from './kit.js';
import {regionalEntrance} from './doors.js';
import {counter} from '../counter.js';

const styles={
  island:[0xffeac6,0xbf8852,0x146e73,'潮 汐 海 屋','CORAL   /   01'],
  desert:[0xf1b571,0x804428,0x0e6673,'月 泉 香 料 厅','CARDAMOM   ·   CINNAMON'],
  snow:[0x965636,0x764128,0x923829,'红 松 小 栈','NORTH PINE   /   LODGE'],
  town:[0xffe9bd,0x653323,0x204b3f,'听 雨 茶 坊','青 瓷   ·   春 茶'],
  city:[0x55626a,0xaf7346,0x172f3b,'ATLAS  COFFEE','HAND BREW   /   08 — 20'],
};
function board(style){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#'+style[2].toString(16).padStart(6,'0');ctx.fillRect(0,0,1024,256);
  ctx.lineWidth=4;ctx.strokeStyle='#d6b579';ctx.strokeRect(16,16,992,224);
  ctx.textAlign='center';ctx.fillStyle='#ffe7b4';ctx.font='bold 91px "Songti SC",serif';ctx.fillText(style[3],512,133);
  ctx.font='32px sans-serif';ctx.fillText(style[4],512,199);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}

// Local first-person room. The window is a framed regional photograph; all
// furnishings have actual depth and share the outdoor GLB library for this visit.
export function venueRoom(region,assets,library,surfaces){
  const id=region.id,style=styles[id], [wall,wood,accent]=style;
  const lodge=id==='snow'||id==='island',city=id==='city',town=id==='town',souk=id==='desert';
  const scene=new T.Scene(),k=kit(true),{box,ball,beam,post,sheet}=k;
  const dark=city?0x1a2227:0x492b21,brass=0xe1b572,ivory=0xffebc8;
  const blocks=[],batches=new Map();
  const block=(x,z,w,d)=>blocks.push({x,z,w:w/2+.24,d:d/2+.24});
  const prop=(name,x,y,z,scale=1,yaw=0)=>{
    if(!batches.has(name))batches.set(name,[]);
    batches.get(name).push({x,y,z,scale,yaw});
  };
  const picture=new T.TextureLoader().load(`/postcards/${id}.webp`);picture.colorSpace=T.SRGBColorSpace;
  const label=board(style);
  const standard=(map=null,roughness=.83)=>new T.MeshStandardMaterial({map,vertexColors:true,roughness,side:T.DoubleSide});
  const mat={wood:standard(assets.wood),paint:standard(),fabric:standard(assets.canvas),plaster:standard(),metal:standard(null,.32),
    glow:new T.MeshBasicMaterial({vertexColors:true}),picture:new T.MeshBasicMaterial({map:picture,side:T.DoubleSide}),sign:standard(label)};
  mat.plaster.normalMap=surfaces.lime.normalMap;
  mat.metal.metalness=.32;
  for(let i=0;i<24;i++)box(0,-.065,-3.45+i*.3,8.44,.13,.297,i%3?0xffd9ac:0xe7bd8d,'wood');
  box(0,3.57,0,8.6,.2,7.4,city?dark:wood,'wood');
  for(const s of sides){
    box(4.28*s,1.75,0,.18,3.51,7.4,wall,id==='snow'?'wood':'plaster');
    box(0,1.75,s*3.68,8.6,3.51,.18,wall,id==='snow'?'wood':'plaster');
    box(0,.37,s*3.54,8.46,.73,.1,wood,'wood');
    box(s*4.14,.37,0,.1,.73,7.15,wood,'wood');
    for(let j=-2;j<=2;j++){
      box(s*4.04,1.74,j*1.59,.18,3.48,.21,dark,'wood');
      if(s===1)box(0,3.34,j*1.59,8.27,.23,.2,dark,'wood');
    }
    box(s*.66,1.34,3.46,.14,2.69,.2,dark,'wood');
    for(let j=0;j<4;j++)box(s*(.08+j*.15),1.3,3.47,.146,2.59,.13,wood,'wood');
    box(s*.085,1.23,3.36,.035,.36,.079,brass,'metal');
  }
  // Picture window, sill and reveals. The wall sign sits above the opening.
  const pane=(x,y,z,w,h,key)=>sheet([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],0xffffff,key);
  pane(0,1.71,-3.56,4.32,1.98,'picture');
  pane(0,3.026,-3.37,2.26,.565,'sign');
  for(const s of sides){
    box(0,1.71+s*1.02,-3.41,4.6,.108,.36,dark,'wood');
    box(2.19*s,1.71,-3.42,.13,2.04,.32,dark,'wood');
    box(s*1.38,1.71,-3.43,.051,1.97,.09,city?dark:wood,'wood');
    if(!city)for(let i=0;i<7;i++)box(s*(2.12+.062*i),1.77,-3.195+.057*Math.sin(i*2),.086,2.47,.13,i%2?accent:wood,'fabric');
    if(town)for(let j=0;j<6;j++)box(s*(1.48+j*.12),1.71,-3.36,.024,1.98,.05,dark,'wood');
  }
  if(town||souk)for(let i=0;i<3;i++)box(0,1.39+i*.39,-3.36,4.34,.045,.046,dark,'wood');
  if(souk){
    for(let j=0;j<20;j++){
      const a=j*Math.PI/20,b=(j+1)*Math.PI/20;
      const pt=(t,r)=>[r*Math.cos(t),1.42+r*.58*Math.sin(t),-3.27];
      sheet(pt(a,2.1),pt(a,2.33),pt(b,2.33),pt(b,2.1),j%2?accent:brass,'metal');
    }
    sheet([-1.3,.012,2.65],[1.3,.012,2.65],[1.3,.012,-2.55],[-1.3,.012,-2.55],0xffffff,'kilim');
  }else if(!city){
    for(let j=0;j<4;j++)box(-.24,.008+.003*j,0,3.52-j*.135,.009,4.68-j*.16,[dark,ivory,wood,accent][j],'fabric');
    for(let j=-5;j<=5;j++)for(const s of sides) box(-.24+1.42*s,.025,j*.366,.128,.008,.128,brass,'fabric',0,.785);
  }
  const lampLights=[];
  for(const s of sides){
    const x=s*2.47;
    post(x,3,0,.015,.87,dark);
    if(town||souk){
      ball(x,2.48,0,.31,.41,.31,town?0xff6333:0xffbd5e,false,'glow');
      for(let j=-3;j<=3;j++)post(x,2.48+j*.1,0,.318*Math.sqrt(1-(j*.24)**2),.018,dark,1,18,'metal');
      post(x,1.99,0,.039,.22,brass);
    }else{
      post(x,2.62,0,.38,.37,city?dark:wood,.39,24,'wood');
      post(x,2.422,0,.359,.034,ivory,1,24,'glow');
    }
    const lamp=new T.PointLight(0xffc780,7,8);lamp.position.set(x,2.23,0);scene.add(lamp);lampLights.push(lamp);
  }
  // Side-wall merchant shelves and inset brass rails.
  block(-3.71,.05,.86,4.42);
  for(const s of sides)box(-3.71,1.35,.05+s*2.17,.81,2.7,.095,wood,'wood');
  for(let j=0;j<4;j++){
    const y=.39+.71*j;
    box(-3.71,y,.05,.81,.089,4.4,wood,'wood');box(-3.292,y,.05,.029,.037,4.39,brass,'metal');
    if(j===3)continue;
    for(let i=0;i<7;i++){
      const z=-1.72+i*.59,base=y+.045;
      if(souk)prop(['brass_pot_01','ceramic_vase_01','ceramic_pot'][(i+j)%3],-3.64,base,z,.8+.16*((i+j)%3),Math.PI/2);
      else if(town&&i%2===0)prop('ceramic_vase_01',-3.64,base,z,1+.17*(j%2));
      else if(city||town){
        post(-3.58,base+.195,z,.138,.383,i%2?accent:0x835034,1,16,'metal');
        post(-3.58,base+.385,z,.146,.035,brass,1,16,'metal');
        box(-3.44,base+.19,z,.01,.151,.148,ivory);
      }else for(let b=0;b<4;b++){
        const h=.27+.15*Math.abs(Math.sin(i+j+b));
        box(-3.57,base+h/2,z+b*.123-.18,.32,h,.118,[accent,wood,dark,0xe0bb87][(i+b+j)%4],'fabric');
        box(-3.405,base+.071,z+b*.123-.18,.015,.021,.101,brass);
      }
    }
  }
  // Distinct local joinery, with recessed panels and trim around the window.
  if(souk){
    for(const s of sides)for(let j=0;j<8;j++){
      const x=s*3.18,y=.53+j*.34;
      box(x,y,-3.44,.95,.327,.108,accent,'metal');
      for(const a of [-1,0,1])box(x+a*.286,y,-3.361,.17,.17,.051,j%2?ivory:brass,'glaze',0,0,.785);
    }
    for(const s of sides)for(let i=0;i<4;i++)post(s*2.28,.5+i*.64,-3.09,.124,.638,wood,1,16,'wood');
  }else if(town){
    for(const s of sides){
      box(s*3.14,1.88,-3.43,.63,2.19,.053,accent,'fabric');
      for(const y of [.79,2.96])box(s*3.14,y,-3.38,.85,.072,.092,brass,'wood');
      for(let j=0;j<7;j++)beam([s*3.14,1.11,-3.37],[s*3.14+.24*Math.sin(j*2.3),1.41+.2*j,-3.37],.012,brass);
      for(let j=0;j<5;j++)ball(s*3.14+.184*Math.sin(j*2.3),1.43+.213*j,-3.35,.055,.048,.029,ivory);
    }
  }else if(city){
    for(let j=-4;j<=4;j++)box(0,3.22,j*.73,8.3,.12,.09,wood,'wood');
    for(let j=-2;j<=2;j++)box(j*1.42,3.14,0,.04,.026,6.7,0xffe4af,'glow');
    for(const s of sides)for(let i=0;i<12;i++)box(s*(2.4+i*.147),1.81,-3.49,.084,3.38,.11,wood,'wood');
    for(let i=0;i<4;i++){
      const x=2.183,z=-1.885+i*.34;
      box(x,1.674,z,.064,.108,.16,0x1e2426);ball(x-.038,1.679,z,.022,.033,.034,i===0?0xff5845:0x96ddbe,false,'glow');
    }
  }else if(id==='island'){
    for(const s of sides){
      const x=s*3.09;
      for(let j=0;j<32;j++){
        const p=n=>[x+.39*Math.sin(n*tau/32),2+.39*Math.cos(n*tau/32),-3.32];
        beam(p(j),p(j+1),.104,j%8<2?ivory:0xd4582d,false,'fabric');
      }
      for(let j=0;j<5;j++)box(s*1.08,2.67-j*.056,-3.14,2.16,.026,.118,wood,'wood',.46);
    }
    prop('wooden_lantern_01',-.4,.936,-1.78,.92);
  }
  const flames=[],fire=new T.PointLight(0xff6a22,0,4);
  counter(k,block,wood,accent);
  let simpleBed;
  if(lodge){
    block(2.81,.62,1.27,.32);
    block(2.76,-1.39,2.09,3.51);
    const bed=kit(true);
    bed.box(2.76,.26,-1.39,2.09,.52,3.51,wood,'wood');bed.box(2.76,.61,-1.39,2.05,.23,3.48,0xfffaed,'fabric');
    bed.box(2.76,.77,-.89,2.11,.19,2.5,accent,'fabric');bed.box(2.76,.9,-1.99,2.12,.078,.31,ivory,'fabric');
    for(const s of sides)bed.ball(2.76+s*.5,.855,-2.58,.48,.179,.32,ivory,false,'fabric');
    simpleBed=bed.finish(mat);scene.add(simpleBed);
    if(id==='snow'){
      block(-2.8,-2.97,1.85,1.02);
      box(-2.85,1.64,-3.1,1.68,3.28,.82,0x52423a,'stone');
      box(-2.85,.64,-2.62,1.29,1.1,.18,0x241c18);box(-2.85,1.3,-2.9,1.82,.17,1.18,dark,'wood');
      for(let i=0;i<5;i++)beam([-3.42,.19+i*.045,-2.41-.15*(i%2)],[-2.29,.23+(i%2)*.14,-2.46],.083,dark,false,'wood');
      for(let i=0;i<11;i++){
        const geo=new T.ConeGeometry(.087,1,6,1);geo.translate(0,.5,0);
        const flame=new T.Mesh(geo,new T.MeshBasicMaterial({color:i%2?0xf85512:0xffbe48,transparent:true,opacity:.73,depthWrite:false,blending:T.AdditiveBlending}));
        flame.position.set(-3.34+i*.1,.29,-2.46+.081*Math.cos(i*3));flames.push(flame);scene.add(flame);
      }
      for(const s of sides)for(let j=0;j<5;j++)box(-2.85+s*.725,.135+j*.248,-2.51,.203,.237,.211,0x806459,'stone');
      for(let j=0;j<9;j++)box(-2.85,1.48+j*.2,-2.61,1.63,.195,.194,0x907768,'stone');
      fire.position.set(-2.8,.68,-2.11);scene.add(fire);
      prop('painted_wooden_bench',-1.18,0,-1.54,1.17,-.7);block(-1.18,-1.54,1.38,.75);
    }else{
      prop('outdoor_table_chair_set_01',-.4,.03,-1.78,1.25,Math.PI/2);block(-.4,-1.78,2.24,.99);
      for(const x of [-2.84,3.26]){prop('ceramic_pot',x,0,2.27,1.64);prop('fern_02',x,.52,2.27,2.33);block(x,2.27,.94,.82);}
    }
  }else if(town){
    for(const [x,z] of [[-.38,-1.41],[2.81,.44]]){
      prop('chinese_tea_table',x,.032,z,1.42);prop('tea_set_01',x,.741,z,1.16);block(x,z,1.2,1.2);
      for(const s of sides){prop('chinese_armchair',x+s*1.02,.026,z,.74,-s*Math.PI/2);block(x+s*1.02,z,.66,.64);}
    }
  }else{
    block(2.61,-.31,1.27,4.84);
    box(2.61,.49,-.31,1.12,.98,4.68,accent,'wood');box(2.61,1.029,-.31,1.27,.106,4.84,wood,'wood');
    for(let i=0;i<24;i++)box(2.031,.51,i*.19-2.49,.054,.916,.058,wood,'wood');
    if(souk)for(let i=0;i<6;i++){
      const z=-2.23+i*.778;
      prop(i%2?'wicker_basket_02':'ceramic_pot',2.85,1.084,z,1.06,Math.PI/2);
      post(2.27,1.15,z,.116,.139,brass,1.43,18,'metal');post(2.27,1.29,z,.16,.16,[0xe6851d,0xbe401a,0x7c8b39][i%3],.14,18,'fabric');
    }else{
      box(2.61,1.42,-1.37,.82,.66,1.42,0x596366,'metal');box(2.17,1.41,-1.37,.11,.37,1.18,dark);
      for(const z of [-1.73,-1.37,-1.01]){post(2.09,1.47,z,.061,.14,brass,1,14,'metal');post(2.09,1.16,z,.092,.15,ivory,1.16,16);}
      for(let i=0;i<4;i++)post(2.32,1.19,.08+i*.37,.106,.219,ivory,1.14,18);
      prop('outdoor_table_chair_set_01',-1.16,0,-1.87,1.19,Math.PI/2);block(-1.16,-1.87,2.18,.92);
      prop('planter_box_01',-2.18,0,2.49,1.73);prop('fern_02',-2.18,.68,2.49,2.27);block(-2.18,2.49,1.6,.79);
    }
  }
  // Bake soft contact under the actual furniture, avoiding per-lamp shadow maps.
  const mask=document.createElement('canvas');mask.width=mask.height=512;
  const ctx=mask.getContext('2d');ctx.filter='blur(10px)';ctx.fillStyle='rgba(17,8,3,.55)';
  for(const b of blocks)ctx.fillRect(256+(b.x-b.w+.21)*61,256+(b.z-b.d+.21)*71,(b.w-.21)*122,(b.d-.21)*142);
  ctx.lineWidth=28;ctx.strokeStyle='rgba(18,7,2,.8)';ctx.strokeRect(0,0,512,512);
  const shade=new T.CanvasTexture(mask);mat.shadow=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
  sheet([-4.2,.04,3.6],[4.2,.04,3.6],[4.2,.04,-3.6],[-4.2,.04,-3.6],0xffffff,'shadow');
  const fill=new T.HemisphereLight(city?0xe2f0ff:0xfff6eb,0xb68063,1.53);
  const sun=new T.DirectionalLight(id==='snow'?0xcbe6ff:0xffecce,1.1);sun.position.set(-1.1,2.5,-4);scene.add(sun);
  const group=k.finish({...surfaces,...mat});library.attach(group,batches,surfaces,false);scene.add(group,fill);
  const position=new T.Vector3();
  function move(x,z){
    x=T.MathUtils.clamp(x,-3.75,3.75);z=T.MathUtils.clamp(z,-3.12,3.12);
    for(const b of blocks){const dx=x-b.x,dz=z-b.z,ox=b.w-Math.abs(dx),oz=b.d-Math.abs(dz);
      if(ox>0&&oz>0){if(ox<oz)x+=dx<0?-ox:ox;else z+=dz<0?-oz:oz;}}
    position.set(T.MathUtils.clamp(x,-3.75,3.75),1.61,T.MathUtils.clamp(z,-3.12,3.12));
  }
  function update(camera,yaw,pitch,t,night){
    camera.position.copy(position);camera.rotation.set(-pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
    fill.intensity=1.15-night*.63;sun.intensity=1.11*(1-night);mat.picture.color.setScalar(1-.91*night);
    for(const l of lampLights)l.intensity=6.8+night*3.7;
    fire.intensity=4+.67*Math.sin(t*14)+.38*Math.sin(t*8);
    flames.forEach((f,i)=>{f.scale.y=.36+.17*Math.sin(5*t+i*1.77)+.11*Math.cos(t*12+i);f.rotation.z=.19*Math.sin(t*6+i);});
  }
  function dispose(){simpleBed?.traverse(o=>o.geometry?.dispose());group.traverse(o=>{if(o.isInstancedMesh)o.dispose();else o.geometry?.dispose();});for(const m of Object.values(mat))m.dispose();picture.dispose();label.dispose();shade.dispose();flames.forEach(f=>{f.geometry.dispose();f.material.dispose();});}
  return {scene,position,move,update,lodge,dispose,simpleBed,name:regionalEntrance(region).name};
}
