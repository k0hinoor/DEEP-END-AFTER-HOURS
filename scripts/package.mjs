import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
const root=process.cwd(), dist=resolve(root,'dist'), zip=resolve(root,'crazygames-upload.zip');
if(!existsSync(resolve(dist,'index.html')))throw new Error('dist/index.html is missing; run npm run build first.');
try{execFileSync('rm',['-f',zip])}catch{}
execFileSync('zip',['-q','-r',zip,'.'],{cwd:dist});
execFileSync('unzip',['-tq',zip]);
const entries=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n');
if(!entries.includes('index.html'))throw new Error('Archive must contain index.html at its root.');
if(entries.some(x=>x.startsWith('dist/')))throw new Error('Archive must not have a dist/ wrapper directory.');
console.log(`Packaged ${entries.length} files (${(statSync(zip).size/1024/1024).toFixed(2)} MB): crazygames-upload.zip`);
