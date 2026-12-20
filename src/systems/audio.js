const defaults={master:.72,music:.22,sfx:.72};
export class Soundscape {
  constructor(){this.ctx=null;this.master=null;this.musicGain=null;this.sfxGain=null;this.muted=false;this.levels={...defaults};this.started=false;}
  start(){if(this.started)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ctx=new C();this.master=this.ctx.createGain();this.musicGain=this.ctx.createGain();this.sfxGain=this.ctx.createGain();this.musicGain.connect(this.master);this.sfxGain.connect(this.master);this.master.connect(this.ctx.destination);this.started=true;this.apply();this.drone(46,.035,'sine',this.musicGain);this.drone(69,.012,'triangle',this.musicGain);this.drone(93,.008,'sine',this.musicGain);}
  drone(freq,volume,type,dest){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=volume;o.connect(g);g.connect(dest);o.start();}
  resume(){if(this.ctx?.state==='suspended')this.ctx.resume();}
  suspend(){if(this.ctx?.state==='running')this.ctx.suspend();}
  set(key,val){this.levels[key]=Math.max(0,Math.min(1,Number(val)));this.apply();}
  setMuted(value){this.muted=Boolean(value);this.apply();}
  apply(){if(!this.master)return;this.master.gain.setTargetAtTime(this.muted?0:this.levels.master,this.ctx.currentTime,.05);this.musicGain.gain.setTargetAtTime(this.levels.music,this.ctx.currentTime,.05);this.sfxGain.gain.setTargetAtTime(this.levels.sfx,this.ctx.currentTime,.05);}
  tone(freq=240,dur=.12,type='sine',vol=.15,slide=0){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(25,freq+slide),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.sfxGain);o.start(t);o.stop(t+dur);}
  step(wet=false,deep=false){this.tone(deep?78:wet?125:176,.07,wet?'triangle':'sine',.035,-55);}
  splash(){this.tone(410,.18,'triangle',.08,-320);this.tone(86,.32,'sine',.07,-45);}
  ping(){this.tone(740,.2,'sine',.09,180);}
  pump(){this.tone(72,.45,'sawtooth',.06,100);this.tone(180,.3,'triangle',.06,-55);}
  danger(){this.tone(95,.5,'sine',.11,-30);}
  drip(){this.tone(960,.11,'sine',.035,-420);}
  waterShift(){this.tone(150,.65,'triangle',.025,-90);}
  metalDoor(){this.tone(190,.33,'sawtooth',.08,-125);this.tone(68,.42,'triangle',.06,-35);}
  electrical(){this.tone(510,.2,'square',.025,-300);this.tone(120,.38,'sawtooth',.04,-80);}
  chase(){this.tone(64,.55,'sine',.10,-22);this.tone(130,.35,'triangle',.045,-65);}
  escape(){this.tone(360,.34,'triangle',.09,240);setTimeout(()=>this.tone(580,.5,'sine',.07,180),120);}
  close(){if(this.ctx){this.ctx.close();this.ctx=null;this.started=false;}}
}
