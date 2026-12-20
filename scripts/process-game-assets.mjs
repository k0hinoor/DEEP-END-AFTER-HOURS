import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root=process.cwd(), asset=resolve(root,'public/assets'), sourceRoot=resolve(root,'art-source');
const original=(relative)=>resolve(asset,relative), source=(relative)=>resolve(sourceRoot,relative);
function clearTinyComponents(data,w,h,minSize=5){const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h);for(let start=0;start<w*h;start++){if(seen[start]||data[start*4+3]<20)continue;let head=0,tail=0;queue[tail++]=start;seen[start]=1;while(head<tail){const p=queue[head++],x=p%w,y=(p/w)|0;for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){if(!ox&&!oy)continue;const nx=x+ox,ny=y+oy,np=ny*w+nx;if(nx>=0&&nx<w&&ny>=0&&ny<h&&!seen[np]&&data[np*4+3]>=20){seen[np]=1;queue[tail++]=np}}}if(tail<minSize)for(let i=0;i<tail;i++)data[queue[i]*4+3]=0}return data}
async function cutout(file, low=110, chroma=28){
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h,channels:c}=info,N=w*h;
  // Learn the flat/chessboard matte from the perimeter. Removing its exact palette globally
  // also clears enclosed gaps between limbs without deleting similarly colored character art.
  const isLocker=typeof file==='string'&&file.includes('locker-bank');const samples=[];for(let x=0;x<w;x+=Math.max(1,Math.floor(w/48))){samples.push(x,x+(h-1)*w)}for(let y=0;y<h;y+=Math.max(1,Math.floor(h/48))){samples.push(y*w,y*w+w-1)}
  const clusters=new Map();for(const p of samples){const i=p*c,r=data[i],g=data[i+1],b=data[i+2],lo=Math.min(r,g,b),hi=Math.max(r,g,b);if(hi-lo>chroma)continue;const key=[r,g,b].map(v=>Math.round(v/12)*12).join(',');clusters.set(key,(clusters.get(key)||0)+1)}
  const palette=[...clusters.entries()].sort((a,b)=>b[1]-a[1]).slice(0,isLocker?1:8).map(([k])=>k.split(',').map(Number));
  const solid=isLocker;let minX=w,minY=h,maxX=0,maxY=0;
  for(let p=0;p<N;p++){const i=p*c,r=data[i],g=data[i+1],b=data[i+2],lo=Math.min(r,g,b),hi=Math.max(r,g,b);let best=Infinity;for(const [pr,pg,pb] of palette){const d=Math.hypot(r-pr,g-pg,b-pb);if(d<best)best=d}if(hi-lo<=chroma&&best<(solid?24:30))data[i+3]=0;else if(hi-lo<=chroma&&best<(solid?32:42))data[i+3]=Math.min(data[i+3],Math.round(255*(best-(solid?24:30))/(solid?8:12)));if(data[i+3]>8){const x=p%w,y=(p/w)|0;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y}}
  const pad=10;minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(w-1,maxX+pad);maxY=Math.min(h-1,maxY+pad);const width=maxX-minX+1,height=maxY-minY+1;const cropped=await sharp(data,{raw:info}).extract({left:minX,top:minY,width,height}).png().toBuffer();return {buffer:cropped,width,height};
}
async function cellFrame(source, frameW=96, frameH=144){
  const cut=await cutout(source,typeof source==='string'&&source.includes('locker')?45:typeof source==='string'&&source.includes('creature')?120:175,30);
  const resized=await sharp(cut.buffer).resize({width:frameW-16,height:frameH-16,fit:'inside',withoutEnlargement:false}).png().toBuffer();
  const meta=await sharp(resized).metadata();
  const frame=await sharp({create:{width:frameW,height:frameH,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:resized,left:Math.round((frameW-meta.width)/2),top:frameH-meta.height-5}]).png().toBuffer();const {data}=await sharp(frame).raw().toBuffer({resolveWithObject:true});return clearTinyComponents(data,frameW,frameH,3);
}
function gaitFrame(base,w,h,phase,amplitude){
  const out=Buffer.alloc(base.length);const legStart=Math.round(h*.64);const dx=Math.round(Math.sin((phase/3)*Math.PI*2)*amplitude);const dy=phase===1?0:(phase===0?-1:-1);
  for(let y=0;y<h;y++){const sy=y-dy;for(let x=0;x<w;x++){let sx=x;if(y>=legStart)sx=x-dx;if(sx>=0&&sx<w&&sy>=0&&sy<h){const si=(sy*w+sx)*4,di=(y*w+x)*4;base.copy(out,di,si,si+4)}}}
  return out;
}
const directions=[['down','worker-down.png',false],['left','worker-left.png',false],['up','worker-up.png',false],['right','worker-left.png',true]];
const W=96,H=144,cols=6,rows=4,composites=[];
for(let r=0;r<directions.length;r++){
  const [dir,file,flip]=directions[r];let src=source(`characters/${file}`);if(flip)src=await sharp(src).flop().png().toBuffer();
  const base=await cellFrame(src,W,H);
  for(let gait=0;gait<2;gait++)for(let phase=0;phase<3;phase++){
    const amp=gait===0?2:4,frame=gaitFrame(base,W,H,phase,amp);const col=gait*3+phase;
    composites.push({input:frame,raw:{width:W,height:H,channels:4},left:col*W,top:r*H});
  }
}
await sharp({create:{width:W*cols,height:H*rows,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(composites).png({compressionLevel:9}).toFile(original('characters/worker-sheet.png'));

const creatureSource=source('creatures/undertow.png');
const creature=await cutout(creatureSource,120,32);const cw=128,ch=80,core=await sharp(creature.buffer).resize({width:120,height:72,fit:'inside'}).png().toBuffer();const cm=await sharp(core).metadata();const coreRaw=clearTinyComponents(await sharp(core).ensureAlpha().raw().toBuffer(),cm.width,cm.height,4);
const cbase=Buffer.alloc(cw*ch*4);for(let y=0;y<cm.height;y++)coreRaw.copy(cbase,((Math.floor((ch-cm.height)/2)+y)*cw+Math.floor((cw-cm.width)/2))*4,y*cm.width*4,(y+1)*cm.width*4);
const frames=[];for(let d=0;d<4;d++)for(let p=0;p<3;p++){
 let b=Buffer.from(cbase);const tailStart=Math.floor(cw*.62),off=Math.round(Math.sin(p*Math.PI*2/3)*3);
 if(off)for(let y=0;y<ch;y++)for(let x=tailStart;x<cw;x++){const sx=x-off;if(sx>=tailStart&&sx<cw){const si=(y*cw+sx)*4,di=(y*cw+x)*4;b.copy(b,di,si,si+4)}}
 let image=sharp(b,{raw:{width:cw,height:ch,channels:4}}).png();if(d===1)image=image.flop();if(d===2)image=image.rotate(90);if(d===3)image=image.rotate(270);const buf=await image.toBuffer();const meta=await sharp(buf).metadata();frames.push({input:buf,left:p*128+Math.floor((128-meta.width)/2),top:d*80+Math.floor((80-meta.height)/2)});
}
await sharp({create:{width:384,height:320,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(frames).png({compressionLevel:9}).toFile(original('creatures/undertow-sheet.png'));

for(const [rel,threshold,size] of [['props/locker-bank.png',45,240],['props/pump-station.png',150,240],['props/security-door.png',150,160]]){
 const src=source(rel);const item=await cutout(src,threshold,32);
 await sharp(item.buffer).resize({width:size,height:size,fit:'inside'}).png({compressionLevel:9}).toFile(original(rel.replace('.png','-cutout.png')));
}
await sharp(source('environments/concrete-floor-tile.png')).resize(256,256).webp({quality:74,effort:6}).toFile(original('environments/concrete-floor.webp'));
await sharp(source('environments/pool-water-tile.png')).resize(256,256).webp({quality:70,effort:6}).toFile(original('environments/pool-water.webp'));

const wallSvg=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64" viewBox="0 0 128 64"><defs><linearGradient id="w" x2="0" y2="1"><stop stop-color="#565b53"/><stop offset=".25" stop-color="#394243"/><stop offset=".82" stop-color="#252f31"/><stop offset="1" stop-color="#11191b"/></linearGradient><pattern id="p" width="32" height="24" patternUnits="userSpaceOnUse"><path d="M1 1h30v22H1z" fill="none" stroke="#97a096" stroke-opacity=".15"/><path d="M4 4l8-1m6 17 9-2" stroke="#b9a985" stroke-opacity=".19"/><circle cx="18" cy="7" r="1" fill="#13191a"/></pattern></defs><rect width="128" height="64" fill="url(#w)"/><rect width="128" height="52" fill="url(#p)"/><path d="M0 53h128" stroke="#817e69" stroke-opacity=".5" stroke-width="2"/><path d="M0 58h128" stroke="#080d0e" stroke-width="5"/></svg>`;
writeFileSync(original('environments/wall-strip.svg'),wallSvg);
console.log(`Built illustrated spritesheets (worker ${W*cols}x${H*rows}, creature 384x320), cutout props and room textures.`);
