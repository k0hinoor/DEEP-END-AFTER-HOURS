import Phaser from 'phaser';
import { showPause, showEnd, showPuzzle, renderHud, toast, sound, dismissOverlay } from '../ui/interface.js';
import { gameplay } from '../platform/crazygames.js';
import { shuffled } from '../puzzles/logic.js';
import { nextWaterState, playerWaterFactor, creatureWaterFactor, canCreatureEnter } from '../systems/water.js';

const WORLD={w:1840,h:1300};
const floors=[
 {x:35,y:45,w:410,h:330,name:'RECEPTION'}, {x:35,y:410,w:410,h:310,name:'LOCKER ROOM'},
 {x:470,y:45,w:660,h:650,name:'WAVE POOL'}, {x:1180,y:45,w:600,h:410,name:'SLIDE CORRIDOR'},
 {x:465,y:760,w:585,h:470,name:'MAINTENANCE TUNNELS'}, {x:1065,y:760,w:715,h:470,name:'CENTRAL PUMP ROOM'},
 {x:400,y:205,w:100,h:120,name:'POOL CONNECTOR'}, {x:185,y:355,w:105,h:80,name:'LOCKER PASSAGE'},
 {x:1100,y:225,w:115,h:95,name:'FLUME WALK'}, {x:1350,y:430,w:130,h:355,name:'SERVICE HALL'},
 {x:300,y:690,w:205,h:120,name:'LOWER PASSAGE'}, {x:740,y:680,w:120,h:100,name:'DRAIN WALK'},
 {x:1010,y:890,w:100,h:120,name:'PIPE LINK'}
];
const zones=[
 {id:'reception',name:'Reception',x:35,y:45,w:410,h:330,state:'SHALLOW'},
 {id:'lockers',name:'Locker room',x:35,y:410,w:410,h:310,state:'SHALLOW'},
 {id:'pool',name:'Wave pool',x:470,y:45,w:660,h:650,state:'DEEP'},
 {id:'slides',name:'Slide corridor',x:1180,y:45,w:600,h:410,state:'SHALLOW'},
 {id:'tunnels',name:'Maintenance tunnels',x:465,y:760,w:585,h:470,state:'SHALLOW'},
 {id:'pump',name:'Pump room',x:1065,y:760,w:715,h:470,state:'DRY'},
 {id:'pool-link',name:'West concourse',x:400,y:205,w:100,h:120,state:'SHALLOW'},
 {id:'locker-link',name:'Locker passage',x:185,y:355,w:105,h:80,state:'DRY'},
 {id:'flume-link',name:'Flume walk',x:1100,y:225,w:115,h:95,state:'SHALLOW'},
 {id:'slide-link',name:'Service hall',x:1350,y:430,w:130,h:355,state:'SHALLOW'},
 {id:'lower-link',name:'Lower passage',x:300,y:690,w:205,h:120,state:'DRY'},
 {id:'drain-link',name:'Drain walk',x:740,y:680,w:120,h:100,state:'SHALLOW'},
 {id:'pipe-link',name:'Pipe link',x:1010,y:890,w:100,h:120,state:'SHALLOW'}
];
const zonePriority=[...zones].sort((a,b)=>a.w*a.h-b.w*b.h);
const connections={reception:['pool-link','locker-link'],lockers:['locker-link','lower-link'],pool:['pool-link','flume-link','drain-link'],slides:['flume-link','slide-link'],tunnels:['lower-link','drain-link','pipe-link'],pump:['slide-link','pipe-link'], 'pool-link':['reception','pool'], 'locker-link':['reception','lockers'], 'flume-link':['pool','slides'],'slide-link':['slides','pump'],'lower-link':['lockers','tunnels'],'drain-link':['pool','tunnels'],'pipe-link':['tunnels','pump']};
const stations=[{x:660,y:905,label:'PUMP 01 · INTAKE',need:'Ceramic seal'},{x:1260,y:1000,label:'PUMP 02 · RETURN',need:'Impeller key'},{x:1515,y:220,label:'PUMP 03 · FLUME',need:'Copper coil'}];
const componentNames=['Ceramic seal','Impeller key','Copper coil'];
const hideSpots=[{x:90,y:550,label:'Locker alcove'},{x:1460,y:875,label:'Curtain bay'},{x:390,y:220,label:'Reception desk'}];
const valvePoints=[{x:505,y:585,id:'pool',label:'WEST POOL VALVE'},{x:1040,y:950,id:'tunnels',label:'TUNNEL DRAIN'},{x:1460,y:460,id:'slides',label:'FLUME BYPASS'}];
const obstacles=[{x:100,y:120,w:170,h:38},{x:60,y:265,w:140,h:36},{x:85,y:475,w:30,h:180},{x:205,y:475,w:30,h:180},{x:500,y:100,w:210,h:35},{x:860,y:100,w:225,h:35},{x:520,y:620,w:240,h:35},{x:845,y:620,w:240,h:35},{x:1240,y:100,w:36,h:250},{x:1730,y:100,w:28,h:260},{x:1525,y:520,w:70,h:160},{x:510,y:820,w:42,h:210},{x:990,y:800,w:32,h:250},{x:1120,y:820,w:200,h:36},{x:1450,y:815,w:250,h:35},{x:1120,y:1190,w:520,h:24}];
const rectHas=(r,x,y)=>x>=r.x&&y>=r.y&&x<=r.x+r.w&&y<=r.y+r.h;
const collides=(r,x,y,p=12)=>x+p>r.x&&x-p<r.x+r.w&&y+p>r.y&&y-p<r.y+r.h;

