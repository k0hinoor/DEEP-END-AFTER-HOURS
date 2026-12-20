const uniqueSorted=values=>[...new Set(values)].sort((a,b)=>a-b);
const inside=(r,x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;

/** Builds the exposed outline of a hand-laid union of room/corridor rectangles. */
export function buildBoundarySegments(rooms){
  const xs=uniqueSorted(rooms.flatMap(r=>[r.x,r.x+r.w])),ys=uniqueSorted(rooms.flatMap(r=>[r.y,r.y+r.h]));
  const rows=ys.length-1,cols=xs.length-1,grid=Array.from({length:rows},()=>new Uint8Array(cols));
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const cx=(xs[x]+xs[x+1])/2,cy=(ys[y]+ys[y+1])/2;grid[y][x]=rooms.some(r=>inside(r,cx,cy))?1:0}
  const horizontal=[],vertical=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(grid[y][x]){
    if(y===0||!grid[y-1][x])horizontal.push({axis:'h',line:ys[y],start:xs[x],end:xs[x+1]});
    if(y===rows-1||!grid[y+1][x])horizontal.push({axis:'h',line:ys[y+1],start:xs[x],end:xs[x+1]});
    if(x===0||!grid[y][x-1])vertical.push({axis:'v',line:xs[x],start:ys[y],end:ys[y+1]});
    if(x===cols-1||!grid[y][x+1])vertical.push({axis:'v',line:xs[x+1],start:ys[y],end:ys[y+1]});
  }
  const merge=list=>{list.sort((a,b)=>a.line-b.line||a.start-b.start);const out=[];for(const e of list){const last=out[out.length-1];if(last&&last.axis===e.axis&&last.line===e.line&&e.start<=last.end+.001)last.end=Math.max(last.end,e.end);else out.push({...e})}return out};
  return [...merge(horizontal),...merge(vertical)];
}

export function wallBodyRect(segment,thickness=18){
  return segment.axis==='h'?{x:(segment.start+segment.end)/2,y:segment.line,w:segment.end-segment.start,h:thickness}:{x:segment.line,y:(segment.start+segment.end)/2,w:thickness,h:segment.end-segment.start};
}
export function rectanglesOverlap(a,b,epsilon=0){return a.x<b.x+b.w-epsilon&&a.x+a.w>b.x+epsilon&&a.y<b.y+b.h-epsilon&&a.y+a.h>b.y+epsilon}
export function setDoorState(door,isOpen){door.open=Boolean(isOpen);if(door.body)door.body.enable=!door.open;return door.open}
export function floorContains(rooms,x,y){return rooms.some(room=>inside(room,x,y))}

const subtractIntervals=(start,end,intervals)=>{
  let pieces=[[start,end]];
  for(const [cutStart,cutEnd] of intervals){
    const next=[];
    for(const [a,b] of pieces){
      if(cutEnd<=a||cutStart>=b)next.push([a,b]);
      else{if(cutStart>a)next.push([a,Math.min(cutStart,b)]);if(cutEnd<b)next.push([Math.max(cutEnd,a),b])}
    }
    pieces=next;
  }
  return pieces.filter(([a,b])=>b-a>1);
};
function roomEdges(room){return[
 {axis:'h',line:room.y,start:room.x,end:room.x+room.w,side:'north'},
 {axis:'h',line:room.y+room.h,start:room.x,end:room.x+room.w,side:'south'},
 {axis:'v',line:room.x,start:room.y,end:room.y+room.h,side:'west'},
 {axis:'v',line:room.x+room.w,start:room.y,end:room.y+room.h,side:'east'}
]}
function mouthOnEdge(edge,connector){
 const epsilon=.01;
 if(edge.axis==='h'&&connector.y-epsilon<=edge.line&&connector.y+connector.h+epsilon>=edge.line){const start=Math.max(edge.start,connector.x),end=Math.min(edge.end,connector.x+connector.w);return end-start>1?[start,end]:null}
 if(edge.axis==='v'&&connector.x-epsilon<=edge.line&&connector.x+connector.w+epsilon>=edge.line){const start=Math.max(edge.start,connector.y),end=Math.min(edge.end,connector.y+connector.h);return end-start>1?[start,end]:null}
 return null;
}

/** Physical room perimeter segments with connector mouths cut out; never builds a wall over a doorway. */
export function buildRoomWallSegments(rooms,connectors){
 const roomWalls=[];
 for(const room of rooms)for(const edge of roomEdges(room)){
  const openings=connectors.map(c=>mouthOnEdge(edge,c)).filter(Boolean);
  for(const [start,end] of subtractIntervals(edge.start,edge.end,openings))roomWalls.push({...edge,start,end,kind:'room-wall'});
 }
 const connectorWalls=[];
 for(const c of connectors){
  if(c.axis==='x'){
   connectorWalls.push({axis:'h',line:c.y,start:c.x,end:c.x+c.w,side:'north',kind:'connector-wall',connector:c.id});
   connectorWalls.push({axis:'h',line:c.y+c.h,start:c.x,end:c.x+c.w,side:'south',kind:'connector-wall',connector:c.id});
  }else{
   connectorWalls.push({axis:'v',line:c.x,start:c.y,end:c.y+c.h,side:'west',kind:'connector-wall',connector:c.id});
   connectorWalls.push({axis:'v',line:c.x+c.w,start:c.y,end:c.y+c.h,side:'east',kind:'connector-wall',connector:c.id});
  }
 }
 return [...roomWalls,...connectorWalls];
}
