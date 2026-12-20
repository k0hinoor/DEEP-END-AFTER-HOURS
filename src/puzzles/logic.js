export const pipeIsSolved = rotations => rotations.every(r => r % 2 === 0);
export const pressureIsSolved = (attempt, target) => attempt.length === target.length && attempt.every((v,i)=>v===target[i]);
export const wiresAreSolved = selected => selected.every((v,i)=>v===i);
export function makeRunSeed(){return Math.floor(Math.random()*0x7fffffff);}
export function shuffled(items, random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