export default class GameScene extends Phaser.Scene {
 constructor(){super('game');this.mode='menu';this.staticG=null;this.waterG=null;this.entityG=null;this.effectG=null;this.lastHud='';this.noise={x:0,y:0,power:0};this.lastStep=0;this.lastCue=0;this.nightmare=false;}
 create(){
  this.physics.world.setBounds(0,0,WORLD.w,WORLD.h);this.cameras.main.setBounds(0,0,WORLD.w,WORLD.h);this.cameras.main.setZoom(1);this.cameras.main.setBackgroundColor('#071115');
  this.staticG=this.add.graphics().setDepth(0);this.waterG=this.add.graphics().setDepth(1);this.decorG=this.add.graphics().setDepth(2);this.effectG=this.add.graphics().setDepth(5);this.entityG=this.add.graphics().setDepth(8);
  this.paintMap();this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,E,F,Q,ESC');this.cameras.main.startFollow({x:230,y:205},true,.08,.08);
  this.mobile={x:0,y:0,sprint:false,interact:false};this.pointerControls();this.resetRun(false);
  this.events.on('shutdown',()=>gameplay(false));
 }
 pointerControls(){
  const stick=document.querySelector('#stick'),nub=stick.querySelector('i');let active=false;
  const move=e=>{if(!active)return;const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy),m=Math.min(27,d),a=Math.atan2(dy,dx);nub.style.transform=`translate(${Math.cos(a)*m}px,${Math.sin(a)*m}px)`;this.mobile.x=Math.cos(a)*Math.min(1,d/28);this.mobile.y=Math.sin(a)*Math.min(1,d/28)};
  stick.addEventListener('pointerdown',e=>{active=true;stick.setPointerCapture(e.pointerId);move(e)});stick.addEventListener('pointermove',move);['pointerup','pointercancel'].forEach(t=>stick.addEventListener(t,()=>{active=false;this.mobile.x=this.mobile.y=0;nub.style.transform=''}));
  document.querySelectorAll('[data-action]').forEach(b=>{const action=b.dataset.action;const down=e=>{e.preventDefault();if(action==='sprint')this.mobile.sprint=true;else if(action==='interact')this.mobile.interact=true;else if(action==='flash')this.toggleFlash();else if(action==='throw')this.throwDecoy()};const up=()=>{if(action==='sprint')this.mobile.sprint=false;if(action==='interact')this.mobile.interact=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up)});
 }
 paintMap(){
  const g=this.staticG;g.fillStyle(0x071115,1);g.fillRect(0,0,WORLD.w,WORLD.h);
  floors.forEach((r,i)=>{g.fillStyle(i%2?0x192326:0x1d292b,1);g.fillRect(r.x,r.y,r.w,r.h);g.lineStyle(3,0x52605c,.85);g.strokeRect(r.x+1,r.y+1,r.w-2,r.h-2);g.lineStyle(1,0x354345,.34);for(let x=r.x+18;x<r.x+r.w;x+=52)g.lineBetween(x,r.y+5,x,r.y+r.h-5);for(let y=r.y+18;y<r.y+r.h;y+=52)g.lineBetween(r.x+5,y,r.x+r.w-5,y);g.fillStyle(0x91a5a0,.55);g.fillPoint(r.x+18,r.y+17,2);g.fillPoint(r.x+r.w-18,r.y+r.h-17,2);});
  this.drawRoomSigns(g);this.drawProps(g);
  g.lineStyle(3,0x90aaa1,.8);g.strokeRect(1620,1030,135,160);g.lineStyle(2,0x77a8a1,.55);g.lineBetween(1632,1043,1743,1043);g.fillStyle(0x9cd6c1,1);g.fillCircle(1688,1080,7);g.lineStyle(2,0x718984,.6);g.strokeRect(1640,1088,98,70);
  g.fillStyle(0xd5b981,.9);g.fillCircle(230,205,5);g.fillStyle(0x80918e,.9);g.fillCircle(230,205,2);
  this.drawWater();
  if(!this.mapText){const entries=[['RECEPTION',55,88],['LOCKER ROOM',55,445],['WAVE POOL',500,75],['SLIDE CORRIDOR',1205,75],['MAINTENANCE TUNNELS',485,790],['CENTRAL PUMP ROOM',1085,790],['EMERGENCY EXIT',1625,1012],['PUMP 01',625,872],['PUMP 02',1220,967],['PUMP 03',1475,185]];this.mapText=entries.map(([t,x,y])=>this.add.text(x,y,t,{fontFamily:'monospace',fontSize:'12px',color:'#a9bcb0',letterSpacing:2,backgroundColor:'#0b1516bb',padding:{x:4,y:3}}).setDepth(3));}
 }
 drawRoomSigns(g){const labels=[['RECEPTION',68,82],['LOCKERS',65,444],['WAVE POOL',510,74],['SLIDE TUBES',1220,75],['MAINTENANCE',500,790],['PUMP ROOM',1100,790],['EMERGENCY EXIT',1630,1015]];labels.forEach(([t,x,y])=>{g.fillStyle(0x0a1315,.88);g.fillRect(x-6,y-5,t.length*7+20,24);g.lineStyle(1,0x52706a,.7);g.strokeRect(x-6,y-5,t.length*7+20,24);g.fillStyle(0xaac1b5,.85);g.fillPoint(x,y+7,2);});
  // Caution-striped pool coping and taped-off service areas.
  for(let x=500;x<1100;x+=28){g.lineStyle(2,x%56?0x9d8956:0x36413b,.42);g.lineBetween(x,660,x+14,660)}
 }
 drawProps(g){
  const cabinet=(x,y,w,h)=>{g.fillStyle(0x303b39,1);g.fillRect(x,y,w,h);g.lineStyle(2,0x75827a,.8);g.strokeRect(x,y,w,h);g.lineStyle(1,0x0b1213,.8);g.lineBetween(x+w/2,y+3,x+w/2,y+h-3);g.fillStyle(0x91a098,.8);g.fillCircle(x+w/2-4,y+h/2,1.5);g.fillCircle(x+w/2+4,y+h/2,1.5)};
  // Locker banks, peeling reception counter, loungers and filter housings.
  for(let x=75;x<260;x+=48)cabinet(x,452,41,74);
  for(let x=75;x<260;x+=48)cabinet(x,632,41,58);
  g.fillStyle(0x3b4541,1);g.fillRoundedRect(55,160,300,34,5);g.lineStyle(2,0x77847a,.8);g.strokeRoundedRect(55,160,300,34,5);g.fillStyle(0x92988b,.5);g.fillRect(62,166,120,4);
  for(const [x,y,rot] of [[550,180,0],[620,520,0],[960,205,1],[960,500,1]]){g.fillStyle(0x485552,1);g.fillRoundedRect(x,y,110,44,5);g.lineStyle(2,0x8b9890,.7);g.strokeRoundedRect(x,y,110,44,5);g.lineStyle(2,0x202b29,1);g.lineBetween(x+12,y+22,x+98,y+22);g.fillStyle(0xabb9ad,.7);g.fillCircle(x+14,y+12,2);}
  for(const [x,y] of [[550,850],[620,1090],[900,850],[1180,880],[1570,900],[1690,1000]]){g.fillStyle(0x424c48,1);g.fillRect(x,y,70,40);g.lineStyle(2,0x99a394,.75);g.strokeRect(x,y,70,40);g.lineStyle(2,0x63716b,.8);g.lineBetween(x+9,y+8,x+61,y+8);g.fillStyle(0xd3a260,.85);g.fillCircle(x+58,y+30,3);}
  // Slide tube cross sections, rails and old wall lamps.
  for(let x=1285;x<1715;x+=105){g.lineStyle(13,0x31484a,.95);g.strokeCircle(x,175,39);g.lineStyle(5,0x738581,.7);g.strokeCircle(x,175,39);g.lineStyle(1,0xb5c1ad,.35);g.strokeCircle(x,175,29)}
  for(const [x,y] of [[80,95],[365,95],[80,680],[400,660],[520,740],[1030,740],[1735,760],[1735,440],[1145,90],[1145,430]]){g.fillStyle(0x839d83,.8);g.fillCircle(x,y,5);g.fillStyle(0xbad7ab,.25);g.fillCircle(x,y,13)}
 }
 drawWater(){const g=this.waterG;g.clear();zones.forEach((z,zi)=>{if(z.state==='DRY')return;const deep=z.state==='DEEP';g.fillStyle(deep?0x0c5262:0x125263,deep?.76:.46);g.fillRect(z.x+4,z.y+4,z.w-8,z.h-8);g.lineStyle(1,deep?0x57b3bb:0x63afb2,deep?.2:.13);for(let y=z.y+25;y<z.y+z.h-16;y+=44){const shift=((y*7+this.waveOffset)%80);for(let x=z.x+18+shift;x<z.x+z.w-20;x+=96){g.beginPath();g.arc(x,y,12,Math.PI*1.08,Math.PI*1.92,false);g.strokePath()}}g.lineStyle(2,0x99d2c3,.28);g.lineBetween(z.x+18,z.y+z.h-16,z.x+z.w-18,z.y+z.h-16);});}
 resetRun(nightmare){
  this.itemsG?.destroy();this.nightmare=nightmare;this.mode='menu';const profiles=[{pool:'DEEP',slides:'SHALLOW',tunnels:'SHALLOW'},{pool:'SHALLOW',slides:'DEEP',tunnels:'SHALLOW'},{pool:'DEEP',slides:'SHALLOW',tunnels:'DEEP'},{pool:'SHALLOW',slides:'SHALLOW',tunnels:'DEEP'}];const profile=profiles[Math.floor(Math.random()*profiles.length)];for(const z of zones){if(z.id==='pool')z.state=profile.pool;else if(z.id==='slides')z.state=profile.slides;else if(z.id==='tunnels')z.state=profile.tunnels;else if(z.id==='pump')z.state='DRY';else if(z.id==='pool-link')z.state=profile.pool==='DEEP'?'SHALLOW':profile.pool;else if(z.id==='flume-link')z.state=profile.slides;else if(z.id==='drain-link'||z.id==='pipe-link')z.state=profile.tunnels==='DEEP'?'SHALLOW':profile.tunnels;}this.player={x:230,y:205,speed:155,battery:100,hidden:false,flash:true,decoys:2,hits:0};this.creature={x:820,y:360,state:'PATROLLING',target:null,lastSeen:null,timer:0,patrol:0,phase:Math.random()*6};this.startedAt=0;this.elapsed=0;this.repairs=[false,false,false];this.parts=[false,false,false];this.secretsFound=[false,false,false];this.valveCount=0;this.decoys=[];this.noise={x:0,y:0,power:0};this.lastStep=0;this.lastCue=0;this.nextDrip=4+Math.random()*5;this.waveOffset=0;this.cameras.main.startFollow(this.player,true,.08,.08);this.paintMap();this.populateItems();this.drawActors(0);renderHud({playing:false});this.lastHud='';
 }
 populateItems(){
  const componentSpots=shuffled([{x:360,y:285},{x:340,y:570},{x:560,y:360},{x:990,y:340},{x:1340,y:340},{x:620,y:820},{x:950,y:1120},{x:1410,y:1060},{x:1700,y:390},{x:490,y:550}]);this.components=componentSpots.slice(0,3).map((p,i)=>({...p,id:i,got:false}));
  this.secrets=shuffled([{x:365,y:245},{x:340,y:680},{x:1070,y:585},{x:1740,y:370},{x:550,y:1150},{x:1680,y:900}]).slice(0,3).map((p,i)=>({...p,id:i,got:false}));
  this.itemsG=this.add.graphics().setDepth(4);this.drawItems();
 }
 drawItems(){if(!this.itemsG)return;const g=this.itemsG;g.clear();this.components?.forEach((c,i)=>{if(c.got)return;g.fillStyle(0xd8bd7e,.18);g.fillCircle(c.x,c.y,18);g.fillStyle(0xd9ca9c,1);g.fillRoundedRect(c.x-8,c.y-6,16,12,2);g.lineStyle(1,0x6b5838,1);g.strokeRoundedRect(c.x-8,c.y-6,16,12,2);g.lineStyle(2,0x67776d,1);g.lineBetween(c.x-4,c.y-2,c.x+4,c.y-2);});this.secrets?.forEach(s=>{if(s.got)return;g.fillStyle(0x99c3ae,.18);g.fillCircle(s.x,s.y,16);g.fillStyle(0xabc4ae,1);g.fillRect(s.x-6,s.y-8,12,16);g.lineStyle(1,0x273a36,1);g.strokeRect(s.x-6,s.y-8,12,16);g.fillStyle(0x415a4e,1);g.fillRect(s.x-3,s.y-4,6,1);});valvePoints.forEach(v=>{g.fillStyle(0x62b8bd,.18);g.fillCircle(v.x,v.y,19);g.lineStyle(2,0x8bc9bd,.95);g.strokeCircle(v.x,v.y,10);g.lineBetween(v.x-13,v.y,v.x+13,v.y);g.lineBetween(v.x,v.y-13,v.x,v.y+13);g.fillStyle(0xb6d6c2,1);g.fillCircle(v.x,v.y,3)});hideSpots.forEach(h=>{g.fillStyle(0x344642,1);g.fillRoundedRect(h.x-13,h.y-11,26,22,3);g.lineStyle(1,0x9aa88e,.8);g.strokeRoundedRect(h.x-13,h.y-11,26,22,3);g.lineStyle(2,0x859b88,.9);g.lineBetween(h.x-7,h.y-5,h.x+7,h.y+5);g.lineBetween(h.x+7,h.y-5,h.x-7,h.y+5)});stations.forEach((s,i)=>{if(this.repairs?.[i])return;g.lineStyle(2,0xf1c67d,.7);g.strokeCircle(s.x,s.y,19);g.fillStyle(0x27342f,1);g.fillCircle(s.x,s.y,12);g.lineStyle(2,0xb79c65,1);g.lineBetween(s.x-6,s.y,s.x+6,s.y);g.lineBetween(s.x,s.y-6,s.x,s.y+6);});}
 zoneAt(x,y){return zonePriority.find(z=>rectHas(z,x,y))||null;}
 isFloor(x,y){return floors.some(r=>rectHas(r,x,y));}
 isBlocked(x,y){return obstacles.some(o=>collides(o,x,y,10));}
 wetDepth(x,y){const z=this.zoneAt(x,y);if(!z)return 'DRY';return z.state}
 noiseAt(x,y,power=1){this.noise={x,y,power};}
 update(_,delta){
  const dt=Math.min(.04,delta/1000);this.waveOffset=(this.waveOffset+dt*8)%80;this.waterRedraw=(this.waterRedraw||0)+dt;
  if(this.mode!=='playing'){if(this.mode==='menu'){this.creature.phase+=dt*.5;this.drawActors(dt)}if(this.waterRedraw>.15){this.waterRedraw=0;this.waterG.clear();this.drawWater()}return;}
  this.elapsed+=dt;if(this.elapsed>=this.nextDrip){this.nextDrip=this.elapsed+6+Math.random()*6;sound.drip()}
  const p=this.player,c=this.creature,k=this.keys;
  const dx=(k.D.isDown||k.RIGHT.isDown?1:0)-(k.A.isDown||k.LEFT.isDown?1:0)+this.mobile.x;
  const dy=(k.S.isDown||k.DOWN.isDown?1:0)-(k.W.isDown||k.UP.isDown?1:0)+this.mobile.y;
  let mag=Math.hypot(dx,dy);const nx=mag?dx/mag:0,ny=mag?dy/mag:0;const depth=this.wetDepth(p.x,p.y);const speed=p.speed*playerWaterFactor(depth)*(k.SHIFT.isDown||this.mobile.sprint?1.48:1);
  if(!p.hidden&&mag){this.lastFacing={x:nx,y:ny};const vx=nx*speed*dt,vy=ny*speed*dt;if(this.canMove(p.x+vx,p.y))p.x+=vx;if(this.canMove(p.x,p.y+vy))p.y+=vy;if(this.elapsed-this.lastStep>(depth==='DEEP'?.27:.33)){this.lastStep=this.elapsed;const loud=(k.SHIFT.isDown||this.mobile.sprint)?.82:depth==='DEEP'?.72:depth==='SHALLOW'?.42:.12;if(loud>.3)this.noiseAt(p.x,p.y,loud);sound.step(depth!=='DRY',depth==='DEEP')}}
  if(k.E.isDown||this.mobile.interact){if(!this.interactHeld){this.interactHeld=true;this.interact()} } else this.interactHeld=false;
  if(Phaser.Input.Keyboard.JustDown(k.F))this.toggleFlash();if(Phaser.Input.Keyboard.JustDown(k.Q))this.throwDecoy();if(Phaser.Input.Keyboard.JustDown(k.ESC))this.pause();
  if(p.battery>0&&p.flash)p.battery=Math.max(0,p.battery-dt*(this.nightmare?1.0:.7));else p.battery=Math.min(100,p.battery+dt*.32);
  this.updateCreature(dt);this.drawActors(dt);if(this.waterRedraw>.15){this.waterRedraw=0;this.waterG.clear();this.drawWater()}this.updateHud();
 }
 canMove(x,y){if(x<20||y<20||x>WORLD.w-20||y>WORLD.h-20||!this.isFloor(x,y)||this.isBlocked(x,y))return false;return true}
 toggleFlash(){if(!this.player||this.mode!=='playing')return;this.player.flash=!this.player.flash;sound.tone(this.player.flash?450:240,.08,'triangle',.05);toast(this.player.flash?'BEAM CUTS THE DARK':'FLASHLIGHT OFF')}
 interact(){const p=this.player;if(p.hidden){p.hidden=false;toast('YOU SLIP BACK INTO THE WATER');sound.tone(250,.08);return}
  const near=(x,y,r=52)=>Math.hypot(p.x-x,p.y-y)<r;
  const part=this.components.find(c=>!c.got&&near(c.x,c.y,42));if(part){part.got=true;this.parts[part.id]=true;this.drawItems();sound.ping();toast(`${componentNames[part.id].toUpperCase()} RECOVERED`);return}
  const secret=this.secrets.find(c=>!c.got&&near(c.x,c.y,42));if(secret){secret.got=true;this.secretsFound[secret.id]=true;this.drawItems();sound.ping();toast(`NIGHT LOG ${secret.id+1}/3 — ${['“The deep end moved when the room was empty.”','“No pipe on the plan leads beneath the pool.”','“At closing, something knocks from the drain.”'][secret.id]}`);return}
  const station=stations.findIndex((s,i)=>!this.repairs[i]&&near(s.x,s.y,65));if(station>=0){if(!this.parts[station]){toast(`MISSING COMPONENT: ${componentNames[station].toUpperCase()}`);return}this.openPuzzle(station);return}
  const valve=valvePoints.find(v=>near(v.x,v.y,62));if(valve){const z=zones.find(z=>z.id===valve.id);z.state=nextWaterState(z.state);this.valveCount++;this.paintWaterOnly();this.noiseAt(valve.x,valve.y,.8);sound.pump();sound.waterShift();toast(`${valve.label}: ${z.state}`);return}
  const hide=hideSpots.find(h=>near(h.x,h.y,52));if(hide){p.hidden=true;toast(`HIDDEN · ${hide.label.toUpperCase()}`);sound.tone(120,.13,'sine',.04);return}
  if(near(1688,1120,74)){if(this.repairs.every(Boolean)){if(this.secretsFound.every(Boolean)&&near(1688,1120,60)){this.finish(true);return}this.finish(true);return}toast(`EXIT LOCKED · ${3-this.repairs.filter(Boolean).length} PUMP STATION${this.repairs.filter(Boolean).length===2?'':'S'} REMAIN`);return}
  toast('NOTHING WITHIN REACH');
 }
 openPuzzle(i){this.mode='puzzle';this.physics.world.pause();showPuzzle(['pipe','pressure','wire'][i],i,()=>{this.repairs[i]=true;this.mode='playing';this.physics.world.resume();gameplay(true);this.drawItems();this.noiseAt(stations[i].x,stations[i].y,1);sound.pump();sound.waterShift();toast(`PUMP ${i+1}/3 RESTORED — WATER SHIFTING`);const wet=zones.filter(z=>z.state!=='DRY');const candidate=wet.find(z=>z.id==='pool')||wet[0];if(candidate)candidate.state=this.repairs.filter(Boolean).length===1?'SHALLOW':this.repairs.filter(Boolean).length===2?'DRY':candidate.state;this.paintWaterOnly()},()=>{dismissOverlay();this.mode='playing';this.physics.world.resume();gameplay(true)});}
 paintWaterOnly(){this.waterG.clear();this.drawWater()}
 throwDecoy(){if(this.mode!=='playing'||this.player.decoys<=0)return;const p=this.player;let x=p.x,y=p.y;if(Math.hypot(this.noise.x-p.x,this.noise.y-p.y)>40){x=this.noise.x;y=this.noise.y}const d={x:x+(this.creature.x>x?85:-85),y:y+35,life:13};this.decoys.push(d);p.decoys--;this.noiseAt(d.x,d.y,1);sound.splash();toast(`FLOATING DECOY AWAY · ${p.decoys} LEFT`)}
 updateCreature(dt){const c=this.creature,p=this.player;c.phase+=dt;const cz=this.zoneAt(c.x,c.y);const pz=this.zoneAt(p.x,p.y);const dist=Math.hypot(p.x-c.x,p.y-c.y);const pWet=pz&&pz.state!=='DRY';const cWet=cz&&cz.state!=='DRY';
  this.decoys=this.decoys.filter(d=>{d.life-=dt;if(d.life<=0)return false;if(Math.hypot(c.x-d.x,c.y-d.y)<270){c.target={x:d.x,y:d.y};c.state='INVESTIGATING';c.timer=4}return true});
  if(c.state==='PATROLLING'&&this.noise.power>.25&&Math.hypot(c.x-this.noise.x,c.y-this.noise.y)<(this.noise.power*540)){c.target={x:this.noise.x,y:this.noise.y};c.state='INVESTIGATING';c.timer=5;this.noise.power*=.35;sound.danger()}
  if(!p.hidden&&pWet&&cWet&&dist<(this.nightmare?300:225)){if(c.state!=='CHASING')sound.chase();c.state='CHASING';c.lastSeen={x:p.x,y:p.y};c.timer=4}
  if(c.state==='CHASING'){if(p.hidden||!pWet||!cWet||dist>(this.nightmare?390:300)){c.state='SEARCHING';c.timer=4;c.target=c.lastSeen}else c.lastSeen={x:p.x,y:p.y};}
  if(c.state==='INVESTIGATING'||c.state==='SEARCHING'){c.timer-=dt;if(c.target&&Math.hypot(c.x-c.target.x,c.y-c.target.y)<26){c.state='SEARCHING';c.timer=Math.min(c.timer,2.5)}if(c.timer<=0){c.state='RETREATING';c.timer=2.5;}}
  if(c.state==='RETREATING'){c.timer-=dt;if(c.timer<=0){c.state='PATROLLING';c.target=null}}
  let target=c.target;if(c.state==='CHASING')target=c.lastSeen;if(c.state==='PATROLLING'){if(!target||Math.hypot(c.x-target.x,c.y-target.y)<35){const active=zones.filter(z=>z.state!=='DRY');if(!active.length)return;const z=active[Math.floor(Math.random()*active.length)];c.target={x:z.x+z.w*(.25+Math.random()*.5),y:z.y+z.h*(.25+Math.random()*.5)};target=c.target}}
  if(target){target=this.routeTarget(c.x,c.y,target);
   const vx=target.x-c.x,vy=target.y-c.y,d=Math.hypot(vx,vy);if(d>4){const cznow=this.zoneAt(c.x,c.y);let speed= c.state==='CHASING'?205:this.nightmare?116:92;speed*=creatureWaterFactor(cznow?.state);let tx=c.x+vx/d*speed*dt,ty=c.y+vy/d*speed*dt;const nextZone=this.zoneAt(tx,ty);if(this.isFloor(tx,ty)&&nextZone&&canCreatureEnter(nextZone.state)){c.x=tx;c.y=ty}}}
  if(!p.hidden&&c.state==='CHASING'&&dist<34){p.hits++;if(p.hits>=1)this.finish(false)}
  if(dist<370&&this.elapsed-this.lastCue>(dist<180?1.3:3.3)){this.lastCue=this.elapsed;sound.tone(dist<180?180:270,.12,'sine',dist<180?.045:.018,-50)}
  this.noise.power=Math.max(0,this.noise.power-dt*.22);
 }
 routeTarget(x,y,target){
  const wet=zones.filter(z=>z.state!=='DRY');if(!wet.length)return {x,y};const start=this.zoneAt(x,y);let goal=this.zoneAt(target.x,target.y);if(!goal||goal.state==='DRY'){goal=wet.reduce((best,z)=>{const dx=Math.max(z.x-target.x,0,target.x-(z.x+z.w)),dy=Math.max(z.y-target.y,0,target.y-(z.y+z.h)),d=dx*dx+dy*dy;return !best||d<best.d?{z,d}:best},null)?.z}
  if(!start||start.state==='DRY'){const closest=wet.reduce((best,z)=>{const d=(z.x+z.w/2-x)**2+(z.y+z.h/2-y)**2;return !best||d<best.d?{z,d}:best},null)?.z;return closest?{x:closest.x+closest.w/2,y:closest.y+closest.h/2}:{x,y}}
  if(!goal)return {x,y};if(start.id===goal.id)return target;
  const queue=[start.id],prev=new Map([[start.id,null]]);for(let i=0;i<queue.length;i++){const id=queue[i];for(const next of connections[id]||[]){const z=zones.find(n=>n.id===next);if(!z||z.state==='DRY'||prev.has(next))continue;prev.set(next,id);queue.push(next)}}
  if(!prev.has(goal.id)){const nearest=wet.reduce((best,z)=>{const d=(z.x+z.w/2-x)**2+(z.y+z.h/2-y)**2;return !best||d<best.d?{z,d}:best},null)?.z;return nearest?{x:nearest.x+nearest.w/2,y:nearest.y+nearest.h/2}:{x,y}}
  let hop=goal.id;while(prev.get(hop)!==start.id&&prev.get(hop)!==null)hop=prev.get(hop);if(hop===goal.id)return target;const next=zones.find(z=>z.id===hop);return {x:next.x+next.w/2,y:next.y+next.h/2};
 }
 drawActors(dt){const g=this.entityG,p=this.player,c=this.creature;g.clear();
  // Splash rings left by player movement, with a soft pulse on the threat's last wake.
  if(this.noise.power>.1){const r=18+(1-this.noise.power)*30;g.lineStyle(1,0x8be1d0,.25*this.noise.power);g.strokeCircle(this.noise.x,this.noise.y,r);g.strokeCircle(this.noise.x,this.noise.y,r+12)}
  this.decoys.forEach(d=>{g.lineStyle(1,0x83d0c9,.35);g.strokeCircle(d.x,d.y,8+Math.sin(this.elapsed*4)*3);g.fillStyle(0xb2ca98,1);g.fillCircle(d.x,d.y,4)});
  // Player raincoat silhouette and warm hood highlight.
  if(!p.hidden){g.fillStyle(0x061013,.65);g.fillEllipse(p.x+2,p.y+12,29,14);g.fillStyle(0x253b3b,1);g.fillRoundedRect(p.x-10,p.y-8,20,27,7);g.fillStyle(0x879b79,1);g.fillCircle(p.x,p.y-10,8);g.fillStyle(0xd8ba83,1);g.fillCircle(p.x+2,p.y-10,2.2);g.fillStyle(0x182323,1);g.fillRect(p.x-8,p.y+9,6,7);g.fillRect(p.x+3,p.y+9,6,7);
   if(p.flash&&p.battery>0){const dir=this.lastFacing||{x:1,y:0};g.fillStyle(0xd8e1ba,.035);g.fillTriangle(p.x+dir.x*10-dir.y*12,p.y+dir.y*10+dir.x*12,p.x+dir.x*230-dir.y*78,p.y+dir.y*230+dir.x*78,p.x+dir.x*230+dir.y*78,p.y+dir.y*230-dir.x*78);g.lineStyle(1,0xc9e1bb,.08);g.lineBetween(p.x,p.y,p.x+dir.x*210,p.y+dir.y*210)}
  }
  // Original eel-like silhouette, broad fins, luminous sensory pits. No gore.
  const breathe=1+Math.sin(c.phase*3)*.07;g.fillStyle(0x020809,.35);g.fillEllipse(c.x,c.y+12,58,24);g.fillStyle(0x091b1a,1);g.fillEllipse(c.x,c.y,37*breathe,20);g.fillStyle(0x102b28,1);g.fillEllipse(c.x+6,c.y-3,24,15);g.fillStyle(0x1e3c37,1);g.fillTriangle(c.x-9,c.y-3,c.x-28,c.y-17,c.x-20,c.y+3);g.fillTriangle(c.x-9,c.y+3,c.x-27,c.y+19,c.x-18,c.y-1);g.fillStyle(0x8db59b,.92);g.fillCircle(c.x+10,c.y-4,2.7);g.fillCircle(c.x+10,c.y+4,2.7);g.lineStyle(1,0x4d7563,.8);g.beginPath();g.arc(c.x+8,c.y,12,-.9,.9,false);g.strokePath();
  if(c.state==='CHASING'){g.lineStyle(2,0xc17066,.32);g.strokeCircle(c.x,c.y,30);g.strokeCircle(c.x,c.y,39)}
 }
 interactionPrompt(){const p=this.player,near=(o,r=48)=>Math.hypot(p.x-o.x,p.y-o.y)<r;if(p.hidden)return 'E · LEAVE HIDING PLACE';if(this.components?.some(c=>!c.got&&near(c,45)))return 'E · TAKE THE RECOVERED COMPONENT';if(this.secrets?.some(c=>!c.got&&near(c,45)))return 'E · READ NIGHT LOG';const i=stations.findIndex((s,n)=>!this.repairs[n]&&near(s,68));if(i>=0)return this.parts[i]?`E · REPAIR PUMP ${i+1}`:`PUMP ${i+1} · FIND THE ${componentNames[i].toUpperCase()}`;const v=valvePoints.find(o=>near(o,62));if(v)return `E · TURN ${v.label} · CYCLE WATER LEVEL`;const h=hideSpots.find(o=>near(o,52));if(h)return 'E · HIDE HERE';if(near({x:1688,y:1120},78))return this.repairs.every(Boolean)?'E · OPEN EMERGENCY EXIT':'EXIT LOCKED · RESTORE ALL 3 PUMPS';return this.elapsed<28?'WASD MOVE · E INTERACT · F FLASHLIGHT · Q DISTRACT':''}
 updateHud(){const z=this.zoneAt(this.player.x,this.player.y);const done=this.repairs.filter(Boolean).length;let objective=done<3?(!this.parts[done]?`Find the ${componentNames[done].toLowerCase()}`:`Repair pump station ${done+1}`):'Reach the emergency exit · E';if(done>=3&&this.secretsFound.every(Boolean))objective='Reach the emergency exit · all night logs found';let threat=this.creature.state==='CHASING'?'MOVEMENT CLOSE — FIND DRY GROUND':this.creature.state==='INVESTIGATING'?'A DISTURBANCE IS BEING CHECKED':this.creature.state==='SEARCHING'?'IT IS SEARCHING THE LAST RIPPLE':this.creature.state==='RETREATING'?'THE WATER HAS GONE QUIET':'LISTEN — SOMETHING IS MOVING';const state={playing:true,zone:z?.name||'Service corridor',objective,water:z?.state||'DRY',repairs:this.repairs,battery:Math.ceil(this.player.battery),decoys:this.player.decoys,threat,hidden:this.player.hidden,hint:this.interactionPrompt()};renderHud(state)}
 pause(){if(this.mode!=='playing')return;this.mode='paused';this.physics.world.pause();sound.suspend();showPause(()=>{dismissOverlay();this.mode='playing';this.physics.world.resume();sound.resume();gameplay(true)},  ()=>this.begin(this.nightmare),()=>{this.resetRun(false);this.cameras.main.startFollow(this.player,true,.08,.08);this.onMenu?.()})}
 begin(nightmare=false){dismissOverlay();this.resetRun(nightmare);this.physics.world.resume();this.mode='playing';this.startedAt=Date.now();gameplay(true);sound.start();sound.resume();this.updateHud();toast(nightmare?'NIGHTMARE SHIFT — LESS LIGHT, CLOSER WATER':'2:13 AM · POWER FAILURE');sound.electrical();}
 finish(won){if(this.mode!=='playing')return;this.mode=won?'won':'dead';gameplay(false);if(won){sound.metalDoor();sound.escape()}else sound.danger();this.physics.world.pause();showEnd({won,elapsed:this.elapsed,repairs:this.repairs.filter(Boolean).length,secrets:this.secretsFound.filter(Boolean).length,decoys:this.player.decoys,hits:this.player.hits,nightmare:this.nightmare},n=>this.begin(n),()=>{this.resetRun(false);this.onMenu?.()});}
}
