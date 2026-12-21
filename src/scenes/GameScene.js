import Phaser from 'phaser';
import { showPause, showEnd, showPuzzle, renderHud, toast, sound, dismissOverlay } from '../ui/interface.js';
import { gameplay } from '../platform/crazygames.js';
import { shuffled } from '../puzzles/logic.js';
import { nextWaterState, creatureWaterFactor, canCreatureEnter } from '../systems/water.js';
import { Player, createWorkerAnimations } from '../entities/Player.js';
import { buildRoomWallSegments, wallBodyRect, setDoorState } from '../systems/collisionMap.js';
import { WORLD, ROOMS, CONNECTORS, FLOOR_RECTS, ROOM_LINKS, OBSTACLES, LOCKER_BANKS, LOCKER_UNIT, lockerBankFootprint, lockerCellPosition } from '../systems/worldLayout.js';

const zones=[
 ...ROOMS.map(r=>({...r,name:({reception:'Reception',lockers:'Locker room',pool:'Wave pool',slides:'Slide corridor',tunnels:'Maintenance tunnels',pump:'Pump room'})[r.id],state:r.id==='pool'?'DEEP':r.id==='pump'?'DRY':'SHALLOW'})),
 ...CONNECTORS.map(c=>({id:c.id,name:c.name,x:c.x,y:c.y,w:c.w,h:c.h,state:c.id==='locker-link'||c.id==='lower-link'?'DRY':'SHALLOW'}))
];
const zonePriority=[...zones].sort((a,b)=>a.w*a.h-b.w*b.h);
const ROOM_IDS=new Set(ROOMS.map(r=>r.id));
const ROUTE_LINKS=ROOM_LINKS;
const stations=[{x:660,y:905,label:'PUMP 01 · INTAKE',need:'Ceramic seal'},{x:1260,y:1000,label:'PUMP 02 · RETURN',need:'Impeller key'},{x:1515,y:220,label:'PUMP 03 · FLUME',need:'Copper coil'}];
const componentNames=['Ceramic seal','Impeller key','Copper coil'];
const hideSpots=[{x:1460,y:875,label:'Curtain bay'},{x:390,y:220,label:'Reception desk'}];
const valvePoints=[{x:505,y:585,id:'pool',label:'WEST POOL VALVE'},{x:1040,y:950,id:'tunnels',label:'TUNNEL DRAIN'},{x:1460,y:460,id:'slides',label:'FLUME BYPASS'}];
const obstacles=OBSTACLES;
const rectHas=(r,x,y)=>x>=r.x&&y>=r.y&&x<=r.x+r.w&&y<=r.y+r.h;

