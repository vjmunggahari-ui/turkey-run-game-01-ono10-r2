// engine.js — the run: physics, spawning, collisions, the farmer gap meter.
// The turkey stays near x=300; the world scrolls. Distance in meters: 1m = 8px.
import { clamp, mulberry32 } from './rng.js';
import { stageAt, speedFor, closeRateFor } from './stages.js';

export const VIEW_W = 1280, VIEW_H = 720, GROUND_Y = 620, TURKEY_X = 300;
export const ESCAPE_M = 1500, GAP_MAX = 40, GAP_START = 30;
export const GRAV = 1800, JUMP_V = 900, DASH_TIME = 0.35, DASH_CD = 3.0;
export const HIDE_TIME = 1.2, HIDE_CD = 4.0, INVULN_TIME = 1.5, BREATHER = 1.5;

export function createGame(seed) {
  const rng = mulberry32(seed || 1);
  return {
    rng, seed: seed || 1, state: 'title', // title | play | caught | escaped
    t: 0, distance: 0, px: 0, speed: 260, score: 0, lives: 3,
    gap: GAP_START, turkeyY: 0, turkeyV: 0, onGround: true, ducking: false,
    dashT: 0, dashCd: 0, dashPhased: false, hiding: false, hideT: 0, hideCd: 0, hideHay: null,
    invulnT: 0, breatherT: 0, spawnT: 1.0, solids: [], knives: [], corns: [], hays: [],
    particles: [], pops: [], trauma: 0, hitStopT: 0, shakeX: 0, shakeY: 0,
    runPhase: 0, nearMissed: 0, cornGot: 0, hidesDone: 0, dodges: 0, hits: 0,
    flashT: 0, endT: 0, best: 0, muted: false, lastEvent: '', scoreFrac: 0,
  };
}

function spawnPattern(g) {
  const r = g.rng, d = g.distance;
  const roll = r();
  const bx = VIEW_W + 60 + r() * 120;
  if (roll < 0.22) { // corn row (3-5 kernels, low enough to grab on the run or with a hop)
    const n = 3 + Math.floor(r() * 3), y = GROUND_Y - 40 - r() * 70;
    for (let i = 0; i < n; i++) g.corns.push({ x: bx + i * 44, y, got: false });
    return;
  }
  if (roll < 0.32) { // hay bale (hide spot) + maybe a corn on top
    g.hays.push({ x: bx, w: 90 + r() * 30 });
    if (r() < 0.5) g.corns.push({ x: bx + 40, y: GROUND_Y - 110, got: false });
    return;
  }
  const kinds = d < 400 ? ['fence', 'fence', 'pot'] : d < 900 ? ['fence', 'beam', 'pot', 'oven'] : ['oven', 'beam', 'pot', 'fence'];
  let kind = kinds[Math.floor(r() * kinds.length)];
  // Fairness: a beam needs clear approach room — never spawn one within 280px
  // of another solid, or a turkey landing from the previous jump descends onto it.
  if (kind === 'beam' && g.solids.some(s => Math.abs(s.x - bx) < 280)) kind = 'pot';
  addSolid(g, kind, bx);
  if (r() < 0.25) { // paired spawn: second hazard offset well behind (160-220px),
    // so the turkey lands from the first jump before the second arrives
    const k2 = kind === 'fence' || kind === 'beam' ? 'pot' : 'fence';
    addSolid(g, k2, bx + 160 + r() * 60);
  }
  if (r() < 0.3) { // a falling knife telegraphed over the next stretch
    g.knives.push({ x: bx + 140 + r() * 120, y: -30, vy: 0, state: 'falling', angle: 0.3 + r() * 0.4, landed: false });
  }
}
function addSolid(g, kind, x) {
  const s = { kind, x, passed: false, scored: false, priming: 0, jet: 0, phased: false };
  if (kind === 'fence') { s.w = 46; s.h = 40; }
  if (kind === 'beam') { s.w = 70; s.h = 46; s.top = true; }
  if (kind === 'oven') { s.w = 34; s.h = 52; }
  if (kind === 'pot') { s.w = 30; s.h = 20; }
  g.solids.push(s);
  if (g.solids.length > 6) g.solids.shift(); // anti-clutter cap
}

