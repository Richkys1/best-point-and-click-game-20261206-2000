// state.js — one job: hold everything the game remembers.
// Flags track the puzzle chain; the inventory holds the objects the
// player carries; the journal records every clue the player has found,
// so the story, not blind combining, drives the puzzles.

export const STAGES = {
  TITLE: 'title',
  PLAY: 'play',
  WIN: 'win',
};

export function createState() {
  return {
    stage: STAGES.TITLE,
    // Puzzle flags, in story order.
    sawShip: false,        // telescope focused with the sea-glass shard
    readLogbook: false,    // logbook clue found
    foundKey: false,       // brass key taken from behind the tide chart
    lensOiled: false,      // oil can used on the great lens
    chestOpen: false,      // brass key used on the sea-chest
    hasStriker: false,     // flint striker taken from the chest
    lensLit: false,        // striker used on the oiled lens: the win
    pettedCat: false,      // Miso the cat remembers being petted
    gramophoneOn: false,   // the gramophone is playing
    // Inventory: the player starts with two objects, as the scene shows.
    inventory: [
      { id: 'oil', name: 'Oil Can', desc: 'Lamp oil, thick and dark.' },
      { id: 'shard', name: 'Sea-Glass Shard', desc: 'A lens of green sea-glass.' },
    ],
    selected: null,        // id of the inventory item picked up for use
    journal: [],           // { text } clues, newest last
    dialogue: null,        // { speaker, text, until } shown in the dialogue box
    hover: null,           // hotspot id under the cursor
    hoverLabel: '',
    mouse: { x: 0, y: 0 },
    time: 0,               // seconds since boot, drives idle animation
    playStart: 0,          // state.time when the current play-through began
    beamAngle: 0,          // rotating light beam once the lens is lit
    winAt: 0,
  };
}

export function addItem(state, item) {
  if (!state.inventory.some((i) => i.id === item.id)) {
    state.inventory.push(item);
  }
}

export function removeItem(state, id) {
  state.inventory = state.inventory.filter((i) => i.id !== id);
  if (state.selected === id) state.selected = null;
}

export function hasItem(state, id) {
  return state.inventory.some((i) => i.id === id);
}

export function addClue(state, text) {
  if (!state.journal.some((c) => c.text === text)) {
    state.journal.push({ text });
  }
}

export function say(state, speaker, text, seconds = 5) {
  state.dialogue = { speaker, text, until: state.time + seconds };
}

// How far along the rescue is, 0..6 — drives Mara's memory and the HUD.
export function progress(state) {
  let n = 0;
  if (state.sawShip) n++;
  if (state.readLogbook) n++;
  if (state.foundKey) n++;
  if (state.lensOiled) n++;
  if (state.chestOpen) n++;
  if (state.lensLit) n++;
  return n;
}