export default class GameScene extends Phaser.Scene {
 constructor(){super('game');this.mode='menu';this.staticG=null;this.waterG=null;this.entityG=null;this.effectG=null;this.lastHud='';this.noise={x:0,y:0,power:0};this.lastStep=0;this.lastCue=0;this.nightmare=false;}
 preload(){this.load.spritesheet('worker-sheet','/assets/characters/worker-sheet.png',{frameWidth:96,frameHeight:144});this.load.spritesheet('undertow-sheet','/assets/creatures/undertow-sheet.png',{frameWidth:128,frameHeight:80});this.load.image('concrete-floor','/assets/environments/concrete-floor.webp');this.load.image('pool-water','/assets/environments/pool-water.webp');this.load.image('locker-carcass','/assets/props/locker-carcass.svg');this.load.image('locker-door','/assets/props/locker-door.svg');this.load.image('locker-interior','/assets/props/locker-interior.svg');this.load.image('locker-shadow','/assets/props/locker-shadow.svg');this.load.image('pump-art','/assets/props/pump-station-cutout.png');this.load.image('desk-art','/assets/props/reception-desk.svg');this.load.image('bench-art','/assets/props/bench.svg');this.load.image('valve-art','/assets/props/valve-wheel.svg');this.load.image('slide-art','/assets/props/slide-mouth.svg');}
 create(){
  this.zones=zones;this.connectors=CONNECTORS;
  createWorkerAnimations(this);if(!this.anims.exists('undertow-swim'))this.anims.create({key:'undertow-swim',frames:this.anims.generateFrameNumbers('undertow-sheet',{start:0,end:2}),frameRate:6,repeat:-1});this.physics.world.setBounds(0,0,WORLD.w,WORLD.h);if(!this.physics.world.debugGraphic)this.physics.world.createDebugGraphic();this.physics.world.drawDebug=false;this.physics.world.debugGraphic.setVisible(false);this.cameras.main.setBounds(0,0,WORLD.w,WORLD.h);this.cameras.main.setZoom(1);this.cameras.main.setBackgroundColor('#071115');
  this.staticG=this.add.graphics().setDepth(0);this.waterG=this.add.graphics().setDepth(1);this.decorG=this.add.graphics().setDepth(2);this.effectG=this.add.graphics().setDepth(5);this.entityG=this.add.graphics().setDepth(8);
  this.buildPhysicsMap();this.createLockerRoom();this.paintMap();this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,E,F,Q,ESC,F3');this.cameras.main.startFollow({x:230,y:205},true,.08,.08);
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
  this.mapArt?.forEach(o=>o.destroy());this.mapArt=[];const art=(key,x,y,w,h,depth=2)=>{const image=this.add.image(x,y,key).setDisplaySize(w,h).setDepth(depth);this.mapArt.push(image);return image};
  const g=this.staticG;g.fillStyle(0x071115,1);g.fillRect(0,0,WORLD.w,WORLD.h);
  FLOOR_RECTS.forEach((r,i)=>{g.fillStyle(i%2?0x192326:0x1d292b,1);g.fillRect(r.x,r.y,r.w,r.h);const tile=this.add.tileSprite(r.x,r.y,r.w,r.h,'concrete-floor').setOrigin(0).setDepth(.5).setAlpha(.3);this.mapArt.push(tile);g.lineStyle(1,0x354345,.34);for(let x=r.x+18;x<r.x+r.w;x+=52)g.lineBetween(x,r.y+5,x,r.y+r.h-5);for(let y=r.y+18;y<r.y+r.h;y+=52)g.lineBetween(r.x+5,y,r.x+r.w-5,y);g.fillStyle(0x91a5a0,.55);g.fillPoint(r.x+18,r.y+17,2);g.fillPoint(r.x+r.w-18,r.y+r.h-17,2);});
  this.drawRoomSigns(g);this.drawProps(g);art('desk-art',205,178,300,92,2.7);for(const [x,y] of [[660,905],[1260,1000],[1515,220]])art('pump-art',x,y,82,78,3.4);art('valve-art',505,585,48,48,3.5);art('valve-art',1040,950,48,48,3.5);art('valve-art',1460,460,48,48,3.5);art('slide-art',1315,175,76,56,2.8);art('bench-art',790,350,118,40,2.8);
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
  // Peeling reception counter, loungers and filter housings. Lockers are layered world objects created separately.
  g.fillStyle(0x3b4541,1);g.fillRoundedRect(55,160,300,34,5);g.lineStyle(2,0x77847a,.8);g.strokeRoundedRect(55,160,300,34,5);g.fillStyle(0x92988b,.5);g.fillRect(62,166,120,4);
  for(const [x,y,rot] of [[550,180,0],[620,520,0],[960,205,1],[960,500,1]]){g.fillStyle(0x485552,1);g.fillRoundedRect(x,y,110,44,5);g.lineStyle(2,0x8b9890,.7);g.strokeRoundedRect(x,y,110,44,5);g.lineStyle(2,0x202b29,1);g.lineBetween(x+12,y+22,x+98,y+22);g.fillStyle(0xabb9ad,.7);g.fillCircle(x+14,y+12,2);}
  for(const [x,y] of [[550,850],[620,1090],[900,850],[1180,880],[1570,900],[1690,1000]]){g.fillStyle(0x424c48,1);g.fillRect(x,y,70,40);g.lineStyle(2,0x99a394,.75);g.strokeRect(x,y,70,40);g.lineStyle(2,0x63716b,.8);g.lineBetween(x+9,y+8,x+61,y+8);g.fillStyle(0xd3a260,.85);g.fillCircle(x+58,y+30,3);}
  // Slide tube cross sections, rails and old wall lamps.
  for(let x=1285;x<1715;x+=105){g.lineStyle(13,0x31484a,.95);g.strokeCircle(x,175,39);g.lineStyle(5,0x738581,.7);g.strokeCircle(x,175,39);g.lineStyle(1,0xb5c1ad,.35);g.strokeCircle(x,175,29)}
  for(const [x,y] of [[80,95],[365,95],[80,680],[400,660],[520,740],[1030,740],[1735,760],[1735,440],[1145,90],[1145,430]]){g.fillStyle(0x839d83,.8);g.fillCircle(x,y,5);g.fillStyle(0xbad7ab,.25);g.fillCircle(x,y,13)}
 }
 drawWater(){const g=this.waterG;g.clear();const signature=zones.map(z=>z.state).join('|');if(signature!==this.waterSignature){this.waterTiles?.forEach(t=>t.destroy());this.waterTiles=[];this.waterSignature=signature;zones.filter(z=>z.state!=='DRY').forEach(z=>{const tile=this.add.tileSprite(z.x+4,z.y+4,z.w-8,z.h-8,'pool-water').setOrigin(0).setDepth(1.08).setAlpha(z.state==='DEEP'?.25:.15);this.waterTiles.push(tile)})}zones.forEach((z,zi)=>{if(z.state==='DRY')return;const deep=z.state==='DEEP';g.fillStyle(deep?0x0c5262:0x125263,deep?.76:.46);g.fillRect(z.x+4,z.y+4,z.w-8,z.h-8);g.lineStyle(1,deep?0x57b3bb:0x63afb2,deep?.2:.13);for(let y=z.y+25;y<z.y+z.h-16;y+=44){const shift=((y*7+this.waveOffset)%80);for(let x=z.x+18+shift;x<z.x+z.w-20;x+=96){g.beginPath();g.arc(x,y,12,Math.PI*1.08,Math.PI*1.92,false);g.strokePath()}}g.lineStyle(2,0x99d2c3,.28);g.lineBetween(z.x+18,z.y+z.h-16,z.x+z.w-18,z.y+z.h-16);});}
 drawDoor(door){const g=door.visual;g.clear();const horiz=door.w>door.h;if(door.open){g.lineStyle(3,0x9ba58e,.9);if(horiz){g.lineBetween(door.x-door.w/2,door.y-door.h/2,door.x-door.w/2,door.y+door.h/2);g.lineBetween(door.x+door.w/2,door.y-door.h/2,door.x+door.w/2,door.y+door.h/2)}else{g.lineBetween(door.x-door.w/2,door.y-door.h/2,door.x+door.w/2,door.y-door.h/2);g.lineBetween(door.x-door.w/2,door.y+door.h/2,door.x+door.w/2,door.y+door.h/2)}g.fillStyle(0x88aa91,.7);g.fillCircle(door.x,door.y,3)}else{g.fillStyle(0x364343,1);g.fillRect(door.x-door.w/2,door.y-door.h/2,door.w,door.h);g.lineStyle(2,0xc0a36c,1);g.strokeRect(door.x-door.w/2,door.y-door.h/2,door.w,door.h);if(horiz){for(let x=door.x-door.w/2+7;x<door.x+door.w/2;x+=14)g.lineBetween(x,door.y-door.h/2,x,door.y+door.h/2)}else for(let y=door.y-door.h/2+7;y<door.y+door.h/2;y+=14)g.lineBetween(door.x-door.w/2,y,door.x+door.w/2,y)}}
 buildPhysicsMap(){
  this.wallGroup=this.physics.add.staticGroup();this.obstacleGroup=this.physics.add.staticGroup();this.doorGroup=this.physics.add.staticGroup();
  const add=(group,r,label)=>{const shape=this.add.rectangle(r.x+r.w/2,r.y+r.h/2,r.w,r.h,0x66736b,0).setOrigin(.5).setName(label||'collision');this.physics.add.existing(shape,true);group.add(shape);shape.body.debugShowBody=false;return shape};
  this.roomWallSegments=buildRoomWallSegments(ROOMS,CONNECTORS);this.wallArt=this.add.graphics().setDepth(3);
  this.wallArt.lineStyle(8,0x586662,.94);for(const segment of this.roomWallSegments){const r=wallBodyRect(segment,22);add(this.wallGroup,{...r,x:r.x-r.w/2,y:r.y-r.h/2},segment.kind);this.wallArt.lineBetween(segment.axis==='h'?segment.start:segment.line,segment.axis==='h'?segment.line:segment.start,segment.axis==='h'?segment.end:segment.line,segment.axis==='h'?segment.line:segment.end)}
  this.wallArt.lineStyle(2,0xa0a99a,.48);for(const segment of this.roomWallSegments)this.wallArt.lineBetween(segment.axis==='h'?segment.start:segment.line,segment.axis==='h'?segment.line-3:segment.start,segment.axis==='h'?segment.end:segment.line-3,segment.axis==='h'?segment.line-3:segment.end);
  this.obstacleVisual=this.add.graphics().setDepth(2.35);for(const o of obstacles){add(this.obstacleGroup,o,'obstacle');this.obstacleVisual.fillStyle(0x293534,.88);this.obstacleVisual.fillRect(o.x,o.y,o.w,o.h);this.obstacleVisual.lineStyle(2,0x7c887a,.72);this.obstacleVisual.strokeRect(o.x+1,o.y+1,o.w-2,o.h-2);this.obstacleVisual.lineStyle(1,0x11191a,.85);if(o.w>o.h)for(let x=o.x+12;x<o.x+o.w-6;x+=24)this.obstacleVisual.lineBetween(x,o.y+4,x+6,o.y+o.h-4);else for(let y=o.y+12;y<o.y+o.h-6;y+=24)this.obstacleVisual.lineBetween(o.x+4,y,o.x+o.w-4,y+6)}
  this.doors=CONNECTORS.map((c,index)=>{const spec={...c.door,label:c.label,routeAxis:c.axis,connector:c.id,minus:c.from,plus:c.to},obj=add(this.doorGroup,spec,'door');const door={...spec,x:spec.x+spec.w/2,y:spec.y+spec.h/2,body:obj.body,open:true,index,visual:this.add.graphics().setDepth(6)};setDoorState(door,true);this.drawDoor(door);return door});
  this.navigationG=this.add.graphics().setDepth(18).setVisible(false);this.navigationDebug=false;
  this.physics.world.drawDebug=false;this.physics.world.debugGraphic.clear();
 }
 createLockerRoom(){
  this.lockerUnits=[];this.lockerBodies=[];this.lockerHighlight=this.add.graphics().setDepth(17);
  for(const bank of LOCKER_BANKS){
   const footprint=lockerBankFootprint(bank),body=this.add.rectangle(footprint.x+footprint.w/2,footprint.y+footprint.h/2,footprint.w,footprint.h,0x66736b,0).setOrigin(.5).setName(`locker-bank:${bank.id}`);this.physics.add.existing(body,true);body.body.debugShowBody=false;this.obstacleGroup.add(body);this.lockerBodies.push(body);
   for(let i=0;i<bank.count;i++){
    const pos=lockerCellPosition(bank,i),id=`${bank.id}-${i+1}`,depth=this.lockerDepth(pos.y),orientation=bank.orientation;
    const shadow=this.add.image(pos.x+4,pos.y+5,'locker-shadow').setDisplaySize(LOCKER_UNIT.visualWidth+8,LOCKER_UNIT.visualHeight+5).setOrigin(.5).setRotation(orientation).setDepth(depth-.025);
    const carcass=this.add.image(pos.x,pos.y,'locker-carcass').setDisplaySize(LOCKER_UNIT.visualWidth,LOCKER_UNIT.visualHeight).setOrigin(.5).setRotation(orientation).setDepth(depth);
    const interior=this.add.image(pos.x,pos.y+2,'locker-interior').setDisplaySize(42,44).setOrigin(.5).setRotation(orientation).setDepth(depth+.001).setVisible(false);
    const localX=-LOCKER_UNIT.doorWidth/2,localY=1,pivot={x:pos.x+localX*Math.cos(orientation)-localY*Math.sin(orientation),y:pos.y+localX*Math.sin(orientation)+localY*Math.cos(orientation)};
    const doorSprite=this.add.image(pivot.x,pivot.y,'locker-door').setDisplaySize(LOCKER_UNIT.doorWidth,LOCKER_UNIT.doorHeight).setOrigin(.08,.5).setRotation(orientation).setDepth(depth+.003);
    const locker={id,bank:bank.id,index:i,x:pos.x,y:pos.y,orientation,footprint,hideable:bank.hideable===i,shadow,carcass,interior,doorSprite,state:'CLOSED',progress:0,target:0,rattle:0,nextRattle:0,front:{x:-Math.sin(orientation),y:Math.cos(orientation)}};
    this.lockerUnits.push(locker);
   }
  }
 }
 lockerDepth(y){return 10+y*.01}
 lockerAtPlayer(radius=60){if(!this.player)return null;return this.lockerUnits.map(l=>({locker:l,d:Math.hypot(this.player.x-l.x,this.player.y-(l.y+2))})).filter(o=>o.d<radius).sort((a,b)=>a.d-b.d)[0]?.locker||null}
 setLockerDoor(locker,open){locker.target=open?1:0;locker.state=open?'OPENING':'CLOSING';locker.interior.setVisible(open||locker.progress>.05);sound.metalDoor();}
 updateLockerFocus(){
  if(!this.lockerHighlight)return;const locker=this.lockerAtPlayer(62);this.focusedLocker=locker;const g=this.lockerHighlight;g.clear();if(!locker)return;
  const pulse=.38+.18*Math.sin(this.elapsed*5);g.lineStyle(2,0xd8c28a,pulse);g.strokeRoundedRect(locker.x-27,locker.y-27,54,54,4);g.fillStyle(0xd8c28a,.045);g.fillRoundedRect(locker.x-27,locker.y-27,54,54,4);
 }
 updateLockerAnimations(dt){
  if(!this.lockerUnits)return;const p=this.player,c=this.creature;
  for(const l of this.lockerUnits){
   if(l.state==='OPEN'&&!p.hiddenLockerId&&Math.hypot(p.x-l.x,p.y-l.y)>82)this.setLockerDoor(l,false);
   if(c?.state==='CHASING'&&Math.hypot(c.x-l.x,c.y-l.y)<155&&this.elapsed>l.nextRattle){l.rattle=.34;l.nextRattle=this.elapsed+1.35;sound.tone(83,.11,'triangle',.025,-24)}
   if(l.state==='OPENING'||l.state==='CLOSING'){l.progress=Phaser.Math.Clamp(l.progress+(l.target?1:-1)*dt/.32,0,1);if(l.progress===l.target)l.state=l.target?'OPEN':'CLOSED'}
   l.rattle=Math.max(0,l.rattle-dt);const smooth=l.progress*l.progress*(3-2*l.progress),openAngle=l.orientation+Math.PI/2;
   const localX=-LOCKER_UNIT.doorWidth/2,localY=1,pivot={x:l.x+localX*Math.cos(l.orientation)-localY*Math.sin(l.orientation),y:l.y+localX*Math.sin(l.orientation)+localY*Math.cos(l.orientation)};
   l.doorSprite.setPosition(pivot.x,pivot.y).setRotation(l.orientation+(openAngle-l.orientation)*smooth+Math.sin(this.elapsed*68)*l.rattle*.10);l.interior.setVisible(l.progress>.06||Boolean(p.hiddenLockerId===l.id));
   const layer=this.lockerDepth(l.y);l.shadow.setDepth(layer-.025);l.carcass.setDepth(layer);l.interior.setDepth(layer+.001);l.doorSprite.setDepth(layer+.003);
  }
  this.updateLockerFocus();
 }
 interactLocker(locker){
  if(locker.state==='OPEN'){
   if(locker.hideable){const p=this.player;p.hiddenLockerId=locker.id;p.setScale(.34);p.setHidden(true);p.body.enable=false;p.setPosition(locker.x,locker.y+3);p.body.reset(locker.x,locker.y+3);p.setAlpha(.68);toast('HIDDEN IN LOCKER · E TO LEAVE');sound.tone(115,.12,'sine',.04);return}
   this.setLockerDoor(locker,false);toast('LOCKER CLOSED');return;
  }
  if(locker.state==='CLOSED'||locker.state==='CLOSING'){this.setLockerDoor(locker,true);toast('METAL LOCKER CREAKS OPEN');}
 }
 leaveLocker(){
  const p=this.player,locker=this.lockerUnits.find(l=>l.id===p.hiddenLockerId);if(!locker)return;
  const x=locker.x+locker.front.x*48,y=locker.y+locker.front.y*48;p.hiddenLockerId=null;p.setScale(.58);p.body.setSize(52,40);p.setHidden(false);p.body.enable=true;p.setPosition(x,y);p.body.reset(x,y);this.setLockerDoor(locker,false);toast('YOU SLIP BACK INTO THE WATER');
 }
 drawNavigationOverlay(){
  const g=this.navigationG;if(!g)return;g.clear();
  g.fillStyle(0x42e38a,.09);for(const r of FLOOR_RECTS)g.fillRect(r.x,r.y,r.w,r.h);
  g.fillStyle(0x42e38a,.13);for(const r of ROOMS)g.fillRect(r.x,r.y,r.w,r.h);
  g.fillStyle(0x41b7ff,.2);g.lineStyle(2,0x41b7ff,.95);for(const c of CONNECTORS){g.fillRect(c.x,c.y,c.w,c.h);g.strokeRect(c.x,c.y,c.w,c.h)}
  g.fillStyle(0xff4c55,.5);for(const o of this.wallGroup.children.entries)g.fillRect(o.body.x,o.body.y,o.body.width,o.body.height);
  g.fillStyle(0xff9a3d,.48);for(const o of this.obstacleGroup.children.entries)g.fillRect(o.body.x,o.body.y,o.body.width,o.body.height);
  g.fillStyle(0xff4c55,.6);for(const d of this.doors)if(!d.open)g.fillRect(d.body.x,d.body.y,d.body.width,d.body.height);
  g.lineStyle(2,0xd8f4e7,.85);for(const c of CONNECTORS)g.strokeRect(c.x+3,c.y+3,c.w-6,c.h-6);
 }
 resetRun(nightmare){
  this.itemsG?.destroy();this.player?.destroy();this.creature?.destroy();this.nightmare=nightmare;this.mode='menu';const profiles=[{pool:'DEEP',slides:'SHALLOW',tunnels:'SHALLOW'},{pool:'SHALLOW',slides:'DEEP',tunnels:'SHALLOW'},{pool:'DEEP',slides:'SHALLOW',tunnels:'DEEP'},{pool:'SHALLOW',slides:'SHALLOW',tunnels:'DEEP'}];const profile=profiles[Math.floor(Math.random()*profiles.length)];for(const z of zones){if(z.id==='pool')z.state=profile.pool;else if(z.id==='slides')z.state=profile.slides;else if(z.id==='tunnels')z.state=profile.tunnels;else if(z.id==='pump')z.state='DRY';else if(z.id==='pool-link')z.state=profile.pool==='DEEP'?'SHALLOW':profile.pool;else if(z.id==='flume-link')z.state=profile.slides;else if(z.id==='drain-link'||z.id==='pipe-link')z.state=profile.tunnels==='DEEP'?'SHALLOW':profile.tunnels;}this.lockerUnits?.forEach(l=>{l.progress=0;l.target=0;l.state='CLOSED';l.interior.setVisible(false);l.doorSprite.setRotation(l.orientation)});this.player=new Player(this,230,205);this.player.hiddenLockerId=null;this.player.battery=100;this.player.flash=true;this.player.decoys=2;this.player.hits=0;this.creature=this.physics.add.sprite(820,360,'undertow-sheet',1).setDepth(11).setScale(.72).setAlpha(.96);this.creature.setSize(102,46);this.creature.setOffset(13,20);this.creature.setCollideWorldBounds(true);this.creature.setMaxVelocity(240,240);this.creature.setDrag(0,0);this.creature.body.pushable=false;this.creature.state='PATROLLING';this.creature.target=null;this.creature.lastSeen=null;this.creature.timer=0;this.creature.patrol=0;this.creature.phase=Math.random()*6;this.creature.body.debugShowBody=false;this.creature.play('undertow-swim');this.actorColliders?.forEach(c=>c.destroy());this.actorColliders=[this.physics.add.collider(this.player,this.wallGroup),this.physics.add.collider(this.player,this.obstacleGroup),this.physics.add.collider(this.player,this.doorGroup),this.physics.add.collider(this.creature,this.wallGroup),this.physics.add.collider(this.creature,this.obstacleGroup),this.physics.add.collider(this.creature,this.doorGroup)];this.doors?.forEach(d=>{setDoorState(d,true);this.drawDoor(d)});this.startedAt=0;this.elapsed=0;this.repairs=[false,false,false];this.parts=[false,false,false];this.secretsFound=[false,false,false];this.valveCount=0;this.decoys=[];this.noise={x:0,y:0,power:0};this.lastStep=0;this.lastCue=0;this.nextDrip=4+Math.random()*5;this.waveOffset=0;this.cameras.main.startFollow(this.player,true,.08,.08);this.paintMap();this.populateItems();this.drawActors(0);renderHud({playing:false});this.lastHud='';
 }
 populateItems(){
  const componentSpots=shuffled([{x:360,y:285},{x:340,y:570},{x:560,y:360},{x:990,y:340},{x:1340,y:340},{x:620,y:820},{x:950,y:1120},{x:1410,y:1060},{x:1700,y:390},{x:490,y:550}]);this.components=componentSpots.slice(0,3).map((p,i)=>({...p,id:i,got:false}));
  this.secrets=shuffled([{x:365,y:245},{x:340,y:680},{x:1070,y:585},{x:1740,y:370},{x:550,y:1150},{x:1680,y:900}]).slice(0,3).map((p,i)=>({...p,id:i,got:false}));
  this.itemsG=this.add.graphics().setDepth(4);this.drawItems();
 }
 drawItems(){if(!this.itemsG)return;const g=this.itemsG;g.clear();this.components?.forEach((c,i)=>{if(c.got)return;g.fillStyle(0xd8bd7e,.18);g.fillCircle(c.x,c.y,18);g.fillStyle(0xd9ca9c,1);g.fillRoundedRect(c.x-8,c.y-6,16,12,2);g.lineStyle(1,0x6b5838,1);g.strokeRoundedRect(c.x-8,c.y-6,16,12,2);g.lineStyle(2,0x67776d,1);g.lineBetween(c.x-4,c.y-2,c.x+4,c.y-2);});this.secrets?.forEach(s=>{if(s.got)return;g.fillStyle(0x99c3ae,.18);g.fillCircle(s.x,s.y,16);g.fillStyle(0xabc4ae,1);g.fillRect(s.x-6,s.y-8,12,16);g.lineStyle(1,0x273a36,1);g.strokeRect(s.x-6,s.y-8,12,16);g.fillStyle(0x415a4e,1);g.fillRect(s.x-3,s.y-4,6,1);});valvePoints.forEach(v=>{g.fillStyle(0x62b8bd,.18);g.fillCircle(v.x,v.y,19);g.lineStyle(2,0x8bc9bd,.95);g.strokeCircle(v.x,v.y,10);g.lineBetween(v.x-13,v.y,v.x+13,v.y);g.lineBetween(v.x,v.y-13,v.x,v.y+13);g.fillStyle(0xb6d6c2,1);g.fillCircle(v.x,v.y,3)});hideSpots.forEach(h=>{g.fillStyle(0x344642,1);g.fillRoundedRect(h.x-13,h.y-11,26,22,3);g.lineStyle(1,0x9aa88e,.8);g.strokeRoundedRect(h.x-13,h.y-11,26,22,3);g.lineStyle(2,0x859b88,.9);g.lineBetween(h.x-7,h.y-5,h.x+7,h.y+5);g.lineBetween(h.x+7,h.y-5,h.x-7,h.y+5)});stations.forEach((s,i)=>{if(this.repairs?.[i])return;g.lineStyle(2,0xf1c67d,.7);g.strokeCircle(s.x,s.y,19);g.fillStyle(0x27342f,1);g.fillCircle(s.x,s.y,12);g.lineStyle(2,0xb79c65,1);g.lineBetween(s.x-6,s.y,s.x+6,s.y);g.lineBetween(s.x,s.y-6,s.x,s.y+6);});}
 zoneAt(x,y){return zonePriority.find(z=>rectHas(z,x,y))||null;}
 routeZoneAt(x,y){const local=this.zoneAt(x,y);if(!local)return null;const door=this.doors?.find(d=>d.connector===local.id);if(!door)return local;return zones.find(z=>z.id===((door.routeAxis==='x'?x: y)<(door.routeAxis==='x'?door.x:door.y)?door.minus:door.plus))||local;}
 wetDepth(x,y){const z=this.zoneAt(x,y);if(!z)return 'DRY';return z.state}
 noiseAt(x,y,power=1){this.noise={x,y,power};}
 update(_,delta){
  const dt=Math.min(.04,delta/1000);this.waveOffset=(this.waveOffset+dt*8)%80;this.waterRedraw=(this.waterRedraw||0)+dt;
  if(this.mode!=='playing'){if(this.mode==='menu'){this.creature.phase+=dt*.5;this.drawActors(dt)}if(this.waterRedraw>.15){this.waterRedraw=0;this.waterG.clear();this.drawWater()}return;}
  this.elapsed+=dt;this.updateLockerAnimations(dt);if(this.elapsed>=this.nextDrip){this.nextDrip=this.elapsed+6+Math.random()*6;sound.drip()}
  const p=this.player,c=this.creature,k=this.keys;
  const dx=(k.D.isDown||k.RIGHT.isDown?1:0)-(k.A.isDown||k.LEFT.isDown?1:0)+this.mobile.x;
  const dy=(k.S.isDown||k.DOWN.isDown?1:0)-(k.W.isDown||k.UP.isDown?1:0)+this.mobile.y;
  const depth=this.wetDepth(p.x,p.y),movement=p.updateMovement({x:dx,y:dy,sprint:k.SHIFT.isDown||this.mobile.sprint},depth,dt);if(movement.dx||movement.dy)this.lastFacing={x:movement.dx,y:movement.dy};
  if(movement.moving&&this.elapsed-this.lastStep>(depth==='DEEP'?.27:.33)){this.lastStep=this.elapsed;const loud=movement.running?.82:depth==='DEEP'?.72:depth==='SHALLOW'?.42:.12;if(loud>.3)this.noiseAt(p.x,p.y,loud);sound.step(depth!=='DRY',depth==='DEEP')}
  if(k.E.isDown||this.mobile.interact){if(!this.interactHeld){this.interactHeld=true;this.interact()} } else this.interactHeld=false;
  if(Phaser.Input.Keyboard.JustDown(k.F))this.toggleFlash();if(Phaser.Input.Keyboard.JustDown(k.Q))this.throwDecoy();if(Phaser.Input.Keyboard.JustDown(k.F3)){this.navigationDebug=!this.navigationDebug;this.physics.world.drawDebug=this.navigationDebug;this.physics.world.debugGraphic.setVisible(this.navigationDebug);this.player.body.debugShowBody=this.navigationDebug;this.creature.body.debugShowBody=this.navigationDebug;this.wallGroup.children.iterate(o=>o.body.debugShowBody=this.navigationDebug);this.obstacleGroup.children.iterate(o=>o.body.debugShowBody=this.navigationDebug);this.doorGroup.children.iterate(o=>o.body.debugShowBody=this.navigationDebug);this.navigationG.setVisible(this.navigationDebug);if(this.navigationDebug)this.drawNavigationOverlay();toast(`NAVIGATION DEBUG ${this.navigationDebug?'ON':'OFF'} · GREEN WALK · RED WALL · BLUE DOOR · ORANGE OBSTACLE`)}if(Phaser.Input.Keyboard.JustDown(k.ESC))this.pause();
  if(p.battery>0&&p.flash)p.battery=Math.max(0,p.battery-dt*(this.nightmare?1.0:.7));else p.battery=Math.min(100,p.battery+dt*.32);
  this.updateCreature(dt);this.drawActors(dt);if(this.waterRedraw>.15){this.waterRedraw=0;this.waterG.clear();this.drawWater()}this.updateHud();
 }
 toggleFlash(){if(!this.player||this.mode!=='playing')return;this.player.flash=!this.player.flash;sound.tone(this.player.flash?450:240,.08,'triangle',.05);toast(this.player.flash?'BEAM CUTS THE DARK':'FLASHLIGHT OFF')}
 interact(){const p=this.player;if(p.hidden){if(p.hiddenLockerId){this.leaveLocker();return}p.setHidden(false);toast('YOU SLIP BACK INTO THE WATER');sound.tone(250,.08);return}
  const near=(x,y,r=52)=>Math.hypot(p.x-x,p.y-y)<r;const locker=this.lockerAtPlayer(62);if(locker){this.interactLocker(locker);return}
  const door=this.doors?.find(d=>near(d.x,d.y,54));if(door){setDoorState(door,!door.open);this.drawDoor(door);sound.tone(door.open?420:170,.12,'triangle',.05);toast(`${door.label} ${door.open?'OPEN':'CLOSED'}`);return}
  const part=this.components.find(c=>!c.got&&near(c.x,c.y,42));if(part){part.got=true;this.parts[part.id]=true;this.drawItems();sound.ping();toast(`${componentNames[part.id].toUpperCase()} RECOVERED`);return}
  const secret=this.secrets.find(c=>!c.got&&near(c.x,c.y,42));if(secret){secret.got=true;this.secretsFound[secret.id]=true;this.drawItems();sound.ping();toast(`NIGHT LOG ${secret.id+1}/3 — ${['“The deep end moved when the room was empty.”','“No pipe on the plan leads beneath the pool.”','“At closing, something knocks from the drain.”'][secret.id]}`);return}
  const station=stations.findIndex((s,i)=>!this.repairs[i]&&near(s.x,s.y,65));if(station>=0){if(!this.parts[station]){toast(`MISSING COMPONENT: ${componentNames[station].toUpperCase()}`);return}this.openPuzzle(station);return}
  const valve=valvePoints.find(v=>near(v.x,v.y,62));if(valve){const z=zones.find(z=>z.id===valve.id);z.state=nextWaterState(z.state);this.valveCount++;this.paintWaterOnly();this.noiseAt(valve.x,valve.y,.8);sound.pump();sound.waterShift();toast(`${valve.label}: ${z.state}`);return}
  const hide=hideSpots.find(h=>near(h.x,h.y,52));if(hide){p.setHidden(true);toast(`HIDDEN · ${hide.label.toUpperCase()}`);sound.tone(120,.13,'sine',.04);return}
  if(near(1688,1120,74)){if(this.repairs.every(Boolean)){if(this.secretsFound.every(Boolean)&&near(1688,1120,60)){this.finish(true);return}this.finish(true);return}toast(`EXIT LOCKED · ${3-this.repairs.filter(Boolean).length} PUMP STATION${this.repairs.filter(Boolean).length===2?'':'S'} REMAIN`);return}
  toast('NOTHING WITHIN REACH');
 }
 openPuzzle(i){this.mode='puzzle';this.physics.world.pause();showPuzzle(['pipe','pressure','wire'][i],i,()=>{this.repairs[i]=true;this.mode='playing';this.physics.world.resume();gameplay(true);this.drawItems();this.noiseAt(stations[i].x,stations[i].y,1);sound.pump();sound.waterShift();toast(`PUMP ${i+1}/3 RESTORED — WATER SHIFTING`);const wet=zones.filter(z=>z.state!=='DRY');const candidate=wet.find(z=>z.id==='pool')||wet[0];if(candidate)candidate.state=this.repairs.filter(Boolean).length===1?'SHALLOW':this.repairs.filter(Boolean).length===2?'DRY':candidate.state;this.paintWaterOnly()},()=>{dismissOverlay();this.mode='playing';this.physics.world.resume();gameplay(true)});}
 paintWaterOnly(){this.waterG.clear();this.drawWater()}
 throwDecoy(){if(this.mode!=='playing'||this.player.decoys<=0)return;const p=this.player;let x=p.x,y=p.y;if(Math.hypot(this.noise.x-p.x,this.noise.y-p.y)>40){x=this.noise.x;y=this.noise.y}const d={x:x+(this.creature.x>x?85:-85),y:y+35,life:13};this.decoys.push(d);p.decoys--;this.noiseAt(d.x,d.y,1);sound.splash();toast(`FLOATING DECOY AWAY · ${p.decoys} LEFT`)}
 updateCreature(dt){const c=this.creature,p=this.player;c.phase+=dt;const cv=c.body.velocity;if(cv.length()>4)c.setRotation(Math.atan2(cv.y,cv.x)+Math.PI);const cz=this.zoneAt(c.x,c.y);const pz=this.zoneAt(p.x,p.y);const dist=Math.hypot(p.x-c.x,p.y-c.y);const pWet=pz&&pz.state!=='DRY';const cWet=cz&&cz.state!=='DRY';
  this.decoys=this.decoys.filter(d=>{d.life-=dt;if(d.life<=0)return false;if(Math.hypot(c.x-d.x,c.y-d.y)<270){c.target={x:d.x,y:d.y};c.state='INVESTIGATING';c.timer=4}return true});
  if(c.state==='PATROLLING'&&this.noise.power>.25&&Math.hypot(c.x-this.noise.x,c.y-this.noise.y)<(this.noise.power*540)){c.target={x:this.noise.x,y:this.noise.y};c.state='INVESTIGATING';c.timer=5;this.noise.power*=.35;sound.danger()}
  if(!p.hidden&&pWet&&cWet&&dist<(this.nightmare?300:225)){if(c.state!=='CHASING')sound.chase();c.state='CHASING';c.lastSeen={x:p.x,y:p.y};c.timer=4}
  if(c.state==='CHASING'){if(p.hidden||!pWet||!cWet||dist>(this.nightmare?390:300)){c.state='SEARCHING';c.timer=4;c.target=c.lastSeen}else c.lastSeen={x:p.x,y:p.y};}
  if(c.state==='INVESTIGATING'||c.state==='SEARCHING'){c.timer-=dt;if(c.target&&Math.hypot(c.x-c.target.x,c.y-c.target.y)<26){c.state='SEARCHING';c.timer=Math.min(c.timer,2.5)}if(c.timer<=0){c.state='RETREATING';c.timer=2.5;}}
  if(c.state==='RETREATING'){c.timer-=dt;if(c.timer<=0){c.state='PATROLLING';c.target=null}}
  let target=c.target;if(c.state==='CHASING')target=c.lastSeen;if(c.state==='PATROLLING'){if(!target||Math.hypot(c.x-target.x,c.y-target.y)<35){const active=zones.filter(z=>z.state!=='DRY');if(!active.length)return;const z=active[Math.floor(Math.random()*active.length)];c.target={x:z.x+z.w*(.25+Math.random()*.5),y:z.y+z.h*(.25+Math.random()*.5)};target=c.target}}
  if(target){target=this.routeTarget(c.x,c.y,target);const vx=target.x-c.x,vy=target.y-c.y,d=Math.hypot(vx,vy);if(d>5){const cznow=this.zoneAt(c.x,c.y);let speed=c.state==='CHASING'?205:this.nightmare?116:92;speed*=creatureWaterFactor(cznow?.state);const nextZone=this.zoneAt(c.x+vx/d*8,c.y+vy/d*8);if(nextZone&&canCreatureEnter(nextZone.state))c.body.setVelocity(vx/d*speed,vy/d*speed);else c.body.setVelocity(0,0)}else c.body.setVelocity(0,0)}else c.body.setVelocity(0,0);
  if(!p.hidden&&c.state==='CHASING'&&dist<34){p.hits++;if(p.hits>=1)this.finish(false)}
  if(dist<370&&this.elapsed-this.lastCue>(dist<180?1.3:3.3)){this.lastCue=this.elapsed;sound.tone(dist<180?180:270,.12,'sine',dist<180?.045:.018,-50)}
  this.noise.power=Math.max(0,this.noise.power-dt*.22);
 }
 routeTarget(x,y,target){
  const rooms=zones.filter(z=>ROOM_IDS.has(z.id)&&canCreatureEnter(z.state));if(!rooms.length)return {x,y};const roomAt=(px,py)=>this.routeZoneAt(px,py);
  const nearest=(px,py)=>rooms.reduce((best,z)=>{const dx=Math.max(z.x-px,0,px-(z.x+z.w)),dy=Math.max(z.y-py,0,py-(z.y+z.h)),d=dx*dx+dy*dy;return !best||d<best.d?{zone:z,d}:best},null)?.zone;
  let start=roomAt(x,y),goal=roomAt(target.x,target.y);if(!start||!canCreatureEnter(start.state))start=nearest(x,y);if(!goal||!canCreatureEnter(goal.state))goal=nearest(target.x,target.y);if(!start||!goal)return {x,y};if(start.id===goal.id)return target;
  const previous=new Map([[start.id,null]]),queue=[start.id];
  for(let i=0;i<queue.length;i++){const id=queue[i];for(const edge of ROUTE_LINKS){if(edge.a!==id&&edge.b!==id)continue;const nextId=edge.a===id?edge.b:edge.a,next=zones.find(z=>z.id===nextId),link=zones.find(z=>z.id===edge.connector),door=this.doors.find(d=>d.label===edge.door);if(!next||!link||!door||!door.open||!canCreatureEnter(link.state)||!canCreatureEnter(next.state)||previous.has(nextId))continue;previous.set(nextId,{from:id,edge});queue.push(nextId)}}
  if(!previous.has(goal.id))return {x:start.x+start.w/2,y:start.y+start.h/2};
  let hop=goal.id;while(previous.get(hop)?.from!==start.id&&previous.get(hop)?.from!=null)hop=previous.get(hop).from;const first=previous.get(hop);if(first?.edge){const door=this.doors.find(d=>d.label===first.edge.door);return {x:door.x,y:door.y}}return target;
 }
 drawActors(dt){const g=this.entityG,p=this.player,c=this.creature;g.clear();p.setDepth(p.hiddenLockerId?this.lockerDepth(this.lockerUnits.find(l=>l.id===p.hiddenLockerId)?.y||p.y)+.002:10+p.y*.01);if(p.hiddenLockerId)p.setAlpha(.62);c.setDepth(10+c.y*.01);
  // Splash rings left by player movement, with a soft pulse on the threat's last wake.
  if(this.noise.power>.1){const r=18+(1-this.noise.power)*30;g.lineStyle(1,0x8be1d0,.25*this.noise.power);g.strokeCircle(this.noise.x,this.noise.y,r);g.strokeCircle(this.noise.x,this.noise.y,r+12)}
  this.decoys.forEach(d=>{g.lineStyle(1,0x83d0c9,.35);g.strokeCircle(d.x,d.y,8+Math.sin(this.elapsed*4)*3);g.fillStyle(0xb2ca98,1);g.fillCircle(d.x,d.y,4)});
  p.setVisible(true);c.setVisible(true);
  if(!p.hidden&&p.flash&&p.battery>0){const dir=this.lastFacing||{x:1,y:0};g.fillStyle(0xd8e1ba,.035);g.fillTriangle(p.x+dir.x*10-dir.y*12,p.y+dir.y*10+dir.x*12,p.x+dir.x*230-dir.y*78,p.y+dir.y*230+dir.x*78,p.x+dir.x*230+dir.y*78,p.y+dir.y*230-dir.x*78);g.lineStyle(1,0xc9e1bb,.08);g.lineBetween(p.x,p.y-24,p.x+dir.x*210,p.y+dir.y*210)}
  if(c.state==='CHASING'){g.lineStyle(2,0xc17066,.32);g.strokeCircle(c.x,c.y,30);g.strokeCircle(c.x,c.y,39)}
 }
 interactionPrompt(){const p=this.player,near=(o,r=48)=>Math.hypot(p.x-o.x,p.y-o.y)<r;if(p.hidden)return 'E · LEAVE HIDING PLACE';const door=this.doors?.find(d=>Math.hypot(p.x-d.x,p.y-d.y)<54);if(door)return `E · ${door.open?'CLOSE':'OPEN'} ${door.label}`;const locker=this.lockerAtPlayer(62);if(locker)return `E · ${locker.state==='OPEN'?(locker.hideable?'HIDE INSIDE':'CLOSE LOCKER'):'OPEN LOCKER'}${locker.hideable?' · SAFE':''}`;if(this.components?.some(c=>!c.got&&near(c,45)))return 'E · TAKE THE RECOVERED COMPONENT';if(this.secrets?.some(c=>!c.got&&near(c,45)))return 'E · READ NIGHT LOG';const i=stations.findIndex((s,n)=>!this.repairs[n]&&near(s,68));if(i>=0)return this.parts[i]?`E · REPAIR PUMP ${i+1}`:`PUMP ${i+1} · FIND THE ${componentNames[i].toUpperCase()}`;const v=valvePoints.find(o=>near(o,62));if(v)return `E · TURN ${v.label} · CYCLE WATER LEVEL`;const h=hideSpots.find(o=>near(o,52));if(h)return 'E · HIDE HERE';if(near({x:1688,y:1120},78))return this.repairs.every(Boolean)?'E · OPEN EMERGENCY EXIT':'EXIT LOCKED · RESTORE ALL 3 PUMPS';return this.elapsed<28?'WASD MOVE · E INTERACT · F FLASHLIGHT · Q DISTRACT':''}
 updateHud(){const z=this.zoneAt(this.player.x,this.player.y);const done=this.repairs.filter(Boolean).length;let objective=done<3?(!this.parts[done]?`Find the ${componentNames[done].toLowerCase()}`:`Repair pump station ${done+1}`):'Reach the emergency exit · E';if(done>=3&&this.secretsFound.every(Boolean))objective='Reach the emergency exit · all night logs found';let threat=this.creature.state==='CHASING'?'MOVEMENT CLOSE — FIND DRY GROUND':this.creature.state==='INVESTIGATING'?'A DISTURBANCE IS BEING CHECKED':this.creature.state==='SEARCHING'?'IT IS SEARCHING THE LAST RIPPLE':this.creature.state==='RETREATING'?'THE WATER HAS GONE QUIET':'LISTEN — SOMETHING IS MOVING';const state={playing:true,zone:z?.name||'Service corridor',objective,water:z?.state||'DRY',repairs:this.repairs,battery:Math.ceil(this.player.battery),decoys:this.player.decoys,threat,hidden:this.player.hidden,hint:this.interactionPrompt()};renderHud(state)}
 pause(){if(this.mode!=='playing')return;this.mode='paused';this.physics.world.pause();sound.suspend();showPause(()=>{dismissOverlay();this.mode='playing';this.physics.world.resume();sound.resume();gameplay(true)},  ()=>this.begin(this.nightmare),()=>{this.resetRun(false);this.cameras.main.startFollow(this.player,true,.08,.08);this.onMenu?.()})}
 begin(nightmare=false){dismissOverlay();this.resetRun(nightmare);this.physics.world.resume();this.mode='playing';this.startedAt=Date.now();gameplay(true);sound.start();sound.resume();this.updateHud();toast(nightmare?'NIGHTMARE SHIFT — LESS LIGHT, CLOSER WATER':'2:13 AM · POWER FAILURE');sound.electrical();}
 finish(won){if(this.mode!=='playing')return;this.mode=won?'won':'dead';gameplay(false);if(won){sound.metalDoor();sound.escape()}else sound.danger();this.physics.world.pause();showEnd({won,elapsed:this.elapsed,repairs:this.repairs.filter(Boolean).length,secrets:this.secretsFound.filter(Boolean).length,decoys:this.player.decoys,hits:this.player.hits,nightmare:this.nightmare},n=>this.begin(n),()=>{this.resetRun(false);this.onMenu?.()});}
}
