// Grandma's Attic — puzzle state machine.
//
// The chain is a strict DAG with zero dead ends and zero soft-locks:
//   start (duster + photo in satchel)
//     -> duster on gramophone -> brass key drops
//     -> pick up key -> key on trunk -> star chart
//     -> chart + telescope -> ring spotted in the outer nest
//     -> click the nest -> ring found, maghrib dusk ending
//
// Every guarded click answers with a hint line, never silence.
// Dusk advances by puzzle milestones only: 0/3 -> 1/3 -> 2/3 -> 3/3.
// There is no timer and no fail state.

import { LINES, ITEMS } from './config.js';

export function createState() {
  return {
    // Inventory: 4-slot satchel. Slots 0-1 filled from the start (fix 1);
    // slots 2-3 are empty sockets until the key and the chart arrive (fix 2).
    inventory: [ITEMS.duster.id, ITEMS.photo.id, null, null],
    selected: null, // id of the selected inventory item, or null
    dusterUsed: false, // the duster is NEVER consumed; it shows a "used" state
    gramophoneClean: false,
    keyDropped: false, // key glinting beside the gramophone, before pickup
    keyCollected: false,
    trunkOpened: false,
    hasStarChart: false,
    ringSpotted: false, // ringSpottedByTelescope gate (fix 5)
    ringFound: false,
    photoRead: false,
    // Dialogue currently shown in the dialogue box.
    dialogue: LINES.opening,
    speaker: 'Aira',
    // Milestones solved: gramophone, trunk, telescope. Drives the dusk.
    get milestones() {
      return (this.gramophoneClean ? 1 : 0) + (this.trunkOpened ? 1 : 0) + (this.ringSpotted ? 1 : 0);
    },
    get duskLevel() {
      return this.ringFound ? 3 : this.milestones;
    },
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function selectItem(state, id) {
  if (!hasItem(state, id)) return false;
  state.selected = state.selected === id ? null : id;
  if (state.selected === id) {
    if (id === 'duster') state.dialogue = LINES.selectDuster;
    else if (id === 'photo') state.dialogue = LINES.selectPhoto;
    else if (id === 'key') state.dialogue = LINES.selectKey;
    else if (id === 'chart') state.dialogue = LINES.selectChart;
  } else {
    state.dialogue = LINES.idle;
  }
  return true;
}

// Reading the photo is a free, non-blocking hint (works in any state).
export function readPhoto(state) {
  state.photoRead = true;
  state.dialogue = LINES.photoNote;
  state.selected = null;
}

// Use the selected item (or none) on a hotspot. Returns a short event tag
// the renderer uses for effects (notes, glints, constellation overlay).
export function useOnHotspot(state, hotspot) {
  const sel = state.selected;

  if (hotspot === 'gramophone') {
    if (state.gramophoneClean) {
      state.dialogue = LINES.gramophonePlays;
      return 'playing';
    }
    if (sel === 'duster') {
      state.gramophoneClean = true;
      state.keyDropped = true;
      state.dusterUsed = true; // stays in slot 1, shows its "used" state
      state.selected = null;
      state.dialogue = LINES.gramophonePlays;
      return 'key-dropped';
    }
    state.dialogue = LINES.gramophoneHint; // fix 3: hint, never silent
    return 'hint';
  }

  if (hotspot === 'trunk') {
    if (state.trunkOpened) {
      state.dialogue = LINES.trunkOpen;
      return 'open';
    }
    if (sel === 'key') {
      state.trunkOpened = true;
      state.hasStarChart = true;
      state.inventory[3] = ITEMS.chart.id;
      state.selected = null;
      state.dialogue = LINES.trunkOpen;
      return 'chart-found';
    }
    state.dialogue = LINES.trunkHint;
    return 'hint';
  }

  if (hotspot === 'telescope') {
    if (state.ringSpotted) {
      state.dialogue = LINES.telescopeAim;
      return 'aimed';
    }
    if (sel === 'chart' && state.hasStarChart) {
      state.ringSpotted = true;
      state.selected = null;
      state.dialogue = LINES.telescopeAim;
      return 'ring-spotted';
    }
    state.dialogue = LINES.telescopeHint; // fix 3: guard before the chart
    return 'hint';
  }

  if (hotspot === 'window') {
    if (state.ringFound) {
      state.dialogue = LINES.ending;
      return 'ending';
    }
    if (state.ringSpotted) {
      // Fix 5: the nest can only be clicked once the telescope revealed it.
      state.ringFound = true;
      state.dialogue = LINES.ending;
      return 'ring-found';
    }
    state.dialogue = LINES.windowHint; // observational line only
    return 'hint';
  }

  return 'none';
}

// Pick up the brass key glinting beside the gramophone.
export function pickUpKey(state) {
  if (!state.keyDropped || state.keyCollected) return false;
  state.keyCollected = true;
  state.inventory[2] = ITEMS.key.id;
  state.dialogue = LINES.keyPickup;
  return true;
}

export function resetGame(state) {
  const fresh = createState();
  for (const k of Object.keys(fresh)) {
    if (k === 'milestones' || k === 'duskLevel') continue;
    state[k] = fresh[k];
  }
  state.inventory = [ITEMS.duster.id, ITEMS.photo.id, null, null];
}
