// dialogue.js — one job: every word anyone in the lighthouse says.
// Mara remembers what the player has done: her lines change with the
// puzzle state, and Miso the cat answers in his own way.

import { addClue, say } from './state.js';

export const LOGBOOK_TEXT = [
  'Logbook, 3rd December —',
  '"The lens drinks oil before fire.',
  'The striker sleeps in the chest.',
  'The chest keeps its key behind the tide."',
  '',
  '— Keeper E. Voss, 1897',
];

export function maraGreeting(state) {
  // Mara's opening line depends on how far the rescue has come.
  // (The dialogue box already labels the speaker, so lines carry no prefix.)
  if (state.lensLit) return 'There she is — the Albatross, turning for home.';
  if (state.sawShip) {
    return state.pettedCat
      ? 'Miso likes you. The Albatross is still out there — light the lens.'
      : 'You saw her too. The Albatross needs our light, and the lens is dark.';
  }
  if (state.pettedCat) return 'Miso approves of you. Now — the telescope, by the window.';
  return 'Evening. I\'m Mara, keeper of this light. Something\'s wrong out at sea.';
}

export function maraOnTelescope(state) {
  if (state.sawShip) {
    say(state, 'Mara', 'The Albatross, hull down on the reef road. She needs the light — soon.', 6);
    return;
  }
  say(state, 'Mara', 'The glass is fogged. A clear lens would show the sea — if we had one.', 6);
  addClue(state, 'The telescope is fogged. Something clear could focus it.');
}

export function maraOnShipSeen(state) {
  state.sawShip = true;
  addClue(state, 'The Albatross is in distress off the reef road. She needs the light.');
  say(state, 'Mara', 'There — the Albatross! Her running lights are out. We must light the lens!', 6);
}

export function maraOnLogbook(state) {
  state.readLogbook = true;
  addClue(state, 'Logbook: the lens drinks oil before fire; the striker sleeps in the chest.');
  say(state, 'Mara', 'My grandfather\'s hand. "The lens drinks oil before fire." He never wasted a word.', 6);
}

export function maraOnChart(state) {
  if (!state.foundKey) {
    state.foundKey = true;
    addClue(state, 'A brass key hangs behind the tide chart.');
    say(state, 'Mara', 'Behind the chart — the chest key! Grandfather hid everything in plain sight.', 6);
    return;
  }
  say(state, 'Mara', 'High tide at midnight, low at dawn. The Albatross has hours, not days.', 5);
}

export function maraOnLens(state) {
  if (state.lensLit) {
    say(state, 'Mara', 'Look at her go. Ninety years, and she still throws a beam like a young star.', 6);
    return;
  }
  if (!state.lensOiled) {
    say(state, 'Mara', 'Dry as bone. The lens drinks oil before fire — the logbook said so.', 6);
    return;
  }
  say(state, 'Mara', 'Oiled and waiting. Now she wants the striker — it sleeps in the chest.', 6);
}

export function maraOnChest(state) {
  if (state.chestOpen) {
    say(state, 'Mara', 'The striker! Grandfather\'s own. Strike it on the lens, quick now.', 6);
    return;
  }
  say(state, 'Mara', 'Locked. The key hangs somewhere in this room — grandfather\'s game.', 6);
}

export function maraOnCat(state) {
  if (!state.pettedCat) {
    state.pettedCat = true;
    addClue(state, 'Miso the cat has claimed you as crew.');
    say(state, 'Miso', 'Mrrp. (Miso headbutts your hand. You are crew now.)', 5);
    return;
  }
  say(state, 'Miso', 'Purrr. (Miso is supervising the rescue from the warmest spot.)', 5);
}

export function maraOnGramophone(state) {
  state.gramophoneOn = !state.gramophoneOn;
  say(
    state,
    'Mara',
    state.gramophoneOn
      ? 'Mara: "The old waltz. Grandfather played it on storm nights. It steadies the hands."'
      : 'Mara: "Quiet again. The sea is loud enough tonight."',
    5,
  );
}

export function winLine(state) {
  return 'She sees us! The Albatross is turning for home. You lit the light, keeper.';
}