export function startRun(g) {
  const seed = g.seed;
  Object.assign(g, createGame(seed));
  g.state = 'play';
}
export function doJump(g) {
  if (g.state !== 'play' || g.hiding) return false;
  if (g.onGround) { g.turkeyV = JUMP_V; g.onGround = false; g.ducking = false; return true; }
  return false;
}
export function doDuck(g, on) { if (g.state === 'play') g.ducking = !!on && g.onGround; }
export function doDash(g) {
  if (g.state !== 'play' || g.dashCd > 0 || g.hiding) return false;
  g.dashT = DASH_TIME; g.dashCd = DASH_CD; g.dashPhased = false;
  g.gap = Math.max(0, g.gap - 1.0); // dash costs gap: a trade, not a free pass
  g.lastEvent = 'dash';
  return true;
}
export function doHide(g) {
  if (g.state !== 'play' || g.hideCd > 0 || g.hiding) return false;
  const near = g.hays.find(h => h.x < TURKEY_X + 40 && h.x + h.w > TURKEY_X - 40);
  if (!near) return false;
  g.hiding = true; g.hideT = HIDE_TIME; g.hideCd = HIDE_CD; g.hideHay = near;
  g.lastEvent = 'hide';
  return true;
}

function hitTurkey(g) {
  if (g.invulnT > 0 || g.state !== 'play') return;
  g.lives -= 1; g.hits += 1; g.invulnT = INVULN_TIME; g.breatherT = BREATHER;
  g.trauma = Math.min(1, g.trauma + 0.6); g.hitStopT = 0.06; g.flashT = 5;
  g.lastEvent = 'hit';
  if (g.lives <= 0) endRun(g, 'caught');
}
export function endRun(g, how) {
  g.state = how; g.endT = g.t; g.best = Math.max(g.best, g.score);
}

