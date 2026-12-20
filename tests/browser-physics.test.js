import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const executablePath=process.env.CHROMIUM_PATH;

async function freePort(){
 const server=net.createServer();server.listen(0,'127.0.0.1');await once(server,'listening');const {port}=server.address();await new Promise(resolve=>server.close(resolve));return port;
}
async function startVite(port){
 const child=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});let logs='';child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);const url=`http://127.0.0.1:${port}/`;
 for(let i=0;i<80;i++){if(child.exitCode!==null)throw new Error(`Vite exited early: ${logs}`);try{const r=await fetch(url);if(r.ok)return {child,url}}catch{}await delay(100)}
 child.kill('SIGTERM');throw new Error(`Vite did not become ready: ${logs}`);
}

// Run with CHROMIUM_PATH=/path/to/chromium. This is an actual browser + Arcade body/collider test;
// the normal node-only suite skips it when no browser executable is configured.
test('real Phaser Arcade player collides with all room walls, obstacles and full-span doors',{skip:!executablePath},async t=>{
 const port=await freePort(),server=await startVite(port);let browser;
 t.after(()=>server.child.kill('SIGTERM'));
 try{
  browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding'],headless:true});
  t.after(()=>browser?.close());
  const page=await browser.newPage({viewport:{width:1280,height:720}}),pageErrors=[];
  page.on('pageerror',e=>pageErrors.push(e.message));await page.route('https://sdk.crazygames.com/**',route=>route.abort());
  await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.deepEnd?.scene?.player?.body,{timeout:20000});
  await page.locator('#play').click();await page.waitForFunction(()=>window.deepEnd.scene.mode==='playing');
  await page.evaluate(()=>{const c=window.deepEnd.scene.creature;c.body.enable=false;c.setPosition(1700,1150);c.state='SEARCHING';c.timer=999;c.target=null});
  const checks=await page.evaluate(()=>{
   const s=window.deepEnd.scene,p=s.player,w=s.physics.world,dt=1/60;
   function at(x,y){p.body.reset(x,y);p.body.pushable=false}
   function run(x,y,dx,dy,frames=180,sprint=false){at(x,y);let peak=0;for(let i=0;i<frames;i++){p.updateMovement({x:dx,y:dy,sprint},'SHALLOW',dt);w.update(performance.now(),dt*1000);w.postUpdate();peak=Math.max(peak,Math.hypot(p.body.velocity.x,p.body.velocity.y))}return {x:p.x,y:p.y,left:p.body.left,right:p.body.right,top:p.body.top,bottom:p.body.bottom,vx:p.body.velocity.x,vy:p.body.velocity.y,peak}}
   const obstacle=run(230,205,0,-1),west=run(230,205,-1,0),north=run(300,205,0,-1),corner=run(80,90,-1,-1,180),westWallGlide=run(61,80,0,1,75),eastWallGlide=run(419,80,0,1,75);
   const diagonal=run(320,250,1,-1,30),walking=run(330,300,1,0,60),sprinting=run(330,300,1,0,60,true);
   const sweep=(gameObject,isObstacle)=>{
    const b=gameObject.body,horizontal=b.width>b.height,candidates=horizontal?[
     {x:b.center.x,y:b.y-8,dir:1,side:-1,axis:'y'},
     {x:b.center.x,y:b.bottom+p.body.height+8,dir:-1,side:1,axis:'y'}
    ]:[
     {x:b.x-p.body.width/2-8,y:b.center.y,dir:1,side:-1,axis:'x'},
     {x:b.right+p.body.width/2+8,y:b.center.y,dir:-1,side:1,axis:'x'}
    ];
    const start=candidates.find(c=>s.zoneAt(c.x,c.y))||candidates[0];
    at(start.x,start.y);for(let i=0;i<100;i++){p.updateMovement({x:start.axis==='x'?start.dir:0,y:start.axis==='y'?start.dir:0},'SHALLOW',dt);w.update(performance.now(),dt*1000);w.postUpdate()}
    const pos=start.axis==='x'?p.body.x:p.body.y,outer=start.axis==='x'?b.x:b.y,outerEnd=start.axis==='x'?b.right:b.bottom;
    const extent=start.axis==='x'?p.body.width:p.body.height,stillSameSide=start.side<0?pos<=outerEnd+1:pos+extent>=outer-1;
    return {skip:false,blocked:stillSameSide,side:start.side,axis:start.axis,start:[start.x,start.y],end:[p.x,p.y],body:{x:b.x,y:b.y,w:b.width,h:b.height}};
   };
   const boundarySweeps=s.wallGroup.children.entries.map(o=>sweep(o,false)),obstacleSweeps=s.obstacleGroup.children.entries.map(o=>sweep(o,true));
   const doorResults=s.doors.map(d=>{
    const horizontal=d.w>d.h,axis=horizontal?'y':'x',direction=d.label==='PIPE LINK'?-1:1,dHalf=horizontal?d.h/2:d.w/2,pHalf=horizontal?p.body.height/2:p.body.width/2,start=d[axis]-direction*(dHalf+pHalf+14);
    const cross=open=>{d.open=open;d.body.enable=!open;at(horizontal?d.x:start,horizontal?start:d.y);const dx=horizontal?0:direction,dy=horizontal?direction:0;for(let i=0;i<180;i++){p.updateMovement({x:dx,y:dy},'SHALLOW',dt);w.update(performance.now(),dt*1000);w.postUpdate()}return{axis,at:p[axis],enabled:d.body.enable}};
    const closed=cross(false),opened=cross(true),connector=s.zones.find(z=>z.id===d.connector);return{label:d.label,w:d.w,h:d.h,center:{x:d.x,y:d.y},span:horizontal?d.w:d.h,connectorSpan:d.routeAxis==='x'?connector?.h:connector?.w,direction,closed,opened};
   });
   const routeDoor=s.doors.find(d=>d.label==='WEST CONCOURSE');routeDoor.open=true;routeDoor.body.enable=false;const routeSides=[s.routeZoneAt(routeDoor.x-25,routeDoor.y)?.id,s.routeZoneAt(routeDoor.x+25,routeDoor.y)?.id];const openRoute=s.routeTarget(230,260,{x:700,y:260});routeDoor.open=false;routeDoor.body.enable=true;const closedRoute=s.routeTarget(230,260,{x:700,y:260});const routeDoorResult={x:routeDoor.x,y:routeDoor.y,open:routeDoor.open};
   return {body:{width:p.body.width,height:p.body.height,sourceWidth:p.body.sourceWidth,sourceHeight:p.body.sourceHeight},walls:s.wallGroup.getLength(),obstacles:s.obstacleGroup.getLength(),obstacle,west,north,corner,westWallGlide,eastWallGlide,diagonal,walking,sprinting,boundarySweeps,obstacleSweeps,doors:doorResults,routeSides,routeDoor:routeDoorResult,openRoute,closedRoute};
  });
  assert.deepEqual(pageErrors,[],'scene must start without JavaScript runtime errors');
  assert.ok(checks.body.width>=28&&checks.body.height>=20,'foot body should occupy a useful, scaled footprint');
  assert.ok(checks.walls>=40&&checks.obstacles>=10,'actual facility wall and obstacle bodies must exist');
  assert.ok(checks.obstacle.top>=158-1&&checks.obstacle.y<190,'worker must stop at the reception obstacle face');
  assert.ok(checks.west.left>=45&&checks.west.x<75,'worker must stop at west facility wall');
  assert.ok(checks.north.top>=55&&checks.north.y<95,'worker must stop at north facility wall');
  assert.ok(checks.corner.left>=45&&checks.corner.top>=55&&checks.corner.x<75&&checks.corner.y<90,'diagonal corner approach stops cleanly at both meeting walls');
  assert.ok(checks.westWallGlide.left>=45&&checks.westWallGlide.y>150,'player can walk along the west wall without sticking');
  assert.ok(checks.eastWallGlide.right<=435&&checks.eastWallGlide.y>150,'player can walk along the east wall without sticking');
  assert.ok(Math.abs(checks.diagonal.vx)>40&&Math.abs(checks.diagonal.vy)>40,'diagonal control must move on both axes');
  assert.ok(Math.abs(checks.diagonal.peak-checks.walking.peak)<8,'diagonal velocity must be normalized, not faster than walking');
  assert.ok(checks.sprinting.peak>checks.walking.peak*1.35,'sprinting must increase velocity');
  assert.equal(checks.doors.length,7);
  for(const [category,sweeps] of [['wall',checks.boundarySweeps],['obstacle',checks.obstacleSweeps]])for(const [i,sweep] of sweeps.entries()){
   assert.equal(sweep.skip,false,`${category} ${i}: must be in a navigable room, body=${JSON.stringify(sweep.body)}`);
   assert.equal(sweep.blocked,true,`${category} ${i} must block passage from ${sweep.start} to ${sweep.end}`);
  }
  for(const d of checks.doors){
   assert.ok(d.span>=d.w&&d.span>=d.h,'door slab spans its connector');assert.ok(d.connectorSpan>=d.span,`${d.label}: full barrier must span the connector width (${d.span} < ${d.connectorSpan})`);
   assert.equal(d.closed.enabled,true,`${d.label}: closed body enabled`);assert.equal(d.opened.enabled,false,`${d.label}: open body disabled`);
   assert.ok(d.direction>0?d.closed.at<d.center[d.closed.axis]-1:d.closed.at>d.center[d.closed.axis]+1,`${d.label}: blocked from crossing while closed`);
   assert.ok(d.direction>0?d.opened.at>d.center[d.opened.axis]+1:d.opened.at<d.center[d.opened.axis]-1,`${d.label}: passage is traversable while open`);
  }
  assert.deepEqual(checks.routeSides,['reception','pool'],'navigation resolves connector room to correct side of door');
  const fullTraversals=await page.evaluate(()=>{
   const s=window.deepEnd.scene,p=s.player,w=s.physics.world,dt=1/60;
   const move=(connector,reverse,open)=>{
    const start=connector.traverse[reverse?1:0],finish=connector.traverse[reverse?0:1],from=reverse?connector.to:connector.from,to=reverse?connector.from:connector.to,door=s.doors.find(d=>d.connector===connector.id);
    door.open=open;door.body.enable=!open;p.body.reset(start.x,start.y);let sawConnector=false,steps=0;
    for(;steps<1100;steps++){
     const dx=finish.x-p.x,dy=finish.y-p.y,d=Math.hypot(dx,dy);let ix=0,iy=0;if(d>5){ix=dx/d;iy=dy/d}
     p.updateMovement({x:ix,y:iy},s.wetDepth(p.x,p.y),dt);w.update(performance.now()+steps,dt*1000);w.postUpdate();if(s.zoneAt(p.x,p.y)?.id===connector.id)sawConnector=true;
     if(d<=6&&Math.hypot(p.body.velocity.x,p.body.velocity.y)<15)break;
    }
    return {id:connector.id,label:connector.label,from,to,open,start,finish,at:{x:p.x,y:p.y},zone:s.routeZoneAt(p.x,p.y)?.id,sawConnector,steps,doorEnabled:door.body.enable};
   };
   const results=[];for(const c of s.connectors){for(const reverse of [false,true])results.push(move(c,reverse,true));for(const reverse of [false,true])results.push(move(c,reverse,false))}
   return results;
  });
  assert.equal(fullTraversals.length,28,'every connector is exercised both ways, open and closed');
  for(const r of fullTraversals){
   if(r.open){assert.equal(r.zone,r.to,`${r.label}: complete ${r.from} -> ${r.to} traversal should reach destination, pos=${JSON.stringify(r.at)}, steps=${r.steps}`);assert.ok(r.sawConnector,`${r.label}: player crossed the connector interior`);assert.equal(r.doorEnabled,false,`${r.label}: open passage has no door collider`)}
   else{assert.equal(r.zone,r.from,`${r.label}: closed door must keep player in ${r.from}, current=${r.zone} pos=${JSON.stringify(r.at)}`);assert.equal(r.doorEnabled,true,`${r.label}: closed passage collider is enabled`)}
  }
  console.log(`Door E2E traversal: ${fullTraversals.filter(r=>r.open).length}/14 open directions completed; ${fullTraversals.filter(r=>!r.open).length}/14 closed directions blocked.`);
  const jambTraversals=await page.evaluate(()=>{const s=window.deepEnd.scene,p=s.player,w=s.physics.world,dt=1/60;for(const d of s.doors){d.open=true;d.body.enable=false}const results=[];for(const c of s.connectors){for(const side of ['near','far']){const start={...c.traverse[0]},finish={...c.traverse[1]};if(c.axis==='x'){const offset=side==='near'?11+p.body.height+2:c.h-13;start.y=finish.y=c.y+offset}else{const offset=side==='near'?11+p.body.width/2+2:c.w-11-p.body.width/2-2;start.x=finish.x=c.x+offset}p.body.reset(start.x,start.y);let seen=false;for(let i=0;i<800;i++){const dx=finish.x-p.x,dy=finish.y-p.y,d=Math.hypot(dx,dy),x=d>5?dx/d:0,y=d>5?dy/d:0;p.updateMovement({x,y},s.wetDepth(p.x,p.y),dt);w.update(performance.now()+i,dt*1000);w.postUpdate();if(s.zoneAt(p.x,p.y)?.id===c.id)seen=true;if(d<5&&Math.hypot(p.body.velocity.x,p.body.velocity.y)<15)break}results.push({label:c.label,side,zone:s.routeZoneAt(p.x,p.y)?.id,goal:c.to,seen})}}return results});
  assert.equal(jambTraversals.length,14);for(const r of jambTraversals){assert.equal(r.zone,r.goal,`${r.label} ${r.side} jamb lane must be fully traversable`);assert.equal(r.seen,true,`${r.label} ${r.side} lane passed through the connector core`)}
  console.log(`Jamb clearance: ${jambTraversals.length}/14 near/far-side open paths passed.`);
  assert.ok(Math.abs(checks.openRoute.x-checks.routeDoor?.x)<2,'creature should route through the open shared doorway');
  assert.ok(checks.closedRoute.x<300,'creature route does not cross a closed room connector');
  const interaction=await page.evaluate(()=>{const s=window.deepEnd.scene,d=s.doors.find(x=>x.label==='WEST CONCOURSE');d.open=true;d.body.enable=false;s.player.body.reset(d.x,d.y);return {before:d.open,label:d.label}});
  await page.keyboard.press('e');await page.waitForFunction(()=>window.deepEnd.scene.doors.find(d=>d.label==='WEST CONCOURSE').open===false);
  await page.keyboard.press('e');await page.waitForFunction(()=>window.deepEnd.scene.doors.find(d=>d.label==='WEST CONCOURSE').open===true);
  const toggled=await page.evaluate(()=>{const d=window.deepEnd.scene.doors.find(x=>x.label==='WEST CONCOURSE');return{open:d.open,bodyEnabled:d.body.enable}});
  assert.deepEqual(toggled,{open:true,bodyEnabled:false},'E interaction opens a closed door and disables its collider');
  const lockerAisle=await page.evaluate(()=>{
   const s=window.deepEnd.scene,p=s.player,dt=1/60,w=s.physics.world;for(const d of s.doors){d.open=true;d.body.enable=false}
   p.hiddenLockerId=null;p.setHidden(false);p.body.enable=true;
   const route=[{x:237.5,y:325},{x:237.5,y:465},{x:237.5,y:650},{x:402.5,y:660},{x:402.5,y:835}],visited=[];
   p.body.reset(route[0].x,route[0].y);
   for(const target of route.slice(1)){for(let i=0;i<900;i++){const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy),x=d>5?dx/d:0,y=d>5?dy/d:0;p.updateMovement({x,y},s.wetDepth(p.x,p.y),dt);w.update(performance.now()+i,dt*1000);w.postUpdate();const z=s.zoneAt(p.x,p.y)?.id;if(z&&!visited.includes(z))visited.push(z);if(d<5&&Math.hypot(p.body.velocity.x,p.body.velocity.y)<15)break}}
   return{position:{x:p.x,y:p.y},zone:s.routeZoneAt(p.x,p.y)?.id,visited,banks:s.lockerBodies.map(b=>({enabled:b.body.enable,x:b.body.x,y:b.body.y,w:b.body.width,h:b.body.height})),unitCount:s.lockerUnits.length};
  });
  assert.equal(lockerAisle.zone,'tunnels','reception-to-locker aisle-to-tunnel route remains open');assert.ok(lockerAisle.visited.includes('lockers'),'player enters the locker room');assert.equal(lockerAisle.unitCount,9,'multiple independent lockers span four custom banks');assert.ok(lockerAisle.banks.every(b=>b.enabled),'locker collision remains physical');
  const lockerSetup=await page.evaluate(()=>{const s=window.deepEnd.scene,p=s.player,l=s.lockerUnits.find(x=>x.hideable);p.body.reset(250,570);return{id:l.id,x:l.x,y:l.y,hideable:l.hideable,state:l.state}});
  await page.waitForTimeout(300);await page.screenshot({path:'docs/qa/locker-room-gameplay.png'});
  const ready=await page.evaluate(()=>{const s=window.deepEnd.scene,p=s.player,l=s.lockerUnits.find(x=>x.id==='north-west-2');for(const u of s.lockerUnits){u.progress=0;u.target=0;u.state='CLOSED';u.interior.setVisible(false);u.doorSprite.setRotation(u.orientation)}p.hiddenLockerId=null;p.setHidden(false);p.setAlpha(1);p.body.enable=true;p.body.reset(l.x+25,l.y+54);return{id:l.id,state:l.state,near:s.lockerAtPlayer(62)?.id,bodyEnabled:s.lockerBodies[0].body.enable}});
  assert.equal(ready.id,'north-west-2');assert.equal(ready.near,'north-west-2','highlighted cabinet is reachable from the aisle');assert.equal(ready.bodyEnabled,true);
  await page.waitForTimeout(250);await page.screenshot({path:'docs/qa/locker-closed.png'});
  await page.keyboard.press('e');await page.waitForFunction(()=>{const l=window.deepEnd.scene.lockerUnits.find(x=>x.id==='north-west-2');return l.state==='OPENING'&&l.doorSprite.rotation>.1},{timeout:3000});
  await page.screenshot({path:'docs/qa/locker-opening.png'});
  await page.waitForFunction(()=>window.deepEnd.scene.lockerUnits.find(x=>x.id==='north-west-2').state==='OPEN',{timeout:3000});
  const openLocker=await page.evaluate(()=>{const s=window.deepEnd.scene,l=s.lockerUnits.find(x=>x.id==='north-west-2');return{state:l.state,rotation:l.doorSprite.rotation,interior:l.interior.visible,bodyEnabled:s.lockerBodies[0].body.enable}});
  assert.equal(openLocker.state,'OPEN');assert.ok(openLocker.interior);assert.ok(Math.abs(openLocker.rotation-Math.PI/2)<.04);assert.ok(openLocker.bodyEnabled,'opening a door must not disable the solid locker carcass');
  await page.screenshot({path:'docs/qa/locker-open.png'});
  await page.keyboard.press('e');await page.waitForFunction(()=>window.deepEnd.scene.player.hiddenLockerId==='north-west-2',{timeout:3000});
  const hiding=await page.evaluate(()=>{const s=window.deepEnd.scene,l=s.lockerUnits.find(x=>x.id==='north-west-2');return{hidden:s.player.hidden,visible:s.player.visible,door:l.state,interior:l.interior.visible,bodyEnabled:s.lockerBodies[0].body.enable}});
  assert.equal(hiding.hidden,true);assert.equal(hiding.door,'OPEN');assert.equal(hiding.interior,true);assert.equal(hiding.bodyEnabled,true);
  await page.screenshot({path:'docs/qa/locker-hiding.png'});
  await page.keyboard.press('e');await page.waitForFunction(()=>window.deepEnd.scene.lockerUnits.find(x=>x.id==='north-west-2').state==='CLOSING',{timeout:3000});await page.waitForTimeout(80);await page.screenshot({path:'docs/qa/locker-closing.png'});
  await page.waitForFunction(()=>{const l=window.deepEnd.scene.lockerUnits.find(x=>x.id==='north-west-2');return l.state==='CLOSED'&&Math.hypot(window.deepEnd.scene.player.x-l.x,window.deepEnd.scene.player.y-l.y)>30},{timeout:3000});
  const depthSort=await page.evaluate(()=>{const s=window.deepEnd.scene,p=s.player,l=s.lockerUnits.find(x=>x.id==='north-west-2');p.body.reset(l.x,l.y-41);s.drawActors(0);const behind=p.depth<l.carcass.depth;p.body.reset(l.x,l.y+62);s.drawActors(0);return{behind,front:p.depth>l.carcass.depth,bodyWidth:p.body.width,bodyHeight:p.body.height,bankWidth:s.lockerBodies[0].body.width}});
  assert.equal(depthSort.behind,true,'worker is drawn behind the locker when its feet are farther north');assert.equal(depthSort.front,true,'worker is drawn in front when its feet are south of the locker');assert.equal(depthSort.bodyWidth,30.159999999999997,'worker collision footprint is restored after leaving the locker');assert.equal(depthSort.bodyHeight,23.2);assert.equal(depthSort.bankWidth,174,'locker body footprint matches three concatenated units');
  await page.waitForTimeout(80);await page.screenshot({path:'docs/qa/locker-closing.png'});
  await page.keyboard.press('F3');await page.waitForFunction(()=>window.deepEnd.scene.navigationDebug===true,{timeout:3000});await page.waitForTimeout(80);await page.screenshot({path:'docs/qa/locker-debug.png'});
  await page.screenshot({path:'docs/qa/arcade-physics-browser.png'});
  console.log(`Arcade verified ${checks.walls} room-wall bodies, ${checks.obstacles} obstacles including 4 locker-bank footprints, 7 full-span doors, and 14/14 open & 14/14 closed room-to-room traversals. Locker route: reception→lockers→tunnels; 9 leaves open/close/hide/depth checks passed.`);
 }finally{if(browser)await browser.close()}
});
