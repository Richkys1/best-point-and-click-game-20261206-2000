// hotspots.js — one job: what can be clicked, and what clicking does.
// Every hotspot has a shape, a label the cursor shows, and an action.
// Using an inventory item on a hotspot tries the story's own logic
// first; a wrong pairing gets a story answer, never a silent shrug.

import {
  addItem, hasItem, removeItem, say, STAGES,
} from './state.js';
import {
  maraOnCat, maraOnChart, maraOnChest, maraOnGramophone, maraOnLens,
  maraOnLogbook, maraOnShipSeen, maraOnTelescope, maraGreeting, winLine,
} from './dialogue.js';

// Hotspots are circles and rounded boxes in canvas coordinates (1280x720).
export const HOTSPOTS = [
  { id: 'lens', kind: 'circle', x: 640, y: 250, r: 105, label: 'The Great Lens' },
  { id: 'telescope', kind: 'circle', x: 150, y: 250, r: 62, label: 'The Telescope' },
  { id: 'chest', kind: 'rect', x: 950, y: 470, w: 190, h: 110, label: 'The Sea-Chest' },
  { id: 'logbook', kind: 'rect', x: 420, y: 500, w: 130, h: 60, label: "The Keeper's Logbook" },
  { id: 'chart', kind: 'rect', x: 1060, y: 130, w: 150, h: 100, label: 'The Tide Chart' },
  { id: 'gramophone', kind: 'circle', x: 1010, y: 330, r: 48, label: 'The Gramophone' },
  { id: 'cat', kind: 'circle', x: 300, y: 548, r: 42, label: 'Miso the Cat' },
  { id: 'mara', kind: 'circle', x: 800, y: 400, r: 78, label: 'Mara, the Keeper' },
];

export function hotspotAt(x, y) {
  for (const h of HOTSPOTS) {
    if (h.kind === 'circle') {
      const dx = x - h.x;
      const dy = y - h.y;
      if (dx * dx + dy * dy <= h.r * h.r) return h;
    } else if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
      return h;
    }
  }
  return null;
}

// Inventory strip geometry (drawn by scene.js): slots in the strip at y 664.
export const INVENTORY_SLOTS = [
  { x: 520, y: 664, w: 100, h: 44 },
  { x: 632, y: 664, w: 100, h: 44 },
  { x: 744, y: 664, w: 100, h: 44 },
  { x: 856, y: 664, w: 100, h: 44 },
];

export function inventorySlotAt(state, x, y) {
  const idx = INVENTORY_SLOTS.findIndex((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
  if (idx < 0 || idx >= state.inventory.length) return null;
  return state.inventory[idx];
}

function useItemOn(state, itemId, hotspotId) {
  // The story's pairings. Each right pairing advances the rescue;
  // each wrong one answers in character so the player learns, not guesses.
  if (hotspotId === 'telescope' && itemId === 'shard') {
    removeItem(state, 'shard');
    maraOnShipSeen(state);
    return true;
  }
  if (hotspotId === 'lens' && itemId === 'oil') {
    if (state.lensLit) { say(state, 'Mara', 'She burns bright already. Save the oil.', 4); return true; }
    state.lensOiled = true;
    removeItem(state, 'oil');
    say(state, 'Mara', 'Oil on the glass — she drinks it in. Now she wants fire.', 5);
    return true;
  }
  if (hotspotId === 'chest' && itemId === 'key') {
    state.chestOpen = true;
    removeItem(state, 'key');
    addItem(state, { id: 'striker', name: 'Flint Striker', desc: "Grandfather's striker. Sparks on demand." });
    say(state, 'Mara', 'Open! And there — the flint striker. Strike it on the lens!', 6);
    return true;
  }
  if (hotspotId === 'lens' && itemId === 'striker') {
    if (!state.lensOiled) {
      say(state, 'Mara', 'Sparks on dry glass do nothing. The lens drinks oil before fire.', 5);
      return true;
    }
    state.lensLit = true;
    state.stage = STAGES.WIN;
    state.winAt = state.time;
    removeItem(state, 'striker');
    say(state, 'Mara', winLine(state), 8);
    return true;
  }
  // Wrong pairings, answered in character.
  const wrong = {
    oil: 'Oil belongs on the lens, not on that.',
    shard: 'The sea-glass is for seeing through, not for that.',
    key: 'That key fits one lock in this room — the sea-chest.',
    striker: 'Sparks belong on the oiled lens. Anywhere else is a fire risk.',
  };
  say(state, 'Mara', wrong[itemId] || 'Mara: "That won\'t work here."', 4);
  return true;
}

export function clickHotspot(state, hotspot) {
  // If an inventory item is picked up, this click tries to use it here.
  if (state.selected) {
    const itemId = state.selected;
    state.selected = null;
    return useItemOn(state, itemId, hotspot.id);
  }
  switch (hotspot.id) {
    case 'lens': maraOnLens(state); break;
    case 'telescope': maraOnTelescope(state); break;
    case 'chest': maraOnChest(state); break;
    case 'logbook': maraOnLogbook(state); break;
    case 'chart':
      maraOnChart(state);
      if (state.foundKey && hasItem(state, 'key') === false && !state.chestOpen) {
        addItem(state, { id: 'key', name: 'Brass Key', desc: 'Heavy, salt-stained, warm to the touch.' });
      }
      break;
    case 'gramophone': maraOnGramophone(state); break;
    case 'cat': maraOnCat(state); break;
    case 'mara':
      say(state, 'Mara', maraGreeting(state), 6);
      break;
    default: break;
  }
  return true;
}
