import Phaser from 'phaser';
import { playerWaterFactor } from '../systems/water.js';

const DIR_ROWS={down:0,left:1,up:2,right:3};
function frames(row,start,count){return Array.from({length:count},(_,i)=>({key:'worker-sheet',frame:row*6+start+i}));}
export function createWorkerAnimations(scene){
 for(const [dir,row] of Object.entries(DIR_ROWS)){
  const walk=`worker-${dir}-walk`,run=`worker-${dir}-run`;
  if(!scene.anims.exists(walk))scene.anims.create({key:walk,frames:frames(row,0,3),frameRate:7,repeat:-1});
  if(!scene.anims.exists(run))scene.anims.create({key:run,frames:frames(row,3,3),frameRate:12,repeat:-1});
 }
}
export class Player extends Phaser.Physics.Arcade.Sprite {
 constructor(scene,x,y){super(scene,x,y,'worker-sheet',1);scene.add.existing(this);scene.physics.add.existing(this);this.setOrigin(.5,1);this.setScale(.58);this.setDepth(12);this.setSize(36,22);this.setOffset(30,122);this.body.setCollideWorldBounds(true);this.body.setMaxVelocity(360,360);this.body.setDrag(0,0);this.body.setPushable(false);this.baseSpeed=158;this.facing='down';this.hidden=false;this.flash=true;this.battery=100;this.decoys=2;this.hits=0;this.body.debugShowBody=false;this.setFrame(DIR_ROWS.down*6+1);}
 updateMovement(input,waterState,dt){
  if(this.hidden){this.body.setVelocity(0,0);return {moving:false,running:false,dx:0,dy:0}}
  let dx=input.x||0,dy=input.y||0;const length=Math.hypot(dx,dy);if(length>1){dx/=length;dy/=length}
  const running=Boolean(input.sprint&&length>0),water=playerWaterFactor(waterState),factor=(running?1.48:1)*water;
  const tx=dx*this.baseSpeed*factor,ty=dy*this.baseSpeed*factor;
  const gain=Math.min(1,dt*(length?10:14));this.body.setVelocity(Phaser.Math.Linear(this.body.velocity.x,tx,gain),Phaser.Math.Linear(this.body.velocity.y,ty,gain));
  const moving=Math.hypot(this.body.velocity.x,this.body.velocity.y)>13;
  if(length>.08){if(Math.abs(dx)>Math.abs(dy))this.facing=dx<0?'left':'right';else this.facing=dy<0?'up':'down'}
  if(moving){const key=`worker-${this.facing}-${running?'run':'walk'}`;if(this.anims.currentAnim?.key!==key)this.anims.play(key,true)}else{this.anims.stop();this.setFrame(DIR_ROWS[this.facing]*6+1)}
  return {moving,running,dx,dy,speed:Math.hypot(this.body.velocity.x,this.body.velocity.y)};
 }
 setHidden(value){this.hidden=Boolean(value);this.setAlpha(this.hidden?.28:1);if(this.hidden)this.body.setVelocity(0,0)}
}
export { DIR_ROWS };
