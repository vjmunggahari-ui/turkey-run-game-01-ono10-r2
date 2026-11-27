// sprites.js — flat-color pixel art, integer pixels only. All drawing is fillRect.
function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

export function drawSun(ctx, x, y, r, c, glow) {
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r + 14, 0, 6.2832); ctx.fill();
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r, 0, 6.2832); ctx.fill();
}
export function drawHills(ctx, w, horizon, far, near, offFar, offNear) {
  ctx.fillStyle = far;
  for (let x = 0; x < w; x += 8) {
    const h = 26 + Math.round(14 * Math.sin((x + offFar) * 0.011));
    ctx.fillRect(x, horizon - h, 8, h);
  }
  ctx.fillStyle = near;
  for (let x = 0; x < w; x += 8) {
    const h = 14 + Math.round(10 * Math.sin((x + offNear) * 0.017 + 2));
    ctx.fillRect(x, horizon - h, 8, h);
  }
}
// Turkey. pose: run phase 0..1, jump (0..1 air), duck bool, dash bool, hide bool.
export function drawTurkey(ctx, x, y, s, phase, air, duck, dash, hide, flash) {
  const body = flash ? '#ffffff' : '#8a5a2e', dark = '#5e3a1a', light = '#c98d4a';
  const wattle = '#d9382b', beak = '#e8b64c';
  if (hide) { // only tail feathers poke out of the hay
    R(ctx, x - 14, y - 26, 6, 14, '#7a4a26'); R(ctx, x - 6, y - 30, 6, 18, '#8a5a2e');
    R(ctx, x + 2, y - 28, 6, 16, '#a06a34'); R(ctx, x + 10, y - 24, 6, 12, '#7a4a26');
    return;
  }
  const squash = air > 0 ? 1 : (phase < 0.5 ? 0.92 : 1.06);
  const bw = Math.round(34 * s * (dash ? 1.15 : 1)), bh = Math.round(26 * s * squash);
  const bx = Math.round(x - bw / 2), by = Math.round(y - bh);
  const legSwing = Math.round(Math.sin(phase * 6.2832) * 7 * s);
  // legs
  R(ctx, bx + 8, y - 8, 4, 8, dark); R(ctx, bx + bw - 12 + legSwing, y - 8, 4, 8, dark);
  // body
  R(ctx, bx, by, bw, bh, body);
  R(ctx, bx + 4, by + 4, bw - 8, Math.round(bh * 0.4), light);
  // tail feathers
  const ty = by + 2;
  R(ctx, bx - 10, ty, 8, 14, '#7a4a26'); R(ctx, bx - 12, ty + 4, 6, 12, '#a06a34'); R(ctx, bx - 8, ty - 4, 6, 12, '#5e3a1a');
  // wing
  R(ctx, bx + 8, by + 8, 14, 10, dark);
  // head + neck
  const hx = bx + bw - 8, hy = duck ? by - 2 : by - 14;
  R(ctx, hx - 2, hy, 10, 14, body);
  R(ctx, hx + 6, hy + 4, 10, 5, beak);
  R(ctx, hx + 2, hy + 10, 4, 6, wattle);
  R(ctx, hx + 2, hy + 3, 3, 3, '#1a0f08'); // eye
  // red head cap
  R(ctx, hx - 2, hy, 10, 4, '#c9382b');
}
// Farmer: big, in red overalls and a straw hat, running behind.
export function drawFarmer(ctx, x, y, s, phase, gap) {
  const over = '#b8302a', shirt = '#e8e0c8', skin = '#e8b88a', hat = '#d9b64a';
  const legSwing = Math.round(Math.sin(phase * 6.2832) * 9 * s);
  const h = Math.round(58 * s);
  R(ctx, x - 8, y - 12, 6, 12, '#3a2a1a'); R(ctx, x + 4 + legSwing, y - 12, 6, 12, '#3a2a1a');
  R(ctx, x - 14, y - h + 18, 28, 34, over);           // overalls
  R(ctx, x - 14, y - h + 18, 28, 8, shirt);           // shirt top
  R(ctx, x - 18, y - h + 22, 6, 20, skin);            // arms
  R(ctx, x + 12, y - h + 22, 6, 20, skin);
  R(ctx, x - 10, y - h, 20, 16, skin);                // head
  R(ctx, x - 16, y - h - 2, 32, 6, hat);              // hat brim
  R(ctx, x - 8, y - h - 12, 16, 10, hat);             // hat top
  R(ctx, x - 6, y - h + 5, 3, 3, '#1a0f08');          // eye
  if (gap < 8) { R(ctx, x - 2, y - h - 26, 4, 12, '#ffb347'); R(ctx, x - 6, y - h - 22, 12, 4, '#ffb347'); } // "!" almost caught
}
export function drawCorn(ctx, x, y, bob) {
  const yy = y + Math.round(Math.sin(bob) * 3);
  R(ctx, x - 5, yy - 10, 10, 20, '#e8b64c');
  R(ctx, x - 5, yy - 10, 10, 4, '#c98d2e'); R(ctx, x - 5, yy + 2, 10, 4, '#c98d2e');
  R(ctx, x - 7, yy + 8, 14, 6, '#5e8a2e'); R(ctx, x - 2, yy + 8, 4, 8, '#3a5a1a');
}
export function drawHay(ctx, x, y, w) {
  R(ctx, x, y - 22, w, 22, '#c9a24a');
  R(ctx, x + 4, y - 26, w - 8, 6, '#e8c96a');
  for (let i = 0; i < 5; i++) R(ctx, x + 6 + i * 12, y - 20, 2, 16, '#8a6a26');
}
export function drawFence(ctx, x, y, w) {
  R(ctx, x, y - 34, w, 6, '#7a4a26'); R(ctx, x, y - 18, w, 6, '#7a4a26');
  R(ctx, x + 2, y - 40, 6, 40, '#8a5a30'); R(ctx, x + w - 8, y - 40, 6, 40, '#8a5a30');
}
export function drawBeam(ctx, x, y, w) {
  R(ctx, x, y - 46, w, 8, '#4a2e1e'); R(ctx, x + 4, y - 46, 4, 10, '#2e1a10');
}
export function drawOven(ctx, x, y, priming, jet) {
  R(ctx, x - 16, y - 52, 32, 52, '#3a3a44');
  R(ctx, x - 12, y - 44, 24, 20, '#1a1a22');
  R(ctx, x - 16, y - 52, 32, 6, '#5a5a66');
  if (priming) { R(ctx, x - 20, y - 60, 40, 8, '#ffb347'); } // telegraph glow
  if (jet > 0) { // flame jet, height by jet 0..1
    const h = Math.round(90 * jet);
    R(ctx, x - 8, y - 52 - h, 16, h, '#ff6b2e');
    R(ctx, x - 4, y - 52 - h, 8, h, '#ffd23e');
  }
}
export function drawPot(ctx, x, y) {
  R(ctx, x - 14, y - 20, 28, 20, '#2e2e38');
  R(ctx, x - 18, y - 24, 36, 6, '#4a4a56');
  R(ctx, x - 10, y - 26, 20, 4, '#7a8a9a'); // steam hint
}
export function drawKnife(ctx, x, y, angle) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(angle);
  R(ctx, -3, -26, 6, 26, '#c8ccd4'); R(ctx, -3, -26, 6, 6, '#e8ecf2');
  R(ctx, -4, 0, 8, 12, '#5e3a1a');
  ctx.restore();
}
export function drawGate(ctx, x, y) {
  R(ctx, x - 6, y - 120, 12, 120, '#5e3a1a'); R(ctx, x + 60, y - 120, 12, 120, '#5e3a1a');
  R(ctx, x - 6, y - 120, 78, 10, '#7a4a26'); R(ctx, x - 6, y - 70, 78, 8, '#7a4a26');
  R(ctx, x + 14, y - 112, 38, 8, '#e8b64c'); // FOREST GATE sign
}
export function drawMarker(ctx, x, y) {
  R(ctx, x - 12, y - 2, 24, 3, '#ff5a3c'); R(ctx, x - 6, y - 8, 12, 3, '#ff5a3c');
}
