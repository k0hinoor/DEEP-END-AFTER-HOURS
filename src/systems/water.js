export const WATER_STATES=Object.freeze(['DRY','SHALLOW','DEEP']);
export function nextWaterState(state){const i=WATER_STATES.indexOf(state);return WATER_STATES[(i+1+WATER_STATES.length)%WATER_STATES.length]}
export function playerWaterFactor(state){return state==='DEEP'?.65:state==='SHALLOW'?.83:1}
export function creatureWaterFactor(state){return state==='DEEP'?1.28:state==='SHALLOW'?.72:0}
export function canCreatureEnter(state){return state==='DEEP'||state==='SHALLOW'}
