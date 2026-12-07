// character.js — one job: draw the people in the lighthouse.
// Mara, the keeper, reads by silhouette: a long oilskin cloak, a wide
// brim hat, a lantern at her belt. Miso the cat is a small warm shape
// curled by the stove, tail flicking while the player thinks.

export function drawMara(ctx, x, y, time, lit) {
  // x, y is the floor under her boots. She sways gently, breathing.
  const sway = Math.sin(time * 0.8) * 2;
  const bob = Math.sin(time * 1.6) * 1.5;
  ctx.save();
  ctx.translate(x + sway, y + bob);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cloak: a long bell shape, deep teal with a warm rim.
  const cloak = ctx.createLinearGradient(0, -150, 0, 0);
  cloak.addColorStop(0, '#2e5f66');
  cloak.addColorStop(1, '#17323a');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-14, -148);
  ctx.quadraticCurveTo(-52, -70, -44, 0);
  ctx.lineTo(44, 0);
  ctx.quadraticCurveTo(52, -70, 14, -148);
  ctx.closePath();
  ctx.fill();
  // Cloak rim light from the lens side.
  ctx.strokeStyle = lit ? 'rgba(255,214,120,0.85)' : 'rgba(255,170,90,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, -148);
  ctx.quadraticCurveTo(52, -70, 44, 0);
  ctx.stroke();

  // Head and hat.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(0, -168, 17, 0, Math.PI * 2);
  ctx.fill();
  // Hair: a dark braid over one shoulder.
  ctx.fillStyle = '#3a2418';
  ctx.beginPath();
  ctx.ellipse(12, -150, 6, 16, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Wide-brim hat.
  ctx.fillStyle = '#24343c';
  ctx.beginPath();
  ctx.ellipse(0, -180, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -180);
  ctx.quadraticCurveTo(0, -208, 16, -180);
  ctx.closePath();
  ctx.fill();
  // Brass hat band.
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-15, -184);
  ctx.quadraticCurveTo(0, -196, 15, -184);
  ctx.stroke();

  // Lantern at her belt, glowing.
  const glow = ctx.createRadialGradient(-30, -92, 2, -30, -92, 26);
  glow.addColorStop(0, 'rgba(255,205,110,0.9)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(-30, -92, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d1f';
  ctx.fillRect(-36, -100, 12, 18);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-33, -97, 6, 12);

  // Her arm points toward the lens when the ship is known.
  ctx.strokeStyle = '#2e5f66';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -120);
  ctx.quadraticCurveTo(34, -118, 44, -132);
  ctx.stroke();
  ctx.restore();
}

export function drawCat(ctx, x, y, time, petted) {
  // Miso, curled by the stove. Tail flicks; when petted he purrs
  // (a small heart of warmth rises above him).
  const flick = Math.sin(time * 2.2) * 6;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Curled body: warm ginger.
  ctx.fillStyle = '#c47b3a';
  ctx.beginPath();
  ctx.ellipse(0, -16, 34, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stripes.
  ctx.strokeStyle = '#8a5222';
  ctx.lineWidth = 3;
  for (const off of [-14, -2, 10]) {
    ctx.beginPath();
    ctx.moveTo(off, -34);
    ctx.quadraticCurveTo(off + 4, -20, off, -6);
    ctx.stroke();
  }
  // Head tucked against the body, ear up.
  ctx.fillStyle = '#c47b3a';
  ctx.beginPath();
  ctx.arc(-22, -26, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-34, -38);
  ctx.lineTo(-30, -50);
  ctx.lineTo(-22, -40);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -40);
  ctx.lineTo(-12, -52);
  ctx.lineTo(-6, -40);
  ctx.closePath();
  ctx.fill();
  // Closed, content eye.
  ctx.strokeStyle = '#2c1a0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-24, -26, 4, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  // Tail curled around, flicking at the tip.
  ctx.strokeStyle = '#c47b3a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(30, -8);
  ctx.quadraticCurveTo(48, -2, 44 + flick, -18);
  ctx.stroke();
  // Purr hearts when he has been petted.
  if (petted) {
    const rise = (time % 2) / 2;
    ctx.fillStyle = `rgba(255,120,140,${0.9 - rise * 0.8})`;
    const hy = -52 - rise * 26;
    ctx.beginPath();
    ctx.arc(-22 - 5, hy, 4, 0, Math.PI * 2);
    ctx.arc(-22 + 5, hy, 4, 0, Math.PI * 2);
    ctx.moveTo(-22 - 8, hy + 2);
    ctx.lineTo(-22, hy + 12);
    ctx.lineTo(-22 + 8, hy + 2);
    ctx.fill();
  }
  ctx.restore();
}
