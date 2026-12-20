import test from 'node:test';
import assert from 'node:assert/strict';
import { initPlatform, gameplay } from '../src/platform/crazygames.js';

test('SDK adapter gates lifecycle, deduplicates state, and forwards platform mute',async()=>{
  let listener;const events=[],mutes=[];
  globalThis.window={CrazyGames:{SDK:{environment:'local',init:async()=>{},game:{settings:{muteAudio:true},addSettingsChangeListener:fn=>listener=fn,gameplayStart:()=>events.push('start'),gameplayStop:()=>events.push('stop')}}}};
  assert.equal(await initPlatform({onMute:value=>mutes.push(value)}),true);
  assert.deepEqual(mutes,[true]);
  gameplay(true);gameplay(true);gameplay(false);gameplay(false);
  assert.deepEqual(events,['start','stop']);
  listener({muteAudio:false});assert.deepEqual(mutes,[true,false]);
  delete globalThis.window;
});
