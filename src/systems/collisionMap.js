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
