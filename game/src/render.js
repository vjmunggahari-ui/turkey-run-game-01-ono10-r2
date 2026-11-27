// render.js — draws every screen from game state. Integer pixels, flat colors.
import { VIEW_W, VIEW_H, GROUND_Y, TURKEY_X, ESCAPE_M } from './engine.js';
import { stageAt } from './stages.js';
import { drawSun, drawHills, drawTurkey, drawFarmer, drawCorn, drawHay, drawFence, drawBeam, drawOven, drawPot, drawKnife, drawGate, drawMarker } from './sprites.js';
import { drawParticles, drawPops } from './fx.js';

function sky(ctx, st, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, st.sky); g.addColorStop(0.62, st.skyLow); g.addColorStop(1, st.ground);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
function ground(ctx, st, w) {
  ctx.fillStyle = st.groundTop; ctx.fillRect(0, GROUND_Y, w, 10);
  ctx.fillStyle = st.ground; ctx.fillRect(0, GROUND_Y + 10, w, VIEW_H - GROUND_Y - 10);
}
function farmerX(g) {
  // Gap 40 = farmer far behind (off-screen left); gap 0 = on top of the turkey.
  return TURKEY_X - 90 - g.gap * 22;
}
export function drawWorld(ctx, g) {
  const st = stageAt(g.distance);
  ctx.save();
  ctx.translate(g.shakeX || 0, g.shakeY || 0);
  sky(ctx, st, VIEW_W, VIEW_H);
  drawSun(ctx, 1050, st.sunY, 52, st.sun, '#7a3b2e');
  drawHills(ctx, VIEW_W, GROUND_Y, st.hillFar, st.hillNear, -g.px * 0.08, -g.px * 0.2);
  // Stage landmark on the horizon
  ctx.fillStyle = st.accent;
  if (st.landmark === 'fence') { for (let i = 0; i < 5; i++) ctx.fillRect(80 + i * 200, GROUND_Y - 44, 8, 44); }
  if (st.landmark === 'barn') { ctx.fillRect(920, GROUND_Y - 130, 180, 130); ctx.fillRect(890, GROUND_Y - 150, 240, 20); ctx.fillStyle = '#4a1a12'; ctx.fillRect(990, GROUND_Y - 70, 40, 70); ctx.fillStyle = '#ffb347'; ctx.fillRect(950, GROUND_Y - 110, 22, 22); }
  if (st.landmark === 'kitchen') { // kitchen block: dark body, warm windows (never flat pale slabs)
    ctx.fillStyle = '#4a2e20'; ctx.fillRect(180, GROUND_Y - 110, 130, 110); ctx.fillRect(960, GROUND_Y - 90, 110, 90);
    ctx.fillStyle = '#ffb347'; ctx.fillRect(200, GROUND_Y - 90, 26, 30); ctx.fillRect(980, GROUND_Y - 70, 22, 26);
    ctx.fillStyle = '#2e1a12'; ctx.fillRect(230, GROUND_Y - 110, 14, 30);
  }
  ground(ctx, st, VIEW_W);
  // Forest gate at the escape line
  const gateX = TURKEY_X + (ESCAPE_M - g.distance) * 8;
  if (gateX > -100 && gateX < VIEW_W + 100) drawGate(ctx, gateX, GROUND_Y);
  // Hay bales (turkey hides inside one)
  for (const h of g.hays) drawHay(ctx, h.x, GROUND_Y, h.w);
  // Knife landing markers
  for (const k of g.knives) if (k.state === 'falling') drawMarker(ctx, k.x, GROUND_Y);
  // Solids
  for (const s of g.solids) {
    if (s.kind === 'fence') drawFence(ctx, s.x, GROUND_Y, s.w);
    if (s.kind === 'beam') drawBeam(ctx, s.x, GROUND_Y, s.w);
    if (s.kind === 'oven') drawOven(ctx, s.x + 16, GROUND_Y, s.priming >= 0.4 && s.jet <= 0, s.jet);
    if (s.kind === 'pot') drawPot(ctx, s.x + 15, GROUND_Y);
  }
  for (const k of g.knives) drawKnife(ctx, k.x, k.y, k.angle);
  for (const c of g.corns) drawCorn(ctx, c.x, c.y, g.t * 3 + c.x * 0.01);
  // Farmer (behind, gap-driven)
  const fx = farmerX(g);
  if (fx > -80) drawFarmer(ctx, fx, GROUND_Y, 1, g.runPhase * 0.8, g.gap);
  // Turkey (rides the hay bale while hiding)
  const tx = g.hiding && g.hideHay ? g.hideHay.x + g.hideHay.w / 2 : TURKEY_X;
  const flash = g.flashT > 0 && Math.floor(g.t * 20) % 2 === 0;
  if (!(g.invulnT > 0 && Math.floor(g.t * 14) % 2 === 0)) {
    drawTurkey(ctx, tx, GROUND_Y - g.turkeyY, 1, g.runPhase, g.turkeyY / 120, g.ducking, g.dashT > 0, g.hiding, flash);
  }
  drawParticles(ctx, g);
  drawPops(ctx, g);
  ctx.restore();
}
function meterLabel(g) {
  if (g.gap > 20) return 'SAFE';
  if (g.gap > 8) return 'CLOSING IN';
  return 'RUN!';
}
export function drawHUD(ctx, g) {
  const st = stageAt(g.distance);
  ctx.fillStyle = 'rgba(20,10,16,0.55)'; ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.font = 'bold 30px monospace'; ctx.fillStyle = '#ffe9a0';
  ctx.fillText('SCORE ' + String(g.score).padStart(5, '0'), 24, 42);
  ctx.font = 'bold 22px monospace'; ctx.fillStyle = st.text;
  ctx.fillText(Math.floor(g.distance) + 'm / 1500m', 330, 40);
  // distance bar
  ctx.fillStyle = '#3a2233'; ctx.fillRect(330, 48, 300, 8);
  ctx.fillStyle = st.accent; ctx.fillRect(330, 48, Math.round(300 * Math.min(1, g.distance / 1500)), 8);
  // feather lives
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < g.lives ? '#e8b64c' : '#4a2a3a';
    ctx.fillRect(680 + i * 34, 22, 24, 26);
  }
  // farmer gap meter
  const mx = 800, mw = 220;
  ctx.fillStyle = '#3a2233'; ctx.fillRect(mx, 20, mw, 26);
  const gw = Math.round(mw * (g.gap / 40));
  ctx.fillStyle = g.gap > 20 ? '#5ea84a' : g.gap > 8 ? '#e8b64c' : '#d9382b';
  ctx.fillRect(mx, 20, gw, 26);
  ctx.font = 'bold 18px monospace'; ctx.fillStyle = '#fff';
  ctx.fillText('FARMER ' + meterLabel(g), mx + 8, 39);
  // stage name
  ctx.font = 'bold 20px monospace'; ctx.fillStyle = st.text;
  ctx.fillText(st.name, 1060, 40);
  // cooldown pips (second line, clear of the stage name)
  ctx.font = '16px monospace'; ctx.fillStyle = g.dashCd > 0 ? '#7a6a7a' : '#9fe8a0';
  ctx.fillText('DASH ' + (g.dashCd > 0 ? Math.ceil(g.dashCd) + 's' : 'READY'), 1060, 62);
  ctx.fillStyle = g.hideCd > 0 ? '#7a6a7a' : '#9fe8a0';
  ctx.fillText('HIDE ' + (g.hideCd > 0 ? Math.ceil(g.hideCd) + 's' : 'READY'), 1180, 62);
}
function bigText(ctx, text, y, size, color) {
  ctx.font = 'bold ' + size + 'px monospace'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,10,16,0.72)'; ctx.fillRect(0, y - size - 14, VIEW_W, size + 44);
  ctx.fillStyle = color; ctx.fillText(text, VIEW_W / 2, y + 8);
  ctx.textAlign = 'left';
}
export function drawTitle(ctx, g) {
  drawWorld(ctx, g);
  ctx.fillStyle = 'rgba(20,10,16,0.45)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A bright sun clear of the banner (the world sun sits dimmed behind it).
  drawSun(ctx, 1150, 300, 44, '#ffb347', '#7a3b2e');
  bigText(ctx, 'TURKEY RUN', 170, 72, '#ffb347');
  bigText(ctx, 'THE GREAT GOBBLE ESCAPE', 250, 30, '#f5d9a0');
  ctx.font = '22px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9c9';
  ctx.fillText('The farmer is coming for Thanksgiving dinner. Run 1500m to the forest gate.', VIEW_W / 2, 320);
  ctx.fillText('SPACE jump   DOWN duck   SHIFT dash   H hide in hay   M mute', VIEW_W / 2, 360);
  ctx.fillText('Dodge fences, ovens and carving knives. Corn +6, near-miss +12, hay dodge +12.', VIEW_W / 2, 395);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(VIEW_W / 2 - 240, 440, 480, 56);
  ctx.fillStyle = '#241428'; ctx.font = 'bold 22px monospace';
  ctx.fillText('CLICK OR PRESS ENTER TO RUN', VIEW_W / 2, 477);
  ctx.fillStyle = '#f5d9a0'; ctx.font = '18px monospace';
  ctx.fillText('Best score: ' + g.best, VIEW_W / 2, 540);
  ctx.textAlign = 'left';
}
export function drawEnd(ctx, g) {
  drawWorld(ctx, g);
  ctx.fillStyle = 'rgba(20,10,16,0.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (g.state === 'escaped') {
    bigText(ctx, 'YOU ESCAPED!', 220, 64, '#9fe8a0');
    ctx.font = '24px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9c9';
    ctx.fillText('1500m to the forest gate. The turkey lives to gobble another day.', VIEW_W / 2, 300);
  } else {
    bigText(ctx, 'CAUGHT!', 220, 64, '#ff6b4a');
    ctx.font = '24px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9c9';
    ctx.fillText(g.lives <= 0 ? 'Three hits — the turkey is too battered to run.' : 'The farmer closed the gap. Dinner is served.', VIEW_W / 2, 300);
  }
  ctx.fillText('Score ' + g.score + '   Distance ' + Math.floor(g.distance) + 'm   Corn ' + g.cornGot + '   Near-miss ' + g.nearMissed, VIEW_W / 2, 350);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(VIEW_W / 2 - 240, 400, 480, 56);
  ctx.fillStyle = '#241428'; ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS ENTER TO RUN AGAIN', VIEW_W / 2, 437);
  ctx.textAlign = 'left';
}
