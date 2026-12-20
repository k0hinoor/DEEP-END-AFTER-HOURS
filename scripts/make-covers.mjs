import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { resolve } from 'node:path';
const dir=resolve('docs/marketing-covers');mkdirSync(dir,{recursive:true});
const covers=[
 {name:'cover-landscape',w:1920,h:1080,tx:105,ty:270,fs:166,afs:78,px:1080,py:555,mx:1515,my:770},
 {name:'cover-portrait',w:800,h:1200,tx:62,ty:145,fs:108,afs:50,px:410,py:600,mx:545,my:938},
 {name:'cover-square',w:800,h:800,tx:54,ty:155,fs:100,afs:48,px:375,py:410,mx:590,my:635}
];
for(const c of covers){const{w,h}=c;const water=Math.round(h*.48);const title2=c.ty+Math.round(c.fs*.91);const subY=title2+Math.round(c.afs*1.13);const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
 <linearGradient id="room" x2="0" y2="1"><stop stop-color="#172629"/><stop offset=".55" stop-color="#091619"/><stop offset="1" stop-color="#03090b"/></linearGradient>
 <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#1c6870"/><stop offset=".19" stop-color="#104954"/><stop offset=".52" stop-color="#0a303b"/><stop offset="1" stop-color="#06161e"/></linearGradient>
 <linearGradient id="beam" x2="0" y2="1"><stop stop-color="#d8e1c3" stop-opacity=".75"/><stop offset="1" stop-color="#89d2c0" stop-opacity="0"/></linearGradient>
 <linearGradient id="coat" x2="1" y2="1"><stop stop-color="#b4a06d"/><stop offset="1" stop-color="#586857"/></linearGradient>
 <pattern id="tiles" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M0 0H72V72" fill="none" stroke="#80928a" stroke-opacity=".18" stroke-width="2"/><path d="M7 8h52" stroke="#d2d4bc" stroke-opacity=".08" stroke-width="2"/></pattern>
 <pattern id="ripples" width="160" height="66" patternUnits="userSpaceOnUse"><path d="M8 24q32-16 64 0t64 0M42 49q28-12 56 0" fill="none" stroke="#9bd9d0" stroke-opacity=".23" stroke-width="2"/><circle cx="116" cy="22" r="2" fill="#d3e9da" fill-opacity=".44"/></pattern>
 <filter id="soft"><feGaussianBlur stdDeviation="15"/></filter>
</defs>
<rect width="${w}" height="${h}" fill="url(#room)"/>
<!-- abandoned tiled walls and overhead sodium lamps -->
<path d="M0 ${water}V0H${w}V${water}L${Math.round(w*.76)} ${Math.round(h*.58)}H${Math.round(w*.18)}Z" fill="#182326"/>
<path d="M0 0H${w}V${Math.round(h*.44)}H0Z" fill="url(#tiles)" opacity=".64"/>
<path d="M${Math.round(w*.03)} ${Math.round(h*.06)}H${Math.round(w*.42)}v12H${Math.round(w*.03)}z" fill="#d9e5c8" opacity=".55"/>
<path d="M${Math.round(w*.03)} ${Math.round(h*.06)}H${Math.round(w*.42)}v12H${Math.round(w*.03)}z" fill="#d9e5c8" opacity=".25" filter="url(#soft)"/>
<path d="M${Math.round(w*.7)} ${Math.round(h*.08)}H${Math.round(w*.94)}v10H${Math.round(w*.7)}z" fill="#a8c9b0" opacity=".3"/>
<!-- distant curled fiberglass flume mouths -->
<g fill="#162c2f" stroke="#70837c" stroke-opacity=".65" stroke-width="${Math.max(5,Math.round(w*.004))}">
 <circle cx="${Math.round(w*.84)}" cy="${Math.round(h*.3)}" r="${Math.round(h*.105)}"/><circle cx="${Math.round(w*.94)}" cy="${Math.round(h*.3)}" r="${Math.round(h*.105)}"/>
</g><g fill="none" stroke="#b1c1ad" stroke-opacity=".3" stroke-width="3"><circle cx="${Math.round(w*.84)}" cy="${Math.round(h*.3)}" r="${Math.round(h*.082)}"/><circle cx="${Math.round(w*.94)}" cy="${Math.round(h*.3)}" r="${Math.round(h*.082)}"/></g>
<!-- pool lip and dark, unusually deep water -->
<path d="M0 ${water}Q${Math.round(w*.38)} ${Math.round(h*.44)} ${Math.round(w*.52)} ${water}T${w} ${Math.round(h*.46)}V${h}H0Z" fill="url(#pool)"/>
<path d="M0 ${water}Q${Math.round(w*.38)} ${Math.round(h*.44)} ${Math.round(w*.52)} ${water}T${w} ${Math.round(h*.46)}" fill="none" stroke="#b9c4a2" stroke-opacity=".55" stroke-width="${Math.max(7,Math.round(w*.006))}"/>
<path d="M0 ${Math.round(h*.54)}H${w}V${h}H0Z" fill="url(#ripples)" opacity=".65"/>
<ellipse cx="${c.mx}" cy="${c.my}" rx="${Math.round(w*.17)}" ry="${Math.round(h*.045)}" fill="#55a8a0" opacity=".22" filter="url(#soft)"/>
<!-- distant creature: eel-like, finned silhouette beneath the surface -->
<g transform="translate(${c.mx} ${c.my})" fill="#071412" stroke="#466c5e" stroke-opacity=".46" stroke-width="5">
 <path d="M-155 5q-60-65-104-42 23 38 7 83 63 10 97-28Q-90 72-22 63t130-31q47-10 77-2 16 4 34 26-7-44 27-72-45 18-70 11Q80-41-10-35q-88 6-145 40Z"/>
 <path d="M-80-5q-45-83-103-85 22 66 14 114m284-21q47-79 96-76-30 55-22 104"/>
</g><g fill="#a4d8bd"><ellipse cx="${c.mx+26}" cy="${c.my-5}" rx="${Math.max(5,Math.round(w*.009))}" ry="${Math.max(8,Math.round(w*.012))}"/><ellipse cx="${c.mx+55}" cy="${c.my-2}" rx="${Math.max(4,Math.round(w*.007))}" ry="${Math.max(7,Math.round(w*.01))}"/></g>
<!-- lone maintenance worker on wet tiles -->
<g transform="translate(${c.px} ${c.py})">
 <ellipse cy="20" rx="${Math.round(w*.025)}" ry="${Math.round(h*.012)}" fill="#020809" opacity=".7"/>
 <path d="M-24-5Q-25-42-12-47L-9-61H12L17-44Q31-30 24-4L18 19H-18Z" fill="url(#coat)" stroke="#253632" stroke-width="5"/>
 <path d="M-12-56q1-25 20-23 20 1 17 22l-10 8H-7Z" fill="#b6a578" stroke="#36443a" stroke-width="4"/>
 <path d="M-2-22h20l3 31H-5Z" fill="#2a4440"/><path d="M-18 12h13v22h-18zm29 0h13l6 22H10z" fill="#182625"/>
 <path d="M8-37L${Math.round(w*.15)} -${Math.round(h*.03)}" stroke="#dce4c6" stroke-width="4" stroke-linecap="round" opacity=".68"/>
 <path d="M8-37L${Math.round(w*.15)} -${Math.round(h*.03)}" stroke="#e6e3c4" stroke-width="22" stroke-linecap="round" opacity=".08"/>
</g>
<!-- subtle emergency signage -->
<g transform="translate(${Math.round(w*.8)} ${Math.round(h*.16)})" opacity=".86"><rect width="${Math.round(w*.14)}" height="${Math.round(h*.045)}" rx="3" fill="#172c27" stroke="#8ba58c" stroke-width="2"/><path d="M12 23h30m-10-10 10 10-10 10" fill="none" stroke="#a8caa9" stroke-width="4"/><text x="52" y="29" fill="#b9d1bd" font-family="monospace" font-size="${Math.round(w*.018)}" letter-spacing="3">EXIT</text></g>
<!-- identity typography -->
<text x="${c.tx}" y="${c.ty}" fill="#ecede0" font-family="DejaVu Sans,Arial,sans-serif" font-size="${c.fs}" font-weight="800" letter-spacing="${Math.round(w*.002)}">DEEP END</text>
<text x="${c.tx+5}" y="${title2}" fill="#8dd2c4" font-family="DejaVu Sans,Arial,sans-serif" font-size="${c.afs}" font-weight="700" letter-spacing="${Math.round(w*.009)}">AFTER HOURS</text>
<path d="M${c.tx} ${subY+10}H${c.tx+Math.round(w*.25)}" stroke="#c4a777" stroke-width="3" opacity=".8"/>
</svg>`;
 const svgPath=resolve(dir,`${c.name}.svg`),pngPath=resolve(dir,`${c.name}.png`);writeFileSync(svgPath,svg);await sharp(Buffer.from(svg)).png().toFile(pngPath);console.log(`${c.name}: ${w} x ${h}`);
}
