// scene.js — one job: paint everything the player sees.
// A dusk-lit lamp room: the sea through the window, the great lens
// at the centre, Mara by it, and the clutter of a keeper's life.
// Everything is drawn in code — no image files, no network.

import { drawCat, drawMara } from './character.js';
import { LOGBOOK_TEXT } from './dialogue.js';
import { INVENTORY_SLOTS } from './hotspots.js';
import { progress } from './state.js';

const W = 1280;
const H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// ---- the world outside the window: dusk sky, sea, the Albatross ----
function drawWindowView(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 60, 0, 330);
  sky.addColorStop(0, '#2c2350');
  sky.addColorStop(0.45, '#7a3f63');
  sky.addColorStop(0.8, '#e07a4e');
  sky.addColorStop(1, '#f2a65e');
  ctx.fillStyle = sky;
  ctx.fillRect(52, 62, 240, 268);
  // Stars fading in at the top.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const stars = [[90, 90], [150, 75], [210, 100], [260, 80], [120, 130], [230, 140], [70, 160], [185, 165]];
  for (const [sx, sy] of stars) {
    const tw = 0.5 + 0.5 * Math.sin(time * 2 + sx);
    ctx.globalAlpha = 0.3 + 0.5 * tw;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Low moon.
  ctx.fillStyle = '#f6e7c1';
  ctx.beginPath();
  ctx.arc(250, 105, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(246,231,193,0.25)';
  ctx.beginPath();
  ctx.arc(250, 105, 26, 0, Math.PI * 2);
  ctx.fill();
  // Sea, with slow waves.
  const sea = ctx.createLinearGradient(0, 220, 0, 330);
  sea.addColorStop(0, '#b45a4e');
  sea.addColorStop(1, '#3c2a55');
  ctx.fillStyle = sea;
  ctx.fillRect(52, 220, 240, 110);
  ctx.strokeStyle = 'rgba(255,220,170,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = 240 + i * 22;
    ctx.beginPath();
    for (let x = 52; x <= 292; x += 8) {
      const y = wy + Math.sin(x * 0.06 + time * 1.2 + i * 1.7) * 3;
      if (x === 52) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // The Albatross, hull down on the reef road — only once the glass is focused.
  if (state.sawShip) {
    ctx.save();
    ctx.translate(170, 262);
    ctx.fillStyle = '#1c1426';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(24, 10);
    ctx.lineTo(-24, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1c1426';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.stroke();
    // Her running lights are out — two dark lamps, one faint flare.
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(10, -28, 3 + Math.sin(time * 6) * 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Window frame and crossbars.
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 10;
  ctx.strokeRect(52, 62, 240, 268);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(172, 62);
  ctx.lineTo(172, 330);
  ctx.moveTo(52, 196);
  ctx.lineTo(292, 196);
  ctx.stroke();
}

// ---- the great lens: brass rings, glass, and (once lit) the beam ----
function drawLens(ctx, state, time) {
  const cx = 640;
  const cy = 250;
  // Pedestal.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(cx - 70, 340, 140, 26);
  ctx.fillStyle = '#54391f';
  ctx.fillRect(cx - 58, 330, 116, 14);
  // Rotating beam, only when lit.
  if (state.lensLit) {
    state.beamAngle += 0.012;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.beamAngle);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255,230,150,0.55)');
    beam.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(560, -90);
    ctx.lineTo(560, 90);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Brass outer ring.
  ctx.fillStyle = '#8a6d1f';
  ctx.beginPath();
  ctx.arc(cx, cy, 105, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.fill();
  // Glass: lit gold, oiled amber, dark blue-grey when dry.
  const glass = ctx.createRadialGradient(cx - 30, cy - 40, 10, cx, cy, 96);
  if (state.lensLit) {
    glass.addColorStop(0, '#fff6c8');
    glass.addColorStop(0.6, '#ffd968');
    glass.addColorStop(1, '#e8a83c');
  } else if (state.lensOiled) {
    glass.addColorStop(0, '#7a6a4a');
    glass.addColorStop(0.6, '#5a4a2e');
    glass.addColorStop(1, '#3a2e1a');
  } else {
    glass.addColorStop(0, '#5a6a8a');
    glass.addColorStop(0.6, '#3a4660');
    glass.addColorStop(1, '#232c42');
  }
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.fill();
  // Fresnel rings.
  ctx.strokeStyle = state.lensLit ? 'rgba(255,255,220,0.7)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  for (const r of [28, 52, 74]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Hub and spokes.
  ctx.fillStyle = '#6a4d14';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.26;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
    ctx.lineTo(cx + Math.cos(a) * 88, cy + Math.sin(a) * 88);
    ctx.stroke();
  }
  // Glow halo when lit.
  if (state.lensLit) {
    const halo = ctx.createRadialGradient(cx, cy, 80, cx, cy, 190);
    halo.addColorStop(0, 'rgba(255,220,120,0.35)');
    halo.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 190, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- the room's props: chest, logbook, chart, gramophone, telescope ----
function drawProps(ctx, state, time) {
  // Tide chart on the wall, with the key behind it once found.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(1060, 130, 150, 100);
  ctx.strokeStyle = '#6a4d14';
  ctx.lineWidth = 3;
  ctx.strokeRect(1060, 130, 150, 100);
  ctx.strokeStyle = '#3a5a7a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1070, 210);
  for (let x = 1070; x <= 1200; x += 10) {
    ctx.lineTo(x, 210 - Math.sin((x - 1070) * 0.05) * 18 - (x - 1070) * 0.08);
  }
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('TIDE — DEC', 1072, 148);
  ctx.font = '11px Georgia, serif';
  ctx.fillText('high 00:00 · low 06:10', 1072, 222);
  if (state.foundKey && !state.chestOpen) {
    // The brass key, peeking from behind the chart's lifted corner.
    ctx.save();
    ctx.translate(1196, 128);
    ctx.rotate(0.5);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.moveTo(6, 5);
    ctx.lineTo(16, 14);
    ctx.moveTo(12, 10);
    ctx.lineTo(16, 7);
    ctx.stroke();
    ctx.restore();
  }

  // Gramophone on its side table.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(962, 372, 96, 12);
  ctx.fillRect(972, 384, 10, 40);
  ctx.fillRect(1038, 384, 10, 40);
  // Brass horn, slowly turning when playing.
  ctx.save();
  ctx.translate(1010, 330);
  ctx.rotate(state.gramophoneOn ? Math.sin(time * 3) * 0.05 : 0);
  const horn = ctx.createLinearGradient(-40, 0, 30, 0);
  horn.addColorStop(0, '#8a6d1f');
  horn.addColorStop(1, '#e8c84a');
  ctx.fillStyle = horn;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(34, -34);
  ctx.lineTo(34, 34);
  ctx.lineTo(-8, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#1c1426';
  ctx.beginPath();
  ctx.arc(986, 348, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(986, 348, 5, 0, Math.PI * 2);
  ctx.fill();
  if (state.gramophoneOn) {
    ctx.fillStyle = 'rgba(255,220,150,0.9)';
    ctx.font = '20px Georgia, serif';
    const notes = ['♪', '♫'];
    ctx.fillText(notes[Math.floor(time * 2) % 2], 1044, 300 - ((time * 20) % 30));
  }

  // The sea-chest, brass-bound, locked until the key turns.
  ctx.fillStyle = '#5a3a1e';
  roundRect(ctx, 950, 470, 190, 110, 10);
  ctx.fill();
  ctx.fillStyle = '#6a4526';
  roundRect(ctx, 950, 470, 190, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(1036, 470, 18, 110);
  ctx.fillRect(950, 516, 190, 10);
  // Lock plate: brass when shut, open hasp when freed.
  ctx.fillStyle = state.chestOpen ? '#8a6d1f' : '#e8c84a';
  ctx.fillRect(1034, 500, 22, 26);
  ctx.fillStyle = '#1c1426';
  ctx.beginPath();
  ctx.arc(1045, 513, 5, 0, Math.PI * 2);
  ctx.fill();
  if (state.chestOpen) {
    // The striker glints inside the open chest.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(1010, 486, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('the flint striker', 990, 460);
  }

  // The logbook, open on the reading table.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(400, 540, 170, 14);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(420, 500, 62, 42);
  ctx.fillRect(484, 500, 62, 42);
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 2;
  ctx.strokeRect(420, 500, 62, 42);
  ctx.strokeRect(484, 500, 62, 42);
  ctx.fillStyle = '#3a2a1a';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(428, 510 + i * 8, 46, 2);
    ctx.fillRect(492, 510 + i * 8, 46, 2);
  }

  // The telescope by the window, brass tube on a tripod.
  ctx.strokeStyle = '#6a4d14';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(150, 300);
  ctx.lineTo(128, 352);
  ctx.moveTo(150, 300);
  ctx.lineTo(172, 352);
  ctx.moveTo(150, 300);
  ctx.lineTo(150, 352);
  ctx.stroke();
  ctx.save();
  ctx.translate(150, 250);
  ctx.rotate(-0.5);
  const tube = ctx.createLinearGradient(0, -12, 0, 12);
  tube.addColorStop(0, '#e8c84a');
  tube.addColorStop(1, '#8a6d1f');
  ctx.fillStyle = tube;
  ctx.fillRect(-58, -12, 116, 24);
  ctx.fillStyle = '#2c3a5a';
  ctx.beginPath();
  ctx.arc(58, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- inventory icons, drawn small and legible ----
function drawItemIcon(ctx, item, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (item.id === 'oil') {
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(-12, -8, 24, 20);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(-12, -14, 10, 8);
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(22, -12);
    ctx.lineTo(22, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('OIL', -10, 8);
  } else if (item.id === 'shard') {
    ctx.fillStyle = '#4fae8a';
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(12, 0);
    ctx.lineTo(4, 14);
    ctx.lineTo(-10, 10);
    ctx.lineTo(-12, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#bff5e0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(4, 14);
    ctx.stroke();
  } else if (item.id === 'key') {
    ctx.strokeStyle = '#e8c84a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-6, -4, 8, 0, Math.PI * 2);
    ctx.moveTo(1, 2);
    ctx.lineTo(14, 14);
    ctx.moveTo(9, 9);
    ctx.lineTo(13, 5);
    ctx.stroke();
  } else if (item.id === 'striker') {
    ctx.fillStyle = '#6a6a72';
    ctx.fillRect(-14, -4, 20, 10);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(16, 0);
    ctx.lineTo(8, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---- HUD: title bar, dialogue box, inventory strip, journal ----
function drawHUD(ctx, state) {
  // Title bar.
  ctx.fillStyle = 'rgba(16,19,31,0.92)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#e8c84a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE CLOCKWORK LIGHTHOUSE', 20, 30);
  ctx.fillStyle = '#8f97b8';
  ctx.font = '15px Georgia, serif';
  const p = progress(state);
  ctx.fillText(`The rescue: ${p} of 6 · the Albatross waits`, 460, 29);
  ctx.fillStyle = '#8f97b8';
  ctx.textAlign = 'right';
  ctx.fillText(state.gramophoneOn ? '♪ the waltz plays' : 'M: mute sound', 1260, 29);
  ctx.textAlign = 'left';

  // Dialogue box.
  if (state.dialogue && state.time < state.dialogue.until) {
    const d = state.dialogue;
    ctx.fillStyle = 'rgba(20,16,30,0.94)';
    roundRect(ctx, 300, 560, 680, 76, 12);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    roundRect(ctx, 300, 560, 680, 76, 12);
    ctx.stroke();
    ctx.fillStyle = '#e8c84a';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(d.speaker, 322, 586);
    ctx.fillStyle = '#f2ead2';
    ctx.font = '16px Georgia, serif';
    const lines = wrapText(ctx, d.text, 636);
    lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 322, 610 + i * 20));
  }

  // Inventory strip: always visible, two objects at the start.
  // The label sits at the strip's top-left, above the slots.
  ctx.fillStyle = 'rgba(16,19,31,0.92)';
  roundRect(ctx, 500, 636, 380, 80, 12);
  ctx.fill();
  ctx.strokeStyle = '#4a4a62';
  ctx.lineWidth = 2;
  roundRect(ctx, 500, 636, 380, 80, 12);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('INVENTORY', 516, 656);
  state.inventory.forEach((item, i) => {
    const slot = INVENTORY_SLOTS[i];
    if (!slot) return;
    ctx.fillStyle = state.selected === item.id ? 'rgba(201,162,39,0.35)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = state.selected === item.id ? '#e8c84a' : '#4a4a62';
    ctx.lineWidth = state.selected === item.id ? 3 : 1;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.stroke();
    drawItemIcon(ctx, item, slot.x + 24, slot.y + 28);
    ctx.fillStyle = '#e8e0c8';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(item.name, slot.x + 48, slot.y + 24);
    ctx.fillStyle = '#8f97b8';
    ctx.font = '10px Georgia, serif';
    ctx.fillText(state.selected === item.id ? 'using…' : 'click to pick up', slot.x + 48, slot.y + 38);
  });

  // Journal: clues found, bottom-left.
  if (state.journal.length > 0) {
    ctx.fillStyle = 'rgba(20,16,30,0.85)';
    roundRect(ctx, 20, 552, 260, 88, 12);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('JOURNAL', 36, 574);
    ctx.fillStyle = '#cfc8ae';
    ctx.font = '12px Georgia, serif';
    const last = state.journal[state.journal.length - 1];
    wrapText(ctx, last.text, 228).slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 36, 594 + i * 16));
    if (state.journal.length > 1) {
      ctx.fillStyle = '#8f97b8';
      ctx.fillText(`+ ${state.journal.length - 1} more clue${state.journal.length > 2 ? 's' : ''}`, 36, 626);
    }
  }

  // Hover label: the cursor says what answers back (play only — a stale
  // label must never sit over the title or win screens).
  if (state.stage === 'play' && state.hoverLabel) {
    ctx.font = 'bold 14px Georgia, serif';
    const w = ctx.measureText(state.hoverLabel).width + 20;
    const x = Math.min(state.mouse.x + 16, W - w - 8);
    const y = Math.max(state.mouse.y - 34, 52);
    ctx.fillStyle = 'rgba(20,16,30,0.94)';
    roundRect(ctx, x, y, w, 26, 8);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, w, 26, 8);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.hoverLabel, x + 10, y + 18);
  }
}

// ---- title and win screens ----
function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,24,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c84a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('THE CLOCKWORK', 640, 250);
  ctx.fillText('LIGHTHOUSE', 640, 315);
  ctx.fillStyle = '#f2ead2';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('A point-and-click rescue on the reef road.', 640, 360);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#cfc8ae';
  ctx.fillText('A ship is in distress. The great lens is dark. Mara the keeper needs a hand.', 640, 396);
  ctx.fillText('Click what looks usable. Pick up objects, then click where they belong.', 640, 422);
  ctx.fillStyle = '#e8c84a';
  ctx.font = 'bold 24px Georgia, serif';
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('— Click anywhere to begin —', 640, 500);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawWin(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('THE LIGHT IS LIT', 640, 150);
  ctx.fillStyle = '#f2ead2';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('The beam sweeps the reef road. The Albatross turns for home.', 640, 196);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#cfc8ae';
  const secs = Math.max(1, Math.round(state.time - (state.playStart || 0)));
  ctx.fillText(`Mara, Miso and you — the light is kept. Finished in ${secs} seconds of play.`, 640, 232);
  ctx.fillStyle = '#e8c84a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('— Click anywhere to play again —', 640, 280);
  ctx.textAlign = 'left';
}

// ---- the whole frame ----
export function draw(ctx, state) {
  ctx.clearRect(0, 0, W, H);
  // Room: warm wooden floor and plaster walls.
  const wall = ctx.createLinearGradient(0, 46, 0, 640);
  wall.addColorStop(0, '#3a2f28');
  wall.addColorStop(1, '#241c16');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 46, W, 594);
  const floor = ctx.createLinearGradient(0, 560, 0, 720);
  floor.addColorStop(0, '#5a3d24');
  floor.addColorStop(1, '#3a2716');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 560, W, 160);
  // Floorboards.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 560);
    ctx.lineTo(x - 24, 720);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.lineTo(W, 640);
  ctx.stroke();

  drawWindowView(ctx, state, state.time);
  drawLens(ctx, state, state.time);
  drawProps(ctx, state, state.time);
  drawMara(ctx, 800, 478, state.time, state.lensLit);
  drawCat(ctx, 300, 548, state.time, state.pettedCat);

  // Hotspot shimmer: a soft pulse on the lens and the chest keyhole,
  // so the eye finds what can be used.
  const pulse = 0.35 + 0.25 * Math.sin(state.time * 2.4);
  ctx.strokeStyle = `rgba(255,220,130,${pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 250, 110, 0, Math.PI * 2);
  ctx.stroke();
  if (!state.chestOpen) {
    ctx.beginPath();
    ctx.arc(1045, 513, 12, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawHUD(ctx, state);
  if (state.stage === 'title') drawTitle(ctx, state);
  if (state.stage === 'win') drawWin(ctx, state);
}
