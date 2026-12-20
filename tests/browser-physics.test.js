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
  const checks=await page.evaluate(()=>{
   const s=window.deepEnd.scene,p=s.player,w=s.physics.world,dt=1/60;
   function at(x,y){p.body.reset(x,y);p.body.pushable=false}
   function run(x,y,dx,dy,frames=180,sprint=false){at(x,y);let peak=0;for(let i=0;i<frames;i++){p.updateMovement({x:dx,y:dy,sprint},'SHALLOW',dt);w.update(performance.now(),dt*1000);w.postUpdate();peak=Math.max(peak,Math.hypot(p.body.velocity.x,p.body.velocity.y))}return {x:p.x,y:p.y,left:p.body.left,right:p.body.right,top:p.body.top,bottom:p.body.bottom,vx:p.body.velocity.x,vy:p.body.velocity.y,peak}}
   const obstacle=run(230,205,0,-1),west=run(230,205,-1,0),north=run(300,205,0,-1);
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
   return {body:{width:p.body.width,height:p.body.height,sourceWidth:p.body.sourceWidth,sourceHeight:p.body.sourceHeight},walls:s.wallGroup.getLength(),obstacles:s.obstacleGroup.getLength(),obstacle,west,north,diagonal,walking,sprinting,boundarySweeps,obstacleSweeps,doors:doorResults,routeSides,routeDoor:routeDoorResult,openRoute,closedRoute};
  });
  assert.deepEqual(pageErrors,[],'scene must start without JavaScript runtime errors');
  assert.ok(checks.body.width>=28&&checks.body.height>=20,'foot body should occupy a useful, scaled footprint');
  assert.ok(checks.walls>=40&&checks.obstacles>=10,'actual facility wall and obstacle bodies must exist');
  assert.ok(checks.obstacle.top>=158-1&&checks.obstacle.y<190,'worker must stop at the reception obstacle face');
  assert.ok(checks.west.left>=45&&checks.west.x<75,'worker must stop at west facility wall');
  assert.ok(checks.north.top>=55&&checks.north.y<95,'worker must stop at north facility wall');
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
  assert.ok(Math.abs(checks.openRoute.x-checks.routeDoor?.x)<2,'creature should route through the open shared doorway');
  assert.ok(checks.closedRoute.x<300,'creature route does not cross a closed room connector');
  const interaction=await page.evaluate(()=>{const s=window.deepEnd.scene,d=s.doors.find(x=>x.label==='WEST CONCOURSE');d.open=true;d.body.enable=false;s.player.body.reset(d.x,d.y);return {before:d.open,label:d.label}});
  await page.keyboard.press('e');await page.waitForFunction(()=>window.deepEnd.scene.doors.find(d=>d.label==='WEST CONCOURSE').open===false);
  await page.keyboard.press('e');await page.waitForFunction(()=>window.deepEnd.scene.doors.find(d=>d.label==='WEST CONCOURSE').open===true);
  const toggled=await page.evaluate(()=>{const d=window.deepEnd.scene.doors.find(x=>x.label==='WEST CONCOURSE');return{open:d.open,bodyEnabled:d.body.enable}});
  assert.deepEqual(toggled,{open:true,bodyEnabled:false},'E interaction opens a closed door and disables its collider');
  await page.screenshot({path:'docs/qa/arcade-physics-browser.png'});
  console.log(`Arcade verified ${checks.walls} wall bodies, ${checks.obstacles} obstacle bodies, ${checks.doors.length} directional door colliders; ${checks.boundarySweeps.length} wall faces and ${checks.obstacleSweeps.length} obstacles blocked, player ${checks.body.width.toFixed(2)}x${checks.body.height.toFixed(2)} px, walking ${checks.walking.peak.toFixed(1)}, sprint ${checks.sprinting.peak.toFixed(1)}, E toggled ${interaction.label}.`);
 }finally{if(browser)await browser.close()}
});
