// Grandma's Attic — deterministic screenshot states.
//
// ?shot=start      : opening — premise dialogue, duster + photo in satchel
// ?shot=gramophone: gramophone playing, key glinting beside it, pre-pickup
// ?shot=telescope : chart + telescope aligned, ring glinting in the nest
// ?shot=ending    : ring found, full maghrib dusk
//
// Each preset is a real game state reached by playing the chain, frozen
// at a fixed time so captures are reproducible. The same states are what
// a player reaches by clicking; nothing here is staged art.

import { LINES } from './config.js';

export const SHOT_TIME = 1.2; // frozen clock for every capture

export function applyShot(state, shot) {
  switch (shot) {
    case 'gramophone':
      state.gramophoneClean = true;
      state.keyDropped = true;
      state.dusterUsed = true;
      state.dialogue = LINES.gramophonePlays;
      break;
    case 'telescope':
      state.gramophoneClean = true;
      state.keyDropped = true;
      state.keyCollected = true;
      state.inventory[2] = 'key';
      state.trunkOpened = true;
      state.hasStarChart = true;
      state.inventory[3] = 'chart';
      state.ringSpotted = true;
      state.dialogue = LINES.telescopeAim;
      break;
    case 'ending':
      state.gramophoneClean = true;
      state.keyDropped = true;
      state.keyCollected = true;
      state.inventory[2] = 'key';
      state.trunkOpened = true;
      state.hasStarChart = true;
      state.inventory[3] = 'chart';
      state.ringSpotted = true;
      state.ringFound = true;
      state.dialogue = LINES.ending;
      break;
    case 'start':
    default:
      // Opening state: fresh state, premise line already set.
      break;
  }
  return state;
}
