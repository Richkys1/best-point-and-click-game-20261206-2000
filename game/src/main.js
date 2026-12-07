// main.js — one job: boot the game, run the loop, route input.
// Clicks go to the inventory first, then to hotspots, then to the
// room itself (which only earns a line from Mara). Hovering updates
// the label the cursor shows. The title and win screens wait for a click.

import { createState, STAGES, say } from './state.js';
import { draw } from './scene.js';
import { clickHotspot, hotspotAt, inventorySlotAt } from './hotspots.js';
import { maraGreeting } from './dialogue.js';
import {
  ensureAudio, playChime, playClick, playFoghorn, playPickup, playThunk, toggleMute,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createState();

let last = performance.now();
let prevLensLit = false;

function toCanvasCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * 1280,
    y: ((ev.clientY - rect.top) / rect.height) * 720,
  };
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (state.lensLit && !prevLensLit) {
    playFoghorn();
    prevLensLit = true;
  }
  draw(ctx, state);
  requestAnimationFrame(frame);
}

canvas.addEventListener('mousemove', (ev) => {
  const p = toCanvasCoords(ev);
  state.mouse = p;
  if (state.stage !== STAGES.PLAY) {
    state.hover = null;
    state.hoverLabel = '';
    return;
  }
  const slot = inventorySlotAt(state, p.x, p.y);
  if (slot) {
    state.hover = 'inventory';
    state.hoverLabel = `${slot.name} — ${slot.desc}`;
    canvas.style.cursor = 'pointer';
    return;
  }
  const h = hotspotAt(p.x, p.y);
  state.hover = h ? h.id : null;
  state.hoverLabel = h ? h.label : '';
  canvas.style.cursor = h ? 'pointer' : 'default';
});

canvas.addEventListener('click', (ev) => {
  ensureAudio();
  const p = toCanvasCoords(ev);
  if (state.stage === STAGES.TITLE) {
    state.stage = STAGES.PLAY;
    state.playStart = state.time;
    playChime();
    say(state, 'Mara', maraGreeting(state), 6);
    return;
  }
  if (state.stage === STAGES.WIN) {
    // Play again: a fresh keeper, same storm.
    const fresh = createState();
    Object.assign(state, fresh);
    state.stage = STAGES.PLAY;
    state.playStart = state.time;
    prevLensLit = false;
    playChime();
    say(state, 'Mara', maraGreeting(state), 6);
    return;
  }
  // Mute toggle, top-right of the title bar.
  if (p.y < 46 && p.x > 1080) {
    const muted = toggleMute();
    say(state, 'Mara', muted ? 'Quiet it is.' : 'The waltz is welcome.', 3);
    return;
  }
  const slot = inventorySlotAt(state, p.x, p.y);
  if (slot) {
    if (state.selected === slot.id) {
      state.selected = null;
      playClick();
    } else {
      state.selected = slot.id;
      playPickup();
      say(state, 'Mara', `The ${slot.name}. ${slot.desc}`, 3);
    }
    return;
  }
  const h = hotspotAt(p.x, p.y);
  if (h) {
    const wasLit = state.lensLit;
    clickHotspot(state, h);
    if (state.lensLit && !wasLit) playChime();
    else if (h.id === 'chest' && state.chestOpen) playThunk();
    else playClick();
    return;
  }
  // Clicked the room itself: Mara answers, so nothing is ever silent.
  playClick();
  say(state, 'Mara', maraGreeting(state), 4);
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && state.selected) {
    state.selected = null;
    playClick();
  }
  if (ev.key.toLowerCase() === 'm') toggleMute();
});

// Expose the state for the screenshot driver and for debugging.
window.__lighthouse = { state, STAGES };

requestAnimationFrame(frame);
