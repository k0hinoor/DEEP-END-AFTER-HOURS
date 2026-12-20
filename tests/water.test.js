import test from 'node:test';
import assert from 'node:assert/strict';
import { WATER_STATES, nextWaterState, playerWaterFactor, creatureWaterFactor, canCreatureEnter } from '../src/systems/water.js';

test('zone valves cycle through dry, shallow, and deep without an invalid state',()=>{
  assert.deepEqual([nextWaterState('DRY'),nextWaterState('SHALLOW'),nextWaterState('DEEP')],['SHALLOW','DEEP','DRY']);
  assert.equal(WATER_STATES.length,3);
});

test('water changes player and creature speeds in opposite directions',()=>{
  assert.equal(playerWaterFactor('DRY'),1);
  assert.ok(playerWaterFactor('DEEP')<playerWaterFactor('SHALLOW'));
  assert.ok(creatureWaterFactor('DEEP')>1);
  assert.ok(creatureWaterFactor('SHALLOW')<1);
});

test('dry zones block the creature, while shallow and deep water remain traversable',()=>{
  assert.equal(canCreatureEnter('DRY'),false);
  assert.equal(canCreatureEnter('SHALLOW'),true);
  assert.equal(canCreatureEnter('DEEP'),true);
});