function turkeyBox(g) {
  const h = g.ducking ? 16 : 26;
  return { x: TURKEY_X - 17, y: GROUND_Y - g.turkeyY - h, w: 34, h };
}
function solidBox(s) {
  if (s.kind === 'beam') return { x: s.x, y: GROUND_Y - 46, w: s.w, h: 8 }; // low beam: duck under
  return { x: s.x, y: GROUND_Y - s.h, w: s.w, h: s.h };
}
function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function step(g, dt) {
  if (g.state !== 'play') return;
  if (g.hitStopT > 0) { g.hitStopT -= dt; return; } // hit-stop freezes the sim
  g.t += dt;
  const st = stageAt(g.distance);
  const speed = speedFor(g.distance, 260) * (g.dashT > 0 ? 1.8 : 1);
  g.speed = speed;
  // Timers
  if (g.dashT > 0) g.dashT -= dt;
  if (g.dashCd > 0) g.dashCd -= dt;
  if (g.hideCd > 0) g.hideCd -= dt;
  if (g.invulnT > 0) g.invulnT -= dt;
  if (g.breatherT > 0) g.breatherT -= dt;
  if (g.flashT > 0) g.flashT -= 1;
  g.trauma = Math.max(0, g.trauma - dt * 1.4);
  // Hide: turkey rides the hay bale (world keeps scrolling), distance frozen,
  // farmer keeps closing at half rate. Hide ends when the timer runs out.
  if (g.hiding) {
    g.hideT -= dt;
    g.gap = Math.max(0, g.gap - closeRateFor(g.distance) * 0.5 * dt);
    if (g.hideT <= 0) { g.hiding = false; g.hideHay = null; }
  } else {
    g.px += speed * dt;
    g.distance = g.px / 8;
    g.gap = Math.max(0, g.gap - closeRateFor(g.distance) * dt);
  }
  if (g.gap <= 0) { endRun(g, 'caught'); return; }
  if (g.distance >= ESCAPE_M) { endRun(g, 'escaped'); return; }
  // Vertical physics (turkeyY = height above ground, positive up)
  if (!g.onGround) {
    g.turkeyV -= GRAV * dt; g.turkeyY += g.turkeyV * dt;
    if (g.turkeyY <= 0) { g.turkeyY = 0; g.turkeyV = 0; g.onGround = true; }
  }
  g.runPhase += dt * (speed / 260) * 2.2;
  // Spawning (breather suppresses spawns only — the farmer never pauses)
  g.spawnT -= dt;
  if (g.spawnT <= 0 && g.breatherT <= 0) {
    spawnPattern(g);
    g.spawnT = 0.85 + g.rng() * 0.55 - Math.min(0.25, g.distance / 6000);
  }
  // Move world left
  const dx = speed * dt;
  for (const s of g.solids) s.x -= dx;
  for (const k of g.knives) {
    k.x -= dx;
    if (k.state === 'falling') { k.vy += 2600 * dt; k.y += k.vy * dt; if (k.y >= GROUND_Y - 30) { k.y = GROUND_Y - 30; k.state = 'landed'; k.fade = 0.8; } }
    else if (k.state === 'landed') { k.fade -= dt; if (k.fade <= 0) k.x = -999; } // stuck knives fade out
  }
  for (const c of g.corns) c.x -= dx;
  for (const h of g.hays) h.x -= dx;
  g.solids = g.solids.filter(s => s.x > -140);
  g.knives = g.knives.filter(k => k.x > -120);
  g.corns = g.corns.filter(c => c.x > -40 && !c.got);
  g.hays = g.hays.filter(h => h.x + h.w > -40);
  // Oven priming / jets
  for (const s of g.solids) {
    if (s.kind !== 'oven') continue;
    const near = s.x - TURKEY_X;
    if (near < 260 && near > 0 && s.priming < 0.4) s.priming += dt;
    else if (near <= 0 && s.priming >= 0.4 && s.jet < 1) s.jet = Math.min(1, s.jet + dt * 6);
    else if (s.jet > 0) s.jet = Math.max(0, s.jet - dt * 2);
  }
  // Collisions + pickups + near-miss
  const tb = turkeyBox(g);
  for (const s of g.solids) {
    const sb = solidBox(s);
    const jetHit = s.kind === 'oven' && s.jet > 0.3 && sb.x < TURKEY_X + 17 && sb.x + sb.w > TURKEY_X - 17 && g.turkeyY < 95;
    if (!s.passed && sb.x + sb.w < TURKEY_X - 17) {
      s.passed = true;
      if (!s.scored) { s.scored = true; g.dodges += 1; g.gap = Math.min(GAP_MAX, g.gap + 2.0); }
      // near-miss: passed within 40px of the turkey's box without a hit
      const clearance = Math.min(Math.abs(sb.y + sb.h - tb.y), Math.abs(tb.y + tb.h - sb.y));
      if (clearance < 40 && g.invulnT <= 0) { g.score += 12; g.nearMissed += 1; g.lastEvent = 'near-miss'; }
      if (g.hiding) { g.score += 12; g.hidesDone += 1; g.lastEvent = 'hide-dodge'; }
    }
    if (s.phased) continue;
    if (overlaps(tb, sb) || jetHit) {
      if (g.dashT > 0 && !g.dashPhased) { s.phased = true; g.dashPhased = true; continue; } // dash phases ONE solid
      hitTurkey(g);
    }
  }
  for (const k of g.knives) {
    const kb = { x: k.x - 4, y: k.y - 26, w: 8, h: 38 };
    if (overlaps(tb, kb) && g.invulnT <= 0) hitTurkey(g);
  }
  for (const c of g.corns) {
    // pickup box is the sprite bounds with a small forgiveness margin (30px)
    if (Math.abs(c.x - TURKEY_X) < 26 && Math.abs((GROUND_Y - g.turkeyY - 14) - c.y) < 30) {
      c.got = true; g.cornGot += 1; g.score += 6; g.gap = Math.min(GAP_MAX, g.gap + 0.4); g.lastEvent = 'corn'; // corn is energy: a little gap back
    }
  }
  // Score ticks with distance (fractional accumulator: ~0.5/frame would floor to 0)
  g.scoreFrac += speed * dt / 8;
  const add = Math.floor(g.scoreFrac);
  g.score += add; g.scoreFrac -= add;
}
