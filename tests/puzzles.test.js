import test from 'node:test';
import assert from 'node:assert/strict';
import { pipeIsSolved, pressureIsSolved, wiresAreSolved, shuffled } from '../src/puzzles/logic.js';

test('pipe routing has a deterministic solvable orientation',()=>{
  for(let mask=0;mask<64;mask++){
    const rotations=[0,1,2].map(i=>(mask>>(i*2))&3);
    const solution=rotations.map(r=>r%2===0?0:(r+1)%4);
    assert.equal(pipeIsSolved(solution),true);
  }
  assert.equal(pipeIsSolved([1,2,3]),false);
});

test('pressure sequence only accepts the exact three-step order',()=>{
  assert.equal(pressureIsSolved([2,0,1],[2,0,1]),true);
  assert.equal(pressureIsSolved([2,1,0],[2,0,1]),false);
  assert.equal(pressureIsSolved([2,0],[2,0,1]),false);
});

test('wiring challenge requires a one-to-one matching',()=>{
  assert.equal(wiresAreSolved([0,1,2]),true);
  assert.equal(wiresAreSolved([1,0,2]),false);
  assert.equal(wiresAreSolved([-1,1,2]),false);
});

test('shuffled placement preserves every source item and is deterministic with a seeded RNG',()=>{
  const rng=()=>.42;
  assert.deepEqual(shuffled(['seal','key','coil'],rng),['coil','seal','key']);
  assert.deepEqual([...shuffled([1,2,3,4])].sort(),[1,2,3,4]);
});
