import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBoundarySegments, floorContains, rectanglesOverlap, setDoorState, wallBodyRect } from '../src/systems/collisionMap.js';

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
