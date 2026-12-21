import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBoundarySegments, buildRoomWallSegments, floorContains, rectanglesOverlap, setDoorState, wallBodyRect } from '../src/systems/collisionMap.js';
import { CONNECTORS, LOCKER_BANKS, LOCKER_UNIT, OBSTACLES, ROOMS, lockerBankFootprint } from '../src/systems/worldLayout.js';

test('room union shares no internal walls and keeps its exposed perimeter',()=>{
 const rooms=[{x:0,y:0,w:100,h:100},{x:100,y:25,w:50,h:50}];
 const edges=buildBoundarySegments(rooms);
 assert.equal(edges.length,8);
 assert.equal(edges.some(e=>e.axis==='v'&&e.line===100&&e.start===25&&e.end===75),false);
 assert.ok(edges.some(e=>e.axis==='h'&&e.line===0&&e.start===0&&e.end===100));
 assert.deepEqual(wallBodyRect({axis:'v',line:10,start:5,end:25},12),{x:10,y:15,w:12,h:20});
});

test('floor membership and obstacle overlap use axis-aligned rectangles',()=>{
 const room={x:10,y:20,w:50,h:40};
 assert.equal(floorContains([room],10,20),true);
 assert.equal(floorContains([room],61,20),false);
 assert.equal(rectanglesOverlap({x:0,y:0,w:12,h:12},{x:10,y:8,w:12,h:12}),true);
 assert.equal(rectanglesOverlap({x:0,y:0,w:10,h:10},{x:10,y:0,w:10,h:10}),false);
});

test('doors expose the dynamic Arcade body enabled state',()=>{
 const door={open:true,body:{enable:false}};
 assert.equal(setDoorState(door,false),false);assert.equal(door.body.enable,true);
 assert.equal(setDoorState(door,true),true);assert.equal(door.body.enable,false);
});

test('all seven actual room partitions carve explicit doorway mouths and retain side walls',()=>{
 const walls=buildRoomWallSegments(ROOMS,CONNECTORS);
 assert.equal(CONNECTORS.length,7);
 for(const c of CONNECTORS){
  const passageWidth=c.axis==='x'?c.h:c.w;
  const playerCrossSize=c.axis==='x'?23.2:30.16;
  const effective=passageWidth-22-playerCrossSize;
  assert.ok(effective>=64,`${c.label} only leaves ${effective.toFixed(2)} clear units after side walls and player body`);
  const core={x:c.x+11,y:c.y+11,w:c.w-22,h:c.h-22};
  for(const wall of walls){const center=wallBodyRect(wall,22),rect={x:center.x-center.w/2,y:center.y-center.h/2,w:center.w,h:center.h};assert.equal(rectanglesOverlap(core,rect),false,`${c.label} has a hidden wall inside its open passage: ${JSON.stringify(wall)}`)}
  for(const obstacle of OBSTACLES)assert.equal(rectanglesOverlap(core,obstacle),false,`${c.label} is intruded by environmental obstacle ${JSON.stringify(obstacle)}`);
  for(const bank of LOCKER_BANKS)assert.equal(rectanglesOverlap(core,lockerBankFootprint(bank)),false,`${c.label} is intruded by locker bank ${bank.id}`);
  assert.equal(c.axis==='x'?c.door.h:c.door.w,passageWidth,`${c.label} closed leaf must span the full connector opening`);
 }
});

test('locker collision footprints match each bank and preserve a clear continuous aisle',()=>{
 const banks=LOCKER_BANKS.map(lockerBankFootprint);
 assert.deepEqual(LOCKER_BANKS.map(b=>b.count),[3,2,2,2]);
 for(let i=0;i<banks.length;i++){
  const b=banks[i];assert.equal(banks[i].w,Math.abs(LOCKER_BANKS[i].orientation)===Math.PI/2?LOCKER_UNIT.depth:LOCKER_BANKS[i].count*LOCKER_UNIT.pitch);
  for(const c of CONNECTORS)assert.equal(rectanglesOverlap(b,{x:c.x,y:c.y,w:c.w,h:c.h}),false,`locker bank ${LOCKER_BANKS[i].id} blocks ${c.label}`);
 }
 assert.ok(LOCKER_BANKS.some(b=>b.hideable!==undefined),'at least one individual locker supports the existing hide mechanic');
});
