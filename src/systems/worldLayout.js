// Floor drawing and physical walls are separate layers. Links are explicit passages between
// rooms; their wall mouths are carved from the room outlines and their door spans are full-width.
export const WORLD={w:1840,h:1300};
export const ROOMS=[
 {id:'reception',name:'RECEPTION',x:35,y:45,w:410,h:330},
 {id:'lockers',name:'LOCKER ROOM',x:35,y:410,w:470,h:310},
 {id:'pool',name:'WAVE POOL',x:470,y:45,w:660,h:650},
 {id:'slides',name:'SLIDE CORRIDOR',x:1180,y:45,w:600,h:410},
 {id:'tunnels',name:'MAINTENANCE TUNNELS',x:300,y:760,w:750,h:470},
 {id:'pump',name:'CENTRAL PUMP ROOM',x:1065,y:760,w:715,h:470}
];
export const CONNECTORS=[
 {id:'pool-link',name:'West concourse',label:'WEST CONCOURSE',from:'reception',to:'pool',axis:'x',x:400,y:205,w:100,h:120,door:{x:441,y:205,w:18,h:120},traverse:[{x:375,y:265},{x:525,y:265}]},
 {id:'locker-link',name:'Locker passage',label:'LOCKER PASSAGE',from:'reception',to:'lockers',axis:'y',x:175,y:355,w:125,h:80,door:{x:175,y:386,w:125,h:18},traverse:[{x:237.5,y:325},{x:237.5,y:465}]},
 {id:'flume-link',name:'Flume walk',label:'FLUME WALK',from:'pool',to:'slides',axis:'x',x:1090,y:210,w:140,h:130,door:{x:1151,y:210,w:18,h:130},traverse:[{x:1080,y:275},{x:1215,y:275}]},
 {id:'lower-link',name:'Lower passage',label:'LOWER PASSAGE',from:'lockers',to:'tunnels',axis:'y',x:300,y:690,w:205,h:120,door:{x:300,y:731,w:205,h:18},traverse:[{x:402.5,y:660},{x:402.5,y:835}]},
 {id:'drain-link',name:'Drain walk',label:'DRAIN WALK',from:'pool',to:'tunnels',axis:'y',x:740,y:680,w:120,h:100,door:{x:740,y:721,w:120,h:18},traverse:[{x:800,y:640},{x:800,y:830}]},
 {id:'slide-link',name:'Service hall',label:'SERVICE HALL',from:'slides',to:'pump',axis:'y',x:1350,y:430,w:130,h:355,door:{x:1350,y:598,w:130,h:18},traverse:[{x:1415,y:400},{x:1415,y:825}]},
 {id:'pipe-link',name:'Pipe link',label:'PIPE LINK',from:'tunnels',to:'pump',axis:'x',x:1010,y:890,w:100,h:120,door:{x:1051,y:890,w:18,h:120},traverse:[{x:950,y:950},{x:1125,y:950}]}
];
export const FLOOR_RECTS=[
 ...ROOMS.map(({name,x,y,w,h})=>({name,x,y,w,h})),
 ...CONNECTORS.map(({name,x,y,w,h})=>({name,x,y,w,h}))
];
export const ROOM_LINKS=CONNECTORS.map(c=>({a:c.from,b:c.to,door:c.label,connector:c.id}));
export const OBSTACLES=[
 {x:100,y:120,w:170,h:38},{x:60,y:265,w:140,h:36},
 {x:500,y:100,w:210,h:35},{x:860,y:100,w:225,h:35},
 {x:520,y:620,w:240,h:35},{x:845,y:620,w:240,h:35},
 {x:1240,y:100,w:36,h:250},{x:1730,y:100,w:28,h:260},{x:1525,y:520,w:70,h:160},
 {x:510,y:820,w:42,h:210},{x:900,y:800,w:32,h:250},
 {x:1120,y:820,w:200,h:36},{x:1450,y:815,w:250,h:35},{x:1120,y:1190,w:520,h:24}
];
export const LOCKER_UNIT={pitch:58,depth:58,visualWidth:58,visualHeight:58,doorWidth:44,doorHeight:44};
export const LOCKER_BANKS=[
 {id:'north-west',centerX:130,centerY:486,count:3,orientation:0,hideable:1},
 {id:'north-east',centerX:435,centerY:486,count:2,orientation:0},
 {id:'west-wall',centerX:87,centerY:590,count:2,orientation:-Math.PI/2},
 {id:'east-wall',centerX:470,centerY:590,count:2,orientation:Math.PI/2}
];
export const doorBodyRect=connector=>({...connector.door});

/** Full doorway clear rectangles are tested against walls/obstacles. Door slabs alone occupy these while closed. */
export function doorwayClearance(connector){return connector.axis==='x'
 ?{x:connector.x,y:connector.y,w:connector.w,h:connector.h}
 :{x:connector.x,y:connector.y,w:connector.w,h:connector.h};}
export function lockerBankFootprint(bank){
 const {pitch,depth}=LOCKER_UNIT;
 return Math.abs(bank.orientation)===Math.PI/2
  ?{x:bank.centerX-depth/2,y:bank.centerY-bank.count*pitch/2,w:depth,h:bank.count*pitch}
  :{x:bank.centerX-bank.count*pitch/2,y:bank.centerY-depth/2,w:bank.count*pitch,h:depth};
}
export function lockerCellPosition(bank,index){
 const along=-(bank.count-1)*LOCKER_UNIT.pitch/2+index*LOCKER_UNIT.pitch;
 return Math.abs(bank.orientation)===Math.PI/2
  ?{x:bank.centerX,y:bank.centerY+along}
  :{x:bank.centerX+along,y:bank.centerY};
}
