import Phaser from 'phaser';
import GameScene from './scenes/GameScene.js';
import { showTitle, showSettings, showNotes, sound } from './ui/interface.js';
import { initPlatform } from './platform/crazygames.js';
import './style.css';

const scene=new GameScene();
const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:1280,height:720,backgroundColor:'#071115',antialias:true,roundPixels:true,render:{pixelArt:false,antialias:true},scale:{mode:Phaser.Scale.RESIZE},physics:{default:'arcade',arcade:{debug:false}},scene:[scene],input:{activePointers:3}});
scene.onMenu=()=>showTitle(nightmare=>scene.begin(nightmare),()=>{});
showTitle(nightmare=>scene.begin(nightmare),()=>{});
const pref=(()=>{try{return JSON.parse(localStorage.getItem('deep-end-settings')||'{}')}catch{return {}}})();
for(const key of ['master','music','sfx'])if(pref[key]!=null)sound.set(key,pref[key]);
window.addEventListener('pointerdown',()=>sound.resume(),{passive:true});window.addEventListener('keydown',()=>sound.resume(),{passive:true});
window.addEventListener('contextmenu',e=>e.preventDefault());
initPlatform({onMute:value=>sound.setMuted(value),onPause:value=>{if(value){sound.suspend();if(scene.mode==='playing')scene.pause()}else if(scene.mode==='paused'){document.querySelector('#screen').innerHTML='';scene.mode='playing';scene.physics.world.resume();sound.resume()}}}).then(available=>console.info(`[CrazyGames] ${available?'SDK ready':'local fallback active'}`));
window.addEventListener('beforeunload',()=>sound.close());
window.deepEnd={game,scene};
